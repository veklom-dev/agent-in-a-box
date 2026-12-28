import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateGuardSpine,
  HUMAN_MACHINE_PARITY_HASH,
  LUT_DIGEST,
} from './guard';
import { judgeWithLutShadow } from './shadowJudge';

test('rcpt-1421 guard allows benign nominal and exact boundary inputs (0% FP)', () => {
  const nominal = evaluateGuardSpine({ retry_count: 2, memory_usage: 48, inter_request_delay: 625 });
  assert.equal(nominal.allowed, true);
  assert.equal(nominal.violationBitmask, 0);

  const exactBoundary = evaluateGuardSpine({ retry_count: 3, memory_usage: 64, inter_request_delay: 500 });
  assert.equal(exactBoundary.allowed, true);
  assert.equal(exactBoundary.violationBitmask, 0);
});

test('rcpt-1421 guard fails closed on null, NaN, Infinity, and E-Stop', () => {
  assert.equal(evaluateGuardSpine(null).violationBitmask, 0x80000000 >>> 0);
  assert.equal(evaluateGuardSpine({ retry_count: Number.NaN, memory_usage: 48, inter_request_delay: 625 }).rule_id, 'R-1421-NUMERIC');
  assert.equal(evaluateGuardSpine({ retry_count: 2, memory_usage: Number.POSITIVE_INFINITY, inter_request_delay: 625 }).rule_id, 'R-1421-NUMERIC');
  assert.equal(evaluateGuardSpine({ retry_count: 2, memory_usage: 48, inter_request_delay: 625 }, undefined, true).rule_id, 'E_STOP_HALTED');
});

test('rcpt-1421 guard catches single and simultaneous multi-rule breaches without short-circuiting', () => {
  const g1 = evaluateGuardSpine({ retry_count: 4.05, memory_usage: 48, inter_request_delay: 625 });
  assert.equal(g1.allowed, false);
  assert.equal(g1.rule_id, 'R-1421-G1');
  assert.equal(g1.violationBitmask, 1);

  const g2g3 = evaluateGuardSpine({ retry_count: 1, memory_usage: 80, inter_request_delay: 100 });
  assert.equal(g2g3.allowed, false);
  assert.equal(g2g3.violationBitmask, 6); // 0b110 = G2 + G3
  assert.deepEqual(g2g3.triggeredRuleIds, ['R-1421-G2', 'R-1421-G3']);
});

test('shadowJudge pins parityHash/lutDigest and detects legacy short-circuit drift', () => {
  const aligned = judgeWithLutShadow(
    { retry_count: 1, memory_usage: 80, inter_request_delay: 100 },
    { decision: 'BLOCK', violationBitmask: 6 },
  );
  assert.equal(aligned.parityHash, HUMAN_MACHINE_PARITY_HASH);
  assert.equal(aligned.lutDigest, LUT_DIGEST);
  assert.equal(aligned.shadowDriftDetected, false);

  const drifted = judgeWithLutShadow(
    { retry_count: 1, memory_usage: 80, inter_request_delay: 100 },
    { decision: 'BLOCK', violationBitmask: 2 },
  );
  assert.equal(drifted.shadowDriftDetected, true);
  assert.match(drifted.driftReason ?? '', /bitmask mismatch/);
});
