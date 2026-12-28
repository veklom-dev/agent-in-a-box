import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildStandaloneHtmlBundle,
  PINNED_P5_CDN_URL,
  PRESET_SKETCH_GALLERY,
} from './exportBundle';
import {evaluateSketchGuardSpine} from './governanceGate';

test('buildStandaloneHtmlBundle outputs valid standalone HTML5 with pinned p5.js CDN and escaped script tags', () => {
  const sketch = `function setup() { createCanvas(400, 400); }
// edge case: </script><script>alert(1)</script>
function draw() { background(0); }`;
  const html = buildStandaloneHtmlBundle(sketch, {
    title: 'My <Sketch> "Test"',
    userImages: ['data:image/png;base64,AAAA'],
  });

  assert.match(html, /^<!doctype html>/i);
  assert.ok(html.includes(PINNED_P5_CDN_URL));
  assert.ok(html.includes('My &lt;Sketch&gt; &quot;Test&quot;'));
  assert.ok(!html.includes('</script><script>alert(1)'));
  assert.ok(html.includes('<\\/script>'));
  assert.match(html, /SCITT \/ RFC-8785 Export Digest: sha256:[a-f0-9]{16}/);
});

test('all 6 preset gallery sketches pass Glass-Box verification and start with VEKLOM Agent In A Box', () => {
  assert.equal(PRESET_SKETCH_GALLERY.length, 6);
  assert.equal(PRESET_SKETCH_GALLERY[0].id, 'veklom-agent-box');
  assert.equal(PRESET_SKETCH_GALLERY[1].id, 'veklom-tactical-mark');
  for (const preset of PRESET_SKETCH_GALLERY) {
    assert.ok(preset.prompt.length > 20);
    assert.ok(preset.code.includes('function setup()'));
    assert.ok(preset.code.includes('function draw()'));
    assert.ok(!preset.code.includes('strokeCap(BUTT)'), `Preset ${preset.id} must use valid p5.js strokeCap constants`);
    const verdict = evaluateSketchGuardSpine(preset.code, {cartridgeId: preset.id});
    assert.equal(verdict.allowed, true, `Preset ${preset.id} must pass Glass-Box gate`);
  }
});
