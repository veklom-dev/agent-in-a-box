/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * VEKLOM Shared Intent & Evidence Runtime Contract (VEKLOM-UNIFIED-SESSION-001).
 *
 * Unifies three distinct surfaces around ONE authoritative backend contract without
 * merging frontends into a monolith:
 *   1. GitHub Copilot / External IDE Agent (via MCP JSON-RPC 2.0 + Typed SDK)
 *   2. Agent In A Box (Creative Studio — visual creation, parameter control, live telemetry)
 *   3. Modular Command Factory (Operations Console — live governance, receipt chain, E-Stop)
 *
 * Canonical 5-Stage Lifecycle:
 *   Create -> Control -> Execute -> Verify -> Improve
 */

import {
  computeRfc8785Digest,
  evaluateSketchGuardSpine,
  type GateDecision,
  type GlassBoxVerdict,
} from './governanceGate';
import {
  analyzeSketchPerformance,
  applySafeOptimizations,
  parseSketchParameters,
  updateSketchParameter,
  type SketchAnalysisResult,
  type SketchParameter,
} from './sketchOptimizer';

export const UNIFIED_CONTRACT_SCHEMA = 'veklom.unified.session.v1' as const;
export const UNIFIED_SESSION_DEFAULT_ID = 'VEKLOM-UNIFIED-SESSION-001';

export type UnifiedWorkflowStage = 'create' | 'control' | 'execute' | 'verify' | 'improve';

export type UnifiedActorKind =
  | 'github-copilot-mcp'
  | 'agent-in-a-box'
  | 'command-factory'
  | 'veklom-authority';

export interface EngineeringClaimsBoundary {
  gpuAccelerationVsVerification: string;
  browserMemoryVsNativeMemory: string;
  provenanceVsTruth: string;
  residencyVsLegalCompliance: string;
  internalVerificationVsIndependentAudit: string;
}

/**
 * Explicit engineering honesty boundaries preserved in every authoritative session
 * record and every machine-readable Copilot verification payload.
 */
export const ENGINEERING_CLAIMS_BOUNDARY: Readonly<EngineeringClaimsBoundary> = Object.freeze({
  gpuAccelerationVsVerification:
    'WebGPU/WebGL2 shader execution demonstrates GPU-accelerated rendering, not cross-device hardware determinism or verified physical simulation.',
  browserMemoryVsNativeMemory:
    'The 64 KB TypedArray arena enforces bounded zero-GC JS allocation, not OS kernel or physical memory control.',
  provenanceVsTruth:
    'RFC 8785 canonicalization and chained SHA-256 digests establish artifact integrity and lineage, not semantic correctness of external LLM outputs.',
  residencyVsLegalCompliance:
    'Montreal Firestore deployment (northamerica-northeast1) supports Canadian data residency, not standalone certification under PIPEDA or Quebec Law 25.',
  internalVerificationVsIndependentAudit:
    'Automated unit tests and runtime receipts prove internal reproducibility, not independent third-party security attestation.',
});

export interface UnifiedTelemetrySample {
  executionId: string;
  executionVersion: number;
  observedAtIso: string;
  fps: number;
  frameMs: number;
  activeCanvasMode: 'p5' | 'webglu';
  errorCount: number;
  source: UnifiedActorKind;
  health: 'NOMINAL' | 'DEGRADED' | 'ERROR';
}

export interface ReceiptSignature {
  algorithm: 'Ed25519';
  keyId: string;
  signatureBase64Url: string;
  publicKeyPem: string;
}

export interface UnifiedEvidenceReceipt {
  receiptIndex: number;
  executionId: string;
  executionVersion: number;
  stage: UnifiedWorkflowStage;
  actor: UnifiedActorKind;
  summary: string;
  authorityDecision: GateDecision;
  authorityRuleId: string;
  provenanceTier: 'verified-deterministic' | 'external-api-advisory';
  codeDigest: string;
  previousReceiptDigest: string;
  receiptDigest: string;
  timestampIso: string;
  signature?: ReceiptSignature;
}

export interface UnifiedTimelineEvent {
  eventId: string;
  executionId: string;
  executionVersion: number;
  stage: UnifiedWorkflowStage;
  actor: UnifiedActorKind;
  action: string;
  decision: GateDecision;
  detail: string;
  receiptDigest: string;
  timestampIso: string;
}

export interface UnifiedSessionRecord {
  schema: typeof UNIFIED_CONTRACT_SCHEMA;
  sessionId: string;
  title: string;
  intent: string;
  initiator: UnifiedActorKind;
  modelId: string;
  executionVersion: number;
  executionId: string;
  createdAtIso: string;
  updatedAtIso: string;
  sketchCode: string;
  codeDigest: string;
  parameters: SketchParameter[];
  latestAuthorityVerdict: GlassBoxVerdict;
  latestAnalysis: SketchAnalysisResult;
  latestTelemetry: UnifiedTelemetrySample | null;
  telemetryHistory: UnifiedTelemetrySample[];
  receipts: UnifiedEvidenceReceipt[];
  timeline: UnifiedTimelineEvent[];
  completedStages: Record<UnifiedWorkflowStage, boolean>;
  claimsBoundary: EngineeringClaimsBoundary;
}

export interface CopilotStructuredFinding {
  id: string;
  severity: 'critical' | 'warning' | 'info';
  category: 'authority' | 'performance' | 'telemetry' | 'parameter';
  title: string;
  machineEvidence: string;
  autoFixAvailable: boolean;
}

export interface CopilotStructuredVerificationReport {
  schema: 'veklom.copilot.verification.v1';
  sessionId: string;
  executionId: string;
  executionVersion: number;
  overallStatus: 'VERIFIED' | 'IMPROVEMENT_RECOMMENDED' | 'BLOCKED';
  completedStages: Record<UnifiedWorkflowStage, boolean>;
  authority: {
    decision: GateDecision;
    allowed: boolean;
    ruleId: string;
    violationBitmask: number;
    rfc8785Digest: string;
    eStopHalted: boolean;
  };
  receiptChain: {
    valid: boolean;
    count: number;
    latestReceiptDigest: string;
    brokenAtIndex: number;
  };
  observedTelemetry: UnifiedTelemetrySample | null;
  parameters: Array<{name: string; value: number; min: number; max: number}>;
  findings: CopilotStructuredFinding[];
  proposedImprovements: string[];
  commandFactorySyncRef: {
    apiEndpoint: string;
    consolePath: string;
    authoritativeSessionId: string;
    authoritativeExecutionId: string;
  };
  claimsBoundary: EngineeringClaimsBoundary;
  generatedAtIso: string;
}

export interface CommandFactorySessionView {
  schema: 'veklom.command_factory.projection.v1';
  sessionId: string;
  title: string;
  initiator: UnifiedActorKind;
  executionId: string;
  executionVersion: number;
  eStopHalted: boolean;
  systemEpoch: number;
  authorityDecision: GateDecision;
  authorityRuleId: string;
  codeDigest: string;
  receiptChainValid: boolean;
  receiptCount: number;
  latestReceiptDigest: string;
  completedStages: Record<UnifiedWorkflowStage, boolean>;
  parameters: Array<{name: string; value: number}>;
  latestTelemetry: UnifiedTelemetrySample | null;
  recentTimeline: UnifiedTimelineEvent[];
  claimsBoundary: EngineeringClaimsBoundary;
  updatedAtIso: string;
}

const SESSION_ID_RE = /^[A-Za-z0-9][A-Za-z0-9_-]{2,63}$/;

export function isValidUnifiedSessionId(id: unknown): id is string {
  return typeof id === 'string' && SESSION_ID_RE.test(id.trim());
}

/**
 * Canonical governed p5.js simulation for VEKLOM-UNIFIED-SESSION-001.
 * Intentionally includes tunable top-level parameters (`particleCount`, `orbitSpeed`,
 * `fieldScale`, `trailAlpha`) AND one safe performance improvement target
 * (missing `p5.disableFriendlyErrors = true` + `p.vel.copy()` in update) so that:
 *   Step 1 (Create)  -> Copilot spawns a live interactive simulation in Agent In A Box
 *   Step 2 (Control) -> User or Copilot adjusts `particleCount` / `orbitSpeed` live
 *   Step 3 (Execute) -> VEKLOM authority layer validates & chains an RFC 8785 receipt
 *   Step 4 (Verify)  -> Structured telemetry + analyzer surfaces actionable findings
 *   Step 5 (Improve) -> Copilot applies a governed optimization patch cleanly
 */
export const UNIFIED_SESSION_001_SEED_SKETCH = `// VEKLOM-UNIFIED-SESSION-001 — Governed Orbital Resonance Simulation
let particleCount = 180;
let orbitSpeed = 1.4;
let fieldScale = 12;
let trailAlpha = 26;

let nodes = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  colorMode(HSB, 360, 100, 100, 100);
  background(210, 58, 9);
  rebuildNodes();
}

function rebuildNodes() {
  nodes = [];
  const count = Math.max(24, Math.min(900, Math.round(particleCount)));
  for (let i = 0; i < count; i++) {
    const a = (i / count) * TWO_PI;
    const r = min(width, height) * (0.14 + 0.28 * ((i % 7) / 7));
    nodes.push({
      pos: createVector(width * 0.5 + cos(a) * r, height * 0.5 + sin(a) * r),
      vel: createVector(-sin(a) * orbitSpeed, cos(a) * orbitSpeed),
      phase: a,
    });
  }
}

function draw() {
  noStroke();
  fill(210, 58, 9, constrain(trailAlpha, 6, 80));
  rect(0, 0, width, height);

  const cx = width * 0.5;
  const cy = height * 0.5;
  const scaleFactor = max(2, fieldScale) * 0.001;
  const speed = constrain(orbitSpeed, 0.2, 6.0);

  if (nodes.length !== Math.max(24, Math.min(900, Math.round(particleCount)))) {
    rebuildNodes();
  }

  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i];
    const angle = noise(n.pos.x * scaleFactor, n.pos.y * scaleFactor, frameCount * 0.004) * TWO_PI * 2;
    const stepVel = n.vel.copy();
    stepVel.x = lerp(stepVel.x, cos(angle) * speed, 0.09);
    stepVel.y = lerp(stepVel.y, sin(angle) * speed, 0.09);
    n.vel.set(stepVel.x, stepVel.y);
    n.pos.add(n.vel);

    // Gentle orbital pull toward center so swarm stays framed
    const dx = cx - n.pos.x;
    const dy = cy - n.pos.y;
    const d = sqrt(dx * dx + dy * dy) + 0.001;
    if (d > min(width, height) * 0.44) {
      n.pos.x += (dx / d) * 2.4;
      n.pos.y += (dy / d) * 2.4;
    }

    const hueVal = (188 + (i % 48) * 1.1) % 360;
    stroke(hueVal, 82, 95, 78);
    strokeWeight(2.1);
    point(n.pos.x, n.pos.y);
  }

  // Minimal corner telemetry watermark inside the simulation
  noStroke();
  fill(188, 25, 92, 85);
  textFont('monospace');
  textSize(11);
  text(
    'VEKLOM-UNIFIED-SESSION-001  ·  N=' + nodes.length + '  ·  SPEED=' + speed.toFixed(2),
    18,
    height - 18
  );
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  background(210, 58, 9);
}
`;

export function verifyUnifiedReceiptChain(receipts: readonly UnifiedEvidenceReceipt[]): {
  valid: boolean;
  count: number;
  latestReceiptDigest: string;
  brokenAtIndex: number;
} {
  if (receipts.length === 0) {
    return {valid: true, count: 0, latestReceiptDigest: 'genesis', brokenAtIndex: -1};
  }
  let expectedPrev = 'genesis';
  for (let i = 0; i < receipts.length; i++) {
    const r = receipts[i];
    if (r.previousReceiptDigest !== expectedPrev) {
      return {
        valid: false,
        count: receipts.length,
        latestReceiptDigest: receipts[receipts.length - 1].receiptDigest,
        brokenAtIndex: i,
      };
    }
    const recomputed = computeRfc8785Digest({
      receiptIndex: r.receiptIndex,
      executionId: r.executionId,
      executionVersion: r.executionVersion,
      stage: r.stage,
      actor: r.actor,
      summary: r.summary,
      authorityDecision: r.authorityDecision,
      authorityRuleId: r.authorityRuleId,
      provenanceTier: r.provenanceTier,
      codeDigest: r.codeDigest,
      previousReceiptDigest: r.previousReceiptDigest,
      timestampIso: r.timestampIso,
    });
    if (recomputed !== r.receiptDigest) {
      return {
        valid: false,
        count: receipts.length,
        latestReceiptDigest: receipts[receipts.length - 1].receiptDigest,
        brokenAtIndex: i,
      };
    }
    expectedPrev = r.receiptDigest;
  }
  return {
    valid: true,
    count: receipts.length,
    latestReceiptDigest: receipts[receipts.length - 1].receiptDigest,
    brokenAtIndex: -1,
  };
}

function mintChainedReceipt(params: {
  previousReceipts: readonly UnifiedEvidenceReceipt[];
  executionId: string;
  executionVersion: number;
  stage: UnifiedWorkflowStage;
  actor: UnifiedActorKind;
  summary: string;
  authorityDecision: GateDecision;
  authorityRuleId: string;
  provenanceTier: 'verified-deterministic' | 'external-api-advisory';
  codeDigest: string;
  timestampIso: string;
  signDigest?: (digest: string) => ReceiptSignature;
}): UnifiedEvidenceReceipt {
  const receiptIndex = params.previousReceipts.length;
  const previousReceiptDigest =
    receiptIndex === 0
      ? 'genesis'
      : params.previousReceipts[receiptIndex - 1].receiptDigest;

  const core = {
    receiptIndex,
    executionId: params.executionId,
    executionVersion: params.executionVersion,
    stage: params.stage,
    actor: params.actor,
    summary: params.summary,
    authorityDecision: params.authorityDecision,
    authorityRuleId: params.authorityRuleId,
    provenanceTier: params.provenanceTier,
    codeDigest: params.codeDigest,
    previousReceiptDigest,
    timestampIso: params.timestampIso,
  };
  const receiptDigest = computeRfc8785Digest(core);
  return {
    ...core,
    receiptDigest,
    ...(params.signDigest ? {signature: params.signDigest(receiptDigest)} : {}),
  };
}

export interface AuthorityRuntimeContext {
  getEStopHalted: () => boolean;
  getSystemEpoch: () => number;
  signDigest?: (digest: string) => ReceiptSignature;
}

/**
 * Authoritative backend state store for Shared Intent & Evidence sessions.
 * Both Agent In A Box and Command Factory (as well as Copilot MCP callers)
 * read and write through this single authoritative coordinator.
 */
export class UnifiedSessionAuthorityStore {
  private readonly sessions = new Map<string, UnifiedSessionRecord>();
  private readonly ctx: AuthorityRuntimeContext;

  constructor(ctx: AuthorityRuntimeContext) {
    this.ctx = ctx;
  }

  listSessions(): UnifiedSessionRecord[] {
    return Array.from(this.sessions.values()).sort((a, b) =>
      b.updatedAtIso.localeCompare(a.updatedAtIso),
    );
  }

  getSession(sessionId: string): UnifiedSessionRecord | undefined {
    return this.sessions.get(sessionId);
  }

  /**
   * STEP 1: Create — Initiates a governed simulation session (e.g., VEKLOM-UNIFIED-SESSION-001)
   * through the actual VEKLOM Plane-2 Glass-Box authority spine.
   */
  createSession(params: {
    sessionId?: string;
    title?: string;
    intent?: string;
    sketchCode?: string;
    initiator?: UnifiedActorKind;
    modelId?: string;
  } = {}): {
    ok: boolean;
    httpStatus: number;
    error?: string;
    session?: UnifiedSessionRecord;
    authorityVerdict: GlassBoxVerdict;
  } {
    const rawId = (params.sessionId || UNIFIED_SESSION_DEFAULT_ID).trim();
    const sessionId = isValidUnifiedSessionId(rawId) ? rawId : UNIFIED_SESSION_DEFAULT_ID;
    const sketchCode =
      typeof params.sketchCode === 'string' && params.sketchCode.trim().length > 0
        ? params.sketchCode
        : UNIFIED_SESSION_001_SEED_SKETCH;
    const initiator: UnifiedActorKind = params.initiator || 'github-copilot-mcp';
    const title =
      typeof params.title === 'string' && params.title.trim()
        ? params.title.trim().slice(0, 100)
        : 'Orbital Resonance Governed Simulation';
    const intent =
      typeof params.intent === 'string' && params.intent.trim()
        ? params.intent.trim().slice(0, 280)
        : 'Create an interactive p5.js orbital simulation governed by VEKLOM authority, live parameter control, observable telemetry, and structured Copilot improvement feedback.';
    const modelId =
      typeof params.modelId === 'string' && params.modelId.trim()
        ? params.modelId.trim().slice(0, 120)
        : 'gemini-3.5-flash-lite';

    const verdict = evaluateSketchGuardSpine(sketchCode, {
      eStopHalted: this.ctx.getEStopHalted(),
      cartridgeId: `unified:${sessionId}`,
    });

    if (!verdict.allowed) {
      return {
        ok: false,
        httpStatus: verdict.httpStatus,
        error: `VEKLOM authority blocked session creation (${verdict.ruleId}): ${verdict.plainEnglishReason}`,
        authorityVerdict: verdict,
      };
    }

    const nowIso = new Date().toISOString();
    const executionVersion = 1;
    const executionId = `${sessionId}:exec-${String(executionVersion).padStart(4, '0')}`;
    const codeDigest = computeRfc8785Digest({sketchCode});
    const parameters = parseSketchParameters(sketchCode);
    const analysis = analyzeSketchPerformance(sketchCode);

    const createReceipt = mintChainedReceipt({
      previousReceipts: [],
      executionId,
      executionVersion,
      stage: 'create',
      actor: initiator,
      summary: `Created governed simulation "${title}" (${parameters.length} tunable parameters)`,
      authorityDecision: verdict.decision,
      authorityRuleId: verdict.ruleId,
      provenanceTier: 'verified-deterministic',
      codeDigest,
      timestampIso: nowIso,
      signDigest: this.ctx.signDigest,
    });

    const record: UnifiedSessionRecord = {
      schema: UNIFIED_CONTRACT_SCHEMA,
      sessionId,
      title,
      intent,
      initiator,
      modelId,
      executionVersion,
      executionId,
      createdAtIso: nowIso,
      updatedAtIso: nowIso,
      sketchCode,
      codeDigest,
      parameters,
      latestAuthorityVerdict: verdict,
      latestAnalysis: analysis,
      latestTelemetry: null,
      telemetryHistory: [],
      receipts: [createReceipt],
      timeline: [
        {
          eventId: `evt-${sessionId}-1`,
          executionId,
          executionVersion,
          stage: 'create',
          actor: initiator,
          action: 'session.create',
          decision: verdict.decision,
          detail: `Initiated by ${initiator}; authority ${verdict.decision} (${verdict.ruleId}).`,
          receiptDigest: createReceipt.receiptDigest,
          timestampIso: nowIso,
        },
      ],
      completedStages: {
        create: true,
        control: false,
        execute: true,
        verify: false,
        improve: false,
      },
      claimsBoundary: ENGINEERING_CLAIMS_BOUNDARY,
    };

    this.sessions.set(sessionId, record);
    return {ok: true, httpStatus: 200, session: record, authorityVerdict: verdict};
  }

  /**
   * STEP 2 & 3: Control -> Execute — Routes a live parameter adjustment through
   * strict policy bounds and the real VEKLOM authority layer, then chains an RFC 8785 receipt.
   */
  applyControlAdjustment(
    sessionId: string,
    params: {
      paramName: string;
      value: number;
      actor?: UnifiedActorKind;
      reason?: string;
      expectedVersion?: number;
    },
  ): {
    ok: boolean;
    httpStatus: number;
    error?: string;
    session?: UnifiedSessionRecord;
    receipt?: UnifiedEvidenceReceipt;
    authorityVerdict?: GlassBoxVerdict;
  } {
    const session = this.sessions.get(sessionId);
    if (!session) {
      return {ok: false, httpStatus: 404, error: `Unified session "${sessionId}" not found.`};
    }

    if (
      params.expectedVersion !== undefined &&
      Number.isFinite(params.expectedVersion) &&
      params.expectedVersion !== session.executionVersion
    ) {
      return {
        ok: false,
        httpStatus: 409,
        error: `VERSION_CONFLICT: expected_version ${params.expectedVersion} does not match authoritative executionVersion ${session.executionVersion}.`,
        session,
      };
    }

    const paramName = typeof params.paramName === 'string' ? params.paramName.trim() : '';
    const value = Number(params.value);
    const actor: UnifiedActorKind = params.actor || 'agent-in-a-box';

    const paramDef = session.parameters.find((p) => p.name === paramName);
    if (!paramDef) {
      return {
        ok: false,
        httpStatus: 400,
        error: `Unknown parameter "${paramName}". Available: ${session.parameters.map((p) => p.name).join(', ') || 'none'}.`,
      };
    }

    if (!Number.isFinite(value)) {
      return {ok: false, httpStatus: 400, error: 'Parameter value must be a finite number.'};
    }

    // Policy safety cap: prevent DoS or extreme NaN/OOM parameter injection
    const safeMin = Math.min(paramDef.min, 0);
    const safeMax = Math.max(paramDef.max * 2, paramName === 'particleCount' ? 1200 : paramDef.max * 2);
    if (value < safeMin || value > safeMax) {
      const nowIso = new Date().toISOString();
      const blockedReceipt = mintChainedReceipt({
        previousReceipts: session.receipts,
        executionId: session.executionId,
        executionVersion: session.executionVersion,
        stage: 'control',
        actor,
        summary: `Blocked out-of-policy parameter "${paramName}=${value}" (allowed ${safeMin}..${safeMax})`,
        authorityDecision: 'BLOCK',
        authorityRuleId: 'R-PARAM-BOUNDS',
        provenanceTier: 'verified-deterministic',
        codeDigest: session.codeDigest,
        timestampIso: nowIso,
        signDigest: this.ctx.signDigest,
      });
      session.receipts.push(blockedReceipt);
      session.timeline.push({
        eventId: `evt-${sessionId}-${session.timeline.length + 1}`,
        executionId: session.executionId,
        executionVersion: session.executionVersion,
        stage: 'control',
        actor,
        action: `control.blocked(${paramName}=${value})`,
        decision: 'BLOCK',
        detail: `Fail-closed parameter policy rejected ${paramName}=${value} outside [${safeMin}, ${safeMax}].`,
        receiptDigest: blockedReceipt.receiptDigest,
        timestampIso: nowIso,
      });
      session.updatedAtIso = nowIso;
      return {
        ok: false,
        httpStatus: 403,
        error: `VEKLOM authority rejected ${paramName}=${value} (exceeds safe bounds ${safeMin}..${safeMax}).`,
        session,
        receipt: blockedReceipt,
      };
    }

    const candidateCode = updateSketchParameter(session.sketchCode, paramName, value);
    const verdict = evaluateSketchGuardSpine(candidateCode, {
      eStopHalted: this.ctx.getEStopHalted(),
      cartridgeId: `unified:${sessionId}:control`,
    });

    const nowIso = new Date().toISOString();
    if (!verdict.allowed) {
      const blockedReceipt = mintChainedReceipt({
        previousReceipts: session.receipts,
        executionId: session.executionId,
        executionVersion: session.executionVersion,
        stage: 'execute',
        actor,
        summary: `Authority blocked control update (${verdict.ruleId})`,
        authorityDecision: verdict.decision,
        authorityRuleId: verdict.ruleId,
        provenanceTier: 'verified-deterministic',
        codeDigest: session.codeDigest,
        timestampIso: nowIso,
        signDigest: this.ctx.signDigest,
      });
      session.receipts.push(blockedReceipt);
      session.latestAuthorityVerdict = verdict;
      session.timeline.push({
        eventId: `evt-${sessionId}-${session.timeline.length + 1}`,
        executionId: session.executionId,
        executionVersion: session.executionVersion,
        stage: 'execute',
        actor,
        action: `control.denied(${paramName}=${value})`,
        decision: verdict.decision,
        detail: verdict.plainEnglishReason,
        receiptDigest: blockedReceipt.receiptDigest,
        timestampIso: nowIso,
      });
      session.updatedAtIso = nowIso;
      return {
        ok: false,
        httpStatus: verdict.httpStatus,
        error: verdict.plainEnglishReason,
        session,
        receipt: blockedReceipt,
        authorityVerdict: verdict,
      };
    }

    const nextVersion = session.executionVersion + 1;
    const nextExecutionId = `${sessionId}:exec-${String(nextVersion).padStart(4, '0')}`;
    const codeDigest = computeRfc8785Digest({sketchCode: candidateCode});
    const prevValue = paramDef.value;

    const receipt = mintChainedReceipt({
      previousReceipts: session.receipts,
      executionId: nextExecutionId,
      executionVersion: nextVersion,
      stage: 'control',
      actor,
      summary: `Adjusted ${paramName}: ${prevValue} -> ${value}${params.reason ? ` (${params.reason.slice(0, 80)})` : ''}`,
      authorityDecision: verdict.decision,
      authorityRuleId: verdict.ruleId,
      provenanceTier: 'verified-deterministic',
      codeDigest,
      timestampIso: nowIso,
      signDigest: this.ctx.signDigest,
    });

    session.sketchCode = candidateCode;
    session.codeDigest = codeDigest;
    session.executionVersion = nextVersion;
    session.executionId = nextExecutionId;
    session.parameters = parseSketchParameters(candidateCode);
    session.latestAuthorityVerdict = verdict;
    session.latestAnalysis = analyzeSketchPerformance(candidateCode);
    session.receipts.push(receipt);
    session.timeline.push({
      eventId: `evt-${sessionId}-${session.timeline.length + 1}`,
      executionId: nextExecutionId,
      executionVersion: nextVersion,
      stage: 'control',
      actor,
      action: `control.set(${paramName}=${value})`,
      decision: verdict.decision,
      detail: `${actor} updated ${paramName} from ${prevValue} to ${value}; authority ${verdict.decision}.`,
      receiptDigest: receipt.receiptDigest,
      timestampIso: nowIso,
    });
    session.completedStages.control = true;
    session.completedStages.execute = true;
    session.updatedAtIso = nowIso;

    return {
      ok: true,
      httpStatus: 200,
      session,
      receipt,
      authorityVerdict: verdict,
    };
  }

  /**
   * STEP 4a: Observable Execution Telemetry — Ingests real canvas FPS/frameMs
   * measured by Agent In A Box and attaches it to the authoritative execution record.
   */
  recordTelemetry(
    sessionId: string,
    params: {
      fps: number;
      frameMs: number;
      activeCanvasMode?: 'p5' | 'webglu';
      errorCount?: number;
      source?: UnifiedActorKind;
    },
  ): {ok: boolean; httpStatus: number; error?: string; sample?: UnifiedTelemetrySample; session?: UnifiedSessionRecord} {
    const session = this.sessions.get(sessionId);
    if (!session) {
      return {ok: false, httpStatus: 404, error: `Unified session "${sessionId}" not found.`};
    }

    const fps = Math.max(0, Math.min(240, Number(params.fps) || 0));
    const frameMs = Math.max(0, Math.min(2000, Number(params.frameMs) || 0));
    const errorCount = Math.max(0, Math.min(1000, Math.round(Number(params.errorCount) || 0)));
    const activeCanvasMode = params.activeCanvasMode === 'webglu' ? 'webglu' : 'p5';
    const source: UnifiedActorKind = params.source || 'agent-in-a-box';
    const health: UnifiedTelemetrySample['health'] =
      errorCount > 0 ? 'ERROR' : fps < 24 || frameMs > 45 ? 'DEGRADED' : 'NOMINAL';

    const nowIso = new Date().toISOString();
    const sample: UnifiedTelemetrySample = {
      executionId: session.executionId,
      executionVersion: session.executionVersion,
      observedAtIso: nowIso,
      fps: Number(fps.toFixed(1)),
      frameMs: Number(frameMs.toFixed(2)),
      activeCanvasMode,
      errorCount,
      source,
      health,
    };

    session.latestTelemetry = sample;
    session.telemetryHistory.push(sample);
    if (session.telemetryHistory.length > 32) {
      session.telemetryHistory.shift();
    }
    session.completedStages.verify = true;
    session.updatedAtIso = nowIso;

    return {ok: true, httpStatus: 200, sample, session};
  }

  /**
   * STEP 4b: Machine-Readable Copilot Verification Report — Gives GitHub Copilot / MCP
   * structured authority status, receipt chain validity, observed telemetry, concrete findings,
   * and actionable improvement proposals (never just screenshots or prose).
   */
  buildCopilotStructuredReport(sessionId: string): {
    ok: boolean;
    httpStatus: number;
    error?: string;
    report?: CopilotStructuredVerificationReport;
  } {
    const session = this.sessions.get(sessionId);
    if (!session) {
      return {ok: false, httpStatus: 404, error: `Unified session "${sessionId}" not found.`};
    }

    const receiptChain = verifyUnifiedReceiptChain(session.receipts);
    const analysis = analyzeSketchPerformance(session.sketchCode);
    session.latestAnalysis = analysis;
    session.completedStages.verify = true;

    const findings: CopilotStructuredFinding[] = [];
    const proposedImprovements: string[] = [];

    if (!session.latestAuthorityVerdict.allowed) {
      findings.push({
        id: `auth-${session.latestAuthorityVerdict.ruleId}`,
        severity: 'critical',
        category: 'authority',
        title: `Authority rule ${session.latestAuthorityVerdict.ruleId} blocked execution`,
        machineEvidence: session.latestAuthorityVerdict.plainEnglishReason,
        autoFixAvailable: false,
      });
    }

    for (const diag of analysis.diagnostics) {
      findings.push({
        id: `perf-${diag.id}`,
        severity: diag.severity === 'high' ? 'critical' : diag.severity === 'medium' ? 'warning' : 'info',
        category: 'performance',
        title: diag.title,
        machineEvidence: `${diag.summary} (${diag.category})`,
        autoFixAvailable: diag.autoFixable,
      });
      proposedImprovements.push(diag.recommendation);
    }

    if (session.latestTelemetry && session.latestTelemetry.health !== 'NOMINAL') {
      findings.push({
        id: 'telemetry-frame-budget',
        severity: session.latestTelemetry.health === 'ERROR' ? 'critical' : 'warning',
        category: 'telemetry',
        title: `Observed runtime telemetry is ${session.latestTelemetry.health}`,
        machineEvidence: `fps=${session.latestTelemetry.fps}, frameMs=${session.latestTelemetry.frameMs}, errors=${session.latestTelemetry.errorCount}`,
        autoFixAvailable: true,
      });
      proposedImprovements.push(
        'Reduce particleCount or eliminate per-frame p5.Vector.copy() allocations to sustain <16.7ms frame budget.',
      );
    }

    const overallStatus: CopilotStructuredVerificationReport['overallStatus'] =
      !session.latestAuthorityVerdict.allowed || !receiptChain.valid || this.ctx.getEStopHalted()
        ? 'BLOCKED'
        : findings.some((f) => f.severity === 'critical' || f.severity === 'warning')
          ? 'IMPROVEMENT_RECOMMENDED'
          : 'VERIFIED';

    return {
      ok: true,
      httpStatus: 200,
      report: {
        schema: 'veklom.copilot.verification.v1',
        sessionId: session.sessionId,
        executionId: session.executionId,
        executionVersion: session.executionVersion,
        overallStatus,
        completedStages: {...session.completedStages},
        authority: {
          decision: session.latestAuthorityVerdict.decision,
          allowed: session.latestAuthorityVerdict.allowed,
          ruleId: session.latestAuthorityVerdict.ruleId,
          violationBitmask: session.latestAuthorityVerdict.violationBitmask,
          rfc8785Digest: session.latestAuthorityVerdict.rfc8785Digest,
          eStopHalted: this.ctx.getEStopHalted(),
        },
        receiptChain,
        observedTelemetry: session.latestTelemetry,
        parameters: session.parameters.map((p) => ({
          name: p.name,
          value: p.value,
          min: p.min,
          max: p.max,
        })),
        findings,
        proposedImprovements,
        commandFactorySyncRef: {
          apiEndpoint: `/api/unified/sessions/${encodeURIComponent(session.sessionId)}`,
          consolePath: `/command-factory?session=${encodeURIComponent(session.sessionId)}`,
          authoritativeSessionId: session.sessionId,
          authoritativeExecutionId: session.executionId,
        },
        claimsBoundary: ENGINEERING_CLAIMS_BOUNDARY,
        generatedAtIso: new Date().toISOString(),
      },
    };
  }

  /**
   * STEP 5: Improve — Copilot (or operator) applies a governed improvement patch
   * (either deterministic safe optimizations + in-place vector reuse, or custom code)
   * evaluated through the actual VEKLOM authority layer.
   */
  applyGovernedImprovement(
    sessionId: string,
    params: {
      actor?: UnifiedActorKind;
      customCode?: string;
      summary?: string;
      expectedVersion?: number;
    } = {},
  ): {
    ok: boolean;
    httpStatus: number;
    error?: string;
    changes?: string[];
    session?: UnifiedSessionRecord;
    receipt?: UnifiedEvidenceReceipt;
    report?: CopilotStructuredVerificationReport;
  } {
    const session = this.sessions.get(sessionId);
    if (!session) {
      return {ok: false, httpStatus: 404, error: `Unified session "${sessionId}" not found.`};
    }

    if (
      params.expectedVersion !== undefined &&
      Number.isFinite(params.expectedVersion) &&
      params.expectedVersion !== session.executionVersion
    ) {
      return {
        ok: false,
        httpStatus: 409,
        error: `VERSION_CONFLICT: expected_version ${params.expectedVersion} does not match authoritative executionVersion ${session.executionVersion}.`,
        session,
      };
    }

    const actor: UnifiedActorKind = params.actor || 'github-copilot-mcp';
    let candidateCode = session.sketchCode;
    const changes: string[] = [];

    if (typeof params.customCode === 'string' && params.customCode.trim().length > 0) {
      candidateCode = params.customCode;
      changes.push(params.summary || 'Applied custom Copilot improvement patch.');
    } else {
      const opt = applySafeOptimizations(session.sketchCode);
      candidateCode = opt.code;
      changes.push(...opt.changes);

      // Also eliminate per-frame `n.vel.copy()` heap allocation inside the canonical loop
      if (candidateCode.includes('const stepVel = n.vel.copy();')) {
        candidateCode = candidateCode.replace(
          /const stepVel = n\.vel\.copy\(\);\s*stepVel\.x = lerp\(stepVel\.x, cos\(angle\) \* speed, 0\.09\);\s*stepVel\.y = lerp\(stepVel\.y, sin\(angle\) \* speed, 0\.09\);\s*n\.vel\.set\(stepVel\.x, stepVel\.y\);/m,
          'n.vel.x = lerp(n.vel.x, cos(angle) * speed, 0.09);\n    n.vel.y = lerp(n.vel.y, sin(angle) * speed, 0.09);',
        );
        changes.push('Replaced per-frame p5.Vector.copy() allocation with zero-alloc in-place velocity update.');
      }

      if (changes.length === 0) {
        changes.push('Verified sketch already satisfies all deterministic performance heuristics.');
      }
    }

    const verdict = evaluateSketchGuardSpine(candidateCode, {
      eStopHalted: this.ctx.getEStopHalted(),
      cartridgeId: `unified:${sessionId}:improve`,
    });

    const nowIso = new Date().toISOString();
    if (!verdict.allowed) {
      const blockedReceipt = mintChainedReceipt({
        previousReceipts: session.receipts,
        executionId: session.executionId,
        executionVersion: session.executionVersion,
        stage: 'improve',
        actor,
        summary: `Authority blocked improvement patch (${verdict.ruleId})`,
        authorityDecision: verdict.decision,
        authorityRuleId: verdict.ruleId,
        provenanceTier: 'verified-deterministic',
        codeDigest: session.codeDigest,
        timestampIso: nowIso,
        signDigest: this.ctx.signDigest,
      });
      session.receipts.push(blockedReceipt);
      session.latestAuthorityVerdict = verdict;
      session.updatedAtIso = nowIso;
      return {
        ok: false,
        httpStatus: verdict.httpStatus,
        error: `VEKLOM authority blocked Copilot improvement patch (${verdict.ruleId}): ${verdict.plainEnglishReason}`,
        session,
        receipt: blockedReceipt,
      };
    }

    const nextVersion = session.executionVersion + 1;
    const nextExecutionId = `${sessionId}:exec-${String(nextVersion).padStart(4, '0')}`;
    const codeDigest = computeRfc8785Digest({sketchCode: candidateCode});
    const summaryText = params.summary || changes.join(' ');

    const receipt = mintChainedReceipt({
      previousReceipts: session.receipts,
      executionId: nextExecutionId,
      executionVersion: nextVersion,
      stage: 'improve',
      actor,
      summary: summaryText.slice(0, 180),
      authorityDecision: verdict.decision,
      authorityRuleId: verdict.ruleId,
      provenanceTier: 'verified-deterministic',
      codeDigest,
      timestampIso: nowIso,
      signDigest: this.ctx.signDigest,
    });

    session.sketchCode = candidateCode;
    session.codeDigest = codeDigest;
    session.executionVersion = nextVersion;
    session.executionId = nextExecutionId;
    session.parameters = parseSketchParameters(candidateCode);
    session.latestAuthorityVerdict = verdict;
    session.latestAnalysis = analyzeSketchPerformance(candidateCode);
    session.receipts.push(receipt);
    session.timeline.push({
      eventId: `evt-${sessionId}-${session.timeline.length + 1}`,
      executionId: nextExecutionId,
      executionVersion: nextVersion,
      stage: 'improve',
      actor,
      action: 'session.improve',
      decision: verdict.decision,
      detail: summaryText.slice(0, 220),
      receiptDigest: receipt.receiptDigest,
      timestampIso: nowIso,
    });
    session.completedStages.improve = true;
    session.completedStages.verify = true;
    session.updatedAtIso = nowIso;

    const reportRes = this.buildCopilotStructuredReport(sessionId);
    return {
      ok: true,
      httpStatus: 200,
      changes,
      session,
      receipt,
      report: reportRes.report,
    };
  }

  /**
   * Authoritative projection consumed by the separate Modular Command Factory
   * operations console (`/command-factory`). References the exact same sessionId,
   * executionId, executionVersion, receipt chain, and telemetry.
   */
  getCommandFactoryProjection(sessionId: string): CommandFactorySessionView | null {
    const session = this.sessions.get(sessionId);
    if (!session) return null;
    const chain = verifyUnifiedReceiptChain(session.receipts);
    return {
      schema: 'veklom.command_factory.projection.v1',
      sessionId: session.sessionId,
      title: session.title,
      initiator: session.initiator,
      executionId: session.executionId,
      executionVersion: session.executionVersion,
      eStopHalted: this.ctx.getEStopHalted(),
      systemEpoch: this.ctx.getSystemEpoch(),
      authorityDecision: session.latestAuthorityVerdict.decision,
      authorityRuleId: session.latestAuthorityVerdict.ruleId,
      codeDigest: session.codeDigest,
      receiptChainValid: chain.valid,
      receiptCount: chain.count,
      latestReceiptDigest: chain.latestReceiptDigest,
      completedStages: {...session.completedStages},
      parameters: session.parameters.map((p) => ({name: p.name, value: p.value})),
      latestTelemetry: session.latestTelemetry,
      recentTimeline: session.timeline.slice(-12),
      claimsBoundary: ENGINEERING_CLAIMS_BOUNDARY,
      updatedAtIso: session.updatedAtIso,
    };
  }
}
