import os from 'node:os';
import { performance } from 'node:perf_hooks';
import {
  makeRational,
  fareyMediant,
  sternBrocotPath,
  evaluateConstructiveEpistemicState,
  verifyCauchyFluxConservation,
  verifyKPositivityBarrier,
} from '../lib/epistemicMathGate';

const WARMUP = 500;
const SAMPLES = 2000;

function percentile(sorted: number[], p: number): number {
  const idx = Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length));
  return sorted[idx];
}

function bench(name: string, fn: (i: number) => void) {
  for (let i = 0; i < WARMUP; i += 1) fn(i);
  const heapBefore = process.memoryUsage().heapUsed;
  const timesUs: number[] = new Array(SAMPLES);
  for (let i = 0; i < SAMPLES; i += 1) {
    const t0 = performance.now();
    fn(i);
    timesUs[i] = (performance.now() - t0) * 1000;
  }
  const heapAfter = process.memoryUsage().heapUsed;
  timesUs.sort((a, b) => a - b);
  return {
    name,
    samples: SAMPLES,
    warmup: WARMUP,
    p50Us: Number(percentile(timesUs, 50).toFixed(3)),
    p95Us: Number(percentile(timesUs, 95).toFixed(3)),
    p99Us: Number(percentile(timesUs, 99).toFixed(3)),
    heapDeltaBytes: heapAfter - heapBefore,
  };
}

const results = [
  bench('MATH-01 fareyMediant + sternBrocotPath', (i) => {
    const a = makeRational(BigInt((i % 13) + 1), 17n);
    const b = makeRational(BigInt((i % 11) + 2), 19n);
    const m = fareyMediant(a, b);
    sternBrocotPath(m, 32);
  }),
  bench('MATH-03 evaluateConstructiveEpistemicState', (i) => {
    evaluateConstructiveEpistemicState({
      allowWitness: (i & 1) === 0,
      denyWitness: (i & 3) === 3,
      headroomMarginsBps: [BigInt((i % 500) - 25), 100n, 250n],
    });
  }),
  bench('MATH-04 verifyCauchyFluxConservation', (i) => {
    verifyCauchyFluxConservation({
      inflowsCents: [BigInt(100 + i), 50n, 25n],
      outflowsCents: [BigInt(120 + i), 25n],
      interiorDeltaCents: 30n,
    });
  }),
  bench('MATH-04 verifyKPositivityBarrier', (i) => {
    verifyKPositivityBarrier([1000n, 500n, 250n], [BigInt(-(i % 100)), -10n, 5n]);
  }),
];

console.log(
  JSON.stringify(
    {
      methodology: {
        runtime: `node ${process.version}`,
        platform: `${process.platform}/${process.arch}`,
        cpu: os.cpus()[0]?.model ?? 'unknown',
        cpuCores: os.cpus().length,
        warmupIterations: WARMUP,
        sampleCount: SAMPLES,
        timer: 'perf_hooks performance.now() (single-call resolution)',
        note: 'TypeScript implementations inspired by published mathematical research; formal verification pending.',
      },
      results,
    },
    null,
    2
  )
);
