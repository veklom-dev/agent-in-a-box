/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  decodeSekedStateId,
  DEFAULT_CERAS_ADAPTERS,
  encodeSekedStateId,
  evaluateCerasVsLora,
  evaluateSekedGovernor,
  GOLDEN_MEAN_EQUILIBRIUM,
  MlDsaAsyncQueue,
  SEKED_CONTROL_BUDGET_MS,
  SEKED_TOTAL_STATES,
} from './sekedGovernor';

test('Seked 100,000-state coordinate encoder/decoder is exact and bijective', () => {
  assert.equal(SEKED_TOTAL_STATES, 100_000);
  const samples = [
    {energy: 0, resistance: 0, clarity: 0, drive: 0, stability: 0},
    {energy: 9, resistance: 9, clarity: 9, drive: 9, stability: 9},
    GOLDEN_MEAN_EQUILIBRIUM,
    {energy: 4, resistance: 7, clarity: 2, drive: 8, stability: 3},
  ];
  for (const s of samples) {
    const id = encodeSekedStateId(s);
    assert.ok(id >= 0 && id < SEKED_TOTAL_STATES);
    assert.deepEqual(decodeSekedStateId(id), s);
  }
  assert.equal(encodeSekedStateId({energy: 9, resistance: 9, clarity: 9, drive: 9, stability: 9}), 99_999);
});

test('Seked governor enforces Aristotelian Golden Mean & deterministic overrides', () => {
  // Golden Mean -> GRIND with full bounded budget and sub-100ms latency
  const nominal = evaluateSekedGovernor(GOLDEN_MEAN_EQUILIBRIUM);
  assert.equal(nominal.directive, 'GRIND');
  assert.equal(nominal.autonomyOverridden, false);
  assert.equal(nominal.executionFirewallAllowed, true);
  assert.equal(nominal.tokenBudgetCap, 8192);
  assert.ok(nominal.withinRealTimeBudget);
  assert.ok(nominal.controlLoopLatencyMs < SEKED_CONTROL_BUDGET_MS);
  assert.equal(nominal.goldenMeanScore, 100);

  // High friction -> deterministic STABILIZE override with locked token budget
  const highFriction = evaluateSekedGovernor({
    energy: 6,
    resistance: 8,
    clarity: 7,
    drive: 7,
    stability: 5,
  });
  assert.equal(highFriction.directive, 'STABILIZE');
  assert.equal(highFriction.autonomyOverridden, true);
  assert.equal(highFriction.tokenBudgetCap, 512);

  // Low clarity -> deterministic CLARIFY override
  const lowClarity = evaluateSekedGovernor({
    energy: 7,
    resistance: 2,
    clarity: 2,
    drive: 6,
    stability: 7,
  });
  assert.equal(lowClarity.directive, 'CLARIFY');
  assert.equal(lowClarity.autonomyOverridden, true);
  assert.equal(lowClarity.tokenBudgetCap, 1024);

  // Critical instability -> deterministic HALT + firewall lock + 0 token budget
  const critical = evaluateSekedGovernor({
    energy: 2,
    resistance: 9,
    clarity: 4,
    drive: 8,
    stability: 1,
  });
  assert.equal(critical.directive, 'HALT');
  assert.equal(critical.executionFirewallAllowed, false);
  assert.equal(critical.tokenBudgetCap, 0);

  // E-Stop always overrides to HALT fail-closed
  const estop = evaluateSekedGovernor(GOLDEN_MEAN_EQUILIBRIUM, {eStopHalted: true});
  assert.equal(estop.directive, 'HALT');
  assert.equal(estop.executionFirewallAllowed, false);
  assert.equal(estop.tokenBudgetCap, 0);
});

test('CERAS maintains 1/8th parameter budget with frozen base weights and avoids LoRA state collapse', () => {
  const summary = evaluateCerasVsLora(DEFAULT_CERAS_ADAPTERS, 32);
  assert.equal(summary.baseWeightsFrozen, true);
  assert.equal(summary.parameterEfficiencyMultiple, 8);
  assert.equal(summary.parameterBudgetRatio, 0.125);
  assert.equal(summary.totalActiveParamsK * 8, summary.equivalentLora512ParamsK);

  const deepPoint = summary.curve[summary.curve.length - 1];
  assert.equal(deepPoint.loraStateCollapsed, true);
  assert.ok(deepPoint.cerasDynamicCoherencePct > 90);
  assert.ok(deepPoint.cerasDynamicCoherencePct > deepPoint.loraRank512CoherencePct + 40);
});

test('ML-DSA async deli-ticket queue shields <100ms Seked loop from heavy signing latency', async () => {
  const queue = new MlDsaAsyncQueue();
  const evalResult = evaluateSekedGovernor(GOLDEN_MEAN_EQUILIBRIUM);

  // Enqueue a heavy 120ms simulated ML-DSA signing spike (exceeding 100ms control loop budget)
  const ticket = queue.enqueue({
    stateId: evalResult.stateId,
    directive: evalResult.directive,
    payloadDigest: evalResult.rfc8785Digest,
    controlLoopLatencyMs: evalResult.controlLoopLatencyMs,
    simulatedCryptoWorkMs: 120,
  });

  // Control loop must return immediately (<100ms) with ticket queued/signing
  assert.ok(ticket.enqueueLatencyMs < SEKED_CONTROL_BUDGET_MS);
  const immediateSnap = queue.getSnapshot();
  assert.equal(immediateSnap.controlLoopStallCount, 0);
  assert.equal(immediateSnap.pqcStallsShielded, 1);
  assert.ok(immediateSnap.maxControlLoopLatencyMs < SEKED_CONTROL_BUDGET_MS);

  // Wait for async worker to seal the deli ticket off the real-time path
  await new Promise((r) => setTimeout(r, 175));
  const afterSnap = queue.getSnapshot();
  assert.equal(afterSnap.sealedCount, 1);
  assert.equal(afterSnap.recentTickets[0].status, 'SEALED');
  assert.ok(afterSnap.recentTickets[0].signaturePreview?.startsWith('mldsa65:'));
});
