import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCommercialQuote,
  resolveScopedWebMcpTools,
  runFiveStepGovernedDemo,
  validateWhiteLabelConfig,
} from './m2mEconomy';

test('resolveScopedWebMcpTools enforces least-privilege JIT tool leasing and revokes mutating tools on E-Stop', () => {
  const obs = resolveScopedWebMcpTools('observer');
  assert.equal(obs.requestedScope, 'observer');
  assert.equal(obs.grantedToolCount, 2);
  assert.ok(obs.tools.every((t) => !t.mutating));

  const op = resolveScopedWebMcpTools('operator');
  assert.ok(op.tools.some((t) => t.name === 'veklom.submit_epoch_command'));

  const opHalted = resolveScopedWebMcpTools('operator', {eStopHalted: true});
  assert.equal(
    opHalted.tools.some((t) => t.name === 'veklom.submit_epoch_command'),
    false,
  );

  const fallback = resolveScopedWebMcpTools('unknown-untrusted-scope');
  assert.equal(fallback.requestedScope, 'observer');
});

test('calculateCommercialQuote computes deterministic payment rail fees, marketplace creator splits, and voluntary LGPL-2.1 p5.js pledge', () => {
  const ent = calculateCommercialQuote({
    tier: 'enterprise-site',
    seats: 20,
    p5SustainabilityPledgePct: 2,
  });
  assert.equal(ent.monthlyGrossUsd, 3400);
  assert.equal(ent.p5LegalRoyaltyRequiredUsd, 0);
  assert.ok(ent.p5FoundationVoluntaryPledgeUsd > 0);
  assert.ok(ent.veklomNetRevenueUsd > 3000);

  const market = calculateCommercialQuote({
    tier: 'marketplace-cartridge',
    cartridgeGrossUsd: 1000,
    p5SustainabilityPledgePct: 1.5,
  });
  assert.equal(market.creatorPayoutUsd, 750);
  assert.equal(market.p5LegalRoyaltyRequiredUsd, 0);
});

test('validateWhiteLabelConfig blocks tenants from disabling non-waivable VEKLOM safety or LGPL invariants', () => {
  const bad = validateWhiteLabelConfig({
    tenantId: 'acme-corp',
    brandName: 'Acme Spatial AI',
    accentHex: '#22D3EE',
    enforcePlane2Gate: false,
    enforceEpochEStop: false,
    preserveP5LgplAttribution: false,
  });
  assert.equal(bad.valid, false);
  assert.equal(bad.violations.length, 3);
  assert.equal(bad.normalized.enforcePlane2Gate, true);
  assert.equal(bad.normalized.enforceEpochEStop, true);

  const good = validateWhiteLabelConfig({
    tenantId: 'northstar-grid',
    brandName: 'NorthStar Grid Control',
    accentHex: '#0EA5E9',
    defaultLocale: 'fr-CA',
    defaultPresentationLevel: 'simple',
    allowExternalTelemetry: true,
    enforcePlane2Gate: true,
    enforceEpochEStop: true,
    preserveP5LgplAttribution: true,
  });
  assert.equal(good.valid, true);
  assert.equal(good.normalized.defaultLocale, 'fr-CA');
});

test('runFiveStepGovernedDemo proves benign allow, independent math checks, and unauthorized HTTP 403/423 rejection', () => {
  const demo = runFiveStepGovernedDemo();
  assert.equal(demo.allAssertionsPassed, true);
  assert.equal(demo.steps.length, 6);
  assert.equal(demo.steps[2].httpStatus, 200);
  assert.equal(demo.steps[5].httpStatus, 403);
  assert.ok(demo.steps[5].evidence.includes('HALT'));
  assert.ok(demo.bundleDigest.startsWith('sha256:'));
});
