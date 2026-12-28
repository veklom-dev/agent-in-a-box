/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ENGINEERING_CLAIMS_BOUNDARY,
  isValidUnifiedSessionId,
  UNIFIED_SESSION_001_SEED_SKETCH,
  UNIFIED_SESSION_DEFAULT_ID,
  UnifiedSessionAuthorityStore,
  verifyUnifiedReceiptChain,
} from './unifiedSessionContract';

test('isValidUnifiedSessionId enforces strict allowlist and rejects path traversal', () => {
  assert.equal(isValidUnifiedSessionId('VEKLOM-UNIFIED-SESSION-001'), true);
  assert.equal(isValidUnifiedSessionId('session_alpha_2'), true);
  assert.equal(isValidUnifiedSessionId('../etc/passwd'), false);
  assert.equal(isValidUnifiedSessionId('bad id with spaces'), false);
  assert.equal(isValidUnifiedSessionId('ab'), false);
  assert.equal(isValidUnifiedSessionId(''), false);
  assert.equal(isValidUnifiedSessionId(null), false);
});

test('VEKLOM-UNIFIED-SESSION-001 executes complete Create -> Control -> Execute -> Verify -> Improve loop with consistent Command Factory & Copilot records', () => {
  let eStopHalted = false;
  const store = new UnifiedSessionAuthorityStore({
    getEStopHalted: () => eStopHalted,
    getSystemEpoch: () => 12,
  });

  // Step 1: Copilot initiates simulation
  const created = store.createSession({
    sessionId: UNIFIED_SESSION_DEFAULT_ID,
    title: 'Orbital Resonance Governed Simulation',
    initiator: 'github-copilot-mcp',
  });
  assert.equal(created.ok, true);
  assert.equal(created.httpStatus, 200);
  assert.ok(created.session);
  assert.equal(created.session.sessionId, UNIFIED_SESSION_DEFAULT_ID);
  assert.equal(created.session.executionId, `${UNIFIED_SESSION_DEFAULT_ID}:exec-0001`);
  assert.equal(created.session.completedStages.create, true);
  assert.equal(created.session.completedStages.execute, true);
  assert.equal(created.session.completedStages.control, false);
  assert.equal(created.session.completedStages.improve, false);
  assert.equal(created.session.sketchCode, UNIFIED_SESSION_001_SEED_SKETCH);

  // Step 2: Live parameter adjustment via VEKLOM authority layer
  const controlled = store.applyControlAdjustment(UNIFIED_SESSION_DEFAULT_ID, {
    paramName: 'particleCount',
    value: 280,
    actor: 'agent-in-a-box',
    reason: 'Stress-test particle density visually',
  });
  assert.equal(controlled.ok, true);
  assert.equal(controlled.httpStatus, 200);
  assert.ok(controlled.session);
  assert.equal(controlled.session.executionId, `${UNIFIED_SESSION_DEFAULT_ID}:exec-0002`);
  assert.equal(
    controlled.session.parameters.find((p) => p.name === 'particleCount')?.value,
    280,
  );
  assert.equal(controlled.session.completedStages.control, true);
  assert.match(controlled.session.sketchCode, /let\s+particleCount\s*=\s*280;/);

  // Step 3/4: Record observed degraded telemetry and generate structured Copilot verification report
  const telemetryRes = store.recordTelemetry(UNIFIED_SESSION_DEFAULT_ID, {
    fps: 21,
    frameMs: 47.6,
    activeCanvasMode: 'p5',
    errorCount: 0,
    source: 'agent-in-a-box',
  });
  assert.equal(telemetryRes.ok, true);
  assert.equal(telemetryRes.sample?.health, 'DEGRADED');

  const reportBeforeImprove = store.buildCopilotStructuredReport(UNIFIED_SESSION_DEFAULT_ID).report;
  assert.ok(reportBeforeImprove);
  assert.equal(reportBeforeImprove.schema, 'veklom.copilot.verification.v1');
  assert.equal(reportBeforeImprove.overallStatus, 'IMPROVEMENT_RECOMMENDED');
  assert.equal(reportBeforeImprove.receiptChain.valid, true);
  assert.ok(reportBeforeImprove.findings.length >= 2);
  assert.ok(reportBeforeImprove.proposedImprovements.length >= 1);

  // Step 5: Copilot consumes structured report and applies governed improvement
  const improved = store.applyGovernedImprovement(UNIFIED_SESSION_DEFAULT_ID, {
    actor: 'github-copilot-mcp',
    summary: 'Disabled p5 Friendly Error System and removed per-frame Vector.copy() heap allocation',
  });
  assert.equal(improved.ok, true);
  assert.equal(improved.httpStatus, 200);
  assert.ok(improved.session);
  assert.equal(improved.session.executionId, `${UNIFIED_SESSION_DEFAULT_ID}:exec-0003`);
  assert.equal(improved.session.completedStages.improve, true);

  // Record restored 60 FPS telemetry after Step 5
  store.recordTelemetry(UNIFIED_SESSION_DEFAULT_ID, {
    fps: 60,
    frameMs: 16.6,
    activeCanvasMode: 'p5',
    errorCount: 0,
    source: 'agent-in-a-box',
  });

  const finalReport = store.buildCopilotStructuredReport(UNIFIED_SESSION_DEFAULT_ID).report;
  const cfView = store.getCommandFactoryProjection(UNIFIED_SESSION_DEFAULT_ID);
  assert.ok(finalReport);
  assert.ok(cfView);

  // Every component references the exact same authoritative session, execution, and receipt digest
  assert.equal(finalReport.sessionId, cfView.sessionId);
  assert.equal(finalReport.executionId, cfView.executionId);
  assert.equal(finalReport.executionVersion, cfView.executionVersion);
  assert.equal(finalReport.receiptChain.latestReceiptDigest, cfView.latestReceiptDigest);
  assert.equal(finalReport.overallStatus, 'VERIFIED');
  assert.ok(finalReport.findings.length < reportBeforeImprove.findings.length);
  assert.equal(cfView.receiptChainValid, true);
  assert.equal(cfView.completedStages.create, true);
  assert.equal(cfView.completedStages.control, true);
  assert.equal(cfView.completedStages.execute, true);
  assert.equal(cfView.completedStages.verify, true);
  assert.equal(cfView.completedStages.improve, true);

  // Cryptographic receipt chain integrity verification
  const chainCheck = verifyUnifiedReceiptChain(improved.session.receipts);
  assert.equal(chainCheck.valid, true);
  assert.equal(chainCheck.count, 3);
  assert.match(chainCheck.latestReceiptDigest, /^sha256:[0-9a-f]{16,}$/);
  assert.equal(eStopHalted, false);
});

test('VEKLOM authority layer fails closed on unsafe code, out-of-bounds parameters, and HTTP 423 E-Stop', () => {
  let eStopHalted = false;
  const store = new UnifiedSessionAuthorityStore({
    getEStopHalted: () => eStopHalted,
    getSystemEpoch: () => 5,
  });

  // Dangerous sketch blocked with 403
  const unsafeCreate = store.createSession({
    sessionId: 'VEKLOM-UNSAFE-001',
    sketchCode: 'function setup(){ eval("alert(1)"); }',
  });
  assert.equal(unsafeCreate.ok, false);
  assert.equal(unsafeCreate.httpStatus, 403);

  // Active E-Stop blocks creation with HTTP 423
  eStopHalted = true;
  const estopCreate = store.createSession({
    sessionId: 'VEKLOM-ESTOP-001',
  });
  assert.equal(estopCreate.ok, false);
  assert.equal(estopCreate.httpStatus, 423);

  // Create valid session then test out-of-bounds parameter rejection + audit receipt recording
  eStopHalted = false;
  const valid = store.createSession({
    sessionId: 'VEKLOM-BOUNDS-001',
  });
  assert.equal(valid.ok, true);

  const oob = store.applyControlAdjustment('VEKLOM-BOUNDS-001', {
    paramName: 'particleCount',
    value: 99999,
    actor: 'agent-in-a-box',
  });
  assert.equal(oob.ok, false);
  assert.equal(oob.httpStatus, 403);
  assert.equal(oob.receipt?.authorityDecision, 'BLOCK');

  // Verify E-Stop blocks live control with HTTP 423
  eStopHalted = true;
  const estopControl = store.applyControlAdjustment('VEKLOM-BOUNDS-001', {
    paramName: 'particleCount',
    value: 150,
    actor: 'agent-in-a-box',
  });
  assert.equal(estopControl.ok, false);
  assert.equal(estopControl.httpStatus, 423);
  assert.equal(estopControl.receipt?.authorityDecision, 'HALT');

  // Verify receipt chain remains cryptographically intact even after blocked actions
  const session = store.getSession('VEKLOM-BOUNDS-001');
  assert.ok(session);
  assert.equal(verifyUnifiedReceiptChain(session.receipts).valid, true);

  // Optimistic concurrency expectedVersion mismatch fails closed with HTTP 409
  eStopHalted = false;
  const stale = store.applyControlAdjustment('VEKLOM-BOUNDS-001', {
    paramName: 'particleCount',
    value: 150,
    expectedVersion: 999,
  });
  assert.equal(stale.ok, false);
  assert.equal(stale.httpStatus, 409);
  assert.match(stale.error || '', /VERSION_CONFLICT/);
});

test('ENGINEERING_CLAIMS_BOUNDARY preserves all 5 explicit technical distinctions', () => {
  assert.match(ENGINEERING_CLAIMS_BOUNDARY.gpuAccelerationVsVerification, /cross-device hardware determinism/i);
  assert.match(ENGINEERING_CLAIMS_BOUNDARY.browserMemoryVsNativeMemory, /not OS kernel/i);
  assert.match(ENGINEERING_CLAIMS_BOUNDARY.provenanceVsTruth, /semantic correctness/i);
  assert.match(ENGINEERING_CLAIMS_BOUNDARY.residencyVsLegalCompliance, /PIPEDA|Law 25/i);
  assert.match(ENGINEERING_CLAIMS_BOUNDARY.internalVerificationVsIndependentAudit, /independent third-party/i);
});

test('20 concurrent agents competing on the same expectedVersion yield exactly 1 success and 19 HTTP 409 conflicts', async () => {
  const {Ed25519ReceiptSigner} = await import('./receiptSigner');
  const signer = new Ed25519ReceiptSigner();
  const store = new UnifiedSessionAuthorityStore({
    getEStopHalted: () => false,
    getSystemEpoch: () => 1,
    signDigest: (digest) => signer.signReceiptDigest(digest),
  });

  const created = store.createSession({sessionId: 'VEKLOM-RACE-001'});
  assert.equal(created.ok, true);
  assert.ok(created.session?.receipts[0].signature);
  assert.equal(
    signer.verifyReceiptSignature(
      created.session!.receipts[0].receiptDigest,
      created.session!.receipts[0].signature!,
    ),
    true,
  );

  const results = await Promise.all(
    Array.from({length: 20}, (_, i) =>
      Promise.resolve().then(() =>
        store.applyControlAdjustment('VEKLOM-RACE-001', {
          paramName: 'particleCount',
          value: 100 + i,
          expectedVersion: 1,
          actor: 'github-copilot-mcp',
        }),
      ),
    ),
  );

  const successes = results.filter((r) => r.ok && r.httpStatus === 200);
  const conflicts = results.filter((r) => !r.ok && r.httpStatus === 409);
  assert.equal(successes.length, 1);
  assert.equal(conflicts.length, 19);
  assert.equal(store.getSession('VEKLOM-RACE-001')?.executionVersion, 2);
});
