/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * VEKLOM Boot Resilience, Rate-Limit Safety & Bundle Freshness Helpers.
 * Pure, testable guards that prevent SecurityError crashes in strict iframes,
 * stop auto-reload storms during proxy rate limits, and verify dist/ freshness.
 */

export type StorageAreaName = 'local' | 'session';

export function safeGetStorage(
  area: StorageAreaName,
  win: {localStorage?: Storage; sessionStorage?: Storage} | undefined =
    typeof window !== 'undefined' ? window : undefined,
): Storage | undefined {
  if (!win) return undefined;
  try {
    const store = area === 'session' ? win.sessionStorage : win.localStorage;
    if (!store || typeof store.getItem !== 'function') return undefined;
    return store;
  } catch {
    return undefined;
  }
}

export interface BootRecoveryState {
  attempts: number;
  lastAttemptMs: number;
}

export const MAX_AUTO_BOOT_RECOVERIES = 1;
export const BOOT_RECOVERY_WINDOW_MS = 60_000;

export function isRateLimitError(reason: string): boolean {
  return /\b429\b|rate\s*exceeded|too\s*many\s*requests|quota/i.test(String(reason || ''));
}

export function shouldAutoRecoverBoot(
  state: BootRecoveryState,
  nowMs: number,
  reason = '',
  maxAttempts = MAX_AUTO_BOOT_RECOVERIES,
  windowMs = BOOT_RECOVERY_WINDOW_MS,
): {shouldRetry: boolean; nextState: BootRecoveryState} {
  // Never auto-reload on proxy rate limits — that amplifies the rate limit.
  if (isRateLimitError(reason)) {
    return {
      shouldRetry: false,
      nextState: {...state},
    };
  }

  const safeNow = Number.isFinite(nowMs) ? nowMs : Date.now();
  const expired =
    !Number.isFinite(state.lastAttemptMs) ||
    state.lastAttemptMs <= 0 ||
    safeNow - state.lastAttemptMs > windowMs;

  const activeAttempts = expired ? 0 : Math.max(0, Math.floor(state.attempts || 0));
  if (activeAttempts >= maxAttempts) {
    return {
      shouldRetry: false,
      nextState: {attempts: activeAttempts, lastAttemptMs: state.lastAttemptMs},
    };
  }

  return {
    shouldRetry: true,
    nextState: {attempts: activeAttempts + 1, lastAttemptMs: safeNow},
  };
}

export function buildCacheBustedReloadUrl(currentHref: string, attempt: number, nowMs: number): string {
  try {
    const url = new URL(currentHref);
    url.searchParams.set('_vboot', `${Math.max(1, Math.floor(attempt))}-${Math.floor(nowMs)}`);
    return url.toString();
  } catch {
    const sep = currentHref.includes('?') ? '&' : '?';
    return `${currentHref}${sep}_vboot=${Math.max(1, Math.floor(attempt))}-${Math.floor(nowMs)}`;
  }
}

export function isStaticAssetPath(pathname: string): boolean {
  const clean = String(pathname || '').split('?')[0].toLowerCase();
  if (clean.startsWith('/assets/')) return true;
  if (clean.startsWith('/api/')) return true;
  return /\.(?:js|mjs|cjs|ts|tsx|css|map|json|webmanifest|png|jpg|jpeg|svg|ico|webp|woff|woff2|wasm)$/.test(
    clean,
  );
}

export function isDistBuildFresh(
  distIndexMtimeMs: number | null,
  sourceMtimesMs: ReadonlyArray<number>,
): boolean {
  if (distIndexMtimeMs === null || !Number.isFinite(distIndexMtimeMs) || distIndexMtimeMs <= 0) {
    return false;
  }
  for (const srcMtime of sourceMtimesMs) {
    if (Number.isFinite(srcMtime) && srcMtime > distIndexMtimeMs + 1000) {
      return false;
    }
  }
  return true;
}
