import test from 'node:test';
import assert from 'node:assert/strict';
import {
  makeRational,
  fareyMediant,
  compareRational,
  sternBrocotPath,
  evaluateConstructiveEpistemicState,
  evaluateGateEpistemicBoundary,
  verifyCauchyFluxConservation,
  verifyKPositivityBarrier,
  serializeEpistemicState,
  restoreEpistemicState,
} from './epistemicMathGate';

test('MATH-03: allows execution only with explicit allow witness and non-negative headroom', () => {
  const res = evaluateConstructiveEpistemicState({
    allowWitness: true,
    denyWitness: false,
    headroomMarginsBps: [250n, 100n, 500n],
  });
  assert.equal(res.verdict, 'VERIFIED');
  assert.equal(res.httpStatus, 200);
  assert.equal(res.executionPermitted, true);
  assert.equal(res.safetyModulusBps, 100n);
  assert.equal(res.disjointnessViolation, false);
});

test('MATH-03: missing evidence stays OUTCOME_UNKNOWN and fails closed', () => {
  const res = evaluateConstructiveEpistemicState({
    allowWitness: false,
    denyWitness: false,
    headroomMarginsBps: [100n],
  });
  assert.equal(res.verdict, 'OUTCOME_UNKNOWN');
  assert.equal(res.httpStatus, 403);
  assert.equal(res.executionPermitted, false);
});

test('MATH-03: contradictory evidence fails closed with disjointnessViolation=true', () => {
  const res = evaluateConstructiveEpistemicState({
    allowWitness: true,
    denyWitness: true,
    headroomMarginsBps: [100n],
  });
  assert.equal(res.verdict, 'DENIED');
  assert.equal(res.httpStatus, 403);
  assert.equal(res.executionPermitted, false);
  assert.equal(res.disjointnessViolation, true);
});

test('MATH-03: negative safety modulus denies execution even when allowWitness=true', () => {
  const res = evaluateConstructiveEpistemicState({
    allowWitness: true,
    denyWitness: false,
    headroomMarginsBps: [100n, -1n],
  });
  assert.equal(res.verdict, 'DENIED');
  assert.equal(res.httpStatus, 403);
  assert.equal(res.executionPermitted, false);
  assert.equal(res.safetyModulusBps, -1n);
});

test('MATH-03: Plane-2 GateDecision adapter blocks ESCALATE, null, BLOCK, HALT, and E-Stop', () => {
  assert.equal(
    evaluateGateEpistemicBoundary({ gateDecision: 'ALLOW' }).verdict,
    'VERIFIED'
  );
  assert.equal(
    evaluateGateEpistemicBoundary({ gateDecision: 'ALLOW', eStopHalted: true }).verdict,
    'DENIED'
  );
  assert.equal(
    evaluateGateEpistemicBoundary({ gateDecision: 'BLOCK' }).verdict,
    'DENIED'
  );
  assert.equal(
    evaluateGateEpistemicBoundary({ gateDecision: 'HALT' }).verdict,
    'DENIED'
  );
  assert.equal(
    evaluateGateEpistemicBoundary({ gateDecision: 'ESCALATE' }).verdict,
    'OUTCOME_UNKNOWN'
  );
  assert.equal(
    evaluateGateEpistemicBoundary({ gateDecision: null }).verdict,
    'OUTCOME_UNKNOWN'
  );
});

test('MATH-03: restart serialization preserves verdicts and rejects tampered records', () => {
  const allowed = evaluateConstructiveEpistemicState({
    allowWitness: true,
    denyWitness: false,
    headroomMarginsBps: [42n],
  });
  const roundTrip = restoreEpistemicState(
    JSON.parse(JSON.stringify(serializeEpistemicState(allowed)))
  );
  assert.equal(roundTrip.verdict, 'VERIFIED');
  assert.equal(roundTrip.executionPermitted, true);
  assert.equal(roundTrip.safetyModulusBps, 42n);

  const tampered = {
    ...serializeEpistemicState(
      evaluateConstructiveEpistemicState({
        allowWitness: false,
        denyWitness: false,
        headroomMarginsBps: [10n],
      })
    ),
    verdict: 'VERIFIED' as const,
    executionPermitted: true,
  };
  const restoredTampered = restoreEpistemicState(tampered);
  assert.equal(restoredTampered.verdict, 'DENIED');
  assert.equal(restoredTampered.executionPermitted, false);
});

test('MATH-01: Farey mediant strictly lies between distinct positive rationals', () => {
  const a = makeRational(1n, 3n);
  const b = makeRational(1n, 2n);
  const m = fareyMediant(a, b);
  assert.equal(m.num, 2n);
  assert.equal(m.den, 5n);
  assert.equal(compareRational(a, m), -1);
  assert.equal(compareRational(m, b), -1);
  assert.equal(sternBrocotPath(m), 'LLR');
});

test('MATH-04: Cauchy flux conservation and K-positivity barrier checks', () => {
  const okFlux = verifyCauchyFluxConservation({
    inflowsCents: [100n, 50n],
    outflowsCents: [120n],
    interiorDeltaCents: 30n,
  });
  assert.equal(okFlux.conserved, true);
  assert.equal(okFlux.netFluxLeakageCents, 0n);

  const badFlux = verifyCauchyFluxConservation({
    inflowsCents: [100n],
    outflowsCents: [101n],
    interiorDeltaCents: 0n,
  });
  assert.equal(badFlux.conserved, false);
  assert.equal(badFlux.netFluxLeakageCents, -1n);

  const barrierOk = verifyKPositivityBarrier([100n, 200n], [-50n, 10n]);
  assert.equal(barrierOk.preserved, true);
  assert.equal(barrierOk.violatedIndex, null);

  const barrierFail = verifyKPositivityBarrier([100n, 20n], [-50n, -21n]);
  assert.equal(barrierFail.preserved, false);
  assert.equal(barrierFail.violatedIndex, 1);
});

test('MATH-03 property test: 1,000 deterministic randomized trials never permit without allowWitness', () => {
  let seed = 0x51a7c3d9 >>> 0;
  const nextRand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed;
  };
  for (let i = 0; i < 1000; i += 1) {
    const allowWitness = (nextRand() & 1) === 1;
    const denyWitness = (nextRand() & 1) === 1;
    const margin = BigInt((nextRand() % 2001) - 1000);
    const out = evaluateConstructiveEpistemicState({
      allowWitness,
      denyWitness,
      headroomMarginsBps: [margin],
    });
    if (out.executionPermitted) {
      assert.equal(allowWitness, true);
      assert.equal(denyWitness, false);
      assert.equal(margin >= 0n, true);
      assert.equal(out.verdict, 'VERIFIED');
    } else {
      assert.equal(out.httpStatus, 403);
    }
  }
});
