/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type DiagnosticSeverity = 'high' | 'medium' | 'low';

export interface PerformanceDiagnostic {
  id: string;
  title: string;
  severity: DiagnosticSeverity;
  category:
    | 'Big O Complexity'
    | 'Memory Allocation'
    | 'Friendly Error System'
    | 'Console Overhead'
    | 'Native JS Math'
    | 'Frontloading'
    | 'Image & Pixels';
  line?: number;
  summary: string;
  recommendation: string;
  autoFixable: boolean;
}

export interface SketchAnalysisResult {
  diagnostics: PerformanceDiagnostic[];
  hasFesDisabled: boolean;
  hasNestedLoop: boolean;
  estimatedComplexity: 'O(1)' | 'O(n)' | 'O(n²)';
  safeFixCount: number;
}

export interface SketchParameter {
  name: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  line: number;
}

export interface BenchmarkSketch {
  id: string;
  title: string;
  subtitle: string;
  category: 'Benchmark' | 'Starter Deck';
  complexityLabel: string;
  code: string;
}

function extractFunctionBody(code: string, fnName: string): {body: string; startLine: number} | null {
  const regex = new RegExp(`function\\s+${fnName}\\s*\\([^)]*\\)\\s*\\{`);
  const match = regex.exec(code);
  if (!match) return null;

  const startIdx = match.index + match[0].length;
  const startLine = code.slice(0, match.index).split('\n').length;
  let depth = 1;
  let i = startIdx;
  while (i < code.length && depth > 0) {
    const ch = code[i];
    if (ch === '{') depth++;
    else if (ch === '}') depth--;
    i++;
  }
  return {
    body: code.slice(startIdx, Math.max(startIdx, i - 1)),
    startLine,
  };
}

function findLineNumber(code: string, index: number): number {
  return code.slice(0, Math.max(0, index)).split('\n').length;
}

/**
 * Statically analyzes a p5.js sketch for common performance bottlenecks
 * covered in "How to Optimize Your Sketches".
 */
export function analyzeSketchPerformance(code: string): SketchAnalysisResult {
  const diagnostics: PerformanceDiagnostic[] = [];
  const trimmed = code.trim();
  if (!trimmed) {
    return {
      diagnostics: [],
      hasFesDisabled: false,
      hasNestedLoop: false,
      estimatedComplexity: 'O(1)',
      safeFixCount: 0,
    };
  }

  // Strip single-line and block comments for structural checks while keeping line counts aligned
  const stripped = code
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
    .replace(/\/\/[^\n]*/g, (m) => ' '.repeat(m.length));

  // 1. Friendly Error System (FES) check
  const hasFesDisabled = /p5\.disableFriendlyErrors\s*=\s*true/.test(stripped);
  if (!hasFesDisabled) {
    diagnostics.push({
      id: 'disable-fes',
      title: 'Friendly Error System is enabled',
      severity: 'low',
      category: 'Friendly Error System',
      line: 1,
      summary:
        'Non-minified p5.js builds run argument checks on every call via FES, which can add up to ~10x overhead.',
      recommendation:
        'Add `p5.disableFriendlyErrors = true;` at the top of the sketch once debugging is complete.',
      autoFixable: true,
    });
  }

  // 2. Nested loops / O(n^2) pairwise complexity detection
  // Exclude spatial-partitioned bucket loops (grid/cell/bucket) and stepped screen-coordinate drawing loops (x += step)
  const usesSpatialPartitioning = /\b(grid|bucket|buckets|quadtree|cellSize|spatial)\b/i.test(
    stripped,
  );
  const pairwiseLoopRe =
    /\bfor\s*\([^)]*\)\s*\{[\s\S]{0,600}?\bfor\s*\(\s*(?:let|var|const)?\s*\w+\s*=\s*(?:\w+\s*\+\s*1|0)\s*;[^)]*(?:\.length|numParticles|count)\b[^)]*\)/;
  const nestedMatch = !usesSpatialPartitioning ? pairwiseLoopRe.exec(stripped) : null;
  const hasNestedLoop = Boolean(nestedMatch);
  if (nestedMatch) {
    diagnostics.push({
      id: 'nested-loop-on2',
      title: 'Nested loop detected (O(n²) complexity risk)',
      severity: 'high',
      category: 'Big O Complexity',
      line: findLineNumber(code, nestedMatch.index),
      summary:
        'Nested loops compare every pair of elements (e.g. 1,000 particles = ~1,000,000 checks per frame), quickly dragging frame rate below 30 FPS.',
      recommendation:
        'Reduce particle count or introduce spatial partitioning (grid cells) so entities only check nearby neighbors.',
      autoFixable: false,
    });
  }

  // 3. p5.Vector .copy() allocations inside loops
  const vectorCopyRe = /\bfor\s*\([^)]*\)\s*\{[\s\S]{0,1200}?\.copy\s*\(\s*\)/;
  const vectorCopyMatch = vectorCopyRe.exec(stripped);
  if (vectorCopyMatch) {
    const copyOffset = vectorCopyMatch[0].indexOf('.copy');
    diagnostics.push({
      id: 'vector-copy-in-loop',
      title: 'Vector .copy() allocation inside loop',
      severity: 'high',
      category: 'Memory Allocation',
      line: findLineNumber(code, vectorCopyMatch.index + copyOffset),
      summary:
        'Calling p5.Vector.copy() inside an iterative loop allocates new objects every frame, triggering heavy GC overhead.',
      recommendation:
        'Use scalar dx/dy math or mutate reusable scratch vectors in place instead of calling .copy().',
      autoFixable: false,
    });
  }

  // 4. console.log() or print() inside draw()
  const drawBlock = extractFunctionBody(stripped, 'draw');
  if (drawBlock) {
    const logMatch = /\b(console\.log|print)\s*\(/.exec(drawBlock.body);
    if (logMatch) {
      const offsetLines = drawBlock.body.slice(0, logMatch.index).split('\n').length - 1;
      diagnostics.push({
        id: 'console-in-draw',
        title: `${logMatch[1]}() called inside draw()`,
        severity: 'medium',
        category: 'Console Overhead',
        line: drawBlock.startLine + offsetLines,
        summary:
          'Logging on every frame serializes values to DevTools 60 times per second and noticeably degrades frame rate.',
        recommendation:
          'Remove console.log()/print() from draw(), or sample periodically using frameCount % 60 === 0.',
        autoFixable: true,
      });
    }

    // 5. Heavy setup work inside draw()
    const frontloadMatch = /\b(loadImage|loadFont|loadJSON|loadSound|createGraphics)\s*\(/.exec(
      drawBlock.body,
    );
    if (frontloadMatch) {
      const offsetLines = drawBlock.body.slice(0, frontloadMatch.index).split('\n').length - 1;
      diagnostics.push({
        id: 'frontload-draw',
        title: `${frontloadMatch[1]}() executed inside draw()`,
        severity: 'high',
        category: 'Frontloading',
        line: drawBlock.startLine + offsetLines,
        summary:
          'Resource loading or offscreen buffer creation inside draw() repeats expensive work every frame.',
        recommendation:
          'Move asset loading to preload() and buffer initialization to setup() so draw() stays fast.',
        autoFixable: false,
      });
    }
  }

  // 6. Native JS Math opportunities inside loops
  const loopMathRe = /\bfor\s*\([^)]*\)\s*\{[\s\S]{0,800}?(?<!Math\.)\b(random|min|max)\s*\(/;
  const loopMathMatch = loopMathRe.exec(stripped);
  if (loopMathMatch) {
    const fnName = loopMathMatch[1];
    diagnostics.push({
      id: 'native-js-math',
      title: `p5.js ${fnName}() used inside a tight loop`,
      severity: 'low',
      category: 'Native JS Math',
      line: findLineNumber(code, loopMathMatch.index),
      summary:
        'p5.js wrapper helpers perform argument polymorphism checks; native Math.random(), Math.min(), and Math.max() are ~30-40% faster across millions of iterations.',
      recommendation:
        'Replace hot-loop calls with native Math.random(), Math.min(), or Math.max() where standard JS semantics match.',
      autoFixable: false,
    });
  }

  // 7. Pixel loop sampling opportunity
  const pixelMatch = /\bloadPixels\s*\(\s*\)/.exec(stripped);
  if (pixelMatch) {
    const hasSamplingStride = /\+=\s*[2-9]|\+=\s*step|\+=\s*stride/i.test(stripped);
    if (!hasSamplingStride) {
      diagnostics.push({
        id: 'pixel-sampling',
        title: 'Full-resolution pixel loop without sampling stride',
        severity: 'medium',
        category: 'Image & Pixels',
        line: findLineNumber(code, pixelMatch.index),
        summary:
          'Iterating every single pixel on a 1,000x1,000 canvas processes 1,000,000 iterations per frame.',
        recommendation:
          'Resize images before importing, use img.resize(), or sample every 2nd/4th pixel (x += 2, y += 2) to cut work by 75%+.',
        autoFixable: false,
      });
    }
  }

  const hasSingleLoop = /\b(for|while)\s*\(/.test(stripped);
  const estimatedComplexity: 'O(1)' | 'O(n)' | 'O(n²)' = hasNestedLoop
    ? 'O(n²)'
    : hasSingleLoop
      ? 'O(n)'
      : 'O(1)';

  const safeFixCount = diagnostics.filter((d) => d.autoFixable).length;

  return {
    diagnostics,
    hasFesDisabled,
    hasNestedLoop,
    estimatedComplexity,
    safeFixCount,
  };
}

/**
 * Applies deterministic, behavior-preserving safe optimizations to a p5.js sketch:
 * 1. Prepends `p5.disableFriendlyErrors = true;` if missing.
 * 2. Comments out `console.log(...)` and `print(...)` statements inside `draw()`.
 */
export function applySafeOptimizations(code: string): {code: string; changes: string[]} {
  let updated = code;
  const changes: string[] = [];

  if (!/p5\.disableFriendlyErrors\s*=\s*true/.test(updated)) {
    updated = `p5.disableFriendlyErrors = true; // Disables p5.js Friendly Error System for faster execution\n\n${updated}`;
    changes.push('Added p5.disableFriendlyErrors = true');
  }

  const drawMatch = /function\s+draw\s*\([^)]*\)\s*\{/.exec(updated);
  if (drawMatch) {
    const startIdx = drawMatch.index + drawMatch[0].length;
    let depth = 1;
    let i = startIdx;
    while (i < updated.length && depth > 0) {
      if (updated[i] === '{') depth++;
      else if (updated[i] === '}') depth--;
      i++;
    }
    const endIdx = Math.max(startIdx, i - 1);
    const body = updated.slice(startIdx, endIdx);
    let logRemoved = false;
    const cleanedBody = body.replace(
      /^([ \t]*)((?:console\.log|print)\s*\([^;\n]*\)\s*;?)/gm,
      (_full, indent, stmt) => {
        logRemoved = true;
        return `${indent}// [optimized out] ${stmt}`;
      },
    );
    if (logRemoved) {
      updated = updated.slice(0, startIdx) + cleanedBody + updated.slice(endIdx);
      changes.push('Commented out per-frame console.log()/print() calls in draw()');
    }
  }

  return {code: updated, changes};
}

function formatParamLabel(name: string): string {
  return name
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function computeSliderBounds(name: string, value: number): {min: number; max: number; step: number} {
  const lower = name.toLowerCase();
  if (lower.includes('hue') || lower.includes('angle') || lower.includes('deg')) {
    return {min: 0, max: 360, step: 1};
  }
  if (lower.includes('count') || lower.includes('num') || lower.includes('particle')) {
    const max = Math.max(200, Math.min(2000, Math.ceil(value * 2.5)));
    return {min: 10, max, step: 10};
  }
  if (lower.includes('scale') || lower.includes('noise') || lower.includes('dt') || lower.includes('friction')) {
    const step = value < 0.1 ? 0.001 : 0.01;
    const max = value <= 0 ? 1 : Number((value * 4).toFixed(4));
    return {min: step, max, step};
  }
  const isFloat = !Number.isInteger(value);
  if (isFloat) {
    const absVal = Math.abs(value);
    const step = absVal < 0.1 ? 0.005 : absVal < 1 ? 0.05 : 0.1;
    const min = value < 0 ? Number((value * 2).toFixed(3)) : 0;
    const max = value === 0 ? 5 : Number((Math.max(absVal * 3, 1)).toFixed(3));
    return {min, max, step};
  }
  if (value === 0) return {min: 0, max: 100, step: 1};
  if (value < 0) return {min: value * 3, max: Math.abs(value) * 3, step: 1};
  return {min: 1, max: Math.max(20, Math.round(value * 3)), step: 1};
}

/**
 * Extracts top-level numeric constants (`let`, `const`, `var`) from a sketch so they can be
 * exposed as live interactive sliders over the canvas.
 */
export function parseSketchParameters(code: string): SketchParameter[] {
  const params: SketchParameter[] = [];
  const seen = new Set<string>();
  const lines = code.split('\n');
  let braceDepth = 0;

  for (let idx = 0; idx < lines.length; idx++) {
    const rawLine = lines[idx];
    const lineNoComment = rawLine.replace(/\/\/.*$/, '');

    if (braceDepth === 0) {
      const m = /^\s*(?:let|const|var)\s+([a-zA-Z_$][a-zA-Z0-9_$]*)\s*=\s*(-?\d+(?:\.\d+)?)\s*;?\s*$/.exec(
        lineNoComment,
      );
      if (m) {
        const name = m[1];
        const value = Number(m[2]);
        const isInternalRuntimeVar =
          /^(last[A-Z]|prev[A-Z]|hover[A-Z]|drag[A-Z]|ship[XY]|pollCount|blockedCount|score|bestScore|shield|zPhase|warpFactor)/.test(
            name,
          );
        if (!Number.isNaN(value) && !seen.has(name) && !isInternalRuntimeVar) {
          seen.add(name);
          const bounds = computeSliderBounds(name, value);
          params.push({
            name,
            label: formatParamLabel(name),
            value,
            min: bounds.min,
            max: bounds.max,
            step: bounds.step,
            line: idx + 1,
          });
        }
      }
    }

    for (const ch of lineNoComment) {
      if (ch === '{') braceDepth++;
      else if (ch === '}') braceDepth = Math.max(0, braceDepth - 1);
    }
  }

  return params.slice(0, 8);
}

/**
 * Replaces the numeric initializer of a top-level variable cleanly in the sketch source.
 */
export function updateSketchParameter(code: string, name: string, newValue: number): string {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`(^\\s*(?:let|const|var)\\s+${escaped}\\s*=\\s*)(-?\\d+(?:\\.\\d+)?)`, 'm');
  return code.replace(re, `$1${newValue}`);
}

export const OPTIMIZATION_FRAMEWORK_STEPS = [
  {
    step: '01. Define the Problem',
    detail: 'Benchmark draw() with frameRate() (target ≥ 30 FPS continuous, 60 FPS ideal).',
  },
  {
    step: '02. Understand & Organize',
    detail: 'Separate entity logic (update, collide, show) and comment hot paths clearly.',
  },
  {
    step: '03. Form a Hypothesis',
    detail: 'Estimate Big O loop counts (e.g. O(n²) pairs) and spot per-frame object allocations.',
  },
  {
    step: '04. Test Your Hypothesis',
    detail: 'Change one variable at a time and measure with frameRate() or millis() timers.',
  },
  {
    step: '05. Reflect on Goals',
    detail: 'Weigh fidelity vs speed: fewer particles, simpler physics, or spatial partitioning.',
  },
  {
    step: '06. Iterate',
    detail: 'Frontload setup(), disable FES, use native Math, and sample pixel buffers.',
  },
];

export const BENCHMARK_SKETCHES: BenchmarkSketch[] = [
  {
    id: 'particles-on2-slow',
    title: 'Particle Collisions — O(n²) Baseline',
    subtitle: 'Pairwise collision checks + Vector.copy() allocations from the tutorial.',
    category: 'Benchmark',
    complexityLabel: 'O(n²) · Unoptimized',
    code: `let numParticles = 550;
let particleRadius = 4;
let maxSpeed = 2.4;
let dt = 0.8;

let particles = [];

class Particle {
  constructor(x, y) {
    this.pos = createVector(x, y);
    this.vel = p5.Vector.random2D().mult(random(0.6, maxSpeed));
    this.r = particleRadius;
    this.hue = random(180, 320);
  }

  update() {
    this.pos.add(this.vel);
    if (this.pos.x < this.r || this.pos.x > width - this.r) this.vel.x *= -1;
    if (this.pos.y < this.r || this.pos.y > height - this.r) this.vel.y *= -1;
  }

  collide(other) {
    let temp = this.vel.copy();
    this.vel = other.vel.copy();
    other.vel = temp;
  }

  show() {
    fill(this.hue, 75, 92);
    circle(this.pos.x, this.pos.y, this.r * 2);
  }
}

function setup() {
  createCanvas(windowWidth, windowHeight);
  colorMode(HSB, 360, 100, 100);
  noStroke();
  for (let i = 0; i < numParticles; i++) {
    particles.push(new Particle(random(20, width - 20), random(20, height - 20)));
  }
}

function collisions() {
  for (let i = 0; i < particles.length - 1; i++) {
    for (let j = i + 1; j < particles.length; j++) {
      let b1 = particles[i];
      let b2 = particles[j];
      let pos1 = b1.pos.copy().add(b1.vel.copy().mult(dt));
      let pos2 = b2.pos.copy().add(b2.vel.copy().mult(dt));
      if (pos1.dist(pos2) < b1.r + b2.r) {
        b1.collide(b2);
      }
    }
  }
}

function draw() {
  background(225, 20, 11);
  collisions();
  for (let i = 0; i < particles.length; i++) {
    particles[i].update();
    particles[i].show();
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}`,
  },
  {
    id: 'particles-spatial-fast',
    title: 'Particle Collisions — Spatial Grid',
    subtitle: 'Spatial partitioning, in-place math, native Math, and FES disabled.',
    category: 'Benchmark',
    complexityLabel: 'O(n) · Optimized',
    code: `p5.disableFriendlyErrors = true;

let numParticles = 550;
let particleRadius = 4;
let maxSpeed = 2.4;
let cellSize = 18;

let particles = [];
let grid = new Map();

function setup() {
  createCanvas(windowWidth, windowHeight);
  colorMode(HSB, 360, 100, 100);
  noStroke();
  for (let i = 0; i < numParticles; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 0.6 + Math.random() * (maxSpeed - 0.6);
    particles.push({
      x: 20 + Math.random() * Math.max(40, width - 40),
      y: 20 + Math.random() * Math.max(40, height - 40),
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      hue: 180 + Math.random() * 140,
    });
  }
}

function draw() {
  background(225, 20, 11);
  grid.clear();
  const minDist = particleRadius * 2;
  const minDistSq = minDist * minDist;

  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    if (p.x < particleRadius) { p.x = particleRadius; p.vx *= -1; }
    else if (p.x > width - particleRadius) { p.x = width - particleRadius; p.vx *= -1; }
    if (p.y < particleRadius) { p.y = particleRadius; p.vy *= -1; }
    else if (p.y > height - particleRadius) { p.y = height - particleRadius; p.vy *= -1; }

    const cx = Math.floor(p.x / cellSize);
    const cy = Math.floor(p.y / cellSize);
    const key = cx + ',' + cy;
    let bucket = grid.get(key);
    if (!bucket) {
      bucket = [];
      grid.set(key, bucket);
    }
    bucket.push(p);
  }

  for (const bucket of grid.values()) {
    for (let i = 0; i < bucket.length - 1; i++) {
      const a = bucket[i];
      for (let j = i + 1; j < bucket.length; j++) {
        const b = bucket[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        if (dx * dx + dy * dy < minDistSq) {
          const tvx = a.vx; const tvy = a.vy;
          a.vx = b.vx; a.vy = b.vy;
          b.vx = tvx; b.vy = tvy;
        }
      }
    }
  }

  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    fill(p.hue, 75, 92);
    circle(p.x, p.y, minDist);
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}`,
  },
  {
    id: 'flow-field-starter',
    title: 'Perlin Flow Field',
    subtitle: 'Tunable noise scale, particle count, and trail fade with native math.',
    category: 'Starter Deck',
    complexityLabel: 'O(n) · Tunable',
    code: `p5.disableFriendlyErrors = true;

let numParticles = 420;
let noiseScale = 0.004;
let flowSpeed = 2.2;
let trailFade = 14;
let baseHue = 205;

let agents = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  colorMode(HSB, 360, 100, 100, 100);
  background(220, 22, 8);
  for (let i = 0; i < numParticles; i++) {
    agents.push({
      x: Math.random() * width,
      y: Math.random() * height,
      offset: Math.random() * 60,
    });
  }
}

function draw() {
  noStroke();
  fill(220, 22, 8, trailFade);
  rect(0, 0, width, height);
  strokeWeight(1.5);

  const t = frameCount * 0.003;
  for (let i = 0; i < agents.length; i++) {
    const a = agents[i];
    const px = a.x;
    const py = a.y;
    const angle = noise(a.x * noiseScale, a.y * noiseScale, t) * Math.PI * 4;
    a.x += Math.cos(angle) * flowSpeed;
    a.y += Math.sin(angle) * flowSpeed;

    if (a.x < 0 || a.x > width || a.y < 0 || a.y > height) {
      a.x = Math.random() * width;
      a.y = Math.random() * height;
      continue;
    }

    stroke((baseHue + a.offset) % 360, 72, 95, 70);
    line(px, py, a.x, a.y);
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  background(220, 22, 8);
}`,
  },
  {
    id: 'rotating-square-bounce',
    title: 'Rotating Arena Bounce',
    subtitle: 'Ball physics constrained inside a continuously rotating square.',
    category: 'Starter Deck',
    complexityLabel: 'O(1) · Physics',
    code: `p5.disableFriendlyErrors = true;

let boxSize = 280;
let ballRadius = 14;
let rotSpeed = 0.015;
let gravity = 0.32;
let bounceDamping = 0.88;

let angle = 0;
let bx = 0;
let by = -40;
let vx = 3.2;
let vy = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  colorMode(HSB, 360, 100, 100);
}

function draw() {
  background(222, 18, 10);
  angle += rotSpeed;

  // Apply world gravity
  vy += gravity;
  bx += vx;
  by += vy;

  // Transform ball into rotating box local space
  const cosA = Math.cos(-angle);
  const sinA = Math.sin(-angle);
  let lx = bx * cosA - by * sinA;
  let ly = bx * sinA + by * cosA;
  let lvx = vx * cosA - vy * sinA;
  let lvy = vx * sinA + vy * cosA;

  const limit = boxSize * 0.5 - ballRadius;
  if (lx > limit) { lx = limit; lvx = -Math.abs(lvx) * bounceDamping; }
  if (lx < -limit) { lx = -limit; lvx = Math.abs(lvx) * bounceDamping; }
  if (ly > limit) { ly = limit; lvy = -Math.abs(lvy) * bounceDamping; }
  if (ly < -limit) { ly = -limit; lvy = Math.abs(lvy) * bounceDamping; }

  // Transform back to world space
  const cosB = Math.cos(angle);
  const sinB = Math.sin(angle);
  bx = lx * cosB - ly * sinB;
  by = lx * sinB + ly * cosB;
  vx = lvx * cosB - lvy * sinB;
  vy = lvx * sinB + lvy * cosB;

  translate(width * 0.5, height * 0.5);
  push();
  rotate(angle);
  noFill();
  stroke(210, 20, 88);
  strokeWeight(3);
  rectMode(CENTER);
  rect(0, 0, boxSize, boxSize, 8);
  pop();

  noStroke();
  fill(46, 92, 98);
  circle(bx, by, ballRadius * 2);
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}`,
  },
];
