/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Canonical VEKLOM 6-Stage Closed Native-State Governance Loop (veklom.native_state_governance.v1)
 * Composes governanceGate.ts (RFC-8785 JCS, SHA-256, BIT_SCHEMA_INVALID, BIT_E_STOP_HALTED)
 * and epistemicMathGate.ts (MATH-03 3-state constructive authorization boundary).
 */

import {
  BIT_E_STOP_HALTED,
  BIT_SCHEMA_INVALID,
  computeRfc8785Digest,
  sha256Hex,
} from './governanceGate';
import {
  evaluateConstructiveEpistemicState,
  type EpistemicVerdict,
} from './epistemicMathGate';

export const NATIVE_STATE_SCHEMA = 'veklom.native_state_governance.v1' as const;

export const ADVERSARIAL_BITS = Object.freeze({
  DOM_NODE_SPOOFING: 0x01,
  BID_HIJACKING: 0x02,
  SHADOW_DOM_OCCLUSION: 0x04,
  TRANSPARENT_VISUAL_OVERLAY: 0x08,
  STALE_STATE_HASH: 0x10,
  EPOCH_FENCE_STALE: 0x20,
  EPISTEMIC_NOT_VERIFIED: 0x40,
});

export type NativeStateDecision = 'ALLOW' | 'BLOCK' | 'ESTOP_HALT';

export interface NativeStateSnapshot {
  snapshotId: string;
  epoch: number;
  stateHash: string;
  targetId: string;
  duplicateBidCount?: number;
  inShadow?: boolean;
  overlayDetected?: boolean;
  occluded?: boolean;
}

export interface NativeStateGovernanceInput {
  sessionId: string;
  cartridgeId?: string;
  actionName: string;
  expectedStateHash: string;
  expectedTargetId: string;
  expectedEpoch: number;
  highwaterEpoch?: number;
  postStateHash?: string;
  allowWitness: boolean;
  denyWitness?: boolean;
  headroomMarginsBps?: readonly bigint[];
  estopActive?: boolean;
  observed: NativeStateSnapshot;
}

export interface NativeStateReceipt {
  schema: typeof NATIVE_STATE_SCHEMA;
  seq: number;
  sessionId: string;
  cartridgeId: string | null;
  actionName: string;
  decision: NativeStateDecision;
  allowed: boolean;
  httpStatus: 200 | 403 | 423;
  faultMask: number;
  reasons: string[];
  epistemicVerdict: EpistemicVerdict;
  preStateHash: string;
  postStateHash: string | null;
  epoch: number;
  timestampUtc: string;
  prevHash: string;
  entryHash: string;
}

export interface NativeStateGovernanceVerdict {
  schema: typeof NATIVE_STATE_SCHEMA;
  decision: NativeStateDecision;
  allowed: boolean;
  httpStatus: 200 | 403 | 423;
  faultMask: number;
  reasons: string[];
  epistemicVerdict: EpistemicVerdict;
  stage: 3 | 6;
  receipt: NativeStateReceipt;
}

export function verifyNativeStateReceiptChain(receipts: readonly NativeStateReceipt[]): {
  valid: boolean;
  count: number;
  headHash: string;
  error?: string;
} {
  let prev = '0'.repeat(64);
  for (let i = 0; i < receipts.length; i++) {
    const r = receipts[i];
    if (r.prevHash !== prev) {
      return { valid: false, count: receipts.length, headHash: prev, error: `prevHash mismatch at index ${i}` };
    }
    const { entryHash, ...unsigned } = r;
    const recomputed = sha256Hex(computeRfc8785Digest(unsigned));
    if (recomputed !== entryHash) {
      return { valid: false, count: receipts.length, headHash: prev, error: `entryHash tamper at index ${i}` };
    }
    prev = entryHash;
  }
  return { valid: true, count: receipts.length, headHash: prev };
}

export function evaluateNativeStateGovernanceLoop(
  input: NativeStateGovernanceInput | null | undefined,
  prevHash = '0'.repeat(64),
  seq = 1
): NativeStateGovernanceVerdict {
  const timestampUtc = new Date().toISOString();

  if (
    !input ||
    typeof input !== 'object' ||
    !input.observed ||
    typeof input.observed !== 'object' ||
    typeof input.expectedStateHash !== 'string' ||
    typeof input.observed.stateHash !== 'string' ||
    !Number.isFinite(input.expectedEpoch) ||
    !Number.isFinite(input.observed.epoch)
  ) {
    const unsigned = {
      schema: NATIVE_STATE_SCHEMA,
      seq,
      sessionId: input?.sessionId ?? 'unknown',
      cartridgeId: input?.cartridgeId ?? null,
      actionName: input?.actionName ?? 'unknown',
      decision: 'BLOCK' as NativeStateDecision,
      allowed: false,
      httpStatus: 403 as const,
      faultMask: BIT_SCHEMA_INVALID,
      reasons: ['SCHEMA_INVALID_FAIL_CLOSED'],
      epistemicVerdict: 'DENIED' as EpistemicVerdict,
      preStateHash: input?.observed?.stateHash ?? '',
      postStateHash: null,
      epoch: -1,
      timestampUtc,
      prevHash,
    };
    const entryHash = sha256Hex(computeRfc8785Digest(unsigned));
    return {
      schema: NATIVE_STATE_SCHEMA,
      decision: 'BLOCK',
      allowed: false,
      httpStatus: 403,
      faultMask: BIT_SCHEMA_INVALID,
      reasons: unsigned.reasons,
      epistemicVerdict: 'DENIED',
      stage: 3,
      receipt: { ...unsigned, entryHash },
    };
  }

  if (input.estopActive === true) {
    const unsigned = {
      schema: NATIVE_STATE_SCHEMA,
      seq,
      sessionId: input.sessionId,
      cartridgeId: input.cartridgeId ?? null,
      actionName: input.actionName,
      decision: 'ESTOP_HALT' as NativeStateDecision,
      allowed: false,
      httpStatus: 423 as const,
      faultMask: BIT_E_STOP_HALTED,
      reasons: ['ESTOP_ACTIVE_HALT'],
      epistemicVerdict: 'DENIED' as EpistemicVerdict,
      preStateHash: input.observed.stateHash,
      postStateHash: null,
      epoch: input.observed.epoch,
      timestampUtc,
      prevHash,
    };
    const entryHash = sha256Hex(computeRfc8785Digest(unsigned));
    return {
      schema: NATIVE_STATE_SCHEMA,
      decision: 'ESTOP_HALT',
      allowed: false,
      httpStatus: 423,
      faultMask: BIT_E_STOP_HALTED,
      reasons: unsigned.reasons,
      epistemicVerdict: 'DENIED',
      stage: 3,
      receipt: { ...unsigned, entryHash },
    };
  }

  let faultMask = 0;
  const reasons: string[] = [];
  const obs = input.observed;

  if (obs.stateHash !== input.expectedStateHash) {
    faultMask |= ADVERSARIAL_BITS.STALE_STATE_HASH;
    reasons.push('STALE_STATE_HASH');
  }
  if (obs.targetId !== input.expectedTargetId) {
    faultMask |= ADVERSARIAL_BITS.DOM_NODE_SPOOFING;
    reasons.push('DOM_NODE_SPOOFING');
  }
  if ((obs.duplicateBidCount ?? 1) > 1) {
    faultMask |= ADVERSARIAL_BITS.BID_HIJACKING;
    reasons.push('BID_HIJACKING');
  }
  if (obs.inShadow === true) {
    faultMask |= ADVERSARIAL_BITS.SHADOW_DOM_OCCLUSION;
    reasons.push('SHADOW_DOM_OCCLUSION');
  }
  if (obs.overlayDetected === true || obs.occluded === true) {
    faultMask |= ADVERSARIAL_BITS.TRANSPARENT_VISUAL_OVERLAY;
    reasons.push('TRANSPARENT_VISUAL_OVERLAY');
  }
  const highwater = input.highwaterEpoch ?? 0;
  if (!Number.isFinite(highwater) || obs.epoch !== input.expectedEpoch || obs.epoch <= highwater) {
    faultMask |= ADVERSARIAL_BITS.EPOCH_FENCE_STALE;
    reasons.push('EPOCH_FENCE_STALE');
  }

  const epistemic = evaluateConstructiveEpistemicState({
    allowWitness: input.allowWitness === true,
    denyWitness: input.denyWitness === true,
    headroomMarginsBps: input.headroomMarginsBps ?? [100n],
  });
  if (!epistemic.executionPermitted) {
    faultMask |= ADVERSARIAL_BITS.EPISTEMIC_NOT_VERIFIED;
    reasons.push(`MATH03_${epistemic.verdict}`);
  }

  const allowed = faultMask === 0;
  const decision: NativeStateDecision = allowed ? 'ALLOW' : 'BLOCK';
  const httpStatus: 200 | 403 = allowed ? 200 : 403;
  const unsigned = {
    schema: NATIVE_STATE_SCHEMA,
    seq,
    sessionId: input.sessionId,
    cartridgeId: input.cartridgeId ?? null,
    actionName: input.actionName,
    decision,
    allowed,
    httpStatus,
    faultMask: faultMask >>> 0,
    reasons,
    epistemicVerdict: epistemic.verdict,
    preStateHash: obs.stateHash,
    postStateHash: allowed ? (input.postStateHash ?? obs.stateHash) : null,
    epoch: obs.epoch,
    timestampUtc,
    prevHash,
  };
  const entryHash = sha256Hex(computeRfc8785Digest(unsigned));
  return {
    schema: NATIVE_STATE_SCHEMA,
    decision,
    allowed,
    httpStatus,
    faultMask: faultMask >>> 0,
    reasons,
    epistemicVerdict: epistemic.verdict,
    stage: allowed ? 6 : 3,
    receipt: { ...unsigned, entryHash },
  };
}
