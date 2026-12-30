#!/usr/bin/env node
/**
 * SPINAL-003 standalone CLI verifier for veklom.spinal.receipt.v1 JSON.
 * Usage:
 *   node scripts/verify-spinal-receipt.mjs <path-to-receipt.json>
 */
import crypto from 'node:crypto';
import fs from 'node:fs';

const file = process.argv[2];
if (!file) {
  console.error('Usage: node scripts/verify-spinal-receipt.mjs <receipt.json>');
  process.exit(2);
}

const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
const receipt = raw.receipt ?? raw;

const payload = JSON.stringify({
  requestId: receipt.requestId,
  timestampUtc: receipt.timestampUtc,
  targetSource: receipt.targetSource,
  allowed: receipt.verdict.allowed,
  httpStatus: receipt.verdict.httpStatus,
  decision: receipt.verdict.decision,
  snapshotWindowId: receipt.verdict.snapshotWindowId,
  liveCompositorWindowId: receipt.verdict.liveCompositorWindowId,
  x: receipt.verdict.x,
  y: receipt.verdict.y,
});

const expectedDigest = crypto.createHash('sha256').update(payload, 'utf8').digest('hex');
const digestOk = expectedDigest === receipt.payloadDigestSha256;
const sigOk = crypto.verify(
  null,
  Buffer.from(payload, 'utf8'),
  receipt.publicKeyPem,
  Buffer.from(receipt.signatureBase64, 'base64')
);

console.log(
  JSON.stringify(
    {
      requestId: receipt.requestId,
      targetSource: receipt.targetSource,
      httpStatus: receipt.verdict.httpStatus,
      decision: receipt.verdict.decision,
      digestOk,
      sigOk,
      verified: digestOk && sigOk,
    },
    null,
    2
  )
);

process.exit(digestOk && sigOk ? 0 : 1);
