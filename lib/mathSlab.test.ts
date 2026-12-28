/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  checkKPositivityBarrier,
  composeDrcPipeline,
  compressGraphMultiIndex,
  detectKillingWord,
  evaluateConstructiveState,
  fareyMediant,
  FORMAL_PAPER_PRIMITIVES,
  quantizeSternBrocot,
  runCatalyticXorCompute,
  runMathSlabProofSuite,
  verifyCauchyFluxConservation,
} from './mathSlab';

test('indexes all 24 Lean-4 formalized arXiv papers across all 5 machine layers', () => {
  assert.equal(FORMAL_PAPER_PRIMITIVES.length, 24);
  const uniqueIds = new Set(FORMAL_PAPER_PRIMITIVES.map((p) => p.arxivId));
  assert.equal(uniqueIds.size, 24);

  const layers = new Set(FORMAL_PAPER_PRIMITIVES.map((p) => p.layer));
  assert.equal(layers.size, 5);

  for (const paper of FORMAL_PAPER_PRIMITIVES) {
    assert.ok(paper.theorems >= 1200, `Expected >=1200 theorems on ${paper.arxivId}`);
    assert.ok(paper.leanLoc > 10000, `Expected >10k LOC on ${paper.arxivId}`);
    assert.ok(paper.starterPrompt.length > 20);
  }
});

test('Stern-Brocot / Farey mediant quantizer computes float-free exact rationals', () => {
  const med = fareyMediant(1, 3, 1, 2);
  assert.deepEqual(med, {numerator: 2, denominator: 5});

  const piApprox = quantizeSternBrocot(Math.PI, 16);
  assert.equal(piApprox.rational, '22/7');
  assert.ok(piApprox.absError < 0.002);

  const half = quantizeSternBrocot(0.5, 6);
  assert.equal(half.rational, '1/2');
  assert.equal(half.absError, 0);
});

test('Constructive 3-state logic preserves OUTCOME_UNKNOWN and rejects contradictory witnesses', () => {
  const ok = evaluateConstructiveState(0.88, 0.1, 0.65);
  assert.equal(ok.state, 'VERIFIED');
  assert.ok(ok.modulusOfOpenness > 0.2);

  const denied = evaluateConstructiveState(0.1, 0.82, 0.65);
  assert.equal(denied.state, 'FALSIFIED');

  const unknown = evaluateConstructiveState(0.4, 0.3, 0.65);
  assert.equal(unknown.state, 'OUTCOME_UNKNOWN');
  assert.equal(unknown.disjointValid, true);

  const contradiction = evaluateConstructiveState(0.9, 0.85, 0.65);
  assert.equal(contradiction.state, 'OUTCOME_UNKNOWN');
  assert.equal(contradiction.disjointValid, false);
});

test('Cauchy Flux conservation (ΔC≡0) and K-positivity barrier cone enforce invariants', () => {
  const balanced = verifyCauchyFluxConservation([50, 75], [100, 25], 0);
  assert.equal(balanced.conserved, true);
  assert.equal(balanced.residualDeltaC, 0);

  const leaked = verifyCauchyFluxConservation([50, 75], [100, 10], 0);
  assert.equal(leaked.conserved, false);
  assert.equal(leaked.residualDeltaC, 15);

  const inside = checkKPositivityBarrier(0.5, 0, 1);
  assert.equal(inside.safe, true);
  assert.equal(inside.normalizedHeadroom, 1);

  const outside = checkKPositivityBarrier(1.2, 0, 1);
  assert.equal(outside.safe, false);
  assert.equal(outside.clampedState, 1);
});

test('DRC-semigroup composer checks R(a) -> D(b) capability compatibility across pipelines', () => {
  const valid = composeDrcPipeline([
    {id: 'ingest', domain: ['input:raw'], range: ['data:clean', 'audit:ok']},
    {id: 'render', domain: ['data:clean'], range: ['frame:60fps']},
  ]);
  assert.equal(valid.composable, true);
  assert.deepEqual(valid.netRange, ['frame:60fps']);

  const broken = composeDrcPipeline([
    {id: 'ingest', domain: ['input:raw'], range: ['data:clean']},
    {id: 'deploy', domain: ['data:clean', 'sig:scitt'], range: ['prod:live']},
  ]);
  assert.equal(broken.composable, false);
  assert.deepEqual(broken.brokenEdge?.missingCapabilities, ['sig:scitt']);
});

test('Killing-Word detector finds shortest dead-state path within 4k²−3k bound and certifies complete FSMs', () => {
  const mortal = detectKillingWord(
    {
      S0: {a: 'S1', b: 'S0'},
      S1: {a: 'S0', b: 'DEAD'},
      DEAD: {},
    },
    'S0',
    'DEAD',
  );
  assert.equal(mortal.complete, false);
  assert.deepEqual(mortal.killingWord, ['a', 'b']);
  assert.equal(mortal.quadraticBound, 4 * 9 - 9);

  const immortal = detectKillingWord(
    {
      S0: {a: 'S1', b: 'S0'},
      S1: {a: 'S0', b: 'S1'},
    },
    'S0',
    'DEAD',
  );
  assert.equal(immortal.complete, true);
  assert.equal(immortal.killingWord, null);
});

test('Hopf multi-index compression and Catalytic XOR tape preserve exact invariants', () => {
  const hopf = compressGraphMultiIndex([2, 2, 0, 0, 0, 1]);
  assert.equal(hopf.nodeCount, 6);
  assert.equal(hopf.edgeCount, 5);
  assert.equal(hopf.monomialSignature, 'z_0^3 · z_1 · z_2^2');

  const tape = new Uint8Array([10, 20, 30, 40, 50, 255]);
  const copy = new Uint8Array(tape);
  const cat = runCatalyticXorCompute(tape, 0x3c);
  assert.equal(cat.restoredBitExact, true);
  assert.deepEqual(Array.from(tape), Array.from(copy));
});

test('built-in Math Slab self-check suite passes all 6 live proofs', () => {
  const suite = runMathSlabProofSuite();
  assert.equal(suite.length, 6);
  for (const item of suite) {
    assert.equal(item.passed, true, `Self-check ${item.id} failed: ${item.summary}`);
  }
});
