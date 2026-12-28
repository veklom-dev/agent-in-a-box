import test from 'node:test';
import assert from 'node:assert/strict';
import { HUMAN_MACHINE_PARITY_HASH, LUT_DIGEST } from '../guard';
import { evaluateWindowsTarget } from './windows/adapter';
import { evaluateLinuxTarget } from './linux/adapter';
import { evaluateAzureTarget } from './azure/adapter';
import { evaluateGcpTarget } from './gcp/adapter';

test('all 4 platform adapters share identical parityHash, lutDigest, and multi-breach bitmask', () => {
  const breach = { retry_count: 1, memory_usage: 80, inter_request_delay: 100 };
  const legacyShortCircuit = { decision: 'BLOCK' as const, violationBitmask: 2 };

  const win = evaluateWindowsTarget(breach, legacyShortCircuit);
  const lin = evaluateLinuxTarget(breach, legacyShortCircuit);
  const az = evaluateAzureTarget(breach, legacyShortCircuit);
  const gcp = evaluateGcpTarget(breach, legacyShortCircuit);

  assert.equal(win.parityHash, HUMAN_MACHINE_PARITY_HASH);
  assert.equal(lin.parityHash, HUMAN_MACHINE_PARITY_HASH);
  assert.equal(az.parityHash, HUMAN_MACHINE_PARITY_HASH);
  assert.equal(gcp.parityHash, HUMAN_MACHINE_PARITY_HASH);

  assert.equal(win.lutDigest, LUT_DIGEST);
  assert.equal(lin.lutDigest, LUT_DIGEST);
  assert.equal(az.lutDigest, LUT_DIGEST);
  assert.equal(gcp.lutDigest, LUT_DIGEST);

  // Exact bitmask 6 (0b110 = G2 + G3) and drift flag across all 4 targets
  assert.equal(win.etwEvent.violationBitmask, 6);
  assert.equal(win.etwEvent.shadowDriftDetected, true);
  assert.equal(win.jobObjectConfig.processMemoryLimitBytes, 64 * 1024 * 1024);

  assert.equal(lin.journaldRecord.VEKLOM_BITMASK, 6);
  assert.equal(lin.journaldRecord.VEKLOM_SHADOW_DRIFT, 'true');
  assert.equal(lin.cgroupV2Config.memoryMaxBytes, 64 * 1024 * 1024);

  assert.equal(az.sentinelTable, 'VeklomGovernanceAudit_CL');
  assert.equal(az.record.ViolationBitmask, 6);
  assert.equal(az.record.ShadowDriftDetected, true);

  assert.equal(gcp.region, 'northamerica-northeast1');
  assert.equal(gcp.severity, 'ERROR');
  assert.equal(gcp.jsonPayload.violationBitmask, 6);
  assert.equal(gcp.jsonPayload.shadowDriftDetected, true);
});
