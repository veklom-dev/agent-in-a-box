/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Zero-dependency Stripe Checkout & Webhook verification module.
 * All secrets are read strictly from server-side environment variables:
 *   - STRIPE_SECRET_KEY
 *   - STRIPE_WEBHOOK_SECRET
 */

import crypto from 'node:crypto';

export type VeklomPlanTier = 'creator_pro' | 'pilot' | 'team' | 'business';

export interface StripePlanConfig {
  tier: VeklomPlanTier;
  productId: string;
  priceId: string;
  paymentLinkUrl: string;
}

export const STRIPE_WEBHOOK_TOLERANCE_SECONDS = 300;

export interface WebhookVerifyResult {
  valid: boolean;
  reason?: string;
  timestamp?: number;
}

/**
 * Verifies a raw Stripe webhook payload using the `Stripe-Signature` header
 * (t=<unix>,v1=<hmac_sha256_hex>) with constant-time comparison and replay window.
 */
export function verifyStripeWebhookSignature(
  rawBody: string,
  signatureHeader: string | undefined,
  webhookSecret: string,
  nowUnixSeconds: number = Math.floor(Date.now() / 1000),
  toleranceSeconds: number = STRIPE_WEBHOOK_TOLERANCE_SECONDS,
): WebhookVerifyResult {
  if (!webhookSecret) {
    return { valid: false, reason: 'MISSING_WEBHOOK_SECRET' };
  }
  if (!signatureHeader || typeof signatureHeader !== 'string') {
    return { valid: false, reason: 'MISSING_SIGNATURE_HEADER' };
  }

  let timestamp: number | undefined;
  const v1Sigs: string[] = [];

  for (const part of signatureHeader.split(',')) {
    const [k, v] = part.split('=').map((s) => s.trim());
    if (k === 't' && v) {
      const parsed = Number(v);
      if (Number.isInteger(parsed) && parsed > 0) timestamp = parsed;
    } else if (k === 'v1' && v) {
      v1Sigs.push(v);
    }
  }

  if (timestamp === undefined || v1Sigs.length === 0) {
    return { valid: false, reason: 'MALFORMED_SIGNATURE_HEADER' };
  }

  if (Math.abs(nowUnixSeconds - timestamp) > toleranceSeconds) {
    return { valid: false, reason: 'TIMESTAMP_OUT_OF_TOLERANCE', timestamp };
  }

  const signedPayload = `${timestamp}.${rawBody}`;
  const expectedHex = crypto
    .createHmac('sha256', webhookSecret)
    .update(signedPayload, 'utf8')
    .digest('hex');
  const expectedBuf = Buffer.from(expectedHex, 'hex');

  for (const candidate of v1Sigs) {
    if (!/^[0-9a-fA-F]+$/.test(candidate) || candidate.length !== expectedHex.length) {
      continue;
    }
    const candidateBuf = Buffer.from(candidate, 'hex');
    if (candidateBuf.length === expectedBuf.length && crypto.timingSafeEqual(candidateBuf, expectedBuf)) {
      return { valid: true, timestamp };
    }
  }

  return { valid: false, reason: 'SIGNATURE_MISMATCH', timestamp };
}

/**
 * Builds the exact URL-encoded form body for POST /v1/checkout/sessions.
 * Never embeds secret keys; pass the result with Authorization: Bearer ${STRIPE_SECRET_KEY}.
 */
export function buildCheckoutSessionParams(input: {
  priceId: string;
  mode: 'payment' | 'subscription';
  successUrl: string;
  cancelUrl: string;
  clientReferenceId?: string;
}): URLSearchParams {
  const params = new URLSearchParams();
  params.set('mode', input.mode);
  params.set('line_items[0][price]', input.priceId);
  params.set('line_items[0][quantity]', '1');
  params.set('success_url', input.successUrl);
  params.set('cancel_url', input.cancelUrl);
  if (input.clientReferenceId) {
    params.set('client_reference_id', input.clientReferenceId);
  }
  return params;
}
