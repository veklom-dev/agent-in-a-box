/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * VEKLOM HWiNFO Hardware Baseline & Measured Sensors-Only CSV Analyzer.
 *
 * Strictly separates three distinct evidence tiers:
 *   1. Static Hardware Inventory (confirmed by HWiNFO system summary screenshot)
 *   2. Measured Hardware Behavior (parsed from real HWiNFO Sensors-Only .CSV logs)
 *   3. Platform Security Posture vs. Per-Workload Hardware Attestation
 */

import {evaluateSekedGovernor, SekedEvaluation} from './sekedGovernor';

export interface HardwareBaselineInventory {
  deviceModel: string;
  cpuModel: string;
  architecture: string;
  cores: number;
  threads: number;
  baseClockGhz: number;
  maxTurboGhz: number;
  l3CacheMb: number;
  tdpDisplayedW: number;
  previousTdpAssumptionW: number;
  tdpIsLivePowerMeasurement: false;
  ramGb: number;
  ramType: string;
  memoryChannelConfig: string;
  observedMemoryClockMhz: number;
  effectiveDdrRateMts: number;
  previousDdrAssumptionMts: number;
  gpuModel: string;
  gpuExecutionUnits: number;
  gpuAlus: number;
  gpuExecutionVerifiedByInventoryOnly: false;
  biosVersion: string;
  osVersion: string;
  securityPosture: {
    uefiBoot: boolean;
    secureBoot: boolean;
    tpm: boolean;
    hvci: boolean;
    establishesWorkloadAttestation: false;
  };
}

export const PROBOOK_440_G8_BASELINE: Readonly<HardwareBaselineInventory> = Object.freeze({
  deviceModel: 'HP ProBook 440 G8',
  cpuModel: 'Intel Core i5-1135G7',
  architecture: 'Tiger Lake-UP3',
  cores: 4,
  threads: 8,
  baseClockGhz: 2.4,
  maxTurboGhz: 4.2,
  l3CacheMb: 8,
  tdpDisplayedW: 28,
  previousTdpAssumptionW: 15,
  tdpIsLivePowerMeasurement: false,
  ramGb: 16,
  ramType: 'DDR4',
  memoryChannelConfig: 'Dual-channel',
  observedMemoryClockMhz: 1211.9,
  effectiveDdrRateMts: 2424,
  previousDdrAssumptionMts: 2667,
  gpuModel: 'Intel Iris Xe Graphics',
  gpuExecutionUnits: 80,
  gpuAlus: 640,
  gpuExecutionVerifiedByInventoryOnly: false,
  biosVersion: 'T70 Ver. 01.25.01',
  osVersion: 'Windows 11 Pro, build 26300.10253 (26H2)',
  securityPosture: Object.freeze({
    uefiBoot: true,
    secureBoot: true,
    tpm: true,
    hvci: true,
    establishesWorkloadAttestation: false as const,
  }),
});

export interface HwinfoSensorSample {
  index: number;
  timestamp: string;
  cpuPackagePowerW: number | null;
  cpuPackageTempC: number | null;
  thermalThrottling: boolean | null;
  gpuUtilizationPct: number | null;
  gpuClockMhz: number | null;
  memoryClockMhz: number | null;
  cpuEffectiveClockMhz: number | null;
}

export interface HwinfoColumnMapping {
  dateCol: string | null;
  timeCol: string | null;
  cpuPackagePowerCol: string | null;
  cpuPackageTempCol: string | null;
  thermalThrottlingCol: string | null;
  gpuUtilizationCol: string | null;
  gpuClockCol: string | null;
  memoryClockCol: string | null;
  cpuEffectiveClockCol: string | null;
}

export interface HwinfoCsvParseResult {
  samples: HwinfoSensorSample[];
  columns: HwinfoColumnMapping;
  totalRowsScanned: number;
  skippedFooterOrBlankRows: number;
  warnings: string[];
}

export interface MetricComparison {
  label: string;
  unit: string;
  idleMean: number | null;
  idleMax: number | null;
  workloadMean: number | null;
  workloadP95: number | null;
  workloadMax: number | null;
  deltaMean: number | null;
}

export type EmpiricalVerdictStatus = 'VERIFIED' | 'FALSIFIED' | 'INCONCLUSIVE';

export interface EmpiricalHardwareVerdict {
  id: 'power-envelope' | 'gpu-execution' | 'memory-rate' | 'thermal-throttling';
  title: string;
  status: EmpiricalVerdictStatus;
  summary: string;
}

export interface HwinfoSessionAnalysis {
  sourceKind: 'real-hwinfo-csv' | 'synthetic-self-test';
  sourceLabel: string;
  analyzedAtIso: string;
  sampleCount: number;
  idleSampleCount: number;
  workloadSampleCount: number;
  splitIndex: number;
  splitMethod: 'auto-power-step' | 'explicit-ratio';
  columns: HwinfoColumnMapping;
  warnings: string[];
  metrics: {
    cpuPackagePowerW: MetricComparison;
    cpuPackageTempC: MetricComparison;
    gpuUtilizationPct: MetricComparison;
    gpuClockMhz: MetricComparison;
    memoryClockMhz: MetricComparison;
    effectiveDdrMts: MetricComparison;
    cpuEffectiveClockMhz: MetricComparison;
  };
  throttling: {
    idleYesCount: number;
    workloadYesCount: number;
    workloadThrottlePct: number;
  };
  verdicts: EmpiricalHardwareVerdict[];
  sekedThermalGovernance: SekedEvaluation;
  seriesPreview: HwinfoSensorSample[];
}

function parseCsvLine(line: string): string[] {
  const fields: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (i + 1 < line.length && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      fields.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  fields.push(cur.trim());
  return fields;
}

function parseNum(raw: string | undefined): number | null {
  if (raw === undefined || raw === null) return null;
  const cleaned = raw.replace(/,/g, '.').replace(/[^\d.+-]/g, '');
  if (!cleaned) return null;
  const val = Number(cleaned);
  return Number.isFinite(val) ? val : null;
}

function parseYesNo(raw: string | undefined): boolean | null {
  if (!raw) return null;
  const low = raw.trim().toLowerCase();
  if (low === 'yes' || low === 'true' || low === '1') return true;
  if (low === 'no' || low === 'false' || low === '0') return false;
  return null;
}

function findHeader(headers: string[], patterns: RegExp[]): {index: number; name: string | null} {
  for (const rx of patterns) {
    const idx = headers.findIndex((h) => rx.test(h));
    if (idx !== -1) {
      return {index: idx, name: headers[idx]};
    }
  }
  return {index: -1, name: null};
}

/**
 * Parses a real HWiNFO64 / HWiNFO32 Sensors-Only CSV log file.
 * Handles UTF-8 BOM, quoted headers, localized decimal separators, and HWiNFO trailing summary rows.
 */
export function parseHwinfoSensorsCsv(csvText: string): HwinfoCsvParseResult {
  const cleanText = String(csvText || '').replace(/^\uFEFF/, '');
  const rawLines = cleanText.split(/\r?\n/);
  const nonEmptyLines = rawLines.filter((l) => l.trim().length > 0);
  if (nonEmptyLines.length < 2) {
    return {
      samples: [],
      columns: {
        dateCol: null,
        timeCol: null,
        cpuPackagePowerCol: null,
        cpuPackageTempCol: null,
        thermalThrottlingCol: null,
        gpuUtilizationCol: null,
        gpuClockCol: null,
        memoryClockCol: null,
        cpuEffectiveClockCol: null,
      },
      totalRowsScanned: Math.max(0, nonEmptyLines.length - 1),
      skippedFooterOrBlankRows: 0,
      warnings: ['CSV contains fewer than 2 non-empty lines (need header + sensor rows).'],
    };
  }

  const headers = parseCsvLine(nonEmptyLines[0]);
  const dateH = findHeader(headers, [/^date$/i]);
  const timeH = findHeader(headers, [/^time$/i, /timestamp/i]);
  const powerH = findHeader(headers, [
    /cpu\s+package\s+power/i,
    /package\s+power.*\[w\]/i,
    /ia\s+cores\s+power/i,
  ]);
  const tempH = findHeader(headers, [
    /cpu\s+package\s*\[/i,
    /cpu\s+package\s+temp/i,
    /core\s+max\s*\[/i,
    /dts.*package/i,
  ]);
  const throttleH = findHeader(headers, [
    /core\s+thermal\s+throttling/i,
    /cpu\s+thermal\s+throttling/i,
    /package.*thermal\s+throttling/i,
    /thermal\s+throttling/i,
  ]);
  const gpuUtilH = findHeader(headers, [
    /gpu\s+d3d\s+usage/i,
    /gpu\s+utilization/i,
    /gpu\s+core\s+load/i,
    /igpu.*usage/i,
  ]);
  const gpuClockH = findHeader(headers, [
    /gpu\s+clock\s*\[/i,
    /gpu\s+d3d\s+clock/i,
    /gt\s+clock/i,
    /gpu\s+effective\s+clock/i,
  ]);
  const memClockH = findHeader(headers, [
    /memory\s+clock\s*\[/i,
    /dram\s+clock/i,
    /ddr.*clock/i,
  ]);
  const cpuEffH = findHeader(headers, [
    /core\s+effective\s+clocks.*avg/i,
    /cpu\s+effective\s+clock/i,
    /core\s+clocks\s*\(avg\)/i,
    /effective\s+clock/i,
    /core\s*0\s+t0\s+effective\s+clock/i,
  ]);

  const warnings: string[] = [];
  if (powerH.index === -1) warnings.push('Missing "CPU Package Power [W]" column.');
  if (tempH.index === -1) warnings.push('Missing "CPU Package [°C]" temperature column.');
  if (gpuUtilH.index === -1) warnings.push('Missing GPU Utilization / D3D Usage column.');
  if (memClockH.index === -1) warnings.push('Missing "Memory Clock [MHz]" column.');

  const samples: HwinfoSensorSample[] = [];
  let skippedFooterOrBlankRows = 0;

  for (let r = 1; r < nonEmptyLines.length; r++) {
    const row = parseCsvLine(nonEmptyLines[r]);
    // HWiNFO appends repeated header rows at the bottom of CSV logs; skip them cleanly
    if (
      row[0] &&
      headers[0] &&
      row[0].toLowerCase() === headers[0].toLowerCase() &&
      row[1]?.toLowerCase() === headers[1]?.toLowerCase()
    ) {
      skippedFooterOrBlankRows++;
      continue;
    }

    const cpuPackagePowerW = powerH.index >= 0 ? parseNum(row[powerH.index]) : null;
    const cpuPackageTempC = tempH.index >= 0 ? parseNum(row[tempH.index]) : null;
    const thermalThrottling = throttleH.index >= 0 ? parseYesNo(row[throttleH.index]) : null;
    const gpuUtilizationPct = gpuUtilH.index >= 0 ? parseNum(row[gpuUtilH.index]) : null;
    const gpuClockMhz = gpuClockH.index >= 0 ? parseNum(row[gpuClockH.index]) : null;
    const memoryClockMhz = memClockH.index >= 0 ? parseNum(row[memClockH.index]) : null;
    const cpuEffectiveClockMhz = cpuEffH.index >= 0 ? parseNum(row[cpuEffH.index]) : null;

    const hasAnyNumeric =
      cpuPackagePowerW !== null ||
      cpuPackageTempC !== null ||
      gpuUtilizationPct !== null ||
      gpuClockMhz !== null ||
      memoryClockMhz !== null ||
      cpuEffectiveClockMhz !== null;

    if (!hasAnyNumeric) {
      skippedFooterOrBlankRows++;
      continue;
    }

    const dateStr = dateH.index >= 0 ? row[dateH.index] || '' : '';
    const timeStr = timeH.index >= 0 ? row[timeH.index] || '' : '';
    const timestamp = [dateStr, timeStr].filter(Boolean).join(' ') || `row-${samples.length + 1}`;

    samples.push({
      index: samples.length,
      timestamp,
      cpuPackagePowerW,
      cpuPackageTempC,
      thermalThrottling,
      gpuUtilizationPct,
      gpuClockMhz,
      memoryClockMhz,
      cpuEffectiveClockMhz,
    });
  }

  return {
    samples,
    columns: {
      dateCol: dateH.name,
      timeCol: timeH.name,
      cpuPackagePowerCol: powerH.name,
      cpuPackageTempCol: tempH.name,
      thermalThrottlingCol: throttleH.name,
      gpuUtilizationCol: gpuUtilH.name,
      gpuClockCol: gpuClockH.name,
      memoryClockCol: memClockH.name,
      cpuEffectiveClockCol: cpuEffH.name,
    },
    totalRowsScanned: nonEmptyLines.length - 1,
    skippedFooterOrBlankRows,
    warnings,
  };
}

function summarizeSeries(values: Array<number | null>): {
  mean: number | null;
  max: number | null;
  p95: number | null;
} {
  const nums = values.filter((v): v is number => v !== null && Number.isFinite(v));
  if (nums.length === 0) return {mean: null, max: null, p95: null};
  const sorted = [...nums].sort((a, b) => a - b);
  const sum = nums.reduce((acc, v) => acc + v, 0);
  const mean = Number((sum / nums.length).toFixed(2));
  const max = Number(sorted[sorted.length - 1].toFixed(2));
  const p95Idx = Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95));
  const p95 = Number(sorted[p95Idx].toFixed(2));
  return {mean, max, p95};
}

function compareMetric(
  label: string,
  unit: string,
  idleValues: Array<number | null>,
  workValues: Array<number | null>,
): MetricComparison {
  const idle = summarizeSeries(idleValues);
  const work = summarizeSeries(workValues);
  const deltaMean =
    idle.mean !== null && work.mean !== null
      ? Number((work.mean - idle.mean).toFixed(2))
      : null;
  return {
    label,
    unit,
    idleMean: idle.mean,
    idleMax: idle.max,
    workloadMean: work.mean,
    workloadP95: work.p95,
    workloadMax: work.max,
    deltaMean,
  };
}

function detectWorkloadSplitIndex(samples: HwinfoSensorSample[]): {
  splitIndex: number;
  method: 'auto-power-step' | 'explicit-ratio';
} {
  if (samples.length < 4) {
    return {splitIndex: Math.max(1, Math.floor(samples.length / 2)), method: 'explicit-ratio'};
  }
  const headCount = Math.max(2, Math.floor(samples.length * 0.25));
  const headPowers = samples
    .slice(0, headCount)
    .map((s) => s.cpuPackagePowerW)
    .filter((v): v is number => v !== null);

  if (headPowers.length >= 2) {
    const basePower = headPowers.reduce((a, b) => a + b, 0) / headPowers.length;
    const stepThreshold = Math.max(basePower + 4.5, basePower * 1.45);
    for (let i = headCount; i < samples.length - 1; i++) {
      const p = samples[i].cpuPackagePowerW;
      const pNext = samples[i + 1].cpuPackagePowerW;
      if (p !== null && p >= stepThreshold && (pNext === null || pNext >= stepThreshold * 0.85)) {
        return {splitIndex: i, method: 'auto-power-step'};
      }
    }
  }
  return {splitIndex: Math.floor(samples.length / 2), method: 'explicit-ratio'};
}

export function analyzeHwinfoSession(
  csvText: string,
  opts: {
    sourceKind: 'real-hwinfo-csv' | 'synthetic-self-test';
    sourceLabel: string;
    explicitSplitRatio?: number;
  },
): HwinfoSessionAnalysis {
  const parsed = parseHwinfoSensorsCsv(csvText);
  const samples = parsed.samples;

  let splitIndex = 0;
  let splitMethod: 'auto-power-step' | 'explicit-ratio' = 'explicit-ratio';
  if (
    typeof opts.explicitSplitRatio === 'number' &&
    opts.explicitSplitRatio > 0.05 &&
    opts.explicitSplitRatio < 0.95 &&
    samples.length >= 2
  ) {
    splitIndex = Math.max(1, Math.min(samples.length - 1, Math.floor(samples.length * opts.explicitSplitRatio)));
    splitMethod = 'explicit-ratio';
  } else {
    const detected = detectWorkloadSplitIndex(samples);
    splitIndex = detected.splitIndex;
    splitMethod = detected.method;
  }

  const idleSamples = samples.slice(0, splitIndex);
  const workSamples = samples.slice(splitIndex);

  const cpuPackagePowerW = compareMetric(
    'CPU Package Power',
    'W',
    idleSamples.map((s) => s.cpuPackagePowerW),
    workSamples.map((s) => s.cpuPackagePowerW),
  );
  const cpuPackageTempC = compareMetric(
    'CPU Package Temp',
    '°C',
    idleSamples.map((s) => s.cpuPackageTempC),
    workSamples.map((s) => s.cpuPackageTempC),
  );
  const gpuUtilizationPct = compareMetric(
    'GPU Utilization',
    '%',
    idleSamples.map((s) => s.gpuUtilizationPct),
    workSamples.map((s) => s.gpuUtilizationPct),
  );
  const gpuClockMhz = compareMetric(
    'GPU Clock',
    'MHz',
    idleSamples.map((s) => s.gpuClockMhz),
    workSamples.map((s) => s.gpuClockMhz),
  );
  const memoryClockMhz = compareMetric(
    'Memory Clock',
    'MHz',
    idleSamples.map((s) => s.memoryClockMhz),
    workSamples.map((s) => s.memoryClockMhz),
  );
  const effectiveDdrMts = compareMetric(
    'Effective DDR Rate',
    'MT/s',
    idleSamples.map((s) => (s.memoryClockMhz !== null ? s.memoryClockMhz * 2 : null)),
    workSamples.map((s) => (s.memoryClockMhz !== null ? s.memoryClockMhz * 2 : null)),
  );
  const cpuEffectiveClockMhz = compareMetric(
    'CPU Effective Clock',
    'MHz',
    idleSamples.map((s) => s.cpuEffectiveClockMhz),
    workSamples.map((s) => s.cpuEffectiveClockMhz),
  );

  const idleYesCount = idleSamples.filter((s) => s.thermalThrottling === true).length;
  const workloadYesCount = workSamples.filter((s) => s.thermalThrottling === true).length;
  const workloadThrottlePct =
    workSamples.length > 0 ? Number(((workloadYesCount / workSamples.length) * 100).toFixed(1)) : 0;

  // Empirical Falsification Verdicts
  const verdicts: EmpiricalHardwareVerdict[] = [];

  // 1. Power Envelope (28W vs 15W)
  if (cpuPackagePowerW.workloadMax === null || cpuPackagePowerW.workloadMean === null) {
    verdicts.push({
      id: 'power-envelope',
      title: 'TDP Envelope (28 W vs. Legacy 15 W)',
      status: 'INCONCLUSIVE',
      summary: 'No CPU Package Power [W] column present in this CSV.',
    });
  } else if (cpuPackagePowerW.workloadMax > 15.5) {
    verdicts.push({
      id: 'power-envelope',
      title: 'TDP Envelope (28 W vs. Legacy 15 W)',
      status: 'VERIFIED',
      summary: `Measured workload power peaked at ${cpuPackagePowerW.workloadMax} W (mean ${cpuPackagePowerW.workloadMean} W), confirming real package draw exceeds the legacy 15 W assumption toward the 28 W ProBook 440 G8 cTDP-up limit.`,
    });
  } else {
    verdicts.push({
      id: 'power-envelope',
      title: 'TDP Envelope (28 W vs. Legacy 15 W)',
      status: 'FALSIFIED',
      summary: `Measured workload power peaked at only ${cpuPackagePowerW.workloadMax} W (mean ${cpuPackagePowerW.workloadMean} W) — below 15.5 W, indicating the workload did not saturate the 28 W envelope or OEM PL1/PL2 capped power lower.`,
    });
  }

  // 2. Iris Xe GPU Execution Proof
  if (gpuUtilizationPct.deltaMean === null) {
    verdicts.push({
      id: 'gpu-execution',
      title: 'Intel Iris Xe Workload Execution (80 EUs)',
      status: 'INCONCLUSIVE',
      summary: 'No GPU Utilization / D3D Usage column present in this CSV.',
    });
  } else if (gpuUtilizationPct.deltaMean >= 10 && (gpuClockMhz.deltaMean === null || gpuClockMhz.deltaMean > 0)) {
    verdicts.push({
      id: 'gpu-execution',
      title: 'Intel Iris Xe Workload Execution (80 EUs)',
      status: 'VERIFIED',
      summary: `GPU utilization increased by +${gpuUtilizationPct.deltaMean}% (idle ${gpuUtilizationPct.idleMean}% → workload ${gpuUtilizationPct.workloadMean}%${gpuClockMhz.workloadMean !== null ? `, clock ${gpuClockMhz.workloadMean} MHz` : ''}), proving active iGPU workload execution.`,
    });
  } else {
    verdicts.push({
      id: 'gpu-execution',
      title: 'Intel Iris Xe Workload Execution (80 EUs)',
      status: 'FALSIFIED',
      summary: `GPU utilization delta was only ${gpuUtilizationPct.deltaMean >= 0 ? '+' : ''}${gpuUtilizationPct.deltaMean}% (workload mean ${gpuUtilizationPct.workloadMean}%). Iris Xe hardware is present, but this workload ran mostly on CPU.`,
    });
  }

  // 3. DDR4 Memory Effective Rate (~2424 vs 2667 MT/s)
  if (effectiveDdrMts.workloadMean === null) {
    verdicts.push({
      id: 'memory-rate',
      title: 'Memory Effective Rate (2424 vs. 2667 MT/s)',
      status: 'INCONCLUSIVE',
      summary: 'No Memory Clock [MHz] column present in this CSV.',
    });
  } else if (effectiveDdrMts.workloadMean < 2550) {
    verdicts.push({
      id: 'memory-rate',
      title: 'Memory Effective Rate (2424 vs. 2667 MT/s)',
      status: 'VERIFIED',
      summary: `Measured effective DDR rate under load stayed at ~${Math.round(effectiveDdrMts.workloadMean)} MT/s (${memoryClockMhz.workloadMean} MHz × 2), confirming memory runs below the legacy 2667 MT/s assumption.`,
    });
  } else {
    verdicts.push({
      id: 'memory-rate',
      title: 'Memory Effective Rate (2424 vs. 2667 MT/s)',
      status: 'FALSIFIED',
      summary: `Memory scaled up to ~${Math.round(effectiveDdrMts.workloadMean)} MT/s under load (exceeding the idle 2424 MT/s snapshot).`,
    });
  }

  // 4. Thermal Throttling Check
  if (workSamples.every((s) => s.thermalThrottling === null)) {
    verdicts.push({
      id: 'thermal-throttling',
      title: 'Thermal Throttling Stability',
      status: 'INCONCLUSIVE',
      summary: 'No Thermal Throttling [Yes/No] column present in this CSV.',
    });
  } else if (workloadYesCount === 0) {
    verdicts.push({
      id: 'thermal-throttling',
      title: 'Thermal Throttling Stability',
      status: 'VERIFIED',
      summary: `Zero thermal throttling events across ${workSamples.length} workload samples (peak package temp ${cpuPackageTempC.workloadMax ?? 'n/a'} °C).`,
    });
  } else {
    verdicts.push({
      id: 'thermal-throttling',
      title: 'Thermal Throttling Stability',
      status: 'FALSIFIED',
      summary: `Thermal throttling triggered on ${workloadYesCount}/${workSamples.length} workload samples (${workloadThrottlePct}%, peak temp ${cpuPackageTempC.workloadMax ?? 'n/a'} °C) — VEKLOM thermal governance must throttle compute duty cycle.`,
    });
  }

  // Map measured physical load into Seked 100K Deterministic Governor coordinates
  const powerNorm = Math.min(1, Math.max(0, (cpuPackagePowerW.workloadMean ?? 12) / 28));
  const tempPressure = Math.min(1, Math.max(0, ((cpuPackageTempC.workloadMax ?? 62) - 45) / 52));
  const throttlePenalty = Math.min(0.45, workloadThrottlePct / 100);
  const sekedThermalGovernance = evaluateSekedGovernor({
    energy: Math.max(0.15, Number((0.92 - powerNorm * 0.25).toFixed(2))),
    resistance: Math.min(0.99, Number((0.15 + tempPressure * 0.55 + throttlePenalty).toFixed(2))),
    clarity: parsed.warnings.length === 0 ? 0.9 : 0.65,
    drive: Math.min(0.95, Number((0.45 + powerNorm * 0.45).toFixed(2))),
    stability: Math.max(0.05, Number((0.92 - tempPressure * 0.4 - throttlePenalty).toFixed(2))),
  });

  // Downsample preview series cleanly to <= 120 points for fast canvas plotting
  const maxPts = 120;
  const stride = samples.length > maxPts ? Math.ceil(samples.length / maxPts) : 1;
  const seriesPreview = samples.filter((_, i) => i % stride === 0);

  return {
    sourceKind: opts.sourceKind,
    sourceLabel: opts.sourceLabel,
    analyzedAtIso: new Date().toISOString(),
    sampleCount: samples.length,
    idleSampleCount: idleSamples.length,
    workloadSampleCount: workSamples.length,
    splitIndex,
    splitMethod,
    columns: parsed.columns,
    warnings: parsed.warnings,
    metrics: {
      cpuPackagePowerW,
      cpuPackageTempC,
      gpuUtilizationPct,
      gpuClockMhz,
      memoryClockMhz,
      effectiveDdrMts,
      cpuEffectiveClockMhz,
    },
    throttling: {
      idleYesCount,
      workloadYesCount,
      workloadThrottlePct,
    },
    verdicts,
    sekedThermalGovernance,
    seriesPreview,
  };
}

/**
 * Ready-to-run Windows 11 PowerShell protocol for Anthony's HP ProBook 440 G8.
 * Coordinates a clean 30s Idle baseline followed by a 60s controlled local workload
 * while HWiNFO64 Sensors-Only logs all 7 target sensors to CSV.
 */
export function buildWindowsHwinfoProtocolScript(): string {
  return `# VEKLOM — HP ProBook 440 G8 HWiNFO64 Sensors-Only Controlled Experiment
# Platform baseline: i5-1135G7 (28W cTDP-up), 16GB DDR4 (~2424 MT/s), Iris Xe (80 EUs / 640 ALUs)
#
# BEFORE RUNNING:
#   1. Open HWiNFO64 -> Check "Sensors-only" -> Start.
#   2. Click "Logging Start" (bottom-right) and save as:
#        $env:USERPROFILE\\Desktop\\veklom-hwinfo-sensors.csv
#   3. Run this PowerShell script immediately after starting HWiNFO logging.

$ErrorActionPreference = "Stop"
$LogOut = Join-Path $env:USERPROFILE "Desktop\\veklom-experiment-markers.json"

Write-Host "[1/3] Capturing 30s IDLE baseline (do not touch mouse/apps)..." -ForegroundColor Cyan
$idleStart = (Get-Date).ToUniversalTime().ToString("o")
Start-Sleep -Seconds 30
$idleEnd = (Get-Date).ToUniversalTime().ToString("o")

Write-Host "[2/3] Starting 60s controlled local workload..." -ForegroundColor Yellow
$workStart = (Get-Date).ToUniversalTime().ToString("o")

# Try local Ollama if running on localhost:11434; otherwise run deterministic multi-core CPU FP64 workload
$usedOllama = $false
try {
  $tags = Invoke-RestMethod -Uri "http://127.0.0.1:11434/api/tags" -TimeoutSec 2
  if ($tags.models -and $tags.models.Count -gt 0) {
    $modelName = $tags.models[0].name
    Write-Host "  -> Detected local Ollama model: $modelName (running 3 inference bursts)" -ForegroundColor Green
    $usedOllama = $true
    for ($i = 1; $i -le 3; $i++) {
      $body = @{
        model  = $modelName
        prompt = "Derive a concise 250-word technical breakdown of deterministic finite state governance under 28W mobile TDP envelopes. Run #$i"
        stream = $false
      } | ConvertTo-Json
      $null = Invoke-RestMethod -Uri "http://127.0.0.1:11434/api/generate" -Method Post -ContentType "application/json" -Body $body -TimeoutSec 45
    }
  }
} catch {
  Write-Host "  -> Ollama not active on 127.0.0.1:11434; running 60s 8-thread deterministic compute workload..." -ForegroundColor DarkYellow
}

if (-not $usedOllama) {
  $jobs = @()
  for ($t = 0; $t -lt 8; $t++) {
    $jobs += Start-Job -ScriptBlock {
      $sw = [System.Diagnostics.Stopwatch]::StartNew()
      $acc = 1.0001
      while ($sw.Elapsed.TotalSeconds -lt 60) {
        for ($k = 0; $k -lt 200000; $k++) {
          $acc = [Math]::Sin($acc) * [Math]::Cos($acc + 0.13) + 1.00001
        }
      }
      $acc
    }
  }
  $jobs | Wait-Job | Out-Null
  $jobs | Remove-Job
}

$workEnd = (Get-Date).ToUniversalTime().ToString("o")

@{
  device        = "HP ProBook 440 G8 (i5-1135G7 / Iris Xe 80 EU)"
  workloadType  = if ($usedOllama) { "local-ollama-inference" } else { "8-thread-cpu-fp64" }
  idleStartUtc  = $idleStart
  idleEndUtc    = $idleEnd
  workStartUtc  = $workStart
  workEndUtc    = $workEnd
} | ConvertTo-Json | Set-Content -Path $LogOut -Encoding UTF8

Write-Host "[3/3] DONE! Stop HWiNFO64 logging and upload Desktop\\veklom-hwinfo-sensors.csv into VEKLOM -> Pocket Knife -> Routing." -ForegroundColor Green
`;
}

/**
 * SYNTHETIC PARSER SELF-TEST FIXTURE ONLY — NEVER PRESENTED AS ANTHONY'S LIVE DATA.
 * Mirrors exact HWiNFO64 Sensors-Only CSV header conventions for the HP ProBook 440 G8.
 */
export const SYNTHETIC_HWINFO_SELF_TEST_CSV = [
  'Date,Time,"CPU Package Power [W]","CPU Package [°C]","Core Thermal Throttling [Yes/No]","GPU D3D Usage [%]","GPU Clock [MHz]","Memory Clock [MHz]","Core Effective Clocks (avg) [MHz]"',
  '27.12.2026,01:00:00.000,4.8,44,No,3.2,300.0,1211.9,620.4',
  '27.12.2026,01:00:02.000,5.1,45,No,2.9,300.0,1211.9,645.1',
  '27.12.2026,01:00:04.000,4.9,45,No,3.5,350.0,1211.9,630.8',
  '27.12.2026,01:00:06.000,5.3,46,No,4.1,350.0,1211.9,680.2',
  '27.12.2026,01:00:08.000,5.0,45,No,3.0,300.0,1211.9,615.0',
  '27.12.2026,01:00:10.000,5.2,46,No,3.8,350.0,1211.9,655.3',
  '27.12.2026,01:00:12.000,22.4,71,No,48.5,1050.0,1211.9,3410.5',
  '27.12.2026,01:00:14.000,26.8,78,No,64.2,1200.0,1211.9,3620.8',
  '27.12.2026,01:00:16.000,27.9,83,No,71.6,1250.0,1211.9,3580.2',
  '27.12.2026,01:00:18.000,27.5,86,No,69.4,1250.0,1211.9,3515.0',
  '27.12.2026,01:00:20.000,26.1,88,Yes,66.8,1200.0,1211.9,3290.4',
  '27.12.2026,01:00:22.000,24.8,85,No,63.1,1150.0,1211.9,3340.7',
  '27.12.2026,01:00:24.000,25.4,84,No,65.0,1200.0,1211.9,3395.1',
  '27.12.2026,01:00:26.000,25.9,85,No,67.3,1200.0,1211.9,3412.6',
  'Date,Time,"CPU Package Power [W]","CPU Package [°C]","Core Thermal Throttling [Yes/No]","GPU D3D Usage [%]","GPU Clock [MHz]","Memory Clock [MHz]","Core Effective Clocks (avg) [MHz]"',
].join('\n');
