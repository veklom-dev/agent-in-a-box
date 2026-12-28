/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Enterprise External Connectors & Microsoft Sentinel (MISA) SIEM Formatter.
 * Enforces strict SSRF defenses on outbound URLs (blocks loopback, RFC1918,
 * link-local metadata, credentials-in-URL, and non-HTTPS schemes).
 */

import {computeRfc8785Digest, VaaraReceipt} from './governanceGate';

export interface EndpointValidationResult {
  valid: boolean;
  normalizedUrl?: string;
  reason: string;
}

export interface LiveTelemetrySample {
  seq: number;
  source: string;
  metric: string;
  value: number;
  unit: string;
  timestampIso: string;
}

export interface SentinelDcrRecord {
  TimeGenerated: string;
  ProductName: 'VEKLOM Agent In A Box';
  TableName: 'VeklomGovernanceAudit_CL';
  ReceiptSeq: number;
  RunningCount: number;
  Phase: 'DECISION' | 'EXECUTION';
  Action: string;
  EpochId: number;
  Outcome: string;
  HttpStatus: number;
  SigSuite: string;
  JcsDigest: string;
  BackLink: string | null;
  Locale: 'en-CA' | 'fr-CA';
  BatchIntegrityHash: string;
}

const PRIVATE_IPV4_PATTERNS = [
  /^127\./,
  /^10\./,
  /^0\./,
  /^169\.254\./,
  /^192\.168\./,
  /^172\.(1[6-9]|2\d|3[0-1])\./,
  /^100\.(6[4-9]|[7-9]\d|1[0-1]\d|12[0-7])\./,
];

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  'localhost.localdomain',
  'metadata.google.internal',
  'metadata',
  'ip6-localhost',
  'ip6-loopback',
]);

/**
 * Validates an external webhook or telemetry connector URL fail-closed.
 * - Server-side REST/SIEM endpoints require `https:`
 * - Client-side streaming sockets allow `wss:` or `https:`
 * - Blocks loopback, private RFC1918/CGNAT, link-local cloud metadata, IPv6 ULA/link-local,
 *   `.internal`/`.local` suffixes, and embedded userinfo credentials.
 */
export function validateExternalEndpointUrl(
  rawUrl: string,
  options: {allowWss?: boolean} = {},
): EndpointValidationResult {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed || trimmed.length > 2048) {
    return {valid: false, reason: 'Endpoint URL is required and must be <= 2048 characters.'};
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {valid: false, reason: 'Malformed URL syntax.'};
  }

  const allowedProtocols = options.allowWss ? new Set(['https:', 'wss:']) : new Set(['https:']);
  if (!allowedProtocols.has(parsed.protocol)) {
    return {
      valid: false,
      reason: `Disallowed protocol "${parsed.protocol}". Only ${Array.from(allowedProtocols).join(' / ')} permitted.`,
    };
  }

  if (parsed.username || parsed.password) {
    return {valid: false, reason: 'Embedded URL credentials are forbidden.'};
  }

  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (!host) {
    return {valid: false, reason: 'Missing host.'};
  }

  if (
    BLOCKED_HOSTNAMES.has(host) ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.localhost')
  ) {
    return {valid: false, reason: `Blocked internal/loopback hostname "${host}".`};
  }

  if (
    host === '::1' ||
    host === '::' ||
    host.startsWith('fe80:') ||
    host.startsWith('fc') ||
    host.startsWith('fd') ||
    host.startsWith('::ffff:127.') ||
    host.startsWith('::ffff:10.') ||
    host.startsWith('::ffff:169.254.') ||
    host.startsWith('::ffff:192.168.')
  ) {
    return {valid: false, reason: `Blocked private/loopback IPv6 address "${host}".`};
  }

  for (const rx of PRIVATE_IPV4_PATTERNS) {
    if (rx.test(host)) {
      return {valid: false, reason: `Blocked private/metadata IPv4 address "${host}".`};
    }
  }

  // Block integer/hex IP encodings (e.g. http://2130706433 or 0x7f000001)
  if (/^(0x[0-9a-f]+|\d+)$/i.test(host)) {
    return {valid: false, reason: 'Numeric/hex IP obfuscation is forbidden.'};
  }

  return {valid: true, normalizedUrl: parsed.toString(), reason: 'Endpoint verified.'};
}

/**
 * Formats Vaara cryptographic Decision->Execution receipts into Microsoft Sentinel
 * Azure Monitor Data Collection Rule (DCR) JSON payloads for MISA / SIEM ingestion.
 */
export function formatSentinelDcrBatch(
  receipts: VaaraReceipt[],
  locale: 'en-CA' | 'fr-CA' = 'en-CA',
): {
  schemaVersion: string;
  tableName: 'VeklomGovernanceAudit_CL';
  batchIntegrityHash: string;
  recordCount: number;
  records: SentinelDcrRecord[];
} {
  const batchIntegrityHash = computeRfc8785Digest({
    count: receipts.length,
    head: receipts[receipts.length - 1]?.rfc8785Digest ?? 'empty',
    tail: receipts[0]?.rfc8785Digest ?? 'empty',
  });

  const records: SentinelDcrRecord[] = receipts.map((r) => ({
    TimeGenerated: r.timestampIso,
    ProductName: 'VEKLOM Agent In A Box',
    TableName: 'VeklomGovernanceAudit_CL',
    ReceiptSeq: r.seq,
    RunningCount: r.runningCount,
    Phase: r.kind === 'execution' ? 'EXECUTION' : 'DECISION',
    Action: r.action,
    EpochId: r.epoch,
    Outcome: r.outcome,
    HttpStatus: r.outcome === 'REJECTED_HTTP_423' ? 423 : 200,
    SigSuite: r.sigSuite,
    JcsDigest: r.rfc8785Digest,
    BackLink: r.backLink,
    Locale: locale,
    BatchIntegrityHash: batchIntegrityHash,
  }));

  return {
    schemaVersion: '2026-05-sentinel-dcr-v1',
    tableName: 'VeklomGovernanceAudit_CL',
    batchIntegrityHash,
    recordCount: records.length,
    records,
  };
}

/**
 * Normalizes any JSON telemetry payload from an external REST/WebSocket/SSE feed
 * into a safe numeric sample for the Seqlock bridge and p5.js canvas.
 */
export function normalizeTelemetryPacket(
  raw: unknown,
  fallbackSource: string,
  seq: number,
): LiveTelemetrySample | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const candidates = [obj.value, obj.temp, obj.temperature, obj.oee, obj.price, obj.latency, obj.metricValue, obj.rate];
  let numericVal: number | null = null;
  for (const c of candidates) {
    if (typeof c === 'number' && Number.isFinite(c)) {
      numericVal = c;
      break;
    }
    if (typeof c === 'string' && c.trim() !== '' && Number.isFinite(Number(c))) {
      numericVal = Number(c);
      break;
    }
  }
  if (numericVal === null) return null;

  return {
    seq,
    source: typeof obj.source === 'string' && obj.source.trim() ? obj.source.trim().slice(0, 48) : fallbackSource.slice(0, 48),
    metric: typeof obj.metric === 'string' && obj.metric.trim() ? obj.metric.trim().slice(0, 48) : 'telemetry',
    value: numericVal,
    unit: typeof obj.unit === 'string' ? obj.unit.trim().slice(0, 16) : '',
    timestampIso: typeof obj.timestampIso === 'string' ? obj.timestampIso : new Date().toISOString(),
  };
}
