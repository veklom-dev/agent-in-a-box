import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildWidgetEmbedSnippet,
  MAX_WIDGET_INSTANCES,
  VeklomWidgetPoolManager,
} from './veklomWidgetSdk';

test('VeklomWidgetPoolManager enforces 16-instance concurrency cap and monotonic epoch commands', () => {
  const pool = new VeklomWidgetPoolManager(MAX_WIDGET_INSTANCES);
  for (let i = 1; i <= MAX_WIDGET_INSTANCES; i++) {
    const r = pool.register({
      instanceId: `box-${i}`,
      cartridge: 'factory-floor-twin',
      grid: 'blueprint-steel',
      mode: 'watch',
      locale: 'en-CA',
    });
    assert.equal(r.accepted, true);
  }
  const overflow = pool.register({
    instanceId: 'box-17',
    cartridge: 'factory-floor-twin',
    grid: 'none',
    mode: 'watch',
    locale: 'en-CA',
  });
  assert.equal(overflow.accepted, false);
  assert.equal(pool.getActiveCount(), 16);

  assert.equal(pool.acceptEpochCommand('box-1', 5).httpStatus, 200);
  assert.equal(pool.acceptEpochCommand('box-1', 5).httpStatus, 423);
  assert.equal(pool.acceptEpochCommand('box-1', 4).httpStatus, 423);
  assert.equal(pool.unregister('box-16'), true);
  assert.equal(pool.getActiveCount(), 15);
});

test('buildWidgetEmbedSnippet produces clean <veklom-agent-box> embed tag', () => {
  const html = buildWidgetEmbedSnippet({
    origin: 'https://studio.veklom.example/',
    cartridge: 'factory-floor-twin',
    mode: 'watch',
    locale: 'fr-CA',
  });
  assert.ok(html.includes('src="https://studio.veklom.example/veklom-sdk.js"'));
  assert.ok(html.includes('cartridge="factory-floor-twin"'));
  assert.ok(html.includes('locale="fr-CA"'));
});
