import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildRoutingPlan,
  DEFAULT_PROVIDERS,
  evaluateComputeRoutingPolicy,
} from './modelRouter';

test('evaluateComputeRoutingPolicy picks WebGPU primary when adapter exists and always disables WebNN for production', () => {
  const gpuCaps = evaluateComputeRoutingPolicy({
    hasWebGpu: true,
    adapterVendor: 'apple',
    adapterArchitecture: 'metal-3',
    hasWasm: true,
    hasWebWorkers: true,
    hardwareConcurrency: 10,
    webNnDetected: true,
  });
  assert.equal(gpuCaps.activeComputeTier, 'webgpu-primary');
  assert.equal(gpuCaps.webNnProductionAllowed, false);
  assert.match(gpuCaps.policyNote, /preview-only/i);

  const cpuCaps = evaluateComputeRoutingPolicy({
    hasWebGpu: false,
    hasWasm: true,
    hasWebWorkers: true,
    hardwareConcurrency: 4,
    webNnDetected: true,
  });
  assert.equal(cpuCaps.activeComputeTier, 'wasm-cpu-fallback');
  assert.equal(cpuCaps.webNnProductionAllowed, false);
});

test('buildRoutingPlan includes Builder + Adversarial Breaker + deterministic Plane-2 gate in multi-breed mode', () => {
  const caps = evaluateComputeRoutingPolicy({
    hasWebGpu: false,
    hasWasm: true,
    hasWebWorkers: true,
    webNnDetected: false,
  });

  const plan = buildRoutingPlan('multi-breed', 'gemini', caps, DEFAULT_PROVIDERS);
  assert.equal(plan.providerId, 'gemini');
  assert.equal(plan.steps.length, 3);
  assert.equal(plan.steps[0].breed, 'builder');
  assert.equal(plan.steps[1].breed, 'breaker');
  assert.equal(plan.steps[2].executionPlane, 'local-deterministic-gate');
});

test('buildRoutingPlan falls back to configured provider if requested external provider is unconfigured', () => {
  const caps = evaluateComputeRoutingPolicy({
    hasWebGpu: true,
    hasWasm: true,
    hasWebWorkers: true,
    webNnDetected: false,
  });

  const plan = buildRoutingPlan('fast-triage', 'ollama', caps, DEFAULT_PROVIDERS);
  assert.equal(plan.providerId, 'gemini');
  assert.equal(plan.steps[0].breed, 'triage');
  assert.equal(plan.steps[0].model, 'gemini-3.5-flash-lite');
});
