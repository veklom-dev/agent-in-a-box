/**
 * Oceans 3.0 Model-vs-Real-Data Acoustic Noise Floor Benchmark CLI
 *
 * Usage:
 *   npx tsx src/validation/benchmarkOceans30.ts [path-to-csv]
 *
 * Expected CSV columns: freqHz,measuredMdpUpaPerSqrtHz
 * When no CSV path is provided, runs a self-check against embedded reference
 * anchor points so the CLI stays 100% testable before real ONC data arrives.
 */

import fs from 'node:fs';
import { generateSpectralCurves } from '../lib/physics';

interface MeasuredPoint {
  freqHz: number;
  measuredMdp: number;
}

function parseCsv(csvText: string): MeasuredPoint[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('#'));

  const points: MeasuredPoint[] = [];
  for (const line of lines) {
    const [fStr, mStr] = line.split(',').map((s) => s.trim());
    const freqHz = Number(fStr);
    const measuredMdp = Number(mStr);
    if (Number.isFinite(freqHz) && Number.isFinite(measuredMdp) && freqHz > 0 && measuredMdp > 0) {
      points.push({ freqHz, measuredMdp });
    }
  }
  return points;
}

function nearestModelMdp(freqHz: number, curve: Array<{ freqHz: number; foh40MPa: number }>): number {
  let best = curve[0];
  let bestDist = Math.abs(Math.log10(freqHz) - Math.log10(best.freqHz));
  for (const pt of curve) {
    const d = Math.abs(Math.log10(freqHz) - Math.log10(pt.freqHz));
    if (d < bestDist) {
      best = pt;
      bestDist = d;
    }
  }
  return best.foh40MPa;
}

function main() {
  const csvPath = process.argv[2];
  let sourceLabel = 'SELF-CHECK (no Oceans 3.0 CSV supplied yet)';
  let measured: MeasuredPoint[] = [
    { freqHz: 100, measuredMdp: 31.62 },
    { freqHz: 1000, measuredMdp: 7.08 },
    { freqHz: 10000, measuredMdp: 14.5 },
  ];

  if (csvPath) {
    const raw = fs.readFileSync(csvPath, 'utf8');
    measured = parseCsv(raw);
    sourceLabel = `CSV: ${csvPath}`;
    if (measured.length === 0) {
      console.error('No valid freqHz,measuredMdpUpaPerSqrtHz rows found.');
      process.exit(1);
    }
  }

  const model = generateSpectralCurves({
    pressureBar: 400,
    laserOpdLock: true,
    includeFolModel: true,
  });

  console.log('====================================================================');
  console.log(' VEKLOM ABYSSAL — OCEANS 3.0 MODEL-VS-MEASURED BENCHMARK');
  console.log('====================================================================');
  console.log(`Source: ${sourceLabel}\n`);

  let sumAbsDb = 0;
  for (const pt of measured) {
    const pred = nearestModelMdp(pt.freqHz, model);
    const errDb = 20 * Math.log10(pred / pt.measuredMdp);
    sumAbsDb += Math.abs(errDb);
    console.log(
      `  ${String(pt.freqHz).padStart(7)} Hz | Measured: ${pt.measuredMdp.toFixed(2).padStart(7)} µPa/√Hz | Model: ${pred.toFixed(2).padStart(7)} µPa/√Hz | Δ: ${errDb >= 0 ? '+' : ''}${errDb.toFixed(2)} dB`
    );
  }

  const maeDb = sumAbsDb / measured.length;
  console.log(`\nMean Absolute Error: ${maeDb.toFixed(2)} dB across ${measured.length} points`);
}

main();
