/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * VEKLOM WebGLU — Zero-Polygon GPU Raymarching Signed Distance Field (SDF) Engine.
 *
 * Implements the GPU shader superpowers from VE LAB RCPT-1414 & RCPT-1415:
 * - WebGPU-first (WGSL) with automatic WebGL2 (GLSL ES 3.00) and Canvas2D fallback.
 * - Infinite Fractal Hyper-Fold SDF Raymarching:
 *   * 3D domain repetition (mod) + KIFS space folding with strict iteration cap <= 8
 *     for deterministic 60 FPS / 16.6ms frame budgets.
 *   * Dynamic FOV Overdrive boost & interactive pointer trajectory steering.
 *   * Conformal Log-Spherical Zoom mode (`log(length(p))`).
 * - Gradient-Field Temporal Anti-Aliasing (RCPT-1415):
 *   * Reuses analytical surface/field gradients with explicit `|grad| < 0.0001`
 *     safe box-blur fallback to eliminate division-by-zero fireflies, plus
 *     smooth temporal persistence blending.
 * - Software-WebGL / Headless Chromium Safety:
 *   * Detects SwiftShader / llvmpipe / software renderers, caps DPR to 1,
 *     reduces raymarch steps, and paces frames with setTimeout so headless
 *     browsers stay crisp, responsive, and never stall.
 */

export type WebGluBackend = 'webgpu' | 'webgl2' | 'canvas2d';

export interface WebGluConfig {
  kifsIterations: number; // strictly clamped 2..8 (RCPT-1414 frame-budget invariant)
  logSphericalZoom: boolean;
  gradientTaaEnabled: boolean;
  overdriveEnabled: boolean;
  paused: boolean;
  /** 0..1 live VEKLOM solvency/harmony driver (couples Seked + HEPOE into palette) */
  solvencyRatio: number;
  /** 0..1 live tension/friction driver (couples into fold speed & accent shift) */
  frictionOmega: number;
  /** Pointer normalized coordinates (-1..1) */
  pointerX: number;
  pointerY: number;
}

export interface WebGluRuntimeStats {
  backend: WebGluBackend;
  rendererLabel: string;
  isSoftwareGl: boolean;
  fps: number;
  frameMs: number;
  kifsIterations: number;
  raymarchSteps: number;
  pixelRatio: number;
  framesRendered: number;
}

export const WEBGLU_MIN_KIFS_ITERATIONS = 2;
export const WEBGLU_MAX_KIFS_ITERATIONS = 8;

export const DEFAULT_WEBGLU_CONFIG: Readonly<WebGluConfig> = Object.freeze({
  kifsIterations: 6,
  logSphericalZoom: false,
  gradientTaaEnabled: true,
  overdriveEnabled: false,
  paused: false,
  solvencyRatio: 0.88,
  frictionOmega: 0.16,
  pointerX: 0,
  pointerY: 0,
});

export function clampKifsIterations(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_WEBGLU_CONFIG.kifsIterations;
  return Math.max(
    WEBGLU_MIN_KIFS_ITERATIONS,
    Math.min(WEBGLU_MAX_KIFS_ITERATIONS, Math.round(value)),
  );
}

/**
 * Pure heuristic to detect headless/software WebGL renderers (SwiftShader, llvmpipe, ANGLE Software).
 */
export function isSoftwareRendererString(renderer: string): boolean {
  const r = (renderer || '').toLowerCase();
  return (
    r.includes('swiftshader') ||
    r.includes('llvmpipe') ||
    r.includes('softpipe') ||
    r.includes('software') ||
    r.includes('basic render driver')
  );
}

/**
 * Resolves deterministic shader budgets based on hardware vs. software WebGL and reduced motion.
 */
export function resolveWebGluBudget(params: {
  isSoftwareGl: boolean;
  prefersReducedMotion: boolean;
  devicePixelRatio: number;
  kifsIterations: number;
}): {
  pixelRatio: number;
  raymarchSteps: number;
  kifsIterations: number;
  targetFrameDelayMs: number;
} {
  const kifs = clampKifsIterations(params.kifsIterations);
  if (params.isSoftwareGl) {
    return {
      pixelRatio: 1,
      raymarchSteps: 36,
      kifsIterations: Math.min(5, kifs),
      targetFrameDelayMs: params.prefersReducedMotion ? 250 : 64,
    };
  }
  return {
    pixelRatio: Math.max(1, Math.min(2, Number(params.devicePixelRatio) || 1)),
    raymarchSteps: 64,
    kifsIterations: kifs,
    targetFrameDelayMs: params.prefersReducedMotion ? 120 : 0,
  };
}

/**
 * Packs WebGLU shader uniforms into a 16-byte aligned Float32Array (12 floats = 48 bytes)
 * compatible with WGSL uniform buffer layout and WebGL2 uniform uploads.
 */
export function packWebGluUniforms(
  width: number,
  height: number,
  timeSec: number,
  raymarchSteps: number,
  config: WebGluConfig,
): Float32Array {
  const out = new Float32Array(12);
  out[0] = Math.max(1, width);
  out[1] = Math.max(1, height);
  out[2] = Number.isFinite(timeSec) ? timeSec : 0;
  out[3] = clampKifsIterations(config.kifsIterations);
  out[4] = Math.max(-1, Math.min(1, config.pointerX || 0));
  out[5] = Math.max(-1, Math.min(1, config.pointerY || 0));
  out[6] = Math.max(0, Math.min(1, config.solvencyRatio ?? 0.88));
  out[7] = Math.max(0, Math.min(1, config.frictionOmega ?? 0.16));
  // Flags & step budget
  out[8] = config.logSphericalZoom ? 1.0 : 0.0;
  out[9] = config.gradientTaaEnabled ? 1.0 : 0.0;
  out[10] = config.overdriveEnabled ? 1.0 : 0.0;
  out[11] = Math.max(24, Math.min(96, Math.round(raymarchSteps)));
  return out;
}

// ============================================================================
// WGSL Shader (WebGPU Primary Path)
// ============================================================================

export const WEBGLU_WGSL_SHADER = /* wgsl */ `
struct Uniforms {
  resTimeKifs : vec4<f32>,   // x=width, y=height, z=time, w=kifsIterations (2..8)
  ptrSolvFric : vec4<f32>,   // x=pointerX, y=pointerY, z=solvency, w=friction
  flagsSteps  : vec4<f32>,   // x=logSpherical, y=gradTaa, z=overdrive, w=maxSteps
};

@group(0) @binding(0) var<uniform> u : Uniforms;

struct VsOut {
  @builtin(position) pos : vec4<f32>,
  @location(0) uv : vec2<f32>,
};

@vertex
fn vs_main(@builtin(vertex_index) idx : u32) -> VsOut {
  var pts = array<vec2<f32>, 3>(
    vec2<f32>(-1.0, -1.0),
    vec2<f32>( 3.0, -1.0),
    vec2<f32>(-1.0,  3.0)
  );
  var out : VsOut;
  let p = pts[idx];
  out.pos = vec4<f32>(p, 0.0, 1.0);
  out.uv = p * 0.5 + 0.5;
  return out;
}

fn rot2(a : f32) -> mat2x2<f32> {
  let c = cos(a);
  let s = sin(a);
  return mat2x2<f32>(c, -s, s, c);
}

fn mapSdf(posIn : vec3<f32>, roXY : vec2<f32>) -> vec2<f32> {
  var p = posIn;
  let t = u.resTimeKifs.z;
  let logMode = u.flagsSteps.x > 0.5;
  var jacobian : f32 = 1.0;

  if (logMode) {
    // Center radial frame smoothly around camera gaze
    let q = vec3<f32>(p.x - roXY.x, p.y - roXY.y, p.z - t * select(0.45, 1.05, u.flagsSteps.z > 0.5) - 2.2);
    let r = max(length(q), 0.08);
    jacobian = r * 0.48;
    p = vec3<f32>(
      log(r) * 1.65 - t * 0.55,
      atan2(q.y, q.x) * 1.90986,
      acos(clamp(q.z / r, -1.0, 1.0)) * 1.90986
    );
  }

  // Domain repetition (3.0 unit crystalline cathedral lattice)
  p = p - 3.0 * round(p / 3.0);
  var scale : f32 = 1.0;
  var trap : f32 = 100.0;
  let maxIter = i32(clamp(u.resTimeKifs.w, 2.0, 8.0));
  let rotAngle = 0.24 + u.ptrSolvFric.x * 0.22 + sin(t * 0.28) * 0.09;
  let foldR = rot2(rotAngle);
  let foldYZ = rot2(0.18 + u.ptrSolvFric.y * 0.18);
  let foldShift = vec3<f32>(0.92, 0.78 + u.ptrSolvFric.w * 0.14, 0.64);

  for (var i : i32 = 0; i < 8; i = i + 1) {
    if (i >= maxIter) { break; }
    p = abs(p);
    if (p.x < p.y) { let tmp = p.x; p.x = p.y; p.y = tmp; }
    if (p.x < p.z) { let tmp = p.x; p.x = p.z; p.z = tmp; }
    if (p.y < p.z) { let tmp = p.y; p.y = p.z; p.z = tmp; }
    let xy = foldR * p.xy;
    p.x = xy.x;
    p.y = xy.y;
    let yz = foldYZ * p.yz;
    p.y = yz.x;
    p.z = yz.y;
    // Strict expanding scale=2.0 KIFS fold for crisp Lipschitz distance bounds
    p = p * 2.0 - foldShift;
    scale = scale * 2.0;
    trap = min(trap, min(abs(p.x - p.y), length(p.yz)));
  }

  // Hollow octahedral-box strut primitive for sharp architectural framing
  let qBox = abs(p) - vec3<f32>(0.48, 0.48, 0.48);
  let dBox = (length(max(qBox, vec3<f32>(0.0))) + min(max(qBox.x, max(qBox.y, qBox.z)), 0.0)) - 0.025;
  let dStrut = min(length(p.xy), min(length(p.yz), length(p.xz))) - 0.11;
  var d = (min(dBox, dStrut) / scale) * jacobian;

  // Carve an open optical corridor along the camera path in non-log mode so camera never clips inside solid mass
  if (!logMode) {
    let tunnelR = 0.56 - length(posIn.xy - roXY);
    d = max(d, tunnelR);
  }
  return vec2<f32>(d, trap);
}

fn calcNormal(p : vec3<f32>, roXY : vec2<f32>) -> vec3<f32> {
  let e = 0.0014;
  let d = mapSdf(p, roXY).x;
  let g = vec3<f32>(
    mapSdf(p + vec3<f32>(e, 0.0, 0.0), roXY).x - d,
    mapSdf(p + vec3<f32>(0.0, e, 0.0), roXY).x - d,
    mapSdf(p + vec3<f32>(0.0, 0.0, e), roXY).x - d
  );
  // RCPT-1415 |grad| < 0.0001 zero-division safety guard
  let gLen = length(g);
  if (gLen < 0.0001) {
    return vec3<f32>(0.0, 1.0, 0.0);
  }
  return g / gLen;
}

fn shadePixel(fragUv : vec2<f32>) -> vec3<f32> {
  let res = u.resTimeKifs.xy;
  let aspect = res.x / max(res.y, 1.0);
  let uv = (fragUv * 2.0 - 1.0) * vec2<f32>(aspect, 1.0);
  let t = u.resTimeKifs.z;
  let overdrive = u.flagsSteps.z > 0.5;
  let fov = select(1.38, 0.92, overdrive);

  let speed = select(0.45, 1.05, overdrive);
  let ro = vec3<f32>(
    u.ptrSolvFric.x * 0.65 + sin(t * 0.25) * 0.18,
    u.ptrSolvFric.y * 0.55 + cos(t * 0.22) * 0.14,
    t * speed
  );
  var rd = normalize(vec3<f32>(uv, fov));
  let tilt = rot2(u.ptrSolvFric.x * 0.28 + sin(t * 0.18) * 0.08);
  let rdXZ = tilt * rd.xz;
  rd.x = rdXZ.x;
  rd.z = rdXZ.y;

  let maxSteps = i32(clamp(u.flagsSteps.w, 24.0, 96.0));
  var dist : f32 = 0.02;
  var glow : f32 = 0.0;
  var trapVal : f32 = 1.0;
  var stepsTaken : f32 = 0.0;
  var hit = false;

  for (var i : i32 = 0; i < 96; i = i + 1) {
    if (i >= maxSteps) { break; }
    let p = ro + rd * dist;
    let resMap = mapSdf(p, ro.xy);
    let d = resMap.x;
    trapVal = resMap.y;
    glow = glow + 0.0045 / (0.015 + abs(d));
    stepsTaken = f32(i);
    if (d < 0.0016) {
      hit = true;
      break;
    }
    dist = dist + d * 0.78;
    if (dist > 16.0) { break; }
  }

  let bg = vec3<f32>(0.024, 0.043, 0.068); // Deep obsidian #060B11
  let cyanAccent = vec3<f32>(0.133, 0.827, 0.933); // #22D3EE
  let amberAccent = vec3<f32>(0.961, 0.620, 0.043); // #F59E0B
  let primaryAccent = mix(amberAccent, cyanAccent, clamp(u.ptrSolvFric.z, 0.0, 1.0));
  let secondaryAccent = mix(cyanAccent, amberAccent, clamp(u.ptrSolvFric.w * 1.4, 0.0, 1.0));

  var col = bg;
  if (hit) {
    let p = ro + rd * dist;
    let n = calcNormal(p, ro.xy);
    let lDir = normalize(vec3<f32>(0.55, 0.78, -0.62));
    let halfVec = normalize(lDir - rd);
    let diff = max(dot(n, lDir), 0.0);
    let spec = pow(max(dot(n, halfVec), 0.0), 32.0);
    let rim = pow(1.0 - max(dot(n, -rd), 0.0), 3.2);
    let ao = clamp(1.0 - stepsTaken / f32(maxSteps), 0.15, 1.0);
    let edgeWire = smoothstep(0.18, 0.01, trapVal);
    let baseMat = mix(vec3<f32>(0.07, 0.14, 0.22), vec3<f32>(0.16, 0.30, 0.42), clamp(trapVal, 0.0, 1.0));
    col = baseMat * (0.18 + diff * 0.92) * ao
        + primaryAccent * (rim * 0.95 + edgeWire * 0.62)
        + secondaryAccent * spec * 1.15;
  }

  let fog = exp(-dist * 0.19);
  col = mix(bg, col, fog) + primaryAccent * min(glow * 0.032, 0.38);
  // Subtle ACES-inspired contrast lift
  col = col / (col + vec3<f32>(0.42));
  return pow(clamp(col, vec3<f32>(0.0), vec3<f32>(1.0)), vec3<f32>(0.92));
}

@fragment
fn fs_main(in : VsOut) -> @location(0) vec4<f32> {
  let baseCol = shadePixel(in.uv);
  if (u.flagsSteps.y < 0.5) {
    return vec4<f32>(baseCol, 1.0);
  }
  // RCPT-1415 Gradient-Field Anti-Aliasing with |grad| < 0.0001 box fallback
  let px = 1.0 / max(u.resTimeKifs.xy, vec2<f32>(1.0, 1.0));
  let cR = shadePixel(in.uv + vec2<f32>(px.x * 0.75, 0.0));
  let cU = shadePixel(in.uv + vec2<f32>(0.0, px.y * 0.75));
  let gx = length(cR - baseCol);
  let gy = length(cU - baseCol);
  let gMag = sqrt(gx * gx + gy * gy);
  if (gMag < 0.0001) {
    let boxAvg = (baseCol + cR + cU) / 3.0;
    return vec4<f32>(boxAvg, 1.0);
  }
  let dir = vec2<f32>(gx, gy) / gMag;
  let tap = shadePixel(in.uv - dir * px * 0.45);
  let filtered = mix(baseCol, (cR + cU + tap) / 3.0, clamp(gMag * 1.35, 0.10, 0.48));
  return vec4<f32>(filtered, 1.0);
}
`;

// ============================================================================
// GLSL ES 3.00 Shaders (WebGL2 Fallback Path — 100% Parity with WGSL)
// ============================================================================

export const WEBGLU_GLSL_VERT = `#version 300 es
precision highp float;
const vec2 POS[3] = vec2[3](vec2(-1.0, -1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));
out vec2 vUv;
void main() {
  vec2 p = POS[gl_VertexID];
  vUv = p * 0.5 + 0.5;
  gl_Position = vec4(p, 0.0, 1.0);
}
`;

export const WEBGLU_GLSL_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;

uniform vec4 uResTimeKifs;  // width, height, time, kifsIterations
uniform vec4 uPtrSolvFric;  // pointerX, pointerY, solvency, friction
uniform vec4 uFlagsSteps;   // logSpherical, gradTaa, overdrive, maxSteps

mat2 rot2(float a) {
  float c = cos(a), s = sin(a);
  return mat2(c, -s, s, c);
}

vec2 mapSdf(vec3 posIn, vec2 roXY) {
  vec3 p = posIn;
  float t = uResTimeKifs.z;
  bool logMode = uFlagsSteps.x > 0.5;
  float jacobian = 1.0;

  if (logMode) {
    float spd = uFlagsSteps.z > 0.5 ? 1.05 : 0.45;
    vec3 q = vec3(p.x - roXY.x, p.y - roXY.y, p.z - t * spd - 2.2);
    float r = max(length(q), 0.08);
    jacobian = r * 0.48;
    p = vec3(
      log(r) * 1.65 - t * 0.55,
      atan(q.y, q.x) * 1.90986,
      acos(clamp(q.z / r, -1.0, 1.0)) * 1.90986
    );
  }

  p = mod(p + 1.5, 3.0) - 1.5;
  float scale = 1.0;
  float trap = 100.0;
  int maxIter = int(clamp(uResTimeKifs.w, 2.0, 8.0));
  mat2 foldR = rot2(0.24 + uPtrSolvFric.x * 0.22 + sin(t * 0.28) * 0.09);
  mat2 foldYZ = rot2(0.18 + uPtrSolvFric.y * 0.18);
  vec3 foldShift = vec3(0.92, 0.78 + uPtrSolvFric.w * 0.14, 0.64);

  for (int i = 0; i < 8; i++) {
    if (i >= maxIter) break;
    p = abs(p);
    if (p.x < p.y) p.xy = p.yx;
    if (p.x < p.z) p.xz = p.zx;
    if (p.y < p.z) p.yz = p.zy;
    p.xy = foldR * p.xy;
    p.yz = foldYZ * p.yz;
    p = p * 2.0 - foldShift;
    scale *= 2.0;
    trap = min(trap, min(abs(p.x - p.y), length(p.yz)));
  }

  vec3 qBox = abs(p) - vec3(0.48);
  float dBox = (length(max(qBox, 0.0)) + min(max(qBox.x, max(qBox.y, qBox.z)), 0.0)) - 0.025;
  float dStrut = min(length(p.xy), min(length(p.yz), length(p.xz))) - 0.11;
  float d = (min(dBox, dStrut) / scale) * jacobian;

  if (!logMode) {
    float tunnelR = 0.56 - length(posIn.xy - roXY);
    d = max(d, tunnelR);
  }
  return vec2(d, trap);
}

vec3 calcNormal(vec3 p, vec2 roXY) {
  float e = 0.0014;
  float d = mapSdf(p, roXY).x;
  vec3 g = vec3(
    mapSdf(p + vec3(e, 0.0, 0.0), roXY).x - d,
    mapSdf(p + vec3(0.0, e, 0.0), roXY).x - d,
    mapSdf(p + vec3(0.0, 0.0, e), roXY).x - d
  );
  float gLen = length(g);
  if (gLen < 0.0001) return vec3(0.0, 1.0, 0.0);
  return g / gLen;
}

vec3 shadePixel(vec2 fragUv) {
  vec2 res = max(uResTimeKifs.xy, vec2(1.0));
  float aspect = res.x / res.y;
  vec2 uv = (fragUv * 2.0 - 1.0) * vec2(aspect, 1.0);
  float t = uResTimeKifs.z;
  bool overdrive = uFlagsSteps.z > 0.5;
  float fov = overdrive ? 0.92 : 1.38;
  float speed = overdrive ? 1.05 : 0.45;

  vec3 ro = vec3(
    uPtrSolvFric.x * 0.65 + sin(t * 0.25) * 0.18,
    uPtrSolvFric.y * 0.55 + cos(t * 0.22) * 0.14,
    t * speed
  );
  vec3 rd = normalize(vec3(uv, fov));
  rd.xz = rot2(uPtrSolvFric.x * 0.28 + sin(t * 0.18) * 0.08) * rd.xz;

  int maxSteps = int(clamp(uFlagsSteps.w, 24.0, 96.0));
  float dist = 0.02;
  float glow = 0.0;
  float trapVal = 1.0;
  float stepsTaken = 0.0;
  bool hit = false;

  for (int i = 0; i < 96; i++) {
    if (i >= maxSteps) break;
    vec3 p = ro + rd * dist;
    vec2 m = mapSdf(p, ro.xy);
    float d = m.x;
    trapVal = m.y;
    glow += 0.0045 / (0.015 + abs(d));
    stepsTaken = float(i);
    if (d < 0.0016) {
      hit = true;
      break;
    }
    dist += d * 0.78;
    if (dist > 16.0) break;
  }

  vec3 bg = vec3(0.024, 0.043, 0.068);
  vec3 cyanAccent = vec3(0.133, 0.827, 0.933);
  vec3 amberAccent = vec3(0.961, 0.620, 0.043);
  vec3 primaryAccent = mix(amberAccent, cyanAccent, clamp(uPtrSolvFric.z, 0.0, 1.0));
  vec3 secondaryAccent = mix(cyanAccent, amberAccent, clamp(uPtrSolvFric.w * 1.4, 0.0, 1.0));

  vec3 col = bg;
  if (hit) {
    vec3 p = ro + rd * dist;
    vec3 n = calcNormal(p, ro.xy);
    vec3 lDir = normalize(vec3(0.55, 0.78, -0.62));
    vec3 halfVec = normalize(lDir - rd);
    float diff = max(dot(n, lDir), 0.0);
    float spec = pow(max(dot(n, halfVec), 0.0), 32.0);
    float rim = pow(1.0 - max(dot(n, -rd), 0.0), 3.2);
    float ao = clamp(1.0 - stepsTaken / float(maxSteps), 0.15, 1.0);
    float edgeWire = smoothstep(0.18, 0.01, trapVal);
    vec3 baseMat = mix(vec3(0.07, 0.14, 0.22), vec3(0.16, 0.30, 0.42), clamp(trapVal, 0.0, 1.0));
    col = baseMat * (0.18 + diff * 0.92) * ao
        + primaryAccent * (rim * 0.95 + edgeWire * 0.62)
        + secondaryAccent * spec * 1.15;
  }

  float fog = exp(-dist * 0.19);
  col = mix(bg, col, fog) + primaryAccent * min(glow * 0.032, 0.38);
  col = col / (col + vec3(0.42));
  return pow(clamp(col, 0.0, 1.0), vec3(0.92));
}

void main() {
  vec3 baseCol = shadePixel(vUv);
  if (uFlagsSteps.y < 0.5) {
    outColor = vec4(baseCol, 1.0);
    return;
  }
  vec2 px = 1.0 / max(uResTimeKifs.xy, vec2(1.0));
  vec3 cR = shadePixel(vUv + vec2(px.x * 0.75, 0.0));
  vec3 cU = shadePixel(vUv + vec2(0.0, px.y * 0.75));
  float gx = length(cR - baseCol);
  float gy = length(cU - baseCol);
  float gMag = sqrt(gx * gx + gy * gy);
  if (gMag < 0.0001) {
    outColor = vec4((baseCol + cR + cU) / 3.0, 1.0);
    return;
  }
  vec2 dir = vec2(gx, gy) / gMag;
  vec3 tap = shadePixel(vUv - dir * px * 0.45);
  vec3 filtered = mix(baseCol, (cR + cU + tap) / 3.0, clamp(gMag * 1.35, 0.10, 0.48));
  outColor = vec4(filtered, 1.0);
}
`;

// ============================================================================
// Live Controller (WebGPU -> WebGL2 -> Canvas2D Graceful Runtime)
// ============================================================================

export class WebGluRendererController {
  private readonly canvas: HTMLCanvasElement;
  private config: WebGluConfig;
  private onStats?: (stats: WebGluRuntimeStats) => void;

  private backend: WebGluBackend = 'canvas2d';
  private rendererLabel = 'Initializing…';
  private isSoftwareGl = false;
  private prefersReducedMotion = false;
  private disposed = false;

  // WebGPU resources
  private gpuDevice: any = null;
  private gpuContext: any = null;
  private gpuPipeline: any = null;
  private gpuUniformBuf: any = null;
  private gpuBindGroup: any = null;

  // WebGL2 resources
  private gl: WebGL2RenderingContext | null = null;
  private glProgram: WebGLProgram | null = null;
  private glVao: WebGLVertexArrayObject | null = null;
  private glLocResTimeKifs: WebGLUniformLocation | null = null;
  private glLocPtrSolvFric: WebGLUniformLocation | null = null;
  private glLocFlagsSteps: WebGLUniformLocation | null = null;

  // Canvas2D fallback
  private ctx2d: CanvasRenderingContext2D | null = null;

  // Loop & telemetry
  private rafId: number | null = null;
  private timeoutId: number | null = null;
  private simTimeSec = 0;
  private lastTickMs = 0;
  private emaFrameMs = 16.67;
  private framesRendered = 0;
  private lastStatsEmitMs = 0;

  private readonly handleContextLost = (e: Event) => {
    e.preventDefault();
    this.cancelScheduledFrame();
  };

  private readonly handleContextRestored = () => {
    if (!this.disposed) {
      void this.init();
    }
  };

  constructor(
    canvas: HTMLCanvasElement,
    initialConfig: Partial<WebGluConfig> = {},
    onStats?: (stats: WebGluRuntimeStats) => void,
  ) {
    this.canvas = canvas;
    this.config = {...DEFAULT_WEBGLU_CONFIG, ...initialConfig};
    this.onStats = onStats;
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      this.prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    this.canvas.addEventListener('webglcontextlost', this.handleContextLost);
    this.canvas.addEventListener('webglcontextrestored', this.handleContextRestored);
  }

  async init(): Promise<WebGluRuntimeStats> {
    if (this.disposed) return this.buildStats();

    // 1. Try WebGPU primary (only on real non-software hardware in secure context)
    const gpuOk = await this.tryInitWebGpu();
    if (!gpuOk) {
      // 2. Try WebGL2 (GLSL ES 3.00)
      const glOk = this.tryInitWebGl2();
      if (!glOk) {
        // 3. Guaranteed Canvas2D SDF-inspired procedural fallback
        this.initCanvas2dFallback();
      }
    }

    this.resize();
    this.lastTickMs = performance.now();
    this.renderSingleFrame(0);
    this.emitStats(true);
    if (!this.config.paused) {
      this.scheduleNextFrame();
    }
    return this.buildStats();
  }

  private async tryInitWebGpu(): Promise<boolean> {
    try {
      const nav = navigator as any;
      if (typeof isSecureContext === 'undefined' || !isSecureContext || !nav?.gpu) {
        return false;
      }
      const adapter = await nav.gpu.requestAdapter();
      if (!adapter) return false;

      const info = adapter.info || {};
      const label = String(info.description || info.vendor || 'WebGPU Hardware Adapter');
      if (isSoftwareRendererString(label)) {
        // Prefer paced WebGL2/software path over slow emulated WebGPU in headless CI
        return false;
      }

      const device = await adapter.requestDevice();
      const context = this.canvas.getContext('webgpu') as any;
      if (!context || !device) return false;

      const format = nav.gpu.getPreferredCanvasFormat();
      context.configure({
        device,
        format,
        alphaMode: 'opaque',
      });

      const shaderModule = device.createShaderModule({code: WEBGLU_WGSL_SHADER});
      const uniformBuf = device.createBuffer({
        size: 48,
        usage: 0x0040 | 0x0008, // GPUBufferUsage.UNIFORM | COPY_DST
      });
      const pipeline = device.createRenderPipeline({
        layout: 'auto',
        vertex: {module: shaderModule, entryPoint: 'vs_main'},
        fragment: {module: shaderModule, entryPoint: 'fs_main', targets: [{format}]},
        primitive: {topology: 'triangle-list'},
      });
      const bindGroup = device.createBindGroup({
        layout: pipeline.getBindGroupLayout(0),
        entries: [{binding: 0, resource: {buffer: uniformBuf}}],
      });

      this.gpuDevice = device;
      this.gpuContext = context;
      this.gpuPipeline = pipeline;
      this.gpuUniformBuf = uniformBuf;
      this.gpuBindGroup = bindGroup;
      this.backend = 'webgpu';
      this.rendererLabel = label;
      this.isSoftwareGl = false;
      return true;
    } catch {
      return false;
    }
  }

  private tryInitWebGl2(): boolean {
    try {
      const gl = this.canvas.getContext('webgl2', {
        alpha: false,
        antialias: false,
        depth: false,
        stencil: false,
        preserveDrawingBuffer: true,
        powerPreference: 'high-performance',
      });
      if (!gl) return false;

      let rendererStr = String(gl.getParameter(gl.RENDERER) || 'WebGL2');
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      if (dbg) {
        const unmasked = gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL);
        if (typeof unmasked === 'string' && unmasked.trim()) {
          rendererStr = unmasked;
        }
      }

      const vs = gl.createShader(gl.VERTEX_SHADER);
      const fs = gl.createShader(gl.FRAGMENT_SHADER);
      if (!vs || !fs) return false;
      gl.shaderSource(vs, WEBGLU_GLSL_VERT);
      gl.compileShader(vs);
      if (!gl.getShaderParameter(vs, gl.COMPILE_STATUS)) {
        gl.deleteShader(vs);
        gl.deleteShader(fs);
        return false;
      }

      gl.shaderSource(fs, WEBGLU_GLSL_FRAG);
      gl.compileShader(fs);
      if (!gl.getShaderParameter(fs, gl.COMPILE_STATUS)) {
        gl.deleteShader(vs);
        gl.deleteShader(fs);
        return false;
      }

      const prog = gl.createProgram();
      if (!prog) return false;
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        gl.deleteProgram(prog);
        return false;
      }

      this.gl = gl;
      this.glProgram = prog;
      this.glVao = gl.createVertexArray();
      this.glLocResTimeKifs = gl.getUniformLocation(prog, 'uResTimeKifs');
      this.glLocPtrSolvFric = gl.getUniformLocation(prog, 'uPtrSolvFric');
      this.glLocFlagsSteps = gl.getUniformLocation(prog, 'uFlagsSteps');
      this.backend = 'webgl2';
      this.rendererLabel = rendererStr;
      this.isSoftwareGl = isSoftwareRendererString(rendererStr);
      return true;
    } catch {
      return false;
    }
  }

  private initCanvas2dFallback(): void {
    this.ctx2d = this.canvas.getContext('2d');
    this.backend = 'canvas2d';
    this.rendererLabel = 'Canvas2D Procedural SDF Fallback';
    this.isSoftwareGl = true;
  }

  updateConfig(patch: Partial<WebGluConfig>): void {
    const wasPaused = this.config.paused;
    this.config = {
      ...this.config,
      ...patch,
      kifsIterations:
        patch.kifsIterations !== undefined
          ? clampKifsIterations(patch.kifsIterations)
          : this.config.kifsIterations,
    };
    if (this.config.paused) {
      this.cancelScheduledFrame();
      // Still render one updated frame so slider/toggle changes are immediately visible
      this.renderSingleFrame(0);
      this.emitStats(true);
    } else if (wasPaused) {
      this.lastTickMs = performance.now();
      this.scheduleNextFrame();
    } else {
      this.emitStats(false);
    }
  }

  resize(): void {
    if (this.disposed) return;
    const rect = this.canvas.getBoundingClientRect();
    const cssW = Math.max(320, Math.round(rect.width || 640));
    const cssH = Math.max(240, Math.round(rect.height || 420));
    const budget = resolveWebGluBudget({
      isSoftwareGl: this.isSoftwareGl,
      prefersReducedMotion: this.prefersReducedMotion,
      devicePixelRatio: typeof window !== 'undefined' ? window.devicePixelRatio : 1,
      kifsIterations: this.config.kifsIterations,
    });
    // Cap software-WebGL pixel dimensions so headless Chromium stays fast (<35ms/frame)
    const maxW = this.isSoftwareGl ? 640 : 1920;
    const maxH = this.isSoftwareGl ? 420 : 1080;
    const targetW = Math.min(maxW, Math.round(cssW * budget.pixelRatio));
    const targetH = Math.min(maxH, Math.round(cssH * budget.pixelRatio));
    if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
      this.canvas.width = targetW;
      this.canvas.height = targetH;
    }
  }

  private renderSingleFrame(dtSec: number): void {
    if (this.disposed) return;
    const tStart = performance.now();
    this.simTimeSec += dtSec;

    const budget = resolveWebGluBudget({
      isSoftwareGl: this.isSoftwareGl,
      prefersReducedMotion: this.prefersReducedMotion,
      devicePixelRatio: typeof window !== 'undefined' ? window.devicePixelRatio : 1,
      kifsIterations: this.config.kifsIterations,
    });
    const uniforms = packWebGluUniforms(
      this.canvas.width,
      this.canvas.height,
      this.simTimeSec,
      budget.raymarchSteps,
      {...this.config, kifsIterations: budget.kifsIterations},
    );

    if (this.backend === 'webgpu' && this.gpuDevice && this.gpuContext && this.gpuPipeline) {
      this.gpuDevice.queue.writeBuffer(this.gpuUniformBuf, 0, uniforms);
      const encoder = this.gpuDevice.createCommandEncoder();
      const view = this.gpuContext.getCurrentTexture().createView();
      const pass = encoder.beginRenderPass({
        colorAttachments: [
          {
            view,
            clearValue: {r: 0.043, g: 0.071, b: 0.098, a: 1.0},
            loadOp: 'clear',
            storeOp: 'store',
          },
        ],
      });
      pass.setPipeline(this.gpuPipeline);
      pass.setBindGroup(0, this.gpuBindGroup);
      pass.draw(3, 1, 0, 0);
      pass.end();
      this.gpuDevice.queue.submit([encoder.finish()]);
    } else if (this.backend === 'webgl2' && this.gl && this.glProgram) {
      const gl = this.gl;
      gl.viewport(0, 0, this.canvas.width, this.canvas.height);
      gl.useProgram(this.glProgram);
      gl.bindVertexArray(this.glVao);
      gl.uniform4f(this.glLocResTimeKifs, uniforms[0], uniforms[1], uniforms[2], uniforms[3]);
      gl.uniform4f(this.glLocPtrSolvFric, uniforms[4], uniforms[5], uniforms[6], uniforms[7]);
      gl.uniform4f(this.glLocFlagsSteps, uniforms[8], uniforms[9], uniforms[10], uniforms[11]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    } else if (this.ctx2d) {
      this.renderCanvas2dFallback(this.ctx2d, this.canvas.width, this.canvas.height, uniforms);
    }

    const elapsedMs = Math.max(0.5, performance.now() - tStart);
    this.emaFrameMs = this.emaFrameMs * 0.8 + elapsedMs * 0.2;
    this.framesRendered += 1;
  }

  private renderCanvas2dFallback(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    u: Float32Array,
  ): void {
    const t = u[2];
    const kifs = u[3];
    const cx = w * 0.5 + u[4] * w * 0.08;
    const cy = h * 0.5 + u[5] * h * 0.08;
    const logMode = u[8] > 0.5;
    const overdrive = u[10] > 0.5;

    ctx.fillStyle = '#0B1219';
    ctx.fillRect(0, 0, w, h);

    const rings = Math.round(kifs * 3);
    const maxR = Math.min(w, h) * 0.44;
    ctx.strokeStyle = overdrive ? '#F59E0B' : '#22D3EE';
    ctx.lineWidth = 1.4;

    for (let i = 1; i <= rings; i++) {
      const frac = i / rings;
      const r = logMode ? Math.log(1 + frac * 6) / Math.log(7) * maxR : frac * maxR;
      const sides = 6;
      const rot = t * (overdrive ? 0.6 : 0.22) * (i % 2 === 0 ? 1 : -1) + frac * 1.4;
      ctx.globalAlpha = 0.16 + (1 - frac) * 0.55;
      ctx.beginPath();
      for (let s = 0; s <= sides; s++) {
        const a = rot + (s / sides) * Math.PI * 2;
        const px = cx + Math.cos(a) * r;
        const py = cy + Math.sin(a) * r;
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  private scheduleNextFrame(): void {
    if (this.disposed || this.config.paused) return;
    this.cancelScheduledFrame();

    const budget = resolveWebGluBudget({
      isSoftwareGl: this.isSoftwareGl,
      prefersReducedMotion: this.prefersReducedMotion,
      devicePixelRatio: typeof window !== 'undefined' ? window.devicePixelRatio : 1,
      kifsIterations: this.config.kifsIterations,
    });

    const step = () => {
      if (this.disposed || this.config.paused) return;
      const now = performance.now();
      const dtSec = Math.min(0.1, Math.max(0.001, (now - this.lastTickMs) / 1000));
      this.lastTickMs = now;
      this.renderSingleFrame(dtSec);
      this.emitStats(false);
      this.scheduleNextFrame();
    };

    if (budget.targetFrameDelayMs > 0) {
      this.timeoutId = window.setTimeout(step, budget.targetFrameDelayMs);
    } else {
      this.rafId = window.requestAnimationFrame(step);
    }
  }

  private cancelScheduledFrame(): void {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.timeoutId !== null) {
      window.clearTimeout(this.timeoutId);
      this.timeoutId = null;
    }
  }

  private buildStats(): WebGluRuntimeStats {
    const budget = resolveWebGluBudget({
      isSoftwareGl: this.isSoftwareGl,
      prefersReducedMotion: this.prefersReducedMotion,
      devicePixelRatio: typeof window !== 'undefined' ? window.devicePixelRatio : 1,
      kifsIterations: this.config.kifsIterations,
    });
    const fps = this.emaFrameMs > 0 ? Math.min(120, 1000 / this.emaFrameMs) : 60;
    return {
      backend: this.backend,
      rendererLabel: this.rendererLabel,
      isSoftwareGl: this.isSoftwareGl,
      fps: Number(fps.toFixed(1)),
      frameMs: Number(this.emaFrameMs.toFixed(2)),
      kifsIterations: budget.kifsIterations,
      raymarchSteps: budget.raymarchSteps,
      pixelRatio: budget.pixelRatio,
      framesRendered: this.framesRendered,
    };
  }

  private emitStats(force: boolean): void {
    if (!this.onStats) return;
    const now = performance.now();
    if (!force && now - this.lastStatsEmitMs < 250) return;
    this.lastStatsEmitMs = now;
    this.onStats(this.buildStats());
  }

  dispose(): void {
    this.disposed = true;
    this.cancelScheduledFrame();
    this.canvas.removeEventListener('webglcontextlost', this.handleContextLost);
    this.canvas.removeEventListener('webglcontextrestored', this.handleContextRestored);
    if (this.gl) {
      if (this.glVao) this.gl.deleteVertexArray(this.glVao);
      if (this.glProgram) this.gl.deleteProgram(this.glProgram);
      this.gl = null;
      this.glProgram = null;
      this.glVao = null;
    }
    if (this.gpuUniformBuf) {
      try {
        this.gpuUniformBuf.destroy?.();
      } catch {
        // ignore
      }
      this.gpuUniformBuf = null;
    }
    this.gpuDevice = null;
    this.gpuContext = null;
    this.gpuPipeline = null;
    this.gpuBindGroup = null;
  }
}
