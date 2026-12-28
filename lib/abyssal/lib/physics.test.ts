import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeStaticOpdShiftMeters,
  computeFailureRiskPercent,
  generateSpectralCurves,
  computeBeamformerPolar,
  evaluateEkfStep,
  evaluateTestMatrix,
  evaluateEpochCommand,
  computeRoiProjection,
  evaluateAutonomousRidgeMission,
  verifyAer1ReceiptChain,
  resolveDeckSwipe,
  clampCapsuleOffset,
} from './physics';

test('static hydrostatic OPD shift reaches 0.604 m at 400 bar (40 MPa)', () => {
  assert.equal(computeStaticOpdShiftMeters(0), 0);
  assert.equal(computeStaticOpdShiftMeters(400), 0.604);
  assert.equal(computeStaticOpdShiftMeters(200), 0.302);
});

test('failure risk matches 92 bar empirical benchmarks (0.00% hybrid vs 18.50% unsealed photonic)', () => {
  assert.equal(computeFailureRiskPercent(92, 'pzt_solid'), 0);
  assert.equal(computeFailureRiskPercent(92, 'foh_40mpa'), 0);
  assert.equal(computeFailureRiskPercent(400, 'foh_40mpa'), 0);
  assert.equal(computeFailureRiskPercent(92, 'photonic_unsealed'), 18.5);
});

test('spectral curves anchor FOH at 7.08 µPa/√Hz @ 1 kHz and 31.62 @ 100 Hz with laser lock', () => {
  const locked = generateSpectralCurves({
    pressureBar: 400,
    laserOpdLock: true,
    includeFolModel: true,
  });
  const pt100 = locked.find((p) => p.freqHz === 100)!;
  const pt1k = locked.find((p) => p.freqHz === 1000)!;
  assert.ok(Math.abs(pt100.foh40MPa - 31.62) < 0.05);
  assert.ok(Math.abs(pt1k.foh40MPa - 7.08) < 0.05);
  assert.ok(pt1k.foh40MPa < pt1k.dss0, 'FOH at 1 kHz must remain below DSS0');

  const unlocked = generateSpectralCurves({
    pressureBar: 400,
    laserOpdLock: false,
    includeFolModel: true,
  });
  const pt1kUnlocked = unlocked.find((p) => p.freqHz === 1000)!;
  assert.ok(pt1kUnlocked.foh40MPa > pt1k.foh40MPa * 3, 'Disabling laser OPD lock degrades phase resolution by ~11 dB');
});

test('FPGA Q16.16 MVDR returns 85 µs deterministic latency and deeper null than GPU heuristic', () => {
  const polar = computeBeamformerPolar(15, -30, 8);
  assert.equal(polar.fpgaLatencyUs, 85);
  assert.equal(polar.fpgaSnrGainDb, 8.2);
  assert.ok(polar.gpuAvgLatencyMs > 10);
  const atJammer = polar.samples.find((s) => s.angleDeg === -30)!;
  assert.ok(atJammer.fpgaMvdrDb < atJammer.gpuSbqaDb, 'FPGA MVDR places deeper spatial null at jammer angle');
});

test('EKF physics gating reduces divergence inside the volcanic ridge shadow zone', () => {
  const gated = evaluateEkfStep({
    progress: 0.55,
    crossCurrentMps: 1.0,
    physicsGating: true,
    bioMode: 'mode1_transient',
  });
  const ungated = evaluateEkfStep({
    progress: 0.55,
    crossCurrentMps: 1.0,
    physicsGating: false,
    bioMode: 'mode1_transient',
  });
  assert.equal(gated.inShadowZone, true);
  assert.equal(gated.gatedTruncated, true);
  assert.ok(gated.innovationResidualM < ungated.innovationResidualM);
  assert.ok(gated.covarianceRadius < ungated.covarianceRadius);
});

test('autonomous ridge mission enters shadow zone, bounds covariance when gated, and collapses ghost on re-acquisition', () => {
  const inShadowGated = evaluateAutonomousRidgeMission({
    progress: 0.62,
    baseDepthOffsetBar: 67,
    crossCurrentMps: 0.85,
    physicsGating: true,
    bioMode: 'mode1_transient',
  });
  const inShadowUngated = evaluateAutonomousRidgeMission({
    progress: 0.62,
    baseDepthOffsetBar: 67,
    crossCurrentMps: 0.85,
    physicsGating: false,
    bioMode: 'mode1_transient',
  });
  assert.equal(inShadowGated.inShadowZone, true);
  assert.equal(inShadowGated.statusCode, 'SHADOW_GATED');
  assert.equal(inShadowUngated.statusCode, 'SHADOW_DIVERGING');
  assert.ok(inShadowGated.covarianceTraceMeters < inShadowUngated.covarianceTraceMeters);

  const reacquired = evaluateAutonomousRidgeMission({
    progress: 0.78,
    baseDepthOffsetBar: 67,
    crossCurrentMps: 0.85,
    physicsGating: true,
    bioMode: 'mode1_transient',
  });
  assert.equal(reacquired.justReacquired, true);
  assert.equal(reacquired.statusCode, 'REACQUIRED');
});

test('aer1 receipt chain verifier passes valid chain and traps single-digit tampering', () => {
  const validChain = [
    {
      seq: 1,
      prevDigest: '0'.repeat(64),
      digest: 'a'.repeat(64),
      tool: 'ekf.gate.truncate',
      provenanceClass: 'EXECUTED BY KERNEL' as const,
      close: false,
    },
    {
      seq: 2,
      prevDigest: 'a'.repeat(64),
      digest: 'b'.repeat(64),
      tool: 'authority.epoch.seal',
      provenanceClass: 'OBSERVED VIA GATEWAY' as const,
      close: true,
    },
  ];
  assert.equal(verifyAer1ReceiptChain(validChain).valid, true);

  const tampered = [
    validChain[0],
    { ...validChain[1], prevDigest: 'c'.repeat(64) },
  ];
  const res = verifyAer1ReceiptChain(tampered);
  assert.equal(res.valid, false);
  assert.match(res.error ?? '', /DIGEST_MISMATCH/);
});

test('85-400 bar test matrix adjudicates KEEP, REVISE, and KILL accurately', () => {
  const nominal = evaluateTestMatrix({
    cyclesCompleted: 100,
    maxPressureBar: 400,
    structuralFailure: false,
    opdShiftMeters: 0.604,
    sensitivityDriftDb: 0.45,
    laserOpdLockActive: true,
    fohMdp1kHz: 7.08,
    fohMdp100Hz: 31.62,
    fpgaLatencyUs: 85,
    snrGainDb: 8.2,
  });
  assert.equal(nominal.overallVerdict, 'KEEP');

  const slowSolver = evaluateTestMatrix({
    cyclesCompleted: 100,
    maxPressureBar: 400,
    structuralFailure: false,
    opdShiftMeters: 0.604,
    sensitivityDriftDb: 0.45,
    laserOpdLockActive: true,
    fohMdp1kHz: 7.08,
    fohMdp100Hz: 31.62,
    fpgaLatencyUs: 14200,
    snrGainDb: 8.2,
  });
  assert.equal(slowSolver.overallVerdict, 'KILL');

  const driftRevise = evaluateTestMatrix({
    cyclesCompleted: 100,
    maxPressureBar: 400,
    structuralFailure: false,
    opdShiftMeters: 0.604,
    sensitivityDriftDb: 1.35,
    laserOpdLockActive: true,
    fohMdp1kHz: 7.08,
    fohMdp100Hz: 31.62,
    fpgaLatencyUs: 85,
    snrGainDb: 8.2,
  });
  assert.equal(driftRevise.overallVerdict, 'REVISE');
});

test('Epoch-fenced E-Stop rejects stale epochs with HTTP 423 and accepts monotonic advances', () => {
  const stale = evaluateEpochCommand(1410, 1410);
  assert.equal(stale.accepted, false);
  assert.equal(stale.httpStatus, 423);
  assert.equal(stale.nextSystemEpoch, 1410);

  const valid = evaluateEpochCommand(1410, 1411);
  assert.equal(valid.accepted, true);
  assert.equal(valid.httpStatus, 200);
  assert.equal(valid.nextSystemEpoch, 1411);
});

test('ROI projection calculates positive payback and avoided failure savings', () => {
  const proj = computeRoiProjection({
    fleetUnits: 6,
    fohInterrogatorUnitCost: 85000,
    pztFpgaUnitCost: 42000,
    annualContractRevenuePerUnit: 110000,
    annualOpsCostPerUnit: 24000,
    unsealedReplacementCostPerUnit: 65000,
    horizonYears: 5,
  });
  assert.equal(proj.totalCapex, 6 * 127000);
  assert.ok(proj.totalAvoidedFailureSavings > 0);
  assert.ok(proj.grossRoiPercent > 100);
  assert.ok(proj.paybackMonths !== null && proj.paybackMonths <= 24);
  assert.equal(proj.yearly.length, 5);
});

test('touch deck swipe resolver advances and clamps cleanly at slide boundaries', () => {
  assert.equal(resolveDeckSwipe(-72, 0, 6), 1);
  assert.equal(resolveDeckSwipe(72, 2, 6), 1);
  assert.equal(resolveDeckSwipe(-20, 2, 6), 2);
  assert.equal(resolveDeckSwipe(-90, 5, 6), 5);
  assert.equal(resolveDeckSwipe(90, 0, 6), 0);
});

test('draggable spatial capsule offset clamps cleanly within safe viewport margins', () => {
  assert.deepEqual(clampCapsuleOffset(120, -40, 320, 200), { x: 120, y: -40 });
  assert.deepEqual(clampCapsuleOffset(900, -450, 320, 200), { x: 320, y: -200 });
});

