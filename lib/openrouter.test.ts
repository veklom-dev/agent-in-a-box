/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CURATED_MODEL_CATALOG,
  buildFullStackProvenanceReceipt,
  evaluateSelectiveEscalation,
  formatModelCostLabel,
  inferProviderFromModelId,
  isValidGeminiModelId,
  isValidOpenRouterModelId,
  mergeModelCatalogs,
  normalizeOpenRouterApiModel,
} from './openrouter';

test('isValidOpenRouterModelId accepts valid vendor/model ids and rejects traversal/URLs', () => {
  assert.equal(isValidOpenRouterModelId('anthropic/claude-sonnet-4'), true);
  assert.equal(isValidOpenRouterModelId('openrouter/auto'), true);
  assert.equal(isValidOpenRouterModelId('deepseek/deepseek-r1:free'), true);
  assert.equal(isValidOpenRouterModelId('meta-llama/llama-3.3-70b-instruct'), true);

  assert.equal(isValidOpenRouterModelId(''), false);
  assert.equal(isValidOpenRouterModelId('gemini-3.5-flash-lite'), false);
  assert.equal(isValidOpenRouterModelId('../etc/passwd'), false);
  assert.equal(isValidOpenRouterModelId('anthropic/../secret'), false);
  assert.equal(isValidOpenRouterModelId('https://evil.example/model'), false);
  assert.equal(isValidOpenRouterModelId('openai/gpt 4o'), false);
  assert.equal(isValidOpenRouterModelId(null), false);
});

test('isValidGeminiModelId and inferProviderFromModelId classify providers cleanly', () => {
  assert.equal(isValidGeminiModelId('gemini-3.5-flash-lite'), true);
  assert.equal(isValidGeminiModelId('gemini-3.1-pro-preview'), true);
  assert.equal(isValidGeminiModelId('anthropic/claude-sonnet-4'), false);

  assert.equal(inferProviderFromModelId('anthropic/claude-sonnet-4'), 'openrouter');
  assert.equal(inferProviderFromModelId('gemini-3.5-flash-lite'), 'gemini');
});

test('normalizeOpenRouterApiModel converts live API rows and rejects malformed items', () => {
  const normalized = normalizeOpenRouterApiModel({
    id: 'openai/o3-mini',
    name: 'OpenAI o3-mini',
    context_length: 200000,
    pricing: {prompt: '0.0000011', completion: '0.0000044'},
    architecture: {modality: 'text+image->text'},
    description: 'Compact reasoning model.',
  });
  assert.ok(normalized);
  assert.equal(normalized.provider, 'openrouter');
  assert.equal(normalized.tier, 'reasoning');
  assert.equal(normalized.recommendedRole, 'breaker');
  assert.equal(normalized.supportsVision, true);
  assert.equal(normalized.promptCostPer1MUsd, 1.1);
  assert.equal(normalized.completionCostPer1MUsd, 4.4);
  assert.equal(normalized.provenanceTier, 'external-api-advisory');

  assert.equal(normalizeOpenRouterApiModel({id: 'https://bad.url/foo'}), null);
  assert.equal(normalizeOpenRouterApiModel(null), null);
});

test('mergeModelCatalogs preserves curated items first without duplicates', () => {
  const live = [
    normalizeOpenRouterApiModel({id: 'anthropic/claude-sonnet-4', name: 'Duplicate'})!,
    normalizeOpenRouterApiModel({id: 'x-ai/grok-3-mini', name: 'Grok 3 Mini'})!,
  ];
  const merged = mergeModelCatalogs(CURATED_MODEL_CATALOG, live, 10);
  const ids = merged.map((m) => m.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(merged.length, CURATED_MODEL_CATALOG.length + 1);
  assert.equal(merged[merged.length - 1].id, 'x-ai/grok-3-mini');
});

test('evaluateSelectiveEscalation promotes on low confidence, gate violation, or upstream error', () => {
  const nominal = evaluateSelectiveEscalation({
    currentModelId: 'gemini-3.5-flash-lite',
    openRouterConfigured: true,
    geminiConfigured: true,
    autoEscalateEnabled: true,
    confidenceScore: 0.92,
  });
  assert.equal(nominal.shouldEscalate, false);
  assert.equal(nominal.toModelId, 'gemini-3.5-flash-lite');

  const lowConf = evaluateSelectiveEscalation({
    currentModelId: 'gemini-3.5-flash-lite',
    openRouterConfigured: true,
    geminiConfigured: true,
    autoEscalateEnabled: true,
    confidenceScore: 0.54,
  });
  assert.equal(lowConf.shouldEscalate, true);
  assert.equal(lowConf.toProvider, 'openrouter');
  assert.equal(lowConf.toModelId, 'anthropic/claude-sonnet-4');

  const gateFailNoOr = evaluateSelectiveEscalation({
    currentModelId: 'gemini-3.5-flash-lite',
    openRouterConfigured: false,
    geminiConfigured: true,
    autoEscalateEnabled: true,
    gateViolationDetected: true,
  });
  assert.equal(gateFailNoOr.shouldEscalate, true);
  assert.equal(gateFailNoOr.toProvider, 'gemini');
  assert.equal(gateFailNoOr.toModelId, 'gemini-3.1-pro-preview');

  const upstreamFallback = evaluateSelectiveEscalation({
    currentModelId: 'anthropic/claude-sonnet-4',
    openRouterConfigured: true,
    geminiConfigured: true,
    autoEscalateEnabled: true,
    upstreamFailed: true,
  });
  assert.equal(upstreamFallback.shouldEscalate, true);
  assert.equal(upstreamFallback.toProvider, 'gemini');
  assert.equal(upstreamFallback.toModelId, 'gemini-3.5-flash-lite');

  const disabled = evaluateSelectiveEscalation({
    currentModelId: 'gemini-3.5-flash-lite',
    openRouterConfigured: true,
    geminiConfigured: true,
    autoEscalateEnabled: false,
    confidenceScore: 0.2,
  });
  assert.equal(disabled.shouldEscalate, false);
});

test('buildFullStackProvenanceReceipt produces deterministic RFC8785 digests and tiers', () => {
  const r1 = buildFullStackProvenanceReceipt({
    provider: 'openrouter',
    modelId: 'anthropic/claude-sonnet-4',
    seedPair: [142301, 142302],
    timestampIso: '2026-12-27T00:00:00.000Z',
  });
  const r2 = buildFullStackProvenanceReceipt({
    provider: 'openrouter',
    modelId: 'anthropic/claude-sonnet-4',
    seedPair: [142301, 142302],
    timestampIso: '2026-12-27T00:00:00.000Z',
  });
  assert.equal(r1.merkleLeafDigest, r2.merkleLeafDigest);
  assert.equal(r1.provenanceTier, 'external-api-advisory');
  assert.deepEqual(r1.seedPair, [142301, 142302]);

  const localGate = buildFullStackProvenanceReceipt({
    provider: 'gemini',
    modelId: 'gemini-3.5-flash-lite',
    isDeterministicLocalGate: true,
    timestampIso: '2026-12-27T00:00:00.000Z',
  });
  assert.equal(localGate.provenanceTier, 'verified-deterministic');
  assert.match(formatModelCostLabel(CURATED_MODEL_CATALOG[0]), /per 1M tok/);
  assert.equal(formatModelCostLabel(CURATED_MODEL_CATALOG[3]), 'Dynamic routing');
});
