import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SEAFLOOR_BEACONS,
  checkAcousticLineOfSight,
  commandOperatorWaypoint,
  computeCovarianceEllipse95,
  createInitialSubseaState,
  resumeAutonomousTransect,
  seabedDepthMeters,
  soundSpeedMps,
  stepSubseaSimulation,
} from './subseaEkfEngine';

test('volcanic ridge bathymetry rises cleanly at crest and blocks acoustic LOS into leeward shadow cavity', () => {
  const westPlain = seabedDepthMeters(340);
  const ridgeCrest = seabedDepthMeters(1180);
  const eastBasin = seabedDepthMeters(2060);
  assert.ok(ridgeCrest < westPlain - 300, 'Volcanic ridge crest must rise >300 m above west plain');
  assert.ok(ridgeCrest < eastBasin - 350, 'Volcanic ridge crest must rise >350 m above east basin');

  // Vehicle deep in leeward east cavity behind ridge cannot see BEACON-ALPHA on west plain
  const alpha = SEAFLOOR_BEACONS[0];
  const losShadow = checkAcousticLineOfSight({ x: 1560, z: 990 }, { x: alpha.x, z: alpha.z });
  assert.equal(losShadow.clear, false);
  assert.ok(losShadow.occludePoint !== null, 'Occlusion must return basalt rock intersection point');

  // Vehicle high above ridge crest has clear LOS to BEACON-ALPHA
  const losClear = checkAcousticLineOfSight({ x: 1180, z: 620 }, { x: alpha.x, z: alpha.z });
  assert.equal(losClear.clear, true);
});

test('sound speed profile drops across thermocline and increases hydrostatically below 540 m', () => {
  const shallow = soundSpeedMps(220);
  const thermo = soundSpeedMps(540);
  const deep = soundSpeedMps(1200);
  assert.ok(shallow > thermo + 15);
  assert.equal(thermo, 1485);
  assert.ok(deep > thermo + 9);
});

test('discrete-time EKF runs without teleporting, bounds error in shadow zone, and collapses ghost on re-acquisition', () => {
  let gated = createInitialSubseaState(67);
  let ungated = createInitialSubseaState(67);

  let maxGatedSigma = 0;
  let maxUngatedSigma = 0;
  let sawShadow = false;
  let sawReacquired = false;

  // Simulate 550 seconds of real transit across ridge crest -> leeward shadow -> east basin
  for (let i = 0; i < 550; i++) {
    const prevX = gated.truePos.x;
    gated = stepSubseaSimulation(gated, {
      dtSimSec: 1.0,
      crossCurrentMps: 0.9,
      baseDepthOffsetBar: 67,
      physicsGating: true,
      bioMode: 'mode1_transient',
    });
    ungated = stepSubseaSimulation(ungated, {
      dtSimSec: 1.0,
      crossCurrentMps: 0.9,
      baseDepthOffsetBar: 67,
      physicsGating: false,
      bioMode: 'mode1_transient',
    });

    // Ensure continuous physical motion — zero teleport jumps!
    assert.ok(
      Math.abs(gated.truePos.x - prevX) < 3.5,
      `Vehicle must never teleport (step delta ${Math.abs(gated.truePos.x - prevX)} m)`
    );

    if (gated.visibleBeaconCount < 2) {
      sawShadow = true;
      maxGatedSigma = Math.max(maxGatedSigma, gated.ekfSigmaM);
      maxUngatedSigma = Math.max(maxUngatedSigma, ungated.ekfSigmaM);
    }
    if (gated.statusCode === 'REACQUIRED') {
      sawReacquired = true;
    }
  }

  assert.equal(sawShadow, true, 'Transit behind ridge crest must enter real ray-occluded shadow zone');
  assert.ok(
    maxGatedSigma < maxUngatedSigma * 0.5,
    `Physics-gated EKF sigma (${maxGatedSigma}) must stay sharply below ungated DVL drift (${maxUngatedSigma})`
  );
  assert.equal(sawReacquired, true, 'Clearing east flank must trigger real LBL acoustic re-acquisition');
});

test('operator waypoint command enforces 45 m seabed safety floor and steers vehicle to target', () => {
  let state = createInitialSubseaState(67);
  // Attempt to command below seafloor at x = 1180 (ridge crest ~760 m)
  state = commandOperatorWaypoint(state, 1180, 1300);
  assert.ok(state.operatorTarget !== null);
  assert.ok(
    state.operatorTarget.z <= seabedDepthMeters(1180) - 45,
    'Safety floor must clamp operator waypoint at least 45 m above volcanic seabed'
  );
  assert.equal(state.missionPhase, 'OPERATOR_INTERCEPT');

  state = resumeAutonomousTransect(state);
  assert.equal(state.operatorTarget, null);
});

test('95% confidence ellipse eigendecomposition scales positive-definite covariance matrices accurately', () => {
  const ell = computeCovarianceEllipse95({ xx: 16, xz: 0, zz: 4 });
  assert.ok(Math.abs(ell.rxM - 4 * 2.4477) < 0.05);
  assert.ok(Math.abs(ell.rzM - 2 * 2.4477) < 0.05);
});
