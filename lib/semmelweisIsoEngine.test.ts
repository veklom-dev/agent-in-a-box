import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CENTERPIECE_SCENARIOS,
  LANDAUER_COMMITMENT_BYTES,
  RetirementMonitor,
  computeRecombinantKinetics,
  executeOnceCompute,
  runCenterpieceScenarioDemo,
  runHopfieldErrorSquaringExperiment,
  runNonStationaryDriftBenchmark,
  runSemmelweisIsoBareMetalBenchmark,
  verifySuccinctCommitment,
} from './semmelweisIsoEngine';

test('Recombinant Kinetics computes decay retention and Inverted-U peak synthesis zone', () => {
  const peak = computeRecombinantKinetics({ familiarities: [0.92, 0.88, 0.78, 0.72], tailNovelty: 0.78, lambda: 0.18, tYears: 2.5, leaseMinutes: 120 });
  assert.equal(peak.compositeFamiliarity, 0.825);
  assert.equal(peak.discoveryZone, 'PEAK_SYNTHESIS');
  assert.equal(peak.optimalTension, true);
  assert.ok(peak.retentionFraction > 0.63 && peak.retentionFraction < 0.64);

  const sat = computeRecombinantKinetics({ familiarities: [0.9, 0.8], tailNovelty: 0.78, leaseMinutes: 300 });
  assert.equal(sat.discoveryZone, 'CONTEXT_SATURATION_DRIFT');
  assert.ok(sat.driftRiskPct > peak.driftRiskPct);
});

test('ISO-06 Hopfield squares orthogonal errors & falsifies correlated stages', () => {
  const orth = runHopfieldErrorSquaringExperiment({ trials: 20_000, stage1FpRate: 0.08, stage2FpRate: 0.08, correlated: false });
  assert.equal(orth.passed, true);
  assert.equal(orth.verdict, 'PROOFREAD_SQUARED_PASS');
  assert.ok(orth.reductionFactor >= 5);

  const corr = runHopfieldErrorSquaringExperiment({ trials: 20_000, stage1FpRate: 0.08, stage2FpRate: 0.08, correlated: true });
  assert.equal(corr.passed, true);
  assert.equal(corr.verdict, 'FALSIFIED_CORRELATED_STAGES');
});

test('ISO-07 RetirementMonitor auto-retires >5% FP and >30d rules; stigmergy beats static under drift', () => {
  const mon = new RetirementMonitor(0.05, 30);
  assert.equal(mon.evaluate({ ruleId: 'ok', falsePositives: 1, totalChecks: 100, reviewAgeDays: 10 }).retired, false);
  assert.equal(mon.evaluate({ ruleId: 'fp', falsePositives: 6, totalChecks: 100, reviewAgeDays: 10 }).retired, true);
  assert.equal(mon.evaluate({ ruleId: 'age', falsePositives: 0, totalChecks: 100, reviewAgeDays: 31 }).retired, true);

  const drift = runNonStationaryDriftBenchmark({ steps: 400, switches: 4 });
  assert.equal(drift.passed, true);
  assert.ok(drift.stigmergyAccuracyPct > drift.staticMemoryAccuracyPct);
});

test('ISO-09 Landauer commitment is 258 bytes and rejects 1-bit tamper', () => {
  const out = executeOnceCompute(42, 24);
  assert.equal(out.commitmentBytes, LANDAUER_COMMITMENT_BYTES);
  assert.equal(verifySuccinctCommitment(out.digest, out.commitment), true);
  const bad = out.commitment.slice(0, 6) + (out.commitment[6] === '0' ? '1' : '0') + out.commitment.slice(7);
  assert.equal(verifySuccinctCommitment(out.digest, bad), false);
});

test('Full bare-metal benchmark & all 5 centerpiece vertical demos pass', () => {
  const bm = runSemmelweisIsoBareMetalBenchmark();
  assert.equal(bm.allPassed, true);
  assert.equal(bm.iso05.passed, true);
  assert.equal(bm.iso08.passed, true);
  assert.equal(bm.iso09.passed, true);
  assert.equal(bm.rfc8785Sha256.length, 64);

  for (const id of CENTERPIECE_SCENARIOS) {
    const demo = runCenterpieceScenarioDemo(id);
    assert.ok(demo);
    assert.equal(demo.commitmentVerified, true);
  }
  assert.equal(runCenterpieceScenarioDemo('non-existent'), null);
});
