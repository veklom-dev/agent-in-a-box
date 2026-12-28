import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SEKED_SCENARIO_PRESETS,
  compileSekedState,
  computeFiniteSampleCollapseBound,
  computeHillFilter,
  computeSavitzkyGolayMomentum,
  computeSymplecticLogDetError,
  deriveSekedSensorsFromSubsea,
  estimateNoisyCoconutErrorPct,
  issueSingleUseCappoPermit,
  runSekedBoundaryAudit,
} from './sekedCompiler';
import { createInitialSubseaState } from './subseaEkfEngine';

test('Biomimetic kinetic proofreading Hill filter squashes sub-threshold noise sharply', () => {
  // At x = theta, phi = 0.5 exactly
  assert.ok(Math.abs(computeHillFilter(0.25, 4, 0.25) - 0.5) < 1e-12);
  // Small noise x = 0.08 << theta = 0.25 is squashed below 1.1%
  assert.ok(computeHillFilter(0.08, 4, 0.25) < 0.011);
  // Strong signal x = 0.90 >> theta = 0.25 preserves >99%
  assert.ok(computeHillFilter(0.9, 4, 0.25) > 0.99);
});

test('Finite-sample noise covariance bound sigma^2 * sqrt(d/T) matches exact analytical value', () => {
  // sigma = 0.5, d = 100, T = 400 => 0.25 * sqrt(0.25) = 0.125 exactly
  assert.ok(Math.abs(computeFiniteSampleCollapseBound(0.5, 100, 400) - 0.125) < 1e-12);
});

test('Zero-parameter 5-point Savitzky-Golay stencil recovers exact canonical momentum p_t', () => {
  // Linear trajectory q(t) = 2.5 * t with dt = 0.5 => exact velocity p_t = 2.5
  const p = computeSavitzkyGolayMomentum([0, 1.25, 2.5, 3.75, 5.0], 0.5);
  assert.ok(Math.abs(p - 2.5) < 1e-12);
  // Reversed momentum => -1.8
  const pNeg = computeSavitzkyGolayMomentum([7.2, 5.4, 3.6, 1.8, 0.0], 1.0);
  assert.ok(Math.abs(pNeg + 1.8) < 1e-12);
});

test('LeHami symplectic volume preservation measures |log|det J|| = 0 for Hamiltonian rotation', () => {
  const angle = 0.37;
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  assert.ok(computeSymplecticLogDetError([c, -s, s, c]) < 1e-12);
  // Non-symplectic expansion det = 2.0 => log(2) = 0.693147...
  assert.ok(Math.abs(computeSymplecticLogDetError([2, 0, 0, 1]) - Math.LN2) < 1e-12);
});

test('NoisyCoconut unanimous 5/5 consensus drops estimated error below 15%', () => {
  assert.ok(estimateNoisyCoconutErrorPct(1.0) < 15.0);
  assert.ok(estimateNoisyCoconutErrorPct(0.2) > 40.0);
});

test('SEKED 6-probe input-boundary & adversarial collapse audit passes 6/6 with unique single-use CAPPO permits', () => {
  const audit = runSekedBoundaryAudit(1410);
  assert.equal(audit.allPassed, true);
  assert.equal(audit.passedCount, 6);
  assert.equal(audit.totalCount, 6);

  const nom = SEKED_SCENARIO_PRESETS.find((p) => p.id === 'nominal_cappo')!.sensors;
  const r1 = compileSekedState(nom, 1410, 1);
  const r2 = compileSekedState(nom, 1410, 2);
  assert.equal(r1.runtime.kind, 'CAPPO_PERMIT_RUN_NOW');
  assert.notEqual(r1.runtime.cappoPermitId, r2.runtime.cappoPermitId);
  assert.equal(
    issueSingleUseCappoPermit(r1.primitives.code, r1.directive, 1410, 1),
    r1.runtime.cappoPermitId
  );
});

test('Live Subsea EKF mission telemetry compiles cleanly into a nominal SEKED CAPPO state', () => {
  const sim = createInitialSubseaState(67);
  const sensors = deriveSekedSensorsFromSubsea(sim);
  const compiled = compileSekedState(sensors, 1410, 7);
  assert.ok(compiled.sigma >= 2.0 && compiled.sigma < 6.0);
  assert.ok(compiled.clarityIndex >= 0.5);
  assert.ok(compiled.stabilityIndex >= 0.65);
  assert.equal(compiled.runtime.kind, 'CAPPO_PERMIT_RUN_NOW');
});
