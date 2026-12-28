/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Connect-time IP-pinned SSRF Guard for VEKLOM Express outbound requests.
 * Uses Node's native net.BlockList, all-record DNS inspection, custom socket
 * lookup IP-pinning (closing DNS rebinding TOCTOU), and manual redirect hop
 * re-validation with credential header stripping on host changes.
 */

import * as dns from 'node:dns/promises';
import * as http from 'node:http';
import * as https from 'node:https';
import * as net from 'node:net';

export interface SsrfValidationResult {
  valid: boolean;
  reason?: string;
  normalizedUrl?: string;
  pinnedAddress?: string;
  pinnedFamily?: 4 | 6;
}

export interface PinnedFetchOptions {
  method?: 'GET' | 'POST';
  headers?: Record<string, string>;
  body?: string;
  timeoutMs?: number;
  maxBytes?: number;
  maxRedirects?: number;
  allowLocalOptIn?: boolean;
}

export interface PinnedFetchResponse {
  ok: boolean;
  status: number;
  headers: Record<string, string>;
  text: string;
  finalUrl: string;
  pinnedAddress: string;
}

const PRIVATE_BLOCKLIST = new net.BlockList();
// IPv4 private, loopback, link-local, metadata, CGNAT, and reserved ranges
PRIVATE_BLOCKLIST.addSubnet('0.0.0.0', 8, 'ipv4');
PRIVATE_BLOCKLIST.addSubnet('10.0.0.0', 8, 'ipv4');
PRIVATE_BLOCKLIST.addSubnet('100.64.0.0', 10, 'ipv4');
PRIVATE_BLOCKLIST.addSubnet('127.0.0.0', 8, 'ipv4');
PRIVATE_BLOCKLIST.addSubnet('169.254.0.0', 16, 'ipv4');
PRIVATE_BLOCKLIST.addSubnet('172.16.0.0', 12, 'ipv4');
PRIVATE_BLOCKLIST.addSubnet('192.0.0.0', 24, 'ipv4');
PRIVATE_BLOCKLIST.addSubnet('192.0.2.0', 24, 'ipv4');
PRIVATE_BLOCKLIST.addSubnet('192.168.0.0', 16, 'ipv4');
PRIVATE_BLOCKLIST.addSubnet('198.18.0.0', 15, 'ipv4');
PRIVATE_BLOCKLIST.addSubnet('198.51.100.0', 24, 'ipv4');
PRIVATE_BLOCKLIST.addSubnet('203.0.113.0', 24, 'ipv4');
PRIVATE_BLOCKLIST.addSubnet('224.0.0.0', 4, 'ipv4');
PRIVATE_BLOCKLIST.addSubnet('240.0.0.0', 4, 'ipv4');

// IPv6 loopback, unspecified, unique-local, link-local, multicast
PRIVATE_BLOCKLIST.addAddress('::', 'ipv6');
PRIVATE_BLOCKLIST.addAddress('::1', 'ipv6');
PRIVATE_BLOCKLIST.addSubnet('fc00::', 7, 'ipv6');
PRIVATE_BLOCKLIST.addSubnet('fe80::', 10, 'ipv6');
PRIVATE_BLOCKLIST.addSubnet('ff00::', 8, 'ipv6');
PRIVATE_BLOCKLIST.addSubnet('fd00:ec2::', 32, 'ipv6');

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  'localhost.localdomain',
  'metadata.google.internal',
  'metadata',
  '169.254.169.254',
]);

export function isBlockedIpAddress(ipRaw: string): boolean {
  const clean = ipRaw.trim().replace(/^\[|\]$/g, '').split('%')[0];
  const version = net.isIP(clean);
  if (version === 4) {
    return PRIVATE_BLOCKLIST.check(clean, 'ipv4');
  }
  if (version === 6) {
    if (PRIVATE_BLOCKLIST.check(clean, 'ipv6')) return true;
    // Check IPv4-mapped IPv6 forms explicitly
    const lower = clean.toLowerCase();
    if (lower.startsWith('::ffff:')) {
      const mapped = lower.slice(7);
      if (net.isIPv4(mapped)) {
        return PRIVATE_BLOCKLIST.check(mapped, 'ipv4');
      }
      return true;
    }
    return false;
  }
  return true;
}

export async function validateAndPinExternalUrl(
  rawUrl: string,
  options: {allowLocalOptIn?: boolean; dnsLookup?: typeof dns.lookup} = {},
): Promise<SsrfValidationResult> {
  const trimmed = typeof rawUrl === 'string' ? rawUrl.trim() : '';
  if (!trimmed || trimmed.length > 2048) {
    return {valid: false, reason: 'URL is empty or exceeds 2048 characters.'};
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {valid: false, reason: 'Malformed URL syntax.'};
  }

  const allowLocal = Boolean(options.allowLocalOptIn);
  const allowedProtocols = allowLocal ? new Set(['https:', 'http:']) : new Set(['https:']);
  if (!allowedProtocols.has(parsed.protocol)) {
    return {
      valid: false,
      reason: `Disallowed protocol "${parsed.protocol}". Only ${Array.from(allowedProtocols).join(' / ')} permitted.`,
    };
  }

  if (parsed.username || parsed.password) {
    return {valid: false, reason: 'Embedded URL credentials (user:pass@) are forbidden.'};
  }

  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (!host) {
    return {valid: false, reason: 'Missing hostname.'};
  }

  if (
    !allowLocal &&
    (BLOCKED_HOSTNAMES.has(host) ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      host.endsWith('.localhost'))
  ) {
    return {valid: false, reason: `Blocked internal or metadata hostname "${host}".`};
  }

  // Block integer/hex/octal obfuscated IPv4 literals
  if (/^(0x[0-9a-f]+|0[0-7]+|\d+)$/i.test(host)) {
    return {valid: false, reason: 'Obfuscated numeric/hex/octal IP hostnames are forbidden.'};
  }

  const ipVersion = net.isIP(host);
  if (ipVersion === 4 || ipVersion === 6) {
    if (!allowLocal && isBlockedIpAddress(host)) {
      return {valid: false, reason: `Blocked private/loopback/metadata IP "${host}".`};
    }
    return {
      valid: true,
      normalizedUrl: parsed.toString(),
      pinnedAddress: host,
      pinnedFamily: ipVersion,
    };
  }

  const lookupFn = options.dnsLookup ?? dns.lookup;
  let records: Array<{address: string; family: number}>;
  try {
    const res = await lookupFn(host, {all: true, verbatim: true});
    records = Array.isArray(res) ? res : [res];
  } catch {
    return {valid: false, reason: `DNS resolution failed for "${host}".`};
  }

  if (records.length === 0) {
    return {valid: false, reason: `No DNS records returned for "${host}".`};
  }

  if (!allowLocal) {
    for (const rec of records) {
      if (isBlockedIpAddress(rec.address)) {
        return {
          valid: false,
          reason: `DNS resolved "${host}" to blocked address "${rec.address}".`,
        };
      }
    }
  }

  const primary = records[0];
  return {
    valid: true,
    normalizedUrl: parsed.toString(),
    pinnedAddress: primary.address,
    pinnedFamily: primary.family === 6 ? 6 : 4,
  };
}

function sendPinnedRequest(
  targetUrl: URL,
  pinnedAddress: string,
  pinnedFamily: 4 | 6,
  options: {
    method: 'GET' | 'POST';
    headers: Record<string, string>;
    body?: string;
    timeoutMs: number;
    maxBytes: number;
  },
): Promise<{status: number; headers: Record<string, string>; text: string}> {
  return new Promise((resolve, reject) => {
    const mod = targetUrl.protocol === 'https:' ? https : http;
    const req = mod.request(
      {
        protocol: targetUrl.protocol,
        hostname: targetUrl.hostname,
        port: targetUrl.port || (targetUrl.protocol === 'https:' ? 443 : 80),
        path: `${targetUrl.pathname}${targetUrl.search}`,
        method: options.method,
        headers: options.headers,
        timeout: options.timeoutMs,
        agent: false,
        lookup: (_hostname, _opts, cb) => {
          cb(null, pinnedAddress, pinnedFamily);
        },
      },
      (res) => {
        const chunks: Buffer[] = [];
        let totalBytes = 0;
        res.on('data', (chunk: Buffer) => {
          totalBytes += chunk.length;
          if (totalBytes <= options.maxBytes) {
            chunks.push(chunk);
          }
        });
        res.on('end', () => {
          const flatHeaders: Record<string, string> = {};
          for (const [k, v] of Object.entries(res.headers)) {
            if (typeof v === 'string') flatHeaders[k.toLowerCase()] = v;
            else if (Array.isArray(v)) flatHeaders[k.toLowerCase()] = v.join(', ');
          }
          resolve({
            status: res.statusCode ?? 500,
            headers: flatHeaders,
            text: Buffer.concat(chunks).toString('utf8'),
          });
        });
      },
    );
    req.on('timeout', () => {
      req.destroy(new Error('Upstream request timed out.'));
    });
    req.on('error', reject);
    if (options.body !== undefined) {
      req.write(options.body);
    }
    req.end();
  });
}

export async function pinnedSafeFetch(
  rawUrl: string,
  options: PinnedFetchOptions = {},
): Promise<PinnedFetchResponse> {
  const maxRedirects = options.maxRedirects ?? 3;
  const timeoutMs = options.timeoutMs ?? 5000;
  const maxBytes = options.maxBytes ?? 65536;
  let currentUrl = rawUrl;
  let method: 'GET' | 'POST' = options.method ?? 'GET';
  let headers: Record<string, string> = {...(options.headers ?? {})};
  let body = options.body;

  for (let hop = 0; hop <= maxRedirects; hop++) {
    const check = await validateAndPinExternalUrl(currentUrl, {
      allowLocalOptIn: options.allowLocalOptIn,
    });
    if (!check.valid || !check.normalizedUrl || !check.pinnedAddress || !check.pinnedFamily) {
      throw new Error(check.reason || 'SSRF validation rejected target URL.');
    }

    const parsed = new URL(check.normalizedUrl);
    const resp = await sendPinnedRequest(parsed, check.pinnedAddress, check.pinnedFamily, {
      method,
      headers,
      body,
      timeoutMs,
      maxBytes,
    });

    if (
      (resp.status === 301 ||
        resp.status === 302 ||
        resp.status === 303 ||
        resp.status === 307 ||
        resp.status === 308) &&
      resp.headers.location
    ) {
      if (hop === maxRedirects) {
        throw new Error(`Exceeded maximum redirect hops (${maxRedirects}).`);
      }
      const nextParsed = new URL(resp.headers.location, parsed);
      if (nextParsed.host !== parsed.host) {
        // Strip sensitive credential headers when redirecting across hosts
        const stripped: Record<string, string> = {};
        for (const [k, v] of Object.entries(headers)) {
          const lk = k.toLowerCase();
          if (lk !== 'authorization' && lk !== 'cookie' && lk !== 'proxy-authorization') {
            stripped[k] = v;
          }
        }
        headers = stripped;
      }
      if (resp.status === 303 || ((resp.status === 301 || resp.status === 302) && method === 'POST')) {
        method = 'GET';
        body = undefined;
      }
      currentUrl = nextParsed.toString();
      continue;
    }

    return {
      ok: resp.status >= 200 && resp.status < 300,
      status: resp.status,
      headers: resp.headers,
      text: resp.text,
      finalUrl: check.normalizedUrl,
      pinnedAddress: check.pinnedAddress,
    };
  }

  throw new Error('Redirect loop terminated unexpectedly.');
}
