/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_WEBGLU_CONFIG,
  WEBGLU_GLSL_FRAG,
  WEBGLU_MAX_KIFS_ITERATIONS,
  WEBGLU_MIN_KIFS_ITERATIONS,
  WEBGLU_WGSL_SHADER,
  clampKifsIterations,
  isSoftwareRendererString,
  packWebGluUniforms,
  resolveWebGluBudget,
} from './webgluEngine';

test('clampKifsIterations strictly enforces RCPT-1414 2..8 iteration cap', () => {
  assert.equal(clampKifsIterations(1), WEBGLU_MIN_KIFS_ITERATIONS);
  assert.equal(clampKifsIterations(-5), WEBGLU_MIN_KIFS_ITERATIONS);
  assert.equal(clampKifsIterations(6), 6);
  assert.equal(clampKifsIterations(12), WEBGLU_MAX_KIFS_ITERATIONS);
  assert.equal(clampKifsIterations(Number.NaN), DEFAULT_WEBGLU_CONFIG.kifsIterations);
});

test('isSoftwareRendererString detects SwiftShader/llvmpipe and leaves hardware GPUs unthrottled', () => {
  assert.equal(isSoftwareRendererString('ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)))'), true);
  assert.equal(isSoftwareRendererString('llvmpipe (LLVM 15.0.7, 256 bits)'), true);
  assert.equal(isSoftwareRendererString('Microsoft Basic Render Driver'), true);

  assert.equal(isSoftwareRendererString('Apple M3 Max'), false);
  assert.equal(isSoftwareRendererString('NVIDIA GeForce RTX 4090'), false);
});

test('resolveWebGluBudget caps software-WebGL DPR/steps/KIFS and paces frames', () => {
  const sw = resolveWebGluBudget({
    isSoftwareGl: true,
    prefersReducedMotion: false,
    devicePixelRatio: 2,
    kifsIterations: 8,
  });
  assert.equal(sw.pixelRatio, 1);
  assert.equal(sw.raymarchSteps, 36);
  assert.equal(sw.kifsIterations, 5);
  assert.equal(sw.targetFrameDelayMs, 64);

  const hw = resolveWebGluBudget({
    isSoftwareGl: false,
    prefersReducedMotion: false,
    devicePixelRatio: 3,
    kifsIterations: 8,
  });
  assert.equal(hw.pixelRatio, 2);
  assert.equal(hw.raymarchSteps, 64);
  assert.equal(hw.kifsIterations, 8);
  assert.equal(hw.targetFrameDelayMs, 0);
});

test('packWebGluUniforms produces 48-byte aligned Float32Array and shaders retain |grad| < 0.0001 guard', () => {
  const u = packWebGluUniforms(1280, 720, 3.5, 64, {
    ...DEFAULT_WEBGLU_CONFIG,
    kifsIterations: 15,
    logSphericalZoom: true,
    gradientTaaEnabled: true,
    overdriveEnabled: true,
    pointerX: 2.5,
    pointerY: -3.0,
  });
  assert.equal(u.length, 12);
  assert.equal(u.byteLength, 48);
  assert.equal(u[0], 1280);
  assert.equal(u[1], 720);
  assert.equal(u[2], 3.5);
  assert.equal(u[3], 8); // clamped
  assert.equal(u[4], 1); // clamped pointerX
  assert.equal(u[5], -1); // clamped pointerY
  assert.equal(u[8], 1); // logSphericalZoom
  assert.equal(u[9], 1); // gradientTaaEnabled
  assert.equal(u[10], 1); // overdriveEnabled
  assert.equal(u[11], 64);

  // Verify RCPT-1415 |grad| < 0.0001 safety guard exists in both WGSL and GLSL ES 3.00 shaders
  assert.ok(WEBGLU_WGSL_SHADER.includes('gLen < 0.0001'));
  assert.ok(WEBGLU_WGSL_SHADER.includes('gMag < 0.0001'));
  assert.ok(WEBGLU_GLSL_FRAG.includes('gLen < 0.0001'));
  assert.ok(WEBGLU_GLSL_FRAG.includes('gMag < 0.0001'));
});
