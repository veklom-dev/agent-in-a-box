/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Operator Console Bridge (agent-in-a-box -> veklom-operator-console :4000)
 * Forwards real VEKLOM-UNIFIED-SESSION-001 receipts into the append-only SHA-256 disk ledger.
 * Zero mocks: returns { ok: false, error } when the console API is offline.
 */

import type { UnifiedEvidenceReceipt } from './unifiedSessionContract';

export const OPERATOR_CONSOLE_API_URL =
  process.env.VEKLOM_CONSOLE_API_URL || 'http://127.0.0.1:4000';

export interface ForwardReceiptResult {
  ok: boolean;
  seq?: number;
  ledgerHash?: string;
  error?: string;
}

export async function forwardUnifiedReceiptToConsole(
  receipt: UnifiedEvidenceReceipt
): Promise<ForwardReceiptResult> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1500);
    const resp = await fetch(`${OPERATOR_CONSOLE_API_URL}/api/unified-session/receipt`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        executionId: receipt.executionId,
        executionVersion: receipt.executionVersion,
        stage: receipt.stage,
        actor: receipt.actor,
        receiptDigest: receipt.receiptDigest,
        authorityDecision: receipt.authorityDecision,
        authorityRuleId: receipt.authorityRuleId,
        provenanceTier: receipt.provenanceTier,
        summary: receipt.summary,
      }),
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!resp.ok) {
      return { ok: false, error: `HTTP ${resp.status}` };
    }
    const json = (await resp.json()) as {
      ok: boolean;
      entry?: { seq: number; hash: string };
    };
    return {
      ok: Boolean(json.ok),
      seq: json.entry?.seq,
      ledgerHash: json.entry?.hash,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'unreachable',
    };
  }
}
