/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {parseW3cTraceparent, VeklomOTelGenAiTracer} from './otelGenAi';

test('parseW3cTraceparent preserves valid traceId and parentSpanId', () => {
  const parsed = parseW3cTraceparent('00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01');
  assert.equal(parsed.traceId, '4bf92f3577b34da6a3ce929d0e0e4736');
  assert.equal(parsed.parentSpanId, '00f067aa0ba902b7');

  const fallback = parseW3cTraceparent('invalid');
  assert.match(fallback.traceId, /^[0-9a-f]{32}$/);
  assert.equal(fallback.parentSpanId, undefined);
});

test('VeklomOTelGenAiTracer emits GenAI semantic convention spans with policy decision type', () => {
  const tracer = new VeklomOTelGenAiTracer();
  const span = tracer.emitSpan({
    traceparent: '00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01',
    operation: 'execute_tool',
    agentName: 'github-copilot-mcp',
    conversationId: 'VEKLOM-UNIFIED-SESSION-001',
    policyVersion: 'veklom.authority.v5.2026-12',
    decisionType: 'policy_refusal',
    mcpToolName: 'veklom.session.control',
    ruleId: 'R-PARAM-BOUNDS',
    receiptDigest: 'sha256:abcdef1234567890',
  });

  assert.equal(span.name, 'execute_tool');
  assert.equal(span.attributes['mcp.tool.name'], 'veklom.session.control');
  assert.equal(span.attributes['veklom.decision.type'], 'policy_refusal');
  assert.equal(tracer.getSpans('VEKLOM-UNIFIED-SESSION-001').length, 1);
});
