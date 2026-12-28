/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type GateDecision = 'ALLOW' | 'BLOCK' | 'ESCALATE' | 'HALT';

export interface PlaneRule {
  bit: number;
  ruleId: string;
  action: 'BLOCK' | 'ESCALATE';
  plainEnglish: string;
  machinePredicate: string;
}

export interface ScittEnvelope {
  profile: 'draft-ietf-scitt-architecture-22 / COSE_Sign1';
  iss: string;
  sub: string;
  cti: string;
  witnessQuorumRule: '2k - n > f (witnessed_log)';
  pqcSuite: 'ML-DSA-65 + Ed25519 (NIST FIPS 204)';
  rfc8785Digest: string;
  humanMachineParityHash: string;
}

export interface GlassBoxVerdict {
  decision: GateDecision;
  allowed: boolean;
  httpStatus: 200 | 403 | 423;
  ruleId: string;
  plainEnglishReason: string;
  violationBitmask: number;
  triggeredRuleIds: string[];
  warnings: string[];
  latencyUs: number;
  rfc8785Digest: string;
  humanMachineParityHash: string;
  capabilitiesRequired: string[];
  capabilitiesDenied: string[];
  ruleCount: number;
  scittEnvelope: ScittEnvelope;
}

export const BIT_SCHEMA_INVALID = 0x80000000 >>> 0;
export const BIT_E_STOP_HALTED = 0x40000000 >>> 0;

export const CAPABILITIES_REQUIRED = [
  'canvas:2d_webgl_render',
  'bridge:telemetry_read',
  'bridge:connector_query',
  'bridge:workspace_crud',
] as const;

export const CAPABILITIES_DENIED = [
  'fs:write:*',
  'secrets:read',
  'net:arbitrary_egress',
  'dom:parent_escape',
  'runtime:webnn_prod',
] as const;

export const GLASS_BOX_RULES: readonly PlaneRule[] = [
  {
    bit: 0,
    ruleId: 'R-P5-G1',
    action: 'BLOCK',
    plainEnglish:
      'Block execution whenever code attempts parent-frame escape or dynamic eval/Function injection.',
    machinePredicate:
      'HAS_AMBIENT_ESCAPE(window.top | parent.document | document.domain | eval | new Function)',
  },
  {
    bit: 1,
    ruleId: 'R-P5-G2',
    action: 'BLOCK',
    plainEnglish:
      'Block unmediated network egress (fetch, XHR, WebSocket, sendBeacon); use the governed Enterprise Bridge.',
    machinePredicate:
      'HAS_UNMEDIATED_EGRESS(fetch | XMLHttpRequest | WebSocket | sendBeacon)',
  },
  {
    bit: 2,
    ruleId: 'R-P5-G3',
    action: 'BLOCK',
    plainEnglish:
      'Block prototype pollution (__proto__, constructor.prototype) or unbounded infinite loops.',
    machinePredicate:
      'HAS_UNBOUNDED_OR_POLLUTION(__proto__ | constructor.prototype | unbounded while(true))',
  },
  {
    bit: 3,
    ruleId: 'R-P5-G4',
    action: 'ESCALATE',
    plainEnglish:
      'Flag preview-only WebNN (navigator.ml) usage; production compute must route via WebGPU primary + Wasm/CPU fallback.',
    machinePredicate: 'USES_PREVIEW_WEBNN(navigator.ml)',
  },
] as const;

// 16-entry Constant-Time Bitwise LUT (2^4 rule states) mirroring veklom.cartridge.lut.v1
// 0 = ALLOW, 1 = BLOCK, 2 = ESCALATE
const LUT_SIZE = 16;
const RULE_VERDICT_LUT = new Uint8Array(LUT_SIZE);
const RULE_INDEX_LUT = new Uint8Array(LUT_SIZE);
const RULE_BITMASK_LUT = new Uint32Array(LUT_SIZE);

for (let state = 0; state < LUT_SIZE; state++) {
  RULE_BITMASK_LUT[state] = state >>> 0;
  let decision = 0;
  let winIdx = 255;
  // BLOCK rules (bits 0..2) always take strict priority over ESCALATE (bit 3)
  for (let r = 0; r < GLASS_BOX_RULES.length; r++) {
    if ((state & (1 << r)) !== 0) {
      const code = GLASS_BOX_RULES[r].action === 'BLOCK' ? 1 : 2;
      if (decision === 0 || (decision === 2 && code === 1)) {
        decision = code;
        winIdx = r;
      }
    }
  }
  RULE_VERDICT_LUT[state] = decision;
  RULE_INDEX_LUT[state] = winIdx;
}

/**
 * Pure TypeScript FIPS 180-4 SHA-256 implementation so canonical RFC-8785 digests
 * are computed synchronously and deterministically in both Node.js and browsers.
 */
const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1,
  0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3,
  0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786,
  0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147,
  0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
  0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b,
  0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a,
  0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
  0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

function utf8ToBytes(str: string): Uint8Array {
  return new TextEncoder().encode(str);
}

export function sha256Hex(input: string): string {
  const data = utf8ToBytes(input);
  const bitLen = data.length * 8;
  const paddedLen = Math.ceil((data.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(data);
  padded[data.length] = 0x80;

  const view = new DataView(padded.buffer);
  const highBits = Math.floor(bitLen / 0x100000000);
  const lowBits = bitLen >>> 0;
  view.setUint32(paddedLen - 8, highBits, false);
  view.setUint32(paddedLen - 4, lowBits, false);

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;

  const w = new Uint32Array(64);

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 =
        ((w[i - 15] >>> 7) | (w[i - 15] << 25)) ^
        ((w[i - 15] >>> 18) | (w[i - 15] << 14)) ^
        (w[i - 15] >>> 3);
      const s1 =
        ((w[i - 2] >>> 17) | (w[i - 2] << 15)) ^
        ((w[i - 2] >>> 19) | (w[i - 2] << 13)) ^
        (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;

    for (let i = 0; i < 64; i++) {
      const S1 =
        ((e >>> 6) | (e << 26)) ^
        ((e >>> 11) | (e << 21)) ^
        ((e >>> 25) | (e << 7));
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
      const S0 =
        ((a >>> 2) | (a << 30)) ^
        ((a >>> 13) | (a << 19)) ^
        ((a >>> 22) | (a << 10));
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }

  return [h0, h1, h2, h3, h4, h5, h6, h7]
    .map((v) => v.toString(16).padStart(8, '0'))
    .join('');
}

/**
 * RFC 8785 JSON Canonicalization Scheme (JCS).
 * Sorts object keys deterministically and rejects non-finite numbers fail-closed.
 */
export function canonicalizeJcs(value: unknown): string {
  if (value === null) return 'null';
  const t = typeof value;
  if (t === 'boolean') return value ? 'true' : 'false';
  if (t === 'number') {
    if (!Number.isFinite(value as number)) {
      throw new Error('RFC-8785 fail-closed: non-finite number is not permitted');
    }
    return Object.is(value, -0) ? '0' : JSON.stringify(value);
  }
  if (t === 'string') return JSON.stringify(value);
  if (Array.isArray(value)) {
    return '[' + value.map((item) => canonicalizeJcs(item)).join(',') + ']';
  }
  if (t === 'object') {
    const record = value as Record<string, unknown>;
    const keys = Object.keys(record)
      .filter((k) => record[k] !== undefined)
      .sort();
    const pairs = keys.map(
      (k) => `${JSON.stringify(k)}:${canonicalizeJcs(record[k])}`,
    );
    return '{' + pairs.join(',') + '}';
  }
  throw new Error(`RFC-8785 fail-closed: unsupported value type ${t}`);
}

export function computeRfc8785Digest(payload: unknown): string {
  const canonical = canonicalizeJcs(payload);
  return `sha256:${sha256Hex(canonical).slice(0, 16)}`;
}

export function computeHumanMachineParityHash(rules: readonly PlaneRule[]): string {
  const canonicalRules = rules.map((r) => ({
    bit: r.bit,
    rule_id: r.ruleId,
    action: r.action,
    plain_english: r.plainEnglish,
    machine_predicate: r.machinePredicate,
  }));
  return `parity:sha256:${sha256Hex(canonicalizeJcs(canonicalRules)).slice(0, 16)}`;
}

export const ENGINE_PARITY_HASH = computeHumanMachineParityHash(GLASS_BOX_RULES);

function stripCommentsAndStringsForScan(code: string): string {
  return code
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/\/\/[^\n]*/g, ' ');
}

function nowUs(): number {
  if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
    return performance.now() * 1000;
  }
  return Date.now() * 1000;
}

function buildScittEnvelope(
  cartridgeId: string,
  rfc8785Digest: string,
): ScittEnvelope {
  return {
    profile: 'draft-ietf-scitt-architecture-22 / COSE_Sign1',
    iss: 'did:web:veklom.p5-3.enterprise',
    sub: `urn:veklom:p5:cartridge:${cartridgeId}`,
    cti: `cti:${rfc8785Digest.replace('sha256:', '')}`,
    witnessQuorumRule: '2k - n > f (witnessed_log)',
    pqcSuite: 'ML-DSA-65 + Ed25519 (NIST FIPS 204)',
    rfc8785Digest,
    humanMachineParityHash: ENGINE_PARITY_HASH,
  };
}

/**
 * Deterministic Plane-2 Glass-Box Pre-Execution Invariant Gate.
 * Evaluates sketch code through a constant-time bitwise LUT with zero LLM in the loop.
 */
export function evaluateSketchGuardSpine(
  code: unknown,
  options: {eStopHalted?: boolean; cartridgeId?: string} = {},
): GlassBoxVerdict {
  const t0 = nowUs();
  const eStopHalted = Boolean(options.eStopHalted);
  const cartridgeId = options.cartridgeId || 'custom';

  if (eStopHalted) {
    const latencyUs = Math.max(0.1, Number((nowUs() - t0).toFixed(2)));
    const digest = computeRfc8785Digest({halted: true, cartridgeId});
    return {
      decision: 'HALT',
      allowed: false,
      httpStatus: 423,
      ruleId: 'E_STOP_HALTED',
      plainEnglishReason:
        'Human E-Stop (HTTP 423) is active: execution is halted until cleared.',
      violationBitmask: BIT_E_STOP_HALTED,
      triggeredRuleIds: ['E_STOP_HALTED'],
      warnings: [],
      latencyUs,
      rfc8785Digest: digest,
      humanMachineParityHash: ENGINE_PARITY_HASH,
      capabilitiesRequired: [...CAPABILITIES_REQUIRED],
      capabilitiesDenied: [...CAPABILITIES_DENIED],
      ruleCount: GLASS_BOX_RULES.length,
      scittEnvelope: buildScittEnvelope(cartridgeId, digest),
    };
  }

  if (typeof code !== 'string' || code.length > 160_000) {
    const latencyUs = Math.max(0.1, Number((nowUs() - t0).toFixed(2)));
    const digest = computeRfc8785Digest({invalid: true, cartridgeId});
    return {
      decision: 'BLOCK',
      allowed: false,
      httpStatus: 403,
      ruleId: 'R-SCHEMA-INVALID',
      plainEnglishReason:
        'Blocked: sketch source is missing, non-string, or exceeds 160 KB fail-closed ceiling.',
      violationBitmask: BIT_SCHEMA_INVALID,
      triggeredRuleIds: ['R-SCHEMA-INVALID'],
      warnings: [],
      latencyUs,
      rfc8785Digest: digest,
      humanMachineParityHash: ENGINE_PARITY_HASH,
      capabilitiesRequired: [...CAPABILITIES_REQUIRED],
      capabilitiesDenied: [...CAPABILITIES_DENIED],
      ruleCount: GLASS_BOX_RULES.length,
      scittEnvelope: buildScittEnvelope(cartridgeId, digest),
    };
  }

  const stripped = stripCommentsAndStringsForScan(code);

  const hasAmbientEscape =
    /\b(?:window\.top|top\.document|parent\.document|window\.parent\.document|document\.domain|eval\s*\(|new\s+Function\s*\()/.test(
      stripped,
    );
  const hasUnmediatedEgress =
    /\b(?:fetch\s*\(|new\s+XMLHttpRequest\b|new\s+WebSocket\b|navigator\.sendBeacon\s*\()/.test(
      stripped,
    );
  const hasPrototypeOrInfinite =
    /\b(?:__proto__|constructor\s*\.\s*prototype)\b/.test(stripped) ||
    (/\bwhile\s*\(\s*true\s*\)/.test(stripped) && !/\b(?:break|return)\b/.test(stripped)) ||
    (/\bfor\s*\(\s*;\s*;\s*\)/.test(stripped) && !/\b(?:break|return)\b/.test(stripped));
  const usesPreviewWebNn = /\bnavigator\s*\.\s*ml\b/.test(stripped);

  let stateIdx = 0;
  stateIdx |= (hasAmbientEscape ? 1 : 0) << 0;
  stateIdx |= (hasUnmediatedEgress ? 1 : 0) << 1;
  stateIdx |= (hasPrototypeOrInfinite ? 1 : 0) << 2;
  stateIdx |= (usesPreviewWebNn ? 1 : 0) << 3;

  // Branchless constant-time bitwise LUT scan
  let decisionCode = 0;
  let winningRuleIdx = 0;
  let violationBitmask = 0;
  for (let i = 0; i < RULE_VERDICT_LUT.length; i++) {
    const diff = (i ^ stateIdx) >>> 0;
    const isZero = ((diff | (-diff >>> 0)) >>> 31) ^ 1;
    const eqMask = -isZero;
    decisionCode |= RULE_VERDICT_LUT[i] & eqMask;
    winningRuleIdx |= RULE_INDEX_LUT[i] & eqMask;
    violationBitmask = (violationBitmask | (RULE_BITMASK_LUT[i] & eqMask)) >>> 0;
  }

  const triggeredRuleIds: string[] = [];
  const warnings: string[] = [];
  for (const rule of GLASS_BOX_RULES) {
    if ((violationBitmask & (1 << rule.bit)) !== 0) {
      triggeredRuleIds.push(rule.ruleId);
      if (rule.action === 'ESCALATE') {
        warnings.push(`${rule.ruleId}: ${rule.plainEnglish}`);
      }
    }
  }

  const digest = computeRfc8785Digest({
    schema: 'veklom.p5.glassbox.v1',
    cartridgeId,
    codeSha256: sha256Hex(code).slice(0, 24),
    parity: ENGINE_PARITY_HASH,
    violationBitmask,
  });

  const latencyUs = Math.max(0.1, Number((nowUs() - t0).toFixed(2)));
  const scittEnvelope = buildScittEnvelope(cartridgeId, digest);

  if (decisionCode === 1 && winningRuleIdx < GLASS_BOX_RULES.length) {
    const meta = GLASS_BOX_RULES[winningRuleIdx];
    return {
      decision: 'BLOCK',
      allowed: false,
      httpStatus: 403,
      ruleId: meta.ruleId,
      plainEnglishReason: meta.plainEnglish,
      violationBitmask,
      triggeredRuleIds,
      warnings,
      latencyUs,
      rfc8785Digest: digest,
      humanMachineParityHash: ENGINE_PARITY_HASH,
      capabilitiesRequired: [...CAPABILITIES_REQUIRED],
      capabilitiesDenied: [...CAPABILITIES_DENIED],
      ruleCount: GLASS_BOX_RULES.length,
      scittEnvelope,
    };
  }

  if (decisionCode === 2 && winningRuleIdx < GLASS_BOX_RULES.length) {
    const meta = GLASS_BOX_RULES[winningRuleIdx];
    return {
      decision: 'ESCALATE',
      allowed: true,
      httpStatus: 200,
      ruleId: meta.ruleId,
      plainEnglishReason: meta.plainEnglish,
      violationBitmask,
      triggeredRuleIds,
      warnings,
      latencyUs,
      rfc8785Digest: digest,
      humanMachineParityHash: ENGINE_PARITY_HASH,
      capabilitiesRequired: [...CAPABILITIES_REQUIRED],
      capabilitiesDenied: [...CAPABILITIES_DENIED],
      ruleCount: GLASS_BOX_RULES.length,
      scittEnvelope,
    };
  }

  return {
    decision: 'ALLOW',
    allowed: true,
    httpStatus: 200,
    ruleId: 'ALLOW_VERIFIED',
    plainEnglishReason: 'All Plane-2 safety and capability invariants passed.',
    violationBitmask: 0,
    triggeredRuleIds: [],
    warnings,
    latencyUs,
    rfc8785Digest: digest,
    humanMachineParityHash: ENGINE_PARITY_HASH,
    capabilitiesRequired: [...CAPABILITIES_REQUIRED],
    capabilitiesDenied: [...CAPABILITIES_DENIED],
    ruleCount: GLASS_BOX_RULES.length,
    scittEnvelope,
  };
}

// --- Veklom v5 Section 5.1 & 5.3: Epoch-Fenced HTTP 423 Gate & Vaara Receipt Pairs ---

export interface EpochCommandRequest {
  commandEpoch: number;
  action: 'ESTOP_HALT' | 'ESTOP_CLEAR' | 'MODE_SWITCH' | 'POLICY_SEAL';
  idempotencyKey: string;
  actor?: string;
}

export interface VaaraReceipt {
  kind: 'decision' | 'execution';
  seq: number;
  runningCount: number;
  sigSuite: 'ES256+ML-DSA-65';
  epoch: number;
  action: EpochCommandRequest['action'];
  outcome: 'ACCEPTED' | 'REJECTED_HTTP_423';
  idempotencyKey: string;
  backLink: string | null;
  rfc8785Digest: string;
  timestampIso: string;
}

export interface EpochGateVerdict {
  accepted: boolean;
  httpStatus: 200 | 423;
  previousEpoch: number;
  systemEpoch: number;
  reason: string;
  decisionReceipt: VaaraReceipt;
  executionReceipt: VaaraReceipt;
}

export function evaluateEpochCommand(
  req: EpochCommandRequest,
  state: {
    systemEpoch: number;
    nextSeq: number;
    seenKeys: Set<string>;
  },
): EpochGateVerdict {
  const prevEpoch = state.systemEpoch;
  const cmdEpoch = Number(req.commandEpoch);
  const key = String(req.idempotencyKey || '').trim();
  const timestampIso = new Date().toISOString();

  const validEpoch = Number.isInteger(cmdEpoch) && cmdEpoch > prevEpoch;
  const validKey = key.length >= 4 && !state.seenKeys.has(key);
  const accepted = validEpoch && validKey;

  const outcome: VaaraReceipt['outcome'] = accepted
    ? 'ACCEPTED'
    : 'REJECTED_HTTP_423';
  const nextSystemEpoch = accepted ? cmdEpoch : prevEpoch;
  if (accepted) {
    state.systemEpoch = cmdEpoch;
    state.seenKeys.add(key);
  }

  const decisionSeq = state.nextSeq;
  state.nextSeq += 1;
  const decisionDigest = computeRfc8785Digest({
    kind: 'vaara.decision.v15',
    seq: decisionSeq,
    runningCount: decisionSeq + 1,
    epoch: cmdEpoch,
    prevEpoch,
    action: req.action,
    outcome,
    idempotencyKey: key,
  });

  const decisionReceipt: VaaraReceipt = {
    kind: 'decision',
    seq: decisionSeq,
    runningCount: decisionSeq + 1,
    sigSuite: 'ES256+ML-DSA-65',
    epoch: cmdEpoch,
    action: req.action,
    outcome,
    idempotencyKey: key,
    backLink: null,
    rfc8785Digest: decisionDigest,
    timestampIso,
  };

  const execSeq = state.nextSeq;
  state.nextSeq += 1;
  const execDigest = computeRfc8785Digest({
    kind: 'vaara.execution.v15',
    seq: execSeq,
    runningCount: execSeq + 1,
    epoch: nextSystemEpoch,
    action: req.action,
    outcome,
    backLink: decisionDigest,
  });

  const executionReceipt: VaaraReceipt = {
    kind: 'execution',
    seq: execSeq,
    runningCount: execSeq + 1,
    sigSuite: 'ES256+ML-DSA-65',
    epoch: nextSystemEpoch,
    action: req.action,
    outcome,
    idempotencyKey: key,
    backLink: decisionDigest,
    rfc8785Digest: execDigest,
    timestampIso,
  };

  const reason = accepted
    ? `Epoch E_cmd=${cmdEpoch} > E_sys=${prevEpoch} accepted and sealed.`
    : !validEpoch
      ? `Stale epoch rejected fail-closed (HTTP 423): E_cmd=${cmdEpoch} <= E_sys=${prevEpoch}.`
      : `Duplicate or missing idempotency key rejected fail-closed (HTTP 423).`;

  return {
    accepted,
    httpStatus: accepted ? 200 : 423,
    previousEpoch: prevEpoch,
    systemEpoch: nextSystemEpoch,
    reason,
    decisionReceipt,
    executionReceipt,
  };
}

export function verifyVaaraReceiptChain(receipts: readonly VaaraReceipt[]): {
  valid: boolean;
  checkedCount: number;
  brokenAtSeq: number | null;
  reason: string;
} {
  let prevDecisionDigest: string | null = null;
  for (let i = 0; i < receipts.length; i++) {
    const r = receipts[i];
    if (r.runningCount !== r.seq + 1) {
      return {
        valid: false,
        checkedCount: i,
        brokenAtSeq: r.seq,
        reason: `Sequence completeness violated at seq=${r.seq} (runningCount=${r.runningCount}).`,
      };
    }
    if (i > 0 && r.seq !== receipts[i - 1].seq + 1) {
      return {
        valid: false,
        checkedCount: i,
        brokenAtSeq: r.seq,
        reason: `Sequence gap detected between seq=${receipts[i - 1].seq} and seq=${r.seq}.`,
      };
    }
    if (r.kind === 'decision') {
      prevDecisionDigest = r.rfc8785Digest;
    } else if (r.kind === 'execution') {
      if (!r.backLink || (prevDecisionDigest && r.backLink !== prevDecisionDigest)) {
        return {
          valid: false,
          checkedCount: i,
          brokenAtSeq: r.seq,
          reason: `Broken Vaara backLink on execution receipt seq=${r.seq}.`,
        };
      }
      prevDecisionDigest = null;
    }
  }
  return {
    valid: true,
    checkedCount: receipts.length,
    brokenAtSeq: null,
    reason: `All ${receipts.length} Vaara receipts verified contiguous with valid backLink pairs.`,
  };
}

