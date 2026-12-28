/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {computeRfc8785Digest, ENGINE_PARITY_HASH} from './governanceGate';
import {buildParadigmMathRuntimeScript} from './mathSlab';

export const PINNED_P5_CDN_URL =
  'https://cdnjs.cloudflare.com/ajax/libs/p5.js/1.9.3/p5.min.js';

export interface GenerativeArtPreset {
  id: string;
  label: string;
  prompt: string;
  summary: string;
  code: string;
}

export const PRESET_SKETCH_GALLERY: GenerativeArtPreset[] = [
  {
    id: 'veklom-agent-box',
    label: 'VEKLOM Agent In A Box',
    prompt:
      'Create a seamless, frictionless VEKLOM Agent In A Box screensaver on #0B1219 where an expressive flat-geometric AI agent lives inside a Capability OS sovereign chamber and effortlessly morphs between live harmonic synthesis, vector swarms, 3D polyhedron blueprints, and conserved flux pipelines backed by formal math proofs.',
    summary:
      'Loaded VEKLOM Agent In A Box — seamless living screensaver pairing strict VEKLOM flat-geometric identity (#0B1219 / #FFFFFF / #22D3EE) with an expressive autonomous agent conducting 4 morphing real-time showcases inside a sovereign sandbox.',
    code: `p5.disableFriendlyErrors = true;

let sceneSpeed = 1.0;
let swarmCount = 140;
let agentPlayfulness = 1.0;
let latticeOpacity = 34;

const MAX_SWARM = 220;
const TRAIL_LEN = 18;
const PACKET_COUNT = 22;

const ACT_META = [
  { code: '01', name: 'HARMONIC SYNTH', proof: 'STERN-BROCOT' },
  { code: '02', name: 'VECTOR SWARM', proof: 'SPATIAL FLOW' },
  { code: '03', name: '3D POLYHEDRON', proof: 'K-BARRIER SAFE' },
  { code: '04', name: 'CONSERVED FLUX', proof: 'CAUCHY dC = 0' },
];

const sim = {
  intro: 0,
  clock: 0,
  actIndex: 0,
  actTimer: 0,
  actDuration: 7.4,
  weights: [1, 0, 0, 0],
  agentX: 0,
  agentY: 0,
  agentVx: 0,
  agentVy: 0,
  agentAngle: 0,
  agentHop: 0,
  agentHappy: 0,
  blinkTimer: 2.2,
  blinkAmt: 0,
  eyeLookX: 0,
  eyeLookY: 0,
  pulseR: 0,
  pulseAlpha: 0,
  pulseX: 0,
  pulseY: 0,
  proofText: 'SB 8/5 · K-SAFE · dC 0.0000',
  trailX: new Float32Array(TRAIL_LEN),
  trailY: new Float32Array(TRAIL_LEN),
  trailHead: 0,
  trailReady: false,
  sx: new Float32Array(MAX_SWARM),
  sy: new Float32Array(MAX_SWARM),
  svx: new Float32Array(MAX_SWARM),
  svy: new Float32Array(MAX_SWARM),
  sHue: new Float32Array(MAX_SWARM),
  pktEdge: new Uint8Array(PACKET_COUNT),
  pktT: new Float32Array(PACKET_COUNT),
  pktSpd: new Float32Array(PACKET_COUNT),
  box: { x: 0, y: 0, w: 400, h: 280, cx: 200, cy: 140 },
  icoVerts: [],
  icoEdges: [],
  octVerts: [],
  octEdges: [],
};

function initGeometry() {
  // Exact golden-ratio icosahedron (12 vertices, 30 edges)
  const phi = (1 + Math.sqrt(5)) * 0.5;
  const invLen = 1 / Math.hypot(1, phi);
  const a = invLen;
  const b = phi * invLen;
  const raw = [
    [-a, b, 0], [a, b, 0], [-a, -b, 0], [a, -b, 0],
    [0, -a, b], [0, a, b], [0, -a, -b], [0, a, -b],
    [b, 0, -a], [b, 0, a], [-b, 0, -a], [-b, 0, a],
  ];
  sim.icoVerts = raw;
  sim.icoEdges = [];
  for (let i = 0; i < raw.length; i++) {
    for (let j = i + 1; j < raw.length; j++) {
      const d = Math.hypot(
        raw[i][0] - raw[j][0],
        raw[i][1] - raw[j][1],
        raw[i][2] - raw[j][2],
      );
      if (d < 2 * a + 0.08) sim.icoEdges.push([i, j]);
    }
  }

  // Nested dual octahedron (6 vertices, 12 edges)
  sim.octVerts = [
    [1, 0, 0], [-1, 0, 0],
    [0, 1, 0], [0, -1, 0],
    [0, 0, 1], [0, 0, -1],
  ];
  sim.octEdges = [
    [0, 2], [0, 3], [0, 4], [0, 5],
    [1, 2], [1, 3], [1, 4], [1, 5],
    [2, 4], [4, 3], [3, 5], [5, 2],
  ];

  // Deterministic swarm initialization in normalized [-1, 1] box space
  for (let i = 0; i < MAX_SWARM; i++) {
    const ang = i * 2.3999632;
    const rad = Math.sqrt((i + 0.5) / MAX_SWARM) * 0.84;
    sim.sx[i] = Math.cos(ang) * rad;
    sim.sy[i] = Math.sin(ang) * rad;
    sim.svx[i] = -Math.sin(ang) * 0.25;
    sim.svy[i] = Math.cos(ang) * 0.25;
    sim.sHue[i] = i % 3 === 0 ? 1 : 0;
  }

  // Flux ledger packets along 6-node hex ring + 3 inner diagonals (9 edges)
  for (let i = 0; i < PACKET_COUNT; i++) {
    sim.pktEdge[i] = i % 9;
    sim.pktT[i] = (i * 0.37) % 1;
    sim.pktSpd[i] = 0.26 + (i % 5) * 0.055;
  }
}

function drawTrackedText(str, xAnchor, cy, sizePx, weightStr, trackingEm, fillHex, alphaVal, alignMode) {
  const ctx = drawingContext;
  ctx.save();
  ctx.font = weightStr + ' ' + sizePx + 'px "IBM Plex Sans", -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillStyle = fillHex;
  ctx.globalAlpha = Math.max(0, Math.min(1, alphaVal));
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';

  const trackPx = sizePx * trackingEm;
  const widths = [];
  let totalW = 0;
  for (let i = 0; i < str.length; i++) {
    const w = ctx.measureText(str[i]).width;
    widths.push(w);
    totalW += w + (i < str.length - 1 ? trackPx : 0);
  }

  let x = xAnchor;
  if (alignMode === 'center') x = xAnchor - totalW * 0.5;
  else if (alignMode === 'right') x = xAnchor - totalW;

  for (let i = 0; i < str.length; i++) {
    ctx.fillText(str[i], x, cy);
    x += widths[i] + trackPx;
  }
  ctx.restore();
  return totalW;
}

function drawMonoText(str, x, y, sizePx, fillHex, alphaVal, alignMode) {
  const ctx = drawingContext;
  ctx.save();
  ctx.font = '500 ' + sizePx + 'px "IBM Plex Mono", ui-monospace, monospace';
  ctx.fillStyle = fillHex;
  ctx.globalAlpha = Math.max(0, Math.min(1, alphaVal));
  ctx.textBaseline = 'middle';
  ctx.textAlign = alignMode || 'left';
  ctx.fillText(str, x, y);
  ctx.restore();
}

function hexPoint(cx, cy, radius, idx) {
  const ang = -Math.PI * 0.5 + idx * (Math.PI / 3);
  return { x: cx + Math.cos(ang) * radius, y: cy + Math.sin(ang) * radius };
}

function lerpPt(a, b, t) {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

function drawFlatHex(cx, cy, r) {
  beginShape();
  for (let i = 0; i < 6; i++) {
    const ang = -Math.PI * 0.5 + i * (Math.PI / 3);
    vertex(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r);
  }
  endShape(CLOSE);
}

// Strict VEKLOM Master Mark: flat #FFFFFF hex + 60/30 V + #22D3EE inner brackets (32px+ only), ZERO glow/shadow/amber
function drawVeklomMasterMark(cx, cy, R, alphaVal) {
  const ctx = drawingContext;
  const swOuter = Math.max(2, R * 0.14);

  stroke(255, 255, 255, Math.round(255 * alphaVal));
  strokeWeight(swOuter);
  strokeJoin(MITER);
  strokeCap(SQUARE);
  noFill();
  drawFlatHex(cx, cy, R);

  if (R * 2 >= 32) {
    const rIn = R * 0.72;
    const swCyan = Math.max(1.3, R * 0.048);
    const v = [];
    for (let i = 0; i < 6; i++) v.push(hexPoint(cx, cy, rIn, i));

    stroke(34, 211, 238, Math.round(255 * alphaVal));
    strokeWeight(swCyan);
    strokeJoin(MITER);
    strokeCap(SQUARE);
    noFill();

    const topL = lerpPt(v[5], v[0], 0.45);
    const topR = lerpPt(v[0], v[1], 0.55);
    beginShape();
    vertex(topL.x, topL.y);
    vertex(v[0].x, v[0].y);
    vertex(topR.x, topR.y);
    endShape();

    const leftTop = lerpPt(v[5], v[4], 0.36);
    const leftBot = lerpPt(v[4], v[3], 0.56);
    beginShape();
    vertex(leftTop.x, leftTop.y);
    vertex(v[4].x, v[4].y);
    vertex(leftBot.x, leftBot.y);
    endShape();

    const rightTop = lerpPt(v[1], v[2], 0.36);
    const rightBot = lerpPt(v[2], v[3], 0.56);
    beginShape();
    vertex(rightTop.x, rightTop.y);
    vertex(v[2].x, v[2].y);
    vertex(rightBot.x, rightBot.y);
    endShape();
  }

  const armW = R * 0.245;
  ctx.save();
  ctx.fillStyle = '#FFFFFF';
  ctx.globalAlpha = alphaVal;
  ctx.beginPath();
  ctx.moveTo(cx - R * 0.56, cy - R * 0.35);
  ctx.lineTo(cx - R * 0.56 + armW, cy - R * 0.35);
  ctx.lineTo(cx, cy + R * 0.22);
  ctx.lineTo(cx + R * 0.56 - armW, cy - R * 0.35);
  ctx.lineTo(cx + R * 0.56, cy - R * 0.35);
  ctx.lineTo(cx, cy + R * 0.63);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function updateLiveMathProof(t) {
  const pm = typeof window !== 'undefined' ? window.__PARADIGM_MATH__ : null;
  if (!pm) {
    sim.proofText = 'SB 8/5 · K-SAFE · dC 0.0000';
    return;
  }
  const ratioTarget = 1.25 + 0.45 * Math.sin(t * 0.35);
  const sb = pm.sternBrocot ? pm.sternBrocot(ratioTarget, 6) : null;
  const kb = pm.kBarrier ? pm.kBarrier(Math.sin(t * 0.7) * 0.65, -1, 1) : null;
  const cf = pm.cauchyFlux ? pm.cauchyFlux([12, 8], [15, 5], 0) : null;

  const sbLabel = sb ? 'SB ' + sb.numerator + '/' + sb.denominator : 'SB 8/5';
  const kLabel = kb && kb.safe ? 'K-SAFE' : 'K-CLAMP';
  const dcLabel = cf ? 'dC ' + Math.abs(cf.residualDeltaC).toFixed(4) : 'dC 0.0000';
  sim.proofText = sbLabel + ' · ' + kLabel + ' · ' + dcLabel;
}

function triggerActSwitch(nextIdx, originX, originY) {
  sim.actIndex = ((nextIdx % 4) + 4) % 4;
  sim.actTimer = 0;
  sim.agentHop = 1.0;
  sim.agentHappy = 1.0;
  sim.pulseR = 10;
  sim.pulseAlpha = 1.0;
  sim.pulseX = originX !== undefined ? originX : sim.agentX;
  sim.pulseY = originY !== undefined ? originY : sim.agentY;
}

function computeLayout() {
  const compact = width < 480 || height < 520;
  const markR = compact
    ? Math.max(17, Math.min(22, width * 0.052))
    : Math.max(22, Math.min(30, Math.min(width, height) * 0.038));

  const headerY = compact ? Math.max(36, height * 0.095) : Math.max(54, height * 0.115);
  const clearMargin = Math.max(20, markR * 1.15);

  const boxTop = headerY + markR + clearMargin;
  const footerH = compact ? 38 : 48;
  const bottomPad = compact ? 16 : 28;
  const availH = Math.max(150, height - boxTop - footerH - bottomPad);
  const maxBoxW = compact ? width - 28 : Math.min(780, width - 84);
  const boxW = Math.max(240, maxBoxW);
  const boxH = Math.min(availH, compact ? 290 : 460);
  const boxX = (width - boxW) * 0.5;
  const boxY = boxTop + Math.max(0, (availH - boxH) * 0.42);

  sim.box.x = boxX;
  sim.box.y = boxY;
  sim.box.w = boxW;
  sim.box.h = boxH;
  sim.box.cx = boxX + boxW * 0.5;
  sim.box.cy = boxY + boxH * 0.5;

  return { compact, markR, headerY, clearMargin };
}

function drawBackgroundLattice(layout, t) {
  const hexR = layout.compact ? 30 : 42;
  const dx = hexR * 1.7320508;
  const dy = hexR * 1.5;
  const maxCols = Math.ceil(width / dx) + 2;
  const maxRows = Math.ceil(height / dy) + 2;
  const b = sim.box;

  // Strict clear-space exclusion envelope around BOTH header lockup and Sovereign Box
  const lockHalfW = Math.max(layout.markR * 7.5, 190);
  const lockTop = layout.headerY - layout.markR * 2.1;
  const lockBot = layout.headerY + layout.markR * 2.1;

  const boxPad = Math.max(20, layout.markR * 0.85);
  const bL = b.x - boxPad;
  const bR = b.x + b.w + boxPad;
  const bT = b.y - boxPad;
  const bB = b.y + b.h + boxPad + 36;

  noFill();
  strokeJoin(MITER);

  for (let row = -1; row <= maxRows; row++) {
    const py = row * dy;
    const xOff = (row & 1) ? dx * 0.5 : 0;
    for (let col = -1; col <= maxCols; col++) {
      const px = col * dx + xOff;

      // Distance from lockup clear zone
      const lExX = Math.max(0, Math.abs(px - width * 0.5) - lockHalfW);
      const lExY = py < lockTop ? lockTop - py : (py > lockBot ? py - lockBot : 0);
      const lDist = Math.hypot(lExX, lExY);
      if (lDist <= 4) continue;

      // Distance from Sovereign Box clear zone
      const bExX = px < bL ? bL - px : (px > bR ? px - bR : 0);
      const bExY = py < bT ? bT - py : (py > bB ? py - bB : 0);
      const bDist = Math.hypot(bExX, bExY);
      if (bDist <= 4) continue;

      const clearFade = Math.min(1, Math.min(lDist, bDist) / (hexR * 1.9));
      const wave = Math.max(0, Math.sin(px * 0.0045 - py * 0.0028 - t * 1.15));
      const alpha = (10 + wave * latticeOpacity) * clearFade;

      stroke(11, 79, 108, Math.round(alpha));
      strokeWeight(1);
      drawFlatHex(px, py, hexR * 0.94);

      if (wave > 0.9 && ((col + row * 3) & 3) === 0) {
        stroke(34, 211, 238, Math.round((wave - 0.9) * 520 * clearFade));
        strokeWeight(1);
        drawFlatHex(px, py, hexR * 0.68);
      }
    }
  }
}

function drawVeklomHeaderLockup(layout, ease) {
  const cx = width * 0.5;
  const cy = layout.headerY;
  const R = layout.markR;
  const wordSize = Math.max(20, Math.round(R * 1.14));
  const tagSize = Math.max(8, Math.round(wordSize * 0.32));
  const showTag = width >= 280;
  const tagStr = 'INTELLIGENCE. ENGINEERED. VERIFIED.';

  // Measure both wordmark and tagline so the entire horizontal lockup is optically centered
  const ctx = drawingContext;
  ctx.save();
  ctx.font = '700 ' + wordSize + 'px "IBM Plex Sans", -apple-system, BlinkMacSystemFont, sans-serif';
  const wordW = ctx.measureText('VEKLOM').width + wordSize * 0.12 * 5;
  ctx.font = '500 ' + tagSize + 'px "IBM Plex Sans", -apple-system, BlinkMacSystemFont, sans-serif';
  const tagW = showTag ? ctx.measureText(tagStr).width + tagSize * 0.10 * (tagStr.length - 1) : 0;
  ctx.restore();

  const textBlockW = Math.max(wordW, tagW);
  const gap = Math.max(12, R * 0.66);
  const totalW = R * 1.78 + gap + textBlockW;
  const markCx = cx - totalW * 0.5 + R * 0.89;
  const textX = markCx + R * 0.89 + gap;

  drawVeklomMasterMark(markCx, cy, R, ease);

  const textAlpha = Math.max(0, Math.min(1, (ease - 0.15) / 0.85));
  const wordY = showTag ? cy - wordSize * 0.21 : cy;
  drawTrackedText('VEKLOM', textX, wordY, wordSize, '700', 0.12, '#FFFFFF', textAlpha, 'left');

  if (showTag) {
    drawTrackedText(
      tagStr,
      textX,
      wordY + wordSize * 0.64,
      tagSize,
      '500',
      0.10,
      '#FFFFFF',
      textAlpha * 0.84,
      'left',
    );
  }
}

function drawBoxInteriorGrid(b) {
  const step = Math.max(26, Math.round(Math.min(b.w, b.h) / 9));
  stroke(11, 79, 108, 34);
  strokeWeight(1);
  for (let x = b.x + step; x < b.x + b.w - 4; x += step) {
    line(x, b.y, x, b.y + b.h);
  }
  for (let y = b.y + step; y < b.y + b.h - 4; y += step) {
    line(b.x, y, b.x + b.w, y);
  }

  // Subtle architectural center crosshairs
  stroke(11, 79, 108, 62);
  line(b.cx - 12, b.cy, b.cx + 12, b.cy);
  line(b.cx, b.cy - 12, b.cx, b.cy + 12);
}

// ACT 0: HARMONIC SYNTH (Precision wave ribbons conducted by the Agent)
function drawActHarmonic(b, t, weight, pointerInBox) {
  if (weight <= 0.008) return;
  const ribbonCount = 6;
  const ampBase = b.h * 0.21;
  const pNormX = pointerInBox ? (mouseX - b.x) / b.w : 0.5;
  const pPull = pointerInBox ? ((mouseY - b.cy) / (b.h * 0.5)) * 18 : 0;

  noFill();
  for (let r = 0; r < ribbonCount; r++) {
    const frac = r / (ribbonCount - 1);
    const isHero = r === 2;
    const isAccent = r === 3 || r === 1;
    const freq = 1.6 + r * 0.35;
    const phase = t * (1.55 + r * 0.14) + r * 0.72;
    const amp = ampBase * (0.45 + 0.55 * Math.sin(frac * Math.PI));

    if (isHero) {
      stroke(255, 255, 255, Math.round(235 * weight));
      strokeWeight(2.0);
    } else if (isAccent) {
      stroke(34, 211, 238, Math.round(175 * weight));
      strokeWeight(1.4);
    } else {
      stroke(11, 79, 108, Math.round(165 * weight));
      strokeWeight(1.2);
    }

    beginShape();
    const segs = 96;
    for (let s = 0; s <= segs; s++) {
      const u = s / segs;
      const px = b.x + 16 + u * (b.w - 32);
      const env = Math.sin(u * Math.PI);
      const localPointer = pointerInBox ? Math.exp(-Math.pow((u - pNormX) * 4.5, 2)) * pPull : 0;
      const py =
        b.cy +
        (Math.sin(u * Math.PI * 2 * freq + phase) * amp +
          Math.cos(u * Math.PI * 3 - t * 1.1 + r) * (amp * 0.28)) *
          env +
        localPointer * env;
      vertex(px, py);
    }
    endShape();
  }

  // Crisp vertical sample ticks anchored to the hero wave
  const tickCount = 14;
  for (let i = 1; i < tickCount; i++) {
    const u = i / tickCount;
    const px = b.x + 16 + u * (b.w - 32);
    const env = Math.sin(u * Math.PI);
    const wy =
      b.cy +
      (Math.sin(u * Math.PI * 2 * 2.3 + t * 1.83 + 1.44) * ampBase * 0.92 +
        Math.cos(u * Math.PI * 3 - t * 1.1 + 2) * (ampBase * 0.25)) *
        env;
    stroke(34, 211, 238, Math.round(95 * weight));
    strokeWeight(1);
    line(px, b.cy, px, wy);
    noStroke();
    fill(34, 211, 238, Math.round(220 * weight));
    rect(px - 2, wy - 2, 4, 4);
  }
}

// ACT 1: VECTOR SWARM (Zero-allocation flat geometric chevron flock)
function drawActSwarm(b, t, dt, weight, pointerInBox) {
  if (weight <= 0.008) return;
  const activeCount = Math.max(30, Math.min(MAX_SWARM, Math.round(swarmCount)));
  const halfW = b.w * 0.45;
  const halfH = b.h * 0.43;

  const ax = (sim.agentX - b.cx) / Math.max(1, halfW);
  const ay = (sim.agentY - b.cy) / Math.max(1, halfH);
  const mx = pointerInBox ? (mouseX - b.cx) / Math.max(1, halfW) : ax;
  const my = pointerInBox ? (mouseY - b.cy) / Math.max(1, halfH) : ay;

  for (let i = 0; i < activeCount; i++) {
    let x = sim.sx[i];
    let y = sim.sy[i];
    let vx = sim.svx[i];
    let vy = sim.svy[i];

    // Smooth twin-attractor vortex + playful agent & pointer orbit
    const dxA = ax - x;
    const dyA = ay - y;
    const distA = Math.hypot(dxA, dyA) + 0.08;

    // Curl field around Agent
    const fx = (-dyA / distA) * 0.85 + (dxA / distA) * (distA > 0.42 ? 0.52 : -0.35);
    const fy = (dxA / distA) * 0.85 + (dyA / distA) * (distA > 0.42 ? 0.52 : -0.35);

    // Gentle secondary pointer curl if user hovers over the box
    let pfx = 0;
    let pfy = 0;
    if (pointerInBox) {
      const dxM = x - mx;
      const dyM = y - my;
      const dM = Math.hypot(dxM, dyM) + 0.06;
      if (dM < 0.55) {
        pfx = (dxM / dM - dyM / dM * 0.6) * 1.1;
        pfy = (dyM / dM + dxM / dM * 0.6) * 1.1;
      }
    }

    // Soft containment boundary inside Sovereign Box
    const boundX = Math.abs(x) > 0.86 ? -Math.sign(x) * 1.6 : 0;
    const boundY = Math.abs(y) > 0.84 ? -Math.sign(y) * 1.6 : 0;

    vx += (fx + pfx + boundX + Math.sin(y * 3.1 + t) * 0.25) * dt * 2.2;
    vy += (fy + pfy + boundY + Math.cos(x * 3.1 - t) * 0.25) * dt * 2.2;

    const spd = Math.hypot(vx, vy) || 0.001;
    const targetSpd = 0.68 + (i % 7) * 0.05;
    vx = (vx / spd) * (spd * 0.88 + targetSpd * 0.12);
    vy = (vy / spd) * (spd * 0.88 + targetSpd * 0.12);

    x += vx * dt * 0.62;
    y += vy * dt * 0.62;
    if (x < -0.96) x = -0.95;
    if (x > 0.96) x = 0.95;
    if (y < -0.94) y = -0.93;
    if (y > 0.94) y = 0.93;

    sim.sx[i] = x;
    sim.sy[i] = y;
    sim.svx[i] = vx;
    sim.svy[i] = vy;

    const px = b.cx + x * halfW;
    const py = b.cy + y * halfH;
    const ang = Math.atan2(vy * halfH, vx * halfW);
    const sz = sim.sHue[i] > 0.5 ? 5.2 : 4.0;
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);

    if (sim.sHue[i] > 0.5) {
      stroke(34, 211, 238, Math.round(215 * weight));
      strokeWeight(1.35);
    } else {
      stroke(255, 255, 255, Math.round(140 * weight));
      strokeWeight(1.1);
    }
    noFill();
    // Crisp directional chevron (pure flat geometric vector)
    const tipX = px + ca * sz;
    const tipY = py + sa * sz;
    const tailLX = px - ca * sz * 0.65 - sa * sz * 0.58;
    const tailLY = py - sa * sz * 0.65 + ca * sz * 0.58;
    const tailRX = px - ca * sz * 0.65 + sa * sz * 0.58;
    const tailRY = py - sa * sz * 0.65 - ca * sz * 0.58;
    beginShape();
    vertex(tailLX, tailLY);
    vertex(tipX, tipY);
    vertex(tailRX, tailRY);
    endShape();
  }
}

// ACT 2: 3D POLYHEDRON LAB (Icosahedron + Nested Dual Octahedron)
function drawActPolyhedron(b, t, weight, pointerInBox) {
  if (weight <= 0.008) return;
  const radius = Math.min(b.w, b.h) * 0.34;
  const tiltX = pointerInBox ? ((mouseY - b.cy) / b.h) * 0.8 : 0.34;
  const tiltY = pointerInBox ? ((mouseX - b.cx) / b.w) * 1.1 : 0;

  const rotY = t * 0.58 + tiltY;
  const rotX = t * 0.31 + tiltX;
  const cy = Math.cos(rotY), sy = Math.sin(rotY);
  const cx = Math.cos(rotX), sx = Math.sin(rotX);

  function projectVerts(verts, rad) {
    const out = [];
    for (let i = 0; i < verts.length; i++) {
      const vx = verts[i][0];
      const vy = verts[i][1];
      const vz = verts[i][2];
      // Rotate Y then X
      const x1 = vx * cy + vz * sy;
      const z1 = -vx * sy + vz * cy;
      const y2 = vy * cx - z1 * sx;
      const z2 = vy * sx + z1 * cx;
      const persp = 3.2 / (3.2 - z2 * 0.85);
      out.push({
        x: b.cx + x1 * rad * persp,
        y: b.cy + y2 * rad * persp,
        z: z2,
      });
    }
    return out;
  }

  const pIco = projectVerts(sim.icoVerts, radius);
  const pOct = projectVerts(sim.octVerts, radius * 0.52);

  // Outer architectural blueprint ring (thin flat hexagon frame, NOT around logo!)
  stroke(11, 79, 108, Math.round(90 * weight));
  strokeWeight(1);
  noFill();
  drawFlatHex(b.cx, b.cy, radius * 1.24);

  // Draw icosahedron edges depth-sorted by front/back
  for (let i = 0; i < sim.icoEdges.length; i++) {
    const e = sim.icoEdges[i];
    const p1 = pIco[e[0]];
    const p2 = pIco[e[1]];
    const zMid = (p1.z + p2.z) * 0.5;
    if (zMid < 0) {
      stroke(11, 79, 108, Math.round(145 * weight));
      strokeWeight(1.1);
    } else {
      stroke(255, 255, 255, Math.round((150 + zMid * 100) * weight));
      strokeWeight(1.65);
    }
    line(p1.x, p1.y, p2.x, p2.y);
  }

  // Draw nested cyan dual octahedron
  for (let i = 0; i < sim.octEdges.length; i++) {
    const e = sim.octEdges[i];
    const p1 = pOct[e[0]];
    const p2 = pOct[e[1]];
    const zMid = (p1.z + p2.z) * 0.5;
    stroke(34, 211, 238, Math.round((zMid < 0 ? 105 : 235) * weight));
    strokeWeight(zMid < 0 ? 1.0 : 1.55);
    line(p1.x, p1.y, p2.x, p2.y);
  }

  // Crisp square vertex nodes
  noStroke();
  for (let i = 0; i < pIco.length; i++) {
    const p = pIco[i];
    if (p.z > 0.1) {
      fill(34, 211, 238, Math.round(235 * weight));
      rect(p.x - 2.5, p.y - 2.5, 5, 5);
    }
  }

  // Live drafting beam from Agent to nearest front vertex
  let bestIdx = 0;
  let bestD = 1e9;
  for (let i = 0; i < pIco.length; i++) {
    if (pIco[i].z < 0) continue;
    const d = Math.hypot(pIco[i].x - sim.agentX, pIco[i].y - sim.agentY);
    if (d < bestD) {
      bestD = d;
      bestIdx = i;
    }
  }
  stroke(34, 211, 238, Math.round(145 * weight));
  strokeWeight(1);
  line(sim.agentX, sim.agentY, pIco[bestIdx].x, pIco[bestIdx].y);
}

// ACT 3: CONSERVED FLUX LEDGER (6-Node Hex Pipeline with Cauchy dC = 0 Packets)
function drawActFlux(b, t, dt, weight) {
  if (weight <= 0.008) return;
  const rx = Math.min(b.w * 0.34, b.h * 0.42 * 1.25);
  const ry = Math.min(b.h * 0.34, rx * 0.78);

  const nodes = [];
  for (let i = 0; i < 6; i++) {
    const ang = -Math.PI * 0.5 + i * (Math.PI / 3);
    nodes.push({ x: b.cx + Math.cos(ang) * rx, y: b.cy + Math.sin(ang) * ry });
  }
  const edges = [
    [0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0],
    [0, 3], [1, 4], [2, 5],
  ];

  // Draw crisp architectural routing rails
  strokeWeight(1.25);
  for (let i = 0; i < edges.length; i++) {
    const a = nodes[edges[i][0]];
    const c = nodes[edges[i][1]];
    stroke(11, 79, 108, Math.round((i < 6 ? 195 : 115) * weight));
    line(a.x, a.y, c.x, c.y);
  }

  // Advance and draw geometric packets
  for (let i = 0; i < PACKET_COUNT; i++) {
    sim.pktT[i] += sim.pktSpd[i] * dt * (0.85 + 0.3 * Math.sin(t + i));
    if (sim.pktT[i] >= 1) {
      sim.pktT[i] -= 1;
      sim.pktEdge[i] = (sim.pktEdge[i] + 1 + (i % 3)) % edges.length;
    }
    const e = edges[sim.pktEdge[i]];
    const a = nodes[e[0]];
    const c = nodes[e[1]];
    const u = sim.pktT[i];
    const px = a.x + (c.x - a.x) * u;
    const py = a.y + (c.y - a.y) * u;

    const isCyan = i % 2 === 0;
    noStroke();
    fill(isCyan ? 34 : 255, isCyan ? 211 : 255, isCyan ? 238 : 255, Math.round(235 * weight));
    push();
    translate(px, py);
    rotate(Math.atan2(c.y - a.y, c.x - a.x));
    rect(-4.5, -2, 9, 4);
    pop();
  }

  // Draw 6 sovereign ledger nodes (flat hexagons)
  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i];
    const distAgent = Math.hypot(sim.agentX - n.x, sim.agentY - n.y);
    const active = distAgent < 64;
    fill(14, 23, 33, Math.round(245 * weight));
    stroke(active ? 34 : 255, active ? 211 : 255, active ? 238 : 255, Math.round((active ? 255 : 195) * weight));
    strokeWeight(active ? 2 : 1.4);
    drawFlatHex(n.x, n.y, active ? 13 : 10);

    noStroke();
    fill(active ? 34 : 11, active ? 211 : 79, active ? 238 : 108, Math.round(235 * weight));
    rect(n.x - 2.5, n.y - 2.5, 5, 5);
  }
}

function updateAndDrawAgent(b, t, dt, pointerInBox) {
  // Compute playful, context-aware target waypoint inside the Sovereign Box
  let tx = b.cx;
  let ty = b.cy;
  const play = Math.max(0.2, Math.min(2.0, agentPlayfulness));

  if (sim.actIndex === 0) {
    // Surfing smoothly along the hero harmonic wave
    const u = 0.5 + 0.34 * Math.sin(t * 0.72 * play);
    const env = Math.sin(u * Math.PI);
    tx = b.x + 16 + u * (b.w - 32);
    ty = b.cy + Math.sin(u * Math.PI * 4.6 + t * 1.83 + 1.44) * (b.h * 0.19) * env - 16;
  } else if (sim.actIndex === 1) {
    // Graceful Lissajous figure-8 conducting the swarm
    tx = b.cx + Math.sin(t * 0.92 * play) * b.w * 0.27;
    ty = b.cy + Math.sin(t * 1.84 * play) * b.h * 0.24;
  } else if (sim.actIndex === 2) {
    // Orbiting the 3D polyhedron like an architectural inspector
    const ang = t * 0.85 * play;
    tx = b.cx + Math.cos(ang) * Math.min(b.w * 0.34, b.h * 0.44);
    ty = b.cy + Math.sin(ang) * b.h * 0.28;
  } else {
    // Hopping smoothly between the 6 conserved flux ledger nodes
    const nodeIdx = Math.floor(t * 0.85 * play) % 6;
    const ang = -Math.PI * 0.5 + nodeIdx * (Math.PI / 3);
    const rx = Math.min(b.w * 0.34, b.h * 0.42 * 1.25);
    const ry = Math.min(b.h * 0.34, rx * 0.78);
    tx = b.cx + Math.cos(ang) * rx * 0.82;
    ty = b.cy + Math.sin(ang) * ry * 0.82;
  }

  // Playful subtle curiosity lean toward cursor when pointer enters the box
  if (pointerInBox) {
    tx = tx * 0.74 + mouseX * 0.26;
    ty = ty * 0.74 + mouseY * 0.26;
  }

  // Clamp safely inside box padding
  const pad = 28;
  tx = Math.max(b.x + pad, Math.min(b.x + b.w - pad, tx));
  ty = Math.max(b.y + pad, Math.min(b.y + b.h - pad, ty));

  if (!sim.trailReady) {
    sim.agentX = b.cx;
    sim.agentY = b.cy;
    for (let i = 0; i < TRAIL_LEN; i++) {
      sim.trailX[i] = sim.agentX;
      sim.trailY[i] = sim.agentY;
    }
    sim.trailReady = true;
  }

  // Critically-damped spring physics (silky, zero jitter)
  const stiffness = 14.0;
  const damping = 6.2;
  sim.agentVx += ((tx - sim.agentX) * stiffness - sim.agentVx * damping) * dt;
  sim.agentVy += ((ty - sim.agentY) * stiffness - sim.agentVy * damping) * dt;
  sim.agentX += sim.agentVx * dt;
  sim.agentY += sim.agentVy * dt;

  // Decay hop & happy expression
  sim.agentHop = Math.max(0, sim.agentHop - dt * 2.4);
  sim.agentHappy = Math.max(0, sim.agentHappy - dt * 1.15);

  // Natural blinking cycle
  sim.blinkTimer -= dt;
  if (sim.blinkTimer <= 0) {
    sim.blinkTimer = 2.6 + Math.abs(Math.sin(t * 7.3)) * 2.1;
  }
  sim.blinkAmt = sim.blinkTimer < 0.13 ? 1 : 0;

  // Record drafting slipstream trail
  if (frameCount % 2 === 0) {
    sim.trailHead = (sim.trailHead + 1) % TRAIL_LEN;
    sim.trailX[sim.trailHead] = sim.agentX;
    sim.trailY[sim.trailHead] = sim.agentY;
  }

  // Draw crisp geometric slipstream trail
  noFill();
  for (let i = 0; i < TRAIL_LEN - 1; i++) {
    const idxA = (sim.trailHead - i + TRAIL_LEN) % TRAIL_LEN;
    const idxB = (sim.trailHead - i - 1 + TRAIL_LEN) % TRAIL_LEN;
    const fade = 1 - i / TRAIL_LEN;
    stroke(34, 211, 238, Math.round(fade * fade * 125));
    strokeWeight(1.5 * fade);
    line(sim.trailX[idxA], sim.trailY[idxA], sim.trailX[idxB], sim.trailY[idxB]);
  }

  // Draw expanding flat geometric switch pulse on act change
  if (sim.pulseAlpha > 0.01) {
    sim.pulseR += dt * 260;
    sim.pulseAlpha = Math.max(0, sim.pulseAlpha - dt * 1.7);
    stroke(34, 211, 238, Math.round(sim.pulseAlpha * 210));
    strokeWeight(1.5);
    noFill();
    drawFlatHex(sim.pulseX, sim.pulseY, sim.pulseR);
  }

  // Compute gentle bank tilt + hop bounce
  const targetTilt = Math.max(-0.24, Math.min(0.24, sim.agentVx * 0.00095));
  sim.agentAngle += (targetTilt - sim.agentAngle) * Math.min(1, dt * 10);
  const hopOffset = -Math.sin(sim.agentHop * Math.PI) * 14;
  const squash = 1 + Math.sin(sim.agentHop * Math.PI) * 0.14;

  // Smooth eye tracking toward pointer (or velocity direction when idle)
  const lookTargetX = pointerInBox ? mouseX - sim.agentX : sim.agentVx * 0.6;
  const lookTargetY = pointerInBox ? mouseY - sim.agentY : sim.agentVy * 0.6;
  const lookLen = Math.hypot(lookTargetX, lookTargetY) || 1;
  const maxEye = 2.6;
  const ex = (lookTargetX / lookLen) * Math.min(maxEye, lookLen * 0.04);
  const ey = (lookTargetY / lookLen) * Math.min(maxEye, lookLen * 0.04);
  sim.eyeLookX += (ex - sim.eyeLookX) * Math.min(1, dt * 12);
  sim.eyeLookY += (ey - sim.eyeLookY) * Math.min(1, dt * 12);

  // Draw the playful flat-geometric AI Agent ("V-Bot")
  const r = Math.min(b.w, b.h) < 260 ? 15 : 18.5;
  push();
  translate(sim.agentX, sim.agentY + hopOffset);
  rotate(sim.agentAngle);
  scale(1 / squash, squash);

  // Crisp cyan side bracket ears (echoing VEKLOM's flat geometric bracket language)
  stroke(34, 211, 238, 240);
  strokeWeight(1.8);
  noFill();
  beginShape();
  vertex(-r * 1.24, -r * 0.36);
  vertex(-r * 1.42, 0);
  vertex(-r * 1.24, r * 0.36);
  endShape();
  beginShape();
  vertex(r * 1.24, -r * 0.36);
  vertex(r * 1.42, 0);
  vertex(r * 1.24, r * 0.36);
  endShape();

  // Outer solid #FFFFFF flat geometric hex chassis
  fill(255, 255, 255);
  noStroke();
  drawFlatHex(0, 0, r);

  // Dark #0B1219 tactical visor screen
  fill(11, 18, 25);
  stroke(11, 79, 108);
  strokeWeight(1.2);
  rect(-r * 0.62, -r * 0.42, r * 1.24, r * 0.78, 3);

  // Expressive #22D3EE geometric eyes
  const eyeY = -r * 0.03 + sim.eyeLookY * 0.7;
  const leftEyeX = -r * 0.25 + sim.eyeLookX;
  const rightEyeX = r * 0.25 + sim.eyeLookX;

  if (sim.agentHappy > 0.15) {
    // Joyful ^ ^ chevron eyes on scene switch!
    stroke(34, 211, 238);
    strokeWeight(2.1);
    noFill();
    beginShape();
    vertex(leftEyeX - 3.2, eyeY + 1.5);
    vertex(leftEyeX, eyeY - 2.2);
    vertex(leftEyeX + 3.2, eyeY + 1.5);
    endShape();
    beginShape();
    vertex(rightEyeX - 3.2, eyeY + 1.5);
    vertex(rightEyeX, eyeY - 2.2);
    vertex(rightEyeX + 3.2, eyeY + 1.5);
    endShape();
  } else if (sim.blinkAmt > 0.5) {
    // Crisp flat blink line
    stroke(34, 211, 238);
    strokeWeight(2);
    line(leftEyeX - 3, eyeY, leftEyeX + 3, eyeY);
    line(rightEyeX - 3, eyeY, rightEyeX + 3, eyeY);
  } else {
    // Crisp solid cyan eyes
    noStroke();
    fill(34, 211, 238);
    rect(leftEyeX - 2.6, eyeY - 3.2, 5.2, 6.4, 1);
    rect(rightEyeX - 2.6, eyeY - 3.2, 5.2, 6.4, 1);
  }

  // Tiny V-crest indicator on lower chin of the Agent
  stroke(11, 18, 25);
  strokeWeight(1.8);
  noFill();
  beginShape();
  vertex(-3.5, r * 0.48);
  vertex(0, r * 0.68);
  vertex(3.5, r * 0.48);
  endShape();

  pop();
}

function drawSovereignBoxFrame(b, ease) {
  const corner = Math.max(14, Math.min(24, b.w * 0.04));

  // Subtle Slate Teal perimeter rail
  noFill();
  stroke(11, 79, 108, Math.round(180 * ease));
  strokeWeight(1.2);
  rect(b.x, b.y, b.w, b.h);

  // Capability OS inspired crisp #FFFFFF segmented corner brackets
  stroke(255, 255, 255, Math.round(255 * ease));
  strokeWeight(2.4);
  strokeJoin(MITER);
  strokeCap(SQUARE);

  // Top-left
  beginShape();
  vertex(b.x, b.y + corner);
  vertex(b.x, b.y);
  vertex(b.x + corner, b.y);
  endShape();
  // Top-right
  beginShape();
  vertex(b.x + b.w - corner, b.y);
  vertex(b.x + b.w, b.y);
  vertex(b.x + b.w, b.y + corner);
  endShape();
  // Bottom-left
  beginShape();
  vertex(b.x, b.y + b.h - corner);
  vertex(b.x, b.y + b.h);
  vertex(b.x + corner, b.y + b.h);
  endShape();
  // Bottom-right
  beginShape();
  vertex(b.x + b.w - corner, b.y + b.h);
  vertex(b.x + b.w, b.y + b.h);
  vertex(b.x + b.w, b.y + b.h - corner);
  endShape();

  // Live agent X/Y telemetry ticks gliding smoothly along the top & left rails
  const tickX = Math.max(b.x + corner + 4, Math.min(b.x + b.w - corner - 4, sim.agentX));
  const tickY = Math.max(b.y + corner + 4, Math.min(b.y + b.h - corner - 4, sim.agentY));
  stroke(34, 211, 238, Math.round(235 * ease));
  strokeWeight(2);
  line(tickX - 8, b.y, tickX + 8, b.y);
  line(b.x, tickY - 8, b.x, tickY + 8);

  // Razor-thin flat progress bar along the bottom inner rim
  const progress = Math.max(0, Math.min(1, sim.actTimer / sim.actDuration));
  noStroke();
  fill(11, 79, 108, Math.round(90 * ease));
  rect(b.x + 1, b.y + b.h - 2.5, b.w - 2, 2);
  fill(34, 211, 238, Math.round(230 * ease));
  rect(b.x + 1, b.y + b.h - 2.5, (b.w - 2) * progress, 2);
}

function drawBoxFooterBar(b, ease) {
  const fy = b.y + b.h + 20;
  const meta = ACT_META[sim.actIndex];
  const compact = b.w < 540;
  const fontSize = b.w < 430 ? 10 : 11;

  // Approved System Accent (#F59E0B Amber — strictly UI badge only, never in logos!)
  noStroke();
  fill(245, 158, 11, Math.round(245 * ease));
  rect(b.x + 1, fy - 3.5, 7, 7);

  // Active capability act label (dynamically measured so step pips never collide)
  const label = meta.code + ' / 04 · ' + meta.name;
  const ctx = drawingContext;
  ctx.save();
  ctx.font = '500 ' + fontSize + 'px "IBM Plex Mono", ui-monospace, monospace';
  const labelW = ctx.measureText(label).width;
  ctx.restore();
  drawMonoText(label, b.x + 15, fy, fontSize, '#FFFFFF', 0.92 * ease, 'left');

  // Clickable step indicator pips with clean 16px breathing room
  const pipStartX = compact ? b.x + b.w - 48 : b.x + 15 + labelW + 16;
  sim.pipY = fy;
  sim.pipStartX = pipStartX;
  for (let i = 0; i < 4; i++) {
    const active = i === sim.actIndex;
    fill(active ? 34 : 11, active ? 211 : 79, active ? 238 : 108, Math.round((active ? 245 : 140) * ease));
    rect(pipStartX + i * 13, fy - 2, active ? 9 : 5, 4);
  }

  // Right-aligned live formal math verification readout on desktop
  if (!compact) {
    drawMonoText(sim.proofText + ' · CLICK TO MORPH', b.x + b.w, fy, 10.5, '#22D3EE', 0.85 * ease, 'right');
  }
}

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(Math.min(2, window.devicePixelRatio || 1));
  initGeometry();
  updateLiveMathProof(0);
  if (typeof describe === 'function') {
    describe('VEKLOM Agent In A Box screensaver: dark tactical #0B1219 canvas with the flat geometric VEKLOM Master Lockup above a Capability OS sovereign sandbox where an expressive geometric AI agent seamlessly conducts live harmonic waves, vector swarms, 3D polyhedra, and conserved flux pipelines.');
  }
}

function draw() {
  const dt = Math.min(0.05, Math.max(0.008, (deltaTime || 16.67) * 0.001)) * Math.max(0.15, sceneSpeed);
  sim.clock += dt;
  sim.intro = Math.min(1, sim.intro + dt * 1.45);
  const ease = 1 - Math.pow(1 - sim.intro, 3);

  // Seamless auto-cycle between the 4 live showcase acts
  sim.actTimer += dt;
  if (sim.actTimer >= sim.actDuration) {
    triggerActSwitch(sim.actIndex + 1);
  }

  // Smooth cross-fade weights (zero hard cuts!)
  for (let i = 0; i < 4; i++) {
    const target = i === sim.actIndex ? 1 : 0;
    sim.weights[i] += (target - sim.weights[i]) * Math.min(1, dt * 4.2);
  }

  // Refresh live formal-math proof readout periodically
  if (frameCount % 30 === 0) {
    updateLiveMathProof(sim.clock);
  }

  // Approved VEKLOM Dark Surface (Tactical) Canvas: #0B1219
  background(11, 18, 25);

  const layout = computeLayout();
  const b = sim.box;
  const pointerInBox =
    mouseX >= b.x && mouseX <= b.x + b.w && mouseY >= b.y && mouseY <= b.y + b.h;

  // 1. Quiet flat 60/30 hexagonal drafting lattice outside clear-space envelopes
  drawBackgroundLattice(layout, sim.clock);

  // 2. Strict VEKLOM Master Lockup (top-center, 1x V clear space)
  drawVeklomHeaderLockup(layout, ease);

  // 3. Sovereign Box interior (clipped cleanly so nothing ever leaks out)
  const ctx = drawingContext;
  ctx.save();
  ctx.beginPath();
  ctx.rect(b.x, b.y, b.w, b.h);
  ctx.fillStyle = '#0E1721';
  ctx.fill();
  ctx.clip();

  drawBoxInteriorGrid(b);
  drawActHarmonic(b, sim.clock, sim.weights[0] * ease, pointerInBox);
  drawActSwarm(b, sim.clock, dt, sim.weights[1] * ease, pointerInBox);
  drawActPolyhedron(b, sim.clock, sim.weights[2] * ease, pointerInBox);
  drawActFlux(b, sim.clock, dt, sim.weights[3] * ease);
  updateAndDrawAgent(b, sim.clock, dt, pointerInBox);

  ctx.restore();

  // 4. Capability OS Segmented Sovereign Frame & UI-Only Status Bar
  drawSovereignBoxFrame(b, ease);
  drawBoxFooterBar(b, ease);
}

function mousePressed() {
  if (mouseX < 0 || mouseX > width || mouseY < 0 || mouseY > height) return;
  // Direct jump if user clicks one of the 4 footer step pips
  if (sim.pipY && Math.abs(mouseY - sim.pipY) <= 14 && sim.pipStartX) {
    for (let i = 0; i < 4; i++) {
      const px = sim.pipStartX + i * 13;
      if (mouseX >= px - 4 && mouseX <= px + 11) {
        triggerActSwitch(i, sim.agentX, sim.agentY);
        return;
      }
    }
  }
  triggerActSwitch(sim.actIndex + 1, sim.agentX, sim.agentY);
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}`,
  },
  {
    id: 'veklom-tactical-mark',
    label: 'VEKLOM Tactical Identity',
    prompt:
      'Create a flat geometric VEKLOM dark-surface tactical screensaver with the outer hexagon + central 60° V mark, inner cyan corner brackets (#22D3EE), IBM Plex Sans wordmark, and a quiet hexagonal drafting lattice obeying strict clear-space rules.',
    summary:
      'Loaded VEKLOM Tactical Identity — flat geometric dark-surface (#0B1219) Master Mark with #FFFFFF structure, #22D3EE inner brackets, strict 1x V clear space, and a kinetic 60°/30° drafting lattice.',
    code: `p5.disableFriendlyErrors = true;

let gridScale = 46;
let waveSpeed = 0.016;
let gridContrast = 38;
let markScale = 1.0;

const brandState = {
  intro: 0,
};

function drawTrackedText(str, cx, cy, sizePx, weightStr, trackingEm, fillHex, alphaVal) {
  const ctx = drawingContext;
  ctx.save();
  ctx.font = weightStr + ' ' + sizePx + 'px "IBM Plex Sans", -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillStyle = fillHex;
  ctx.globalAlpha = alphaVal;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';

  const trackPx = sizePx * trackingEm;
  const widths = [];
  let totalW = 0;
  for (let i = 0; i < str.length; i++) {
    const w = ctx.measureText(str[i]).width;
    widths.push(w);
    totalW += w + (i < str.length - 1 ? trackPx : 0);
  }

  let x = cx - totalW * 0.5;
  for (let i = 0; i < str.length; i++) {
    ctx.fillText(str[i], x, cy);
    x += widths[i] + trackPx;
  }
  ctx.restore();
}

function hexPoint(cx, cy, radius, idx) {
  const ang = -Math.PI * 0.5 + idx * (Math.PI / 3);
  return { x: cx + Math.cos(ang) * radius, y: cy + Math.sin(ang) * radius };
}

function lerpPt(a, b, t) {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

function drawFlatHex(cx, cy, r) {
  beginShape();
  for (let i = 0; i < 6; i++) {
    const ang = -Math.PI * 0.5 + i * (Math.PI / 3);
    vertex(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r);
  }
  endShape(CLOSE);
}

function drawVeklomMasterMark(cx, cy, R, reveal) {
  const ctx = drawingContext;

  // 1. Outer Pointy-Top Hexagon (#FFFFFF, flat miter joins, zero shadow/glow)
  const swOuter = Math.max(2, R * 0.135);
  stroke(255, 255, 255, Math.round(255 * Math.min(1, reveal * 1.35)));
  strokeWeight(swOuter);
  strokeJoin(MITER);
  strokeCap(SQUARE);
  noFill();
  drawFlatHex(cx, cy, R);

  // 2. Thin Inner Cyan Corner Brackets (#22D3EE — 32px+ only per brand spec)
  if (R * 2 >= 32) {
    const bracketReveal = Math.max(0, Math.min(1, (reveal - 0.18) / 0.55));
    const rIn = R * 0.72;
    const swCyan = Math.max(1.5, R * 0.044);
    const v = [];
    for (let i = 0; i < 6; i++) v.push(hexPoint(cx, cy, rIn, i));

    stroke(34, 211, 238, Math.round(255 * bracketReveal));
    strokeWeight(swCyan);
    strokeJoin(MITER);
    strokeCap(SQUARE);
    noFill();

    // Top chevron bracket around v0 (-90 deg)
    const topL = lerpPt(v[5], v[0], 0.45);
    const topR = lerpPt(v[0], v[1], 0.55);
    beginShape();
    vertex(topL.x, topL.y);
    vertex(v[0].x, v[0].y);
    vertex(topR.x, topR.y);
    endShape();

    // Lower-left chevron bracket around v4 (+150 deg)
    const leftTop = lerpPt(v[5], v[4], 0.36);
    const leftBot = lerpPt(v[4], v[3], 0.56);
    beginShape();
    vertex(leftTop.x, leftTop.y);
    vertex(v[4].x, v[4].y);
    vertex(leftBot.x, leftBot.y);
    endShape();

    // Lower-right chevron bracket around v2 (+30 deg)
    const rightTop = lerpPt(v[1], v[2], 0.36);
    const rightBot = lerpPt(v[2], v[3], 0.56);
    beginShape();
    vertex(rightTop.x, rightTop.y);
    vertex(v[2].x, v[2].y);
    vertex(rightBot.x, rightBot.y);
    endShape();
  }

  // 3. Bold Central V (#FFFFFF, exact 60°/30° facet alignment)
  const vReveal = Math.max(0, Math.min(1, (reveal - 0.1) / 0.6));
  const armW = R * 0.24;
  ctx.save();
  ctx.fillStyle = '#FFFFFF';
  ctx.globalAlpha = vReveal;
  ctx.beginPath();
  ctx.moveTo(cx - R * 0.56, cy - R * 0.35);
  ctx.lineTo(cx - R * 0.56 + armW, cy - R * 0.35);
  ctx.lineTo(cx, cy + R * 0.22);
  ctx.lineTo(cx + R * 0.56 - armW, cy - R * 0.35);
  ctx.lineTo(cx + R * 0.56, cy - R * 0.35);
  ctx.lineTo(cx, cy + R * 0.63);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(Math.min(2, window.devicePixelRatio || 1));
  if (typeof describe === 'function') {
    describe('VEKLOM dark-surface tactical identity screensaver featuring the flat geometric outer hexagon, central 60 degree V, inner cyan corner brackets, IBM Plex Sans wordmark, and a calm hexagonal drafting lattice.');
  }
}

function draw() {
  // Approved Dark Surface (Tactical) Canvas: #0B1219
  background(11, 18, 25);

  brandState.intro = Math.min(1, brandState.intro + 0.022);
  const ease = 1 - Math.pow(1 - brandState.intro, 3);

  const minDim = Math.min(width, height);
  const R = Math.max(38, Math.min(92, minDim * 0.145)) * markScale;
  const cx = width * 0.5;
  const markCy = height * 0.43;

  // Strict 1x V clear-space envelope around the complete Master Lockup
  const vHeight = R * 0.98;
  const lockupHalfW = Math.max(R * 1.9, R * 1.55 + vHeight);
  const lockupTop = markCy - R - vHeight * 0.9;
  const lockupBot = markCy + R * 2.15 + vHeight * 0.85;

  // Quiet 60°/30° flat geometric hexagonal drafting lattice outside clear space
  const hexR = Math.max(24, Math.min(90, gridScale));
  const dx = hexR * 1.7320508;
  const dy = hexR * 1.5;
  const t = frameCount * waveSpeed;
  const maxCols = Math.ceil(width / dx) + 2;
  const maxRows = Math.ceil(height / dy) + 2;

  noFill();
  strokeJoin(MITER);

  for (let row = -1; row <= maxRows; row++) {
    const py = row * dy;
    const xOff = (row & 1) ? dx * 0.5 : 0;
    for (let col = -1; col <= maxCols; col++) {
      const px = col * dx + xOff;

      // Clear-space fade mask around lockup rectangle (strict 1x V protection)
      const exX = Math.max(0, Math.abs(px - cx) - lockupHalfW);
      const exY = py < lockupTop ? lockupTop - py : (py > lockupBot ? py - lockupBot : 0);
      const clearDist = Math.hypot(exX, exY);
      if (clearDist <= 2) continue;

      const clearAlpha = Math.min(1, clearDist / (hexR * 2.4));

      // Deterministic diagonal verification phase sweep (pure flat opacity, no glow)
      const phase = Math.sin((px * 0.0042 - py * 0.0026) - t * 2.1);
      const pulse = Math.max(0, phase);
      const baseAlpha = (14 + pulse * gridContrast) * clearAlpha;

      // Subtle flat cursor inspection highlight in #22D3EE (zero blur/glow)
      const cursorDist = Math.hypot(px - mouseX, py - mouseY);
      const isCursorNear = mouseX > 0 && mouseY > 0 && cursorDist < hexR * 2.2;

      if (isCursorNear) {
        const hoverFactor = (1 - cursorDist / (hexR * 2.2)) * clearAlpha;
        stroke(34, 211, 238, Math.round(28 + hoverFactor * 120));
        strokeWeight(1.1);
        drawFlatHex(px, py, hexR * 0.94);
      } else {
        // Primary Structural Slate Teal (#0B4F6C) flat tactical lattice
        stroke(11, 79, 108, Math.round(baseAlpha));
        strokeWeight(1);
        drawFlatHex(px, py, hexR * 0.96);

        // Occasional flat cyan hairline facet accent on peak wave cells
        if (pulse > 0.88 && ((col + row * 3) & 3) === 0) {
          stroke(34, 211, 238, Math.round((pulse - 0.88) * 720 * clearAlpha));
          strokeWeight(1);
          drawFlatHex(px, py, hexR * 0.72);
        }
      }
    }
  }

  // Master Mark (flat vector, exact #FFFFFF + #22D3EE tokens)
  drawVeklomMasterMark(cx, markCy, R, ease);

  // Wordmark: VEKLOM (IBM Plex Sans Bold 700, +0.12em tracking)
  const textAlpha = Math.max(0, Math.min(1, (ease - 0.25) / 0.75));
  const wordSize = Math.max(22, Math.round(R * 0.58));
  const wordY = markCy + R * 1.48;
  drawTrackedText('VEKLOM', cx, wordY, wordSize, '700', 0.12, '#FFFFFF', textAlpha);

  // Tagline: INTELLIGENCE. ENGINEERED. VERIFIED. (33% cap-height, +0.10em tracking)
  if (width >= 260) {
    const tagSize = Math.max(10, Math.round(wordSize * 0.34));
    const tagY = wordY + wordSize * 0.74;
    drawTrackedText(
      'INTELLIGENCE. ENGINEERED. VERIFIED.',
      cx,
      tagY,
      tagSize,
      '500',
      0.10,
      '#FFFFFF',
      textAlpha * 0.86,
    );
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}`,
  },
  {
    id: 'harmonic-waves',
    label: 'Harmonic Interference Waves',
    prompt:
      'Create a layered harmonic interference wave field with smooth phase modulation and tunable amplitude sliders.',
    summary:
      'Loaded Harmonic Interference Waves — 7 phase-shifted trigonometric ribbons with live parameter controls.',
    code: `p5.disableFriendlyErrors = true;

let waveCount = 7;
let hueSpeed = 0.45;
let waveSpeed = 0.025;
let amplitude = 48;
let baseHue = 210;

function setup() {
  createCanvas(windowWidth, windowHeight);
  colorMode(HSB, 360, 100, 100, 100);
  noFill();
}

function draw() {
  const shiftHue = (baseHue + frameCount * hueSpeed) % 360;
  background(225, 22, 10);

  const t = frameCount * waveSpeed;
  for (let w = 0; w < waveCount; w++) {
    const ratio = w / Math.max(1, waveCount - 1);
    const yBase = height * (0.24 + ratio * 0.52);
    stroke((shiftHue + w * 22) % 360, 74, 94, 82);
    strokeWeight(2.2);

    beginShape();
    for (let x = 0; x <= width; x += 18) {
      const y =
        yBase +
        Math.sin(x * 0.008 + t + w * 0.55) * amplitude +
        Math.cos(x * 0.004 - t * 0.7 + w) * (amplitude * 0.35);
      vertex(x, y);
    }
    endShape();
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}`,
  },
  {
    id: 'perlin-flow-field',
    label: 'Perlin Noise Flow Field',
    prompt:
      'Generate a luminous 60 FPS Perlin noise vector flow field with silky particle trails and interactive speed/scale controls.',
    summary:
      'Loaded Perlin Noise Flow Field — 520 agents following a 3D curl-like noise landscape at 60 FPS.',
    code: `p5.disableFriendlyErrors = true;

let numParticles = 520;
let noiseScale = 0.0042;
let flowSpeed = 2.4;
let trailFade = 12;
let baseHue = 198;

let px, py, hueOff;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  colorMode(HSB, 360, 100, 100, 100);
  background(224, 24, 8);
  px = new Float32Array(numParticles);
  py = new Float32Array(numParticles);
  hueOff = new Float32Array(numParticles);
  for (let i = 0; i < numParticles; i++) {
    px[i] = Math.random() * width;
    py[i] = Math.random() * height;
    hueOff[i] = Math.random() * 68;
  }
}

function draw() {
  noStroke();
  fill(224, 24, 8, trailFade);
  rect(0, 0, width, height);
  strokeWeight(1.5);

  const t = frameCount * 0.0028;
  for (let i = 0; i < numParticles; i++) {
    const ox = px[i];
    const oy = py[i];
    const ang = noise(ox * noiseScale, oy * noiseScale, t) * Math.PI * 4;
    const nx = ox + Math.cos(ang) * flowSpeed;
    const ny = oy + Math.sin(ang) * flowSpeed;

    if (nx < 0 || nx > width || ny < 0 || ny > height) {
      px[i] = Math.random() * width;
      py[i] = Math.random() * height;
      continue;
    }

    stroke((baseHue + hueOff[i]) % 360, 74, 95, 72);
    line(ox, oy, nx, ny);
    px[i] = nx;
    py[i] = ny;
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  background(224, 24, 8);
}`,
  },
  {
    id: 'orbital-attractor',
    label: 'Orbital Lorenz Ribbon',
    prompt:
      'Build a parametric strange-attractor orbital sculpture with reactive cursor parallax and glowing depth trails.',
    summary:
      'Loaded Orbital Lorenz Ribbon — deterministic differential trajectory rendered with depth-graded strokes.',
    code: `p5.disableFriendlyErrors = true;

let trailLength = 900;
let stepDt = 0.008;
let scaleFactor = 11;
let rotSpeed = 0.006;
let baseHue = 28;

let ptsX, ptsY, ptsZ;
let head = 0;
let count = 0;
let lx = 0.1, ly = 0, lz = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  colorMode(HSB, 360, 100, 100, 100);
  ptsX = new Float32Array(trailLength);
  ptsY = new Float32Array(trailLength);
  ptsZ = new Float32Array(trailLength);
  noFill();
}

function draw() {
  background(225, 24, 8);

  // Advance Lorenz equations 4 substeps per frame
  const sigma = 10, rho = 28, beta = 8 / 3;
  for (let s = 0; s < 4; s++) {
    const dx = sigma * (ly - lx);
    const dy = lx * (rho - lz) - ly;
    const dz = lx * ly - beta * lz;
    lx += dx * stepDt;
    ly += dy * stepDt;
    lz += dz * stepDt;
    ptsX[head] = lx;
    ptsY[head] = ly;
    ptsZ[head] = lz - 25;
    head = (head + 1) % trailLength;
    if (count < trailLength) count++;
  }

  const angleY = frameCount * rotSpeed + (mouseX / Math.max(1, width) - 0.5) * 1.4;
  const angleX = 0.35 + (mouseY / Math.max(1, height) - 0.5) * 0.8;
  const cosY = Math.cos(angleY), sinY = Math.sin(angleY);
  const cosX = Math.cos(angleX), sinX = Math.sin(angleX);
  const cx = width * 0.5;
  const cy = height * 0.5;

  strokeWeight(1.8);
  for (let i = 1; i < count; i++) {
    const i0 = (head - count + i - 1 + trailLength) % trailLength;
    const i1 = (head - count + i + trailLength) % trailLength;

    const x0 = ptsX[i0] * cosY - ptsZ[i0] * sinY;
    const z0 = ptsX[i0] * sinY + ptsZ[i0] * cosY;
    const y0 = ptsY[i0] * cosX - z0 * sinX;

    const x1 = ptsX[i1] * cosY - ptsZ[i1] * sinY;
    const z1 = ptsX[i1] * sinY + ptsZ[i1] * cosY;
    const y1 = ptsY[i1] * cosX - z1 * sinX;

    const pct = i / count;
    stroke((baseHue + pct * 140) % 360, 78, 96, pct * 90);
    line(cx + x0 * scaleFactor, cy + y0 * scaleFactor, cx + x1 * scaleFactor, cy + y1 * scaleFactor);
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}`,
  },
  {
    id: 'cellular-lattice',
    label: 'Kinetic Lattice Mosaic',
    prompt:
      'Design a minimalist kinetic geometric lattice where cells react smoothly to harmonic waves and cursor proximity.',
    summary:
      'Loaded Kinetic Lattice Mosaic — responsive Bauhaus-inspired geometric grid reacting to cursor energy.',
    code: `p5.disableFriendlyErrors = true;

let cellSize = 38;
let waveFreq = 0.04;
let cursorRadius = 220;
let accentHue = 168;

function setup() {
  createCanvas(windowWidth, windowHeight);
  colorMode(HSB, 360, 100, 100, 100);
  rectMode(CENTER);
}

function draw() {
  background(224, 24, 9);
  const t = frameCount * waveFreq;
  const cols = Math.ceil(width / cellSize);
  const rows = Math.ceil(height / cellSize);
  const rSqMax = cursorRadius * cursorRadius;

  for (let r = 0; r <= rows; r++) {
    const cy = r * cellSize + cellSize * 0.5;
    for (let c = 0; c <= cols; c++) {
      const cx = c * cellSize + cellSize * 0.5;
      const dx = cx - mouseX;
      const dy = cy - mouseY;
      const dSq = dx * dx + dy * dy;
      const influence = dSq < rSqMax ? 1 - Math.sqrt(dSq) / cursorRadius : 0;

      const wave = (Math.sin(c * 0.35 + t) + Math.cos(r * 0.35 - t * 0.8)) * 0.25 + 0.5;
      const energy = Math.min(1, wave * 0.65 + influence * 0.85);
      const sz = cellSize * (0.24 + energy * 0.62);
      const rot = (c + r) * 0.12 + t * 0.4 + influence * 1.4;

      push();
      translate(cx, cy);
      rotate(rot);
      noFill();
      stroke((accentHue + energy * 95) % 360, 68, 55 + energy * 45, 78);
      strokeWeight(1.2 + influence * 1.6);
      rect(0, 0, sz, sz, 3);
      pop();
    }
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}`,
  },
];

export interface StandaloneHtmlOptions {
  title?: string;
  userImages?: string[];
  p5CdnUrl?: string;
}

function escapeInlineScript(source: string): string {
  return source.replace(/<\/script/gi, '<\\/script');
}

function escapeHtmlAttr(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Bundles the current p5.js sketch, pinned p5.js CDN script tag, optional embedded images,
 * and clean HTML5 boilerplate into a standalone, immediately runnable index.html file.
 */
export function buildStandaloneHtmlBundle(
  code: string,
  options: StandaloneHtmlOptions = {},
): string {
  const title = (options.title || 'p5.js Standalone Sketch').trim();
  const cdnUrl = options.p5CdnUrl || PINNED_P5_CDN_URL;
  const images = options.userImages || [];
  const safeImagesJson = JSON.stringify(images)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026');
  const digest = computeRfc8785Digest({
    schema: 'veklom.p5.export.v1',
    title,
    cdnUrl,
    codeLength: code.length,
    parity: ENGINE_PARITY_HASH,
  });

  let cdnOrigin = 'https://cdnjs.cloudflare.com';
  try {
    cdnOrigin = new URL(cdnUrl).origin;
  } catch {
    cdnOrigin = 'https://cdnjs.cloudflare.com';
  }

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' ${cdnOrigin}; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; connect-src 'none'; object-src 'none'; base-uri 'none';" />
  <title>${escapeHtmlAttr(title)}</title>
  <!-- SCITT / RFC-8785 Export Digest: ${digest} | Parity: ${ENGINE_PARITY_HASH} -->
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      width: 100%;
      height: 100%;
      overflow: hidden;
      background-color: #0b0e14;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    canvas { display: block; }
  </style>
  <script>
    window.__USER_IMAGES__ = ${safeImagesJson};
  </script>
  ${code.includes('__PARADIGM_MATH__') ? buildParadigmMathRuntimeScript() : ''}
  <script src="${escapeHtmlAttr(cdnUrl)}" crossorigin="anonymous"></script>
</head>
<body>
  <script>
${escapeInlineScript(code)}
  </script>
</body>
</html>
`;
}
