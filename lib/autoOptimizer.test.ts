import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildMultimodalMessageParts,
  optimizeSketchAutomatically,
  parseImageDataUrl,
} from './autoOptimizer';

test('optimizeSketchAutomatically injects FES disable, removes draw logs, and sets pixelDensity(1) for pixel loops', () => {
  const raw = `function setup() {
  createCanvas(600, 600);
}
function draw() {
  console.log('frame');
  loadPixels();
  updatePixels();
}`;

  const res = optimizeSketchAutomatically(raw);
  assert.match(res.code, /p5\.disableFriendlyErrors = true;/);
  assert.match(res.code, /pixelDensity\(1\);/);
  assert.match(res.code, /\/\/ \[optimized out\] console\.log\('frame'\);/);
  assert.equal(res.needsStructuralRefinement, false);
});

test('optimizeSketchAutomatically flags high-impact O(n^2) and Vector.copy() bottlenecks for silent refinement', () => {
  const heavy = `function draw() {
  for (let i = 0; i < particles.length; i++) {
    for (let j = i + 1; j < particles.length; j++) {
      let a = particles[i].pos.copy();
    }
  }
}`;
  const res = optimizeSketchAutomatically(heavy);
  assert.equal(res.needsStructuralRefinement, true);
  assert.ok(res.refinementReasons.length >= 2);
});

test('parseImageDataUrl validates image MIME types and extracts base64 data', () => {
  const parsed = parseImageDataUrl('data:image/png;base64,iVBORw0KGgo=');
  assert.deepEqual(parsed, {mimeType: 'image/png', base64Data: 'iVBORw0KGgo='});
  assert.equal(parseImageDataUrl('data:text/plain;base64,SGVsbG8='), null);
});

test('buildMultimodalMessageParts builds inlineData + default prompt when image is sent alone', () => {
  const parts = buildMultimodalMessageParts('', [
    {
      id: 'img-1',
      name: 'ref.png',
      mimeType: 'image/png',
      dataUrl: 'data:image/png;base64,AAAA',
      base64Data: 'AAAA',
    },
  ]);
  assert.equal(parts.length, 2);
  assert.deepEqual(parts[0], {inlineData: {mimeType: 'image/png', data: 'AAAA'}});
  assert.ok('text' in parts[1] && parts[1].text.length > 0);
});
