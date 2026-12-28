/**
 * VEKLOM Tandem Bridge: Agent In A Box <-> Abyssal Dual-Band Blueprint
 *
 * Exposes the pure, headless subsea DSP/physics/validation engines from
 * `abyssal-dual-band-blueprint` as governed, machine-readable actions returning
 * SHA-256-sealed structured verification envelopes (ready for MCP 2026-07-28,
 * Express authority middleware, and Modular Command Factory).
 */

import {
  evaluateQuietCorridorPolicy,
  solveExactQ16MvdrBeamformer,
} from '../../abyssal-dual-band-blueprint/src/lib/exactSubseaMath';
import {
  createInitialSubseaState,
  stepSubseaSimulation,
} from '../../abyssal-dual-band-blueprint/src/lib/subseaEkfEngine';
import { runCompleteFalsificationAudit } from '../../abyssal-dual-band-blueprint/src/lib/falsificationEngine';
import {
  VALIDATION_PROFILES,
  ValidationProfileId,
  runHydrostaticValidationSuite,
} from '../../abyssal-dual-band-blueprint/src/validation/hydrostaticTestFramework';
import { sha256Hex } from '../../abyssal-dual-band-blueprint/src/lib/sha256';
import type { BioModeId } from '../../abyssal-dual-band-blueprint/src/lib/physics';

export type SubseaDecisionType = 'allow' | 'policy_refusal' | 'execution_error';

export interface SubseaBridgeEnvelope<T = unknown> {
  sessionId: string;
  action:
    | 'subsea_run_ekf_step'
    | 'subsea_solve_mvdr_q16'
    | 'subsea_run_falsification'
    | 'subsea_verify_hydrostatic';
  decisionType: SubseaDecisionType;
  policyVersion: string;
  provenanceTier: 'verified-deterministic';
  receiptDigestSha256: string;
  payload: T;
}

const POLICY_VERSION = 'veklom-subsea-policy-v1.0';

function sealEnvelope<T>(
  sessionId: string,
  action: SubseaBridgeEnvelope<T>['action'],
  decisionType: SubseaDecisionType,
  payload: T
): SubseaBridgeEnvelope<T> {
  const canonical = JSON.stringify({
    sessionId,
    action,
    decisionType,
    policyVersion: POLICY_VERSION,
    payload,
  });
  return {
    sessionId,
    action,
    decisionType,
    policyVersion: POLICY_VERSION,
    provenanceTier: 'verified-deterministic',
    receiptDigestSha256: sha256Hex(canonical),
    payload,
  };
}

export function runGovernedEkfStep(params: {
  sessionId: string;
  steps?: number;
  dtSimSec?: number;
  crossCurrentMps: number;
  baseDepthOffsetBar: number;
  physicsGating: boolean;
  bioMode: BioModeId;
  inCetaceanQuietCorridor?: boolean;
  sonarFreqKhz?: number;
  sourceLevelDbRe1uPa?: number;
}) {
  const policy = evaluateQuietCorridorPolicy({
    inCetaceanQuietCorridor: params.inCetaceanQuietCorridor ?? false,
    requestedMode: params.bioMode,
    sonarFreqKhz: params.sonarFreqKhz ?? 65,
    sourceLevelDbRe1uPa: params.sourceLevelDbRe1uPa ?? 205,
  });

  const decisionType: SubseaDecisionType = policy.permitted ? 'allow' : 'policy_refusal';
  const enforcedMode = policy.enforcedMode;

  let state = createInitialSubseaState(params.baseDepthOffsetBar);
  const steps = Math.max(1, Math.min(600, Math.round(params.steps ?? 20)));
  const dtSimSec = params.dtSimSec ?? 0.5;
  for (let i = 0; i < steps; i++) {
    state = stepSubseaSimulation(state, {
      dtSimSec,
      crossCurrentMps: params.crossCurrentMps,
      baseDepthOffsetBar: params.baseDepthOffsetBar,
      physicsGating: params.physicsGating,
      bioMode: enforcedMode,
    });
  }

  return sealEnvelope(params.sessionId, 'subsea_run_ekf_step', decisionType, {
    policyDecision: policy,
    stepsExecuted: steps,
    simTimeSec: state.simTimeSec,
    ekfPos: state.ekfPos,
    ekfSigmaM: state.ekfSigmaM,
    ghostErrorM: state.ghostErrorM,
    visibleBeaconCount: state.visibleBeaconCount,
    pressureBar: state.pressureBar,
    statusCode: state.statusCode,
    statusHeadline: state.statusHeadline,
  });
}

export function runGovernedMvdrQ16(params: {
  sessionId: string;
  targetDeg: number;
  jammerDeg: number;
  targetVelocityKnots?: number;
  nElements?: number;
}) {
  const sol = solveExactQ16MvdrBeamformer({
    nElements: params.nElements ?? 16,
    targetDeg: params.targetDeg,
    jammerDeg: params.jammerDeg,
    targetVelocityKnots: params.targetVelocityKnots ?? 12,
  });

  const passed = sol.distortionlessError < 1e-3 && sol.jammerNullDepthDb <= -28.0;
  return sealEnvelope(
    params.sessionId,
    'subsea_solve_mvdr_q16',
    passed ? 'allow' : 'policy_refusal',
    {
      nElements: sol.nElements,
      targetDeg: sol.targetDeg,
      jammerDeg: sol.jammerDeg,
      distortionlessError: sol.distortionlessError,
      quantizationL2Error: sol.quantizationL2Error,
      identityResidualFrob: sol.identityResidualFrob,
      jammerNullDepthDb: sol.jammerNullDepthDb,
      outputSinrGainDb: sol.outputSinrGainDb,
      fpgaLatencyUs: sol.fpgaLatencyUs,
    }
  );
}

export function runGovernedFalsification(sessionId: string) {
  const report = runCompleteFalsificationAudit();
  const ok =
    report.passedProbes === report.totalProbes &&
    report.trappedMutations === report.totalProbes &&
    report.twoSeedZeroDrift;
  return sealEnvelope(
    sessionId,
    'subsea_run_falsification',
    ok ? 'allow' : 'policy_refusal',
    {
      totalProbes: report.totalProbes,
      passedProbes: report.passedProbes,
      trappedMutations: report.trappedMutations,
      twoSeedZeroDrift: report.twoSeedZeroDrift,
      seedADigest: report.seedADigest,
      seedBDigest: report.seedBDigest,
      elapsedMs: report.elapsedMs,
    }
  );
}

export function runGovernedHydrostaticCheck(params: {
  sessionId: string;
  profileId?: ValidationProfileId;
}) {
  const profileId = params.profileId ?? 'nominal_hybrid_40mpa';
  const report = runHydrostaticValidationSuite(VALIDATION_PROFILES[profileId]);
  const decisionType: SubseaDecisionType =
    report.overallVerdict === 'KEEP' && report.iecCompliant ? 'allow' : 'policy_refusal';
  return sealEnvelope(params.sessionId, 'subsea_verify_hydrostatic', decisionType, {
    runId: report.runId,
    profileId,
    overallVerdict: report.overallVerdict,
    iecCompliant: report.iecCompliant,
    finalOpdMeters: report.finalOpdMeters,
    finalFohDriftDb: report.finalFohDriftDb,
    finalPztDriftDb: report.finalPztDriftDb,
    summaryNote: report.summaryNote,
  });
}
