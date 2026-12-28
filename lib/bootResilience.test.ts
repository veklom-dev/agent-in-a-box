import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCacheBustedReloadUrl,
  isDistBuildFresh,
  isRateLimitError,
  isStaticAssetPath,
  safeGetStorage,
  shouldAutoRecoverBoot,
} from './bootResilience';

test('safeGetStorage catches SecurityError thrown by restricted iframe storage getters', () => {
  const hostileWindow = {};
  Object.defineProperty(hostileWindow, 'localStorage', {
    get() {
      throw new DOMException('Blocked third-party storage', 'SecurityError');
    },
  });
  Object.defineProperty(hostileWindow, 'sessionStorage', {
    get() {
      throw new DOMException('Blocked session storage', 'SecurityError');
    },
  });

  assert.equal(safeGetStorage('local', hostileWindow as any), undefined);
  assert.equal(safeGetStorage('session', hostileWindow as any), undefined);
  assert.equal(safeGetStorage('local', undefined), undefined);
});

test('shouldAutoRecoverBoot caps retries at 1 and NEVER auto-reloads on rate-limit errors', () => {
  const t0 = 1_700_000_000_000;

  assert.equal(isRateLimitError('Rate exceeded.'), true);
  assert.equal(isRateLimitError('HTTP 429 Too Many Requests'), true);
  assert.equal(isRateLimitError('504 Outdated Optimize Dep'), false);

  const rl = shouldAutoRecoverBoot({attempts: 0, lastAttemptMs: 0}, t0, 'Rate exceeded.');
  assert.equal(rl.shouldRetry, false);

  const r1 = shouldAutoRecoverBoot({attempts: 0, lastAttemptMs: 0}, t0, '504 Outdated Optimize Dep');
  assert.equal(r1.shouldRetry, true);
  assert.equal(r1.nextState.attempts, 1);

  const r2 = shouldAutoRecoverBoot(r1.nextState, t0 + 5_000, '504 Outdated Optimize Dep');
  assert.equal(r2.shouldRetry, false);
  assert.equal(r2.nextState.attempts, 1);

  const r3 = shouldAutoRecoverBoot(r2.nextState, t0 + 75_000, '504 Outdated Optimize Dep');
  assert.equal(r3.shouldRetry, true);
  assert.equal(r3.nextState.attempts, 1);
});

test('buildCacheBustedReloadUrl preserves existing query params and replaces _vboot cleanly', () => {
  const u1 = buildCacheBustedReloadUrl('https://example.app/?cartridge=seked', 1, 12345);
  assert.equal(u1, 'https://example.app/?cartridge=seked&_vboot=1-12345');

  const u2 = buildCacheBustedReloadUrl(u1, 2, 67890);
  assert.equal(u2, 'https://example.app/?cartridge=seked&_vboot=2-67890');
});

test('isStaticAssetPath prevents SPA index.html fallback from hijacking missing JS/CSS/API requests', () => {
  assert.equal(isStaticAssetPath('/assets/index-abc123.js'), true);
  assert.equal(isStaticAssetPath('/index.css'), true);
  assert.equal(isStaticAssetPath('/api/health'), true);
  assert.equal(isStaticAssetPath('/sw.js'), true);
  assert.equal(isStaticAssetPath('/'), false);
  assert.equal(isStaticAssetPath('/workspace/demo'), false);
});

test('isDistBuildFresh detects fresh vs stale or missing production bundles', () => {
  assert.equal(isDistBuildFresh(null, [1000]), false);
  assert.equal(isDistBuildFresh(5000, [3000, 4500, 5000]), true);
  assert.equal(isDistBuildFresh(5000, [3000, 7500]), false);
});
