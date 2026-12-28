import { sha256Hex } from '../lib/sha256';
import { verifyAer1ReceiptChain } from '../lib/physics';
import { SAMPLE_AER1_RECEIPTS } from '../data/opsData';
import { issueSingleUseCappoPermit } from '../lib/sekedCompiler';

function assert(cond: boolean, msg: string): void {
  if (!cond) {
    console.error(`FAIL: ${msg}`);
    process.exit(1);
  }
  console.log(`PASS: ${msg}`);
}

// 1. NIST FIPS 180-4 SHA-256 test vectors
assert(
  sha256Hex('') === 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
  'SHA-256 empty string matches NIST vector'
);
assert(
  sha256Hex('abc') === 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
  'SHA-256 "abc" matches NIST vector'
);

// 2. Verify live SHA-256 hash-chained aer1 receipt chain
const chainCheck = verifyAer1ReceiptChain(SAMPLE_AER1_RECEIPTS);
assert(
  chainCheck.valid && chainCheck.checkedCount === SAMPLE_AER1_RECEIPTS.length,
  `aer1 receipt chain valid (${chainCheck.checkedCount}/${SAMPLE_AER1_RECEIPTS.length})`
);

// Tamper check
const tampered = SAMPLE_AER1_RECEIPTS.map((r, i) =>
  i === 1 ? { ...r, prevDigest: 'f'.repeat(64) } : r
);
const tamperCheck = verifyAer1ReceiptChain(tampered);
assert(!tamperCheck.valid, 'aer1 chain verifier rejects tampered prevDigest');

// 3. CAPPO single-use permit determinism & nonce uniqueness
const p1 = issueSingleUseCappoPermit('[8][1][8][7][8]', 'EXECUTE', 1410, 1);
const p2 = issueSingleUseCappoPermit('[8][1][8][7][8]', 'EXECUTE', 1410, 1);
const p3 = issueSingleUseCappoPermit('[8][1][8][7][8]', 'EXECUTE', 1410, 2);
assert(p1 === p2 && p1.startsWith('CAPPO-1410-') && p1.endsWith('-1X'), 'CAPPO permit deterministic');
assert(p1 !== p3, 'CAPPO permit unique per nonce');

console.log('\nCRYPTO & RECEIPT CHAIN VERIFICATION: 100% PASS');
