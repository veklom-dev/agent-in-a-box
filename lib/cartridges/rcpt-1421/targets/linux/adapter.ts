import {
  type CartridgeInput,
  HUMAN_MACHINE_PARITY_HASH,
  LUT_DIGEST,
} from '../../guard';
import { judgeWithLutShadow, type ShadowJudgeResult } from '../../shadowJudge';

export interface LinuxNativeEnvelope {
  target: 'linux';
  parityHash: string;
  lutDigest: string;
  cgroupV2Config: {
    memoryMaxBytes: number;
    memorySwapMaxBytes: 0;
  };
  journaldRecord: {
    SYSLOG_IDENTIFIER: 'veklom-rcpt-1421';
    PRIORITY: 3 | 6;
    VEKLOM_DECISION: ShadowJudgeResult['verdict']['decision'];
    VEKLOM_RULE_ID: string;
    VEKLOM_BITMASK: number;
    VEKLOM_SHADOW_DRIFT: 'true' | 'false';
  };
  sandboxProfile: {
    deniedCapabilities: ['fs:*', 'net:egress:*', 'secrets:read'];
    mode: 'seccomp-ebpf-ready';
  };
}

/**
 * Linux native gap-filler adapter:
 * Delegates isolation & logging to cgroup v2, seccomp/eBPF, and journald.
 */
export function evaluateLinuxTarget(
  input: CartridgeInput | null | undefined,
  externalDecision?: { decision: ShadowJudgeResult['verdict']['decision']; violationBitmask?: number },
  eStopHalted = false,
): LinuxNativeEnvelope {
  const shadow = judgeWithLutShadow(input, externalDecision, eStopHalted);
  return {
    target: 'linux',
    parityHash: HUMAN_MACHINE_PARITY_HASH,
    lutDigest: LUT_DIGEST,
    cgroupV2Config: {
      memoryMaxBytes: 64 * 1024 * 1024, // 64 MB (R-1421-G2)
      memorySwapMaxBytes: 0,
    },
    journaldRecord: {
      SYSLOG_IDENTIFIER: 'veklom-rcpt-1421',
      PRIORITY: shadow.verdict.allowed ? 6 : 3,
      VEKLOM_DECISION: shadow.verdict.decision,
      VEKLOM_RULE_ID: shadow.verdict.rule_id,
      VEKLOM_BITMASK: shadow.verdict.violationBitmask,
      VEKLOM_SHADOW_DRIFT: shadow.shadowDriftDetected ? 'true' : 'false',
    },
    sandboxProfile: {
      deniedCapabilities: ['fs:*', 'net:egress:*', 'secrets:read'],
      mode: 'seccomp-ebpf-ready',
    },
  };
}
