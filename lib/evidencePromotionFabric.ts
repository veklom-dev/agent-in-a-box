/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * VEKLOM Evidence-Promotion Fabric (backend-only, zero UI changes).
 *
 * Pattern:
 *   Discovery -> Falsification -> Evidence -> Promotion -> Authority -> Execution -> Feedback
 *
 * Hard invariants:
 *   1. Globally unambiguous evidence IDs (`vk-evd:<domain>:<sha256-16>`) eliminate bare RCPT-xxxx collisions.
 *   2. Promotion/learning NEVER grants execution authority (`EVIDENCE != PERMISSION`).
 *   3. Cross-domain rule transfer preserves immutable parent lineage and fails closed on falsification failure.
 */

import crypto from 'node:crypto';
import {evaluateConstructiveEpistemicState} from './epistemicMathGate';

export type FabricStage =
  | 'DISCOVERY'
  | 'FALSIFICATION'
  | 'EVIDENCE'
  | 'PROMOTED'
  | 'REVOKED';

export interface EvidenceRecord {
  readonly evidenceId: string; // vk-evd:<domain>:<sha256-16>
  readonly legacyLabel: string; // e.g., RCPT-1410 (non-authoritative)
  readonly domain: string;
  readonly claim: string;
  readonly artifactDigestSha256: string;
  readonly parentEvidenceId: string | null;
  readonly stage: FabricStage;
  readonly falsified: boolean;
}

export function mintEvidenceId(domain: string, artifactDigestSha256: string): string {
  const safeDomain = domain.trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-');
  return `vk-evd:${safeDomain}:${artifactDigestSha256.slice(0, 16).toLowerCase()}`;
}

export function promoteEvidenceRecord(params: {
  legacyLabel: string;
  domain: string;
  claim: string;
  artifactBytes: Buffer | string;
  falsificationPassed: boolean;
  parentEvidenceId?: string | null;
}): EvidenceRecord {
  const artifactDigestSha256 = crypto
    .createHash('sha256')
    .update(params.artifactBytes)
    .digest('hex');
  const evidenceId = mintEvidenceId(params.domain, artifactDigestSha256);

  return {
    evidenceId,
    legacyLabel: params.legacyLabel,
    domain: params.domain,
    claim: params.claim,
    artifactDigestSha256,
    parentEvidenceId: params.parentEvidenceId ?? null,
    stage: params.falsificationPassed ? 'PROMOTED' : 'REVOKED',
    falsified: !params.falsificationPassed,
  };
}

export function transferRuleAcrossDomains(params: {
  source: EvidenceRecord;
  targetDomain: string;
  targetClaim: string;
  targetArtifactBytes: Buffer | string;
  targetFalsificationPassed: boolean;
}): EvidenceRecord | null {
  // Only non-falsified PROMOTED evidence can be transferred into another domain.
  if (params.source.stage !== 'PROMOTED' || params.source.falsified) {
    return null;
  }
  return promoteEvidenceRecord({
    legacyLabel: params.source.legacyLabel,
    domain: params.targetDomain,
    claim: params.targetClaim,
    artifactBytes: params.targetArtifactBytes,
    falsificationPassed: params.targetFalsificationPassed,
    parentEvidenceId: params.source.evidenceId,
  });
}

/**
 * Core invariant: EVIDENCE != PERMISSION.
 * Even a PROMOTED record never authorizes execution without an explicit authority witness.
 */
export function evaluateExecutionFromEvidence(params: {
  record: EvidenceRecord;
  explicitAuthorityWitness: boolean;
  explicitDenyWitness?: boolean;
}): {allowed: boolean; httpStatus: 200 | 403; reason: string} {
  if (params.record.stage !== 'PROMOTED' || params.record.falsified) {
    return {
      allowed: false,
      httpStatus: 403,
      reason: `Evidence ${params.record.evidenceId} is ${params.record.stage} (fail-closed).`,
    };
  }
  const epistemic = evaluateConstructiveEpistemicState({
    allowWitness: params.explicitAuthorityWitness,
    denyWitness: Boolean(params.explicitDenyWitness),
    headroomMarginsBps: [100n],
  });
  return {
    allowed: epistemic.executionPermitted,
    httpStatus: epistemic.httpStatus,
    reason: epistemic.reason,
  };
}
