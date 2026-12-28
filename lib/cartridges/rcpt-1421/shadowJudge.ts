/**
 * Shadow Judge for RCPT-1421 (Zero-Breakage Rollout).
 * Evaluates both the legacy/external verdict and the compiled LUT verdict
 * using the exact same parityHash and violationBitmask contract.
 */
import {
  type CartridgeInput,
  type GuardVerdict,
  HUMAN_MACHINE_PARITY_HASH,
  LUT_DIGEST,
  evaluateGuardSpine,
} from './guard';

export interface ShadowJudgeResult {
  parityHash: string;
  lutDigest: string;
  verdict: GuardVerdict;
  shadowDriftDetected: boolean;
  driftReason: string | null;
}

export function judgeWithLutShadow(
  input: CartridgeInput | null | undefined,
  externalDecision?: { decision: GuardVerdict['decision']; violationBitmask?: number },
  eStopHalted = false,
): ShadowJudgeResult {
  const verdict = evaluateGuardSpine(input, undefined, eStopHalted);

  if (!externalDecision) {
    return {
      parityHash: HUMAN_MACHINE_PARITY_HASH,
      lutDigest: LUT_DIGEST,
      verdict,
      shadowDriftDetected: false,
      driftReason: null,
    };
  }

  const decisionMismatch = externalDecision.decision !== verdict.decision;
  const bitmaskMismatch =
    externalDecision.violationBitmask !== undefined &&
    (externalDecision.violationBitmask >>> 0) !== (verdict.violationBitmask >>> 0);

  let driftReason: string | null = null;
  if (decisionMismatch && bitmaskMismatch) {
    driftReason = `decision mismatch (${externalDecision.decision} vs ${verdict.decision}) and bitmask mismatch (${externalDecision.violationBitmask} vs ${verdict.violationBitmask})`;
  } else if (decisionMismatch) {
    driftReason = `decision mismatch (${externalDecision.decision} vs ${verdict.decision})`;
  } else if (bitmaskMismatch) {
    driftReason = `bitmask mismatch (${externalDecision.violationBitmask} vs ${verdict.violationBitmask})`;
  }

  return {
    parityHash: HUMAN_MACHINE_PARITY_HASH,
    lutDigest: LUT_DIGEST,
    verdict,
    shadowDriftDetected: decisionMismatch || bitmaskMismatch,
    driftReason,
  };
}
