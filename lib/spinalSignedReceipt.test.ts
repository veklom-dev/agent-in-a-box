import test from 'node:test';
import assert from 'node:assert/strict';
import {evaluateAndSignSpinalCheck, verifySpinalReceipt} from './spinalSignedReceipt';

test('SPINAL-002: signed receipt verifies on ALLOW (200) and SWAP (423)', () => {
  const allow = evaluateAndSignSpinalCheck({
    snapshotWindowId: 'win-studio-main',
    liveCompositorWindowId: 'win-studio-main',
    x: 320,
    y: 240,
  });
  assert.equal(allow.verdict.httpStatus, 200);
  assert.equal(allow.verdict.allowed, true);
  assert.equal(verifySpinalReceipt(allow), true);

  const swap = evaluateAndSignSpinalCheck({
    snapshotWindowId: 'win-studio-main',
    liveCompositorWindowId: 'win-bank-transfer',
    x: 320,
    y: 240,
  });
  assert.equal(swap.verdict.httpStatus, 423);
  assert.equal(swap.verdict.allowed, false);
  assert.equal(swap.verdict.decision, 'DENIED');
  assert.equal(verifySpinalReceipt(swap), true);
});

test('SPINAL-002: tampering any field invalidates Ed25519 receipt signature', () => {
  const swap = evaluateAndSignSpinalCheck({
    snapshotWindowId: 'win-studio-main',
    liveCompositorWindowId: 'win-bank-transfer',
    x: 320,
    y: 240,
  });
  const tampered = {
    ...swap,
    verdict: {...swap.verdict, allowed: true, httpStatus: 200 as const, decision: 'VERIFIED' as const},
  };
  assert.equal(verifySpinalReceipt(tampered), false);
});

test('SPINAL-002: 20 mixed requests return 10x 200 + 10x 423 with unique verified receipts', () => {
  const ids = new Set<string>();
  let ok = 0;
  let blocked = 0;
  for (let i = 0; i < 10; i += 1) {
    const a = evaluateAndSignSpinalCheck({
      snapshotWindowId: 'win-studio-main',
      liveCompositorWindowId: 'win-studio-main',
      x: 320,
      y: 240,
    });
    assert.equal(verifySpinalReceipt(a), true);
    if (a.verdict.httpStatus === 200) ok += 1;
    ids.add(a.requestId);

    const b = evaluateAndSignSpinalCheck({
      snapshotWindowId: 'win-studio-main',
      liveCompositorWindowId: 'win-bank-transfer',
      x: 320,
      y: 240,
    });
    assert.equal(verifySpinalReceipt(b), true);
    if (b.verdict.httpStatus === 423) blocked += 1;
    ids.add(b.requestId);
  }
  assert.equal(ok, 10);
  assert.equal(blocked, 10);
  assert.equal(ids.size, 20);
});
