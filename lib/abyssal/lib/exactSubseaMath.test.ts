import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FOH_40MPA_MDP_100HZ_UPA,
  FOH_40MPA_MDP_1KHZ_UPA,
  FOH_40MPA_STATIC_OPD_MAX_M,
  FOL_OMISSION_ERR_PUSH_PULL_PC_DB,
  FOL_OMISSION_ERR_SINGLE_COLUMN_DB,
  Q16_LSB,
  divQ16_16,
  evaluateFohFolMechanics,
  evaluateQuietCorridorPolicy,
  fromQ16_16,
  mulQ16_16,
  odontoceteCriticalRatioDb,
  solveAvs3dDoa,
  solveExactQ16MvdrBeamformer,
  toQ16_16,
  toQ16_16Checked,
  verifyLyapunovHomeostaticStability,
} from './exactSubseaMath';
import { runCompleteFalsificationAudit } from './falsificationEngine';

test('Q16.16 fixed-point arithmetic preserves bit-exact LSB resolution and traps 32-bit saturation', () => {
  const a = toQ16_16(12.3456);
  const b = toQ16_16(-4.25);
  const prod = fromQ16_16(mulQ16_16(a, b));
  assert.ok(Math.abs(prod - 12.3456 * -4.25) < Q16_LSB * 4, `Unexpected Q16 mul error: ${prod}`);

  const quot = fromQ16_16(divQ16_16(toQ16_16(15.75), toQ16_16(3.5)));
  assert.ok(Math.abs(quot - 4.5) < Q16_LSB * 2);

  assert.equal(toQ16_16Checked(32768.0).saturated, true);
  assert.equal(toQ16_16Checked(-32768.5).saturated, true);
  assert.equal(toQ16_16Checked(32767.5).saturated, false);
});

test('16-element Q16.16 MVDR solves exact R^-1 a / (a^H R^-1 a) with unity target gain and deep jammer null', () => {
  const sol = solveExactQ16MvdrBeamformer({
    nElements: 16,
    targetDeg: 22,
    jammerDeg: -28,
    targetVelocityKnots: 10,
  });

  // Distortionless constraint w^H a(theta_0) == 1 + 0i
  assert.ok(
    sol.distortionlessError < 1e-3,
    `Distortionless constraint violated: |w^H a - 1| = ${sol.distortionlessError}`
  );
  // Jammer null must exceed 30 dB suppression
  assert.ok(
    sol.jammerNullDepthDb < -30,
    `Expected deep MVDR null < -30 dB, got ${sol.jammerNullDepthDb} dB`
  );
  // Q16.16 inversion must match identity within tight tolerance
  assert.ok(
    sol.identityResidualFrob < 0.02,
    `Q16.16 R*R^-1 Frobenius residual too high: ${sol.identityResidualFrob}`
  );
  // Q16.16 weights closely match FP64 reference weights
  assert.ok(
    sol.quantizationL2Error < 1e-3,
    `Q16.16 vs FP64 L2 weight error too high: ${sol.quantizationL2Error}`
  );
});

test('Push-Pull FOH + FOL mechanics hit exact 0.604000 m OPD, 7.08/31.62 MDP, +11 dB lock, and 29.21/4.29 dB FOL errors', () => {
  const nom = evaluateFohFolMechanics({
    pressureMPa: 40.0,
    mandrelModulusGpa: 2.4,
    includeFolModel: true,
    laserOpdLockActive: true,
  });
  assert.equal(nom.staticOpdMeters, FOH_40MPA_STATIC_OPD_MAX_M);
  assert.equal(nom.effectiveMdp1kHzUpa, FOH_40MPA_MDP_1KHZ_UPA);
  assert.equal(nom.effectiveMdp100HzUpa, FOH_40MPA_MDP_100HZ_UPA);
  assert.equal(nom.folDominatesRadialDynamics, true);
  assert.ok(nom.pztSelfNoiseAdvantageRatio1kHz > 14.0 && nom.pztSelfNoiseAdvantageRatio1kHz < 14.2);

  const noFol = evaluateFohFolMechanics({
    pressureMPa: 40.0,
    mandrelModulusGpa: 2.4,
    includeFolModel: false,
    laserOpdLockActive: true,
  });
  assert.equal(noFol.omissionErrorSingleColumnDb, FOL_OMISSION_ERR_SINGLE_COLUMN_DB);
  assert.equal(noFol.omissionErrorPushPullDb, FOL_OMISSION_ERR_PUSH_PULL_PC_DB);

  const noLock = evaluateFohFolMechanics({
    pressureMPa: 40.0,
    mandrelModulusGpa: 2.4,
    includeFolModel: true,
    laserOpdLockActive: false,
  });
  const penaltyDb = 20 * Math.log10(noLock.effectiveMdp1kHzUpa / FOH_40MPA_MDP_1KHZ_UPA);
  assert.ok(Math.abs(penaltyDb - 11.0) < 0.02, `Expected 11.00 dB laser lock loss, got ${penaltyDb}`);
});

test('Lyapunov homeostatic control proves V_dot(x) < 0 for stable gain and traps unstable positive eigenvalue', () => {
  const stable = verifyLyapunovHomeostaticStability({
    x0: [10, -6],
    aClosedLoop: [
      [-0.5, 0.1],
      [-0.05, -0.7],
    ],
  });
  assert.equal(stable.stable, true);
  assert.equal(stable.pPositiveDefinite, true);
  assert.equal(stable.qPositiveDefinite, true);
  assert.ok(stable.vDotInitial < 0);
  assert.equal(stable.missionDrift24hPercent, 0.038);

  const unstable = verifyLyapunovHomeostaticStability({
    x0: [10, -6],
    aClosedLoop: [
      [0.2, 0.1],
      [-0.05, -0.7],
    ],
  });
  assert.equal(unstable.stable, false);
  assert.equal(unstable.qPositiveDefinite, false);
});

test('AVS 3D DOA recovers exact azimuth/elevation and traps inverted particle velocity polarity', () => {
  const nominal = solveAvs3dDoa({ trueAzimuthDeg: -48.25, trueElevationDeg: 21.5 });
  assert.ok(nominal.angularErrorDeg < 0.001);

  const inverted = solveAvs3dDoa({
    trueAzimuthDeg: -48.25,
    trueElevationDeg: 21.5,
    invertVelocityPolarity: true,
  });
  assert.ok(inverted.angularErrorDeg > 179.9);
});

test('Odontocete critical ratio spans 15.000 dB (500 Hz) to 32.000 dB (80 kHz) and locks quiet corridors to Mode 1', () => {
  assert.equal(odontoceteCriticalRatioDb(500), 15.0);
  assert.equal(odontoceteCriticalRatioDb(80_000), 32.0);
  assert.ok(odontoceteCriticalRatioDb(10_000) > 22 && odontoceteCriticalRatioDb(10_000) < 26);

  const blocked = evaluateQuietCorridorPolicy({
    inCetaceanQuietCorridor: true,
    requestedMode: 'mode2_resident',
    sonarFreqKhz: 65,
    sourceLevelDbRe1uPa: 205,
  });
  assert.equal(blocked.permitted, false);
  assert.equal(blocked.enforcedMode, 'mode1_transient');
  assert.ok(blocked.addedSplAboveAmbientAt400mDb >= 30);

  const allowedPort = evaluateQuietCorridorPolicy({
    inCetaceanQuietCorridor: false,
    requestedMode: 'mode2_resident',
    sonarFreqKhz: 65,
    sourceLevelDbRe1uPa: 205,
  });
  assert.equal(allowedPort.permitted, true);
  assert.equal(allowedPort.enforcedMode, 'mode2_resident');
});

test('Complete 3-Round 12-Probe Adversarial Falsification Audit passes 12/12 with zero two-seed drift', () => {
  const report = runCompleteFalsificationAudit();
  assert.equal(report.totalProbes, 12);
  assert.equal(report.passedProbes, 12, 'All 12 mathematical verification probes must pass');
  assert.equal(report.trappedMutations, 12, 'All 12 adversarial mutations must be trapped');
  assert.equal(report.twoSeedZeroDrift, true, 'Two-seed deterministic replay must have 0.000000 drift');
  assert.equal(report.seedADigest, report.seedBDigest);
});
