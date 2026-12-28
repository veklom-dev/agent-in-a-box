import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateInlineAuthority,
  MAX_FOLD_DEPTH,
  MAX_TOKENS_PER_CALL,
  POLICY_BUNDLE_VERSION,
} from './authorityPolicy';
import { createGenAiSpan } from './otelGenAi';

test('authorityPolicy: default-deny forbids anonymous actors, missing session, and non-authority freeze', () => {
  const missing = evaluateInlineAuthority({
    action: 'session:create',
    sessionId: '',
    actor: { agentId: 'copilot', delegatingUserId: 'u1', role: 'creator' },
  });
  assert.equal(missing.allowed, false);
  assert.equal(missing.decidingPolicyId, 'forbid-missing-session');

  const anon = evaluateInlineAuthority({
    action: 'session:create',
    sessionId: 'VEKLOM-UNIFIED-SESSION-001',
    actor: { agentId: 'copilot', delegatingUserId: 'u1', role: 'anonymous' },
  });
  assert.equal(anon.allowed, false);
  assert.equal(anon.decidingPolicyId, 'forbid-anonymous-actor');

  const freezeDenied = evaluateInlineAuthority({
    action: 'workspace:freeze',
    sessionId: 'VEKLOM-UNIFIED-SESSION-001',
    actor: { agentId: 'copilot', delegatingUserId: 'u1', role: 'creator' },
  });
  assert.equal(freezeDenied.allowed, false);
  assert.equal(freezeDenied.decidingPolicyId, 'forbid-freeze-non-authority');
});

test('authorityPolicy: enforces fold depth, token budget, and Québec Strict Mode routing', () => {
  const badFold = evaluateInlineAuthority({
    action: 'session:control',
    sessionId: 'VEKLOM-UNIFIED-SESSION-001',
    actor: { agentId: 'copilot', delegatingUserId: 'u1', role: 'creator' },
    foldDepth: MAX_FOLD_DEPTH + 1,
  });
  assert.equal(badFold.allowed, false);
  assert.equal(badFold.decidingPolicyId, 'forbid-fold-depth-exceeded');

  const badTokens = evaluateInlineAuthority({
    action: 'session:execute' as 'session:control',
    sessionId: 'VEKLOM-UNIFIED-SESSION-001',
    actor: { agentId: 'copilot', delegatingUserId: 'u1', role: 'operator' },
    estimatedTokens: MAX_TOKENS_PER_CALL + 1,
  });
  assert.equal(badTokens.allowed, false);
  assert.equal(badTokens.decidingPolicyId, 'forbid-token-budget-exceeded');

  const qc = evaluateInlineAuthority({
    action: 'session:control',
    sessionId: 'VEKLOM-UNIFIED-SESSION-001',
    actor: { agentId: 'copilot', delegatingUserId: 'u1', role: 'admin' },
    foldDepth: 6,
    quebecStrictMode: true,
    targetRegion: 'northamerica-northeast1',
  });
  assert.equal(qc.allowed, true);
  assert.equal(qc.routeTarget, 'montreal-vertex');
  assert.ok(qc.redactions.includes('email'));
  assert.ok(qc.redactions.includes('sin_nas'));
  assert.equal(qc.policyBundleVersion, POLICY_BUNDLE_VERSION);
});

test('otelGenAi: emits gen_ai.* attributes and VEKLOM policy refusal metadata', () => {
  const span = createGenAiSpan({
    name: 'execute_tool',
    traceId: 'trace-001',
    spanId: 'span-002',
    parentSpanId: 'span-001',
    agentName: 'copilot-ide-agent',
    conversationId: 'VEKLOM-UNIFIED-SESSION-001',
    policyVersion: POLICY_BUNDLE_VERSION,
    decisionType: 'policy_refusal',
    toolName: 'veklom.session.control',
    model: 'gemini-3.1-flash-lite',
    inputTokens: 420,
    outputTokens: 0,
    durationMs: 12,
  });
  assert.equal(span.name, 'execute_tool');
  assert.equal(span.attributes['veklom.decision.type'], 'policy_refusal');
  assert.equal(span.attributes['mcp.tool.name'], 'veklom.session.control');
  assert.equal(span.attributes['gen_ai.conversation.id'], 'VEKLOM-UNIFIED-SESSION-001');
});
