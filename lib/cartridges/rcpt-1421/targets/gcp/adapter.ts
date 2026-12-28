import {
  type CartridgeInput,
  HUMAN_MACHINE_PARITY_HASH,
  LUT_DIGEST,
} from '../../guard';
import { judgeWithLutShadow, type ShadowJudgeResult } from '../../shadowJudge';

export interface GcpCloudLogEnvelope {
  target: 'gcp';
  region: 'northamerica-northeast1';
  parityHash: string;
  lutDigest: string;
  severity: 'INFO' | 'WARNING' | 'ERROR';
  jsonPayload: {
    cartridgeId: 'rcpt-1421';
    decision: ShadowJudgeResult['verdict']['decision'];
    ruleId: string;
    violationBitmask: number;
    triggeredRuleIds: string[];
    shadowDriftDetected: boolean;
    parityHash: string;
    lutDigest: string;
  };
}

/**
 * Google Cloud native gap-filler adapter:
 * Emits Cloud Logging structured JSON tagged to Montréal (northamerica-northeast1).
 */
export function evaluateGcpTarget(
  input: CartridgeInput | null | undefined,
  externalDecision?: { decision: ShadowJudgeResult['verdict']['decision']; violationBitmask?: number },
  eStopHalted = false,
): GcpCloudLogEnvelope {
  const shadow = judgeWithLutShadow(input, externalDecision, eStopHalted);
  return {
    target: 'gcp',
    region: 'northamerica-northeast1',
    parityHash: HUMAN_MACHINE_PARITY_HASH,
    lutDigest: LUT_DIGEST,
    severity: shadow.verdict.allowed
      ? shadow.shadowDriftDetected ? 'WARNING' : 'INFO'
      : 'ERROR',
    jsonPayload: {
      cartridgeId: 'rcpt-1421',
      decision: shadow.verdict.decision,
      ruleId: shadow.verdict.rule_id,
      violationBitmask: shadow.verdict.violationBitmask,
      triggeredRuleIds: shadow.verdict.triggeredRuleIds,
      shadowDriftDetected: shadow.shadowDriftDetected,
      parityHash: HUMAN_MACHINE_PARITY_HASH,
      lutDigest: LUT_DIGEST,
    },
  };
}
