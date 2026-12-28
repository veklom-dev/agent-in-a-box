import {
  type CartridgeInput,
  HUMAN_MACHINE_PARITY_HASH,
  LUT_DIGEST,
} from '../../guard';
import { judgeWithLutShadow, type ShadowJudgeResult } from '../../shadowJudge';

export interface AzureSentinelRecord {
  target: 'azure';
  parityHash: string;
  lutDigest: string;
  sentinelTable: 'VeklomGovernanceAudit_CL';
  record: {
    TimeGenerated: string;
    CartridgeId: 'rcpt-1421';
    Decision: ShadowJudgeResult['verdict']['decision'];
    RuleId: string;
    ViolationBitmask: number;
    TriggeredRuleIds: string[];
    ShadowDriftDetected: boolean;
    ParityHash: string;
    LutDigest: string;
  };
}

/**
 * Azure native gap-filler adapter:
 * Emits a Microsoft Sentinel / Azure Monitor DCR-ready record for VeklomGovernanceAudit_CL.
 */
export function evaluateAzureTarget(
  input: CartridgeInput | null | undefined,
  externalDecision?: { decision: ShadowJudgeResult['verdict']['decision']; violationBitmask?: number },
  eStopHalted = false,
): AzureSentinelRecord {
  const shadow = judgeWithLutShadow(input, externalDecision, eStopHalted);
  return {
    target: 'azure',
    parityHash: HUMAN_MACHINE_PARITY_HASH,
    lutDigest: LUT_DIGEST,
    sentinelTable: 'VeklomGovernanceAudit_CL',
    record: {
      TimeGenerated: new Date().toISOString(),
      CartridgeId: 'rcpt-1421',
      Decision: shadow.verdict.decision,
      RuleId: shadow.verdict.rule_id,
      ViolationBitmask: shadow.verdict.violationBitmask,
      TriggeredRuleIds: shadow.verdict.triggeredRuleIds,
      ShadowDriftDetected: shadow.shadowDriftDetected,
      ParityHash: HUMAN_MACHINE_PARITY_HASH,
      LutDigest: LUT_DIGEST,
    },
  };
}
