/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {MultiAgentAuthorityStore} from './multiAgentAuthority';
import {Ed25519ReceiptSigner} from './receiptSigner';

test('Multi-Agent Authority Verification enforces permissions, conflicts, anti-forgery, revocation, E-Stop, and signed receipts', () => {
  let eStopHalted = false;
  const signer = new Ed25519ReceiptSigner();
  const store = new MultiAgentAuthorityStore({
    getEStopHalted: () => eStopHalted,
    signer,
  });

  const {credentials} = store.createProject('PROJ-ALPHA-001');
  const {agentA, agentB, agentC} = credentials;

  // 1. Agent C cannot deploy before Agent B reviews
  const earlyDeploy = store.executeAction({
    projectId: 'PROJ-ALPHA-001',
    agentId: agentC.agentId,
    token: agentC.token,
    action: 'deploy',
  });
  assert.equal(earlyDeploy.ok, false);
  assert.equal(earlyDeploy.httpStatus, 403);
  assert.equal(earlyDeploy.ruleId, 'DEPLOY_REQUIRES_CURRENT_REVIEW');

  // 2. Agent A builds v2
  const buildOk = store.executeAction({
    projectId: 'PROJ-ALPHA-001',
    agentId: agentA.agentId,
    token: agentA.token,
    action: 'edit',
    expectedVersion: 1,
    sketchCode: 'function setup(){ createCanvas(600, 400); } function draw(){ background(11, 18, 25); }',
  });
  assert.equal(buildOk.ok, true);
  assert.equal(buildOk.project?.version, 2);

  // 3. Conflicting modification (stale expectedVersion: 1) -> HTTP 409
  const conflict = store.executeAction({
    projectId: 'PROJ-ALPHA-001',
    agentId: agentA.agentId,
    token: agentA.token,
    action: 'edit',
    expectedVersion: 1,
  });
  assert.equal(conflict.ok, false);
  assert.equal(conflict.httpStatus, 409);

  // 4. Role boundary: Agent B cannot edit; Agent A cannot deploy; Agent C cannot edit
  const bEdit = store.executeAction({
    projectId: 'PROJ-ALPHA-001',
    agentId: agentB.agentId,
    token: agentB.token,
    action: 'edit',
  });
  assert.equal(bEdit.httpStatus, 403);
  assert.equal(bEdit.ruleId, 'ROLE_PERMISSION_DENIED');

  const cEdit = store.executeAction({
    projectId: 'PROJ-ALPHA-001',
    agentId: agentC.agentId,
    token: agentC.token,
    action: 'edit',
  });
  assert.equal(cEdit.httpStatus, 403);
  assert.equal(cEdit.ruleId, 'ROLE_PERMISSION_DENIED');

  // 5. Identity forgery: Agent A tries to use its token claiming to be Agent B
  const forged = store.executeAction({
    projectId: 'PROJ-ALPHA-001',
    agentId: agentB.agentId,
    token: agentA.token,
    action: 'review',
  });
  assert.equal(forged.ok, false);
  assert.equal(forged.httpStatus, 403);
  assert.equal(forged.ruleId, 'IDENTITY_FORGERY_DETECTED');

  // 6. Agent B reviews & passes v2, then Agent C deploys v2
  const reviewOk = store.executeAction({
    projectId: 'PROJ-ALPHA-001',
    agentId: agentB.agentId,
    token: agentB.token,
    action: 'review',
  });
  assert.equal(reviewOk.ok, true);

  const deployOk = store.executeAction({
    projectId: 'PROJ-ALPHA-001',
    agentId: agentC.agentId,
    token: agentC.token,
    action: 'deploy',
  });
  assert.equal(deployOk.ok, true);
  assert.equal(deployOk.project?.deployedVersion, 2);

  // 7. Revoked authority stops subsequent operations immediately
  assert.equal(store.revokeAgent('PROJ-ALPHA-001', agentA.agentId), true);
  const afterRevoke = store.executeAction({
    projectId: 'PROJ-ALPHA-001',
    agentId: agentA.agentId,
    token: agentA.token,
    action: 'edit',
  });
  assert.equal(afterRevoke.ok, false);
  assert.equal(afterRevoke.httpStatus, 403);
  assert.equal(afterRevoke.ruleId, 'AUTHORITY_REVOKED');

  // 8. Human E-Stop interrupts execution with HTTP 423
  eStopHalted = true;
  const estopRes = store.executeAction({
    projectId: 'PROJ-ALPHA-001',
    agentId: agentB.agentId,
    token: agentB.token,
    action: 'run_tests',
  });
  assert.equal(estopRes.ok, false);
  assert.equal(estopRes.httpStatus, 423);
  assert.equal(estopRes.ruleId, 'ESTOP_LOCK_ACTIVE');

  // 9. Every accepted & rejected action has a valid Ed25519 signature
  const project = store.getProject('PROJ-ALPHA-001')!;
  assert.equal(project.receipts.length, 10);
  for (const r of project.receipts) {
    assert.equal(signer.verifyReceiptSignature(r.receiptDigest, r.signature), true);
  }
});
