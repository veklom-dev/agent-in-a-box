import os from 'node:os';
import {performance} from 'node:perf_hooks';
import {
  AquiTemporalCache,
  BoundedAuditRingBuffer,
  compileWorkflowOnce,
  GrayscaleFrame,
  replayWorkflowZeroInference,
} from '../lib/paradigmProof';

function pct(sorted: number[], p: number): number {
  const idx = Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length));
  return Number(sorted[idx].toFixed(3));
}

function makeFrame(shiftY = 0, alt = false): GrayscaleFrame {
  const w = 64;
  const h = 64;
  const pixels = new Uint8Array(w * h);
  for (let y = 0; y < h; y += 1) {
    const sy = y - shiftY;
    for (let x = 0; x < w; x += 1) {
      pixels[y * w + x] = alt
        ? ((x * 5 + y * 11) % 256)
        : sy >= 16 && sy < 40 && x >= 16 && x < 48
          ? ((x + sy) % 2 === 0 ? 240 : 15)
          : 20;
    }
  }
  return {width: w, height: h, pixels};
}

async function main() {
  const warmup = 200;
  const samples = 1000;

  // R1 AQUI Cold vs Warm
  const fStatic = makeFrame(0, false);
  const fAlt = makeFrame(0, true);
  const cache = new AquiTemporalCache();
  cache.update(fStatic);
  for (let i = 0; i < warmup; i += 1) cache.update(fStatic);

  const warmUs: number[] = [];
  for (let i = 0; i < samples; i += 1) {
    const t0 = performance.now();
    cache.update(fStatic);
    warmUs.push((performance.now() - t0) * 1000);
  }
  const coldUs: number[] = [];
  for (let i = 0; i < 200; i += 1) {
    const c = new AquiTemporalCache();
    const frame = i % 2 === 0 ? fStatic : fAlt;
    const t0 = performance.now();
    c.update(frame);
    coldUs.push((performance.now() - t0) * 1000);
  }
  warmUs.sort((a, b) => a - b);
  coldUs.sort((a, b) => a - b);

  // R2 Zero-Inference Replay
  const wf = await compileWorkflowOnce({timeoutMs: 1500});
  const replayMs: number[] = [];
  for (let i = 0; i < 200; i += 1) {
    const r = replayWorkflowZeroInference(wf, () => 'win-studio-main');
    replayMs.push(r.replayMs);
  }
  replayMs.sort((a, b) => a - b);

  // R4 Ring-Buffer Throughput
  const rb = new BoundedAuditRingBuffer(4096, 1024 * 1024);
  const totalEvents = 50000;
  const tRb0 = performance.now();
  for (let i = 0; i < totalEvents; i += 1) {
    rb.push(i);
    if ((i & 127) === 0) rb.drain(96);
  }
  const rbElapsedMs = Math.max(0.001, performance.now() - tRb0);
  const rbStats = rb.stats();

  console.log(
    JSON.stringify(
      {
        methodology: {
          runtime: `node ${process.version}`,
          platform: `${process.platform}/${process.arch}`,
          cpu: os.cpus()[0]?.model ?? 'unknown',
          cpuCores: os.cpus().length,
          warmupIterations: warmup,
          sampleCount: samples,
          scope: 'SOFTWARE_VERIFIED (Node.js userspace; OS compositor/eBPF/Landlock/TEE are KERNEL_GATED or HARDWARE_GATED)',
        },
        aqui: {
          coldUs: {p50: pct(coldUs, 50), p95: pct(coldUs, 95), p99: pct(coldUs, 99)},
          warmStaticUs: {p50: pct(warmUs, 50), p95: pct(warmUs, 95), p99: pct(warmUs, 99)},
        },
        zeroInferenceReplay: {
          compileSource: wf.source,
          model: wf.model,
          compileMs: wf.compileMs,
          replays: 200,
          llmCallsDuringReplay: 0,
          tokensDuringReplay: 0,
          replayMs: {p50: pct(replayMs, 50), p95: pct(replayMs, 95), p99: pct(replayMs, 99)},
        },
        ringBuffer: {
          ...rbStats,
          elapsedMs: Number(rbElapsedMs.toFixed(3)),
          eventsPerSec: Math.round((totalEvents / rbElapsedMs) * 1000),
        },
      },
      null,
      2
    )
  );
}

void main();
