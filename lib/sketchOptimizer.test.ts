import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeSketchPerformance,
  applySafeOptimizations,
  BENCHMARK_SKETCHES,
  parseSketchParameters,
  updateSketchParameter,
} from './sketchOptimizer';

test('detects O(n^2) nested loops, Vector.copy(), console.log in draw(), and missing FES', () => {
  const slowSketch = `
function setup() {
  createCanvas(400, 400);
}
function draw() {
  console.log(frameRate());
  for (let i = 0; i < particles.length; i++) {
    for (let j = i + 1; j < particles.length; j++) {
      let p1 = particles[i].pos.copy();
      let r = random(0, 10);
    }
  }
}`;
  const res = analyzeSketchPerformance(slowSketch);
  assert.equal(res.estimatedComplexity, 'O(n²)');
  assert.equal(res.hasFesDisabled, false);
  assert.equal(res.hasNestedLoop, true);

  const ids = new Set(res.diagnostics.map((d) => d.id));
  assert.ok(ids.has('disable-fes'));
  assert.ok(ids.has('nested-loop-on2'));
  assert.ok(ids.has('vector-copy-in-loop'));
  assert.ok(ids.has('console-in-draw'));
  assert.ok(ids.has('native-js-math'));
});

test('applySafeOptimizations disables FES and comments out draw() logging', () => {
  const code = `function draw() {\n  console.log('tick');\n  background(0);\n}`;
  const {code: fixed, changes} = applySafeOptimizations(code);

  assert.match(fixed, /p5\.disableFriendlyErrors = true;/);
  assert.match(fixed, /\/\/ \[optimized out\] console\.log\('tick'\);/);
  assert.equal(changes.length, 2);

  const afterAnalysis = analyzeSketchPerformance(fixed);
  assert.equal(afterAnalysis.hasFesDisabled, true);
  assert.equal(
    afterAnalysis.diagnostics.some((d) => d.id === 'console-in-draw'),
    false,
  );
});

test('parses top-level numeric parameters and updates them cleanly', () => {
  const code = `p5.disableFriendlyErrors = true;\nlet numParticles = 500;\nconst flowSpeed = 2.5;\nfunction setup() {\n  let innerVal = 99;\n}`;
  const params = parseSketchParameters(code);
  assert.equal(params.length, 2);
  assert.equal(params[0].name, 'numParticles');
  assert.equal(params[0].value, 500);
  assert.equal(params[1].name, 'flowSpeed');
  assert.equal(params[1].value, 2.5);

  const updated = updateSketchParameter(code, 'numParticles', 250);
  assert.match(updated, /let numParticles = 250;/);
  assert.match(updated, /let innerVal = 99;/);
});

test('benchmark sketches include unoptimized baseline and optimized spatial grid', () => {
  const slow = BENCHMARK_SKETCHES.find((s) => s.id === 'particles-on2-slow');
  const fast = BENCHMARK_SKETCHES.find((s) => s.id === 'particles-spatial-fast');
  assert.ok(slow && fast);
  assert.equal(analyzeSketchPerformance(slow.code).estimatedComplexity, 'O(n²)');
  const fastAnalysis = analyzeSketchPerformance(fast.code);
  assert.equal(fastAnalysis.hasFesDisabled, true);
  assert.equal(fastAnalysis.estimatedComplexity, 'O(n)');
  assert.equal(fastAnalysis.diagnostics.length, 0);
});
