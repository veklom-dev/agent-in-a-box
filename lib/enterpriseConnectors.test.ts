import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatSentinelDcrBatch,
  normalizeTelemetryPacket,
  validateExternalEndpointUrl,
} from './enterpriseConnectors';
import {evaluateEpochCommand} from './governanceGate';

test('validateExternalEndpointUrl blocks SSRF private/loopback/metadata hosts and non-HTTPS schemes', () => {
  const blocked = [
    'http://example.com/hook',
    'https://127.0.0.1/api',
    'https://localhost:3000/api',
    'https://169.254.169.254/latest/meta-data',
    'https://10.0.0.5/internal',
    'https://192.168.1.10/plc',
    'https://172.16.5.2/mes',
    'https://metadata.google.internal/computeMetadata/v1/',
    'https://user:pass@telemetry.veklom.com/stream',
    'https://2130706433/secret',
    'javascript:alert(1)',
  ];
  for (const u of blocked) {
    const res = validateExternalEndpointUrl(u);
    assert.equal(res.valid, false, `Expected ${u} to be blocked`);
  }

  const okHttps = validateExternalEndpointUrl('https://ingest.veklom.example/v1/telemetry');
  assert.equal(okHttps.valid, true);

  const okWss = validateExternalEndpointUrl('wss://stream.veklom.example/opcua', {allowWss: true});
  assert.equal(okWss.valid, true);
  assert.equal(validateExternalEndpointUrl('wss://stream.veklom.example/opcua').valid, false);
});

test('formatSentinelDcrBatch emits valid Microsoft Sentinel VeklomGovernanceAudit_CL records with integrity hash', () => {
  const res = evaluateEpochCommand(
    {commandEpoch: 3, action: 'POLICY_SEAL', idempotencyKey: 'sentinel-test-1'},
    {systemEpoch: 2, nextSeq: 0, seenKeys: new Set()},
  );
  const batch = formatSentinelDcrBatch([res.decisionReceipt, res.executionReceipt], 'fr-CA');
  assert.equal(batch.tableName, 'VeklomGovernanceAudit_CL');
  assert.equal(batch.recordCount, 2);
  assert.equal(batch.records[0].Phase, 'DECISION');
  assert.equal(batch.records[1].Phase, 'EXECUTION');
  assert.equal(batch.records[1].BackLink, batch.records[0].JcsDigest);
  assert.equal(batch.records[0].Locale, 'fr-CA');
  assert.ok(batch.batchIntegrityHash.startsWith('sha256:'));
});

test('normalizeTelemetryPacket safely extracts finite numbers and rejects non-numeric payloads', () => {
  const sample = normalizeTelemetryPacket({source: 'PLC-04', metric: 'spindle_temp', value: '63.4', unit: 'C'}, 'fallback', 7);
  assert.ok(sample);
  assert.equal(sample.value, 63.4);
  assert.equal(sample.source, 'PLC-04');
  assert.equal(normalizeTelemetryPacket({value: 'not-a-number'}, 'fallback', 8), null);
  assert.equal(normalizeTelemetryPacket(null, 'fallback', 9), null);
});
