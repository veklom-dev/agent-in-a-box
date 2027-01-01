import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateExecutionFromEvidence,
  promoteEvidenceRecord,
  transferRuleAcrossDomains,
} from './evidencePromotionFabric';

test('Fabric: eliminates RCPT-xxxx ID collisions across distinct experiments', () => {
  const recA = promoteEvidenceRecord({
    legacyLabel: 'RCPT-1410',
    domain: 'agent-in-a-box',
    claim: 'Compact structural pointer lowers obs latency',
    artifactBytes: 'artifact-bytes-browser-dom-v1',
    falsificationPassed: true,
  });
  const recB = promoteEvidenceRecord({
    legacyLabel: 'RCPT-1410',
    domain: 'protective-dome',
    claim: 'Pre-commit check blocks spoofed overlay',
    artifactBytes: 'artifact-bytes-protective-dome-v1',
    falsificationPassed: true,
  });
  assert.notEqual(recA.evidenceId, recB.evidenceId);
  assert.ok(recA.evidenceId.startsWith('vk-evd:agent-in-a-box:'));
  assert.ok(recB.evidenceId.startsWith('vk-evd:protective-dome:'));
});

test('Fabric: PROMOTED evidence alone NEVER grants execution authority (EVIDENCE != PERMISSION)', () => {
  const rec = promoteEvidenceRecord({
    legacyLabel: 'RCPT-1413',
    domain: 'browser-dom',
    claim: 'ISO-05/06 attribute fusion',
    artifactBytes: 'ablation-4seed-pass',
    falsificationPassed: true,
  });
  const noAuth = evaluateExecutionFromEvidence({
    record: rec,
    explicitAuthorityWitness: false,
  });
  assert.equal(noAuth.allowed, false);
  assert.equal(noAuth.httpStatus, 403);

  const withAuth = evaluateExecutionFromEvidence({
    record: rec,
    explicitAuthorityWitness: true,
  });
  assert.equal(withAuth.allowed, true);
  assert.equal(withAuth.httpStatus, 200);
});

test('Fabric: cross-domain transfer preserves lineage and blocks revoked evidence', () => {
  const source = promoteEvidenceRecord({
    legacyLabel: 'RCPT-1413',
    domain: 'agent-in-a-box',
    claim: 'Verify compact header before commit',
    artifactBytes: 'browser-dom-proof',
    falsificationPassed: true,
  });
  const transferred = transferRuleAcrossDomains({
    source,
    targetDomain: 'abyssal-telemetry',
    targetClaim: 'Verify compact acoustic header before accepting frame',
    targetArtifactBytes: 'abyssal-frame-proof',
    targetFalsificationPassed: true,
  });
  assert.ok(transferred !== null);
  assert.equal(transferred.parentEvidenceId, source.evidenceId);
  assert.equal(transferred.stage, 'PROMOTED');

  const revoked = promoteEvidenceRecord({
    legacyLabel: 'RCPT-1413',
    domain: 'agent-in-a-box',
    claim: 'Failed hypothesis',
    artifactBytes: 'failed-proof',
    falsificationPassed: false,
  });
  assert.equal(
    transferRuleAcrossDomains({
      source: revoked,
      targetDomain: 'capability-os',
      targetClaim: 'Should be blocked',
      targetArtifactBytes: 'x',
      targetFalsificationPassed: true,
    }),
    null
  );
});
