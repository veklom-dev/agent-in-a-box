import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeMeanAbsJerk,
  isRaycastingAllowed,
  PERIPERSONAL_BOUNDARY_M,
  stepKelvinVoigt,
} from './viscoelasticManifold';

test('Viscoelastic: enforces strict 0.7 m peripersonal raycast ban and rejects non-finite depth', () => {
  assert.equal(PERIPERSONAL_BOUNDARY_M, 0.7);
  assert.equal(isRaycastingAllowed(0.35), false);
  assert.equal(isRaycastingAllowed(0.699), false);
  assert.equal(isRaycastingAllowed(0.7), true);
  assert.equal(isRaycastingAllowed(1.5), true);
  assert.equal(isRaycastingAllowed(Number.NaN), false);
  assert.equal(isRaycastingAllowed(Number.POSITIVE_INFINITY), false);
});

test('Viscoelastic: rejects NaN/Infinity poisoning payloads fail-closed', () => {
  const cfg = {stiffnessK: 18, dampingC: 8.5, massKg: 1, maxDisplacementM: 1};
  const bad = stepKelvinVoigt({positionM: 0, velocityMs: 0}, Number.NaN, 1 / 60, cfg);
  assert.equal(bad.ok, false);
  assert.equal(bad.reason, 'INVALID_NON_FINITE_OR_BOUNDS');
});

test('Viscoelastic: Kelvin-Voigt manifold dramatically reduces trajectory jerk vs raw step input', () => {
  const dt = 1 / 60;
  const cfg = {stiffnessK: 18, dampingC: 8.5, massKg: 1, maxDisplacementM: 1};
  // Deterministic noisy target series (step + jitter)
  const rawTargets: number[] = [];
  const dampedPositions: number[] = [];
  let state = {positionM: 0, velocityMs: 0};

  for (let i = 0; i < 120; i += 1) {
    const step = i >= 10 ? 0.25 : 0;
    const jitter = ((i % 2 === 0 ? 1 : -1) * 0.008);
    const target = step + jitter;
    rawTargets.push(target);
    const next = stepKelvinVoigt(state, target, dt, cfg);
    assert.equal(next.ok, true);
    state = {positionM: next.positionM, velocityMs: next.velocityMs};
    dampedPositions.push(next.positionM);
  }

  const rawJerk = computeMeanAbsJerk(rawTargets, dt);
  const dampedJerk = computeMeanAbsJerk(dampedPositions, dt);
  assert.ok(dampedJerk < rawJerk * 0.2, `Expected damped jerk (${dampedJerk}) < 20% of raw jerk (${rawJerk})`);
  console.log(
    JSON.stringify({
      rawMeanAbsJerkMs3: Number(rawJerk.toFixed(3)),
      dampedMeanAbsJerkMs3: Number(dampedJerk.toFixed(3)),
      reductionFactor: Number((rawJerk / Math.max(dampedJerk, 1e-9)).toFixed(2)),
    })
  );
});
