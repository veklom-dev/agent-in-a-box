/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ATOMIC_STREAM_PROTOCOL,
  AtomicPriorityLaneManager,
  buildAtomicFrame,
  computeAtomicBackoffMs,
  DEFAULT_FALLBACK_STREAM_MODEL,
  DEFAULT_PRIMARY_STREAM_MODEL,
  isRetryableStreamError,
  isRetryableStreamStatus,
  normalizePriorityTier,
  QUANTUM_API_ADAPTER_MANIFEST,
  QUANTUM_PQC_SUITE,
  resolveFallbackModelChain,
  verifyAtomicFrameChain,
} from './atomicQuantumStream';

test('AtomicPriorityLaneManager puts atomic-front straight to front and preempts superseded session streams', () => {
  const mgr = new AtomicPriorityLaneManager();

  const bg = mgr.admit({
    streamId: 'bg-1',
    sessionId: 'sess-bg',
    lane: 'background',
  });
  const first = mgr.admit({
    streamId: 'chat-1',
    sessionId: 'sess-user',
    lane: 'standard',
  });
  assert.equal(first.preemptedPrior, false);
  assert.equal(first.controller.signal.aborted, false);

  // Atomic front request on same session immediately preempts chat-1 and ranks ahead of bg-1
  const atomic = mgr.admit({
    streamId: 'chat-2-atomic',
    sessionId: 'sess-user',
    lane: 'atomic-front',
  });
  assert.equal(atomic.preemptedPrior, true);
  assert.equal(atomic.priorityRank, 0);
  assert.equal(first.controller.signal.aborted, true);

  const ordered = mgr.getOrderedActiveStreams();
  assert.equal(ordered[0].streamId, 'chat-2-atomic');
  assert.equal(ordered[1].streamId, 'bg-1');
  assert.equal(bg.priorityRank, 2);

  mgr.recordRecovery();
  const metrics = mgr.getMetrics();
  assert.equal(metrics.preemptedCount, 1);
  assert.equal(metrics.recoveredFailures, 1);
  assert.equal(metrics.atomicFrontCount, 1);

  mgr.release('chat-2-atomic');
  mgr.release('bg-1');
  assert.equal(mgr.getMetrics().activeCount, 0);
});

test('Atomic quantum stream frames maintain tamper-evident RFC-8785 digest chain with PQC metadata', () => {
  const f0 = buildAtomicFrame({
    streamId: 's-100',
    sessionId: 'sess-1',
    idempotencyKey: 'idem-1',
    lane: 'atomic-front',
    seq: 0,
    epoch: 3,
    kind: 'admit',
    prevDigest: 'genesis:atomic-quantum-v1',
    model: DEFAULT_PRIMARY_STREAM_MODEL,
    attempt: 1,
    timestampIso: '2026-12-26T23:10:00.000Z',
  });
  const f1 = buildAtomicFrame({
    streamId: 's-100',
    sessionId: 'sess-1',
    idempotencyKey: 'idem-1',
    lane: 'atomic-front',
    seq: 1,
    epoch: 3,
    kind: 'complete',
    prevDigest: f0.digest,
    model: DEFAULT_PRIMARY_STREAM_MODEL,
    timestampIso: '2026-12-26T23:10:02.000Z',
  });

  assert.equal(f0.protocol, ATOMIC_STREAM_PROTOCOL);
  assert.equal(f0.pqcSuite, QUANTUM_PQC_SUITE);
  assert.equal(verifyAtomicFrameChain([f0, f1]).valid, true);

  // Tampering with frame message invalidates digest chain fail-closed
  const tampered = {...f1, message: 'injected'};
  const check = verifyAtomicFrameChain([f0, tampered]);
  assert.equal(check.valid, false);
  assert.equal(check.brokenAtSeq, 1);
});

test('resolveFallbackModelChain upgrades legacy gemini-3.8-flash to helium -> flash-lite failover chain', () => {
  const chain = resolveFallbackModelChain('gemini-3.8-flash');
  assert.deepEqual(chain, [DEFAULT_PRIMARY_STREAM_MODEL, DEFAULT_FALLBACK_STREAM_MODEL]);

  assert.equal(normalizePriorityTier('0-ATOMIC-FRONT'), 'atomic-front');
  assert.equal(isRetryableStreamStatus(502), true);
  assert.equal(isRetryableStreamStatus(503), true);
  assert.equal(isRetryableStreamStatus(400), false);
  assert.equal(isRetryableStreamError(new Error('HTTP 502 Bad Gateway')), true);
  assert.equal(isRetryableStreamError(new Error('API_KEY_INVALID')), false);
  assert.ok(computeAtomicBackoffMs(0) < computeAtomicBackoffMs(2));
  assert.equal(QUANTUM_API_ADAPTER_MANIFEST.length, 3);
});
