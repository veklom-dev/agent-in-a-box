import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SEQLOCK_CACHE_LINE_BYTES,
  SEQLOCK_SLOT0_OFFSET,
  SEQLOCK_SLOT1_OFFSET,
  SEQLOCK_TOTAL_BYTES,
  SeqlockTelemetryBridge,
} from './seqlockBridge';

test('SeqlockTelemetryBridge enforces 64-byte cache-line alignment and exact BigInt64 timestamps > 2^53', () => {
  assert.equal(SEQLOCK_SLOT0_OFFSET % SEQLOCK_CACHE_LINE_BYTES, 0);
  assert.equal(SEQLOCK_SLOT1_OFFSET % SEQLOCK_CACHE_LINE_BYTES, 0);
  assert.equal(SEQLOCK_TOTAL_BYTES, 192);

  const bridge = new SeqlockTelemetryBridge();
  assert.equal(bridge.isSharedMemory, true);

  // Nanosecond timestamp strictly beyond IEEE 754 MAX_SAFE_INTEGER (2^53 - 1)
  const highPrecisionNs = 1798324500123456789n;
  const seq = bridge.publish({
    timestampNs: highPrecisionNs,
    fps: 60,
    frameMs: 16.4,
    heapUsedMb: 42.5,
    rssMb: 98.2,
    eventLoopLagMs: 0.45,
    systemEpoch: 7,
    packetCount: 120,
  });

  assert.equal(seq % 2, 0);
  const res = bridge.readLatest();
  assert.equal(res.ok, true);
  assert.equal(res.retries, 0);
  assert.equal(res.frame.timestampNs, highPrecisionNs);
  assert.equal(res.frame.fps, 60);
  assert.equal(res.frame.systemEpoch, 7);
});

test('SeqlockTelemetryBridge rejects torn reads when writer holds an odd sequence counter', () => {
  const sab = new SharedArrayBuffer(SEQLOCK_TOTAL_BYTES);
  const bridge = new SeqlockTelemetryBridge(sab);
  bridge.publish({
    timestampNs: 1000n,
    fps: 59,
    frameMs: 16.9,
    heapUsedMb: 30,
    rssMb: 80,
    eventLoopLagMs: 0.2,
    systemEpoch: 1,
    packetCount: 1,
  });

  // Simulate an active writer holding an odd sequence number
  const ctrl = new Int32Array(sab, 0, 16);
  Atomics.store(ctrl, 0, 3);
  const torn = bridge.readLatest(4);
  assert.equal(torn.ok, false);
  assert.ok(torn.retries > 4);

  // Writer finishes -> reader immediately succeeds
  Atomics.store(ctrl, 0, 4);
  const clean = bridge.readLatest(4);
  assert.equal(clean.ok, true);
  assert.equal(clean.sequence, 4);
});

test('SeqlockTelemetryBridge sustains 10,000 zero-copy publish/read cycles without errors', () => {
  const bridge = new SeqlockTelemetryBridge();
  for (let i = 1; i <= 10_000; i++) {
    bridge.publish({
      timestampNs: BigInt(1_700_000_000_000_000_000) + BigInt(i),
      fps: 60,
      frameMs: 16.6,
      heapUsedMb: 44.1,
      rssMb: 96.0,
      eventLoopLagMs: 0.3,
      systemEpoch: i,
      packetCount: i,
    });
  }
  const latest = bridge.readLatest();
  assert.equal(latest.ok, true);
  assert.equal(latest.frame.packetCount, 10_000);
  assert.equal(latest.sequence, 20_000);
});
