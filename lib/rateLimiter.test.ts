/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {DemoFairUsageGuard} from './rateLimiter';

test('DemoFairUsageGuard enforces per-IP rate limits, concurrency caps, daily budgets, and kill switch', () => {
  const guard = new DemoFairUsageGuard({
    windowMs: 60_000,
    maxRequestsPerWindow: 3,
    maxConcurrentPerIp: 2,
    maxConcurrentGlobal: 10,
    dailyRequestCap: 10,
    dailyTokenCap: 5000,
  });

  // Concurrency cap (max 2 in-flight per IP)
  assert.equal(guard.tryAcquire('1.2.3.4', 100, 1000).allowed, true);
  assert.equal(guard.tryAcquire('1.2.3.4', 100, 1001).allowed, true);
  const conc = guard.tryAcquire('1.2.3.4', 100, 1002);
  assert.equal(conc.allowed, false);
  assert.equal(conc.code, 'CONCURRENT_LIMIT_EXCEEDED');
  assert.equal(conc.httpStatus, 429);

  guard.release('1.2.3.4');
  guard.release('1.2.3.4');

  // 3rd request allowed, 4th hits sliding-window rate limit
  assert.equal(guard.tryAcquire('1.2.3.4', 100, 1003).allowed, true);
  guard.release('1.2.3.4');
  const rate = guard.tryAcquire('1.2.3.4', 100, 1004);
  assert.equal(rate.allowed, false);
  assert.equal(rate.code, 'RATE_LIMIT_EXCEEDED');
  assert.equal(rate.httpStatus, 429);

  // Daily token budget
  const tok = guard.tryAcquire('5.6.7.8', 10_000, 1005);
  assert.equal(tok.allowed, false);
  assert.equal(tok.code, 'DAILY_QUOTA_EXCEEDED');

  // Emergency provider-key shutdown
  guard.setProviderShutdown(true);
  const shut = guard.tryAcquire('9.9.9.9', 100, 1006);
  assert.equal(shut.allowed, false);
  assert.equal(shut.httpStatus, 503);
  assert.equal(shut.code, 'PROVIDER_KEY_SHUTDOWN');
});
