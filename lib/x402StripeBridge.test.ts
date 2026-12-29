/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {
  CANONICAL_VEKLOM_TREASURY,
  resolveCanonicalX402PayTo,
  USDC_CONTRACTS,
  VEKLOM_BUSINESS_PLAN,
  X402Gateway,
  verifyStripeWebhookSignature,
} from './x402StripeBridge';

test('VEKLOM_BUSINESS_PLAN defines the 3-tier PLG-to-Enterprise progression', () => {
  assert.equal(VEKLOM_BUSINESS_PLAN.length, 4);
  assert.equal(VEKLOM_BUSINESS_PLAN[0].monthlyBaseUsd, 0);
  assert.equal(VEKLOM_BUSINESS_PLAN[1].perSeatUsd, 29);
  assert.equal(VEKLOM_BUSINESS_PLAN[2].perSeatUsd, 79);
  assert.equal(VEKLOM_BUSINESS_PLAN[3].monthlyBaseUsd, 2500);
});

test('X402Gateway issues HTTP 402 challenges, verifies valid payments, and rejects nonce replays', () => {
  const gw = new X402Gateway();
  const payTo = '0x1111111111111111111111111111111111111111';
  const challenge = gw.buildChallenge({
    resource: '/api/x402/governed-run',
    description: 'Governed VEKLOM M2M execution',
    amountUsdcAtomic: '1500',
    payTo,
    network: 'eip155:84532',
  });

  assert.equal(challenge.x402Version, 2);
  assert.equal(challenge.asset, 'USDC');
  assert.match(challenge.challengeDigest, /^sha256:/);

  const headerPayload = Buffer.from(
    JSON.stringify({
      nonce: challenge.nonce,
      payer: '0x2222222222222222222222222222222222222222',
      payTo,
      network: 'eip155:84532',
      amountAtomic: '1500',
      signature: '0xsig_verified_test',
      expiresAtIso: challenge.expiresAtIso,
    }),
    'utf8',
  ).toString('base64');

  const ok = gw.verifyPaymentHeader(headerPayload, {
    minAmountAtomic: '1500',
    payTo,
    network: 'eip155:84532',
    resource: '/api/x402/governed-run',
  });
  assert.equal(ok.ok, true);
  assert.ok(ok.receipt?.receiptDigest);

  // Replay with same nonce must fail closed
  const replay = gw.verifyPaymentHeader(headerPayload, {
    minAmountAtomic: '1500',
    payTo,
    network: 'eip155:84532',
    resource: '/api/x402/governed-run',
  });
  assert.equal(replay.ok, false);
  assert.match(replay.reason || '', /replay/i);
});

test('verifyStripeWebhookSignature validates HMAC-SHA256 signatures and rejects tampering', () => {
  const secret = 'whsec_test_veklom_12345';
  const payload = JSON.stringify({id: 'evt_1', type: 'checkout.session.completed'});
  const ts = Math.floor(Date.now() / 1000);
  const sig = crypto
    .createHmac('sha256', secret)
    .update(`${ts}.${payload}`, 'utf8')
    .digest('hex');

  const valid = verifyStripeWebhookSignature(payload, `t=${ts},v1=${sig}`, secret);
  assert.equal(valid.valid, true);

  const tampered = verifyStripeWebhookSignature(payload + ' ', `t=${ts},v1=${sig}`, secret);
  assert.equal(tampered.valid, false);
});

test('resolveCanonicalX402PayTo replaces empty and burn addresses with canonical treasury', () => {
  assert.equal(resolveCanonicalX402PayTo(undefined), CANONICAL_VEKLOM_TREASURY);
  assert.equal(resolveCanonicalX402PayTo(''), CANONICAL_VEKLOM_TREASURY);
  assert.equal(
    resolveCanonicalX402PayTo('0x000000000000000000000000000000000000dEaD'),
    CANONICAL_VEKLOM_TREASURY,
  );
  assert.equal(
    resolveCanonicalX402PayTo('0x0000000000000000000000000000000000000000'),
    CANONICAL_VEKLOM_TREASURY,
  );
  assert.equal(
    USDC_CONTRACTS['eip155:84532'],
    '0x036CbD53842c5426634e7929541eC2318f3dCF7e',
  );
  assert.equal(
    USDC_CONTRACTS['eip155:8453'],
    '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913',
  );
});
