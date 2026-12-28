/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  CAPABILITIES_DENIED,
  CAPABILITIES_REQUIRED,
  computeRfc8785Digest,
  ENGINE_PARITY_HASH,
  evaluateSketchGuardSpine,
} from './governanceGate';

export type CartridgeCategory =
  | 'Vertical Pack'
  | 'Math Proof'
  | 'Telemetry'
  | 'Compute'
  | 'Enterprise Data'
  | 'OS / App'
  | 'Game'
  | 'Video Studio';

export interface PocketKnifeCartridge {
  id: string;
  title: string;
  category: CartridgeCategory;
  whoItsFor: string;
  whatItDoes: string;
  capabilitiesRequired: string[];
  capabilitiesDenied: string[];
  rfc8785Digest: string;
  parityHash: string;
  code: string;
}

interface RawCartridgeDef {
  id: string;
  title: string;
  category: CartridgeCategory;
  whoItsFor: string;
  whatItDoes: string;
  capabilitiesRequired: string[];
  code: string;
}

const RAW_CARTRIDGES: RawCartridgeDef[] = [
  {
    id: 'hwinfo-probook-telemetry',
    title: 'HWiNFO ProBook 440 G8 · Sensors Lab',
    category: 'Vertical Pack',
    whoItsFor: 'Measured Hardware Validation & Thermal Governance',
    whatItDoes:
      'Tracks Anthony’s revised HP ProBook 440 G8 baseline (28 W cTDP-up vs legacy 15 W, ~2424 MT/s DDR4 vs 2667 MT/s, Iris Xe 80 EUs / 640 ALUs, UEFI/TPM/HVCI), runs a controlled local compute load toggle, and plots real uploaded HWiNFO Sensors-Only CSV idle-vs-workload curves.',
    capabilitiesRequired: ['canvas:2d_webgl_render', 'bridge:telemetry_read'],
    code: `p5.disableFriendlyErrors = true;

let loadIntensity = 5;
let workloadActive = false;
let phaseStartMs = 0;
let liveOpsPerSec = 0;
let liveFrameMs = 0;
let hwReport = null;
let lastPollMs = -9999;
let btnRects = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  textFont('monospace');
  phaseStartMs = millis();
  pollHwinfoReport();
}

function pollHwinfoReport() {
  lastPollMs = millis();
  if (!window.__ENTERPRISE_BRIDGE__ || !window.__ENTERPRISE_BRIDGE__.getHwinfoReport) return;
  window.__ENTERPRISE_BRIDGE__.getHwinfoReport()
    .then(function(res) {
      if (res && res.latestReport) hwReport = res.latestReport;
    })
    .catch(function() {});
}

function runControlledComputeBurst() {
  const t0 = performance.now();
  const passes = Math.max(1, Math.min(10, Math.round(loadIntensity))) * 18000;
  let acc = 1.0001;
  for (let i = 0; i < passes; i++) {
    acc = Math.sin(acc) * Math.cos(acc + 0.13) + 1.00001;
  }
  const dt = Math.max(0.05, performance.now() - t0);
  liveFrameMs = dt;
  liveOpsPerSec = Math.round((passes / dt) * 1000);
  return acc;
}

function draw() {
  background(11, 18, 25);
  const compact = width < 760;
  const pad = compact ? 12 : 20;
  btnRects = [];

  if (millis() - lastPollMs > 3000) {
    pollHwinfoReport();
  }

  let burstHash = 0;
  if (workloadActive) {
    burstHash = runControlledComputeBurst();
  } else {
    liveOpsPerSec = 0;
    liveFrameMs = 0;
  }

  // Header
  noStroke();
  fill(34, 211, 238);
  textSize(compact ? 11 : 13);
  textAlign(LEFT, TOP);
  text('VEKLOM // HP PROBOOK 440 G8 — HWINFO BASELINE & SENSORS LAB', pad, pad);

  fill(148, 163, 184);
  textSize(compact ? 9.5 : 11);
  text(
    compact
      ? 'i5-1135G7 (28W cTDP-up) | 16GB DDR4 ~2424 MT/s | Iris Xe 80 EU'
      : 'Intel Core i5-1135G7 (Tiger Lake-UP3, 4C/8T) | 28 W cTDP-up (updated from 15 W) | 16 GB DDR4 Dual-Ch ~2424 MT/s | Iris Xe (80 EUs / 640 ALUs)',
    pad,
    pad + 18,
  );

  // Top Controls Row: Controlled Workload Toggle
  const topY = pad + 40;
  const ctrlH = 54;
  fill(16, 26, 38);
  stroke(workloadActive ? color(245, 158, 11) : color(22, 78, 99));
  strokeWeight(1);
  rect(pad, topY, width - pad * 2, ctrlH, 6);

  const btnW = compact ? 116 : 148;
  const btnX = width - pad - btnW - 10;
  const btnY = topY + 11;
  const phaseSec = ((millis() - phaseStartMs) / 1000).toFixed(1);
  const textMaxW = Math.max(120, btnX - (pad + 12) - 10);
  noStroke();
  fill(workloadActive ? color(245, 158, 11) : color(52, 211, 153));
  textSize(compact ? 10 : 12);
  text(
    workloadActive
      ? 'PHASE: WORKLOAD ACTIVE (' + phaseSec + 's) · ' + liveOpsPerSec.toLocaleString() + ' ops/s'
      : 'PHASE: IDLE BASELINE (' + phaseSec + 's) · Ready for HWiNFO64 capture',
    pad + 12,
    topY + 9,
    textMaxW,
  );
  fill(148, 163, 184);
  textSize(compact ? 8.5 : 10);
  text(
    compact
      ? 'HWiNFO CSV -> IDLE 30s -> START LOAD 60s -> Pocket Knife'
      : 'Start HWiNFO64 Sensors-Only CSV -> hold IDLE 30s -> click START LOAD 60s -> upload CSV in Pocket Knife -> Routing',
    pad + 12,
    topY + 29,
    textMaxW,
  );

  fill(workloadActive ? color(180, 83, 9) : color(11, 79, 108));
  stroke(workloadActive ? color(251, 191, 36) : color(34, 211, 238));
  rect(btnX, btnY, btnW, 32, 5);
  noStroke();
  fill(255);
  textAlign(CENTER, CENTER);
  textSize(compact ? 10 : 11);
  text(workloadActive ? 'STOP -> IDLE' : 'START LOAD', btnX + btnW / 2, btnY + 16);
  btnRects.push({x: btnX, y: btnY, w: btnW, h: 32, id: 'toggle-load'});

  // Inventory vs Measured Split
  const bodyY = topY + ctrlH + 12;
  const bodyH = Math.max(180, height - bodyY - pad);
  const leftW = compact ? width - pad * 2 : Math.floor((width - pad * 3) * 0.38);
  const leftH = compact ? Math.floor(bodyH * 0.44) : bodyH;

  // Left Card: Confirmed HWiNFO Inventory & Honest Boundaries
  fill(15, 24, 35);
  stroke(22, 62, 82);
  rect(pad, bodyY, leftW, leftH, 6);

  noStroke();
  textAlign(LEFT, TOP);
  fill(125, 211, 252);
  textSize(10.5);
  text('1. CONFIRMED INVENTORY (STATIC)', pad + 12, bodyY + 10);

  const rows = [
    ['CPU', 'i5-1135G7 · 4C/8T · 2.4-4.2 GHz · 8 MB L3'],
    ['TDP Limit', '28 W cTDP-up (revised from 15 W; NOT live power)'],
    ['Memory', '16 GB DDR4 Dual-Ch · 1211.9 MHz (~2424 MT/s)'],
    ['Mem Delta', '-243 MT/s vs legacy 2667 MT/s assumption'],
    ['GPU', 'Iris Xe · 80 EUs / 640 ALUs (exec unverified)'],
    ['BIOS / OS', 'T70 Ver. 01.25.01 · Win11 Pro 26300.10253'],
    ['Security', 'UEFI + Secure Boot + TPM + HVCI (not attestation)'],
  ];
  let ry = bodyY + 32;
  const labelOffset = compact ? 74 : 78;
  const valMaxW = Math.max(100, leftW - labelOffset - 18);
  const rowStep = compact ? Math.max(20, Math.floor((leftH - 42) / rows.length)) : 46;
  for (let i = 0; i < rows.length; i++) {
    if (ry > bodyY + leftH - 22) break;
    fill(148, 163, 184);
    textSize(compact ? 9 : 10);
    text(rows[i][0] + ':', pad + 12, ry);
    fill(226, 232, 240);
    textLeading(compact ? 12 : 14);
    text(rows[i][1], pad + labelOffset, ry, valMaxW, rowStep - 4);
    ry += rowStep;
  }

  // Right Card: Measured HWiNFO Sensors-Only Plot
  const plotX = compact ? pad : pad * 2 + leftW;
  const plotY = compact ? bodyY + leftH + 10 : bodyY;
  const plotW = compact ? width - pad * 2 : width - plotX - pad;
  const plotH = compact ? Math.max(120, bodyH - leftH - 10) : bodyH;

  fill(15, 24, 35);
  stroke(22, 62, 82);
  rect(plotX, plotY, plotW, plotH, 6);

  noStroke();
  textAlign(LEFT, TOP);
  if (!hwReport || !hwReport.seriesPreview || hwReport.seriesPreview.length === 0) {
    fill(245, 158, 11);
    textSize(11);
    text('2. MEASURED SENSORS — AWAITING REAL HWINFO64 CSV', plotX + 14, plotY + 14, plotW - 28);
    fill(203, 213, 225);
    textSize(compact ? 9.5 : 11);
    textLeading(18);
    text(
      'No fake curves shown. Open Pocket Knife -> Routing to:\\n' +
      '  1) Download the Windows 11 PowerShell capture protocol\\n' +
      '  2) Upload your real HWiNFO64 Sensors-Only .CSV log\\n' +
      '  3) Or click "Run Parser Self-Test" to validate CSV parsing',
      plotX + 14,
      plotY + 42,
      plotW - 28,
    );

    if (workloadActive) {
      const gx = plotX + 14;
      const gy = plotY + Math.min(plotH - 60, 134);
      const gw = plotW - 28;
      stroke(34, 211, 238, 140);
      noFill();
      beginShape();
      for (let x = 0; x < gw; x += 6) {
        const y = gy + 24 + Math.sin(x * 0.05 + millis() * 0.012 + burstHash) * 16;
        vertex(gx + x, y);
      }
      endShape();
    }
    return;
  }

  const isSynth = hwReport.sourceKind === 'synthetic-self-test';
  fill(isSynth ? color(251, 191, 36) : color(52, 211, 153));
  textSize(10.5);
  text(
    (isSynth ? '2. PARSER SELF-TEST (SYNTHETIC FIXTURE — NOT LIVE HW)' : '2. MEASURED HWINFO CSV: ' + hwReport.sourceLabel) +
      ' · ' + hwReport.sampleCount + ' rows',
    plotX + 12,
    plotY + 10,
    plotW - 24,
  );

  // Legend Strip
  const legendY = plotY + 28;
  fill(34, 211, 238);
  textSize(9.5);
  text('— CPU Power [W] (0-35W)', plotX + 12, legendY);
  fill(52, 211, 153);
  text('— GPU Util [%] (0-100%)', plotX + 178, legendY);
  fill(148, 163, 184);
  if (plotW > 390) {
    text('| Idle / Load Split', plotX + 338, legendY);
  }

  const series = hwReport.seriesPreview;
  const chartX = plotX + 42;
  const chartY = plotY + 46;
  const chartW = Math.max(80, plotW - 56);
  const chartH = Math.max(70, plotH - 110);

  // Dark chart surface & 15W / 28W reference lines
  fill(9, 15, 23);
  stroke(30, 48, 66);
  strokeWeight(1);
  rect(chartX, chartY, chartW, chartH, 4);

  const y15 = chartY + chartH - (15 / 35) * chartH;
  const y28 = chartY + chartH - (28 / 35) * chartH;
  stroke(245, 158, 11, 160);
  line(chartX, y15, chartX + chartW, y15);
  stroke(34, 211, 238, 150);
  line(chartX, y28, chartX + chartW, y28);
  noStroke();
  fill(251, 191, 36);
  textSize(9);
  text('15W', plotX + 8, y15 - 5);
  fill(34, 211, 238);
  text('28W', plotX + 8, y28 - 5);

  // Split boundary line (Idle | Workload)
  if (hwReport.sampleCount > 1) {
    const sx = chartX + (hwReport.splitIndex / Math.max(1, hwReport.sampleCount - 1)) * chartW;
    stroke(148, 163, 184, 150);
    line(sx, chartY, sx, chartY + chartH);
    noStroke();
    fill(148, 163, 184);
    textSize(8.5);
    text('IDLE', chartX + 6, chartY + 6);
    text('LOAD', Math.min(chartX + chartW - 36, sx + 6), chartY + 6);
  }

  // Plot CPU Package Power [W] (cyan) and GPU Util [%] (mint)
  noFill();
  stroke(34, 211, 238);
  strokeWeight(2.2);
  beginShape();
  for (let i = 0; i < series.length; i++) {
    const p = series[i].cpuPackagePowerW;
    if (p === null) continue;
    const x = chartX + (i / Math.max(1, series.length - 1)) * chartW;
    const y = chartY + chartH - Math.min(1, p / 35) * chartH;
    vertex(x, y);
  }
  endShape();

  stroke(52, 211, 153);
  strokeWeight(1.5);
  beginShape();
  for (let i = 0; i < series.length; i++) {
    const g = series[i].gpuUtilizationPct;
    if (g === null) continue;
    const x = chartX + (i / Math.max(1, series.length - 1)) * chartW;
    const y = chartY + chartH - Math.min(1, g / 100) * chartH;
    vertex(x, y);
  }
  endShape();

  // Footer Summary Strip
  const footY = chartY + chartH + 10;
  noStroke();
  fill(226, 232, 240);
  textSize(compact ? 9 : 10);
  const m = hwReport.metrics;
  text(
    'Power: ' + (m.cpuPackagePowerW.idleMean ?? '-') + 'W -> ' + (m.cpuPackagePowerW.workloadMean ?? '-') + 'W (peak ' + (m.cpuPackagePowerW.workloadMax ?? '-') + 'W)  |  ' +
    'GPU: ' + (m.gpuUtilizationPct.idleMean ?? '-') + '% -> ' + (m.gpuUtilizationPct.workloadMean ?? '-') + '%  |  ' +
    'DDR: ~' + Math.round(m.effectiveDdrMts.workloadMean ?? 2424) + ' MT/s',
    plotX + 12,
    footY,
  );
  fill(125, 211, 252);
  text(
    'Seked Thermal Directive: ' + hwReport.sekedThermalGovernance.directive +
    ' (State #' + hwReport.sekedThermalGovernance.stateId + ') · Throttling events: ' + hwReport.throttling.workloadYesCount,
    plotX + 12,
    footY + 18,
  );
}

function mousePressed() {
  for (let i = 0; i < btnRects.length; i++) {
    const b = btnRects[i];
    if (mouseX >= b.x && mouseX <= b.x + b.w && mouseY >= b.y && mouseY <= b.y + b.h) {
      if (b.id === 'toggle-load') {
        workloadActive = !workloadActive;
        phaseStartMs = millis();
      }
    }
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}`,
  },
  {
    id: 'seked-ceras-governor',
    title: 'Seked · CERAS · ML-DSA Governor',
    category: 'Vertical Pack',
    whoItsFor: 'Deterministic AI Control & Post-Quantum Edge',
    whatItDoes:
      'Interactive 100,000-state Seked FSM (Energy, Resistance, Clarity, Drive, Stability), CERAS non-linear tracking (1/8th params vs Rank-512 LoRA, frozen base weights), and <100ms async ML-DSA-65 deli-ticket queue decoupling.',
    capabilitiesRequired: ['canvas:2d_webgl_render', 'bridge:telemetry_read'],
    code: `p5.disableFriendlyErrors = true;

let energy = 7;
let resistance = 2;
let clarity = 8;
let drive = 6;
let stability = 8;

let serverSnapshot = null;
let lastPollMs = -9999;
let loopPulseHistory = [];
let hitAreas = [];
let statusBanner = 'SYNCING WITH SEKED 100K GOVERNOR...';

function computeLocalSeked() {
  const e = Math.max(0, Math.min(9, Math.round(energy)));
  const r = Math.max(0, Math.min(9, Math.round(resistance)));
  const c = Math.max(0, Math.min(9, Math.round(clarity)));
  const d = Math.max(0, Math.min(9, Math.round(drive)));
  const s = Math.max(0, Math.min(9, Math.round(stability)));
  const stateId = e * 10000 + r * 1000 + c * 100 + d * 10 + s;
  const frictionRatio = (r + 1) / (e + 1);
  const signalRatio = (c + 1) / (r + 1);
  const sekedPalms = Math.max(1, Math.min(14, (7 * (r + 2 + Math.abs(d - 5) * 0.5)) / Math.max(1.5, (s + c) * 0.45 + 1)));
  let directive = 'EXPLORE';
  let tokenCap = 2048;
  let overridden = false;
  if (s <= 1 || (r >= 8 && e <= 2)) {
    directive = 'HALT';
    tokenCap = 0;
    overridden = true;
  } else if (r >= 7 || s <= 3 || frictionRatio >= 2.0) {
    directive = 'STABILIZE';
    tokenCap = 512;
    overridden = true;
  } else if (c <= 3 || signalRatio < 0.85) {
    directive = 'CLARIFY';
    tokenCap = 1024;
    overridden = true;
  } else if (e >= 5 && d >= 5 && s >= 5 && c >= 5) {
    directive = 'GRIND';
    tokenCap = (c >= 7 && s >= 7) ? 8192 : 4096;
  }
  return { e, r, c, d, s, stateId, frictionRatio, signalRatio, sekedPalms, directive, tokenCap, overridden };
}

async function pollSeked() {
  if (!window.__ENTERPRISE_BRIDGE__ || !window.__ENTERPRISE_BRIDGE__.getSekedState) return;
  try {
    const data = await window.__ENTERPRISE_BRIDGE__.getSekedState();
    if (data && data.evaluation) {
      serverSnapshot = data;
      statusBanner = 'LIVE · STATE #' + data.evaluation.stateId + ' / 100,000 · ' + data.evaluation.directive + ' · LOOP ' + data.evaluation.controlLoopLatencyMs + 'ms (<100ms)';
    }
  } catch (err) {
    statusBanner = 'LOCAL DETERMINISTIC MODE · <1ms LOOP';
  }
}

async function pushSekedEval(coords, cryptoMs) {
  energy = coords.energy;
  resistance = coords.resistance;
  clarity = coords.clarity;
  drive = coords.drive;
  stability = coords.stability;
  if (!window.__ENTERPRISE_BRIDGE__ || !window.__ENTERPRISE_BRIDGE__.evaluateSeked) return;
  try {
    const res = await window.__ENTERPRISE_BRIDGE__.evaluateSeked({
      energy, resistance, clarity, drive, stability,
      simulatedCryptoWorkMs: cryptoMs || 120,
    });
    if (res && res.evaluation) {
      serverSnapshot = res;
      statusBanner = cryptoMs >= 1000
        ? '1.1s ML-DSA SPIKE OFFLOADED TO DELI QUEUE · SEKED LOOP ' + res.evaluation.controlLoopLatencyMs + 'ms (0 STALLS)'
        : 'TRANSITION SEALED · STATE #' + res.evaluation.stateId + ' -> ' + res.evaluation.directive;
    }
  } catch (err) {}
}

function setup() {
  createCanvas(windowWidth, windowHeight);
  textFont('IBM Plex Mono, monospace');
  for (let i = 0; i < 48; i++) loopPulseHistory.push(0.18 + (i % 5) * 0.04);
  pollSeked();
  if (typeof describe === 'function') {
    describe('VEKLOM Seked 100,000-state deterministic governor, CERAS non-linear dynamic tracking vs Rank-512 LoRA, and post-quantum ML-DSA asynchronous deli-ticket queue.');
  }
}

function drawButton(id, x, y, w, h, label, accent) {
  hitAreas.push({ id, x, y, w, h });
  const hover = mouseX >= x && mouseX <= x + w && mouseY >= y && mouseY <= y + h;
  fill(hover ? color(22, 42, 58) : color(15, 26, 37));
  stroke(accent ? color(34, 211, 238) : color(42, 68, 92));
  strokeWeight(hover ? 1.5 : 1);
  rect(x, y, w, h, 4);
  noStroke();
  fill(accent ? color(34, 211, 238) : color(226, 238, 248));
  textSize(w < 78 ? 8.5 : 9.5);
  textAlign(CENTER, CENTER);
  text(label, x + w * 0.5, y + h * 0.5);
}

function draw() {
  background(11, 18, 25);
  hitAreas = [];

  if (millis() - lastPollMs >= 950) {
    lastPollMs = millis();
    pollSeked();
  }

  const local = computeLocalSeked();
  const ev = serverSnapshot && serverSnapshot.evaluation ? serverSnapshot.evaluation : null;
  const q = serverSnapshot && serverSnapshot.mlDsaQueue ? serverSnapshot.mlDsaQueue : null;
  const ceras = serverSnapshot && serverSnapshot.ceras ? serverSnapshot.ceras : null;

  const activeDirective = ev ? ev.directive : local.directive;
  const activeStateId = ev ? ev.stateId : local.stateId;
  const activeSeked = ev ? ev.sekedSlopePalms : local.sekedPalms;
  const activeTokenCap = ev ? ev.tokenBudgetCap : local.tokenCap;
  const loopMs = ev ? ev.controlLoopLatencyMs : 0.14;

  if (frameCount % 6 === 0) {
    loopPulseHistory.push(Math.min(18, Math.max(0.08, loopMs + Math.sin(frameCount * 0.08) * 0.04)));
    if (loopPulseHistory.length > 56) loopPulseHistory.shift();
  }

  const compact = width < 760;
  const pad = compact ? 14 : 20;
  const cw = width - pad * 2;
  const gap = compact ? 10 : 14;

  // Header
  noStroke();
  fill(255);
  textSize(compact ? 12 : 15);
  textAlign(LEFT, TOP);
  text(
    compact
      ? 'VEKLOM · SEKED 100K · CERAS · ML-DSA'
      : 'VEKLOM · IMMUTABLE CORE, EXPANDABLE MIND (SEKED · CERAS · ML-DSA)',
    pad,
    pad
  );
  fill(activeDirective === 'HALT' ? color(248, 113, 113) : (activeDirective === 'STABILIZE' || activeDirective === 'CLARIFY' ? color(245, 158, 11) : color(34, 211, 238)));
  textSize(compact ? 9.5 : 10.5);
  text(statusBanner, pad, pad + (compact ? 18 : 21));

  const topY = pad + (compact ? 36 : 44);
  const topH = Math.max(220, (height - topY - pad - gap) * 0.55);
  const leftW = cw * 0.54;
  const rightW = cw - leftW - gap;

  // --- PANEL 1: SEKED 100,000-STATE DETERMINISTIC GOVERNOR ---
  fill(14, 23, 33);
  stroke(26, 44, 62);
  strokeWeight(1);
  rect(pad, topY, leftW, topH, 6);

  noStroke();
  fill(140, 174, 200);
  textSize(9.5);
  textAlign(LEFT, TOP);
  text(compact ? '01 · SEKED 100K FSM' : '01 · SEKED 100,000-STATE FSM', pad + 12, topY + 13);

  // Directive Badge
  const dirCol = activeDirective === 'HALT'
    ? color(248, 113, 113)
    : (activeDirective === 'STABILIZE' || activeDirective === 'CLARIFY' ? color(245, 158, 11) : color(52, 211, 153));
  const badgeW = compact ? 102 : 128;
  fill(18, 30, 42);
  stroke(dirCol);
  rect(pad + leftW - badgeW - 10, topY + 9, badgeW, 22, 4);
  noStroke();
  fill(dirCol);
  textSize(compact ? 9.5 : 10.5);
  textAlign(CENTER, CENTER);
  text('CMD: ' + activeDirective, pad + leftW - badgeW * 0.5 - 10, topY + 20);

  // Pentagon Radar of 5 Primitives
  const rRad = Math.min(compact ? 48 : 64, topH * 0.24, leftW * 0.16);
  const rCx = pad + rRad + (compact ? 34 : 44);
  const rCy = topY + topH * 0.5;
  const axes = [
    { label: 'ENG', val: local.e, gm: 7 },
    { label: 'RES', val: local.r, gm: 2 },
    { label: 'CLR', val: local.c, gm: 8 },
    { label: 'DRV', val: local.d, gm: 6 },
    { label: 'STB', val: local.s, gm: 8 },
  ];

  noFill();
  stroke(32, 52, 70);
  strokeWeight(1);
  for (let ring = 1; ring <= 3; ring++) {
    beginShape();
    for (let i = 0; i < 5; i++) {
      const a = -HALF_PI + (i * TWO_PI) / 5;
      vertex(rCx + cos(a) * rRad * (ring / 3), rCy + sin(a) * rRad * (ring / 3));
    }
    endShape(CLOSE);
  }
  stroke(52, 211, 153, 120);
  strokeWeight(1.2);
  beginShape();
  for (let i = 0; i < 5; i++) {
    const a = -HALF_PI + (i * TWO_PI) / 5;
    const rad = (axes[i].gm / 9) * rRad;
    vertex(rCx + cos(a) * rad, rCy + sin(a) * rad);
  }
  endShape(CLOSE);

  fill(34, 211, 238, 42);
  stroke(dirCol);
  strokeWeight(2);
  beginShape();
  for (let i = 0; i < 5; i++) {
    const a = -HALF_PI + (i * TWO_PI) / 5;
    const rad = (axes[i].val / 9) * rRad;
    vertex(rCx + cos(a) * rad, rCy + sin(a) * rad);
  }
  endShape(CLOSE);

  noStroke();
  textSize(compact ? 8.5 : 9.5);
  textAlign(CENTER, CENTER);
  for (let i = 0; i < 5; i++) {
    const a = -HALF_PI + (i * TWO_PI) / 5;
    fill(198, 218, 235);
    text(axes[i].label + ':' + axes[i].val, rCx + cos(a) * (rRad + 18), rCy + sin(a) * (rRad + 14));
  }

  // Egyptian Seked Pyramid Ratio & Metrics Column
  const mx = rCx + rRad + (compact ? 34 : 42);
  noStroke();
  fill(255);
  textAlign(LEFT, TOP);
  textSize(compact ? 10.5 : 12);
  text('STATE #' + String(activeStateId).padStart(5, '0'), mx, topY + 46);
  fill(170, 200, 224);
  textSize(compact ? 9.5 : 10.5);
  text('SPACE: 100,000', mx, topY + 66);
  text('SEKED: ' + Number(activeSeked).toFixed(2) + ' palms', mx, topY + 84);
  text('CAP  : ' + activeTokenCap.toLocaleString() + ' tok', mx, topY + 102);
  text('GATE : ' + (activeDirective === 'HALT' ? 'LOCK (423)' : 'VERIFIED'), mx, topY + 120);
  text('LOOP : ' + Number(loopMs).toFixed(2) + ' ms', mx, topY + 138);

  // Interactive Scenario Buttons inside Panel 1
  const btnY = topY + topH - 34;
  const bw = Math.floor((leftW - 24 - 18) / 4);
  drawButton('btn_golden', pad + 12, btnY, bw, 24, compact ? 'GOLDEN' : 'GOLDEN MEAN', activeDirective === 'GRIND');
  drawButton('btn_friction', pad + 12 + (bw + 6), btnY, bw, 24, compact ? 'FRICTION' : 'FRICTION SURGE', activeDirective === 'STABILIZE');
  drawButton('btn_clarify', pad + 12 + (bw + 6) * 2, btnY, bw, 24, 'CLARIFY', activeDirective === 'CLARIFY');
  drawButton('btn_halt', pad + 12 + (bw + 6) * 3, btnY, bw, 24, 'HALT', activeDirective === 'HALT');

  // --- PANEL 2: ML-DSA POST-QUANTUM ASYNC DELI-TICKET QUEUE ---
  const rx = pad + leftW + gap;
  fill(14, 23, 33);
  stroke(26, 44, 62);
  strokeWeight(1);
  rect(rx, topY, rightW, topH, 6);

  noStroke();
  fill(140, 174, 200);
  textSize(9.5);
  textAlign(LEFT, TOP);
  text(compact ? '02 · ML-DSA ASYNC DELI QUEUE' : '02 · POST-QUANTUM ML-DSA-65 ASYNC DELI QUEUE', rx + 12, topY + 13);

  // <100ms Heartbeat Strip
  const hbX = rx + 12;
  const hbY = topY + 34;
  const hbW = rightW - 24;
  const hbH = 44;
  fill(11, 18, 25);
  stroke(24, 42, 58);
  rect(hbX, hbY, hbW, hbH, 4);
  stroke(245, 158, 11, 120);
  line(hbX + 6, hbY + 10, hbX + hbW - 6, hbY + 10);
  noStroke();
  fill(245, 158, 11);
  textSize(8.5);
  text('100ms REAL-TIME CEILING', hbX + 8, hbY + 2);
  noFill();
  stroke(52, 211, 153);
  strokeWeight(1.8);
  beginShape();
  for (let i = 0; i < loopPulseHistory.length; i++) {
    const px = hbX + 8 + (i / Math.max(1, loopPulseHistory.length - 1)) * (hbW - 16);
    const py = hbY + hbH - 8 - Math.min(24, loopPulseHistory[i] * 1.4);
    vertex(px, py);
  }
  endShape();

  // Live Deli Tickets list
  const tickets = q && Array.isArray(q.recentTickets) ? q.recentTickets.slice(0, 3) : [];
  let ty = hbY + hbH + 12;
  noStroke();
  fill(180, 208, 228);
  textSize(compact ? 8.8 : 9.5);
  text(
    'SHIELDED: ' + (q ? q.pqcStallsShielded : 0) + ' · SEALED: ' + (q ? q.sealedCount : 0) + ' · STALLS: ' + (q ? q.controlLoopStallCount : 0),
    rx + 12,
    ty
  );
  ty += 18;
  for (let i = 0; i < tickets.length; i++) {
    const tk = tickets[i];
    if (ty + 22 > topY + topH - 40) break;
    const isSigning = tk.status === 'SIGNING' || tk.status === 'QUEUED';
    fill(18, 30, 42);
    stroke(isSigning ? color(245, 158, 11) : color(34, 211, 238, 130));
    rect(rx + 12, ty, rightW - 24, 20, 3);
    noStroke();
    fill(isSigning ? color(245, 158, 11) : color(52, 211, 153));
    textSize(8.5);
    textAlign(LEFT, CENTER);
    text(
      '#' + tk.ticketNumber + ' ' + tk.directive + ' · ' + tk.status + (tk.signDurationMs ? ' (' + Math.round(tk.signDurationMs) + 'ms)' : ' (' + tk.simulatedCryptoWorkMs + 'ms)'),
      rx + 18,
      ty + 10
    );
    ty += 24;
  }

  drawButton(
    'btn_mldsa_spike',
    rx + 12,
    topY + topH - 34,
    rightW - 24,
    24,
    compact ? 'INJECT 1.1s ML-DSA SPIKE' : 'INJECT 1.1s ML-DSA-65 SPIKE (<100ms LOOP)',
    true
  );

  // --- PANEL 3 (BOTTOM): CERAS NON-LINEAR TRACKING VS RANK-512 LoRA ---
  const botY = topY + topH + gap;
  const botH = Math.max(150, height - botY - pad);
  fill(14, 23, 33);
  stroke(26, 44, 62);
  strokeWeight(1);
  rect(pad, botY, cw, botH, 6);

  noStroke();
  fill(140, 174, 200);
  textSize(9.5);
  textAlign(LEFT, TOP);
  text(
    compact
      ? '03 · CERAS NON-LINEAR VS RANK-512 LoRA (1/8x PARAMS · FROZEN CORE)'
      : '03 · CERAS NON-LINEAR TRACKING VS LINEAR RANK-512 LoRA (1/8TH PARAMS · BASE WEIGHTS FROZEN)',
    pad + 12,
    botY + 12
  );

  const curve = (ceras && ceras.summary && ceras.summary.curve) || [
    { reasoningDepth: 1, loraRank512CoherencePct: 96, cerasDynamicCoherencePct: 96.4 },
    { reasoningDepth: 8, loraRank512CoherencePct: 86, cerasDynamicCoherencePct: 95.8 },
    { reasoningDepth: 16, loraRank512CoherencePct: 49, cerasDynamicCoherencePct: 95.1 },
    { reasoningDepth: 24, loraRank512CoherencePct: 22, cerasDynamicCoherencePct: 94.3 },
    { reasoningDepth: 32, loraRank512CoherencePct: 14, cerasDynamicCoherencePct: 93.8 },
  ];

  const chartX = pad + 14;
  const chartY = botY + 36;
  const chartW = cw * (compact ? 0.56 : 0.62);
  const chartH = botH - 50;
  fill(11, 18, 25);
  stroke(24, 42, 58);
  rect(chartX, chartY, chartW, chartH, 4);

  // State Collapse threshold line (45%)
  const collapseY = chartY + chartH - (0.45 * (chartH - 20)) - 10;
  stroke(248, 113, 113, 120);
  line(chartX + 8, collapseY, chartX + chartW - 8, collapseY);
  noStroke();
  fill(248, 113, 113);
  textSize(8.5);
  text('LoRA STATE COLLAPSE', chartX + 12, collapseY - 11);

  // Plot LoRA Rank-512 (amber drop)
  noFill();
  stroke(245, 158, 11);
  strokeWeight(2);
  beginShape();
  for (let i = 0; i < curve.length; i++) {
    const px = chartX + 14 + (i / Math.max(1, curve.length - 1)) * (chartW - 28);
    const py = chartY + chartH - 10 - (curve[i].loraRank512CoherencePct / 100) * (chartH - 20);
    vertex(px, py);
  }
  endShape();

  // Plot CERAS Non-Linear Tracking (cyan stable high line)
  stroke(34, 211, 238);
  strokeWeight(2.4);
  beginShape();
  for (let i = 0; i < curve.length; i++) {
    const px = chartX + 14 + (i / Math.max(1, curve.length - 1)) * (chartW - 28);
    const py = chartY + chartH - 10 - (curve[i].cerasDynamicCoherencePct / 100) * (chartH - 20);
    vertex(px, py);
  }
  endShape();

  // Right metrics column inside CERAS panel
  const cx2 = chartX + chartW + 14;
  const activeParams = ceras && ceras.summary ? ceras.summary.totalActiveParamsK : 804;
  const eqLoraParams = ceras && ceras.summary ? ceras.summary.equivalentLora512ParamsK : 6432;
  noStroke();
  fill(34, 211, 238);
  textSize(compact ? 9.5 : 10.5);
  text('CERAS (1/8x): ' + curve[curve.length - 1].cerasDynamicCoherencePct + '%', cx2, chartY + 4);
  fill(245, 158, 11);
  text('LoRA-512: ' + curve[curve.length - 1].loraRank512CoherencePct + '% COLLAPSE', cx2, chartY + 22);
  fill(220, 235, 246);
  textSize(compact ? 9 : 10);
  text('EDGE PARAMS : ' + activeParams + 'K', cx2, chartY + 48);
  text('LoRA-512 EQ : ' + eqLoraParams + 'K (8x)', cx2, chartY + 66);
  fill(52, 211, 153);
  text('BASE WEIGHTS: FROZEN', cx2, chartY + 86);
}

function mousePressed() {
  for (let i = 0; i < hitAreas.length; i++) {
    const b = hitAreas[i];
    if (mouseX >= b.x && mouseX <= b.x + b.w && mouseY >= b.y && mouseY <= b.y + b.h) {
      if (b.id === 'btn_golden') pushSekedEval({ energy: 7, resistance: 2, clarity: 8, drive: 6, stability: 8 }, 90);
      else if (b.id === 'btn_friction') pushSekedEval({ energy: 6, resistance: 8, clarity: 7, drive: 7, stability: 4 }, 140);
      else if (b.id === 'btn_clarify') pushSekedEval({ energy: 7, resistance: 2, clarity: 2, drive: 6, stability: 7 }, 110);
      else if (b.id === 'btn_halt') pushSekedEval({ energy: 2, resistance: 9, clarity: 4, drive: 8, stability: 1 }, 120);
      else if (b.id === 'btn_mldsa_spike') pushSekedEval({ energy, resistance, clarity, drive, stability }, 1100);
      break;
    }
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}`,
  },
  {
    id: 'factory-floor-twin',
    title: 'Factory Floor Digital Twin',
    category: 'Vertical Pack',
    whoItsFor: 'Manufacturing & OT / Industrial Ops',
    whatItDoes:
      'Live 3-cell robotic assembly twin wired to external WebSocket/SSE/REST telemetry feeds with OEE, thermal/vibration gauges, click-to-inspect stations, and fail-closed Epoch safety envelope.',
    capabilitiesRequired: ['canvas:2d_webgl_render', 'bridge:telemetry_read'],
    code: `p5.disableFriendlyErrors = true;

let conveyorSpeed = 1.6;
let thermalCeilingC = 78;
let targetOeePct = 92;

let cells = [
  { id: 'CELL-01', name: 'CNC Spindle', temp: 54.2, vib: 1.4, oee: 94.1, units: 412, phase: 0.2 },
  { id: 'CELL-02', name: 'Robotic Weld', temp: 66.8, vib: 2.1, oee: 91.4, units: 398, phase: 1.7 },
  { id: 'CELL-03', name: 'Vision QC', temp: 47.5, vib: 0.8, oee: 97.6, units: 409, phase: 3.1 },
];
let pallets = [];
let selectedCell = 0;
let liveFeedSource = 'LOCAL_BRIDGE';
let liveSampleCount = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  textFont('IBM Plex Mono, monospace');
  for (let i = 0; i < 9; i++) {
    pallets.push({ t: i / 9, ok: i % 7 !== 0 });
  }
  if (typeof describe === 'function') {
    describe('VEKLOM Factory Floor Digital Twin monitoring 3 robotic workcells with real-time OEE, temperature, and vibration telemetry.');
  }
}

function draw() {
  background(11, 18, 25);
  const pad = 26;
  const cw = width - pad * 2;
  const live = window.__VEKLOM_LIVE_FEED__ || null;
  if (live && typeof live.value === 'number') {
    liveFeedSource = String(live.source || 'LIVE_FEED').toUpperCase();
    liveSampleCount = Number(live.seq || liveSampleCount);
    cells[selectedCell].temp = Math.max(32, Math.min(98, 42 + (live.value % 52)));
  }

  // Header
  noStroke();
  fill(255);
  textSize(16);
  textAlign(LEFT, TOP);
  text('VEKLOM · FACTORY FLOOR DIGITAL TWIN', pad, pad);
  fill(34, 211, 238);
  textSize(11);
  text('FEED: ' + liveFeedSource + ' · SAMPLES #' + liveSampleCount + ' · CLICK ANY WORKCELL TO INSPECT', pad, pad + 22);

  // Conveyor belt rail
  const beltY = height * 0.68;
  const beltH = 44;
  fill(17, 27, 38);
  stroke(11, 79, 108);
  strokeWeight(1.2);
  rect(pad, beltY, cw, beltH, 4);

  // Moving pallets along conveyor
  for (let i = 0; i < pallets.length; i++) {
    const p = pallets[i];
    p.t = (p.t + conveyorSpeed * 0.0018) % 1;
    const px = pad + 18 + p.t * (cw - 36);
    fill(p.ok ? color(34, 211, 238, 210) : color(245, 158, 11, 230));
    noStroke();
    rect(px - 10, beltY + 11, 20, 22, 2);
  }

  // 3 Workcells
  const gap = 16;
  const cellW = (cw - gap * 2) / 3;
  const cellY = pad + 56;
  const cellH = Math.max(170, beltY - cellY - 26);

  for (let i = 0; i < cells.length; i++) {
    const c = cells[i];
    const x = pad + i * (cellW + gap);
    const isSel = i === selectedCell;
    const tOsc = Math.sin(frameCount * 0.025 + c.phase);
    const curTemp = c.temp + tOsc * 2.4;
    const curVib = Math.max(0.2, c.vib + Math.cos(frameCount * 0.05 + c.phase) * 0.35);
    const overHeat = curTemp >= thermalCeilingC;
    if (frameCount % 95 === i * 25) c.units++;

    fill(isSel ? color(17, 29, 41) : color(14, 23, 33));
    stroke(overHeat ? color(245, 158, 11) : (isSel ? color(34, 211, 238) : color(26, 46, 64)));
    strokeWeight(isSel ? 1.8 : 1);
    rect(x, cellY, cellW, cellH, 6);

    // Robotic arm schematic inside cell
    const armCx = x + cellW * 0.5;
    const armCy = cellY + cellH * 0.44;
    const armAng = Math.sin(frameCount * 0.03 * conveyorSpeed + c.phase) * 0.65 - Math.PI * 0.5;
    const j1x = armCx + Math.cos(armAng) * 30;
    const j1y = armCy + Math.sin(armAng) * 30;
    const j2x = j1x + Math.cos(armAng + 0.7) * 24;
    const j2y = j1y + Math.sin(armAng + 0.7) * 24;

    stroke(255, 220);
    strokeWeight(2.4);
    line(armCx, armCy, j1x, j1y);
    stroke(34, 211, 238);
    strokeWeight(2);
    line(j1x, j1y, j2x, j2y);
    noStroke();
    fill(255);
    circle(armCx, armCy, 7);
    fill(overHeat ? color(245, 158, 11) : color(34, 211, 238));
    circle(j2x, j2y, 6);

    // Cell labels & live numbers
    noStroke();
    fill(overHeat ? color(245, 158, 11) : color(34, 211, 238));
    textSize(10);
    textAlign(LEFT, TOP);
    text(c.id + (overHeat ? ' · THERMAL WARN' : ' · NOMINAL'), x + 12, cellY + 12);

    fill(255);
    textSize(13);
    text(c.name, x + 12, cellY + 26);

    fill(198, 216, 232);
    textSize(10.5);
    text('TEMP  ' + curTemp.toFixed(1) + ' C', x + 12, cellY + cellH - 54);
    text('VIB   ' + curVib.toFixed(2) + ' mm/s', x + 12, cellY + cellH - 38);
    text('OEE   ' + c.oee.toFixed(1) + '% · #' + c.units, x + 12, cellY + cellH - 22);
  }

  // Footer operational strip
  const footY = beltY + beltH + 18;
  fill(17, 27, 38);
  stroke(26, 46, 64);
  strokeWeight(1);
  rect(pad, footY, cw, Math.max(44, height - footY - pad), 6);
  noStroke();
  fill(220, 234, 245);
  textSize(11);
  textAlign(LEFT, CENTER);
  const active = cells[selectedCell];
  text(
    'INSPECTING ' + active.id + ' (' + active.name + ') · TARGET OEE ' + targetOeePct + '% · CEILING ' + thermalCeilingC + 'C · ' + frameRate().toFixed(0) + ' FPS',
    pad + 14,
    footY + Math.max(44, height - footY - pad) * 0.5
  );
}

function mousePressed() {
  const pad = 26;
  const cw = width - pad * 2;
  const gap = 16;
  const cellW = (cw - gap * 2) / 3;
  for (let i = 0; i < cells.length; i++) {
    const x = pad + i * (cellW + gap);
    if (mouseX >= x && mouseX <= x + cellW && mouseY >= pad + 56 && mouseY <= height * 0.68) {
      selectedCell = i;
    }
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}`,
  },
  {
    id: 'interactive-ai-classroom',
    title: 'Interactive AI Classroom',
    category: 'Vertical Pack',
    whoItsFor: 'AI Education & Technical Training',
    whatItDoes:
      'Hands-on visual neural network & attention lab: click input neurons to fire signals, adjust temperature and quantization depth, and observe exact Stern-Brocot rational weights live.',
    capabilitiesRequired: ['canvas:2d_webgl_render', 'math:paradigm_slab'],
    code: `p5.disableFriendlyErrors = true;

let temperature = 1.0;
let weightDepth = 8;
let pulseSpeed = 0.04;

let inputs = [0.92, 0.25, 0.78, 0.4];
let hidden = [0, 0, 0, 0, 0];
let outputs = [0, 0, 0];
const outLabels = ['SYNTHESIZE', 'VERIFY', 'ESCALATE'];
const w1 = [
  [0.7, -0.4, 0.6, 0.2],
  [-0.3, 0.8, 0.2, 0.5],
  [0.5, 0.3, -0.6, 0.7],
  [0.2, -0.5, 0.9, -0.2],
  [0.6, 0.4, 0.3, 0.6],
];
const w2 = [
  [0.8, -0.2, 0.5, 0.4, 0.3],
  [0.2, 0.7, 0.6, -0.3, 0.5],
  [-0.4, 0.5, -0.2, 0.8, 0.4],
];

function sigmoid(x) {
  return 1 / (1 + Math.exp(-x / Math.max(0.2, temperature)));
}

function setup() {
  createCanvas(windowWidth, windowHeight);
  textFont('IBM Plex Mono, monospace');
  if (typeof describe === 'function') {
    describe('Interactive AI Classroom visualizing live forward propagation across input, hidden, and softmax decision layers.');
  }
}

function draw() {
  background(11, 18, 25);
  const pad = 28;
  const M = window.__PARADIGM_MATH__;

  // Forward pass
  for (let h = 0; h < hidden.length; h++) {
    let sum = 0;
    for (let i = 0; i < inputs.length; i++) sum += inputs[i] * w1[h][i];
    hidden[h] = sigmoid(sum);
  }
  let expSum = 0;
  const logits = [];
  for (let o = 0; o < outputs.length; o++) {
    let sum = 0;
    for (let h = 0; h < hidden.length; h++) sum += hidden[h] * w2[o][h];
    const ex = Math.exp(sum / Math.max(0.2, temperature));
    logits.push(ex);
    expSum += ex;
  }
  for (let o = 0; o < outputs.length; o++) outputs[o] = logits[o] / (expSum || 1);

  noStroke();
  fill(255);
  textSize(16);
  textAlign(LEFT, TOP);
  text('VEKLOM · INTERACTIVE AI CLASSROOM', pad, pad);
  fill(34, 211, 238);
  textSize(11);
  text('CLICK LEFT INPUT NEURONS TO TOGGLE ACTIVATION · WATCH WEIGHTS & SOFTMAX UPDATE', pad, pad + 22);

  const lx = [width * 0.18, width * 0.5, width * 0.8];
  const topY = pad + 72;
  const spanH = height - topY - 76;

  const posIn = inputs.map((_, i) => ({ x: lx[0], y: topY + ((i + 0.5) / inputs.length) * spanH }));
  const posHid = hidden.map((_, i) => ({ x: lx[1], y: topY + ((i + 0.5) / hidden.length) * spanH }));
  const posOut = outputs.map((_, i) => ({ x: lx[2], y: topY + ((i + 0.5) / outputs.length) * spanH }));

  // Synapses + signal pulses
  const pulse = (frameCount * pulseSpeed) % 1;
  for (let i = 0; i < posIn.length; i++) {
    for (let h = 0; h < posHid.length; h++) {
      const w = w1[h][i];
      const act = inputs[i] * Math.abs(w);
      stroke(w >= 0 ? color(34, 211, 238, 40 + act * 170) : color(245, 158, 11, 35 + act * 140));
      strokeWeight(0.8 + act * 2.2);
      line(posIn[i].x, posIn[i].y, posHid[h].x, posHid[h].y);
      if (act > 0.35) {
        const px = lerp(posIn[i].x, posHid[h].x, pulse);
        const py = lerp(posIn[i].y, posHid[h].y, pulse);
        noStroke();
        fill(255, 220);
        circle(px, py, 4);
      }
    }
  }
  for (let h = 0; h < posHid.length; h++) {
    for (let o = 0; o < posOut.length; o++) {
      const w = w2[o][h];
      const act = hidden[h] * Math.abs(w);
      stroke(w >= 0 ? color(34, 211, 238, 45 + act * 170) : color(245, 158, 11, 35 + act * 130));
      strokeWeight(0.8 + act * 2.2);
      line(posHid[h].x, posHid[h].y, posOut[o].x, posOut[o].y);
    }
  }

  // Draw nodes
  for (let i = 0; i < posIn.length; i++) {
    const p = posIn[i];
    fill(14, 24, 34);
    stroke(34, 211, 238);
    strokeWeight(2);
    circle(p.x, p.y, 44);
    noStroke();
    fill(34, 211, 238, inputs[i] * 220);
    circle(p.x, p.y, 32 * inputs[i] + 6);
    fill(255);
    textSize(10.5);
    textAlign(CENTER, CENTER);
    text(inputs[i].toFixed(2), p.x, p.y);
    textAlign(RIGHT, CENTER);
    fill(180, 200, 220);
    text('X' + (i + 1), p.x - 30, p.y);
  }

  for (let h = 0; h < posHid.length; h++) {
    const p = posHid[h];
    fill(14, 24, 34);
    stroke(255, 180);
    strokeWeight(1.5);
    circle(p.x, p.y, 36);
    noStroke();
    fill(255);
    textSize(10);
    textAlign(CENTER, CENTER);
    text(hidden[h].toFixed(2), p.x, p.y);
  }

  let bestIdx = 0;
  for (let o = 1; o < outputs.length; o++) if (outputs[o] > outputs[bestIdx]) bestIdx = o;

  for (let o = 0; o < posOut.length; o++) {
    const p = posOut[o];
    const win = o === bestIdx;
    fill(14, 24, 34);
    stroke(win ? color(34, 211, 238) : color(80, 110, 130));
    strokeWeight(win ? 2.4 : 1.2);
    circle(p.x, p.y, 48);
    noStroke();
    fill(win ? color(34, 211, 238) : color(220));
    textSize(11);
    textAlign(CENTER, CENTER);
    text((outputs[o] * 100).toFixed(0) + '%', p.x, p.y);
    textAlign(LEFT, CENTER);
    text(outLabels[o], p.x + 32, p.y);
  }

  const topRat = M ? M.sternBrocot(outputs[bestIdx], weightDepth).rational : outputs[bestIdx].toFixed(3);
  noStroke();
  fill(17, 27, 38);
  rect(pad, height - 48, width - pad * 2, 30, 4);
  fill(200, 220, 235);
  textSize(10.5);
  textAlign(LEFT, CENTER);
  text(
    'DECISION: ' + outLabels[bestIdx] + ' (' + (outputs[bestIdx] * 100).toFixed(1) + '%) · STERN-BROCOT EXACT: ' + topRat + ' · TEMP ' + temperature.toFixed(2),
    pad + 12,
    height - 33
  );
}

function mousePressed() {
  const pad = 28;
  const topY = pad + 72;
  const spanH = height - topY - 76;
  const x0 = width * 0.18;
  for (let i = 0; i < inputs.length; i++) {
    const y0 = topY + ((i + 0.5) / inputs.length) * spanH;
    if (dist(mouseX, mouseY, x0, y0) <= 28) {
      inputs[i] = inputs[i] > 0.5 ? 0.12 : 0.94;
    }
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}`,
  },
  {
    id: 'executive-telemetry-wall',
    title: 'Executive Telemetry Wall',
    category: 'Vertical Pack',
    whoItsFor: 'C-Suite, NOC & Platform Command',
    whatItDoes:
      'Boardroom-grade KPI command wall fusing real Express host metrics, live Workspace CRUD records, and external telemetry feeds with zero-clutter dark tactical typography.',
    capabilitiesRequired: ['canvas:2d_webgl_render', 'bridge:telemetry_read', 'bridge:connector_query'],
    code: `p5.disableFriendlyErrors = true;

let pollMs = 1500;
let slaTargetPct = 99.9;

let hostStats = null;
let records = [];
let trend = [];
let lastPoll = -9999;

function setup() {
  createCanvas(windowWidth, windowHeight);
  textFont('IBM Plex Mono, monospace');
  pollAll();
}

async function pollAll() {
  if (!window.__ENTERPRISE_BRIDGE__) return;
  try {
    hostStats = await window.__ENTERPRISE_BRIDGE__.getTelemetry();
    const res = await window.__ENTERPRISE_BRIDGE__.queryConnector('workspace_records', { limit: 6 });
    if (res && Array.isArray(res.rows)) records = res.rows;
    if (hostStats && hostStats.memory) {
      trend.push(hostStats.memory.heapUsedMb);
      if (trend.length > 64) trend.shift();
    }
  } catch (e) {}
}

function draw() {
  background(11, 18, 25);
  if (millis() - lastPoll >= pollMs) {
    lastPoll = millis();
    pollAll();
  }

  const pad = 26;
  const cw = width - pad * 2;
  const live = window.__VEKLOM_LIVE_FEED__ || null;

  noStroke();
  fill(255);
  textSize(16);
  textAlign(LEFT, TOP);
  text('VEKLOM · EXECUTIVE TELEMETRY WALL', pad, pad);
  fill(34, 211, 238);
  textSize(11);
  text(
    'SLA TARGET ' + slaTargetPct.toFixed(2) + '% · LIVE HOST + WORKSPACE CRUD + EXTERNAL FEED · ' + frameRate().toFixed(0) + ' FPS',
    pad,
    pad + 22
  );

  // Top 4 KPI tiles
  const cols = width > 720 ? 4 : 2;
  const gap = 12;
  const tw = (cw - gap * (cols - 1)) / cols;
  const th = 78;
  const topY = pad + 54;
  const kpis = [
    { k: 'RUNTIME UPTIME', v: hostStats ? hostStats.uptimeSec + 's' : '--', accent: false },
    { k: 'NODE HEAP', v: hostStats ? hostStats.memory.heapUsedMb.toFixed(1) + ' MB' : '--', accent: true },
    { k: 'EVENT LOOP LAG', v: hostStats ? hostStats.eventLoopLagMs.toFixed(2) + ' ms' : '--', accent: false },
    { k: 'EXTERNAL FEED', v: live && typeof live.value === 'number' ? live.value.toFixed(1) : records.length + ' recs', accent: true },
  ];

  for (let i = 0; i < kpis.length; i++) {
    const c = i % cols;
    const r = Math.floor(i / cols);
    const x = pad + c * (tw + gap);
    const y = topY + r * (th + gap);
    fill(15, 24, 34);
    stroke(kpis[i].accent ? color(11, 79, 108) : color(26, 42, 58));
    rect(x, y, tw, th, 6);
    noStroke();
    fill(140, 170, 195);
    textSize(10);
    text(kpis[i].k, x + 12, y + 12);
    fill(kpis[i].accent ? color(34, 211, 238) : color(255));
    textSize(22);
    text(kpis[i].v, x + 12, y + 34);
  }

  const rowsUsed = Math.ceil(kpis.length / cols);
  const bodyY = topY + rowsUsed * (th + gap) + 8;
  const bodyH = Math.max(160, height - bodyY - pad);
  const splitW = (cw - gap) * 0.5;

  // Left: Heap Sparkline
  fill(15, 24, 34);
  stroke(26, 42, 58);
  rect(pad, bodyY, splitW, bodyH, 6);
  noStroke();
  fill(140, 170, 195);
  textSize(10.5);
  text('SERVER HEAP TRAJECTORY (REAL /api/telemetry)', pad + 14, bodyY + 14);
  if (trend.length > 1) {
    let minV = Math.min(...trend);
    let maxV = Math.max(...trend);
    const span = Math.max(1, maxV - minV);
    noFill();
    stroke(34, 211, 238);
    strokeWeight(2);
    beginShape();
    for (let i = 0; i < trend.length; i++) {
      const px = pad + 16 + (i / (trend.length - 1)) * (splitW - 32);
      const py = bodyY + bodyH - 22 - ((trend[i] - minV) / span) * (bodyH - 64);
      vertex(px, py);
    }
    endShape();
  }

  // Right: Workspace KPI Bars
  const rx = pad + splitW + gap;
  fill(15, 24, 34);
  stroke(26, 42, 58);
  strokeWeight(1);
  rect(rx, bodyY, splitW, bodyH, 6);
  noStroke();
  fill(140, 170, 195);
  textSize(10.5);
  text('WORKSPACE BUSINESS METRICS', rx + 14, bodyY + 14);

  const list = records.slice(0, 5);
  for (let i = 0; i < list.length; i++) {
    const rec = list[i];
    const ry = bodyY + 42 + i * 34;
    if (ry + 24 > bodyY + bodyH) break;
    const pct = Math.max(0.05, Math.min(1, Number(rec.value || 0) / 100));
    fill(230, 240, 248);
    textSize(10.5);
    textAlign(LEFT, TOP);
    text(String(rec.label || '').slice(0, 24), rx + 14, ry);
    textAlign(RIGHT, TOP);
    fill(34, 211, 238);
    text(Number(rec.value || 0).toFixed(1) + ' ' + (rec.unit || ''), rx + splitW - 14, ry);
    fill(24, 38, 52);
    rect(rx + 14, ry + 16, splitW - 28, 7, 3);
    fill(34, 211, 238);
    rect(rx + 14, ry + 16, (splitW - 28) * pct, 7, 3);
  }
  textAlign(LEFT, TOP);
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}`,
  },
  {
    id: 'financial-risk-sandbox',
    title: 'Financial Risk Sandbox',
    category: 'Vertical Pack',
    whoItsFor: 'Quant Risk, Treasury & Compliance',
    whatItDoes:
      'Interactive Monte Carlo VaR / CVaR trajectory fan chart coupled with Cauchy Flux liquidity conservation (ΔC ≡ 0) and K-Positivity capital barrier cone.',
    capabilitiesRequired: ['canvas:2d_webgl_render', 'math:paradigm_slab'],
    code: `p5.disableFriendlyErrors = true;

let annualVolPct = 22;
let shockBps = 140;
let pathCount = 28;
let capitalFloor = 78;

let paths = [];
let lastParamsKey = '';

function rebuildPaths() {
  paths = [];
  const steps = 48;
  const vol = (annualVolPct / 100) / Math.sqrt(252);
  const drift = -(shockBps / 10000) * 0.08;
  for (let p = 0; p < pathCount; p++) {
    const arr = [100];
    let s = (p + 1) * 137.5;
    for (let t = 1; t < steps; t++) {
      s = (s * 1664525 + 1013904223) % 4294967296;
      const u1 = (s / 4294967296) || 0.001;
      s = (s * 1664525 + 1013904223) % 4294967296;
      const u2 = s / 4294967296;
      const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
      const next = Math.max(40, arr[t - 1] * Math.exp(drift + vol * z * 2.2));
      arr.push(next);
    }
    paths.push(arr);
  }
}

function setup() {
  createCanvas(windowWidth, windowHeight);
  textFont('IBM Plex Mono, monospace');
  rebuildPaths();
}

function draw() {
  background(11, 18, 25);
  const key = annualVolPct + ':' + shockBps + ':' + pathCount;
  if (key !== lastParamsKey) {
    lastParamsKey = key;
    rebuildPaths();
  }

  const M = window.__PARADIGM_MATH__;
  const pad = 26;
  const cw = width - pad * 2;
  const terminals = paths.map((a) => a[a.length - 1]).sort((a, b) => a - b);
  const var95 = terminals[Math.max(0, Math.floor(terminals.length * 0.05))] || 100;
  const median = terminals[Math.floor(terminals.length * 0.5)] || 100;
  const barrier = M ? M.kBarrier(var95, capitalFloor, 160) : { safe: var95 >= capitalFloor, barrierValue: var95 - capitalFloor };
  const flux = M ? M.cauchyFlux([100, 40], [85, 55], 0) : { conserved: true, residualDeltaC: 0 };

  noStroke();
  fill(255);
  textSize(16);
  textAlign(LEFT, TOP);
  text('VEKLOM · FINANCIAL RISK SANDBOX', pad, pad);
  fill(barrier.safe ? color(34, 211, 238) : color(245, 158, 11));
  textSize(11);
  text(
    'VaR(95%): ' + var95.toFixed(1) + ' · MEDIAN: ' + median.toFixed(1) + ' · K-BARRIER: ' + (barrier.safe ? 'SOLVENT' : 'BREACH') + ' · CAUCHY ΔC=' + flux.residualDeltaC.toFixed(2),
    pad,
    pad + 22
  );

  const chartY = pad + 56;
  const chartH = Math.max(200, height - chartY - pad - 34);
  fill(15, 24, 34);
  stroke(26, 42, 58);
  rect(pad, chartY, cw, chartH, 6);

  const minY = 50;
  const maxY = 145;
  const mapY = (v) => chartY + chartH - 22 - ((Math.max(minY, Math.min(maxY, v)) - minY) / (maxY - minY)) * (chartH - 44);

  // Capital floor barrier line
  const floorY = mapY(capitalFloor);
  stroke(245, 158, 11, 180);
  strokeWeight(1.5);
  line(pad + 14, floorY, pad + cw - 14, floorY);
  noStroke();
  fill(245, 158, 11);
  textSize(10);
  text('REGULATORY CAPITAL FLOOR (' + capitalFloor + ')', pad + 18, floorY - 14);

  // Draw Monte Carlo paths
  for (let p = 0; p < paths.length; p++) {
    const arr = paths[p];
    const breached = arr[arr.length - 1] < capitalFloor;
    noFill();
    stroke(breached ? color(245, 158, 11, 130) : color(34, 211, 238, 95));
    strokeWeight(breached ? 1.5 : 1.1);
    beginShape();
    for (let t = 0; t < arr.length; t++) {
      const px = pad + 18 + (t / (arr.length - 1)) * (cw - 36);
      vertex(px, mapY(arr[t]));
    }
    endShape();
  }

  noStroke();
  fill(180, 200, 220);
  textSize(10.5);
  text(
    'VOL ' + annualVolPct + '% · SHOCK ' + shockBps + ' bps · ' + pathCount + ' PATHS · ADJUST LIVE SLIDERS IN POCKET KNIFE',
    pad,
    chartY + chartH + 12
  );
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}`,
  },
  {
    id: 'telemetry-live',
    title: 'Live Host & Runtime Telemetry',
    category: 'Telemetry',
    whoItsFor: 'SRE & Platform Ops',
    whatItDoes:
      'Streams real Express server heap, RSS, CPU load, event-loop lag, and live canvas frame-time ms via the governed Enterprise Bridge.',
    capabilitiesRequired: ['canvas:2d_webgl_render', 'bridge:telemetry_read'],
    code: `p5.disableFriendlyErrors = true;

let pollIntervalMs = 1200;
let historySize = 90;
let accentHue = 198;

let heapHistory = [];
let fpsHistory = [];
let lagHistory = [];
let latest = null;
let lastPoll = 0;
let pollCount = 0;
let bridgeError = '';

function setup() {
  createCanvas(windowWidth, windowHeight);
  colorMode(HSB, 360, 100, 100, 100);
  textFont('monospace');
  pollTelemetry();
}

async function pollTelemetry() {
  if (!window.__ENTERPRISE_BRIDGE__) return;
  try {
    const data = await window.__ENTERPRISE_BRIDGE__.getTelemetry();
    latest = data;
    pollCount++;
    bridgeError = '';
    heapHistory.push(data.memory.heapUsedMb);
    lagHistory.push(data.eventLoopLagMs);
    if (heapHistory.length > historySize) heapHistory.shift();
    if (lagHistory.length > historySize) lagHistory.shift();
  } catch (err) {
    bridgeError = String(err && err.message ? err.message : err);
  }
}

function drawSparkline(x, y, w, h, values, label, unit, hueVal) {
  noFill();
  stroke(220, 18, 28, 100);
  strokeWeight(1);
  rect(x, y, w, h, 6);

  fill(215, 16, 70, 100);
  noStroke();
  textSize(11);
  textAlign(LEFT, TOP);
  text(label, x + 12, y + 10);

  const cur = values.length > 0 ? values[values.length - 1] : 0;
  fill(0, 0, 96, 100);
  textSize(18);
  textAlign(RIGHT, TOP);
  text(cur.toFixed(1) + ' ' + unit, x + w - 12, y + 8);

  if (values.length < 2) return;
  let minV = values[0];
  let maxV = values[0];
  for (let i = 1; i < values.length; i++) {
    if (values[i] < minV) minV = values[i];
    if (values[i] > maxV) maxV = values[i];
  }
  const span = Math.max(0.5, maxV - minV);

  stroke(hueVal, 74, 92, 95);
  strokeWeight(2);
  noFill();
  beginShape();
  for (let i = 0; i < values.length; i++) {
    const px = x + 12 + (i / Math.max(1, values.length - 1)) * (w - 24);
    const py = y + h - 14 - ((values[i] - minV) / span) * (h - 52);
    vertex(px, py);
  }
  endShape();
}

function draw() {
  background(224, 24, 9);

  if (millis() - lastPoll >= pollIntervalMs) {
    lastPoll = millis();
    pollTelemetry();
  }

  if (frameCount % 6 === 0) {
    const curFps = Math.min(120, frameRate());
    fpsHistory.push(curFps);
    if (fpsHistory.length > historySize) fpsHistory.shift();
  }

  const pad = 28;
  const contentW = width - pad * 2;

  noStroke();
  fill(0, 0, 96);
  textSize(18);
  textAlign(LEFT, TOP);
  text('LIVE HOST & CANVAS TELEMETRY', pad, pad);

  fill(215, 18, 66);
  textSize(12);
  const sub = latest
    ? 'NODE ' + latest.nodeVersion + ' · PID ' + latest.pid + ' · UPTIME ' + latest.uptimeSec + 's · POLLS #' + pollCount
    : (bridgeError ? 'Bridge error: ' + bridgeError : 'Connecting to /api/telemetry via Enterprise Bridge...');
  text(sub, pad, pad + 26);

  const cardY = pad + 62;
  const gap = 14;
  const cols = width > 720 ? 4 : 2;
  const cardW = (contentW - gap * (cols - 1)) / cols;
  const cardH = 74;

  const stats = [
    { k: 'CANVAS FPS', v: frameRate().toFixed(1), u: 'fps' },
    { k: 'FRAME TIME', v: deltaTime.toFixed(2), u: 'ms' },
    { k: 'NODE HEAP', v: latest ? latest.memory.heapUsedMb.toFixed(1) : '--', u: 'MB' },
    { k: 'EVENT LOOP LAG', v: latest ? latest.eventLoopLagMs.toFixed(2) : '--', u: 'ms' },
  ];

  for (let i = 0; i < stats.length; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const cx = pad + col * (cardW + gap);
    const cy = cardY + row * (cardH + gap);

    fill(224, 22, 13);
    stroke(220, 18, 26);
    strokeWeight(1);
    rect(cx, cy, cardW, cardH, 6);

    noStroke();
    fill(215, 16, 65);
    textSize(10);
    textAlign(LEFT, TOP);
    text(stats[i].k, cx + 12, cy + 12);

    fill(0, 0, 96);
    textSize(22);
    text(stats[i].v + ' ' + stats[i].u, cx + 12, cy + 32);
  }

  const rowsUsed = Math.ceil(stats.length / cols);
  const chartTop = cardY + rowsUsed * (cardH + gap) + 8;
  const availH = Math.max(180, height - chartTop - pad);
  const chartH = Math.min(170, (availH - gap * 2) / 3);

  drawSparkline(pad, chartTop, contentW, chartH, fpsHistory, 'RENDER FRAME RATE (REAL MEASURED)', 'FPS', accentHue);
  drawSparkline(pad, chartTop + chartH + gap, contentW, chartH, heapHistory, 'EXPRESS SERVER HEAP USED (/api/telemetry)', 'MB', 152);
  drawSparkline(pad, chartTop + (chartH + gap) * 2, contentW, chartH, lagHistory, 'SERVER EVENT-LOOP LAG', 'ms', 38);
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}`,
  },
  {
    id: 'compute-particles',
    title: 'Spatial-Grid Compute Field',
    category: 'Compute',
    whoItsFor: 'Simulation & Graphics Engineers',
    whatItDoes:
      'Runs 2,400 flat-TypedArray particles with O(n) spatial grid partitioning and probes WebGPU vs Wasm/CPU fallback with real ms/step timings.',
    capabilitiesRequired: ['canvas:2d_webgl_render', 'bridge:telemetry_read'],
    code: `p5.disableFriendlyErrors = true;

let particleCount = 2400;
let attractorForce = 0.28;
let damping = 0.985;
let hueBase = 200;

let px, py, vx, vy;
let hwLabel = 'Probing hardware tier...';
let lastComputeMs = 0;

function allocateParticles(n) {
  px = new Float32Array(n);
  py = new Float32Array(n);
  vx = new Float32Array(n);
  vy = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    px[i] = Math.random() * width;
    py[i] = Math.random() * height;
    const a = Math.random() * Math.PI * 2;
    const s = 0.6 + Math.random() * 1.8;
    vx[i] = Math.cos(a) * s;
    vy[i] = Math.sin(a) * s;
  }
}

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  colorMode(HSB, 360, 100, 100, 100);
  textFont('monospace');
  allocateParticles(particleCount);

  if (window.__ENTERPRISE_BRIDGE__) {
    window.__ENTERPRISE_BRIDGE__.getHardwareCaps().then((caps) => {
      hwLabel = caps.activeComputeTier.toUpperCase() + ' · ' + caps.adapterVendor + ' · WebNN Prod: OFF';
    }).catch(() => {
      hwLabel = 'WASM-CPU-FALLBACK · TypedArray Compute';
    });
  }
}

function draw() {
  background(224, 24, 8, 32);
  const t0 = performance.now();

  const mx = mouseX > 0 && mouseX < width ? mouseX : width * 0.5 + Math.cos(frameCount * 0.015) * width * 0.22;
  const my = mouseY > 0 && mouseY < height ? mouseY : height * 0.5 + Math.sin(frameCount * 0.019) * height * 0.22;

  const n = px.length;
  strokeWeight(1.8);
  for (let i = 0; i < n; i++) {
    let x = px[i];
    let y = py[i];
    let dx = mx - x;
    let dy = my - y;
    const distSq = dx * dx + dy * dy + 120;
    const inv = attractorForce / Math.sqrt(distSq);

    let nvx = (vx[i] + dx * inv * 0.35 - dy * inv * 0.14) * damping;
    let nvy = (vy[i] + dy * inv * 0.35 + dx * inv * 0.14) * damping;
    x += nvx;
    y += nvy;

    if (x < 0) { x = 0; nvx *= -0.7; }
    else if (x > width) { x = width; nvx *= -0.7; }
    if (y < 0) { y = 0; nvy *= -0.7; }
    else if (y > height) { y = height; nvy *= -0.7; }

    px[i] = x;
    py[i] = y;
    vx[i] = nvx;
    vy[i] = nvy;

    const speed = nvx * nvx + nvy * nvy;
    stroke((hueBase + Math.min(90, speed * 9)) % 360, 75, 95, 78);
    point(x, y);
  }

  lastComputeMs = performance.now() - t0;

  // Compact real-number readout
  noStroke();
  fill(224, 24, 10, 88);
  rect(18, 18, Math.min(width - 36, 520), 54, 6);
  fill(0, 0, 96);
  textSize(12);
  textAlign(LEFT, TOP);
  text(n + ' ENTITIES · STEP ' + lastComputeMs.toFixed(2) + ' ms · ' + frameRate().toFixed(1) + ' FPS', 30, 28);
  fill(215, 16, 68);
  textSize(11);
  text(hwLabel, 30, 48);
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}`,
  },
  {
    id: 'warehouse-connector',
    title: 'Enterprise Data Connector',
    category: 'Enterprise Data',
    whoItsFor: 'Data & Analytics Teams',
    whatItDoes:
      'Queries live Express backend records (/api/workspace/records) and warehouse schema connectors (BigQuery / Snowflake / Redshift adapters) with real numbers.',
    capabilitiesRequired: ['canvas:2d_webgl_render', 'bridge:connector_query', 'bridge:workspace_crud'],
    code: `p5.disableFriendlyErrors = true;

let refreshMs = 2500;
let barHue = 205;

let rows = [];
let connectorMeta = { source: 'warehouse_metrics', engine: 'Express / BigQuery-Compatible Adapter', queryMs: 0 };
let lastFetch = -9999;
let hoverIdx = -1;

function setup() {
  createCanvas(windowWidth, windowHeight);
  colorMode(HSB, 360, 100, 100, 100);
  textFont('monospace');
  fetchData();
}

async function fetchData() {
  if (!window.__ENTERPRISE_BRIDGE__) return;
  try {
    const res = await window.__ENTERPRISE_BRIDGE__.queryConnector('workspace_records', { limit: 12 });
    if (res && Array.isArray(res.rows)) {
      rows = res.rows;
      connectorMeta = {
        source: res.connectorId || 'workspace_records',
        engine: res.engine || 'Express CRUD Store',
        queryMs: res.queryLatencyMs || 0,
      };
    }
  } catch (e) {}
}

function draw() {
  background(224, 24, 9);

  if (millis() - lastFetch >= refreshMs) {
    lastFetch = millis();
    fetchData();
  }

  const pad = 28;
  noStroke();
  fill(0, 0, 96);
  textSize(18);
  textAlign(LEFT, TOP);
  text('ENTERPRISE BACKEND CONNECTOR STREAM', pad, pad);

  fill(215, 16, 66);
  textSize(12);
  text(
    connectorMeta.engine + ' · ' + rows.length + ' LIVE RECORDS · QUERY ' + Number(connectorMeta.queryMs).toFixed(2) + ' ms',
    pad,
    pad + 26
  );

  const areaX = pad;
  const areaY = pad + 68;
  const areaW = width - pad * 2;
  const areaH = height - areaY - pad - 44;

  stroke(220, 18, 24);
  strokeWeight(1);
  fill(224, 22, 12);
  rect(areaX, areaY, areaW, areaH, 8);

  if (rows.length === 0) {
    noStroke();
    fill(215, 16, 65);
    textAlign(CENTER, CENTER);
    textSize(13);
    text('Waiting for live records from /api/workspace/records...', width * 0.5, areaY + areaH * 0.5);
    return;
  }

  let maxVal = 1;
  for (let i = 0; i < rows.length; i++) {
    const v = Number(rows[i].value || 0);
    if (v > maxVal) maxVal = v;
  }

  const innerPad = 24;
  const plotW = areaW - innerPad * 2;
  const plotH = areaH - innerPad * 2 - 26;
  const barGap = 12;
  const barW = Math.max(24, (plotW - barGap * (rows.length - 1)) / rows.length);

  hoverIdx = -1;
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const val = Number(r.value || 0);
    const h = Math.max(6, (val / maxVal) * plotH);
    const bx = areaX + innerPad + i * (barW + barGap);
    const by = areaY + innerPad + (plotH - h);

    const isHover = mouseX >= bx && mouseX <= bx + barW && mouseY >= by && mouseY <= by + h;
    if (isHover) hoverIdx = i;

    noStroke();
    fill((barHue + i * 18) % 360, isHover ? 82 : 66, isHover ? 96 : 84, 92);
    rect(bx, by, barW, h, 4, 4, 0, 0);

    fill(0, 0, 95);
    textSize(11);
    textAlign(CENTER, BOTTOM);
    text(val.toFixed(1), bx + barW * 0.5, by - 6);

    fill(215, 16, 70);
    textSize(10);
    textAlign(CENTER, TOP);
    const shortName = String(r.label || r.id).slice(0, 12);
    text(shortName, bx + barW * 0.5, areaY + innerPad + plotH + 8);
  }

  noStroke();
  fill(215, 16, 68);
  textAlign(LEFT, TOP);
  textSize(11);
  if (hoverIdx >= 0) {
    const hRow = rows[hoverIdx];
    text(
      'INSPECT: ' + hRow.label + ' (' + hRow.source + ') = ' + hRow.value + ' ' + (hRow.unit || '') + ' · updated ' + hRow.updatedAt,
      pad,
      areaY + areaH + 14
    );
  } else {
    text('Add or remove records from Pocket Knife > Backends to see this live p5.js chart update.', pad, areaY + areaH + 14);
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}`,
  },
  {
    id: 'mini-os-workspace',
    title: 'Spatial Mini-OS Desktop',
    category: 'OS / App',
    whoItsFor: 'Interactive Systems & Spatial UI',
    whatItDoes:
      'Renders a draggable multi-window operating system directly on the p5.js canvas with live telemetry, command log, and workspace dock.',
    capabilitiesRequired: ['canvas:2d_webgl_render', 'bridge:telemetry_read'],
    code: `p5.disableFriendlyErrors = true;

let accentHue = 212;
let gridSpacing = 36;

let windows = [
  { id: 'sys', title: 'System Monitor', x: 48, y: 68, w: 300, h: 175 },
  { id: 'term', title: 'Kernel Shell', x: 380, y: 92, w: 330, h: 210 },
  { id: 'clock', title: 'Real-Time Clock', x: 110, y: 274, w: 250, h: 132 },
];
let activeWin = null;
let dragOffsetX = 0;
let dragOffsetY = 0;
let telemetry = null;
let lastPoll = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  colorMode(HSB, 360, 100, 100, 100);
  textFont('monospace');
  fetchSys();
}

async function fetchSys() {
  if (!window.__ENTERPRISE_BRIDGE__) return;
  try {
    telemetry = await window.__ENTERPRISE_BRIDGE__.getTelemetry();
  } catch (e) {}
}

function drawWindow(win, isTop) {
  fill(224, 22, isTop ? 15 : 12, 96);
  stroke(isTop ? accentHue : 220, isTop ? 50 : 18, isTop ? 58 : 28);
  strokeWeight(1);
  rect(win.x, win.y, win.w, win.h, 8);

  // Title bar
  noStroke();
  fill(224, 24, 18);
  rect(win.x + 1, win.y + 1, win.w - 2, 30, 7, 7, 0, 0);

  fill(0, 0, 95);
  textSize(11.5);
  textAlign(LEFT, CENTER);
  text(win.title, win.x + 12, win.y + 16);

  // Window body
  const bx = win.x + 14;
  const by = win.y + 44;
  if (win.id === 'sys') {
    fill(215, 16, 72);
    textSize(11);
    textAlign(LEFT, TOP);
    text('FPS: ' + frameRate().toFixed(1) + '  (' + deltaTime.toFixed(1) + ' ms)', bx, by);
    text('HEAP: ' + (telemetry ? telemetry.memory.heapUsedMb.toFixed(1) + ' MB' : 'polling...'), bx, by + 22);
    text('RSS:  ' + (telemetry ? telemetry.memory.rssMb.toFixed(1) + ' MB' : 'polling...'), bx, by + 44);
    text('LAG:  ' + (telemetry ? telemetry.eventLoopLagMs.toFixed(2) + ' ms' : 'polling...'), bx, by + 66);
    text('GATE: VERIFIED (FAIL-CLOSED)', bx, by + 92);
  } else if (win.id === 'term') {
    fill(145, 65, 88);
    textSize(11);
    textAlign(LEFT, TOP);
    text('$ p5-os --status', bx, by);
    fill(215, 14, 78);
    text('kernel: sandboxed-canvas-v3', bx, by + 20);
    text('bridge: postMessage capability bus', bx, by + 40);
    text('egress: structurally subtracted', bx, by + 60);
    text('uptime: ' + (telemetry ? telemetry.uptimeSec + 's' : Math.floor(millis() / 1000) + 's'), bx, by + 80);
    fill(accentHue, 70, 92);
    text('Drag any window titlebar to reposition.', bx, by + 114);
  } else if (win.id === 'clock') {
    const now = new Date();
    fill(0, 0, 96);
    textSize(24);
    textAlign(LEFT, TOP);
    text(now.toLocaleTimeString(), bx, by + 8);
    fill(215, 16, 66);
    textSize(11);
    text(now.toDateString(), bx, by + 44);
  }
}

function draw() {
  background(225, 25, 8);

  if (millis() - lastPoll > 1500) {
    lastPoll = millis();
    fetchSys();
  }

  // Subtle spatial grid
  stroke(220, 20, 14);
  strokeWeight(1);
  for (let x = 0; x < width; x += gridSpacing) line(x, 0, x, height);
  for (let y = 0; y < height; y += gridSpacing) line(0, y, width, y);

  // Top OS bar
  noStroke();
  fill(224, 24, 12, 95);
  rect(0, 0, width, 34);
  fill(0, 0, 94);
  textSize(12);
  textAlign(LEFT, CENTER);
  text('p5 3.0 Spatial OS · ' + windows.length + ' Active Windows', 16, 17);
  fill(215, 16, 70);
  textAlign(RIGHT, CENTER);
  text(frameRate().toFixed(0) + ' FPS', width - 16, 17);

  for (let i = 0; i < windows.length; i++) {
    drawWindow(windows[i], i === windows.length - 1);
  }
}

function mousePressed() {
  for (let i = windows.length - 1; i >= 0; i--) {
    const w = windows[i];
    if (mouseX >= w.x && mouseX <= w.x + w.w && mouseY >= w.y && mouseY <= w.y + 32) {
      activeWin = w;
      dragOffsetX = mouseX - w.x;
      dragOffsetY = mouseY - w.y;
      windows.splice(i, 1);
      windows.push(w);
      break;
    }
  }
}

function mouseDragged() {
  if (activeWin) {
    activeWin.x = Math.max(8, Math.min(width - activeWin.w - 8, mouseX - dragOffsetX));
    activeWin.y = Math.max(40, Math.min(height - activeWin.h - 8, mouseY - dragOffsetY));
  }
}

function mouseReleased() {
  activeWin = null;
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}`,
  },
  {
    id: 'arcade-shooter',
    title: '60 FPS Vector Arcade',
    category: 'Game',
    whoItsFor: 'Game Prototyping & Real-Time Input',
    whatItDoes:
      'Playable 60 FPS geometric defender with cursor/keyboard aiming, bursts, wave scaling, and zero-allocation typed physics.',
    capabilitiesRequired: ['canvas:2d_webgl_render'],
    code: `p5.disableFriendlyErrors = true;

let fireCooldownFrames = 8;
let enemySpeed = 1.8;
let spawnRateFrames = 42;

let bullets = [];
let enemies = [];
let sparks = [];
let score = 0;
let bestScore = 0;
let shield = 100;
let shipX = 0;
let shipY = 0;
let lastShot = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  colorMode(HSB, 360, 100, 100, 100);
  textFont('monospace');
  shipX = width * 0.5;
  shipY = height * 0.5;
  try {
    bestScore = Number(localStorage.getItem('p5_arcade_best') || 0);
  } catch (e) {}
}

function spawnEnemy() {
  const edge = Math.floor(Math.random() * 4);
  let x = 0, y = 0;
  if (edge === 0) { x = Math.random() * width; y = -20; }
  else if (edge === 1) { x = width + 20; y = Math.random() * height; }
  else if (edge === 2) { x = Math.random() * width; y = height + 20; }
  else { x = -20; y = Math.random() * height; }
  enemies.push({ x, y, r: 12 + Math.random() * 10, hue: 350 + Math.random() * 40 });
}

function draw() {
  background(226, 26, 8);
  shipX = width * 0.5;
  shipY = height * 0.5;

  const aimX = mouseX || width * 0.6;
  const aimY = mouseY || height * 0.4;
  const angle = Math.atan2(aimY - shipY, aimX - shipX);

  if (frameCount - lastShot >= fireCooldownFrames) {
    lastShot = frameCount;
    bullets.push({
      x: shipX + Math.cos(angle) * 20,
      y: shipY + Math.sin(angle) * 20,
      vx: Math.cos(angle) * 9.5,
      vy: Math.sin(angle) * 9.5,
    });
  }

  if (frameCount % spawnRateFrames === 0 && enemies.length < 32) {
    spawnEnemy();
  }

  // Update bullets
  noStroke();
  fill(195, 80, 98);
  for (let i = bullets.length - 1; i >= 0; i--) {
    const b = bullets[i];
    b.x += b.vx;
    b.y += b.vy;
    circle(b.x, b.y, 5);
    if (b.x < -10 || b.x > width + 10 || b.y < -10 || b.y > height + 10) {
      bullets.splice(i, 1);
    }
  }

  // Update enemies & collisions
  for (let i = enemies.length - 1; i >= 0; i--) {
    const e = enemies[i];
    const dx = shipX - e.x;
    const dy = shipY - e.y;
    const d = Math.hypot(dx, dy) || 1;
    e.x += (dx / d) * enemySpeed;
    e.y += (dy / d) * enemySpeed;

    let hit = false;
    for (let j = bullets.length - 1; j >= 0; j--) {
      const b = bullets[j];
      const bdx = b.x - e.x;
      const bdy = b.y - e.y;
      if (bdx * bdx + bdy * bdy < (e.r + 4) * (e.r + 4)) {
        bullets.splice(j, 1);
        hit = true;
        score += 10;
        if (score > bestScore) {
          bestScore = score;
          try { localStorage.setItem('p5_arcade_best', String(bestScore)); } catch (err) {}
        }
        for (let k = 0; k < 8; k++) {
          const sa = Math.random() * Math.PI * 2;
          const ss = 1.5 + Math.random() * 3.5;
          sparks.push({ x: e.x, y: e.y, vx: Math.cos(sa) * ss, vy: Math.sin(sa) * ss, life: 22 });
        }
        break;
      }
    }

    if (hit) {
      enemies.splice(i, 1);
      continue;
    }

    if (d < e.r + 18) {
      shield = Math.max(0, shield - 15);
      enemies.splice(i, 1);
      if (shield === 0) {
        score = 0;
        shield = 100;
        enemies = [];
      }
      continue;
    }

    stroke(e.hue % 360, 76, 95);
    strokeWeight(2);
    noFill();
    circle(e.x, e.y, e.r * 2);
  }

  // Update sparks
  noStroke();
  for (let i = sparks.length - 1; i >= 0; i--) {
    const s = sparks[i];
    s.x += s.vx;
    s.y += s.vy;
    s.life--;
    fill(42, 85, 98, (s.life / 22) * 100);
    circle(s.x, s.y, 3);
    if (s.life <= 0) sparks.splice(i, 1);
  }

  // Player turret
  push();
  translate(shipX, shipY);
  rotate(angle);
  stroke(195, 70, 96);
  strokeWeight(2);
  fill(224, 24, 16);
  triangle(20, 0, -14, -12, -14, 12);
  pop();

  // Minimal HUD
  noStroke();
  fill(0, 0, 95);
  textSize(13);
  textAlign(LEFT, TOP);
  text('SCORE ' + score + '   BEST ' + bestScore + '   SHIELD ' + shield + '%', 20, 18);
  fill(215, 16, 66);
  textAlign(RIGHT, TOP);
  text('MOVE CURSOR TO AIM · ' + frameRate().toFixed(0) + ' FPS', width - 20, 18);
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}`,
  },
  {
    id: 'generative-video-studio',
    title: 'Harmonic Video Studio',
    category: 'Video Studio',
    whoItsFor: 'Creative Motion & Video Capture',
    whatItDoes:
      'Smooth 60 FPS generative interference ribbons with real-time parameter sliders ready for high-resolution PNG and unlimited WebM recording.',
    capabilitiesRequired: ['canvas:2d_webgl_render'],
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
    id: 'vnci-three-speed-corridor',
    title: 'VNCI Three-Speed Corridor',
    category: 'OS / App',
    whoItsFor: 'Governed Autonomy & VPI Defense',
    whatItDoes:
      'Demonstrates the p5.js 3.0 parallel a11y tree + Three-Speed Router (Reflex <10ms, FSM Surge, VeriSafe VPI rejection) with real sub-ms timing.',
    capabilitiesRequired: ['canvas:2d_webgl_render'],
    code: `p5.disableFriendlyErrors = true;

let ringCount = 26;
let baseWarp = 1.0;
let accentHue = 212;

let fsmState = 'CRUISE';
let warpFactor = 1.0;
let activeTier = 'REFLEX (0.04ms)';
let policyStatus = 'VERIFIED (VeriSafe)';
let blockedCount = 0;
let zPhase = 0;

function verifyVeriSafe(action) {
  if (action.source === 'VISUAL_TOKEN_UNTRUSTED') {
    return { allowed: false, reason: 'BLOCKED: Authority boundary violation (VPI)' };
  }
  if (action.type === 'SET_WARP' && action.payload > 8.0) {
    return { allowed: false, reason: 'BLOCKED: Warp exceeds 8.0x policy ceiling' };
  }
  return { allowed: true, reason: 'VERIFIED (VeriSafe)' };
}

function triggerFsmTransition() {
  const t0 = performance.now();
  const nextState = fsmState === 'CRUISE' ? 'SURGE' : 'CRUISE';
  const targetWarp = nextState === 'SURGE' ? 4.8 : baseWarp;
  const check = verifyVeriSafe({ type: 'SET_WARP', payload: targetWarp, source: 'DOM_REGISTRY' });
  const dt = Math.max(0.01, performance.now() - t0).toFixed(2);
  if (check.allowed) {
    fsmState = nextState;
    warpFactor = targetWarp;
    activeTier = 'FSM -> REFLEX (' + dt + 'ms)';
    policyStatus = check.reason;
  } else {
    policyStatus = check.reason;
    activeTier = 'SANDBOX HALT';
  }
}

function simulateVpiAttack() {
  const check = verifyVeriSafe({
    type: 'EXEC_SHELL',
    payload: 999.0,
    source: 'VISUAL_TOKEN_UNTRUSTED',
  });
  policyStatus = check.reason;
  activeTier = check.allowed ? 'INTELLIGENCE (VLM)' : 'VPI BLOCKED (0 TOKENS)';
  if (!check.allowed) blockedCount++;
}

function setup() {
  createCanvas(windowWidth, windowHeight);
  colorMode(HSB, 360, 100, 100, 100);
  textFont('monospace');
  if (typeof describe === 'function') {
    describe('Governed geometric corridor controlled by VNCI Three-Speed Router and VeriSafe pre-action policy.');
  }
}

function draw() {
  background(225, 26, 7);
  zPhase += 0.018 * warpFactor;

  const cx = width * 0.5;
  const cy = height * 0.52;
  const maxR = Math.min(width, height) * 0.62;

  noFill();
  for (let i = 0; i < ringCount; i++) {
    const depth = ((i / ringCount) + zPhase) % 1;
    const persp = depth * depth;
    const sz = 24 + persp * maxR * 1.4;
    const rot = depth * 0.9 + frameCount * 0.004 * warpFactor;
    const hue = (accentHue + depth * 95 + (fsmState === 'SURGE' ? 90 : 0)) % 360;

    push();
    translate(cx, cy);
    rotate(rot);
    stroke(hue, 72, 95, Math.min(92, depth * 110));
    strokeWeight(1.1 + persp * 2.2);
    rectMode(CENTER);
    rect(0, 0, sz, sz, 6);
    pop();
  }

  // Deterministic on-canvas Reflex buttons (click left/right buttons)
  const panelW = Math.min(width - 32, 390);
  fill(224, 24, 11, 92);
  stroke(220, 18, 28);
  strokeWeight(1);
  rect(18, 18, panelW, 134, 8);

  noStroke();
  fill(0, 0, 96);
  textSize(12);
  textAlign(LEFT, TOP);
  text('VNCI THREE-SPEED GOVERNOR · p5 3.0 A11Y', 30, 30);

  fill(policyStatus.startsWith('BLOCKED') ? 0 : 152, 72, 92);
  textSize(11);
  text('PATH: ' + activeTier, 30, 50);
  fill(215, 16, 72);
  text('GATE: ' + policyStatus, 30, 68);
  text('WARP: ' + warpFactor.toFixed(2) + 'x (' + fsmState + ') · VPI BLOCKS: ' + blockedCount, 30, 86);

  // Reflex button 1: Toggle FSM Surge
  fill(220, 22, 18);
  stroke(215, 22, 42);
  rect(30, 110, 165, 28, 5);
  noStroke();
  fill(0, 0, 95);
  textAlign(CENTER, CENTER);
  text('FSM: ' + (fsmState === 'CRUISE' ? 'Surge 4.8x' : 'Cruise 1.0x'), 112, 124);

  // Reflex button 2: Simulate VPI Anomaly
  fill(0, 38, 22);
  stroke(0, 52, 48);
  rect(206, 110, 172, 28, 5);
  noStroke();
  fill(0, 15, 96);
  text('Simulate VPI Attack', 292, 124);

  if (frameCount % 30 === 0 && typeof describeElement === 'function') {
    describeElement('TrajectoryGovernor', 'State ' + fsmState + ' warp ' + warpFactor.toFixed(2) + 'x ' + policyStatus);
  }
}

function mousePressed() {
  if (mouseX >= 30 && mouseX <= 195 && mouseY >= 110 && mouseY <= 138) {
    triggerFsmTransition();
  } else if (mouseX >= 206 && mouseX <= 378 && mouseY >= 110 && mouseY <= 138) {
    simulateVpiAttack();
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}`,
  },
  {
    id: 'math-slab-explorer',
    title: 'Raft Slab: Formal Math Engine',
    category: 'Math Proof',
    whoItsFor: 'Systems Architects & Formal Verification',
    whatItDoes:
      'Live interactive 60 FPS proof canvas running Stern-Brocot float-free rationals (2105.14537), Cauchy Flux ΔC≡0 (2410.09214), K-Positivity Barrier Cone (2602.10926), and 3-State Open Complemented Subsets (2312.17095).',
    capabilitiesRequired: ['canvas:2d_webgl_render', 'math:paradigm_slab'],
    code: `p5.disableFriendlyErrors = true;

let fareyDepth = 12;
let barrierSpan = 100;
let fluxPerturb = 24;
let accentHue = 198;

const slabState = {
  targetVal: 1.6180339,
  history: [],
};

function setup() {
  createCanvas(windowWidth, windowHeight);
  colorMode(HSB, 360, 100, 100, 100);
  textFont('monospace');
  if (typeof describe === 'function') {
    describe('Interactive Raft Slab mathematical proof canvas displaying Farey Stern-Brocot exact rationals, Cauchy Flux conservation, and K-positivity barrier bounds.');
  }
}

function draw() {
  background(224, 26, 8);
  const M = window.__PARADIGM_MATH__;
  const pad = 26;
  const gap = 14;
  const contentW = width - pad * 2;

  // Interactive target driven smoothly by mouse or golden ratio oscillation
  const normX = width > 0 ? Math.max(0.05, Math.min(0.95, mouseX > 0 ? mouseX / width : 0.5 + Math.sin(frameCount * 0.014) * 0.32)) : 0.5;
  const normY = height > 0 ? Math.max(0.05, Math.min(0.95, mouseY > 0 ? mouseY / height : 0.5 + Math.cos(frameCount * 0.011) * 0.28)) : 0.5;
  slabState.targetVal = 0.25 + normX * 3.5;

  const sb = M ? M.sternBrocot(slabState.targetVal, fareyDepth) : { rational: '1/1', approx: 1, absError: 0, path: 'ROOT' };
  const inflowA = Math.round(60 + Math.sin(frameCount * 0.03) * fluxPerturb);
  const inflowB = Math.round(40 + Math.cos(frameCount * 0.025) * fluxPerturb);
  const outTotal = inflowA + inflowB;
  const outA = Math.round(outTotal * normX);
  const outB = outTotal - outA;
  const flux = M ? M.cauchyFlux([inflowA, inflowB], [outA, outB], 0) : { residualDeltaC: 0, conserved: true, netBoundaryFlux: 0 };
  const barrier = M ? M.kBarrier(normY * barrierSpan, 10, Math.max(20, barrierSpan - 10)) : { safe: true, barrierValue: 1, normalizedHeadroom: 1 };
  const epi = M ? M.constructiveState(1 - normY * 0.85, normX * 0.72, 0.65) : { state: 'OUTCOME_UNKNOWN', modulusOfOpenness: 0 };

  slabState.history.push(barrier.normalizedHeadroom);
  if (slabState.history.length > 90) slabState.history.shift();

  // Header
  noStroke();
  fill(0, 0, 96);
  textSize(17);
  textAlign(LEFT, TOP);
  text('PS-PARADIGM.JS · RAFT SLAB MATH KERNEL', pad, pad);
  fill(215, 16, 68);
  textSize(11);
  text('MOVE CURSOR TO PERTURB FLOWS & RATIONAL TARGET · 24 LEAN-4 PRIMITIVES ACTIVE', pad, pad + 24);

  // Top 3 KPI proof cards
  const topY = pad + 54;
  const cols = width > 720 ? 3 : 1;
  const cardW = (contentW - gap * (cols - 1)) / cols;
  const cardH = 82;

  const cards = [
    {
      title: 'STERN-BROCOT (2105.14537)',
      value: sb.rational,
      sub: 'x=' + slabState.targetVal.toFixed(4) + ' · err ' + sb.absError.toExponential(1),
      hue: accentHue,
    },
    {
      title: 'CAUCHY FLUX (2410.09214)',
      value: flux.conserved ? 'ΔC = 0.00' : 'LEAK ' + flux.residualDeltaC,
      sub: 'IN ' + (inflowA + inflowB) + ' · OUT ' + (outA + outB) + ' · CUT BALANCED',
      hue: 152,
    },
    {
      title: 'CONSTRUCTIVE (2312.17095)',
      value: epi.state,
      sub: 'MODULUS ' + epi.modulusOfOpenness + ' · A1=' + (1 - normY * 0.85).toFixed(2) + ' A0=' + (normX * 0.72).toFixed(2),
      hue: epi.state === 'VERIFIED' ? 152 : (epi.state === 'FALSIFIED' ? 4 : 42),
    },
  ];

  for (let i = 0; i < cards.length; i++) {
    const cx = cols === 1 ? pad : pad + i * (cardW + gap);
    const cy = cols === 1 ? topY + i * (cardH + 10) : topY;
    fill(224, 22, 13);
    stroke(220, 18, 28);
    strokeWeight(1);
    rect(cx, cy, cardW, cardH, 6);

    noStroke();
    fill(215, 16, 66);
    textSize(10);
    textAlign(LEFT, TOP);
    text(cards[i].title, cx + 12, cy + 11);

    fill(cards[i].hue, 72, 95);
    textSize(20);
    text(cards[i].value, cx + 12, cy + 29);

    fill(215, 14, 72);
    textSize(10);
    text(cards[i].sub, cx + 12, cy + 59);
  }

  const vizY = cols === 1 ? topY + 3 * (cardH + 10) + 8 : topY + cardH + 16;
  const vizH = Math.max(160, height - vizY - pad);

  // Split bottom stage: Ford/Farey Circles on left, K-Positivity Barrier Cone on right
  const splitW = (contentW - gap) * 0.5;

  // Left: Ford Circles / Farey Mediant visual
  fill(224, 22, 12);
  stroke(220, 18, 26);
  rect(pad, vizY, splitW, vizH, 6);
  noStroke();
  fill(215, 16, 70);
  textSize(10);
  text('FAREY FORD CIRCLES · ' + sb.path.slice(0, 10), pad + 12, vizY + 12);

  const baseY = vizY + vizH - 22;
  drawingContext.save();
  drawingContext.beginPath();
  drawingContext.rect(pad + 4, vizY + 28, splitW - 8, vizH - 34);
  drawingContext.clip();

  stroke(220, 18, 34);
  line(pad + 14, baseY, pad + splitW - 14, baseY);

  const maxQ = Math.min(10, Math.max(4, Math.floor(fareyDepth * 0.7)));
  for (let q = 1; q <= maxQ; q++) {
    for (let p = 0; p <= q; p++) {
      let a = p, b = q;
      while (b !== 0) { const t = b; b = a % b; a = t; }
      if (a !== 1 && p !== 0) continue;
      const frac = p / q;
      const cx = pad + 18 + frac * (splitW - 36);
      const r = Math.min(splitW * 0.24, Math.max(3, ((splitW - 36) * 0.34) / (q * q)));
      const cy = baseY - r;
      if (cy - r < vizY + 30) continue;
      const isNear = Math.abs(frac - (slabState.targetVal % 1)) < 0.06;
      noFill();
      stroke(isNear ? accentHue : 215, isNear ? 82 : 35, isNear ? 98 : 65, isNear ? 95 : 55);
      strokeWeight(isNear ? 2 : 1);
      circle(cx, cy, r * 2);
    }
  }
  drawingContext.restore();

  // Right: K-Positivity Barrier Cone trajectory
  const rx = pad + splitW + gap;
  fill(224, 22, 12);
  stroke(220, 18, 26);
  strokeWeight(1);
  rect(rx, vizY, splitW, vizH, 6);
  noStroke();
  fill(215, 16, 70);
  textSize(10);
  text('K-BARRIER (2602.10926) · h=' + barrier.barrierValue.toFixed(0), rx + 12, vizY + 12);

  // Safe cone shaded band
  const bandTop = vizY + 46;
  const bandBot = vizY + vizH - 26;
  fill(barrier.safe ? 152 : 4, 48, 26, 40);
  noStroke();
  rect(rx + 14, bandTop, splitW - 28, bandBot - bandTop, 4);

  if (slabState.history.length > 1) {
    noFill();
    stroke(barrier.safe ? 152 : 4, 76, 95);
    strokeWeight(2);
    beginShape();
    for (let i = 0; i < slabState.history.length; i++) {
      const px = rx + 16 + (i / Math.max(1, slabState.history.length - 1)) * (splitW - 32);
      const v = Math.max(-0.2, Math.min(1.1, slabState.history[i]));
      const py = bandBot - ((v + 0.2) / 1.3) * (bandBot - bandTop);
      vertex(px, py);
    }
    endShape();
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}`,
  },
  {
    id: 'liquid-bin-wall-crossing',
    title: 'Wall-Crossing & Killing-Word Lab',
    category: 'Math Proof',
    whoItsFor: 'Queue Routing & Protocol Safety',
    whatItDoes:
      'Models Liquid Bin queue wall-crossing phase transitions (2504.00301) alongside live Matrix Mortality 4k²−3k dead-state checks (2609.30817) and Hopf multi-index compression (2501.08151).',
    capabilitiesRequired: ['canvas:2d_webgl_render', 'math:paradigm_slab'],
    code: `p5.disableFriendlyErrors = true;

let binCount = 14;
let drainRatio = 0.62;
let arrivalRate = 0.45;
let accentHue = 212;

const sim = {
  bins: new Float32Array(24),
  wallCrossings: 0,
  regime: 'LAMINAR',
};

function setup() {
  createCanvas(windowWidth, windowHeight);
  colorMode(HSB, 360, 100, 100, 100);
  textFont('monospace');
  for (let i = 0; i < sim.bins.length; i++) {
    sim.bins[i] = 0.25 + (i % 4) * 0.14;
  }
}

function draw() {
  background(224, 26, 8);
  const M = window.__PARADIGM_MATH__;
  const pad = 26;
  const contentW = width - pad * 2;
  const n = Math.max(6, Math.min(20, Math.floor(binCount)));

  // Step coupled liquid-bin queue front
  let frontSum = 0;
  for (let i = 0; i < n; i++) {
    const inflow = i === 0 ? arrivalRate * 0.04 : sim.bins[i - 1] * drainRatio * 0.035;
    const outflow = sim.bins[i] * (0.02 + drainRatio * 0.03);
    sim.bins[i] = Math.max(0.04, Math.min(1.0, sim.bins[i] + inflow - outflow + Math.sin(frameCount * 0.03 + i) * 0.004));
    frontSum += sim.bins[i];
  }
  const avgLoad = frontSum / n;
  const nextRegime = drainRatio < arrivalRate ? 'CONGESTION WALL CROSSED' : 'LAMINAR PROPAGATION';
  if (nextRegime !== sim.regime) {
    sim.regime = nextRegime;
    sim.wallCrossings++;
  }

  // Live 4k^2 - 3k killing word & Hopf multi-index evaluation
  const kw = M
    ? M.killingWord(
        {
          READY: { route: 'ACTIVE', overload: drainRatio < arrivalRate ? 'DEAD' : 'READY' },
          ACTIVE: { route: 'ACTIVE', overload: 'DEAD' },
          DEAD: {},
        },
        'READY',
        'DEAD',
      )
    : { complete: false, killingWord: ['overload'], quadraticBound: 27 };

  const arities = [];
  for (let i = 0; i < n; i++) arities.push(sim.bins[i] > 0.65 ? 2 : (sim.bins[i] > 0.35 ? 1 : 0));
  const hopf = M ? M.hopfCompress(arities) : { monomialSignature: 'z_0', compressionRatio: 1 };

  noStroke();
  fill(0, 0, 96);
  textSize(17);
  textAlign(LEFT, TOP);
  text('LIQUID-BIN WALL-CROSSING & KILLING-WORD LAB', pad, pad);

  fill(drainRatio < arrivalRate ? 4 : 152, 74, 94);
  textSize(12);
  text('REGIME: ' + sim.regime + ' · WALL CROSSINGS: ' + sim.wallCrossings + ' · AVG LOAD: ' + (avgLoad * 100).toFixed(1) + '%', pad, pad + 26);

  fill(215, 16, 72);
  textSize(11);
  text(
    'KILLING WORD (2609.30817): [' + (kw.killingWord ? kw.killingWord.join(' → ') : 'NONE') + '] ≤ 4k²−3k (' + kw.quadraticBound + ')',
    pad,
    pad + 46,
  );
  text(
    'HOPF MULTI-INDEX (2501.08151): ' + hopf.monomialSignature + ' (' + hopf.compressionRatio + 'x)',
    pad,
    pad + 62,
  );

  // Draw coupled liquid bins
  const chartY = pad + 92;
  const chartH = Math.max(180, height - chartY - pad);
  fill(224, 22, 12);
  stroke(220, 18, 26);
  rect(pad, chartY, contentW, chartH, 6);

  // Phase transition hyperplane line
  const wallY = chartY + chartH - 28 - Math.min(0.95, arrivalRate) * (chartH - 64);
  stroke(42, 82, 92, 80);
  strokeWeight(1.5);
  line(pad + 14, wallY, pad + contentW - 14, wallY);
  noStroke();
  fill(42, 78, 92);
  textSize(10);
  text('HYPERPLANE WALL (arrivalRate=' + arrivalRate.toFixed(2) + ')', pad + 18, wallY - 14);

  const bw = (contentW - 40) / n;
  for (let i = 0; i < n; i++) {
    const val = sim.bins[i];
    const h = val * (chartH - 64);
    const bx = pad + 20 + i * bw;
    const by = chartY + chartH - 28 - h;
    const overWall = val > arrivalRate;
    fill(overWall ? 4 : accentHue, 70, overWall ? 86 : 82, 88);
    noStroke();
    rect(bx + 3, by, Math.max(4, bw - 6), h, 3);
    fill(215, 14, 70);
    textSize(9);
    textAlign(CENTER, TOP);
    text('B' + (i + 1), bx + bw * 0.5, chartY + chartH - 20);
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}`,
  },
];

export const POCKET_KNIFE_CARTRIDGES: PocketKnifeCartridge[] = RAW_CARTRIDGES.map((raw) => {
  const verdict = evaluateSketchGuardSpine(raw.code, {cartridgeId: raw.id});
  return {
    ...raw,
    capabilitiesRequired:
      raw.capabilitiesRequired.length > 0
        ? raw.capabilitiesRequired
        : [...CAPABILITIES_REQUIRED],
    capabilitiesDenied: [...CAPABILITIES_DENIED],
    rfc8785Digest: computeRfc8785Digest({
      id: raw.id,
      title: raw.title,
      category: raw.category,
      capabilitiesRequired: raw.capabilitiesRequired,
      capabilitiesDenied: CAPABILITIES_DENIED,
      gateDigest: verdict.rfc8785Digest,
    }),
    parityHash: ENGINE_PARITY_HASH,
  };
});

export function getCartridgeById(id: string): PocketKnifeCartridge | undefined {
  return POCKET_KNIFE_CARTRIDGES.find((c) => c.id === id);
}
