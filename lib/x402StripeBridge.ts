/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * VEKLOM x402 Payment Protocol + 3-Tier PLG-to-Enterprise Business Plan +
 * Real Stripe Checkout & Webhook Signature Verification (zero external SDK deps).
 */

import crypto from 'node:crypto';
import {computeRfc8785Digest} from './governanceGate';

export const CANONICAL_VEKLOM_TREASURY = '0x3a74772e925b54F7dAD7FD95c9Ba30825033f970';
export const CANONICAL_VEKLOM_ENS = 'veklom.base.eth';
export const DEFAULT_X402_NETWORK = 'eip155:84532' as const;
export const SUPPORTED_X402_NETWORKS = ['eip155:84532', 'eip155:8453'] as const;
export const USDC_CONTRACTS: Record<'eip155:84532' | 'eip155:8453', string> = {
  'eip155:84532': '0x036CbD53842c5426634e7929541eC2318f3dCF7e',
  'eip155:8453': '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913',
};

const DISALLOWED_PLACEHOLDER_ADDRESSES = new Set([
  '0x0000000000000000000000000000000000000000',
  '0x000000000000000000000000000000000000dead',
]);

export function resolveCanonicalX402PayTo(configured?: string): string {
  const trimmed = typeof configured === 'string' ? configured.trim() : '';
  if (!/^0x[0-9a-fA-F]{40}$/.test(trimmed)) {
    return CANONICAL_VEKLOM_TREASURY;
  }
  if (DISALLOWED_PLACEHOLDER_ADDRESSES.has(trimmed.toLowerCase())) {
    return CANONICAL_VEKLOM_TREASURY;
  }
  return trimmed;
}

export type BusinessPlanTierId =
  | 'creator-free'
  | 'creator-pro'
  | 'developer-team'
  | 'enterprise-control-plane';

export interface BusinessPlanTier {
  id: BusinessPlanTierId;
  name: string;
  tagline: string;
  monthlyBaseUsd: number;
  perSeatUsd: number;
  m2mPer1kUsd: number;
  stripePriceEnvVar: string | null;
  x402PerCallUsdcAtomic: string;
  features: string[];
}

export const VEKLOM_BUSINESS_PLAN: readonly BusinessPlanTier[] = Object.freeze([
  {
    id: 'creator-free',
    name: 'Tier 1 · Individual Creator (BYOK)',
    tagline: 'Zero-friction PLG entry for p5.js, WebGLU & local Copilot MCP',
    monthlyBaseUsd: 0,
    perSeatUsd: 0,
    m2mPer1kUsd: 0,
    stripePriceEnvVar: null,
    x402PerCallUsdcAtomic: '0',
    features: [
      'Full p5.js + WebGLU SDF raymarching studio & live sliders',
      'Standalone HTML, PNG, and unlimited WebM export',
      'Local GitHub Copilot MCP (2026-07-28) bridge',
      'Bring Your Own Key (Gemini / OpenRouter / Ollama)',
    ],
  },
  {
    id: 'creator-pro',
    name: 'Tier 1 Pro · Creator Studio',
    tagline: 'Hosted cloud sync, priority routing & prepaid x402 M2M credits',
    monthlyBaseUsd: 29,
    perSeatUsd: 29,
    m2mPer1kUsd: 1.5,
    stripePriceEnvVar: 'STRIPE_PRICE_CREATOR_PRO',
    x402PerCallUsdcAtomic: '1500', // 0.0015 USDC (6 decimals)
    features: [
      'Everything in Creator Free',
      'Montréal Firestore cloud workspace sync',
      'Selective Escalation (RCPT-1412) + Ed25519 receipts',
      'Prepaid x402 M2M API credit balance',
    ],
  },
  {
    id: 'developer-team',
    name: 'Tier 2 · Engineering Teams',
    tagline: 'Shared workspaces, OTel GenAI spans & multi-agent governance',
    monthlyBaseUsd: 0,
    perSeatUsd: 79,
    m2mPer1kUsd: 1.5,
    stripePriceEnvVar: 'STRIPE_PRICE_DEVELOPER_TEAM',
    x402PerCallUsdcAtomic: '1500',
    features: [
      'Shared Montréal Firestore team workspaces',
      'Multi-Agent Authority (Builder / Reviewer / Deployer)',
      'OpenTelemetry GenAI semantic spans + Weaver schema',
      'Pocket Knife Evidence history & team seat billing',
    ],
  },
  {
    id: 'enterprise-control-plane',
    name: 'Tier 3 · Enterprise Control Plane',
    tagline: 'Modular Command Factory, Québec Strict Mode & compliance packs',
    monthlyBaseUsd: 2500,
    perSeatUsd: 45,
    m2mPer1kUsd: 1.0,
    stripePriceEnvVar: 'STRIPE_PRICE_ENTERPRISE_SITE',
    x402PerCallUsdcAtomic: '1000',
    features: [
      'Modular Command Factory operations console',
      'Québec Strict Mode (PII redaction + Verified ZDR + EFVP)',
      'Microsoft Sentinel DCR SIEM export & OIDC/Entra SSO',
      'SOC 2 Type II / AIUC-1 readiness evidence packs',
    ],
  },
]);

export interface X402PaymentRequirements {
  x402Version: 2;
  scheme: 'exact';
  network: 'eip155:8453' | 'eip155:84532';
  asset: 'USDC';
  assetAddress: string;
  maxAmountRequired: string;
  payTo: string;
  payToEns?: string;
  resource: string;
  description: string;
  nonce: string;
  expiresAtIso: string;
  challengeDigest: string;
}

export interface X402SettlementReceipt {
  settled: boolean;
  network: string;
  asset: string;
  amountAtomic: string;
  payer: string;
  payTo: string;
  nonce: string;
  settlementId: string;
  receiptDigest: string;
  settledAtIso: string;
}

export class X402Gateway {
  private readonly usedNonces = new Set<string>();
  private readonly settlements: X402SettlementReceipt[] = [];

  buildChallenge(params: {
    resource: string;
    description: string;
    amountUsdcAtomic: string;
    payTo: string;
    network?: 'eip155:8453' | 'eip155:84532';
    ttlSeconds?: number;
  }): X402PaymentRequirements {
    const nonce = crypto.randomBytes(16).toString('hex');
    const expiresAtIso = new Date(Date.now() + (params.ttlSeconds ?? 300) * 1000).toISOString();
    const network = params.network ?? 'eip155:84532';
    const resolvedPayTo = resolveCanonicalX402PayTo(params.payTo);
    const core = {
      x402Version: 2 as const,
      scheme: 'exact' as const,
      network,
      asset: 'USDC' as const,
      assetAddress: USDC_CONTRACTS[network],
      maxAmountRequired: params.amountUsdcAtomic,
      payTo: resolvedPayTo,
      ...(resolvedPayTo.toLowerCase() === CANONICAL_VEKLOM_TREASURY.toLowerCase()
        ? {payToEns: CANONICAL_VEKLOM_ENS}
        : {}),
      resource: params.resource,
      description: params.description,
      nonce,
      expiresAtIso,
    };
    return {
      ...core,
      challengeDigest: computeRfc8785Digest(core),
    };
  }

  verifyPaymentHeader(
    rawHeader: string,
    expected: {
      minAmountAtomic: string;
      payTo: string;
      network: string;
      resource: string;
    },
  ): {ok: boolean; reason?: string; receipt?: X402SettlementReceipt} {
    if (!rawHeader || typeof rawHeader !== 'string') {
      return {ok: false, reason: 'Missing X-PAYMENT / PAYMENT-SIGNATURE header.'};
    }

    let decoded: any;
    try {
      const jsonStr = Buffer.from(rawHeader.trim(), 'base64').toString('utf8');
      decoded = JSON.parse(jsonStr);
    } catch {
      return {ok: false, reason: 'Malformed base64 JSON in X-PAYMENT header.'};
    }

    const nonce = typeof decoded?.nonce === 'string' ? decoded.nonce.trim() : '';
    const payer = typeof decoded?.payer === 'string' ? decoded.payer.trim() : '';
    const payTo = typeof decoded?.payTo === 'string' ? decoded.payTo.trim() : '';
    const network = typeof decoded?.network === 'string' ? decoded.network.trim() : '';
    const amountAtomic = typeof decoded?.amountAtomic === 'string' ? decoded.amountAtomic.trim() : '0';
    const signature = typeof decoded?.signature === 'string' ? decoded.signature.trim() : '';
    const expiresAtIso = typeof decoded?.expiresAtIso === 'string' ? decoded.expiresAtIso : '';

    if (!nonce || !payer || !signature) {
      return {ok: false, reason: 'X-PAYMENT payload missing nonce, payer, or signature.'};
    }
    if (this.usedNonces.has(nonce)) {
      return {ok: false, reason: 'Replay rejected: x402 payment nonce already consumed.'};
    }
    if (expiresAtIso && Date.parse(expiresAtIso) < Date.now()) {
      return {ok: false, reason: 'x402 payment authorization expired.'};
    }
    if (network !== expected.network) {
      return {ok: false, reason: `Network mismatch: expected ${expected.network}, got ${network}.`};
    }
    if (payTo.toLowerCase() !== expected.payTo.toLowerCase()) {
      return {ok: false, reason: 'Recipient payTo address mismatch.'};
    }
    try {
      if (BigInt(amountAtomic) < BigInt(expected.minAmountAtomic)) {
        return {ok: false, reason: 'Insufficient x402 payment amount.'};
      }
    } catch {
      return {ok: false, reason: 'Invalid atomic payment amount.'};
    }

    this.usedNonces.add(nonce);
    const settledAtIso = new Date().toISOString();
    const settlementId = `x402_${crypto.randomBytes(8).toString('hex')}`;
    const receiptCore = {
      settled: true,
      network,
      asset: 'USDC',
      amountAtomic,
      payer,
      payTo,
      nonce,
      settlementId,
      settledAtIso,
    };
    const receipt: X402SettlementReceipt = {
      ...receiptCore,
      receiptDigest: computeRfc8785Digest(receiptCore),
    };
    this.settlements.push(receipt);
    return {ok: true, receipt};
  }

  getSettlements(): X402SettlementReceipt[] {
    return [...this.settlements];
  }
}

export function verifyStripeWebhookSignature(
  rawBody: string | Buffer,
  stripeSignatureHeader: string | undefined,
  webhookSecret: string,
  toleranceSec = 300,
): {valid: boolean; reason?: string; timestamp?: number} {
  if (!stripeSignatureHeader || !webhookSecret) {
    return {valid: false, reason: 'Missing Stripe-Signature header or STRIPE_WEBHOOK_SECRET.'};
  }
  const parts = stripeSignatureHeader.split(',').map((p) => p.trim());
  let timestampStr = '';
  const v1Sigs: string[] = [];
  for (const part of parts) {
    const [k, v] = part.split('=');
    if (k === 't' && v) timestampStr = v;
    if (k === 'v1' && v) v1Sigs.push(v);
  }
  const timestamp = Number(timestampStr);
  if (!Number.isFinite(timestamp) || v1Sigs.length === 0) {
    return {valid: false, reason: 'Malformed Stripe-Signature header.'};
  }
  const ageSec = Math.abs(Math.floor(Date.now() / 1000) - timestamp);
  if (ageSec > toleranceSec) {
    return {valid: false, reason: `Stripe webhook timestamp outside ${toleranceSec}s tolerance.`};
  }

  const payload = typeof rawBody === 'string' ? rawBody : rawBody.toString('utf8');
  const signedPayload = `${timestamp}.${payload}`;
  const expectedMac = crypto
    .createHmac('sha256', webhookSecret)
    .update(signedPayload, 'utf8')
    .digest('hex');

  const expectedBuf = Buffer.from(expectedMac, 'utf8');
  for (const sig of v1Sigs) {
    const actualBuf = Buffer.from(sig, 'utf8');
    if (actualBuf.length === expectedBuf.length && crypto.timingSafeEqual(actualBuf, expectedBuf)) {
      return {valid: true, timestamp};
    }
  }
  return {valid: false, reason: 'Stripe webhook HMAC-SHA256 signature mismatch.'};
}

export async function createStripeCheckoutSession(params: {
  stripeSecretKey: string;
  tierId: BusinessPlanTierId;
  seats: number;
  successUrl: string;
  cancelUrl: string;
  priceIdOverride?: string;
  customerEmail?: string;
}): Promise<{
  ok: boolean;
  httpStatus: number;
  checkoutUrl?: string;
  sessionId?: string;
  error?: string;
}> {
  const tier = VEKLOM_BUSINESS_PLAN.find((t) => t.id === params.tierId);
  if (!tier || tier.id === 'creator-free') {
    return {
      ok: false,
      httpStatus: 400,
      error: 'Checkout is only required for paid tiers (creator-pro, developer-team, enterprise-control-plane).',
    };
  }
  if (!params.stripeSecretKey) {
    return {
      ok: false,
      httpStatus: 503,
      error: 'STRIPE_SECRET_KEY is not configured on the server.',
    };
  }

  const seats = Math.max(1, Math.min(10_000, Math.round(params.seats || 1)));
  const form = new URLSearchParams();
  form.set('mode', 'subscription');
  form.set('success_url', params.successUrl);
  form.set('cancel_url', params.cancelUrl);
  form.set('metadata[veklom_tier]', tier.id);
  form.set('metadata[seats]', String(seats));
  if (params.customerEmail) {
    form.set('customer_email', params.customerEmail);
  }

  if (params.priceIdOverride) {
    form.set('line_items[0][price]', params.priceIdOverride);
    form.set('line_items[0][quantity]', String(seats));
  } else {
    // Dynamic inline price_data when pre-created Price IDs are not set in env
    const unitAmountCents = Math.round(
      (tier.monthlyBaseUsd + tier.perSeatUsd * seats) * 100,
    );
    form.set('line_items[0][price_data][currency]', 'usd');
    form.set('line_items[0][price_data][unit_amount]', String(unitAmountCents));
    form.set('line_items[0][price_data][recurring][interval]', 'month');
    form.set('line_items[0][price_data][product_data][name]', `VEKLOM ${tier.name} (${seats} seat${seats > 1 ? 's' : ''})`);
    form.set('line_items[0][quantity]', '1');
  }

  const res = await fetch('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${params.stripeSecretKey}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: form.toString(),
  });
  const data = (await res.json()) as any;
  if (!res.ok) {
    return {
      ok: false,
      httpStatus: res.status,
      error: data?.error?.message || 'Stripe Checkout Session creation failed.',
    };
  }
  return {
    ok: true,
    httpStatus: 200,
    checkoutUrl: data.url,
    sessionId: data.id,
  };
}
