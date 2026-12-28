import test from 'node:test';
import assert from 'node:assert/strict';
import {evaluateSketchGuardSpine} from './governanceGate';
import {getCartridgeById, POCKET_KNIFE_CARTRIDGES} from './cartridges';

test('all built-in Pocket-Knife cartridges pass the deterministic Glass-Box gate fail-closed', () => {
  assert.ok(POCKET_KNIFE_CARTRIDGES.length >= 6);
  for (const cartridge of POCKET_KNIFE_CARTRIDGES) {
    const verdict = evaluateSketchGuardSpine(cartridge.code, {
      cartridgeId: cartridge.id,
    });
    assert.equal(
      verdict.allowed,
      true,
      `Cartridge ${cartridge.id} should pass Glass-Box gate, got ${verdict.ruleId}: ${verdict.plainEnglishReason}`,
    );
    assert.equal(verdict.decision, 'ALLOW');
    assert.match(cartridge.rfc8785Digest, /^sha256:[a-f0-9]{16}$/);
    assert.match(cartridge.parityHash, /^parity:sha256:[a-f0-9]{16}$/);
  }
});

test('getCartridgeById retrieves known cartridges and returns undefined for unknown IDs', () => {
  const telemetry = getCartridgeById('telemetry-live');
  assert.ok(telemetry);
  assert.equal(telemetry.category, 'Telemetry');
  assert.equal(getCartridgeById('nonexistent'), undefined);
});
