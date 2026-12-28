// Pure engineering physics, acoustic noise floor, FPGA MVDR, EKF gating,
// 85-400 bar validation, Epoch-423 governance, and Gross ROI calculation logic.

export type BioModeId = 'mode1_transient' | 'mode2_resident' | 'mode3_pod';

export interface SpectralPoint {
  freqHz: number;
  dss0: number;          // Deep-Sea State Zero (µPa/√Hz)
  foh40MPa: number;      // Deep-Sea Push-Pull FOH (40 MPa)
  foh10MPaMeta: number;  // Metamaterial Push-Pull FOH (10 MPa)
  pztSolid: number;      // Solid-State PZT
  photonicUnsealed: number; // Unsealed Silicon Photonic Cavity
  hybridEnvelope: number; // Combined Dual-Band FOH + PZT envelope
}

/**
 * Computes static hydrostatic OPD shift (meters) for the 40 MPa Push-Pull FOH.
 * Source spec: Linear up to 0.604 m across 0-40 MPa (0-400 bar).
 */
export function computeStaticOpdShiftMeters(pressureBar: number): number {
  const clamped = Math.max(0, Math.min(pressureBar, 1150));
  const pressureMPa = clamped / 10;
  return Number(((pressureMPa / 40) * 0.604).toFixed(4));
}

/**
 * Estimates structural failure probability (%) at given hydrostatic pressure (bar)
 * for each transducer class grounded in empirical 92 bar & 40-115 MPa tests.
 */
export function computeFailureRiskPercent(
  pressureBar: number,
  sensor: 'foh_40mpa' | 'foh_10mpa_meta' | 'pzt_solid' | 'photonic_unsealed'
): number {
  const p = Math.max(0, pressureBar);
  switch (sensor) {
    case 'pzt_solid':
      if (p <= 1150) return 0.0;
      return Math.min(100, Number((((p - 1150) / 200) * 15).toFixed(2)));
    case 'foh_40mpa':
      if (p <= 400) return 0.0;
      return Math.min(100, Number((((p - 400) / 150) * 35).toFixed(2)));
    case 'foh_10mpa_meta':
      if (p <= 100) return 0.0;
      return Math.min(100, Number((((p - 100) / 60) * 45).toFixed(2)));
    case 'photonic_unsealed':
      if (p < 50) return 0.5;
      if (p < 75) return Number((0.5 + ((p - 50) / 25) * 6.5).toFixed(2));
      if (p <= 92) return Number((7.0 + ((p - 75) / 17) * 11.5).toFixed(2)); // 18.50% at 92 bar
      return Math.min(99.5, Number((18.5 + ((p - 92) / 100) * 58).toFixed(2)));
  }
}

/**
 * Generates spectral Minimum Detectable Pressure (MDP in µPa/√Hz) across 20 Hz - 200 kHz.
 * Grounded directly in blueprint empirical anchors:
 * - FOH 40 MPa: 31.62 µPa/√Hz @ 100 Hz, 7.08 µPa/√Hz @ 1 kHz, rolls off >10 kHz.
 * - Active laser OPD lock recovers +11 dB phase resolution (~3.55x lower MDP) at depth.
 * - Omitting Fiber Optic Layer stiffness (E=78.96 GPa, ν=0.16) introduces up to 29.21 dB error.
 * - FOH 10 MPa Metamaterial: flat 20 Hz - 31.5 kHz, 22 µPa/√Hz >2 kHz, >28 dB below DSS0 @ 20 Hz.
 * - Solid-State PZT: 100 µPa/√Hz baseline across 10-200 kHz.
 * - Unsealed Photonic: Q0 collapses >10^6 -> ~10^3 in water/pressure, severe noise floor lift past 75 bar.
 */
export function generateSpectralCurves(options: {
  pressureBar: number;
  laserOpdLock: boolean;
  includeFolModel: boolean;
}): SpectralPoint[] {
  const { pressureBar, laserOpdLock, includeFolModel } = options;
  const freqs = [
    20, 40, 70, 100, 200, 500, 1000, 2000, 5000, 10000, 15000, 20000, 31500,
    50000, 80000, 100000, 150000, 200000,
  ];

  // Uncompensated OPD penalty rises with pressure up to 11 dB (3.548x amplitude)
  const opdFactor = laserOpdLock
    ? 1.0
    : 1.0 + Math.min(1, pressureBar / 400) * (Math.pow(10, 11 / 20) - 1);

  // Omitting FOL stiffness degrades predicted/calibrated sensitivity by 4.29 dB (push-pull)
  const folMismatchFactor = includeFolModel ? 1.0 : Math.pow(10, 4.29 / 20);

  // Unsealed photonic degradation under water damping + pressure > 50 bar
  const photonicPressurePenalty =
    pressureBar <= 50
      ? 1.0
      : pressureBar <= 92
        ? 1.0 + ((pressureBar - 50) / 42) * 8.5
        : 9.5 + ((pressureBar - 92) / 100) * 20;

  return freqs.map((f) => {
    // Knudsen / Wenz Deep-Sea State Zero approximation (µPa/√Hz):
    // ~1500 µPa/√Hz at 20 Hz, ~240 at 100 Hz, ~56 at 1 kHz, ~12 at 10 kHz, rising thermal floor >40 kHz
    const dss0Low = 56 * Math.pow(1000 / Math.max(20, f), 0.85);
    const dss0Thermal = 0.00028 * f;
    const dss0 = Number(Math.max(8.5, Math.sqrt(dss0Low * dss0Low + dss0Thermal * dss0Thermal)).toFixed(2));

    // Deep-Sea Push-Pull FOH (40 MPa): anchored at 31.62 @ 100 Hz, 7.08 @ 1 kHz, rolls off steeply >10 kHz
    let fohBase: number;
    if (f <= 1000) {
      // Log-log interpolation between (100 Hz, 31.62) and (1000 Hz, 7.08)
      const slope = Math.log10(7.08 / 31.62) / Math.log10(1000 / 100);
      fohBase = 7.08 * Math.pow(f / 1000, slope);
    } else if (f <= 10000) {
      // Gentle rise from 7.08 @ 1 kHz to 14.5 @ 10 kHz
      fohBase = 7.08 * Math.pow(f / 1000, 0.31);
    } else {
      // Mechanical roll-off above 10 kHz for 40 MPa mandrel
      fohBase = 14.5 * Math.pow(f / 10000, 1.95);
    }
    const fohOverpressure = pressureBar > 400 ? 1 + (pressureBar - 400) * 0.04 : 1;
    const foh40MPa = Number((fohBase * opdFactor * folMismatchFactor * fohOverpressure).toFixed(2));

    // Miniaturized Metamaterial Push-Pull FOH (~10 MPa): flat 20 Hz-31.5 kHz, 22 µPa/√Hz >2 kHz
    let metaBase = f < 2000 ? 22 * Math.pow(2000 / f, 0.25) : f <= 31500 ? 22 : 22 * Math.pow(f / 31500, 2.2);
    if (pressureBar > 100) {
      metaBase *= 1 + (pressureBar - 100) * 0.12;
    }
    const foh10MPaMeta = Number((metaBase * folMismatchFactor).toFixed(2));

    // Solid-State PZT: higher low-freq noise (180-100 µPa/√Hz), rock-solid broadband 10-200 kHz
    const pztBase =
      f < 1000
        ? 140 * Math.pow(1000 / f, 0.28)
        : f <= 120000
          ? 100 * Math.pow(f / 10000, 0.04)
          : 112 * Math.pow(f / 120000, 0.45);
    const pztSolid = Number(Math.max(95, pztBase).toFixed(2));

    // Unsealed Silicon Photonic Microcavity: lab NEP 145 µPa/√Hz @ 22 kHz, collapses under fluid damping & pressure
    const photonicBase = f < 1000 ? 320 * Math.pow(1000 / f, 0.4) : 145 * Math.pow(Math.max(1, f / 22000), 0.15);
    const photonicUnsealed = Number((photonicBase * photonicPressurePenalty).toFixed(2));

    // Dual-Band Hybrid Envelope: best-in-band handoff at 10 kHz crossover
    const hybridEnvelope = Number((f <= 10000 ? Math.min(foh40MPa, pztSolid) : Math.min(foh40MPa, pztSolid)).toFixed(2));

    return {
      freqHz: f,
      dss0,
      foh40MPa,
      foh10MPaMeta,
      pztSolid,
      photonicUnsealed,
      hybridEnvelope,
    };
  });
}

export interface PolarSample {
  angleDeg: number;
  fpgaMvdrDb: number;
  gpuSbqaDb: number;
}

/**
 * Computes normalized 16-element ULA polar beam pattern (dB, -40 to 0)
 * comparing deterministic Artix-7 FPGA Q16.16 MVDR (85 µs, stable nulling)
 * against degraded/jittered GPU stochastic heuristic (>14.2 ms latency induces mainlobe slip).
 */
export function computeBeamformerPolar(
  targetDeg: number,
  jammerDeg: number,
  targetVelocityKnots: number
): {
  samples: PolarSample[];
  fpgaLatencyUs: number;
  gpuAvgLatencyMs: number;
  gpuTailLatencyMs: number;
  fpgaSnrGainDb: number;
  gpuSlipDeg: number;
  jammerNullDepthDb: number;
} {
  const N = 16;
  const dOverLambda = 0.5;
  // Moving target slips angularly during >14.2 ms solver lag
  const gpuSlipDeg = Number((targetVelocityKnots * 0.42).toFixed(1));
  const samples: PolarSample[] = [];

  const toRad = (deg: number) => (deg * Math.PI) / 180;

  for (let angle = -90; angle <= 90; angle += 2) {
    const u = Math.sin(toRad(angle));
    const uTarget = Math.sin(toRad(targetDeg));
    const uJammer = Math.sin(toRad(jammerDeg));
    const uSlipped = Math.sin(toRad(targetDeg - gpuSlipDeg));

    // Conventional + MVDR spatial null projection for deterministic FPGA
    const psiT = Math.PI * dOverLambda * (u - uTarget);
    const rawBeam =
      Math.abs(psiT) < 1e-6
        ? 1
        : Math.abs(Math.sin(N * psiT) / (N * Math.sin(psiT)));

    // Sharp MVDR null at jammer direction (>32 dB notch)
    const jammerDist = Math.abs(u - uJammer);
    const nullNotch = 1 - 0.975 * Math.exp(-Math.pow(jammerDist / 0.045, 2));
    const fpgaMag = Math.max(0.01, rawBeam * nullNotch);
    const fpgaMvdrDb = Number(Math.max(-40, 20 * Math.log10(fpgaMag)).toFixed(2));

    // GPU stochastic heuristic: slipped mainlobe + higher sidelobe floor + shallower null
    const psiS = Math.PI * dOverLambda * (u - uSlipped);
    const slippedBeam =
      Math.abs(psiS) < 1e-6
        ? 0.82
        : Math.abs(Math.sin(N * psiS) / (N * Math.sin(psiS))) * 0.82;
    const gpuNull = 1 - 0.58 * Math.exp(-Math.pow(jammerDist / 0.08, 2));
    const gpuMag = Math.max(0.045, slippedBeam * gpuNull + 0.04);
    const gpuSbqaDb = Number(Math.max(-40, 20 * Math.log10(gpuMag)).toFixed(2));

    samples.push({ angleDeg: angle, fpgaMvdrDb, gpuSbqaDb });
  }

  const separation = Math.abs(targetDeg - jammerDeg);
  const jammerNullDepthDb = separation < 8 ? -14.2 : -33.6;

  return {
    samples,
    fpgaLatencyUs: 85,
    gpuAvgLatencyMs: 14.2,
    gpuTailLatencyMs: 52.4,
    fpgaSnrGainDb: 8.2,
    gpuSlipDeg,
    jammerNullDepthDb,
  };
}

export interface EkfStateSnapshot {
  t: number;
  trueX: number;
  trueY: number;
  estX: number;
  estY: number;
  ghostX: number;
  ghostY: number;
  inShadowZone: boolean;
  covarianceRadius: number;
  innovationResidualM: number;
  gatedTruncated: boolean;
  statusLabel: string;
}

/**
 * Pure deterministic EKF Shadow-Zone & Ghost-Trajectory trajectory step model.
 * Simulates an AUV surveying 0..100 normalized horizontal path across a volcanic ridge
 * acoustic shadow zone (x in [36, 68]).
 */
export function evaluateEkfStep(params: {
  progress: number;          // 0..1 along survey track
  crossCurrentMps: number;   // 0..1.5 m/s unmodeled cross-current
  physicsGating: boolean;
  bioMode: BioModeId;
}): EkfStateSnapshot {
  const p = ((params.progress % 1) + 1) % 1;
  const trueX = 6 + p * 88;
  // Gentle curved bathymetric survey contour
  const trueY = 52 + Math.sin(p * Math.PI * 2) * 14;

  // Acoustic shadow zone behind volcanic ridge: trueX in [36, 68]
  const inShadowZone = trueX >= 36 && trueX <= 68;
  const shadowProgress = inShadowZone ? (trueX - 36) / 32 : 0;

  // Unconstrained open-loop ghost divergence driven by cross-current + DVL bias
  const driftScale = params.crossCurrentMps * 22 + 6;
  const ghostOffsetY = inShadowZone
    ? -(Math.pow(shadowProgress, 1.35) * driftScale)
    : trueX > 68 && trueX < 74
      ? -(1 - (trueX - 68) / 6) * driftScale * 0.25
      : 0;
  const ghostOffsetX = inShadowZone ? shadowProgress * 4.5 : 0;

  const ghostX = Number((trueX + ghostOffsetX).toFixed(2));
  const ghostY = Number((trueY + ghostOffsetY).toFixed(2));

  // Physics-based gating truncates unfeasible hydrodynamic/bathymetric hypotheses
  const modeTightening =
    params.bioMode === 'mode3_pod' ? 0.55 : params.bioMode === 'mode2_resident' ? 0.72 : 0.85;
  const gatedOffsetY = params.physicsGating
    ? Math.max(-7.5, Math.min(7.5, ghostOffsetY * 0.28 * modeTightening))
    : ghostOffsetY;
  const gatedOffsetX = params.physicsGating ? ghostOffsetX * 0.25 : ghostOffsetX;

  const estX = Number((trueX + gatedOffsetX).toFixed(2));
  const estY = Number((trueY + gatedOffsetY).toFixed(2));

  const baseCov = params.bioMode === 'mode2_resident' ? 3.0 : params.bioMode === 'mode3_pod' ? 3.8 : 4.4;
  const covarianceRadius = Number(
    (inShadowZone
      ? baseCov + shadowProgress * (params.physicsGating ? 7.5 : 22.0)
      : baseCov).toFixed(2)
  );

  const innovationResidualM = Number(
    (Math.hypot(estX - trueX, estY - trueY) * 6.5).toFixed(1)
  );
  const gatedTruncated = inShadowZone && params.physicsGating && Math.abs(ghostOffsetY) > 6;

  let statusLabel = 'Locked · Passive TAN';
  if (inShadowZone) {
    statusLabel = params.physicsGating
      ? 'Shadow Zone (z_k = ∅) · Physics Gating Active'
      : 'Shadow Zone (z_k = ∅) · Ghost Trajectory Diverging';
  } else if (trueX > 68 && trueX <= 76) {
    statusLabel = 'Re-Acquisition · Innovation Residual Collapse';
  } else if (params.bioMode === 'mode2_resident') {
    statusLabel = 'Locked · Active Port Survey';
  } else if (params.bioMode === 'mode3_pod') {
    statusLabel = 'Locked · Distributed Pod DOA Sync';
  }

  return {
    t: Number(p.toFixed(4)),
    trueX: Number(trueX.toFixed(2)),
    trueY: Number(trueY.toFixed(2)),
    estX,
    estY,
    ghostX,
    ghostY,
    inShadowZone,
    covarianceRadius,
    innovationResidualM,
    gatedTruncated,
    statusLabel,
  };
}

export type GateVerdict = 'KEEP' | 'REVISE' | 'KILL';

export interface TestMatrixInputs {
  cyclesCompleted: number;      // Target 100 cycles
  maxPressureBar: number;       // 85-400 bar
  structuralFailure: boolean;
  opdShiftMeters: number;       // <= 0.604 m at 40 MPa
  sensitivityDriftDb: number;   // < 1.0 dB
  laserOpdLockActive: boolean;
  fohMdp1kHz: number;           // <= 7.08 µPa/√Hz
  fohMdp100Hz: number;          // <= 31.62 µPa/√Hz
  fpgaLatencyUs: number;        // <= 100 µs (KILL if > 10000 µs = 10 ms)
  snrGainDb: number;            // >= 6.0 dB
}

export interface GateEvaluation {
  gateNumber: number;
  title: string;
  verdict: GateVerdict;
  summary: string;
}

/**
 * Deterministic 85-400 Bar Test Matrix Adjudicator matching Section 5.1 rules.
 */
export function evaluateTestMatrix(inputs: TestMatrixInputs): {
  gates: GateEvaluation[];
  overallVerdict: GateVerdict;
} {
  // Gate 1: Hydrostatic Cycling (100 cycles 8.5 -> 40 MPa)
  const expectedMaxOpd = computeStaticOpdShiftMeters(Math.max(400, inputs.maxPressureBar));
  let gate1: GateVerdict = 'KEEP';
  let g1Msg = `${inputs.cyclesCompleted} cycles at ${inputs.maxPressureBar} bar; OPD ${inputs.opdShiftMeters.toFixed(3)} m linear.`;
  if (inputs.structuralFailure || inputs.opdShiftMeters > expectedMaxOpd + 0.05) {
    gate1 = 'KILL';
    g1Msg = inputs.structuralFailure
      ? 'Structural fracture or non-recoverable buckling detected.'
      : `Non-linear OPD excursion (${inputs.opdShiftMeters.toFixed(3)} m > ${expectedMaxOpd.toFixed(3)} m).`;
  } else if (inputs.cyclesCompleted < 100) {
    gate1 = 'REVISE';
    g1Msg = `Only ${inputs.cyclesCompleted}/100 cycles completed; full 100-cycle soak required.`;
  }

  // Gate 2: Post-Cycle Calibration Drift (< 1.0 dB, laser OPD lock)
  let gate2: GateVerdict = 'KEEP';
  let g2Msg = `Drift ${inputs.sensitivityDriftDb.toFixed(2)} dB (<1.0 dB); active laser OPD lock engaged (+11 dB).`;
  if (!inputs.laserOpdLockActive || inputs.sensitivityDriftDb >= 1.0) {
    gate2 = 'REVISE';
    g2Msg = !inputs.laserOpdLockActive
      ? 'Laser wavelength OPD lock disengaged; phase resolution degraded by 11 dB.'
      : `Post-soak drift ${inputs.sensitivityDriftDb.toFixed(2)} dB exceeds 1.0 dB limit; revise potting/lock.`;
  }

  // Gate 3: Quiet-Ocean Noise Floor (<= 7.08 @ 1 kHz, <= 31.62 @ 100 Hz)
  let gate3: GateVerdict = 'KEEP';
  let g3Msg = `FOH MDP ${inputs.fohMdp1kHz.toFixed(2)} µPa/√Hz @ 1 kHz and ${inputs.fohMdp100Hz.toFixed(2)} @ 100 Hz (below DSS0).`;
  if (inputs.fohMdp1kHz > 56 || inputs.fohMdp100Hz > 240) {
    gate3 = 'KILL';
    g3Msg = 'FOH noise floor breached Deep-Sea State Zero baseline.';
  } else if (inputs.fohMdp1kHz > 7.08 || inputs.fohMdp100Hz > 31.62) {
    gate3 = 'REVISE';
    g3Msg = 'MDP above 40 MPa push-pull target floor (7.08 / 31.62 µPa/√Hz) though still below DSS0.';
  }

  // Gate 4: Dual-Band Crossover & Latency (<= 100 µs target, KILL > 10 ms; SNR >= 6 dB)
  let gate4: GateVerdict = 'KEEP';
  let g4Msg = `Artix-7 Q16.16 MVDR latency ${inputs.fpgaLatencyUs} µs (<=100 µs), SNR gain +${inputs.snrGainDb.toFixed(1)} dB.`;
  if (inputs.fpgaLatencyUs > 10000) {
    gate4 = 'KILL';
    g4Msg = `Latency ${(inputs.fpgaLatencyUs / 1000).toFixed(2)} ms violates 10.0 ms real-time hard bound (mainlobe slip).`;
  } else if (inputs.fpgaLatencyUs > 100 || inputs.snrGainDb < 6.0) {
    gate4 = 'REVISE';
    g4Msg = `Target gate missed (latency ${inputs.fpgaLatencyUs} µs vs 100 µs target; SNR +${inputs.snrGainDb.toFixed(1)} dB vs >=6.0 dB).`;
  }

  const gates: GateEvaluation[] = [
    { gateNumber: 1, title: 'Hydrostatic Cycling (85–400 bar)', verdict: gate1, summary: g1Msg },
    { gateNumber: 2, title: 'Post-Cycle Calibration Drift', verdict: gate2, summary: g2Msg },
    { gateNumber: 3, title: 'Quiet-Ocean Noise Floor (DSS0)', verdict: gate3, summary: g3Msg },
    { gateNumber: 4, title: 'Dual-Band Crossover & FPGA Latency', verdict: gate4, summary: g4Msg },
  ];

  const overallVerdict: GateVerdict = gates.some((g) => g.verdict === 'KILL')
    ? 'KILL'
    : gates.some((g) => g.verdict === 'REVISE')
      ? 'REVISE'
      : 'KEEP';

  return { gates, overallVerdict };
}

/**
 * Authoritative Epoch-Fenced E-Stop Gate (Veklom Section 5.1)
 * ACCEPT iff E_cmd > E_sys; REJECT (HTTP 423 Locked) iff E_cmd <= E_sys.
 */
export function evaluateEpochCommand(
  currentSystemEpoch: number,
  commandEpoch: number
): {
  accepted: boolean;
  httpStatus: 200 | 423;
  nextSystemEpoch: number;
  reason: string;
} {
  if (commandEpoch > currentSystemEpoch) {
    return {
      accepted: true,
      httpStatus: 200,
      nextSystemEpoch: commandEpoch,
      reason: `Epoch advanced ${currentSystemEpoch} → ${commandEpoch}; producer writes halted and sealed via RFC 8785 / SHA-256.`,
    };
  }
  return {
    accepted: false,
    httpStatus: 423,
    nextSystemEpoch: currentSystemEpoch,
    reason: `HTTP 423 Locked: Stale or replayed epoch (E_cmd ${commandEpoch} <= E_sys ${currentSystemEpoch}) rejected fail-closed.`,
  };
}

export interface RoiInputs {
  fleetUnits: number;
  fohInterrogatorUnitCost: number; // Push-pull FOH wet end + laser interrogator ($)
  pztFpgaUnitCost: number;         // Solid-state PZT array + Artix-7 FPGA ($)
  annualContractRevenuePerUnit: number; // Annual mission/contract value ($)
  annualOpsCostPerUnit: number;    // Annual maintenance/vessel/compute ops ($)
  unsealedReplacementCostPerUnit: number; // Cost of a 92-bar failure recovery & swap ($)
  horizonYears: number;            // 3 to 7 years
}

export interface RoiYearRow {
  year: number;
  annualRevenue: number;
  annualOpsCost: number;
  avoidedFailureSavings: number;
  netCashflow: number;
  cumulativeNet: number;
}

export interface RoiProjection {
  totalCapex: number;
  totalGrossRevenue: number;
  totalAvoidedFailureSavings: number;
  totalNetProfit: number;
  grossRoiPercent: number;
  paybackMonths: number | null;
  yearly: RoiYearRow[];
}

/**
 * Parameterized Gross ROI Projection comparing Dual-Band FOH + PZT (0.00% failure @ 92 bar)
 * against unsealed photonic baseline (18.5% failure rate @ 92 bar).
 */
export function computeRoiProjection(inputs: RoiInputs): RoiProjection {
  const units = Math.max(1, Math.round(inputs.fleetUnits));
  const years = Math.max(1, Math.min(10, Math.round(inputs.horizonYears)));
  const unitCapex = inputs.fohInterrogatorUnitCost + inputs.pztFpgaUnitCost;
  const totalCapex = unitCapex * units;

  // Expected annual avoided replacements at 18.5% unsealed photonic failure rate vs 0.00% hybrid
  const annualAvoidedFailures = Math.round(units * 0.185 * inputs.unsealedReplacementCostPerUnit);

  let cumulativeNet = -totalCapex;
  let totalGrossRevenue = 0;
  let totalAvoidedFailureSavings = 0;
  let paybackMonths: number | null = null;
  const yearly: RoiYearRow[] = [];

  for (let y = 1; y <= years; y++) {
    const annualRevenue = units * inputs.annualContractRevenuePerUnit;
    const annualOpsCost = units * inputs.annualOpsCostPerUnit;
    const avoidedFailureSavings = annualAvoidedFailures;
    const netCashflow = annualRevenue - annualOpsCost + avoidedFailureSavings;
    const prevCum = cumulativeNet;
    cumulativeNet += netCashflow;

    if (paybackMonths === null && cumulativeNet >= 0 && netCashflow > 0) {
      const fractionOfYear = Math.abs(prevCum) / netCashflow;
      paybackMonths = Math.max(1, Math.round(((y - 1) + fractionOfYear) * 12));
    }

    totalGrossRevenue += annualRevenue;
    totalAvoidedFailureSavings += avoidedFailureSavings;

    yearly.push({
      year: y,
      annualRevenue,
      annualOpsCost,
      avoidedFailureSavings,
      netCashflow,
      cumulativeNet,
    });
  }

  const totalNetProfit = cumulativeNet;
  const grossRoiPercent =
    totalCapex > 0 ? Number(((totalNetProfit / totalCapex) * 100).toFixed(1)) : 0;

  return {
    totalCapex,
    totalGrossRevenue,
    totalAvoidedFailureSavings,
    totalNetProfit,
    grossRoiPercent,
    paybackMonths,
    yearly,
  };
}

export interface RidgeMissionSnapshot {
  progress: number;          // 0..1 continuous loop
  trueX: number;             // World coords [0..1440]
  trueY: number;             // World coords [0..820]
  headingRad: number;
  estX: number;
  estY: number;
  ghostX: number;
  ghostY: number;
  depthMeters: number;       // 600 - 900 m calibrated to ridge profile
  pressureBar: number;
  soundVelocityMps: number;  // ~1485.2 m/s across thermocline
  currentDriftX: number;
  currentDriftY: number;
  inShadowZone: boolean;
  justReacquired: boolean;
  covarianceTraceMeters: number;
  ghostCovarianceMeters: number;
  positionErrorMeters: number;
  statusCode: 'NOMINAL' | 'SHADOW_GATED' | 'SHADOW_DIVERGING' | 'REACQUIRED';
  statusHeadline: string;
}

/**
 * Bathymetric ridge elevation profile in normalized coordinates [0..1] -> yNorm [0..1].
 * Matches the volcanic ridge geometry with BEACON-ALPHA (x=0.15), BEACON-BRAVO crest (x=0.50),
 * and BEACON-CHARLIE abyssal plain (x=0.85).
 */
export function ridgeFloorYNorm(xNorm: number): number {
  const baseline = 0.805 + Math.sin(xNorm * Math.PI * 5.2) * 0.012;
  // Prominent volcanic ridge crest centered around x = 0.49
  const ridgePeak = 0.305 * Math.exp(-Math.pow((xNorm - 0.485) / 0.095, 2));
  const shoulder = 0.055 * Math.exp(-Math.pow((xNorm - 0.56) / 0.14, 2));
  return Number(Math.max(0.45, Math.min(0.86, baseline - ridgePeak - shoulder)).toFixed(4));
}

/**
 * Pure deterministic autonomous AUV survey step over the volcanic ridge.
 * Completely independent of mouse/cursor input.
 */
export function evaluateAutonomousRidgeMission(params: {
  progress: number;
  baseDepthOffsetBar: number; // Allows operator to inspect 65-400 bar envelope
  crossCurrentMps: number;
  physicsGating: boolean;
  bioMode: BioModeId;
}): RidgeMissionSnapshot {
  const p = ((params.progress % 1) + 1) % 1;
  // Horizontal transit from xNorm = 0.06 to 0.94
  const xNorm = 0.06 + p * 0.88;
  // Autonomous terrain-following contour ~18% above ridge crest
  const floorY = ridgeFloorYNorm(xNorm);
  const cruiseY = Math.min(0.60, floorY - 0.135) - Math.sin(p * Math.PI * 2) * 0.025;

  // Next step for exact heading tangent
  const pNext = (p + 0.004) % 1;
  const xNext = 0.06 + pNext * 0.88;
  const floorNext = ridgeFloorYNorm(xNext);
  const cruiseNext = Math.min(0.60, floorNext - 0.135) - Math.sin(pNext * Math.PI * 2) * 0.025;

  const worldW = 1440;
  const worldH = 820;
  const trueX = xNorm * worldW;
  const trueY = cruiseY * worldH;
  const headingRad = Math.atan2((cruiseNext - cruiseY) * worldH, (xNext - xNorm) * worldW);

  // Geometric acoustic shadow zone behind BEACON-BRAVO crest (xNorm in [0.51, 0.715])
  const inShadowZone = xNorm >= 0.51 && xNorm <= 0.715;
  const justReacquired = xNorm > 0.715 && xNorm <= 0.815;
  const shadowFrac = inShadowZone ? (xNorm - 0.51) / 0.205 : 0;

  // Cross-current vector (m/s)
  const currentDriftX = Number((params.crossCurrentMps * 0.76).toFixed(2));
  const currentDriftY = Number((-params.crossCurrentMps * 0.18).toFixed(2));

  // Unvalidated DVL ghost trajectory diverges down-slope into shadow cavity
  const ghostScale = 1 + (params.crossCurrentMps - 0.85) * 0.55;
  const ghostDx = inShadowZone
    ? -shadowFrac * 145 * ghostScale
    : justReacquired
      ? -(1 - (xNorm - 0.715) / 0.1) * 95 * ghostScale
      : 0;
  const ghostDy = inShadowZone
    ? Math.pow(shadowFrac, 1.25) * 105 * ghostScale
    : justReacquired
      ? (1 - (xNorm - 0.715) / 0.1) * 72 * ghostScale
      : 0;

  const ghostX = Number((trueX + ghostDx).toFixed(1));
  const ghostY = Number((trueY + ghostDy).toFixed(1));

  const ghostCovarianceMeters = Number(
    (inShadowZone ? 14.5 + Math.pow(shadowFrac, 1.15) * 84.1 : 98.6).toFixed(1)
  );

  // Physics-gated EKF estimate vs ungated open-loop estimate
  const modeFactor =
    params.bioMode === 'mode3_pod' ? 0.62 : params.bioMode === 'mode2_resident' ? 0.75 : 0.84;
  const estDx = params.physicsGating
    ? ghostDx * 0.16 * modeFactor
    : inShadowZone
      ? ghostDx
      : ghostDx * 0.22;
  const estDy = params.physicsGating
    ? ghostDy * 0.16 * modeFactor
    : inShadowZone
      ? ghostDy
      : ghostDy * 0.22;

  const estX = Number((trueX + estDx).toFixed(1));
  const estY = Number((trueY + estDy).toFixed(1));

  const baseCov = params.bioMode === 'mode2_resident' ? 3.2 : params.bioMode === 'mode3_pod' ? 3.6 : 4.0;
  const covarianceTraceMeters = Number(
    (inShadowZone
      ? params.physicsGating
        ? baseCov + shadowFrac * 14.4 * modeFactor
        : ghostCovarianceMeters
      : baseCov).toFixed(2)
  );

  const positionErrorMeters = Number(
    Math.max(1.8, Math.hypot(estX - trueX, estY - trueY) * 0.52).toFixed(1)
  );

  // Depth calibrated around 620-890 m + optional pressure envelope shift
  const baseDepth = 410 + cruiseY * 520 + Math.max(0, (params.baseDepthOffsetBar - 67) * 10);
  const depthMeters = Number(baseDepth.toFixed(1));
  const pressureBar = Number((depthMeters / 10).toFixed(1));
  const soundVelocityMps = Number((1485.0 + (cruiseY < 0.42 ? 1.4 : 0.2)).toFixed(1));

  let statusCode: RidgeMissionSnapshot['statusCode'] = 'NOMINAL';
  let statusHeadline =
    params.bioMode === 'mode1_transient'
      ? 'STATUS: PASSIVE PAM / TAN LOCKED (COVERT)'
      : params.bioMode === 'mode2_resident'
        ? 'STATUS: LBL NOMINAL (CLOSED-LOOP LOCKED)'
        : 'STATUS: POD MESH DOA SYNC (LOCKED)';

  if (inShadowZone) {
    if (params.physicsGating) {
      statusCode = 'SHADOW_GATED';
      statusHeadline = 'STATUS: SHADOW ZONE (z_k = ∅) · PHYSICS GATING ACTIVE';
    } else {
      statusCode = 'SHADOW_DIVERGING';
      statusHeadline = 'STATUS: SHADOW ZONE (LOS BLOCKED) · GHOST DIVERGENCE';
    }
  } else if (justReacquired) {
    statusCode = 'REACQUIRED';
    statusHeadline = 'STATUS: ACOUSTIC FIX RE-ACQUIRED · GHOST COLLAPSED';
  }

  return {
    progress: Number(p.toFixed(4)),
    trueX: Number(trueX.toFixed(1)),
    trueY: Number(trueY.toFixed(1)),
    headingRad,
    estX,
    estY,
    ghostX,
    ghostY,
    depthMeters,
    pressureBar,
    soundVelocityMps,
    currentDriftX,
    currentDriftY,
    inShadowZone,
    justReacquired,
    covarianceTraceMeters,
    ghostCovarianceMeters,
    positionErrorMeters,
    statusCode,
    statusHeadline,
  };
}

export interface Aer1Receipt {
  seq: number;
  prevDigest: string;
  digest: string;
  tool: string;
  provenanceClass: 'EXECUTED BY KERNEL' | 'OBSERVED VIA GATEWAY' | 'LOGGED BY AGENT';
  close: boolean;
}

/**
 * Verifies canonical aer1 receipt chain continuity (genesis seq=1, 64-zero prevDigest,
 * monotonic sequence, non-truncated prevDigest links, and close=true only on final entry).
 */
export function verifyAer1ReceiptChain(receipts: Aer1Receipt[]): {
  valid: boolean;
  checkedCount: number;
  error: string | null;
} {
  if (receipts.length === 0) {
    return { valid: false, checkedCount: 0, error: 'Empty receipt chain' };
  }
  const zeroHash = '0'.repeat(64);
  for (let i = 0; i < receipts.length; i++) {
    const r = receipts[i];
    if (r.seq !== i + 1) {
      return { valid: false, checkedCount: i, error: `Sequence discontinuity at index ${i}` };
    }
    if (i === 0 && r.prevDigest !== zeroHash) {
      return { valid: false, checkedCount: 0, error: 'Genesis entry must have 64-zero prevDigest' };
    }
    if (i > 0 && r.prevDigest !== receipts[i - 1].digest) {
      return { valid: false, checkedCount: i, error: `DIGEST_MISMATCH at seq ${r.seq}` };
    }
    if (r.close && i !== receipts.length - 1) {
      return { valid: false, checkedCount: i, error: `Premature epoch closure at seq ${r.seq}` };
    }
  }
  return { valid: true, checkedCount: receipts.length, error: null };
}

/**
 * Pure horizontal swipe resolver for touch-accessible Executive Pitch Deck navigation.
 * Negative deltaX (swipe left) advances; positive deltaX (swipe right) goes back.
 */
export function resolveDeckSwipe(
  deltaX: number,
  currentIndex: number,
  totalSlides: number,
  thresholdPx = 48
): number {
  if (totalSlides <= 1) return 0;
  if (deltaX <= -thresholdPx) {
    return Math.min(totalSlides - 1, currentIndex + 1);
  }
  if (deltaX >= thresholdPx) {
    return Math.max(0, currentIndex - 1);
  }
  return currentIndex;
}

/**
 * Clamps draggable spatial capsule translate3d offsets inside safe viewport bounds
 * so operators on touch tablets or mice can never drag telemetry capsules off-screen.
 */
export function clampCapsuleOffset(
  x: number,
  y: number,
  maxOffsetX: number,
  maxOffsetY: number
): { x: number; y: number } {
  return {
    x: Math.max(-maxOffsetX, Math.min(maxOffsetX, Math.round(x))),
    y: Math.max(-maxOffsetY, Math.min(maxOffsetY, Math.round(y))),
  };
}


