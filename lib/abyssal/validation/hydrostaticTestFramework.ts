import {
  computeStaticOpdShiftMeters,
  computeFailureRiskPercent,
  evaluateTestMatrix,
  GateVerdict,
  GateEvaluation,
} from '../lib/physics';

export type ValidationProfileId =
  | 'nominal_hybrid_40mpa'
  | 'laser_lock_fault'
  | 'unsealed_photonic_92bar'
  | 'gpu_stochastic_solver'
  | 'iec_coupler_violation';

export interface HydrostaticCyclePoint {
  cycle: number;
  pressureBar: number;
  pressureMPa: number;
  fohOpdShiftMeters: number;
  fohDriftDb: number;
  pztResponsivityDriftDb: number;
  pztHarmonicDistortionDb: number;
  unsealedSurvivalPercent: number;
  status: 'PASS' | 'WARN' | 'FAIL';
}

export interface IecComplianceCheck {
  standard: 'IEC 60565-1:2020' | 'IEC 60565-2:2019';
  clause: string;
  requirement: string;
  measuredValue: string;
  passed: boolean;
  note: string;
}

export interface ValidationSuiteConfig {
  profileId: ValidationProfileId;
  profileName: string;
  cycles: number;
  minPressureBar: number;
  maxPressureBar: number;
  laserOpdLockActive: boolean;
  includeFolStiffnessModel: boolean;
  useUnsealedPhotonic: boolean;
  fpgaLatencyUs: number;
  snrGainDb: number;
  couplerHasCompliantPotting: boolean;
  couplerHasGasBubbles: boolean;
  evaluateMultiElementArrayUnder60565_1: boolean;
}

export interface ValidationSuiteReport {
  runId: string;
  timestampIso: string;
  config: ValidationSuiteConfig;
  cycleTrace: HydrostaticCyclePoint[];
  finalOpdMeters: number;
  finalFohDriftDb: number;
  finalPztDriftDb: number;
  finalPztHarmonicDistortionDb: number;
  fohMdp1kHz: number;
  fohMdp100Hz: number;
  structuralFailure: boolean;
  gates: GateEvaluation[];
  iecChecks: IecComplianceCheck[];
  iecCompliant: boolean;
  overallVerdict: GateVerdict;
  summaryNote: string;
}

export const VALIDATION_PROFILES: Record<ValidationProfileId, ValidationSuiteConfig> = {
  nominal_hybrid_40mpa: {
    profileId: 'nominal_hybrid_40mpa',
    profileName: 'Nominal Dual-Band FOH + PZT (85–400 bar)',
    cycles: 100,
    minPressureBar: 85,
    maxPressureBar: 400,
    laserOpdLockActive: true,
    includeFolStiffnessModel: true,
    useUnsealedPhotonic: false,
    fpgaLatencyUs: 85,
    snrGainDb: 8.2,
    couplerHasCompliantPotting: false,
    couplerHasGasBubbles: false,
    evaluateMultiElementArrayUnder60565_1: false,
  },
  laser_lock_fault: {
    profileId: 'laser_lock_fault',
    profileName: 'Fault: Disengaged Laser Wavelength OPD Lock',
    cycles: 100,
    minPressureBar: 85,
    maxPressureBar: 400,
    laserOpdLockActive: false,
    includeFolStiffnessModel: true,
    useUnsealedPhotonic: false,
    fpgaLatencyUs: 85,
    snrGainDb: 8.2,
    couplerHasCompliantPotting: false,
    couplerHasGasBubbles: false,
    evaluateMultiElementArrayUnder60565_1: false,
  },
  unsealed_photonic_92bar: {
    profileId: 'unsealed_photonic_92bar',
    profileName: 'Baseline: Unsealed Silicon Photonic Cavity (92 bar)',
    cycles: 100,
    minPressureBar: 85,
    maxPressureBar: 92,
    laserOpdLockActive: true,
    includeFolStiffnessModel: true,
    useUnsealedPhotonic: true,
    fpgaLatencyUs: 85,
    snrGainDb: 2.1,
    couplerHasCompliantPotting: false,
    couplerHasGasBubbles: false,
    evaluateMultiElementArrayUnder60565_1: false,
  },
  gpu_stochastic_solver: {
    profileId: 'gpu_stochastic_solver',
    profileName: 'Fault: GPU Stochastic Heuristic Solver (14.2 ms)',
    cycles: 100,
    minPressureBar: 85,
    maxPressureBar: 400,
    laserOpdLockActive: true,
    includeFolStiffnessModel: true,
    useUnsealedPhotonic: false,
    fpgaLatencyUs: 14200,
    snrGainDb: 6.4,
    couplerHasCompliantPotting: false,
    couplerHasGasBubbles: false,
    evaluateMultiElementArrayUnder60565_1: false,
  },
  iec_coupler_violation: {
    profileId: 'iec_coupler_violation',
    profileName: 'Audit: IEC 60565-2 Compliant Encapsulant & Scope Misuse',
    cycles: 100,
    minPressureBar: 85,
    maxPressureBar: 400,
    laserOpdLockActive: true,
    includeFolStiffnessModel: true,
    useUnsealedPhotonic: false,
    fpgaLatencyUs: 85,
    snrGainDb: 8.2,
    couplerHasCompliantPotting: true,
    couplerHasGasBubbles: true,
    evaluateMultiElementArrayUnder60565_1: true,
  },
};

/**
 * Deterministic pseudo-noise helper so repeated test runs remain 100% reproducible
 * across seeds (Two-Seed Deterministic Replay).
 */
function deterministicMicroDrift(cycle: number, scale: number): number {
  const wave = Math.sin(cycle * 0.41) * 0.6 + Math.cos(cycle * 0.17) * 0.4;
  return Number((wave * scale).toFixed(4));
}

/**
 * Simulates the full 85-400 bar (8.5-40 MPa) hydrostatic cycling test matrix,
 * post-cycle calibration drift verification, and IEC 60565-1 / IEC 60565-2 metrology checks.
 */
export function runHydrostaticValidationSuite(
  config: ValidationSuiteConfig
): ValidationSuiteReport {
  const totalCycles = Math.max(10, Math.min(200, Math.round(config.cycles)));
  const cycleTrace: HydrostaticCyclePoint[] = [];

  let structuralFailure = false;
  let finalOpdMeters = 0;
  let finalFohDriftDb = 0;
  let finalPztDriftDb = 0;
  let finalPztHarmonicDistortionDb = -34.2;

  for (let c = 1; c <= totalCycles; c++) {
    const frac = c / totalCycles;
    const pressureBar = Number(
      (config.minPressureBar + (config.maxPressureBar - config.minPressureBar) * frac).toFixed(1)
    );
    const pressureMPa = Number((pressureBar / 10).toFixed(2));
    const fohOpdShiftMeters = computeStaticOpdShiftMeters(pressureBar);

    // Post-soak sensitivity drift accumulates slowly with cycling; laser lock keeps FOH < 0.48 dB
    const baseFohDrift = config.laserOpdLockActive
      ? 0.14 + frac * 0.28 + Math.abs(deterministicMicroDrift(c, 0.04))
      : 1.45 + frac * 1.15 + Math.abs(deterministicMicroDrift(c, 0.12));

    const folPenalty = config.includeFolStiffnessModel ? 0 : 4.29;
    const fohDriftDb = Number((baseFohDrift + folPenalty).toFixed(2));

    // Solid-state PZT holds < 0.35 dB M_H drift and < -30 dB harmonic distortion unless coupler fails
    const pztResponsivityDriftDb = Number(
      (
        0.11 +
        frac * 0.22 +
        (config.couplerHasCompliantPotting ? 1.05 : 0) +
        Math.abs(deterministicMicroDrift(c, 0.03))
      ).toFixed(2)
    );

    const pztHarmonicDistortionDb = Number(
      (
        -35.8 +
        frac * 1.6 +
        (config.couplerHasGasBubbles ? 8.5 : 0) +
        deterministicMicroDrift(c, 0.3)
      ).toFixed(1)
    );

    const unsealedFailureRisk = computeFailureRiskPercent(pressureBar, 'photonic_unsealed');
    const unsealedSurvivalPercent = Number((100 - unsealedFailureRisk).toFixed(2));

    let status: 'PASS' | 'WARN' | 'FAIL' = 'PASS';
    if (config.useUnsealedPhotonic && pressureBar >= 75) {
      structuralFailure = true;
      status = 'FAIL';
    } else if (fohDriftDb >= 1.0 || pztResponsivityDriftDb >= 1.0 || pztHarmonicDistortionDb >= -30) {
      status = 'WARN';
    }

    cycleTrace.push({
      cycle: c,
      pressureBar,
      pressureMPa,
      fohOpdShiftMeters,
      fohDriftDb,
      pztResponsivityDriftDb,
      pztHarmonicDistortionDb,
      unsealedSurvivalPercent,
      status,
    });

    finalOpdMeters = fohOpdShiftMeters;
    finalFohDriftDb = fohDriftDb;
    finalPztDriftDb = pztResponsivityDriftDb;
    finalPztHarmonicDistortionDb = pztHarmonicDistortionDb;
  }

  // Quiet-ocean MDP floors under 40 MPa static load
  const fohMdp1kHz = config.useUnsealedPhotonic
    ? 1450.0
    : config.laserOpdLockActive
      ? 7.08
      : Number((7.08 * Math.pow(10, 11 / 20)).toFixed(2));

  const fohMdp100Hz = config.useUnsealedPhotonic
    ? 3200.0
    : config.laserOpdLockActive
      ? 31.62
      : Number((31.62 * Math.pow(10, 11 / 20)).toFixed(2));

  const maxObservedDrift = Math.max(finalFohDriftDb, finalPztDriftDb);

  const matrixResult = evaluateTestMatrix({
    cyclesCompleted: totalCycles,
    maxPressureBar: config.maxPressureBar,
    structuralFailure,
    opdShiftMeters: finalOpdMeters,
    sensitivityDriftDb: maxObservedDrift,
    laserOpdLockActive: config.laserOpdLockActive,
    fohMdp1kHz,
    fohMdp100Hz,
    fpgaLatencyUs: config.fpgaLatencyUs,
    snrGainDb: config.snrGainDb,
  });

  // Explicit IEC 60565-1:2020 & IEC 60565-2:2019 Metrology & Scope Compliance Checks
  const iecChecks: IecComplianceCheck[] = [
    {
      standard: 'IEC 60565-1:2020',
      clause: 'Free-Field Reciprocity (200 Hz–1 MHz)',
      requirement: 'Single-element PZT open-circuit voltage responsivity (M_H) drift < 1.0 dB',
      measuredValue: `ΔM_H = ${finalPztDriftDb.toFixed(2)} dB`,
      passed: finalPztDriftDb < 1.0,
      note: 'Metrological calibration check only — does not certify abyssal pressure survival.',
    },
    {
      standard: 'IEC 60565-1:2020',
      clause: 'Scope Boundary Verification',
      requirement: 'Must NOT claim IEC 60565-1 coverage for multi-hydrophone sonar arrays',
      measuredValue: config.evaluateMultiElementArrayUnder60565_1
        ? 'Multi-element array erroneously claimed'
        : 'Individual PZT reference element only',
      passed: !config.evaluateMultiElementArrayUnder60565_1,
      note: 'IEC 60565-1 explicitly excludes passive and active multi-hydrophone sonar arrays.',
    },
    {
      standard: 'IEC 60565-2:2019',
      clause: 'Low-Frequency Coupler Cavity (0.01 Hz–kHz)',
      requirement: 'Rigid non-compliant potting (no soft rubber/compliant elastomers distorting admittance)',
      measuredValue: config.couplerHasCompliantPotting
        ? 'Compliant elastomer detected'
        : 'Rigid solid-state ceramic potting verified',
      passed: !config.couplerHasCompliantPotting,
      note: 'Compliant encapsulants distort enclosed coupler acoustic transfer admittance.',
    },
    {
      standard: 'IEC 60565-2:2019',
      clause: 'Coupler Fluid & Distortion Integrity',
      requirement: 'Zero gas bubbles in fluid coupler; harmonic distortion < -30.0 dB',
      measuredValue: `THD = ${finalPztHarmonicDistortionDb.toFixed(1)} dB · ${config.couplerHasGasBubbles ? 'Gas bubbles present' : 'Zero gas bubbles'}`,
      passed: !config.couplerHasGasBubbles && finalPztHarmonicDistortionDb < -30.0,
      note: 'Verified across enclosed fluid-filled calibration coupler cavity.',
    },
  ];

  const iecCompliant = iecChecks.every((chk) => chk.passed);

  let overallVerdict: GateVerdict = matrixResult.overallVerdict;
  if (!iecCompliant && overallVerdict === 'KEEP') {
    overallVerdict = 'REVISE';
  }

  const summaryNote =
    overallVerdict === 'KEEP'
      ? `All 4 hydrostatic gates (${config.minPressureBar}–${config.maxPressureBar} bar × ${totalCycles} cycles) and IEC 60565-1/2 metrology checks passed.`
      : overallVerdict === 'KILL'
        ? `KILL triggered: Hardware survivability or 10.0 ms real-time latency hard bound violated.`
        : `REVISE required: Post-cycle calibration drift, laser OPD lock, or IEC 60565-1/2 coupler/scope requirement needs remediation.`;

  return {
    runId: `HYDRO-${config.maxPressureBar}B-${totalCycles}C-${config.profileId.slice(0, 6).toUpperCase()}`,
    timestampIso: new Date().toISOString(),
    config,
    cycleTrace,
    finalOpdMeters,
    finalFohDriftDb,
    finalPztDriftDb,
    finalPztHarmonicDistortionDb,
    fohMdp1kHz,
    fohMdp100Hz,
    structuralFailure,
    gates: matrixResult.gates,
    iecChecks,
    iecCompliant,
    overallVerdict,
    summaryNote,
  };
}
