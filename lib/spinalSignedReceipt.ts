/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * SPINAL-002: Trusted Target Binding + Ed25519-Signed Evidence Receipts.
 * Zero UI changes to box.veklom.com. Pure Node.js crypto implementation.
 */

import crypto from 'node:crypto';
import {evaluateSurfaceSelectionGate, SurfaceGateVerdict} from './paradigmProof';

export interface SignedSpinalReceipt {
  readonly schema: 'veklom.spinal.receipt.v1';
  readonly requestId: string;
  readonly timestampUtc: string;
  readonly targetSource: 'caller-supplied-test' | 'trusted-adapter';
  readonly verdict: SurfaceGateVerdict;
  readonly payloadDigestSha256: string;
  readonly signatureBase64: string;
  readonly publicKeyPem: string;
}

const keyPair = crypto.generateKeyPairSync('ed25519');
const publicKeyPem = keyPair.publicKey.export({type: 'spki', format: 'pem'}).toString();

function canonicalPayload(
  requestId: string,
  timestampUtc: string,
  targetSource: string,
  verdict: SurfaceGateVerdict
): string {
  return JSON.stringify({
    requestId,
    timestampUtc,
    targetSource,
    allowed: verdict.allowed,
    httpStatus: verdict.httpStatus,
    decision: verdict.decision,
    snapshotWindowId: verdict.snapshotWindowId,
    liveCompositorWindowId: verdict.liveCompositorWindowId,
    x: verdict.x,
    y: verdict.y,
  });
}

export function evaluateAndSignSpinalCheck(params: {
  snapshotWindowId: string | null | undefined;
  liveCompositorWindowId: string | null | undefined;
  x: number;
  y: number;
  targetSource?: 'caller-supplied-test' | 'trusted-adapter';
  requestId?: string;
}): SignedSpinalReceipt {
  const verdict = evaluateSurfaceSelectionGate({
    snapshotWindowId: params.snapshotWindowId,
    liveCompositorWindowId: params.liveCompositorWindowId,
    x: params.x,
    y: params.y,
  });
  const requestId = params.requestId ?? crypto.randomUUID();
  const timestampUtc = new Date().toISOString();
  const targetSource = params.targetSource ?? 'trusted-adapter';
  const payload = canonicalPayload(requestId, timestampUtc, targetSource, verdict);
  const payloadDigestSha256 = crypto.createHash('sha256').update(payload, 'utf8').digest('hex');
  const signatureBase64 = crypto
    .sign(null, Buffer.from(payload, 'utf8'), keyPair.privateKey)
    .toString('base64');

  return {
    schema: 'veklom.spinal.receipt.v1',
    requestId,
    timestampUtc,
    targetSource,
    verdict,
    payloadDigestSha256,
    signatureBase64,
    publicKeyPem,
  };
}

export function verifySpinalReceipt(receipt: SignedSpinalReceipt): boolean {
  const payload = canonicalPayload(
    receipt.requestId,
    receipt.timestampUtc,
    receipt.targetSource,
    receipt.verdict
  );
  const expectedDigest = crypto.createHash('sha256').update(payload, 'utf8').digest('hex');
  if (expectedDigest !== receipt.payloadDigestSha256) return false;
  try {
    return crypto.verify(
      null,
      Buffer.from(payload, 'utf8'),
      receipt.publicKeyPem,
      Buffer.from(receipt.signatureBase64, 'base64')
    );
  } catch {
    return false;
  }
}
