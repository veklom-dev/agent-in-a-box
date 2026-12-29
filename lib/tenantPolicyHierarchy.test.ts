import test from 'node:test';
import assert from 'node:assert/strict';
import {evaluateTenantPolicyHierarchy} from './tenantPolicyHierarchy';

test('ORG E-Stop unconditionally overrides USER/TASK allow with HTTP 423', () => {
  const res = evaluateTenantPolicyHierarchy({
    tenantId: 'org-acme',
    requestedCapability: 'canvas:render',
    estimatedSpendCents: 10n,
    layers: [
      {tier: 'TASK', id: 'task-1', allowAction: true},
      {tier: 'USER', id: 'user-1', allowAction: true},
      {tier: 'ORG', id: 'org-acme', eStopHalted: true},
    ],
  });
  assert.equal(res.allowed, false);
  assert.equal(res.httpStatus, 423);
  assert.equal(res.decidingTier, 'ORG');
});

test('TEAM deniedCapability blocks USER/TASK even when USER requests allowAction=true', () => {
  const res = evaluateTenantPolicyHierarchy({
    tenantId: 'org-acme',
    requestedCapability: 'net:external_egress',
    estimatedSpendCents: 0n,
    layers: [
      {tier: 'ORG', id: 'org-acme', allowAction: true},
      {tier: 'TEAM', id: 'team-finance', deniedCapabilities: ['net:external_egress']},
      {tier: 'USER', id: 'user-bob', allowAction: true},
    ],
  });
  assert.equal(res.allowed, false);
  assert.equal(res.httpStatus, 403);
  assert.equal(res.decidingTier, 'TEAM');
});

test('Tightest spend cap across ORG/TEAM/USER wins monotonically', () => {
  const res = evaluateTenantPolicyHierarchy({
    tenantId: 'org-acme',
    requestedCapability: 'llm:generate',
    estimatedSpendCents: 600n,
    layers: [
      {tier: 'ORG', id: 'org-acme', allowAction: true, maxSpendCents: 5000n},
      {tier: 'TEAM', id: 'team-eng', maxSpendCents: 500n},
      {tier: 'USER', id: 'user-alice', maxSpendCents: 1000n},
    ],
  });
  assert.equal(res.allowed, false);
  assert.equal(res.httpStatus, 403);
  assert.equal(res.effectiveSpendCapCents, 500n);
});

test('Empty policy layers fail closed as OUTCOME_UNKNOWN (HTTP 403)', () => {
  const res = evaluateTenantPolicyHierarchy({
    tenantId: 'org-acme',
    requestedCapability: 'canvas:render',
    estimatedSpendCents: 0n,
    layers: [],
  });
  assert.equal(res.allowed, false);
  assert.equal(res.httpStatus, 403);
  assert.equal(res.verdict, 'OUTCOME_UNKNOWN');
});

test('Authorized request within ORG/TEAM/USER caps passes with HTTP 200', () => {
  const res = evaluateTenantPolicyHierarchy({
    tenantId: 'org-acme',
    requestedCapability: 'canvas:render',
    estimatedSpendCents: 100n,
    layers: [
      {tier: 'ORG', id: 'org-acme', allowAction: true, maxSpendCents: 5000n},
      {tier: 'TEAM', id: 'team-eng', maxSpendCents: 500n},
      {tier: 'USER', id: 'user-alice', maxSpendCents: 250n},
    ],
  });
  assert.equal(res.allowed, true);
  assert.equal(res.httpStatus, 200);
  assert.equal(res.verdict, 'VERIFIED');
  assert.equal(res.effectiveSpendCapCents, 250n);
});
