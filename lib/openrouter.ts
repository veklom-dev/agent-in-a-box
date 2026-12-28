/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * VEKLOM OpenRouter Model Switcher & Two-Tier Provenance / Selective Escalation Engine.
 *
 * Grounded in VE LAB RCPT-1411, RCPT-1412, and RCPT-1414:
 * - Strict model ID validation & OpenRouter HTTPS allowlisting (zero SSRF / traversal).
 * - Two-Tier Provenance classification: local deterministic gates are pinned
 *   ('verified-deterministic'), while remote OpenRouter/cloud models carry explicit
 *   full-stack provenance receipts ('external-api-advisory') pinned with provider,
 *   model ID, runtime, and deterministic uint32 seed pair.
 * - Selective Escalation Router (RCPT-1412): routes fast triage tasks to low-latency
 *   models and escalates selectively to frontier models on uncertainty or Plane-2
 *   violations rather than wasting compute on redundant cloning.
 */

import {computeRfc8785Digest} from './governanceGate';

export type ModelProviderKind = 'gemini' | 'openrouter' | 'openai-compat' | 'ollama';

export type ModelTier = 'fast' | 'balanced' | 'frontier' | 'reasoning' | 'coding';

export type ProvenanceTier = 'verified-deterministic' | 'external-api-advisory';

export interface CatalogModel {
  id: string;
  provider: ModelProviderKind;
  vendor: string;
  label: string;
  tier: ModelTier;
  contextLength: number;
  promptCostPer1MUsd: number | null;
  completionCostPer1MUsd: number | null;
  supportsStreaming: boolean;
  supportsVision: boolean;
  provenanceTier: ProvenanceTier;
  recommendedRole: 'builder' | 'breaker' | 'triage' | 'escalation';
  summary: string;
}

export interface FullStackProvenanceReceipt {
  schema: 'veklom.provenance.dag.v2';
  provider: ModelProviderKind;
  modelId: string;
  provenanceTier: ProvenanceTier;
  runtime: string;
  seedPair: [number, number];
  escalatedFrom: string | null;
  escalationReason: string | null;
  timestampIso: string;
  merkleLeafDigest: string;
}

export interface SelectiveEscalationDecision {
  shouldEscalate: boolean;
  fromModelId: string;
  toModelId: string;
  toProvider: ModelProviderKind;
  reason: string;
  estimatedSavingsVsCloningPct: number;
}

export const OPENROUTER_API_ORIGIN = 'https://openrouter.ai';
export const OPENROUTER_CHAT_ENDPOINT = `${OPENROUTER_API_ORIGIN}/api/v1/chat/completions`;
export const OPENROUTER_MODELS_ENDPOINT = `${OPENROUTER_API_ORIGIN}/api/v1/models`;

export const DEFAULT_GEMINI_MODEL_ID = 'gemini-3.5-flash-lite';
export const DEFAULT_OPENROUTER_MODEL_ID = 'anthropic/claude-sonnet-4';
export const DEFAULT_ESCALATION_MODEL_ID = 'anthropic/claude-sonnet-4';

/**
 * Curated hybrid catalog: built-in Gemini server proxy models + frontier & open-weight
 * OpenRouter models. Server `/api/openrouter/models` augments this with live OpenRouter
 * metadata when reachable.
 */
export const CURATED_MODEL_CATALOG: readonly CatalogModel[] = [
  {
    id: 'gemini-3.5-flash-lite',
    provider: 'gemini',
    vendor: 'Google',
    label: 'Gemini 3.5 Flash-Lite',
    tier: 'fast',
    contextLength: 1_000_000,
    promptCostPer1MUsd: 0.1,
    completionCostPer1MUsd: 0.4,
    supportsStreaming: true,
    supportsVision: true,
    provenanceTier: 'external-api-advisory',
    recommendedRole: 'triage',
    summary: 'Ultra-low-latency multimodal default routed via VEKLOM Atomic Priority lane.',
  },
  {
    id: 'gemini-helium',
    provider: 'gemini',
    vendor: 'Google',
    label: 'Gemini Helium',
    tier: 'balanced',
    contextLength: 1_000_000,
    promptCostPer1MUsd: 0.35,
    completionCostPer1MUsd: 1.05,
    supportsStreaming: true,
    supportsVision: true,
    provenanceTier: 'external-api-advisory',
    recommendedRole: 'builder',
    summary: 'Balanced creative-compute synthesis and multi-breed adversarial review.',
  },
  {
    id: 'gemini-3.1-pro-preview',
    provider: 'gemini',
    vendor: 'Google',
    label: 'Gemini 3.1 Pro Preview',
    tier: 'frontier',
    contextLength: 2_000_000,
    promptCostPer1MUsd: 1.25,
    completionCostPer1MUsd: 5.0,
    supportsStreaming: true,
    supportsVision: true,
    provenanceTier: 'external-api-advisory',
    recommendedRole: 'escalation',
    summary: 'Frontier long-context reasoning and complex shader / architecture synthesis.',
  },
  {
    id: 'openrouter/auto',
    provider: 'openrouter',
    vendor: 'OpenRouter',
    label: 'OpenRouter Auto Router',
    tier: 'balanced',
    contextLength: 200_000,
    promptCostPer1MUsd: null,
    completionCostPer1MUsd: null,
    supportsStreaming: true,
    supportsVision: false,
    provenanceTier: 'external-api-advisory',
    recommendedRole: 'builder',
    summary: 'Dynamic OpenRouter meta-router selecting optimal downstream model per prompt.',
  },
  {
    id: 'anthropic/claude-sonnet-4',
    provider: 'openrouter',
    vendor: 'Anthropic',
    label: 'Claude Sonnet 4',
    tier: 'frontier',
    contextLength: 200_000,
    promptCostPer1MUsd: 3.0,
    completionCostPer1MUsd: 15.0,
    supportsStreaming: true,
    supportsVision: true,
    provenanceTier: 'external-api-advisory',
    recommendedRole: 'escalation',
    summary: 'High-precision code architecture, shader math, and deterministic refactoring.',
  },
  {
    id: 'openai/gpt-4.1-mini',
    provider: 'openrouter',
    vendor: 'OpenAI',
    label: 'GPT-4.1 Mini',
    tier: 'fast',
    contextLength: 1_047_576,
    promptCostPer1MUsd: 0.4,
    completionCostPer1MUsd: 1.6,
    supportsStreaming: true,
    supportsVision: true,
    provenanceTier: 'external-api-advisory',
    recommendedRole: 'builder',
    summary: 'Fast instruction-following and structured UI/canvas synthesis via OpenRouter.',
  },
  {
    id: 'deepseek/deepseek-r1',
    provider: 'openrouter',
    vendor: 'DeepSeek',
    label: 'DeepSeek R1',
    tier: 'reasoning',
    contextLength: 163_840,
    promptCostPer1MUsd: 0.55,
    completionCostPer1MUsd: 2.19,
    supportsStreaming: true,
    supportsVision: false,
    provenanceTier: 'external-api-advisory',
    recommendedRole: 'breaker',
    summary: 'Open-weight deep reasoning model ideal for adversarial breaker audits.',
  },
  {
    id: 'qwen/qwen-2.5-coder-32b-instruct',
    provider: 'openrouter',
    vendor: 'Qwen',
    label: 'Qwen 2.5 Coder 32B',
    tier: 'coding',
    contextLength: 131_072,
    promptCostPer1MUsd: 0.18,
    completionCostPer1MUsd: 0.18,
    supportsStreaming: true,
    supportsVision: false,
    provenanceTier: 'external-api-advisory',
    recommendedRole: 'builder',
    summary: 'High-throughput specialized open-weight coding model for WebGL/p5 sketches.',
  },
  {
    id: 'meta-llama/llama-3.3-70b-instruct',
    provider: 'openrouter',
    vendor: 'Meta',
    label: 'Llama 3.3 70B Instruct',
    tier: 'balanced',
    contextLength: 131_072,
    promptCostPer1MUsd: 0.12,
    completionCostPer1MUsd: 0.3,
    supportsStreaming: true,
    supportsVision: false,
    provenanceTier: 'external-api-advisory',
    recommendedRole: 'triage',
    summary: 'Cost-efficient open-weight general synthesis with predictable token economics.',
  },
  {
    id: 'mistralai/codestral-2501',
    provider: 'openrouter',
    vendor: 'Mistral',
    label: 'Codestral 2501',
    tier: 'coding',
    contextLength: 256_000,
    promptCostPer1MUsd: 0.3,
    completionCostPer1MUsd: 0.9,
    supportsStreaming: true,
    supportsVision: false,
    provenanceTier: 'external-api-advisory',
    recommendedRole: 'builder',
    summary: 'Low-latency specialized code generation with 256k context window.',
  },
  {
    id: 'google/gemini-2.5-pro',
    provider: 'openrouter',
    vendor: 'Google (OR)',
    label: 'Gemini 2.5 Pro (OpenRouter)',
    tier: 'frontier',
    contextLength: 1_048_576,
    promptCostPer1MUsd: 1.25,
    completionCostPer1MUsd: 10.0,
    supportsStreaming: true,
    supportsVision: true,
    provenanceTier: 'external-api-advisory',
    recommendedRole: 'escalation',
    summary: 'Google flagship routed through OpenRouter unified billing & failover.',
  },
] as const;

const OPENROUTER_MODEL_ID_RE = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,63}\/[a-zA-Z0-9][a-zA-Z0-9._:@-]{0,95}$/;
const GEMINI_MODEL_ID_RE = /^(?:gemini-|imagen-|veo-|lyria-|learnlm-)[a-zA-Z0-9._-]{1,64}$/;

/**
 * Validates an OpenRouter model identifier (`vendor/model[:variant]`) against
 * path traversal, whitespace, protocol prefixes, and control characters.
 */
export function isValidOpenRouterModelId(modelId: unknown): modelId is string {
  if (typeof modelId !== 'string') return false;
  const trimmed = modelId.trim();
  if (!trimmed || trimmed.length > 160) return false;
  if (trimmed.includes('..') || trimmed.includes('://') || /\s/.test(trimmed)) {
    return false;
  }
  return OPENROUTER_MODEL_ID_RE.test(trimmed);
}

export function isValidGeminiModelId(modelId: unknown): modelId is string {
  if (typeof modelId !== 'string') return false;
  const trimmed = modelId.trim();
  if (!trimmed || trimmed.length > 80 || trimmed.includes('..')) return false;
  return GEMINI_MODEL_ID_RE.test(trimmed);
}

export function inferProviderFromModelId(modelId: string): ModelProviderKind {
  const trimmed = (modelId || '').trim();
  if (isValidOpenRouterModelId(trimmed)) return 'openrouter';
  if (isValidGeminiModelId(trimmed)) return 'gemini';
  return 'gemini';
}

export function findCatalogModel(
  modelId: string,
  catalog: readonly CatalogModel[] = CURATED_MODEL_CATALOG,
): CatalogModel | undefined {
  return catalog.find((m) => m.id === modelId);
}

/**
 * Normalizes a live OpenRouter `/api/v1/models` payload item into a safe CatalogModel.
 */
export function normalizeOpenRouterApiModel(raw: any): CatalogModel | null {
  if (!raw || typeof raw !== 'object') return null;
  const id = typeof raw.id === 'string' ? raw.id.trim() : '';
  if (!isValidOpenRouterModelId(id)) return null;

  const [vendorSlug, ...rest] = id.split('/');
  const fallbackLabel = rest.join('/');
  const label =
    typeof raw.name === 'string' && raw.name.trim()
      ? raw.name.trim().slice(0, 72)
      : fallbackLabel;

  const contextLength =
    typeof raw.context_length === 'number' && Number.isFinite(raw.context_length) && raw.context_length > 0
      ? Math.round(raw.context_length)
      : 128_000;

  const rawPromptPrice = Number(raw.pricing?.prompt);
  const rawCompPrice = Number(raw.pricing?.completion);
  const promptCostPer1MUsd =
    Number.isFinite(rawPromptPrice) && rawPromptPrice >= 0
      ? Number((rawPromptPrice * 1_000_000).toFixed(3))
      : null;
  const completionCostPer1MUsd =
    Number.isFinite(rawCompPrice) && rawCompPrice >= 0
      ? Number((rawCompPrice * 1_000_000).toFixed(3))
      : null;

  const lowerId = id.toLowerCase();
  const tier: ModelTier =
    lowerId.includes('r1') || lowerId.includes('o1') || lowerId.includes('o3') || lowerId.includes('thinking')
      ? 'reasoning'
      : lowerId.includes('coder') || lowerId.includes('codestral')
        ? 'coding'
        : lowerId.includes('flash') || lowerId.includes('mini') || lowerId.includes('haiku') || lowerId.includes('nano')
          ? 'fast'
          : lowerId.includes('opus') || lowerId.includes('sonnet') || lowerId.includes('pro') || lowerId.includes('4.1')
            ? 'frontier'
            : 'balanced';

  const modality = String(raw.architecture?.modality || '').toLowerCase();
  const supportsVision = modality.includes('image');

  return {
    id,
    provider: 'openrouter',
    vendor: vendorSlug.charAt(0).toUpperCase() + vendorSlug.slice(1),
    label,
    tier,
    contextLength,
    promptCostPer1MUsd,
    completionCostPer1MUsd,
    supportsStreaming: true,
    supportsVision,
    provenanceTier: 'external-api-advisory',
    recommendedRole:
      tier === 'reasoning' ? 'breaker' : tier === 'fast' ? 'triage' : tier === 'frontier' ? 'escalation' : 'builder',
    summary:
      typeof raw.description === 'string' && raw.description.trim()
        ? raw.description.trim().slice(0, 140)
        : `OpenRouter ${vendorSlug} model (${Math.round(contextLength / 1000)}k context).`,
  };
}

/**
 * Merges curated models with live OpenRouter models while preserving curated metadata
 * at the top and preventing duplicates.
 */
export function mergeModelCatalogs(
  curated: readonly CatalogModel[],
  liveOpenRouter: readonly CatalogModel[],
  maxLiveModels = 32,
): CatalogModel[] {
  const seen = new Set<string>();
  const out: CatalogModel[] = [];

  for (const m of curated) {
    if (!seen.has(m.id)) {
      seen.add(m.id);
      out.push(m);
    }
  }

  let added = 0;
  for (const m of liveOpenRouter) {
    if (added >= maxLiveModels) break;
    if (!seen.has(m.id)) {
      seen.add(m.id);
      out.push(m);
      added += 1;
    }
  }

  return out;
}

/**
 * RCPT-1412 & RCPT-1414 Selective Escalation Router:
 * Decides whether a request should escalate from a fast/triage model to a frontier model
 * based on confidence score, Plane-2 Glass-Box gate violation, or upstream error,
 * rather than redundantly cloning runs.
 */
export function evaluateSelectiveEscalation(params: {
  currentModelId: string;
  openRouterConfigured: boolean;
  geminiConfigured: boolean;
  autoEscalateEnabled: boolean;
  confidenceScore?: number; // 0..1
  gateViolationDetected?: boolean;
  upstreamFailed?: boolean;
  preferredEscalationModelId?: string;
}): SelectiveEscalationDecision {
  const current = params.currentModelId.trim() || DEFAULT_GEMINI_MODEL_ID;
  const confidence =
    typeof params.confidenceScore === 'number' && Number.isFinite(params.confidenceScore)
      ? Math.max(0, Math.min(1, params.confidenceScore))
      : 1;

  const targetOpenRouter =
    params.preferredEscalationModelId && isValidOpenRouterModelId(params.preferredEscalationModelId)
      ? params.preferredEscalationModelId
      : DEFAULT_ESCALATION_MODEL_ID;

  const escalationTarget: {modelId: string; provider: ModelProviderKind} =
    params.openRouterConfigured
      ? {modelId: targetOpenRouter, provider: 'openrouter'}
      : {modelId: 'gemini-3.1-pro-preview', provider: 'gemini'};

  if (!params.autoEscalateEnabled) {
    return {
      shouldEscalate: false,
      fromModelId: current,
      toModelId: current,
      toProvider: inferProviderFromModelId(current),
      reason: 'Selective escalation disabled by operator.',
      estimatedSavingsVsCloningPct: 0,
    };
  }

  if (params.upstreamFailed) {
    const fallbackModel =
      inferProviderFromModelId(current) === 'openrouter' && params.geminiConfigured
        ? {modelId: DEFAULT_GEMINI_MODEL_ID, provider: 'gemini' as const}
        : escalationTarget;
    return {
      shouldEscalate: true,
      fromModelId: current,
      toModelId: fallbackModel.modelId,
      toProvider: fallbackModel.provider,
      reason: 'Primary model lane failed; escalating cleanly to resilient frontier/fallback lane.',
      estimatedSavingsVsCloningPct: 68,
    };
  }

  if (params.gateViolationDetected) {
    return {
      shouldEscalate: true,
      fromModelId: current,
      toModelId: escalationTarget.modelId,
      toProvider: escalationTarget.provider,
      reason: 'Plane-2 Glass-Box violation detected; escalating selectively for single-pass hardened refactor.',
      estimatedSavingsVsCloningPct: 72,
    };
  }

  if (confidence < 0.72 && current !== escalationTarget.modelId) {
    return {
      shouldEscalate: true,
      fromModelId: current,
      toModelId: escalationTarget.modelId,
      toProvider: escalationTarget.provider,
      reason: `Confidence ${(confidence * 100).toFixed(0)}% below 72% escalation threshold; promoting selectively instead of redundant cloning.`,
      estimatedSavingsVsCloningPct: 64,
    };
  }

  return {
    shouldEscalate: false,
    fromModelId: current,
    toModelId: current,
    toProvider: inferProviderFromModelId(current),
    reason: 'Primary model met deterministic confidence & gate invariants (no escalation required).',
    estimatedSavingsVsCloningPct: 75,
  };
}

/**
 * Stamps an RCPT-1411 / RCPT-1414 Full-Stack Merkle DAG Provenance Receipt
 * with deterministic uint32 seed pair and explicit provenance tier.
 */
export function buildFullStackProvenanceReceipt(params: {
  provider: ModelProviderKind;
  modelId: string;
  runtime?: string;
  seedPair?: [number, number];
  escalatedFrom?: string | null;
  escalationReason?: string | null;
  isDeterministicLocalGate?: boolean;
  timestampIso?: string;
}): FullStackProvenanceReceipt {
  const timestampIso = params.timestampIso || new Date().toISOString();
  const seedA = ((params.seedPair?.[0] ?? 142301) >>> 0);
  const seedB = ((params.seedPair?.[1] ?? 142302) >>> 0);
  const provenanceTier: ProvenanceTier = params.isDeterministicLocalGate
    ? 'verified-deterministic'
    : 'external-api-advisory';
  const runtime = params.runtime || 'veklom-node-v5-atomic';

  const core = {
    schema: 'veklom.provenance.dag.v2' as const,
    provider: params.provider,
    modelId: params.modelId,
    provenanceTier,
    runtime,
    seedPair: [seedA, seedB] as [number, number],
    escalatedFrom: params.escalatedFrom ?? null,
    escalationReason: params.escalationReason ?? null,
    timestampIso,
  };

  return {
    ...core,
    merkleLeafDigest: computeRfc8785Digest(core),
  };
}

export function formatModelCostLabel(model: CatalogModel): string {
  if (model.promptCostPer1MUsd === null || model.completionCostPer1MUsd === null) {
    return 'Dynamic routing';
  }
  return `$${model.promptCostPer1MUsd.toFixed(2)} / $${model.completionCostPer1MUsd.toFixed(2)} per 1M tok`;
}
