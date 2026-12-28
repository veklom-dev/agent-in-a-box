/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Inline Authority Policy Evaluator (Cedar-style default-deny, forbid-overrides-permit)
 * paired with typed content/routing directives (OPA-style).
 * Pure, zero-dependency, fail-closed, evaluated strictly on the backend control plane.
 */

export type PolicyDecision = 'allow' | 'policy_refusal' | 'execution_error';

export interface PolicyActor {
  agentId: string;
  delegatingUserId: string;
  role: 'creator' | 'operator' | 'admin' | 'anonymous';
}

export interface PolicyRequest {
  action:
    | 'session:create'
    | 'session:control'
    | 'session:verify'
    | 'session:improve'
    | 'workspace:freeze'
    | 'epoch:command';
  sessionId: string;
  actor: PolicyActor;
  /** Optional numeric bounds for inline invariant checks */
  foldDepth?: number;
  estimatedTokens?: number;
  quebecStrictMode?: boolean;
  targetRegion?: string;
}

export interface PolicyVerdict {
  decision: PolicyDecision;
  allowed: boolean;
  policyBundleVersion: string;
  decidingPolicyId: string;
  reason: string;
  redactions: string[];
  routeTarget: 'montreal-vertex' | 'local-ollama' | 'verified-zdr' | 'denied';
  inputDigest: string;
}

export const POLICY_BUNDLE_VERSION = 'veklom-cedar-opa-2026-12-27.v1';
export const MAX_FOLD_DEPTH = 8;
export const MAX_TOKENS_PER_CALL = 32_000;

function fnv1aHex(str: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return `fnv1a:${(h >>> 0).toString(16).padStart(8, '0')}`;
}

/**
 * Evaluates authorization (default-deny, any matching forbid overrides permit)
 * and content/routing rules (Québec Strict Mode, fold-depth cap, token budget).
 */
export function evaluateInlineAuthority(req: PolicyRequest): PolicyVerdict {
  const inputDigest = fnv1aHex(
    `${req.action}|${req.sessionId}|${req.actor.agentId}|${req.actor.role}|${req.foldDepth ?? ''}|${req.estimatedTokens ?? ''}`,
  );

  // FORBID rules (always override any permit)
  if (!req.sessionId || req.sessionId.trim().length === 0) {
    return {
      decision: 'policy_refusal',
      allowed: false,
      policyBundleVersion: POLICY_BUNDLE_VERSION,
      decidingPolicyId: 'forbid-missing-session',
      reason: 'Missing authoritative session_id handle.',
      redactions: [],
      routeTarget: 'denied',
      inputDigest,
    };
  }

  if (req.actor.role === 'anonymous') {
    return {
      decision: 'policy_refusal',
      allowed: false,
      policyBundleVersion: POLICY_BUNDLE_VERSION,
      decidingPolicyId: 'forbid-anonymous-actor',
      reason: 'Anonymous actors are denied by default-deny authority policy.',
      redactions: [],
      routeTarget: 'denied',
      inputDigest,
    };
  }

  if (req.action === 'workspace:freeze' && req.actor.role !== 'admin' && req.actor.role !== 'operator') {
    return {
      decision: 'policy_refusal',
      allowed: false,
      policyBundleVersion: POLICY_BUNDLE_VERSION,
      decidingPolicyId: 'forbid-freeze-non-authority',
      reason: 'Only operator or admin roles may engage E-STOP / session freeze (HTTP 423).',
      redactions: [],
      routeTarget: 'denied',
      inputDigest,
    };
  }

  if (req.foldDepth !== undefined) {
    if (!Number.isFinite(req.foldDepth) || req.foldDepth > MAX_FOLD_DEPTH || req.foldDepth < 0) {
      return {
        decision: 'policy_refusal',
        allowed: false,
        policyBundleVersion: POLICY_BUNDLE_VERSION,
        decidingPolicyId: 'forbid-fold-depth-exceeded',
        reason: `FOLD_DEPTH_EXCEEDED: foldDepth=${req.foldDepth} outside [0, ${MAX_FOLD_DEPTH}].`,
        redactions: [],
        routeTarget: 'denied',
        inputDigest,
      };
    }
  }

  if (req.estimatedTokens !== undefined) {
    if (!Number.isFinite(req.estimatedTokens) || req.estimatedTokens > MAX_TOKENS_PER_CALL || req.estimatedTokens < 0) {
      return {
        decision: 'policy_refusal',
        allowed: false,
        policyBundleVersion: POLICY_BUNDLE_VERSION,
        decidingPolicyId: 'forbid-token-budget-exceeded',
        reason: `TOKEN_BUDGET_EXCEEDED: estimatedTokens=${req.estimatedTokens} exceeds cap ${MAX_TOKENS_PER_CALL}.`,
        redactions: [],
        routeTarget: 'denied',
        inputDigest,
      };
    }
  }

  // Québec Strict Mode routing & PII pre-redaction directive
  const redactions: string[] = [];
  let routeTarget: PolicyVerdict['routeTarget'] = 'verified-zdr';
  if (req.quebecStrictMode) {
    redactions.push('email', 'phone', 'sin_nas', 'postal_code');
    routeTarget =
      req.targetRegion === 'northamerica-northeast1' ? 'montreal-vertex' : 'local-ollama';
  }

  return {
    decision: 'allow',
    allowed: true,
    policyBundleVersion: POLICY_BUNDLE_VERSION,
    decidingPolicyId: 'permit-authenticated-governed-action',
    reason: 'Authorized under inline default-deny policy.',
    redactions,
    routeTarget,
    inputDigest,
  };
}
