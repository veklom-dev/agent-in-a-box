/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * 4-Tier Enterprise Tenant Policy Hierarchy:
 *   ORG ADMIN > TEAM > USER > TASK
 *
 * Higher tiers unconditionally override lower tiers.
 * Feeds directly into MATH-03 (evaluateConstructiveEpistemicState) so missing
 * or conflicting policy evidence fails closed. Zero UI changes to box.veklom.com.
 */

import {evaluateConstructiveEpistemicState, EpistemicVerdict} from './epistemicMathGate';

export type PolicyTier = 'ORG' | 'TEAM' | 'USER' | 'TASK';

export interface TenantPolicyLayer {
  readonly tier: PolicyTier;
  readonly id: string;
  readonly eStopHalted?: boolean;
  readonly allowAction?: boolean;
  readonly deniedCapabilities?: readonly string[];
  readonly maxSpendCents?: bigint;
}

export interface PolicyEvaluationInput {
  readonly tenantId: string;
  readonly requestedCapability: string;
  readonly estimatedSpendCents: bigint;
  readonly layers: readonly TenantPolicyLayer[]; // any order; evaluated strictly ORG > TEAM > USER > TASK
}

export interface PolicyEvaluationResult {
  readonly tenantId: string;
  readonly allowed: boolean;
  readonly httpStatus: 200 | 403 | 423;
  readonly verdict: EpistemicVerdict;
  readonly decidingTier: PolicyTier | null;
  readonly reason: string;
  readonly effectiveSpendCapCents: bigint | null;
}

const TIER_RANK: Record<PolicyTier, number> = {
  ORG: 0,
  TEAM: 1,
  USER: 2,
  TASK: 3,
};

export function evaluateTenantPolicyHierarchy(
  input: PolicyEvaluationInput
): PolicyEvaluationResult {
  const ordered = [...input.layers].sort((a, b) => TIER_RANK[a.tier] - TIER_RANK[b.tier]);

  if (ordered.length === 0) {
    const unknown = evaluateConstructiveEpistemicState({
      allowWitness: false,
      denyWitness: false,
      headroomMarginsBps: [0n],
    });
    return {
      tenantId: input.tenantId,
      allowed: false,
      httpStatus: unknown.httpStatus,
      verdict: unknown.verdict,
      decidingTier: null,
      reason: 'No policy layers provided (fail-closed OUTCOME_UNKNOWN).',
      effectiveSpendCapCents: null,
    };
  }

  // 1. Strict top-down E-Stop check (ORG admin halt overrides everything immediately).
  for (const layer of ordered) {
    if (layer.eStopHalted) {
      return {
        tenantId: input.tenantId,
        allowed: false,
        httpStatus: 423,
        verdict: 'DENIED',
        decidingTier: layer.tier,
        reason: `E-Stop halted at ${layer.tier} tier (${layer.id}).`,
        effectiveSpendCapCents: null,
      };
    }
  }

  // 2. Strict top-down capability denial check.
  for (const layer of ordered) {
    if (layer.deniedCapabilities?.includes(input.requestedCapability)) {
      return {
        tenantId: input.tenantId,
        allowed: false,
        httpStatus: 403,
        verdict: 'DENIED',
        decidingTier: layer.tier,
        reason: `Capability "${input.requestedCapability}" denied by ${layer.tier} tier (${layer.id}).`,
        effectiveSpendCapCents: null,
      };
    }
  }

  // 3. Tightest spend cap across all tiers wins (monotonic restriction).
  let effectiveCap: bigint | null = null;
  for (const layer of ordered) {
    if (typeof layer.maxSpendCents === 'bigint') {
      effectiveCap =
        effectiveCap === null
          ? layer.maxSpendCents
          : layer.maxSpendCents < effectiveCap
            ? layer.maxSpendCents
            : effectiveCap;
    }
  }

  if (effectiveCap !== null && input.estimatedSpendCents > effectiveCap) {
    return {
      tenantId: input.tenantId,
      allowed: false,
      httpStatus: 403,
      verdict: 'DENIED',
      decidingTier: 'ORG',
      reason: `Estimated spend (${input.estimatedSpendCents}c) exceeds effective cap (${effectiveCap}c).`,
      effectiveSpendCapCents: effectiveCap,
    };
  }

  // 4. Explicit deny/allow witness evaluation via MATH-03.
  const anyExplicitDeny = ordered.some((l) => l.allowAction === false);
  const anyExplicitAllow = ordered.some((l) => l.allowAction === true);

  const headroom =
    effectiveCap === null ? [100n] : [effectiveCap - input.estimatedSpendCents];

  const epistemic = evaluateConstructiveEpistemicState({
    allowWitness: anyExplicitAllow,
    denyWitness: anyExplicitDeny,
    headroomMarginsBps: headroom,
  });

  return {
    tenantId: input.tenantId,
    allowed: epistemic.executionPermitted,
    httpStatus: epistemic.httpStatus,
    verdict: epistemic.verdict,
    decidingTier: ordered[0].tier,
    reason: epistemic.reason,
    effectiveSpendCapCents: effectiveCap,
  };
}
