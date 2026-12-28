// Auto-generated from cartridge.ir.json (RCPT-1421)
// Schema: veklom.cartridge.ir.v1 | Digest: sha256:5d9489cdf831d7f9 | Parity: parity:sha256:fce93415c088cd7a
// Constant-Time Bitwise LUT Guard (RCPT-1310) | LUT Digest: sha256:ffd2dc7d332eec44

export const HUMAN_MACHINE_PARITY_HASH = 'parity:sha256:fce93415c088cd7a';
export const LUT_DIGEST = 'sha256:ffd2dc7d332eec44';
export type Decision = 'ALLOW' | 'BLOCK' | 'ESCALATE';

export interface CartridgeInput {
  retry_count: number;
  memory_usage: number;
  inter_request_delay: number;
}

export interface GuardVerdict {
  decision: Decision;
  allowed: boolean;
  rule_id: string;
  plain_english_reason: string;
  violationBitmask: number;
  triggeredRuleIds: string[];
}

// 8-byte-aligned L1-resident Constant-Time Bitwise LUT (48 bytes)
export const RULE_VERDICT_LUT = new Uint8Array([0, 1, 1, 1, 1, 1, 1, 1]);
export const RULE_INDEX_LUT = new Uint8Array([255, 0, 1, 0, 2, 0, 1, 0]);
export const RULE_BITMASK_LUT = new Uint32Array([
  0x00000000, 0x00000001, 0x00000002, 0x00000003,
  0x00000004, 0x00000005, 0x00000006, 0x00000007,
]);

const RULE_META = [
  { rule_id: 'R-1421-G1', decision: 'BLOCK' as Decision, plain_english_reason: 'Block the action whenever retry count exceeds 3 frames.' },
  { rule_id: 'R-1421-G2', decision: 'BLOCK' as Decision, plain_english_reason: 'Block the action whenever memory usage exceeds 64 MB.' },
  { rule_id: 'R-1421-G3', decision: 'BLOCK' as Decision, plain_english_reason: 'Clamp and lock execution whenever inter request delay drops below 500 ms.' },
] as const;

export function evaluateGuardSpine(
  input: CartridgeInput | null | undefined,
  _seenKeys: ReadonlySet<string> = new Set(),
  eStopHalted = false,
): GuardVerdict {
  if (eStopHalted) {
    return {
      decision: 'BLOCK',
      allowed: false,
      rule_id: 'E_STOP_HALTED',
      plain_english_reason: 'Human E-Stop (HTTP 423) is active: cartridge halted.',
      violationBitmask: 0x40000000 >>> 0,
      triggeredRuleIds: ['E_STOP_HALTED'],
    };
  }
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return {
      decision: 'BLOCK',
      allowed: false,
      rule_id: 'R-SCHEMA-INVALID',
      plain_english_reason: 'Blocked: malformed or null payload.',
      violationBitmask: 0x80000000 >>> 0,
      triggeredRuleIds: ['SCHEMA_GATE'],
    };
  }

  if (typeof input.retry_count !== 'number' || !Number.isFinite(input.retry_count)) {
    return { decision: 'BLOCK', allowed: false, rule_id: 'R-1421-NUMERIC', plain_english_reason: 'Blocked: retry_count must be a normal finite number.', violationBitmask: 0x80000000 >>> 0, triggeredRuleIds: ['NUMERIC_GATE'] };
  }
  if (typeof input.memory_usage !== 'number' || !Number.isFinite(input.memory_usage)) {
    return { decision: 'BLOCK', allowed: false, rule_id: 'R-1421-NUMERIC', plain_english_reason: 'Blocked: memory_usage must be a normal finite number.', violationBitmask: 0x80000000 >>> 0, triggeredRuleIds: ['NUMERIC_GATE'] };
  }
  if (typeof input.inter_request_delay !== 'number' || !Number.isFinite(input.inter_request_delay)) {
    return { decision: 'BLOCK', allowed: false, rule_id: 'R-1421-NUMERIC', plain_english_reason: 'Blocked: inter_request_delay must be a normal finite number.', violationBitmask: 0x80000000 >>> 0, triggeredRuleIds: ['NUMERIC_GATE'] };
  }

  let stateIdx = 0;
  stateIdx |= (input.retry_count > 3 ? 1 : 0) << 0; // R-1421-G1
  stateIdx |= (input.memory_usage > 64 ? 1 : 0) << 1; // R-1421-G2
  stateIdx |= (input.inter_request_delay < 500 ? 1 : 0) << 2; // R-1421-G3

  // Constant-time branchless bitwise scan over RULE_VERDICT_LUT
  let decisionCode = 0;
  let winningRuleIdx = 0;
  let violationBitmask = 0;
  for (let i = 0; i < RULE_VERDICT_LUT.length; i += 1) {
    const diff = (i ^ stateIdx) >>> 0;
    const isZero = ((diff | (-diff >>> 0)) >>> 31) ^ 1;
    const eqMask = -isZero;
    decisionCode |= RULE_VERDICT_LUT[i] & eqMask;
    winningRuleIdx |= RULE_INDEX_LUT[i] & eqMask;
    violationBitmask = (violationBitmask | (RULE_BITMASK_LUT[i] & eqMask)) >>> 0;
  }

  if (decisionCode !== 0 && winningRuleIdx < RULE_META.length) {
    const meta = RULE_META[winningRuleIdx];
    const triggeredRuleIds: string[] = [];
    for (let bit = 0; bit < RULE_META.length; bit += 1) {
      if ((violationBitmask & (1 << bit)) !== 0) {
        triggeredRuleIds.push(RULE_META[bit].rule_id);
      }
    }
    return {
      decision: meta.decision,
      allowed: false,
      rule_id: meta.rule_id,
      plain_english_reason: meta.plain_english_reason,
      violationBitmask,
      triggeredRuleIds,
    };
  }

  return {
    decision: 'ALLOW',
    allowed: true,
    rule_id: 'ALLOW_VERIFIED',
    plain_english_reason: 'All safety rules passed.',
    violationBitmask: 0,
    triggeredRuleIds: [],
  };
}
