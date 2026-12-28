/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Server-side Ed25519 Asymmetric Receipt Signer & Verifier.
 * Separates hash-chain integrity (SHA-256) from cryptographic authenticity
 * (Ed25519 signature over canonical receipt digest) with explicit keyId.
 */

import crypto from 'node:crypto';

export interface ReceiptSignatureEnvelope {
  algorithm: 'Ed25519';
  keyId: string;
  signatureBase64Url: string;
  publicKeyPem: string;
}

export class Ed25519ReceiptSigner {
  readonly keyId: string;
  readonly publicKeyPem: string;
  private readonly privateKey: crypto.KeyObject;
  private readonly publicKey: crypto.KeyObject;

  constructor(keyId?: string) {
    const {publicKey, privateKey} = crypto.generateKeyPairSync('ed25519');
    this.privateKey = privateKey;
    this.publicKey = publicKey;
    this.publicKeyPem = publicKey.export({type: 'spki', format: 'pem'}).toString();
    const fp = crypto.createHash('sha256').update(this.publicKeyPem).digest('hex').slice(0, 12);
    this.keyId = keyId || `veklom-ed25519-${fp}`;
  }

  signReceiptDigest(receiptDigest: string): ReceiptSignatureEnvelope {
    const sig = crypto.sign(null, Buffer.from(receiptDigest, 'utf8'), this.privateKey);
    return {
      algorithm: 'Ed25519',
      keyId: this.keyId,
      signatureBase64Url: sig.toString('base64url'),
      publicKeyPem: this.publicKeyPem,
    };
  }

  verifyReceiptSignature(receiptDigest: string, sig: ReceiptSignatureEnvelope): boolean {
    if (!sig || sig.algorithm !== 'Ed25519' || !sig.signatureBase64Url) return false;
    try {
      const pub = sig.publicKeyPem ? crypto.createPublicKey(sig.publicKeyPem) : this.publicKey;
      return crypto.verify(
        null,
        Buffer.from(receiptDigest, 'utf8'),
        pub,
        Buffer.from(sig.signatureBase64Url, 'base64url'),
      );
    } catch {
      return false;
    }
  }
}
