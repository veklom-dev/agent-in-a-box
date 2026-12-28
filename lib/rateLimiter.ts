/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Public Demo & Operator-Key Guardrails:
 *  - Per-IP sliding-window rate limiting (HTTP 429 + Retry-After)
 *  - Per-IP & global concurrent in-flight request caps
 *  - Daily server-side demo request & token budgets
 *  - Abuse counter tracking
 *  - Emergency provider-key shutdown switch (HTTP 503 fail-closed)
 */

export interface RateLimiterConfig {
  windowMs: number;
  maxRequestsPerWindow: number;
  maxConcurrentPerIp: number;
  maxConcurrentGlobal: number;
  dailyRequestCap: number;
  dailyTokenCap: number;
}

export interface RateAdmissionResult {
  allowed: boolean;
  httpStatus: 200 | 429 | 503;
  code:
    | 'OK'
    | 'PROVIDER_KEY_SHUTDOWN'
    | 'RATE_LIMIT_EXCEEDED'
    | 'CONCURRENT_LIMIT_EXCEEDED'
    | 'DAILY_QUOTA_EXCEEDED';
  retryAfterSec?: number;
  reason?: string;
}

export class DemoFairUsageGuard {
  private readonly cfg: RateLimiterConfig;
  private readonly ipWindows = new Map<string, number[]>();
  private readonly ipInFlight = new Map<string, number>();
  private globalInFlight = 0;
  private providerShutdown = false;
  private dayKey = new Date().toISOString().slice(0, 10);
  private dailyRequests = 0;
  private dailyTokens = 0;
  private abuseEvents = 0;

  constructor(config: Partial<RateLimiterConfig> = {}) {
    this.cfg = {
      windowMs: config.windowMs ?? 60_000,
      maxRequestsPerWindow: config.maxRequestsPerWindow ?? 30,
      maxConcurrentPerIp: config.maxConcurrentPerIp ?? 4,
      maxConcurrentGlobal: config.maxConcurrentGlobal ?? 24,
      dailyRequestCap: config.dailyRequestCap ?? 500,
      dailyTokenCap: config.dailyTokenCap ?? 500_000,
    };
  }

  private rollDayIfNeeded(nowMs: number) {
    const today = new Date(nowMs).toISOString().slice(0, 10);
    if (today !== this.dayKey) {
      this.dayKey = today;
      this.dailyRequests = 0;
      this.dailyTokens = 0;
    }
  }

  setProviderShutdown(halted: boolean) {
    this.providerShutdown = Boolean(halted);
  }

  isProviderShutdown(): boolean {
    return this.providerShutdown;
  }

  tryAcquire(ipRaw: string, estimatedTokens = 1024, nowMs = Date.now()): RateAdmissionResult {
    if (this.providerShutdown) {
      this.abuseEvents += 1;
      return {
        allowed: false,
        httpStatus: 503,
        code: 'PROVIDER_KEY_SHUTDOWN',
        reason: 'Operator emergency provider-key shutdown is active.',
      };
    }

    this.rollDayIfNeeded(nowMs);
    const ip = (ipRaw || 'unknown').trim();

    if (
      this.dailyRequests >= this.cfg.dailyRequestCap ||
      this.dailyTokens + Math.max(0, estimatedTokens) > this.cfg.dailyTokenCap
    ) {
      this.abuseEvents += 1;
      return {
        allowed: false,
        httpStatus: 429,
        code: 'DAILY_QUOTA_EXCEEDED',
        retryAfterSec: 3600,
        reason: 'Daily server-side demo request or token budget exhausted.',
      };
    }

    const currentIpFlight = this.ipInFlight.get(ip) ?? 0;
    if (
      currentIpFlight >= this.cfg.maxConcurrentPerIp ||
      this.globalInFlight >= this.cfg.maxConcurrentGlobal
    ) {
      this.abuseEvents += 1;
      return {
        allowed: false,
        httpStatus: 429,
        code: 'CONCURRENT_LIMIT_EXCEEDED',
        retryAfterSec: 2,
        reason: 'Too many concurrent AI requests.',
      };
    }

    const cutoff = nowMs - this.cfg.windowMs;
    const stamps = (this.ipWindows.get(ip) ?? []).filter((t) => t > cutoff);
    if (stamps.length >= this.cfg.maxRequestsPerWindow) {
      this.ipWindows.set(ip, stamps);
      this.abuseEvents += 1;
      const oldest = stamps[0] ?? nowMs;
      const retryAfterSec = Math.max(1, Math.ceil((oldest + this.cfg.windowMs - nowMs) / 1000));
      return {
        allowed: false,
        httpStatus: 429,
        code: 'RATE_LIMIT_EXCEEDED',
        retryAfterSec,
        reason: `Rate limit exceeded (${this.cfg.maxRequestsPerWindow} req/${Math.round(this.cfg.windowMs / 1000)}s).`,
      };
    }

    stamps.push(nowMs);
    this.ipWindows.set(ip, stamps);
    this.ipInFlight.set(ip, currentIpFlight + 1);
    this.globalInFlight += 1;
    this.dailyRequests += 1;
    this.dailyTokens += Math.max(0, estimatedTokens);

    return {allowed: true, httpStatus: 200, code: 'OK'};
  }

  release(ipRaw: string, actualTokens?: number) {
    const ip = (ipRaw || 'unknown').trim();
    const current = this.ipInFlight.get(ip) ?? 0;
    if (current <= 1) this.ipInFlight.delete(ip);
    else this.ipInFlight.set(ip, current - 1);
    this.globalInFlight = Math.max(0, this.globalInFlight - 1);
    if (typeof actualTokens === 'number' && Number.isFinite(actualTokens) && actualTokens > 0) {
      this.dailyTokens += Math.round(actualTokens);
    }
  }

  getSnapshot() {
    return {
      providerShutdown: this.providerShutdown,
      dayKey: this.dayKey,
      dailyRequests: this.dailyRequests,
      dailyRequestCap: this.cfg.dailyRequestCap,
      dailyTokens: this.dailyTokens,
      dailyTokenCap: this.cfg.dailyTokenCap,
      globalInFlight: this.globalInFlight,
      maxConcurrentGlobal: this.cfg.maxConcurrentGlobal,
      maxRequestsPerWindow: this.cfg.maxRequestsPerWindow,
      abuseEvents: this.abuseEvents,
    };
  }
}
