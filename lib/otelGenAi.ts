/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Zero-dependency OpenTelemetry GenAI semantic-convention span builder.
 * Emits gen_ai.* attributes alongside VEKLOM policy extensions:
 *   - veklom.policy.version
 *   - veklom.decision.type (allow | policy_refusal | execution_error)
 */

import crypto from 'node:crypto';
import type { PolicyDecision } from './authorityPolicy';

export type OTelGenAiSpanName = 'invoke_agent' | 'execute_tool' | 'chat';

export interface OTelGenAiSpan {
  name: OTelGenAiSpanName;
  traceId: string;
  spanId: string;
  parentSpanId?: string;
  startTimeUnixMs: number;
  endTimeUnixMs: number;
  attributes: Record<string, string | number | boolean>;
}

export interface CreateGenAiSpanInput {
  name: OTelGenAiSpanName;
  traceId: string;
  spanId: string;
  parentSpanId?: string;
  agentName: string;
  conversationId: string;
  policyVersion: string;
  decisionType: PolicyDecision;
  toolName?: string;
  model?: string;
  system?: string;
  inputTokens?: number;
  outputTokens?: number;
  finishReason?: string;
  durationMs?: number;
}

export function createGenAiSpan(input: CreateGenAiSpanInput): OTelGenAiSpan {
  const now = Date.now();
  const attributes: Record<string, string | number | boolean> = {
    'gen_ai.agent.name': input.agentName,
    'gen_ai.conversation.id': input.conversationId,
    'veklom.policy.version': input.policyVersion,
    'veklom.decision.type': input.decisionType,
  };

  if (input.toolName) attributes['mcp.tool.name'] = input.toolName;
  if (input.model) attributes['gen_ai.request.model'] = input.model;
  if (input.system) attributes['gen_ai.system'] = input.system;
  if (input.inputTokens !== undefined) attributes['gen_ai.usage.input_tokens'] = input.inputTokens;
  if (input.outputTokens !== undefined) attributes['gen_ai.usage.output_tokens'] = input.outputTokens;
  if (input.finishReason) attributes['gen_ai.response.finish_reasons'] = input.finishReason;

  return {
    name: input.name,
    traceId: input.traceId,
    spanId: input.spanId,
    parentSpanId: input.parentSpanId,
    startTimeUnixMs: now - (input.durationMs ?? 0),
    endTimeUnixMs: now,
    attributes,
  };
}

export function parseW3cTraceparent(headerValue: unknown): {
  traceId: string;
  parentSpanId?: string;
} {
  if (typeof headerValue === 'string') {
    const match = /^00-([0-9a-f]{32})-([0-9a-f]{16})-[0-9a-f]{2}$/i.exec(headerValue.trim());
    if (match && !/^0+$/.test(match[1]) && !/^0+$/.test(match[2])) {
      return {traceId: match[1].toLowerCase(), parentSpanId: match[2].toLowerCase()};
    }
  }
  return {traceId: crypto.randomBytes(16).toString('hex')};
}

export class VeklomOTelGenAiTracer {
  private readonly spans: OTelGenAiSpan[] = [];
  private readonly maxSpans: number;

  constructor(maxSpans = 200) {
    this.maxSpans = Math.max(20, maxSpans);
  }

  emitSpan(input: {
    traceparent?: unknown;
    operation: OTelGenAiSpanName;
    agentName: string;
    conversationId: string;
    policyVersion: string;
    decisionType: PolicyDecision;
    system?: string;
    model?: string;
    inputTokens?: number;
    outputTokens?: number;
    mcpToolName?: string;
    ruleId?: string;
    receiptDigest?: string;
  }): OTelGenAiSpan {
    const {traceId, parentSpanId} = parseW3cTraceparent(input.traceparent);
    const span = createGenAiSpan({
      name: input.operation,
      traceId,
      spanId: crypto.randomBytes(8).toString('hex'),
      parentSpanId,
      agentName: input.agentName,
      conversationId: input.conversationId,
      policyVersion: input.policyVersion,
      decisionType: input.decisionType,
      toolName: input.mcpToolName,
      model: input.model,
      system: input.system,
      inputTokens: input.inputTokens,
      outputTokens: input.outputTokens,
    });
    if (input.ruleId) span.attributes['veklom.rule.id'] = input.ruleId;
    if (input.receiptDigest) span.attributes['veklom.receipt.digest'] = input.receiptDigest;
    this.spans.push(span);
    if (this.spans.length > this.maxSpans) {
      this.spans.splice(0, this.spans.length - this.maxSpans);
    }
    return span;
  }

  getSpans(conversationId?: string): OTelGenAiSpan[] {
    if (!conversationId) return [...this.spans];
    return this.spans.filter((s) => s.attributes['gen_ai.conversation.id'] === conversationId);
  }
}
