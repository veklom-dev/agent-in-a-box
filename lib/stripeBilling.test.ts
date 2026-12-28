import crypto from 'node:crypto';
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCheckoutSessionParams,
  verifyStripeWebhookSignature,
} from './stripeBilling';

const TEST_SECRET = 'whsec_test_unit_verification_secret_12345';

function sign(rawBody: string, secret: string, timestamp: number): string {
  const mac = crypto
    .createHmac('sha256', secret)
    .update(`${timestamp}.${rawBody}`, 'utf8')
    .digest('hex');
  return `t=${timestamp},v1=${mac}`;
}

test('stripeBilling: accepts valid webhook signature within tolerance window', () => {
  const body = JSON.stringify({ id: 'evt_test_1', type: 'checkout.session.completed' });
  const now = 1_798_000_000;
  const sig = sign(body, TEST_SECRET, now - 10);
  const res = verifyStripeWebhookSignature(body, sig, TEST_SECRET, now);
  assert.equal(res.valid, true);
  assert.equal(res.timestamp, now - 10);
});

test('stripeBilling: rejects tampered body, wrong secret, missing header, and stale replay', () => {
  const body = JSON.stringify({ id: 'evt_test_2', type: 'invoice.paid' });
  const now = 1_798_000_000;
  const sig = sign(body, TEST_SECRET, now);

  assert.equal(verifyStripeWebhookSignature(`${body} `, sig, TEST_SECRET, now).reason, 'SIGNATURE_MISMATCH');
  assert.equal(verifyStripeWebhookSignature(body, sig, 'whsec_wrong', now).reason, 'SIGNATURE_MISMATCH');
  assert.equal(verifyStripeWebhookSignature(body, undefined, TEST_SECRET, now).reason, 'MISSING_SIGNATURE_HEADER');
  assert.equal(
    verifyStripeWebhookSignature(body, sign(body, TEST_SECRET, now - 301), TEST_SECRET, now).reason,
    'TIMESTAMP_OUT_OF_TOLERANCE',
  );
});

test('stripeBilling: builds checkout session form params cleanly', () => {
  const params = buildCheckoutSessionParams({
    priceId: 'price_test_123',
    mode: 'subscription',
    successUrl: 'https://main.veklom-agent-in-a-box.pages.dev/?checkout=ok',
    cancelUrl: 'https://main.veklom-agent-in-a-box.pages.dev/?checkout=cancel',
    clientReferenceId: 'VEKLOM-UNIFIED-SESSION-001',
  });
  assert.equal(params.get('mode'), 'subscription');
  assert.equal(params.get('line_items[0][price]'), 'price_test_123');
  assert.equal(params.get('line_items[0][quantity]'), '1');
  assert.equal(params.get('client_reference_id'), 'VEKLOM-UNIFIED-SESSION-001');
});
