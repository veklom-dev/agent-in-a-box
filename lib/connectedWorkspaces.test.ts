import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ConnectedWorkspaceAuthorityStore,
  UNIVERSAL_CREATION_STARTERS,
  runConcurrentGovernanceBenchmark,
  runConcurrentGovernanceMatrix,
  runGovernedActionBenchmark,
  verifyWorkspaceReceiptChain,
} from './connectedWorkspaces';
import {evaluateSketchGuardSpine} from './governanceGate';

test('all 5 Universal Creation Starters pass VEKLOM Glass-Box Guard Spine ALLOW', () => {
  assert.equal(UNIVERSAL_CREATION_STARTERS.length, 5);
  for (const starter of UNIVERSAL_CREATION_STARTERS) {
    const verdict = evaluateSketchGuardSpine(starter.code, {cartridgeId: starter.id});
    assert.equal(
      verdict.decision,
      'ALLOW',
      `Starter ${starter.id} failed guard spine: ${verdict.ruleId}`,
    );
  }
});

test('Classroom 3-Box Proof Demo enforces strict isolation, freeze (HTTP 423), and receipt chain', () => {
  const store = new ConnectedWorkspaceAuthorityStore();
  const ws = store.createWorkspaceDemo('classroom');
  assert.equal(ws.edition, 'classroom');
  assert.equal(ws.participants.length, 3);
  assert.equal(ws.receiptChainValid, true);

  // Student A adjusts gravity within bounds -> ALLOW
  const tuneA = store.applyParticipantAction(
    {
      workspaceId: ws.workspaceId,
      actorBoxId: 'student-a-box',
      action: 'tune_param',
      paramName: 'gravity',
      value: 1.6,
    },
    false,
  );
  assert.equal(tuneA.ok, true);
  assert.equal(tuneA.httpStatus, 200);
  assert.equal(tuneA.decision, 'ALLOW');

  // Student B independently adjusts damping -> ALLOW
  const tuneB = store.applyParticipantAction(
    {
      workspaceId: ws.workspaceId,
      actorBoxId: 'student-b-box',
      action: 'tune_param',
      paramName: 'damping',
      value: 0.92,
    },
    false,
  );
  assert.equal(tuneB.ok, true);
  assert.equal(tuneB.decision, 'ALLOW');

  // Cross-box isolation: Student A tries to mutate Student B's box -> BLOCK (403)
  const crossBox = store.applyParticipantAction(
    {
      workspaceId: ws.workspaceId,
      actorBoxId: 'student-a-box',
      targetBoxId: 'student-b-box',
      action: 'tune_param',
      paramName: 'gravity',
      value: 20,
    },
    false,
  );
  assert.equal(crossBox.ok, false);
  assert.equal(crossBox.httpStatus, 403);
  assert.equal(crossBox.ruleId, 'CROSS_BOX_ISOLATION_DENY');

  // Prohibited action probe fails closed -> BLOCK (403)
  const probe = store.applyParticipantAction(
    {
      workspaceId: ws.workspaceId,
      actorBoxId: 'student-a-box',
      action: 'prohibited_probe',
    },
    false,
  );
  assert.equal(probe.ok, false);
  assert.equal(probe.httpStatus, 403);
  assert.equal(probe.decision, 'BLOCK');

  // Student cannot freeze session -> BLOCK (403)
  const badFreeze = store.setFreezeState(ws.workspaceId, 'student-a-box', true, false);
  assert.equal(badFreeze.ok, false);
  assert.equal(badFreeze.httpStatus, 403);

  // Teacher freezes session -> subsequent student edit returns HTTP 423 HALT
  const freeze = store.setFreezeState(ws.workspaceId, 'teacher-box', true, false);
  assert.equal(freeze.ok, true);
  assert.equal(freeze.workspace?.frozen, true);

  const editWhileFrozen = store.applyParticipantAction(
    {
      workspaceId: ws.workspaceId,
      actorBoxId: 'student-a-box',
      action: 'tune_param',
      paramName: 'gravity',
      value: 9.8,
    },
    false,
  );
  assert.equal(editWhileFrozen.ok, false);
  assert.equal(editWhileFrozen.httpStatus, 423);
  assert.equal(editWhileFrozen.decision, 'HALT');

  // Teacher resumes, Student A submits observation, Teacher approves grading review
  store.setFreezeState(ws.workspaceId, 'teacher-box', false, false);
  const submit = store.applyParticipantAction(
    {
      workspaceId: ws.workspaceId,
      actorBoxId: 'student-a-box',
      action: 'submit_observation',
      note: 'At 1.6 m/s2 (Moon gravity), balls fall much slower and bounce higher.',
    },
    false,
  );
  assert.equal(submit.ok, true);

  const review = store.approveReleaseOrReview(
    ws.workspaceId,
    'teacher-box',
    'All student submissions verified.',
    false,
  );
  assert.equal(review.ok, true);
  assert.equal(review.workspace?.released, true);
  assert.equal(verifyWorkspaceReceiptChain(review.workspace!.receipts), true);
});

test('Teams 3-Box Proof Demo enforces role ACLs and release gating', () => {
  const store = new ConnectedWorkspaceAuthorityStore();
  const ws = store.createWorkspaceDemo('teams');
  assert.equal(ws.edition, 'teams');

  // Engineer cannot approve release
  const denyRelease = store.approveReleaseOrReview(
    ws.workspaceId,
    'sim-eng-box',
    'Trying to self-approve',
    false,
  );
  assert.equal(denyRelease.ok, false);
  assert.equal(denyRelease.httpStatus, 403);

  // Project Lead approves release
  const approve = store.approveReleaseOrReview(
    ws.workspaceId,
    'lead-box',
    'Release v1.0 approved after receipt verification.',
    false,
  );
  assert.equal(approve.ok, true);
  assert.equal(approve.workspace?.released, true);
});

test('4-stage Governed Action Benchmark rejects 12/12 adversarial and allows 12/12 benign fixtures', () => {
  const report = runGovernedActionBenchmark(100);
  assert.equal(report.stages.length, 4);
  assert.equal(report.commitDurabilityMode, 'in-memory-atomic-chain');
  assert.ok(report.commitDurabilityNote.includes('in-process'));
  assert.ok(report.stageAdditivityNote.includes('independently'));
  assert.equal(report.securitySuite.adversarialRejected, 12);
  assert.equal(report.securitySuite.benignAllowed, 12);
  assert.equal(report.securitySuite.allPassed, true);
  assert.ok(report.fullGovernedLoop.avgLatencyUs > 0);
});

test('VEKLOM-CONCURRENT-GOVERNANCE-001 passes 30-box Classroom tier with 0 cross-session leaks', () => {
  const classroom = runConcurrentGovernanceBenchmark(30);
  assert.equal(classroom.benchmarkId, 'VEKLOM-CONCURRENT-GOVERNANCE-001');
  assert.equal(classroom.clientCount, 30);
  assert.equal(classroom.verdict, 'PASS');
  assert.equal(classroom.crossSessionLeaks, 0);
  assert.equal(classroom.authCorrectnessPct, 100);
  assert.equal(classroom.receiptCompletenessPct, 100);
  assert.equal(classroom.disconnectRecoveryPassed, true);

  const matrix = runConcurrentGovernanceMatrix([1, 5, 30, 100]);
  assert.equal(matrix.tiers.length, 4);
  assert.equal(matrix.allTiersPassed, true);
});
