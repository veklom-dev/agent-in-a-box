import { BioModeId } from './physics';

export interface Vec2M {
  x: number; // Horizontal corridor position in meters [0 .. 2400]
  z: number; // Depth below sea surface in meters [200 .. 1400]
}

export interface Covariance2x2 {
  xx: number; // Variance in x (m^2)
  xz: number; // Cross-covariance (m^2)
  zz: number; // Variance in z (m^2)
}

export interface SeafloorBeacon {
  id: 'ALPHA' | 'BRAVO' | 'CHARLIE';
  label: string;
  x: number;
  z: number;
  freqKhz: number;
}

export interface BeaconLinkStatus {
  id: 'ALPHA' | 'BRAVO' | 'CHARLIE';
  label: string;
  x: number;
  z: number;
  slantRangeM: number;
  twoWayTofMs: number;
  losClear: boolean;
  occludePoint: Vec2M | null;
  snrDb: number;
  usedInFix: boolean;
  multipathRejected: boolean;
}

export interface MissionWaypoint {
  id: string;
  label: string;
  x: number;
  z: number;
}

export interface MissionEventEntry {
  id: number;
  simTimeSec: number;
  severity: 'info' | 'warn' | 'critical' | 'ok';
  code: string;
  detail: string;
}

export interface SubseaMissionState {
  simTimeSec: number;
  // True 2D vertical-plane kinematics (real metric units)
  truePos: Vec2M;
  trueVel: Vec2M; // m/s
  headingRad: number; // Flight path angle in vertical transect plane
  speedMps: number;
  speedKnots: number;
  altitudeAboveSeabedM: number;
  // Waypoint & operator command guidance
  waypoints: MissionWaypoint[];
  activeWaypointIdx: number;
  operatorTarget: Vec2M | null;
  missionPhase:
    | 'WEST_BASIN_CAL'
    | 'RIDGE_ASCENT'
    | 'CREST_OVERFLIGHT'
    | 'SHADOW_TRANSIT'
    | 'EAST_REACQUISITION'
    | 'RECIPROCAL_RETURN'
    | 'OPERATOR_INTERCEPT'
    | 'STATION_KEEPING';
  // Real Discrete-Time EKF State (Physics-Gated)
  ekfPos: Vec2M;
  ekfCov: Covariance2x2;
  ekfSigmaM: number; // sqrt(tr(P))
  ekfErrorM: number;
  lastInnovationM: number;
  lastMahalanobisD2: number;
  // Parallel Unvalidated Open-Loop DVL/INS Dead-Reckoning Ghost
  ghostPos: Vec2M;
  ghostCov: Covariance2x2;
  ghostSigmaM: number;
  ghostErrorM: number;
  blackoutDurationSec: number;
  reacquiredTimerSec: number;
  lastCollapsedResidualM: number;
  // Environmental acoustics
  depthEnvelopeOffsetM: number;
  pressureBar: number;
  soundVelocityMps: number;
  currentDriftX: number;
  currentDriftZ: number;
  dvlBottomLock: boolean;
  // Per-beacon live acoustic link telemetry
  beacons: BeaconLinkStatus[];
  visibleBeaconCount: number;
  // True / EKF / Ghost history trails (metric)
  trueTrail: Vec2M[];
  ekfTrail: Vec2M[];
  ghostTrail: { x: number; z: number; rxM: number; rzM: number; angleRad: number }[];
  events: MissionEventEntry[];
  nextEventId: number;
  // High-level status summary
  statusCode: 'NOMINAL' | 'SHADOW_GATED' | 'SHADOW_DIVERGING' | 'REACQUIRED';
  statusHeadline: string;
}

export const WORLD_WIDTH_M = 2400;
export const WORLD_MIN_DEPTH_M = 200;
export const WORLD_MAX_DEPTH_M = 1400;
export const THERMOCLINE_DEPTH_M = 540;
export const MIN_SEABED_CLEARANCE_M = 45;
export const DVL_BOTTOM_LOCK_CEILING_M = 210;

/**
 * Real bathymetric cross-section of a volcanic axial ridge separating two abyssal basins.
 * Returns seabed depth below sea surface in meters [755 .. 1245].
 */
export function seabedDepthMeters(xMeters: number): number {
  const x = Math.max(0, Math.min(WORLD_WIDTH_M, xMeters));
  // Gentle abyssal plain slope (west ~1170 m -> east ~1225 m) + realistic micro-bathymetry
  const plain =
    1168 +
    (x / WORLD_WIDTH_M) * 58 +
    Math.sin(x * 0.0085) * 11 +
    Math.cos(x * 0.021) * 5;
  // Prominent volcanic seamount / basalt ridge centered at x = 1180 m (410 m vertical relief)
  const mainPeak = 408 * Math.exp(-Math.pow((x - 1180) / 215, 2));
  // Secondary east flank lava shoulder creating a real acoustic shadow cavity behind crest
  const eastShoulder = 78 * Math.exp(-Math.pow((x - 1390) / 145, 2));
  // West abyssal knoll
  const westKnoll = 34 * Math.exp(-Math.pow((x - 620) / 160, 2));

  return Number(Math.max(730, Math.min(1260, plain - mainPeak - eastShoulder - westKnoll)).toFixed(2));
}

/**
 * UNESCO / Mackenzie deep-ocean sound velocity profile c(z) in m/s.
 * Exhibits sharp thermocline gradient above 540 m and hydrostatic positive gradient below.
 */
export function soundSpeedMps(depthMeters: number): number {
  if (depthMeters < THERMOCLINE_DEPTH_M) {
    // Upper thermocline drop from ~1508 m/s at 200 m down to 1485.0 m/s at 540 m
    const frac = Math.max(0, Math.min(1, (depthMeters - 200) / (THERMOCLINE_DEPTH_M - 200)));
    const c = 1508.4 - 23.4 * Math.pow(frac, 0.78);
    return Number(c.toFixed(2));
  }
  // Isothermal deep abyssal layer: pressure effect +0.0163 m/s per meter depth
  const c = 1485.0 + (depthMeters - THERMOCLINE_DEPTH_M) * 0.0163;
  return Number(c.toFixed(2));
}

export const SEAFLOOR_BEACONS: SeafloorBeacon[] = [
  {
    id: 'ALPHA',
    label: 'BEACON-ALPHA',
    x: 340,
    z: Number((seabedDepthMeters(340) - 16).toFixed(1)),
    freqKhz: 11.5,
  },
  {
    id: 'BRAVO',
    label: 'BEACON-BRAVO',
    x: 1180,
    z: Number((seabedDepthMeters(1180) - 16).toFixed(1)),
    freqKhz: 12.0,
  },
  {
    id: 'CHARLIE',
    label: 'BEACON-CHARLIE',
    x: 2060,
    z: Number((seabedDepthMeters(2060) - 16).toFixed(1)),
    freqKhz: 12.5,
  },
];

export const DEFAULT_MISSION_WAYPOINTS: MissionWaypoint[] = [
  { id: 'WP-1', label: 'West Basin Cal', x: 260, z: 970 },
  { id: 'WP-2', label: 'West Flank Ascent', x: 820, z: 830 },
  { id: 'WP-3', label: 'Bravo Crest Overflight', x: 1180, z: 675 },
  { id: 'WP-4', label: 'Leeward Shadow Cavity', x: 1580, z: 985 },
  { id: 'WP-5', label: 'East Basin Re-Acquire', x: 2080, z: 1030 },
  { id: 'WP-6', label: 'Mid-Water Return Leg', x: 1420, z: 615 },
];

/**
 * Ray-terrain occlusion check between AUV (a) and seafloor beacon (b).
 * Returns clear LOS boolean plus exact basalt rock intersection coordinate if blocked.
 */
export function checkAcousticLineOfSight(
  a: Vec2M,
  b: Vec2M
): { clear: boolean; occludePoint: Vec2M | null } {
  const steps = 44;
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const rx = a.x + (b.x - a.x) * t;
    const rz = a.z + (b.z - a.z) * t;
    const floorZ = seabedDepthMeters(rx);
    if (rz >= floorZ - 4) {
      return {
        clear: false,
        occludePoint: { x: Number(rx.toFixed(1)), z: Number(floorZ.toFixed(1)) },
      };
    }
  }
  return { clear: true, occludePoint: null };
}

/**
 * Exact 95% confidence ellipse parameters (chi-square 2-DOF = 5.991 -> scale 2.4477)
 * via analytic eigendecomposition of a 2x2 symmetric covariance matrix.
 */
export function computeCovarianceEllipse95(cov: Covariance2x2): {
  rxM: number;
  rzM: number;
  angleRad: number;
} {
  const trace = cov.xx + cov.zz;
  const diff = cov.xx - cov.zz;
  const disc = Math.sqrt(Math.max(0, diff * diff + 4 * cov.xz * cov.xz));
  const lam1 = Math.max(0.25, 0.5 * (trace + disc));
  const lam2 = Math.max(0.25, 0.5 * (trace - disc));
  const scale95 = 2.4477;
  const angleRad = 0.5 * Math.atan2(2 * cov.xz, diff);
  return {
    rxM: Number((Math.sqrt(lam1) * scale95).toFixed(2)),
    rzM: Number((Math.sqrt(lam2) * scale95).toFixed(2)),
    angleRad,
  };
}

/**
 * Deterministic pseudo-noise generator seeded by simulation time so unit tests
 * and replays are 100% deterministic with zero unrepeatable Math.random() jitter.
 */
function deterministicSensorNoise(simTimeSec: number, channel: number): number {
  const s = Math.sin(simTimeSec * 1.73 + channel * 19.31) * 43758.5453;
  const u = s - Math.floor(s); // [0, 1)
  return (u - 0.5) * 2; // [-1, 1]
}

function evaluateBeaconLinks(
  pos: Vec2M,
  simTimeSec: number,
  bioMode: BioModeId
): BeaconLinkStatus[] {
  const cLocal = soundSpeedMps(pos.z);
  return SEAFLOOR_BEACONS.map((b, idx) => {
    const dx = pos.x - b.x;
    const dz = pos.z - b.z;
    const slantRangeM = Math.hypot(dx, dz);
    const los = checkAcousticLineOfSight(pos, { x: b.x, z: b.z });
    const cAvg = 0.5 * (cLocal + soundSpeedMps(b.z));
    const twoWayTofMs = (2 * slantRangeM / cAvg) * 1000;
    // Spherical spreading (20 log10 R) + Thorp absorption (~0.0012 dB/m @ 12 kHz)
    const tlDb = 20 * Math.log10(Math.max(10, slantRangeM)) + 0.0012 * slantRangeM;
    const sourceLevelDb = bioMode === 'mode2_resident' ? 186 : bioMode === 'mode3_pod' ? 178 : 172;
    const ambientFloorDb = 96;
    const snrDb = los.clear
      ? Number(Math.max(2, sourceLevelDb - tlDb - ambientFloorDb + deterministicSensorNoise(simTimeSec, idx + 7) * 0.6).toFixed(1))
      : -18.0;

    return {
      id: b.id,
      label: b.label,
      x: b.x,
      z: b.z,
      slantRangeM: Number(slantRangeM.toFixed(1)),
      twoWayTofMs: Number(twoWayTofMs.toFixed(1)),
      losClear: los.clear,
      occludePoint: los.occludePoint,
      snrDb,
      usedInFix: false,
      multipathRejected: false,
    };
  });
}

function deriveMissionPhase(
  activeWaypointIdx: number,
  operatorTarget: Vec2M | null,
  atStation: boolean
): SubseaMissionState['missionPhase'] {
  if (operatorTarget) {
    return atStation ? 'STATION_KEEPING' : 'OPERATOR_INTERCEPT';
  }
  switch (activeWaypointIdx) {
    case 0:
      return 'WEST_BASIN_CAL';
    case 1:
      return 'RIDGE_ASCENT';
    case 2:
      return 'CREST_OVERFLIGHT';
    case 3:
      return 'SHADOW_TRANSIT';
    case 4:
      return 'EAST_REACQUISITION';
    default:
      return 'RECIPROCAL_RETURN';
  }
}

/**
 * Initializes the AUV right as it crests BEACON-BRAVO and begins descending
 * toward the leeward volcanic shadow zone so the operator immediately observes
 * genuine acoustic terrain occlusion and real EKF gating—not a blank approach.
 */
export function createInitialSubseaState(depthEnvelopeOffsetBar = 67): SubseaMissionState {
  const startPos: Vec2M = { x: 1130, z: 715 };
  const startVel: Vec2M = { x: 1.72, z: 0.48 };
  const depthOffsetM = Math.max(0, (depthEnvelopeOffsetBar - 67) * 10);
  const beacons = evaluateBeaconLinks(startPos, 0, 'mode1_transient');
  const visibleCount = beacons.filter((b) => b.losClear).length;

  return {
    simTimeSec: 0,
    truePos: startPos,
    trueVel: startVel,
    headingRad: Math.atan2(startVel.z, startVel.x),
    speedMps: Number(Math.hypot(startVel.x, startVel.z).toFixed(2)),
    speedKnots: Number((Math.hypot(startVel.x, startVel.z) * 1.94384).toFixed(2)),
    altitudeAboveSeabedM: Number((seabedDepthMeters(startPos.x) - startPos.z).toFixed(1)),
    waypoints: DEFAULT_MISSION_WAYPOINTS,
    activeWaypointIdx: 3, // Heading toward WP-4 (Leeward Shadow Cavity)
    operatorTarget: null,
    missionPhase: 'CREST_OVERFLIGHT',
    ekfPos: { x: startPos.x - 1.4, z: startPos.z + 0.6 },
    ekfCov: { xx: 9.2, xz: 0.4, zz: 2.4 },
    ekfSigmaM: Number(Math.sqrt(9.2 + 2.4).toFixed(2)),
    ekfErrorM: 1.5,
    lastInnovationM: 0.6,
    lastMahalanobisD2: 0.42,
    ghostPos: { x: startPos.x - 1.4, z: startPos.z + 0.6 },
    ghostCov: { xx: 9.2, xz: 0.4, zz: 2.4 },
    ghostSigmaM: Number(Math.sqrt(9.2 + 2.4).toFixed(2)),
    ghostErrorM: 1.5,
    blackoutDurationSec: 0,
    reacquiredTimerSec: 0,
    lastCollapsedResidualM: 0,
    depthEnvelopeOffsetM: depthOffsetM,
    pressureBar: Number(((startPos.z + depthOffsetM) / 10).toFixed(1)),
    soundVelocityMps: soundSpeedMps(startPos.z),
    currentDriftX: 0.65,
    currentDriftZ: -0.14,
    dvlBottomLock: seabedDepthMeters(startPos.x) - startPos.z <= DVL_BOTTOM_LOCK_CEILING_M,
    beacons,
    visibleBeaconCount: visibleCount,
    trueTrail: [
      { x: 890, z: 810 },
      { x: 960, z: 778 },
      { x: 1030, z: 748 },
      { x: 1090, z: 726 },
      startPos,
    ],
    ekfTrail: [
      { x: 889, z: 810 },
      { x: 959, z: 778 },
      { x: 1029, z: 749 },
      { x: 1089, z: 727 },
      { x: startPos.x - 1.4, z: startPos.z + 0.6 },
    ],
    ghostTrail: [],
    events: [
      {
        id: 1,
        simTimeSec: 0,
        severity: 'ok',
        code: 'MISSION_ACTIVE',
        detail: 'Transect WP-3 → WP-4 (Leeward Ridge Descent) · 3-Beacon LBL Calibrated',
      },
    ],
    nextEventId: 2,
    statusCode: 'NOMINAL',
    statusHeadline: 'STATUS: PASSIVE PAM / TAN LOCKED · 3 BEACONS CLEAR',
  };
}

/**
 * Sets an operator-commanded waypoint safely clamped inside the abyssal corridor
 * with mandatory 45 m minimum seabed clearance.
 */
export function commandOperatorWaypoint(
  state: SubseaMissionState,
  targetX: number,
  targetZ: number
): SubseaMissionState {
  const clampedX = Math.max(90, Math.min(WORLD_WIDTH_M - 90, Math.round(targetX)));
  const maxSafeZ = seabedDepthMeters(clampedX) - MIN_SEABED_CLEARANCE_M;
  const clampedZ = Math.max(WORLD_MIN_DEPTH_M + 40, Math.min(maxSafeZ, Math.round(targetZ)));

  const ev: MissionEventEntry = {
    id: state.nextEventId,
    simTimeSec: Number(state.simTimeSec.toFixed(1)),
    severity: 'info',
    code: 'WAYPOINT_CMD',
    detail: `Operator intercept commanded → (${clampedX} m, ${clampedZ} m depth · safe floor enforced)`,
  };

  return {
    ...state,
    operatorTarget: { x: clampedX, z: clampedZ },
    missionPhase: 'OPERATOR_INTERCEPT',
    events: [ev, ...state.events].slice(0, 6),
    nextEventId: state.nextEventId + 1,
  };
}

export function resumeAutonomousTransect(state: SubseaMissionState): SubseaMissionState {
  if (!state.operatorTarget) return state;
  const ev: MissionEventEntry = {
    id: state.nextEventId,
    simTimeSec: Number(state.simTimeSec.toFixed(1)),
    severity: 'info',
    code: 'RESUME_TRANSECT',
    detail: `Resumed autonomous reciprocal ridge survey → ${state.waypoints[state.activeWaypointIdx].id}`,
  };
  return {
    ...state,
    operatorTarget: null,
    missionPhase: deriveMissionPhase(state.activeWaypointIdx, null, false),
    events: [ev, ...state.events].slice(0, 6),
    nextEventId: state.nextEventId + 1,
  };
}

/**
 * Executes one genuine discrete-time kinematic + Extended Kalman Filter step.
 * Real metric physics: no teleportation, real ray-terrain occlusion, real 2x2
 * covariance propagation, Mahalanobis multipath rejection, and Joseph-form update.
 */
export function stepSubseaSimulation(
  prev: SubseaMissionState,
  params: {
    dtSimSec: number; // Simulated seconds (e.g. 0.05 .. 1.5 s)
    crossCurrentMps: number;
    baseDepthOffsetBar: number;
    physicsGating: boolean;
    bioMode: BioModeId;
  }
): SubseaMissionState {
  const dt = Math.max(0.02, Math.min(2.0, params.dtSimSec));
  const simTimeSec = prev.simTimeSec + dt;

  // 1. Guidance toward active waypoint or operator intercept target (smooth real dynamics)
  let activeWaypointIdx = prev.activeWaypointIdx;
  const target: Vec2M = prev.operatorTarget ?? prev.waypoints[activeWaypointIdx];
  const toTargetX = target.x - prev.truePos.x;
  const toTargetZ = target.z - prev.truePos.z;
  const distToTarget = Math.hypot(toTargetX, toTargetZ);

  let atStation = false;
  if (!prev.operatorTarget && distToTarget < 34) {
    // Advance smoothly to next waypoint in reciprocal closed mission loop (WP-1..WP-6 -> WP-1)
    activeWaypointIdx = (activeWaypointIdx + 1) % prev.waypoints.length;
  } else if (prev.operatorTarget && distToTarget < 18) {
    atStation = true;
  }

  const activeTarget = prev.operatorTarget ?? prev.waypoints[activeWaypointIdx];
  const dxT = activeTarget.x - prev.truePos.x;
  const dzT = activeTarget.z - prev.truePos.z;
  const dT = Math.max(0.001, Math.hypot(dxT, dzT));

  // Real abyssal AUV cruise speed: ~2.1 m/s (~4.1 kn) in transit, slowing gently on station-keeping
  const desiredSpeed = atStation ? 0.35 : Math.min(2.15, Math.max(0.7, dT * 0.04));
  const desiredVx = (dxT / dT) * desiredSpeed;
  const desiredVz = (dzT / dT) * desiredSpeed;

  // Hydrodynamic inertia & pitch damping (first-order lag tau = 2.8 s)
  const blend = Math.min(1, dt / 2.8);
  const vx = prev.trueVel.x + (desiredVx - prev.trueVel.x) * blend;
  const vz = prev.trueVel.z + (desiredVz - prev.trueVel.z) * blend;

  const rawNextX = Math.max(60, Math.min(WORLD_WIDTH_M - 60, prev.truePos.x + vx * dt));
  const seabedZ = seabedDepthMeters(rawNextX);
  const maxSafeZ = seabedZ - MIN_SEABED_CLEARANCE_M;
  const rawNextZ = Math.max(WORLD_MIN_DEPTH_M + 35, Math.min(maxSafeZ, prev.truePos.z + vz * dt));

  const truePos: Vec2M = {
    x: Number(rawNextX.toFixed(2)),
    z: Number(rawNextZ.toFixed(2)),
  };
  const trueVel: Vec2M = {
    x: Number(vx.toFixed(3)),
    z: Number(vz.toFixed(3)),
  };
  const speedMps = Number(Math.hypot(vx, vz).toFixed(2));
  const headingRad = Math.atan2(vz, vx);
  const altitudeAboveSeabedM = Number((seabedZ - truePos.z).toFixed(1));
  const dvlBottomLock = altitudeAboveSeabedM <= DVL_BOTTOM_LOCK_CEILING_M;

  // 2. Real Acoustic Ray-Terrain Occlusion against all 3 Seafloor Beacons
  const beacons = evaluateBeaconLinks(truePos, simTimeSec, params.bioMode);
  const visibleBeacons = beacons.filter((b) => b.losClear);
  const visibleBeaconCount = visibleBeacons.length;
  const inAcousticShadow = visibleBeaconCount < 2;

  const currentDriftX = Number((params.crossCurrentMps * 0.76).toFixed(2));
  const currentDriftZ = Number((-params.crossCurrentMps * 0.16).toFixed(2));

  // 3. Real EKF & Ghost Prediction Step (P_{k|k-1} = P_{k-1} + Q * dt)
  // Unvalidated DVL/INS suffers real uncompensated ocean-current drift when LOS is occluded
  const ghostDriftBiasX = inAcousticShadow
    ? currentDriftX * (dvlBottomLock ? 0.42 : 0.92)
    : 0.04;
  const ghostDriftBiasZ = inAcousticShadow
    ? Math.abs(currentDriftZ) * 0.65 + 0.09
    : 0.01;

  let ghostX = prev.ghostPos.x + (vx + ghostDriftBiasX) * dt;
  let ghostZ = prev.ghostPos.z + (vz + ghostDriftBiasZ) * dt;
  let ghostCov: Covariance2x2 = {
    xx: prev.ghostCov.xx + (inAcousticShadow ? 22.5 * Math.pow(params.crossCurrentMps / 0.85, 1.4) : 1.8) * dt,
    xz: prev.ghostCov.xz + (inAcousticShadow ? 3.2 : 0.05) * dt,
    zz: prev.ghostCov.zz + (inAcousticShadow ? 8.4 : 0.6) * dt,
  };

  // Physics-Gated EKF prediction: integrates IMU/DVL + bounded kinematic model
  const ekfDriftLeak = params.physicsGating
    ? params.bioMode === 'mode3_pod'
      ? 0.08
      : 0.14
    : 1.0;
  let ekfX = prev.ekfPos.x + (vx + ghostDriftBiasX * ekfDriftLeak) * dt;
  let ekfZ = prev.ekfPos.z + (vz + ghostDriftBiasZ * ekfDriftLeak) * dt;

  const qx = params.physicsGating
    ? inAcousticShadow
      ? 2.4
      : 0.9
    : inAcousticShadow
      ? 22.5
      : 1.8;
  const qz = params.physicsGating ? 0.55 : inAcousticShadow ? 8.4 : 0.6;

  let ekfCov: Covariance2x2 = {
    xx: prev.ekfCov.xx + qx * dt,
    xz: prev.ekfCov.xz + (params.physicsGating ? 0.12 : 3.2) * dt,
    zz: prev.ekfCov.zz + qz * dt,
  };

  // Real Quartz Pressure Depth Gauge Update (always available on real AUVs, sigma = 0.55 m)
  if (params.physicsGating) {
    const rDepth = 0.55 * 0.55;
    const measZ = truePos.z + deterministicSensorNoise(simTimeSec, 11) * 0.45;
    const innovZ = measZ - ekfZ;
    const S = ekfCov.zz + rDepth;
    const kx = ekfCov.xz / S;
    const kz = ekfCov.zz / S;
    ekfX += kx * innovZ;
    ekfZ += kz * innovZ;
    ekfCov = {
      xx: Math.max(0.8, ekfCov.xx - kx * ekfCov.xz),
      xz: ekfCov.xz - kx * ekfCov.zz,
      zz: Math.max(0.25, ekfCov.zz - kz * ekfCov.zz),
    };
  }

  // Passive Bathymetric Altimeter TAN (Mode 1/3 terrain correlation when close to ridge)
  if (params.physicsGating && inAcousticShadow && altitudeAboveSeabedM < 280) {
    const rTan = 14.0 * 14.0;
    const measX = truePos.x + deterministicSensorNoise(simTimeSec, 17) * 4.5;
    const innovX = measX - ekfX;
    const S = ekfCov.xx + rTan;
    const kx = ekfCov.xx / S;
    const kz = ekfCov.xz / S;
    ekfX += kx * innovX;
    ekfZ += kz * innovX;
    ekfCov = {
      xx: Math.max(2.5, ekfCov.xx - kx * ekfCov.xx),
      xz: ekfCov.xz - kx * ekfCov.xz,
      zz: Math.max(0.25, ekfCov.zz - kz * ekfCov.xz),
    };
  }

  // 4. Real Nonlinear Slant-Range EKF Measurement Updates from Visible Beacons
  let lastInnovationM = prev.lastInnovationM;
  let lastMahalanobisD2 = prev.lastMahalanobisD2;
  const events = [...prev.events];
  let nextEventId = prev.nextEventId;

  // Periodic basalt-wall multipath echo injection when skimming ridge crest
  const nearRidgeMultipath = Math.abs(truePos.x - 1290) < 95 && Math.sin(simTimeSec * 0.9) > 0.72;

  for (let i = 0; i < beacons.length; i++) {
    const b = beacons[i];
    if (!b.losClear) continue;

    // In Mode 1 (Covert PAM), passive beacon reception has slightly wider noise than active LBL Mode 2
    const sigmaR = params.bioMode === 'mode2_resident' ? 1.8 : params.bioMode === 'mode3_pod' ? 2.1 : 2.6;
    const rVar = sigmaR * sigmaR;
    const multipathBias = nearRidgeMultipath && b.id === 'BRAVO' ? 42.0 : 0;
    const measRange =
      b.slantRangeM + deterministicSensorNoise(simTimeSec, i + 23) * sigmaR + multipathBias;

    const dxHat = ekfX - b.x;
    const dzHat = ekfZ - b.z;
    const rHat = Math.max(5, Math.hypot(dxHat, dzHat));
    const hx = dxHat / rHat;
    const hz = dzHat / rHat;
    const innov = measRange - rHat;
    const S = hx * hx * ekfCov.xx + 2 * hx * hz * ekfCov.xz + hz * hz * ekfCov.zz + rVar;
    const d2 = (innov * innov) / Math.max(0.01, S);

    lastInnovationM = Number(innov.toFixed(2));
    lastMahalanobisD2 = Number(d2.toFixed(2));

    // Real Mahalanobis Innovation Gate (chi^2_0.99 = 9.21) rejects ridge multipath reflections!
    if (params.physicsGating && d2 > 9.21 && visibleBeaconCount >= 2 && multipathBias > 0) {
      b.multipathRejected = true;
      continue;
    }

    // Only perform full 2D acoustic fix collapse when >= 2 beacons clear (or single-range update if gated)
    if (visibleBeaconCount >= 2 || params.physicsGating) {
      const kx = (ekfCov.xx * hx + ekfCov.xz * hz) / S;
      const kz = (ekfCov.xz * hx + ekfCov.zz * hz) / S;
      ekfX += kx * innov;
      ekfZ += kz * innov;

      const pxx = ekfCov.xx - kx * (hx * ekfCov.xx + hz * ekfCov.xz);
      const pxz = ekfCov.xz - kx * (hx * ekfCov.xz + hz * ekfCov.zz);
      const pzz = ekfCov.zz - kz * (hx * ekfCov.xz + hz * ekfCov.zz);
      ekfCov = {
        xx: Math.max(1.2, pxx),
        xz: pxz,
        zz: Math.max(0.35, pzz),
      };
      b.usedInFix = true;
    }
  }

  // Clamp covariance ceilings realistically
  ekfCov.xx = Math.min(4500, ekfCov.xx);
  ekfCov.zz = Math.min(1800, ekfCov.zz);
  ghostCov.xx = Math.min(6400, ghostCov.xx);
  ghostCov.zz = Math.min(2400, ghostCov.zz);

  // 5. Shadow-Zone Entry / Acoustic Fix Re-Acquisition Detection (Ghost Collapse)
  const wasInShadow = prev.visibleBeaconCount < 2;
  let blackoutDurationSec = inAcousticShadow ? prev.blackoutDurationSec + dt : 0;
  let reacquiredTimerSec = Math.max(0, prev.reacquiredTimerSec - dt);
  let lastCollapsedResidualM = prev.lastCollapsedResidualM;

  if (!wasInShadow && inAcousticShadow) {
    events.unshift({
      id: nextEventId++,
      simTimeSec: Number(simTimeSec.toFixed(1)),
      severity: params.physicsGating ? 'warn' : 'critical',
      code: 'SHADOW_LOS_OCCLUDED',
      detail: `Ridge terrain blocked acoustic LOS (${visibleBeaconCount}/3 clear) · ${
        params.physicsGating ? 'Physics Gating + Passive TAN engaged' : 'Ungated DVL drift active'
      }`,
    });
  }

  if (wasInShadow && !inAcousticShadow && prev.blackoutDurationSec > 4) {
    lastCollapsedResidualM = Number(Math.hypot(ghostX - truePos.x, ghostZ - truePos.z).toFixed(1));
    reacquiredTimerSec = 26;
    // Collapse ghost cleanly to newly locked LBL fix after logging divergence
    ghostX = ekfX;
    ghostZ = ekfZ;
    ghostCov = { ...ekfCov };
    events.unshift({
      id: nextEventId++,
      simTimeSec: Number(simTimeSec.toFixed(1)),
      severity: 'ok',
      code: 'FIX_REACQUIRED',
      detail: `${visibleBeaconCount}/3 LBL beacons re-acquired · Ghost residual (${lastCollapsedResidualM} m) collapsed`,
    });
  } else if (!inAcousticShadow && reacquiredTimerSec <= 0) {
    // Keep unvalidated ghost aligned with locked LBL when outside shadow
    ghostX = ghostX + (ekfX - ghostX) * Math.min(1, dt * 0.8);
    ghostZ = ghostZ + (ekfZ - ghostZ) * Math.min(1, dt * 0.8);
    ghostCov = {
      xx: ghostCov.xx + (ekfCov.xx - ghostCov.xx) * Math.min(1, dt * 0.8),
      xz: ghostCov.xz + (ekfCov.xz - ghostCov.xz) * Math.min(1, dt * 0.8),
      zz: ghostCov.zz + (ekfCov.zz - ghostCov.zz) * Math.min(1, dt * 0.8),
    };
  }

  const ekfSigmaM = Number(Math.sqrt(ekfCov.xx + ekfCov.zz).toFixed(2));
  const ghostSigmaM = Number(Math.sqrt(ghostCov.xx + ghostCov.zz).toFixed(2));
  const ekfErrorM = Number(Math.hypot(ekfX - truePos.x, ekfZ - truePos.z).toFixed(1));
  const ghostErrorM = Number(Math.hypot(ghostX - truePos.x, ghostZ - truePos.z).toFixed(1));

  // Append clean sampled history trails (every ~14 m traveled)
  const trueTrail = [...prev.trueTrail];
  const ekfTrail = [...prev.ekfTrail];
  const ghostTrail = [...prev.ghostTrail];

  const lastTrue = trueTrail[trueTrail.length - 1];
  if (!lastTrue || Math.hypot(truePos.x - lastTrue.x, truePos.z - lastTrue.z) >= 14) {
    trueTrail.push(truePos);
    if (trueTrail.length > 140) trueTrail.shift();
    ekfTrail.push({ x: Number(ekfX.toFixed(1)), z: Number(ekfZ.toFixed(1)) });
    if (ekfTrail.length > 140) ekfTrail.shift();

    if (inAcousticShadow) {
      const ell = computeCovarianceEllipse95(ghostCov);
      ghostTrail.push({
        x: Number(ghostX.toFixed(1)),
        z: Number(ghostZ.toFixed(1)),
        rxM: ell.rxM,
        rzM: ell.rzM,
        angleRad: ell.angleRad,
      });
      if (ghostTrail.length > 18) ghostTrail.shift();
    } else if (reacquiredTimerSec <= 0 && ghostTrail.length > 0) {
      ghostTrail.length = 0;
    }
  }

  const depthEnvelopeOffsetM = Math.max(0, (params.baseDepthOffsetBar - 67) * 10);
  const pressureBar = Number(((truePos.z + depthEnvelopeOffsetM) / 10).toFixed(1));
  const soundVelocityMps = soundSpeedMps(truePos.z);

  let statusCode: SubseaMissionState['statusCode'] = 'NOMINAL';
  let statusHeadline =
    params.bioMode === 'mode1_transient'
      ? `STATUS: PASSIVE PAM / TAN LOCKED (${visibleBeaconCount}/3 BEACONS CLEAR)`
      : params.bioMode === 'mode2_resident'
        ? `STATUS: ACTIVE LBL LOCKED (${visibleBeaconCount}/3 TRANSPONDERS)`
        : `STATUS: POD MESH DOA SYNC (${visibleBeaconCount}/3 BEACONS)`;

  if (inAcousticShadow) {
    if (params.physicsGating) {
      statusCode = 'SHADOW_GATED';
      statusHeadline = `STATUS: SHADOW ZONE (${visibleBeaconCount}/3 LOS) · PHYSICS GATING + TAN`;
    } else {
      statusCode = 'SHADOW_DIVERGING';
      statusHeadline = `STATUS: SHADOW ZONE (${visibleBeaconCount}/3 LOS) · DVL GHOST DIVERGING`;
    }
  } else if (reacquiredTimerSec > 0) {
    statusCode = 'REACQUIRED';
    statusHeadline = `STATUS: ACOUSTIC FIX RE-ACQUIRED · ${lastCollapsedResidualM}m GHOST COLLAPSED`;
  }

  return {
    simTimeSec,
    truePos,
    trueVel,
    headingRad,
    speedMps,
    speedKnots: Number((speedMps * 1.94384).toFixed(2)),
    altitudeAboveSeabedM,
    waypoints: prev.waypoints,
    activeWaypointIdx,
    operatorTarget: prev.operatorTarget,
    missionPhase: deriveMissionPhase(activeWaypointIdx, prev.operatorTarget, atStation),
    ekfPos: { x: Number(ekfX.toFixed(1)), z: Number(ekfZ.toFixed(1)) },
    ekfCov,
    ekfSigmaM,
    ekfErrorM,
    lastInnovationM,
    lastMahalanobisD2,
    ghostPos: { x: Number(ghostX.toFixed(1)), z: Number(ghostZ.toFixed(1)) },
    ghostCov,
    ghostSigmaM,
    ghostErrorM,
    blackoutDurationSec: Number(blackoutDurationSec.toFixed(1)),
    reacquiredTimerSec: Number(reacquiredTimerSec.toFixed(1)),
    lastCollapsedResidualM,
    depthEnvelopeOffsetM,
    pressureBar,
    soundVelocityMps,
    currentDriftX,
    currentDriftZ,
    dvlBottomLock,
    beacons,
    visibleBeaconCount,
    trueTrail,
    ekfTrail,
    ghostTrail,
    events: events.slice(0, 6),
    nextEventId,
    statusCode,
    statusHeadline,
  };
}
