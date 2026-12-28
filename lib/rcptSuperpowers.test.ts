/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BREZOLIN_HORIZON_SEC,
  PrefixLockCacheGate,
  RCPT_1423_TASK_COUNT,
  RING3_ARENA_CAPACITY_BYTES,
  Ring3MonotonicArena,
  SPSC_RING_SLOTS,
  ShadowOverlayManager,
  SpscRingBuffer32,
  TieredProofTraceCache,
  evaluateBranchlessPccLut,
  evaluateBrezolinSolvency,
  evaluateDualLeaseStatus,
  evaluateDynamicHepoeGuard,
  evaluateGreenSarcTrajectory,
  evaluateStalenessGuard,
  evaluateTwoPlaneCartridgeSuite,
  runConstantTimeLutFalsifier,
  runRcpt1423VerificationSuite,
  verifyIso01MonotonicCommits,
} from './rcptSuperpowers';

test('runRcpt1423VerificationSuite passes CE-VER-01, CE-VER-02, CE-VER-03, and staleness guard', () => {
  const report = runRcpt1423VerificationSuite({
    seeds: [142301, 142302],
    observedTelemetryAgeMs: 4.2,
  });
  assert.equal(report.schema, 'veklom.rcpt1423.v2');
  assert.equal(report.allPassed, true);
  assert.equal(report.ceVer01.bitExactReplay, true);
  assert.equal(report.ceVer01.distinctSeedSensitivity, true);
  assert.equal(report.ceVer01.digestSeedARun1, report.ceVer01.digestSeedARun2);
  assert.notEqual(report.ceVer01.digestSeedARun1, report.ceVer01.digestSeedBRun1);

  assert.equal(report.ceVer02.passed, true);
  assert.equal(report.ceVer02.tornSnapshots, 0);
  assert.ok(report.ceVer02.rejectedStaleWrites > 0);

  assert.equal(report.ceVer03.passed, true);
  assert.equal(report.ceVer03.passedTasks, RCPT_1423_TASK_COUNT);
  assert.equal(report.ceVer03.totalTasks, 24);
  assert.equal(report.stalenessGuard.action, 'ALLOW');
  assert.match(report.bundleDigest, /^sha256:[0-9a-f]{16,}$/);
  const reportRepeat = runRcpt1423VerificationSuite({
    seeds: [142301, 142302],
    observedTelemetryAgeMs: 4.2,
  });
  assert.equal(report.bundleDigest, reportRepeat.bundleDigest);
});

test('evaluateStalenessGuard fails closed past 50ms and verifyIso01MonotonicCommits enforces 0% torn snapshots', () => {
  assert.equal(evaluateStalenessGuard(50).action, 'ALLOW');
  assert.equal(evaluateStalenessGuard(50.1).action, 'FAIL_CLOSED_STALE');
  assert.equal(evaluateStalenessGuard(Number.NaN).action, 'FAIL_CLOSED_STALE');

  const staleReport = runRcpt1423VerificationSuite({observedTelemetryAgeMs: 65});
  assert.equal(staleReport.allPassed, false);
  assert.equal(staleReport.stalenessGuard.action, 'FAIL_CLOSED_STALE');

  const iso = verifyIso01MonotonicCommits(60);
  assert.equal(iso.passed, true);
  assert.equal(iso.tornSnapshots, 0);
  assert.equal(iso.rejectedStaleWrites, 10);
});

test('Ring3MonotonicArena enforces 64KB capacity, monotonic offsets, payload fidelity, and zeroizeReset', () => {
  const arena = new Ring3MonotonicArena();
  assert.equal(arena.getSnapshot().capacityBytes, RING3_ARENA_CAPACITY_BYTES);

  const p1 = new TextEncoder().encode('veklom-slot-alpha');
  const p2 = new TextEncoder().encode('veklom-slot-beta-extended');
  const r1 = arena.allocate(p1, 0x1426);
  const r2 = arena.allocate(p2, 0x1427);

  assert.equal(r1.offset, 0);
  assert.equal(r1.monotonicInvariantHeld, true);
  assert.ok(r2.offset > r1.offset);
  assert.equal(r2.parentOffset, r1.offset);
  assert.equal(r2.monotonicInvariantHeld, true);

  assert.equal(new TextDecoder().decode(arena.readSlotPayload(r1.offset)), 'veklom-slot-alpha');
  assert.equal(
    new TextDecoder().decode(arena.readSlotPayload(r2.offset)),
    'veklom-slot-beta-extended',
  );

  // Overflow throws RangeError
  assert.throws(() => arena.allocate(new Uint8Array(RING3_ARENA_CAPACITY_BYTES)), RangeError);

  const afterReset = arena.zeroizeReset();
  assert.equal(afterReset.usedBytes, 0);
  assert.equal(afterReset.allocationCount, 0);
  assert.equal(afterReset.zeroizeCount, 1);
  assert.equal(afterReset.monotonicViolations, 0);
  assert.equal(afterReset.allBytesZeroAfterReset, true);
});

test('evaluateGreenSarcTrajectory reduces quadratic tokens to O(n) and trips 1.5x depth breaker', () => {
  const linear = evaluateGreenSarcTrajectory({
    trajectorySteps: 12,
    expectedDepth: 12,
  });
  assert.equal(linear.circuitBreakerTripped, false);
  assert.equal(linear.verdict, 'LINEAR_SCOPED');
  assert.equal(linear.breakerDepthLimit, 18);
  assert.ok(linear.scopedLinearTokens < linear.baselineQuadraticTokens);
  assert.ok(linear.tokenSavingsPct > 50);
  assert.ok(linear.capacityMultiplier > 2);

  const tripped = evaluateGreenSarcTrajectory({
    trajectorySteps: 24,
    expectedDepth: 12,
  });
  assert.equal(tripped.circuitBreakerTripped, true);
  assert.equal(tripped.verdict, 'BREAKER_TRIPPED');
  assert.ok(tripped.tokenSavingsPct > linear.tokenSavingsPct);
});

test('evaluateBrezolinSolvency transitions SOLVENT -> ADIAPHORIC_THROTTLE -> GNOM_DECAY_RESET', () => {
  const solvent = evaluateBrezolinSolvency({
    elapsedSec: 300,
    omegaFriction: 0.12,
    monotonicTick: 10,
  });
  assert.equal(solvent.state, 'SOLVENT');
  assert.equal(solvent.kvCachePrefixInvariant, true);
  assert.ok(solvent.hepoeEntropyPct < 30);

  const throttle = evaluateBrezolinSolvency({
    elapsedSec: 1200,
    omegaFriction: 0.48,
    monotonicTick: 42,
  });
  assert.equal(throttle.state, 'ADIAPHORIC_THROTTLE');
  assert.ok(throttle.hepoeEntropyPct >= 30 && throttle.hepoeEntropyPct < 55);

  const reset = evaluateBrezolinSolvency({
    elapsedSec: BREZOLIN_HORIZON_SEC,
    omegaFriction: 0.3,
    monotonicTick: 100,
  });
  assert.equal(reset.state, 'GNOM_DECAY_RESET');
  assert.equal(reset.remainingSec, 0);
});

test('ShadowOverlayManager preserves immutable cold base, enforces critic gate, and executes atomic cutover', () => {
  const mgr = new ShadowOverlayManager();
  const baseDigest = mgr.getState().coldBase.digest;
  assert.equal(mgr.getState().activePointerId, 'cold-axiom-v1');
  assert.equal(mgr.getState().shadowDepth, 0);

  // Invalid candidate (KIFS > 8) rejected by deterministic critic gate
  const rejected = mgr.stageCandidate({kifsMaxIterations: 16});
  assert.equal(rejected.staged, false);
  assert.equal(rejected.criticPassed, false);
  assert.equal(mgr.getState().shadowDepth, 0);

  // Valid candidate stages at bounded depth-1
  const staged = mgr.stageCandidate({kifsMaxIterations: 7, stalenessGuardMs: 40});
  assert.equal(staged.staged, true);
  assert.equal(staged.criticPassed, true);
  assert.ok(staged.criticLatencyMs < 50);
  assert.equal(staged.state.shadowDepth, 1);
  assert.equal(staged.state.stagedShadow?.id, 'shadow-overlay-v2');

  // Atomic cutover updates active pointer without mutating coldBase
  const cutover = mgr.commitAtomicCutover();
  assert.equal(cutover.committed, true);
  assert.equal(cutover.state.activePointerId, 'shadow-overlay-v2');
  assert.equal(cutover.state.shadowDepth, 0);
  assert.equal(cutover.state.coldBase.digest, baseDigest);
  assert.equal(cutover.state.coldBase.payload.kifsMaxIterations, 8);

  // Rollback restores cold base instantaneously
  const rolledBack = mgr.rollbackToColdBase();
  assert.equal(rolledBack.activePointerId, 'cold-axiom-v1');
  assert.equal(rolledBack.coldBase.digest, baseDigest);
});

test('SpscRingBuffer32 coalesces 10,000 burst updates within 16.6ms budget and zero torn reads (RCPT-1439)', () => {
  const ring = new SpscRingBuffer32();
  const snap = ring.runBurstSimulation(10_000, 6);
  assert.equal(snap.capacitySlots, SPSC_RING_SLOTS);
  assert.equal(snap.occupiedSlots, 0);
  assert.equal(snap.tornReads, 0);
  assert.equal(snap.within16MsBudget, true);
  assert.ok(snap.totalProduced >= 9996);
  assert.ok(snap.staleDropRatePct > 99);
});

test('runConstantTimeLutFalsifier executes 1,000 cases with 0% bypass and 0% false positives (RCPT-1438/1439)', () => {
  assert.equal(
    evaluateBranchlessPccLut({burstOverflow: false, schemaDrift: false, unverifiedScope: false}).decision,
    'ALLOW',
  );
  assert.equal(
    evaluateBranchlessPccLut({burstOverflow: true, schemaDrift: false, unverifiedScope: false}).decision,
    'BLOCK',
  );
  assert.equal(evaluateBranchlessPccLut(null).decision, 'BLOCK');
  assert.equal(
    evaluateBranchlessPccLut({burstOverflow: false, schemaDrift: false, unverifiedScope: false}, true).ruleId,
    'E_STOP_HALTED',
  );

  const report = runConstantTimeLutFalsifier();
  assert.equal(report.schema, 'veklom.pcc.falsifier.1000.v1');
  assert.equal(report.lutBytes, 48);
  assert.equal(report.totalCases, 1000);
  assert.equal(report.bypassCount, 0);
  assert.equal(report.bypassRatePct, 0);
  assert.equal(report.benignFalsePositives, 0);
  assert.equal(report.benignFalsePositiveRatePct, 0);
  assert.equal(report.verdict, 'FALSIFIED_KEEP');
  assert.match(report.humanMachineParityHash, /^parity:sha256:[0-9a-f]{16,}$/);
});

test('PrefixLockCacheGate detects prefix drift and serves content-addressed proof-trace cache hits (RCPT-1410)', () => {
  const gate = new PrefixLockCacheGate('STATIC_CONSTITUTION_LOCK');
  assert.equal(gate.verifyPrefixHead('STATIC_CONSTITUTION_LOCK').intact, true);
  assert.equal(gate.verifyPrefixHead('MUTATED_DYNAMIC_PREFIX').intact, false);
  assert.equal(gate.getSnapshot().prefixLeakAlerts, 1);

  const first = gate.lookupOrComputeTrace('CLAUSE-A', 42);
  const second = gate.lookupOrComputeTrace('CLAUSE-A', 42);
  assert.equal(first.hit, false);
  assert.equal(second.hit, true);
  assert.equal(first.traceDigest, second.traceDigest);
  assert.equal(gate.getSnapshot().cacheHitRatePct, 50);
});

test('evaluateDualLeaseStatus distinguishes studio-120m and watch-4h workforce policies', () => {
  const studio = evaluateDualLeaseStatus('studio-120m', 45);
  assert.equal(studio.zoneAuthority, 'ZONE_3_STUDIO_OPEN');
  assert.equal(studio.leaseCapMinutes, 120);
  assert.equal(studio.remainingMinutes, 75);
  assert.equal(studio.handoverRequired, false);

  const watchOver = evaluateDualLeaseStatus('watch-4h', 250);
  assert.equal(watchOver.zoneAuthority, 'ZONE_2_WATCH_BOUNDED');
  assert.equal(watchOver.leaseCapMinutes, 240);
  assert.equal(watchOver.remainingMinutes, 0);
  assert.equal(watchOver.handoverRequired, true);
});

test('TieredProofTraceCache routes lightweight proofs to L1, complex proofs to Merkle DAG, detects collisions, and bypasses >50% churn (RCPT-1418)', () => {
  const cache = new TieredProofTraceCache(10); // LRU cap = 8
  const l1Miss = cache.lookupOrStore({clauseKey: 'small-1', clauseCount: 4, seeds: [101, 202]});
  assert.equal(l1Miss.tier, 'L1_FAST_MAP');
  assert.equal(l1Miss.hit, false);

  const l1Hit = cache.lookupOrStore({clauseKey: 'small-1', clauseCount: 4, seeds: [101, 202]});
  assert.equal(l1Hit.tier, 'L1_FAST_MAP');
  assert.equal(l1Hit.hit, true);
  assert.equal(l1Hit.digest, l1Miss.digest);

  // Payload mismatch on same key triggers collision alert
  const l1Collision = cache.lookupOrStore({
    clauseKey: 'small-1',
    clauseCount: 4,
    seeds: [101, 202],
    payloadTag: 'mutated',
  });
  assert.equal(l1Collision.collisionDetected, true);
  assert.equal(l1Collision.hit, false);

  const dagMiss = cache.lookupOrStore({clauseKey: 'complex-1', clauseCount: 16, seeds: [303, 404]});
  assert.equal(dagMiss.tier, 'MERKLE_DAG');
  assert.equal(dagMiss.hit, false);
  const dagHit = cache.lookupOrStore({clauseKey: 'complex-1', clauseCount: 16, seeds: [303, 404]});
  assert.equal(dagHit.tier, 'MERKLE_DAG');
  assert.equal(dagHit.hit, true);

  // Trigger >50% churn bypass
  cache.recordInvalidation(25);
  const bypassed = cache.lookupOrStore({clauseKey: 'churn-1', clauseCount: 4, seeds: [9, 10]});
  assert.equal(bypassed.tier, 'CHURN_BYPASS');
  assert.equal(cache.getSnapshot().churnBypassActive, true);
});

test('evaluateDynamicHepoeGuard triggers early reset on HEPOE > 0.30 and falls back on high monitor overhead (RCPT-1416)', () => {
  const ok = evaluateDynamicHepoeGuard({
    hepoe: 0.14,
    elapsedMinutes: 25,
    monitorCpuPct: 4.2,
    busLatencyMs: 6.5,
  });
  assert.equal(ok.decision, 'ALLOW');

  const earlyReset = evaluateDynamicHepoeGuard({
    hepoe: 0.36,
    elapsedMinutes: 18,
    monitorCpuPct: 3.1,
    busLatencyMs: 4.0,
  });
  assert.equal(earlyReset.decision, 'RESET_REQUIRED');
  assert.equal(earlyReset.triggerRule, 'DYNAMIC_HEPOE_EXCEEDED_0_30');

  const fallback = evaluateDynamicHepoeGuard({
    hepoe: 0.12,
    elapsedMinutes: 30,
    monitorCpuPct: 14.5,
    busLatencyMs: 8.0,
  });
  assert.equal(fallback.decision, 'FALLBACK_WATCHDOG');
  assert.equal(fallback.triggerRule, 'MONITOR_CPU_OVER_10PCT');
});

test('evaluateTwoPlaneCartridgeSuite passes all 14 RCPT-1410..1417 branchless 48B LUT guards', () => {
  const report = evaluateTwoPlaneCartridgeSuite();
  assert.equal(report.totalCartridges, 14);
  assert.equal(report.passedCartridges, 14);
  assert.equal(report.allPassed, true);
  for (const check of report.checks) {
    assert.equal(check.benignVerdict, 'ALLOW');
    assert.equal(check.adversarialVerdict, 'BLOCK');
    assert.equal(check.lutBytes, 48);
  }
});


