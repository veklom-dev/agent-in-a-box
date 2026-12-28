/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * VEKLOM Developer SDK (Zero-Dependency TypeScript Client)
 * Works in Node 18+, Deno, Bun, and modern browsers.
 */

export type VeklomWebMcpScope =
  | 'observer'
  | 'builder'
  | 'auditor'
  | 'operator'
  | 'commerce';

export type VeklomCommercialTier =
  | 'client-pro'
  | 'developer-team'
  | 'enterprise-site'
  | 'white-label-oem'
  | 'marketplace-cartridge'
  | 'm2m-metered';

export interface VeklomClientOptions {
  baseUrl?: string;
  bearerToken?: string;
}

export class VeklomClient {
  private readonly baseUrl: string;
  private readonly bearerToken?: string;

  constructor(options: VeklomClientOptions = {}) {
    this.baseUrl = (options.baseUrl || 'http://localhost:3000').replace(/\/+$/, '');
    this.bearerToken = options.bearerToken;
  }

  private async request<T>(
    path: string,
    init: RequestInit = {},
  ): Promise<{status: number; ok: boolean; data: T}> {
    const headers: Record<string, string> = {
      Accept: 'application/json',
      ...(init.body ? {'Content-Type': 'application/json'} : {}),
      ...(this.bearerToken ? {Authorization: `Bearer ${this.bearerToken}`} : {}),
    };
    const res = await fetch(`${this.baseUrl}${path}`, {
      ...init,
      headers: {...headers, ...(init.headers as Record<string, string> | undefined)},
    });
    const data = (await res.json()) as T;
    return {status: res.status, ok: res.ok, data};
  }

  health() {
    return this.request<{status: string; hasKey: boolean; eStopHalted: boolean}>('/api/health');
  }

  verifySketch(code: string, cartridgeId = 'sdk-client') {
    return this.request<Record<string, unknown>>('/api/glassbox/verify', {
      method: 'POST',
      body: JSON.stringify({code, cartridgeId}),
    });
  }

  getSekedState() {
    return this.request<Record<string, unknown>>('/api/seked/state');
  }

  runMathProofs() {
    return this.request<Record<string, unknown>>('/api/math-slab/evaluate', {
      method: 'POST',
      body: JSON.stringify({}),
    });
  }

  getScopedWebMcpTools(scope: VeklomWebMcpScope = 'observer') {
    return this.request<Record<string, unknown>>(
      `/api/webmcp/tools?scope=${encodeURIComponent(scope)}`,
    );
  }

  runFiveStepGovernedDemo() {
    return this.request<Record<string, unknown>>('/api/demo/five-step-proof');
  }

  getCommercialQuote(params: {
    tier: VeklomCommercialTier;
    seats?: number;
    m2mApiCalls?: number;
    cartridgeGrossUsd?: number;
    p5SustainabilityPledgePct?: number;
  }) {
    return this.request<Record<string, unknown>>('/api/commerce/quote', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  }

  validateWhiteLabelConfig(config: Record<string, unknown>) {
    return this.request<Record<string, unknown>>('/api/white-label/validate', {
      method: 'POST',
      body: JSON.stringify(config),
    });
  }

  exportSentinelAudit(locale: 'en-CA' | 'fr-CA' = 'en-CA') {
    return this.request<Record<string, unknown>>('/api/siem/sentinel/export', {
      method: 'POST',
      body: JSON.stringify({mode: 'download', locale}),
    });
  }
}
