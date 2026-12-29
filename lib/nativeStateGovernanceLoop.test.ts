import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ADVERSARIAL_BITS,
  NATIVE_STATE_SCHEMA,
  evaluateNativeStateGovernanceLoop,
  verifyNativeStateReceiptChain,
} from './nativeStateGovernanceLoop';
import { BIT_E_STOP_HALTED, BIT_SCHEMA_INVALID, computeRfc8785Digest, sha256Hex } from './governanceGate';

function baseInput(overrides: Record<string, unknown> = {}) {
  const hash = sha256Hex(computeRfc8785Digest({ targetId: 'btn-1', epoch: 5 }));
  return {
    sessionId: 'box-sess-1',
    cartridgeId: 'cartridge.click-button.exact_match',
    actionName: 'click',
    expectedStateHash: hash,
    expectedTargetId: 'btn-1',
    expectedEpoch: 5,
    highwaterEpoch: 4,
    allowWitness: true,
    denyWitness: false,
    headroomMarginsBps: [250n],
    observed: {
      snapshotId: 'snap-1',
      epoch: 5,
      stateHash: hash,
      targetId: 'btn-1',
      duplicateBidCount: 1,
      inShadow: false,
      overlayDetected: false,
      occluded: false,
    },
    ...overrides,
  };
}

test('nativeStateGovernanceLoop: valid 6-stage loop returns ALLOW + verified RCPT-1428 chain', () => {
  const v1 = evaluateNativeStateGovernanceLoop(baseInput());
  assert.equal(v1.schema, NATIVE_STATE_SCHEMA);
  assert.equal(v1.decision, 'ALLOW');
  assert.equal(v1.httpStatus, 200);
  assert.equal(v1.epistemicVerdict, 'VERIFIED');
  assert.equal(v1.stage, 6);

  const v2 = evaluateNativeStateGovernanceLoop(baseInput({ expectedEpoch: 6, highwaterEpoch: 5, observed: { ...baseInput().observed, epoch: 6 } }), v1.receipt.entryHash, 2);
  const check = verifyNativeStateReceiptChain([v1.receipt, v2.receipt]);
  assert.equal(check.valid, true);
  assert.equal(check.count, 2);
});

test('nativeStateGovernanceLoop: blocks all 4 adversarial substitutions, stale hash, and MATH-03 OUTCOME_UNKNOWN', () => {
  const cases = [
    ['DOM_NODE_SPOOFING', ADVERSARIAL_BITS.DOM_NODE_SPOOFING, { expectedTargetId: 'btn-evil' }],
    ['BID_HIJACKING', ADVERSARIAL_BITS.BID_HIJACKING, { observed: { ...baseInput().observed, duplicateBidCount: 2 } }],
    ['SHADOW_DOM_OCCLUSION', ADVERSARIAL_BITS.SHADOW_DOM_OCCLUSION, { observed: { ...baseInput().observed, inShadow: true } }],
    ['TRANSPARENT_VISUAL_OVERLAY', ADVERSARIAL_BITS.TRANSPARENT_VISUAL_OVERLAY, { observed: { ...baseInput().observed, overlayDetected: true } }],
    ['STALE_STATE_HASH', ADVERSARIAL_BITS.STALE_STATE_HASH, { expectedStateHash: 'a'.repeat(64) }],
    ['MATH03_OUTCOME_UNKNOWN', ADVERSARIAL_BITS.EPISTEMIC_NOT_VERIFIED, { allowWitness: false, denyWitness: false }],
  ] as const;

  for (const [label, bit, patch] of cases) {
    const res = evaluateNativeStateGovernanceLoop(baseInput(patch as any));
    assert.equal(res.allowed, false, label);
    assert.equal(res.httpStatus, 403, label);
    assert.ok((res.faultMask & bit) !== 0, label);
  }
});

test('nativeStateGovernanceLoop: E-Stop returns 423, NaN fails closed, tamper detected', () => {
  const estop = evaluateNativeStateGovernanceLoop(baseInput({ estopActive: true }));
  assert.equal(estop.httpStatus, 423);
  assert.equal(estop.faultMask, BIT_E_STOP_HALTED);

  const bad = evaluateNativeStateGovernanceLoop(baseInput({ expectedEpoch: Number.NaN }));
  assert.equal(bad.allowed, false);
  assert.equal(bad.faultMask, BIT_SCHEMA_INVALID);

  const v1 = evaluateNativeStateGovernanceLoop(baseInput());
  const tampered = { ...v1.receipt, decision: 'BLOCK' as const };
  assert.equal(verifyNativeStateReceiptChain([tampered]).valid, false);
});
