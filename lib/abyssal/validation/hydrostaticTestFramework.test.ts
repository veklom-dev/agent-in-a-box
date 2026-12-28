import test from 'node:test';
import assert from 'node:assert/strict';
import {
  VALIDATION_PROFILES,
  runHydrostaticValidationSuite,
} from './hydrostaticTestFramework';

test('nominal 85-400 bar 100-cycle hybrid suite passes KEEP and full IEC 60565-1/2 compliance', () => {
  const report = runHydrostaticValidationSuite(VALIDATION_PROFILES.nominal_hybrid_40mpa);
  assert.equal(report.overallVerdict, 'KEEP');
  assert.equal(report.iecCompliant, true);
  assert.equal(report.cycleTrace.length, 100);
  assert.equal(report.finalOpdMeters, 0.604);
  assert.ok(report.finalFohDriftDb < 1.0);
  assert.ok(report.finalPztDriftDb < 1.0);
  assert.ok(report.finalPztHarmonicDistortionDb < -30.0);
  assert.equal(report.structuralFailure, false);
});

test('disengaged laser OPD lock triggers REVISE on calibration drift and noise floor', () => {
  const report = runHydrostaticValidationSuite(VALIDATION_PROFILES.laser_lock_fault);
  assert.equal(report.overallVerdict, 'REVISE');
  assert.equal(report.gates[1].verdict, 'REVISE');
  assert.ok(report.fohMdp1kHz > 20, 'Without laser lock, MDP rises by ~11 dB');
});

test('unsealed silicon photonic baseline fails structurally at 92 bar (KILL)', () => {
  const report = runHydrostaticValidationSuite(VALIDATION_PROFILES.unsealed_photonic_92bar);
  assert.equal(report.overallVerdict, 'KILL');
  assert.equal(report.structuralFailure, true);
  assert.equal(report.gates[0].verdict, 'KILL');
});

test('GPU stochastic heuristic solver (14.2 ms) violates 10 ms real-time bound (KILL)', () => {
  const report = runHydrostaticValidationSuite(VALIDATION_PROFILES.gpu_stochastic_solver);
  assert.equal(report.overallVerdict, 'KILL');
  assert.equal(report.gates[3].verdict, 'KILL');
});

test('IEC 60565-2 compliant potting, gas bubbles, and 60565-1 array scope misuse are flagged', () => {
  const report = runHydrostaticValidationSuite(VALIDATION_PROFILES.iec_coupler_violation);
  assert.equal(report.iecCompliant, false);
  assert.equal(report.overallVerdict, 'REVISE');
  assert.equal(report.iecChecks.filter((c) => !c.passed).length >= 3, true);
});
