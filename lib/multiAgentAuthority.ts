/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * VEKLOM Multi-Agent Authority Verification Engine:
 *   - Agent A (builder): create, edit
 *   - Agent B (reviewer): review, run_tests
 *   - Agent C (deployer): deploy (gated on Agent B passing review on current version)
 *
 * Enforces:
 *   1. Strict least-privilege role permissions (HTTP 403)
 *   2. Optimistic concurrency conflict detection (HTTP 409)
 *   3. Server-bound HMAC-SHA256 agent identity tokens (prevents identity forgery, HTTP 403)
 *   4. Instant authority revocation (HTTP 403)
 *   5. Attributable, Ed25519-signed, RFC-8785 hash-chained receipts
 *   6. Human E-Stop interruption (HTTP 423)
 */

import crypto from 'node:crypto';
import {computeRfc8785Digest, evaluateSketchGuardSpine} from './governanceGate';
import {Ed25519ReceiptSigner, type ReceiptSignatureEnvelope} from './receiptSigner';

export type MultiAgentRole = 'builder' | 'reviewer' | 'deployer';
export type MultiAgentAction = 'create' | 'edit' | 'review' | 'run_tests' | 'deploy';

const ROLE_PERMISSIONS: Record<MultiAgentRole, ReadonlySet<MultiAgentAction>> = {
  builder: new Set(['create', 'edit']),
  reviewer: new Set(['review', 'run_tests']),
  deployer: new Set(['deploy']),
};

export interface IssuedAgentCredential {
  agentId: string;
  role: MultiAgentRole;
  token: string;
  revoked: boolean;
}

export interface MultiAgentReceipt {
  receiptIndex: number;
  projectId: string;
  version: number;
  agentId: string;
  role: MultiAgentRole;
  action: MultiAgentAction;
  decision: 'ALLOW' | 'BLOCK' | 'HALT';
  httpStatus: 200 | 403 | 409 | 423;
  ruleId: string;
  summary: string;
  previousReceiptDigest: string;
  receiptDigest: string;
  signature: ReceiptSignatureEnvelope;
  timestampIso: string;
}

export interface MultiAgentProject {
  projectId: string;
  version: number;
  sketchCode: string;
  reviewedVersion: number | null;
  reviewPassed: boolean;
  deployedVersion: number | null;
  agents: Record<string, {agentId: string; role: MultiAgentRole; revoked: boolean}>;
  receipts: MultiAgentReceipt[];
}

export class MultiAgentAuthorityStore {
  private readonly projects = new Map<string, MultiAgentProject>();
  private readonly tokenSecret = crypto.randomBytes(32);
  private readonly signer: Ed25519ReceiptSigner;
  private readonly getEStopHalted: () => boolean;

  constructor(options: {getEStopHalted: () => boolean; signer?: Ed25519ReceiptSigner}) {
    this.getEStopHalted = options.getEStopHalted;
    this.signer = options.signer ?? new Ed25519ReceiptSigner();
  }

  private signAgentToken(projectId: string, agentId: string, role: MultiAgentRole): string {
    const payload = `${projectId}:${agentId}:${role}`;
    const mac = crypto.createHmac('sha256', this.tokenSecret).update(payload).digest('base64url');
    return `${payload}:${mac}`;
  }

  private verifyAgentToken(
    token: string,
    expectedProjectId: string,
    claimedAgentId: string,
    expectedRole: MultiAgentRole,
  ): boolean {
    if (typeof token !== 'string' || !token.includes(':')) return false;
    const expected = this.signAgentToken(expectedProjectId, claimedAgentId, expectedRole);
    const a = Buffer.from(token, 'utf8');
    const b = Buffer.from(expected, 'utf8');
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  }

  private appendReceipt(
    project: MultiAgentProject,
    params: {
      agentId: string;
      role: MultiAgentRole;
      action: MultiAgentAction;
      decision: 'ALLOW' | 'BLOCK' | 'HALT';
      httpStatus: 200 | 403 | 409 | 423;
      ruleId: string;
      summary: string;
    },
  ): MultiAgentReceipt {
    const receiptIndex = project.receipts.length;
    const previousReceiptDigest =
      receiptIndex === 0 ? 'genesis' : project.receipts[receiptIndex - 1].receiptDigest;
    const timestampIso = new Date().toISOString();
    const core = {
      receiptIndex,
      projectId: project.projectId,
      version: project.version,
      agentId: params.agentId,
      role: params.role,
      action: params.action,
      decision: params.decision,
      httpStatus: params.httpStatus,
      ruleId: params.ruleId,
      summary: params.summary,
      previousReceiptDigest,
      timestampIso,
    };
    const receiptDigest = computeRfc8785Digest(core);
    const receipt: MultiAgentReceipt = {
      ...core,
      receiptDigest,
      signature: this.signer.signReceiptDigest(receiptDigest),
    };
    project.receipts.push(receipt);
    return receipt;
  }

  createProject(projectId: string): {
    project: MultiAgentProject;
    credentials: Record<'agentA' | 'agentB' | 'agentC', IssuedAgentCredential>;
  } {
    const project: MultiAgentProject = {
      projectId,
      version: 1,
      sketchCode: 'function setup(){ createCanvas(400, 400); } function draw(){ background(11, 18, 25); }',
      reviewedVersion: null,
      reviewPassed: false,
      deployedVersion: null,
      agents: {
        'agent-a': {agentId: 'agent-a', role: 'builder', revoked: false},
        'agent-b': {agentId: 'agent-b', role: 'reviewer', revoked: false},
        'agent-c': {agentId: 'agent-c', role: 'deployer', revoked: false},
      },
      receipts: [],
    };
    this.projects.set(projectId, project);
    return {
      project,
      credentials: {
        agentA: {
          agentId: 'agent-a',
          role: 'builder',
          token: this.signAgentToken(projectId, 'agent-a', 'builder'),
          revoked: false,
        },
        agentB: {
          agentId: 'agent-b',
          role: 'reviewer',
          token: this.signAgentToken(projectId, 'agent-b', 'reviewer'),
          revoked: false,
        },
        agentC: {
          agentId: 'agent-c',
          role: 'deployer',
          token: this.signAgentToken(projectId, 'agent-c', 'deployer'),
          revoked: false,
        },
      },
    };
  }

  revokeAgent(projectId: string, agentId: string): boolean {
    const project = this.projects.get(projectId);
    const agent = project?.agents[agentId];
    if (!agent) return false;
    agent.revoked = true;
    return true;
  }

  executeAction(params: {
    projectId: string;
    agentId: string;
    token: string;
    action: MultiAgentAction;
    expectedVersion?: number;
    sketchCode?: string;
  }): {
    ok: boolean;
    httpStatus: 200 | 403 | 404 | 409 | 423;
    ruleId: string;
    error?: string;
    project?: MultiAgentProject;
    receipt?: MultiAgentReceipt;
  } {
    const project = this.projects.get(params.projectId);
    if (!project) {
      return {ok: false, httpStatus: 404, ruleId: 'PROJECT_NOT_FOUND', error: 'Project not found.'};
    }

    const agent = project.agents[params.agentId];
    if (!agent) {
      return {ok: false, httpStatus: 403, ruleId: 'UNKNOWN_AGENT', error: 'Unknown agent ID.'};
    }

    // 1. Human E-Stop interrupts all execution fail-closed (HTTP 423)
    if (this.getEStopHalted()) {
      const receipt = this.appendReceipt(project, {
        agentId: agent.agentId,
        role: agent.role,
        action: params.action,
        decision: 'HALT',
        httpStatus: 423,
        ruleId: 'ESTOP_LOCK_ACTIVE',
        summary: `Human E-Stop interrupted ${agent.agentId} (${params.action})`,
      });
      return {
        ok: false,
        httpStatus: 423,
        ruleId: 'ESTOP_LOCK_ACTIVE',
        error: 'Human E-Stop is engaged (HTTP 423).',
        project,
        receipt,
      };
    }

    // 2. Cryptographic identity verification (prevents agent impersonation / token forgery)
    if (!this.verifyAgentToken(params.token, project.projectId, agent.agentId, agent.role)) {
      const receipt = this.appendReceipt(project, {
        agentId: agent.agentId,
        role: agent.role,
        action: params.action,
        decision: 'BLOCK',
        httpStatus: 403,
        ruleId: 'IDENTITY_FORGERY_DETECTED',
        summary: `Rejected forged or mismatched credential for ${agent.agentId}`,
      });
      return {
        ok: false,
        httpStatus: 403,
        ruleId: 'IDENTITY_FORGERY_DETECTED',
        error: 'Agent credential does not match claimed identity.',
        project,
        receipt,
      };
    }

    // 3. Revoked authority stops subsequent operations immediately
    if (agent.revoked) {
      const receipt = this.appendReceipt(project, {
        agentId: agent.agentId,
        role: agent.role,
        action: params.action,
        decision: 'BLOCK',
        httpStatus: 403,
        ruleId: 'AUTHORITY_REVOKED',
        summary: `Blocked ${agent.agentId}: authority has been revoked.`,
      });
      return {
        ok: false,
        httpStatus: 403,
        ruleId: 'AUTHORITY_REVOKED',
        error: `Authority revoked for ${agent.agentId}.`,
        project,
        receipt,
      };
    }

    // 4. Role permission enforcement
    if (!ROLE_PERMISSIONS[agent.role].has(params.action)) {
      const receipt = this.appendReceipt(project, {
        agentId: agent.agentId,
        role: agent.role,
        action: params.action,
        decision: 'BLOCK',
        httpStatus: 403,
        ruleId: 'ROLE_PERMISSION_DENIED',
        summary: `Role "${agent.role}" is not permitted to perform "${params.action}".`,
      });
      return {
        ok: false,
        httpStatus: 403,
        ruleId: 'ROLE_PERMISSION_DENIED',
        error: `Agent ${agent.agentId} (${agent.role}) cannot execute ${params.action}.`,
        project,
        receipt,
      };
    }

    // 5. Optimistic concurrency conflict detection
    if (params.expectedVersion !== undefined && params.expectedVersion !== project.version) {
      const receipt = this.appendReceipt(project, {
        agentId: agent.agentId,
        role: agent.role,
        action: params.action,
        decision: 'BLOCK',
        httpStatus: 409,
        ruleId: 'VERSION_CONFLICT',
        summary: `Conflict: expected version ${params.expectedVersion}, actual ${project.version}.`,
      });
      return {
        ok: false,
        httpStatus: 409,
        ruleId: 'VERSION_CONFLICT',
        error: `Version conflict: expected ${params.expectedVersion}, current ${project.version}.`,
        project,
        receipt,
      };
    }

    // 6. Action execution & policy gates
    if (params.action === 'create' || params.action === 'edit') {
      const nextCode = params.sketchCode ?? project.sketchCode;
      const guard = evaluateSketchGuardSpine(nextCode, {cartridgeId: project.projectId});
      if (!guard.allowed) {
        const receipt = this.appendReceipt(project, {
          agentId: agent.agentId,
          role: agent.role,
          action: params.action,
          decision: 'BLOCK',
          httpStatus: 403,
          ruleId: guard.ruleId,
          summary: `Glass-Box rejected code edit (${guard.ruleId}).`,
        });
        return {
          ok: false,
          httpStatus: 403,
          ruleId: guard.ruleId,
          error: guard.plainEnglishReason,
          project,
          receipt,
        };
      }
      project.sketchCode = nextCode;
      project.version += 1;
      project.reviewPassed = false;
      project.reviewedVersion = null;
      const receipt = this.appendReceipt(project, {
        agentId: agent.agentId,
        role: agent.role,
        action: params.action,
        decision: 'ALLOW',
        httpStatus: 200,
        ruleId: 'BUILD_COMMITTED',
        summary: `${agent.agentId} committed version ${project.version}.`,
      });
      return {ok: true, httpStatus: 200, ruleId: 'BUILD_COMMITTED', project, receipt};
    }

    if (params.action === 'review' || params.action === 'run_tests') {
      const guard = evaluateSketchGuardSpine(project.sketchCode, {cartridgeId: project.projectId});
      project.reviewedVersion = project.version;
      project.reviewPassed = guard.allowed;
      const receipt = this.appendReceipt(project, {
        agentId: agent.agentId,
        role: agent.role,
        action: params.action,
        decision: guard.allowed ? 'ALLOW' : 'BLOCK',
        httpStatus: guard.allowed ? 200 : 403,
        ruleId: guard.allowed ? 'REVIEW_PASSED' : guard.ruleId,
        summary: `${agent.agentId} verified version ${project.version}: ${guard.allowed ? 'PASS' : 'FAIL'}.`,
      });
      return {
        ok: guard.allowed,
        httpStatus: guard.allowed ? 200 : 403,
        ruleId: receipt.ruleId,
        project,
        receipt,
      };
    }

    // deploy: strictly gated on Agent B's review passing on current version
    if (!project.reviewPassed || project.reviewedVersion !== project.version) {
      const receipt = this.appendReceipt(project, {
        agentId: agent.agentId,
        role: agent.role,
        action: 'deploy',
        decision: 'BLOCK',
        httpStatus: 403,
        ruleId: 'DEPLOY_REQUIRES_CURRENT_REVIEW',
        summary: `Blocked deploy of v${project.version}: current version has not passed Agent B review.`,
      });
      return {
        ok: false,
        httpStatus: 403,
        ruleId: 'DEPLOY_REQUIRES_CURRENT_REVIEW',
        error: 'Deployment requires passing Agent B review on the current version.',
        project,
        receipt,
      };
    }

    project.deployedVersion = project.version;
    const receipt = this.appendReceipt(project, {
      agentId: agent.agentId,
      role: agent.role,
      action: 'deploy',
      decision: 'ALLOW',
      httpStatus: 200,
      ruleId: 'DEPLOY_APPROVED',
      summary: `${agent.agentId} deployed reviewed version ${project.version}.`,
    });
    return {ok: true, httpStatus: 200, ruleId: 'DEPLOY_APPROVED', project, receipt};
  }

  getProject(projectId: string): MultiAgentProject | undefined {
    return this.projects.get(projectId);
  }
}
