/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type EnsembleMode = 'builder-only' | 'multi-breed' | 'fast-triage';
export type SpecialistBreed = 'builder' | 'breaker' | 'triage';
export type ComputeTier = 'webgpu-primary' | 'wasm-cpu-fallback' | 'cloud-escalation';

export interface HardwareProbeInput {
  hasWebGpu: boolean;
  adapterVendor?: string;
  adapterArchitecture?: string;
  maxBufferSizeMb?: number;
  hasShaderF16?: boolean;
  hasWasm: boolean;
  hasWebWorkers: boolean;
  hardwareConcurrency?: number;
  webNnDetected: boolean;
}

export interface HardwareCapabilities {
  hasWebGpu: boolean;
  adapterVendor: string;
  adapterArchitecture: string;
  maxBufferSizeMb: number;
  hasShaderF16: boolean;
  hasWasm: boolean;
  hasWebWorkers: boolean;
  hardwareConcurrency: number;
  webNnDetected: boolean;
  webNnProductionAllowed: false;
  activeComputeTier: ComputeTier;
  policyNote: string;
}

export interface ProviderDescriptor {
  id: 'gemini' | 'openrouter' | 'openai-compat' | 'ollama';
  label: string;
  configured: boolean;
  locality: 'cloud' | 'local-or-vpc';
  models: {
    builder: string;
    breaker: string;
    triage: string;
  };
  envHint: string;
}

export interface RoutingStep {
  breed: SpecialistBreed;
  providerId: ProviderDescriptor['id'];
  model: string;
  executionPlane: 'cloud-proxy' | 'local-deterministic-gate';
  purpose: string;
}

export interface RoutingPlan {
  mode: EnsembleMode;
  providerId: ProviderDescriptor['id'];
  computeTier: ComputeTier;
  steps: RoutingStep[];
}

/**
 * Evaluates browser compute capabilities and enforces the production guardrail:
 * WebGPU primary (maxBufferSize >= 256 MB) -> Wasm/CPU fallback -> Cloud escalation.
 * WebNN is explicitly marked preview-only and never selected for production routing.
 */
export function evaluateComputeRoutingPolicy(
  probe: HardwareProbeInput,
): HardwareCapabilities {
  const maxBufferSizeMb = Number(probe.maxBufferSizeMb ?? (probe.hasWebGpu ? 256 : 0));
  const meetsBufferFloor = probe.hasWebGpu && maxBufferSizeMb >= 256;
  const activeComputeTier: ComputeTier = meetsBufferFloor
    ? 'webgpu-primary'
    : 'wasm-cpu-fallback';

  const policyNote = meetsBufferFloor
    ? `WebGPU primary ready (${maxBufferSizeMb} MB max buffer${probe.hasShaderF16 ? ', shader-f16' : ''}); cloud proxy handles heavy multi-breed synthesis. WebNN remains preview-only (disabled for prod).`
    : 'WebGPU unavailable or below 256 MB buffer floor; using TypedArray + Web Worker / WASM SIMD fallback with cloud escalation. WebNN remains preview-only (disabled for prod).';

  return {
    hasWebGpu: meetsBufferFloor,
    adapterVendor: probe.adapterVendor || (meetsBufferFloor ? 'WebGPU Adapter' : 'Software / CPU'),
    adapterArchitecture: probe.adapterArchitecture || (meetsBufferFloor ? 'gpu-compute' : 'wasm-simd-fallback'),
    maxBufferSizeMb,
    hasShaderF16: Boolean(probe.hasShaderF16),
    hasWasm: probe.hasWasm,
    hasWebWorkers: probe.hasWebWorkers,
    hardwareConcurrency: Math.max(1, Number(probe.hardwareConcurrency || 1)),
    webNnDetected: probe.webNnDetected,
    webNnProductionAllowed: false,
    activeComputeTier,
    policyNote,
  };
}

export async function probeBrowserHardwareCapabilities(): Promise<HardwareCapabilities> {
  const nav = typeof navigator !== 'undefined' ? (navigator as any) : null;
  let hasWebGpu = false;
  let adapterVendor = '';
  let adapterArchitecture = '';
  let maxBufferSizeMb = 0;
  let hasShaderF16 = false;

  if (typeof isSecureContext !== 'undefined' && isSecureContext && nav?.gpu && typeof nav.gpu.requestAdapter === 'function') {
    try {
      const adapter = await nav.gpu.requestAdapter();
      if (adapter) {
        hasWebGpu = true;
        const info = (adapter as any).info || {};
        adapterVendor = String(info.vendor || info.description || 'WebGPU GPU');
        adapterArchitecture = String(info.architecture || 'webgpu-compute');
        const rawMaxBuf = Number((adapter as any).limits?.maxBufferSize || 268435456);
        maxBufferSizeMb = Math.round(rawMaxBuf / (1024 * 1024));
        hasShaderF16 = Boolean((adapter as any).features?.has?.('shader-f16'));
      }
    } catch {
      hasWebGpu = false;
    }
  }

  return evaluateComputeRoutingPolicy({
    hasWebGpu,
    adapterVendor,
    adapterArchitecture,
    maxBufferSizeMb,
    hasShaderF16,
    hasWasm: typeof WebAssembly === 'object',
    hasWebWorkers: typeof Worker === 'function',
    hardwareConcurrency: nav?.hardwareConcurrency || 4,
    webNnDetected: Boolean(nav && 'ml' in nav),
  });
}

export const DEFAULT_PROVIDERS: ProviderDescriptor[] = [
  {
    id: 'gemini',
    label: 'Gemini Server Proxy',
    configured: true,
    locality: 'cloud',
    models: {
      builder: 'gemini-helium',
      breaker: 'gemini-helium',
      triage: 'gemini-3.5-flash-lite',
    },
    envHint: 'GEMINI_API_KEY',
  },
  {
    id: 'openrouter',
    label: 'OpenRouter Multi-Model Gateway',
    configured: false,
    locality: 'cloud',
    models: {
      builder: 'anthropic/claude-sonnet-4',
      breaker: 'deepseek/deepseek-r1',
      triage: 'openai/gpt-4.1-mini',
    },
    envHint: 'OPENROUTER_API_KEY',
  },
  {
    id: 'openai-compat',
    label: 'OpenAI-Compatible Custom Endpoint',
    configured: false,
    locality: 'cloud',
    models: {
      builder: 'gpt-4.1-mini',
      breaker: 'gpt-4.1-mini',
      triage: 'gpt-4.1-nano',
    },
    envHint: 'OPENAI_COMPAT_BASE_URL + OPENAI_COMPAT_API_KEY',
  },
  {
    id: 'ollama',
    label: 'Local Ollama / vLLM Endpoint',
    configured: false,
    locality: 'local-or-vpc',
    models: {
      builder: 'qwen2.5-coder:14b',
      breaker: 'llama3.2:latest',
      triage: 'qwen2.5-coder:7b',
    },
    envHint: 'OLLAMA_BASE_URL',
  },
];

export function buildRoutingPlan(
  mode: EnsembleMode,
  providerId: ProviderDescriptor['id'],
  hardwareCaps: HardwareCapabilities,
  providers: ProviderDescriptor[] = DEFAULT_PROVIDERS,
  selectedModelOverride?: string,
): RoutingPlan {
  const chosen =
    providers.find((p) => p.id === providerId && p.configured) ||
    providers.find((p) => p.configured) ||
    DEFAULT_PROVIDERS[0];

  const primaryOverride =
    selectedModelOverride && selectedModelOverride.trim()
      ? selectedModelOverride.trim()
      : null;

  const steps: RoutingStep[] = [];

  if (mode === 'fast-triage') {
    steps.push({
      breed: 'triage',
      providerId: chosen.id,
      model: primaryOverride || chosen.models.triage,
      executionPlane: 'cloud-proxy',
      purpose: 'Low-latency sketch generation or targeted patch.',
    });
  } else {
    steps.push({
      breed: 'builder',
      providerId: chosen.id,
      model: primaryOverride || chosen.models.builder,
      executionPlane: 'cloud-proxy',
      purpose: 'Primary p5.js architecture, compute loops, and canvas synthesis.',
    });
  }

  if (mode === 'multi-breed') {
    steps.push({
      breed: 'breaker',
      providerId: chosen.id,
      model: chosen.models.breaker,
      executionPlane: 'cloud-proxy',
      purpose:
        'Adversarial Breaker reviews generated code for O(n^2) stalls, NaN edge cases, and bridge contract errors.',
    });
  }

  steps.push({
    breed: 'triage',
    providerId: chosen.id,
    model: 'veklom.lut.v1 (0-LLM deterministic)',
    executionPlane: 'local-deterministic-gate',
    purpose: 'Fail-closed Plane-2 Glass-Box LUT verification + RFC-8785 digesting.',
  });

  return {
    mode,
    providerId: chosen.id,
    computeTier: hardwareCaps.activeComputeTier,
    steps,
  };
}
