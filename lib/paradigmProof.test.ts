import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AquiTemporalCache,
  BoundedAuditRingBuffer,
  compileWorkflowOnce,
  evaluateSurfaceSelectionGate,
  GrayscaleFrame,
  replayWorkflowZeroInference,
} from './paradigmProof';

function makePatternFrame(width: number, height: number, shiftY = 0, variant = 0): GrayscaleFrame {
  const pixels = new Uint8Array(width * height);
  for (let y = 0; y < height; y += 1) {
    const sy = y - shiftY;
    for (let x = 0; x < width; x += 1) {
      if (variant === 1) {
        pixels[y * width + x] = ((x * 7 + y * 13) % 256) >>> 0;
      } else if (sy >= 20 && sy < 44 && x >= 16 && x < 48) {
        pixels[y * width + x] = ((x + sy) % 2 === 0 ? 240 : 15);
      } else {
        pixels[y * width + x] = 20;
      }
    }
  }
  return {width, height, pixels};
}

test('R1 AQUI: static (>0.97 reuse), shifted (>0.94 translate), and replaced (rebuild)', () => {
  const cache = new AquiTemporalCache();
  const f0 = makePatternFrame(64, 64, 0, 0);
  const init = cache.update(f0);
  assert.equal(init.mode, 'replaced');
  assert.equal(init.rebuilt, true);

  const staticRes = cache.update(makePatternFrame(64, 64, 0, 0));
  assert.equal(staticRes.mode, 'static');
  assert.equal(staticRes.rebuilt, false);
  assert.ok(staticRes.similarity > 0.97);

  const shiftedRes = cache.update(makePatternFrame(64, 64, 8, 0));
  assert.equal(shiftedRes.mode, 'shifted');
  assert.equal(shiftedRes.rebuilt, false);
  assert.ok(shiftedRes.similarity > 0.94);

  const replacedRes = cache.update(makePatternFrame(64, 64, 0, 1));
  assert.equal(replacedRes.mode, 'replaced');
  assert.equal(replacedRes.rebuilt, true);
});

test('R2 Zero-Inference Replay: compiles once and replays with 0 LLM calls and 0 tokens', async () => {
  const wf = await compileWorkflowOnce({timeoutMs: 800});
  assert.ok(wf.steps.length >= 1);
  for (let i = 0; i < 10; i += 1) {
    const r = replayWorkflowZeroInference(wf, () => 'win-studio-main');
    assert.equal(r.ok, true);
    assert.equal(r.llmCalls, 0);
    assert.equal(r.tokensUsed, 0);
    assert.equal(r.stepsExecuted, wf.steps.length);
  }
});

test('R3 TOCTOU Surface-Selection Gate: blocks window swap with HTTP 423 and allows match', () => {
  const ok = evaluateSurfaceSelectionGate({
    snapshotWindowId: 'win-studio-main',
    liveCompositorWindowId: 'win-studio-main',
    x: 320,
    y: 240,
  });
  assert.equal(ok.allowed, true);
  assert.equal(ok.httpStatus, 200);
  assert.equal(ok.decision, 'VERIFIED');

  const swap = evaluateSurfaceSelectionGate({
    snapshotWindowId: 'win-studio-main',
    liveCompositorWindowId: 'win-bank-transfer',
    x: 320,
    y: 240,
  });
  assert.equal(swap.allowed, false);
  assert.equal(swap.httpStatus, 423);
  assert.equal(swap.decision, 'DENIED');

  const missing = evaluateSurfaceSelectionGate({
    snapshotWindowId: 'win-studio-main',
    liveCompositorWindowId: null,
    x: 320,
    y: 240,
  });
  assert.equal(missing.allowed, false);
  assert.equal(missing.httpStatus, 403);
  assert.equal(missing.decision, 'OUTCOME_UNKNOWN');
});

test('R4 Ring-Buffer: enforces hard memory cap, backpressure at 90%, and exact drop counts', () => {
  assert.throws(() => new BoundedAuditRingBuffer(1024, 100), /exceeds hard memory cap/);

  const rb = new BoundedAuditRingBuffer(10, 1024);
  let sawBackpressure = false;
  let dropped = 0;
  for (let i = 0; i < 15; i += 1) {
    const res = rb.push(i);
    if (res.backpressure) sawBackpressure = true;
    if (!res.accepted) dropped += 1;
  }
  const s = rb.stats();
  assert.equal(sawBackpressure, true);
  assert.equal(dropped, 5);
  assert.equal(s.enqueued, 10);
  assert.equal(s.dropped, 5);
  assert.equal(rb.drain(4), 4);
  assert.equal(rb.stats().drained, 4);
});
