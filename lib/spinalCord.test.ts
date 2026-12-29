import test from 'node:test';
import assert from 'node:assert/strict';
import {
  kineticProofreadAction,
  MyelinatedPathwayCache,
  subsumptionArbitrate,
  verifyEfferenceCopy,
} from './spinalCord';

const COPY = {
  actionId: 'click-submit-1',
  expectedWindowId: 'win-studio-main',
  expectedDx: 0,
  expectedDy: 8,
  maxShiftTolerancePx: 2,
};

test('Efference Copy: cancels predicted shift (200) and startle-halts on swap or drift (423)', () => {
  const ok = verifyEfferenceCopy(COPY, {
    liveWindowId: 'win-studio-main',
    observedDx: 0,
    observedDy: 9,
    x: 100,
    y: 200,
  });
  assert.equal(ok.status, 'CANCELLED_AS_PREDICTED');
  assert.equal(ok.httpStatus, 200);
  assert.equal(ok.allowed, true);

  const swapped = verifyEfferenceCopy(COPY, {
    liveWindowId: 'win-bank-transfer',
    observedDx: 0,
    observedDy: 8,
    x: 100,
    y: 200,
  });
  assert.equal(swapped.status, 'STARTLE_REFLEX_423');
  assert.equal(swapped.httpStatus, 423);
  assert.equal(swapped.allowed, false);

  const drifted = verifyEfferenceCopy(COPY, {
    liveWindowId: 'win-studio-main',
    observedDx: 0,
    observedDy: 40,
    x: 100,
    y: 200,
  });
  assert.equal(drifted.status, 'STARTLE_REFLEX_423');
  assert.equal(drifted.httpStatus, 423);
});

test('Myelination: promotes after 2 clean runs (0 LLM calls) and demyelinates on hijack', () => {
  const cache = new MyelinatedPathwayCache(2);
  const ok = verifyEfferenceCopy(COPY, {
    liveWindowId: 'win-studio-main',
    observedDx: 0,
    observedDy: 8,
    x: 10,
    y: 10,
  });
  const bad = verifyEfferenceCopy(COPY, {
    liveWindowId: 'win-hijack',
    observedDx: 0,
    observedDy: 8,
    x: 10,
    y: 10,
  });

  const r1 = cache.record('flow-1', ok);
  assert.equal(r1.state.myelinated, false);
  assert.equal(r1.llmCalls, 1);

  const r2 = cache.record('flow-1', ok);
  assert.equal(r2.state.myelinated, true);
  assert.equal(r2.llmCalls, 1); // promoted on this run

  const r3 = cache.record('flow-1', ok);
  assert.equal(r3.state.myelinated, true);
  assert.equal(r3.llmCalls, 0);
  assert.equal(r3.tokensUsed, 0);

  // Hijack immediately demyelinates
  const r4 = cache.record('flow-1', bad);
  assert.equal(r4.state.myelinated, false);
  assert.equal(r4.state.demyelinations, 1);
});

test('Subsumption: reflex layer unconditionally overrides LLM proposal on E-Stop or mismatch', () => {
  const ok = verifyEfferenceCopy(COPY, {
    liveWindowId: 'win-studio-main',
    observedDx: 0,
    observedDy: 8,
    x: 10,
    y: 10,
  });
  const estop = subsumptionArbitrate({
    llmProposedAction: 'CLICK',
    eStopActive: true,
    efference: ok,
  });
  assert.equal(estop.finalAction, 'SUPPRESSED');
  assert.equal(estop.winner, 'reflex');
  assert.equal(estop.httpStatus, 423);
});

test('Hopfield Kinetic Proofreading: blocks swap occurring between TOC and TOU', () => {
  const good = {liveWindowId: 'win-studio-main', observedDx: 0, observedDy: 8, x: 10, y: 10};
  const swapped = {liveWindowId: 'win-bank', observedDx: 0, observedDy: 8, x: 10, y: 10};

  const caught = kineticProofreadAction({copy: COPY, tocSensory: good, touSensory: swapped});
  assert.equal(caught.committed, false);
  assert.equal(caught.stageBlocked, 'TOU');
  assert.equal(caught.httpStatus, 423);

  const clean = kineticProofreadAction({copy: COPY, tocSensory: good, touSensory: good});
  assert.equal(clean.committed, true);
  assert.equal(clean.stageBlocked, null);
  assert.equal(clean.httpStatus, 200);
});
