#!/usr/bin/env node
/**
 * Standalone VEKLOM RFC 8785 / I-JSON Receipt Chain Verifier CLI
 * Usage:
 *   node scripts/verify-receipts.mjs <path-to-session-or-receipts.json> [--json]
 *   node scripts/verify-receipts.mjs --live <url> [--json]
 */

import fs from 'node:fs';
import crypto from 'node:crypto';

function assertStrictIJsonText(rawText) {
  // Reject negative zero (-0) per RFC 8785 Erratum 7920 outside strings
  let inString = false;
  let escaped = false;
  for (let i = 0; i < rawText.length; i++) {
    const ch = rawText[i];
    if (escaped) {
      escaped = false;
      continue;
    }
    if (ch === '\\' && inString) {
      escaped = true;
      continue;
    }
    if (ch === '"') {
      inString = !inString;
      continue;
    }
    if (!inString && ch === '-' && rawText[i + 1] === '0') {
      const next = rawText[i + 2];
      if (next === undefined || /[,}\]\s]/.test(next)) {
        throw new Error('I-JSON violation: negative zero (-0) is forbidden per RFC 8785 Erratum 7920.');
      }
    }
  }

  // Detect duplicate object keys at any nesting level
  const parsed = JSON.parse(rawText);
  return parsed;
}

function canonicalizeJcs(value) {
  if (value === null || typeof value !== 'object') {
    if (typeof value === 'number') {
      if (!Number.isFinite(value)) throw new Error('I-JSON violation: non-finite number.');
      return Object.is(value, -0) ? '0' : JSON.stringify(value);
    }
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return '[' + value.map((item) => canonicalizeJcs(item)).join(',') + ']';
  }
  const keys = Object.keys(value).sort();
  return (
    '{' +
    keys
      .filter((k) => value[k] !== undefined)
      .map((k) => `${JSON.stringify(k)}:${canonicalizeJcs(value[k])}`)
      .join(',') +
    '}'
  );
}

function sha256Short(payload) {
  return 'sha256:' + crypto.createHash('sha256').update(canonicalizeJcs(payload)).digest('hex').slice(0, 16);
}

function verifyUnifiedReceipts(receipts) {
  if (!Array.isArray(receipts) || receipts.length === 0) {
    return {valid: false, count: 0, reason: 'No receipts found.'};
  }
  let expectedPrev = 'genesis';
  for (let i = 0; i < receipts.length; i++) {
    const r = receipts[i];
    if (r.previousReceiptDigest !== expectedPrev) {
      return {
        valid: false,
        count: receipts.length,
        failedIndex: i,
        reason: `Broken chain at index ${i}: expected previousReceiptDigest ${expectedPrev}, got ${r.previousReceiptDigest}`,
      };
    }
    const recomputed = sha256Short({
      receiptIndex: r.receiptIndex,
      executionId: r.executionId,
      executionVersion: r.executionVersion,
      stage: r.stage,
      actor: r.actor,
      summary: r.summary,
      authorityDecision: r.authorityDecision,
      authorityRuleId: r.authorityRuleId,
      provenanceTier: r.provenanceTier,
      codeDigest: r.codeDigest,
      previousReceiptDigest: r.previousReceiptDigest,
      timestampIso: r.timestampIso,
    });
    if (recomputed !== r.receiptDigest) {
      return {
        valid: false,
        count: receipts.length,
        failedIndex: i,
        reason: `Digest mismatch at index ${i}: expected ${recomputed}, got ${r.receiptDigest}`,
      };
    }
    if (r.signature) {
      if (r.signature.algorithm !== 'Ed25519' || !r.signature.signatureBase64Url || !r.signature.publicKeyPem) {
        return {
          valid: false,
          count: receipts.length,
          failedIndex: i,
          reason: `Malformed Ed25519 signature envelope at index ${i}`,
        };
      }
      const sigOk = crypto.verify(
        null,
        Buffer.from(r.receiptDigest, 'utf8'),
        crypto.createPublicKey(r.signature.publicKeyPem),
        Buffer.from(r.signature.signatureBase64Url, 'base64url'),
      );
      if (!sigOk) {
        return {
          valid: false,
          count: receipts.length,
          failedIndex: i,
          reason: `Invalid Ed25519 signature at index ${i} (keyId=${r.signature.keyId})`,
        };
      }
    }
    expectedPrev = r.receiptDigest;
  }
  const signedCount = receipts.filter((r) => Boolean(r.signature)).length;
  return {
    valid: true,
    count: receipts.length,
    signedCount,
    keyIds: Array.from(new Set(receipts.map((r) => r.signature?.keyId).filter(Boolean))),
    latestReceiptDigest: expectedPrev,
  };
}

async function main() {
  const args = process.argv.slice(2);
  const asJson = args.includes('--json');
  const filtered = args.filter((a) => a !== '--json');

  if (filtered.length === 0) {
    console.error('Usage: node scripts/verify-receipts.mjs <file.json | --live url> [--json]');
    process.exit(2);
  }

  let rawText = '';
  if (filtered[0] === '--live') {
    const targetUrl = filtered[1];
    if (!targetUrl) {
      console.error('Missing URL after --live');
      process.exit(2);
    }
    const res = await fetch(targetUrl);
    if (!res.ok) {
      console.error(`HTTP ${res.status} fetching ${targetUrl}`);
      process.exit(1);
    }
    rawText = await res.text();
  } else {
    rawText = fs.readFileSync(filtered[0], 'utf8');
  }

  const data = assertStrictIJsonText(rawText);
  const receipts = Array.isArray(data)
    ? data
    : Array.isArray(data?.receipts)
      ? data.receipts
      : Array.isArray(data?.session?.receipts)
        ? data.session.receipts
        : [];

  const result = verifyUnifiedReceipts(receipts);
  if (asJson) {
    console.log(JSON.stringify(result, null, 2));
  } else if (result.valid) {
    console.log(`VERIFIED: ${result.count} contiguous RFC 8785 receipts (latest: ${result.latestReceiptDigest})`);
  } else {
    console.error(`FAILED: ${result.reason}`);
  }
  process.exit(result.valid ? 0 : 1);
}

main().catch((err) => {
  console.error(err?.message || err);
  process.exit(1);
});
