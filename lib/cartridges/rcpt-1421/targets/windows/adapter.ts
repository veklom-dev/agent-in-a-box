import {
  type CartridgeInput,
  HUMAN_MACHINE_PARITY_HASH,
  LUT_DIGEST,
} from '../../guard';
import { judgeWithLutShadow, type ShadowJudgeResult } from '../../shadowJudge';

export interface WindowsNativeEnvelope {
  target: 'windows';
  parityHash: string;
  lutDigest: string;
  jobObjectConfig: {
    processMemoryLimitBytes: number;
    killOnJobClose: true;
  };
  etwEvent: {
    provider: 'Veklom.Governance.RCPT1421';
    eventId: number;
    decision: ShadowJudgeResult['verdict']['decision'];
    ruleId: string;
    violationBitmask: number;
    triggeredRuleIds: string[];
    shadowDriftDetected: boolean;
  };
  tpmAttestationSlot: {
    available: boolean;
    status: 'HARDWARE_REQUIRED' | 'ATTESTED';
    note: string;
  };
}

/**
 * Windows native gap-filler adapter:
 * Delegates OS isolation & telemetry to dormant Windows APIs (Job Objects, ETW, TPM/CNG)
 * and only supplies the deterministic RCPT-1421 LUT verdict + bitmask.
 */
export function evaluateWindowsTarget(
  input: CartridgeInput | null | undefined,
  externalDecision?: { decision: ShadowJudgeResult['verdict']['decision']; violationBitmask?: number },
  eStopHalted = false,
): WindowsNativeEnvelope {
  const shadow = judgeWithLutShadow(input, externalDecision, eStopHalted);
  return {
    target: 'windows',
    parityHash: HUMAN_MACHINE_PARITY_HASH,
    lutDigest: LUT_DIGEST,
    jobObjectConfig: {
      processMemoryLimitBytes: 64 * 1024 * 1024, // 64 MB (R-1421-G2)
      killOnJobClose: true,
    },
    etwEvent: {
      provider: 'Veklom.Governance.RCPT1421',
      eventId: shadow.verdict.allowed ? 1421 : 4231,
      decision: shadow.verdict.decision,
      ruleId: shadow.verdict.rule_id,
      violationBitmask: shadow.verdict.violationBitmask,
      triggeredRuleIds: shadow.verdict.triggeredRuleIds,
      shadowDriftDetected: shadow.shadowDriftDetected,
    },
    tpmAttestationSlot: {
      available: false,
      status: 'HARDWARE_REQUIRED',
      note: 'Bind to Windows NCrypt/TPM 2.0 Quote on production host; never fabricate attestation.',
    },
  };
}
