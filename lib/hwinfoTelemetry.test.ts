import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeHwinfoSession,
  buildWindowsHwinfoProtocolScript,
  parseHwinfoSensorsCsv,
  PROBOOK_440_G8_BASELINE,
  SYNTHETIC_HWINFO_SELF_TEST_CSV,
} from './hwinfoTelemetry';
import {getCartridgeById, POCKET_KNIFE_CARTRIDGES} from './cartridges';

test('PROBOOK_440_G8_BASELINE encodes updated 28W TDP, ~2424 MT/s DDR4, Iris Xe 80 EUs, and honest attestation boundaries', () => {
  assert.equal(PROBOOK_440_G8_BASELINE.cpuModel, 'Intel Core i5-1135G7');
  assert.equal(PROBOOK_440_G8_BASELINE.tdpDisplayedW, 28);
  assert.equal(PROBOOK_440_G8_BASELINE.previousTdpAssumptionW, 15);
  assert.equal(PROBOOK_440_G8_BASELINE.tdpIsLivePowerMeasurement, false);
  assert.equal(PROBOOK_440_G8_BASELINE.observedMemoryClockMhz, 1211.9);
  assert.equal(PROBOOK_440_G8_BASELINE.effectiveDdrRateMts, 2424);
  assert.equal(PROBOOK_440_G8_BASELINE.gpuExecutionUnits, 80);
  assert.equal(PROBOOK_440_G8_BASELINE.gpuAlus, 640);
  assert.equal(PROBOOK_440_G8_BASELINE.gpuExecutionVerifiedByInventoryOnly, false);
  assert.equal(PROBOOK_440_G8_BASELINE.securityPosture.hvci, true);
  assert.equal(PROBOOK_440_G8_BASELINE.securityPosture.establishesWorkloadAttestation, false);
});

test('parseHwinfoSensorsCsv skips trailing repeated HWiNFO header rows and parses all 7 sensor columns', () => {
  const parsed = parseHwinfoSensorsCsv(SYNTHETIC_HWINFO_SELF_TEST_CSV);
  assert.equal(parsed.samples.length, 14);
  assert.equal(parsed.skippedFooterOrBlankRows, 1);
  assert.equal(parsed.warnings.length, 0);
  assert.equal(parsed.samples[0].cpuPackagePowerW, 4.8);
  assert.equal(parsed.samples[0].memoryClockMhz, 1211.9);
  assert.equal(parsed.samples[10].thermalThrottling, true);
});

test('analyzeHwinfoSession auto-detects idle-vs-workload step and produces exact empirical verdicts', () => {
  const report = analyzeHwinfoSession(SYNTHETIC_HWINFO_SELF_TEST_CSV, {
    sourceKind: 'synthetic-self-test',
    sourceLabel: 'Synthetic Self-Test Fixture',
  });

  assert.equal(report.splitMethod, 'auto-power-step');
  assert.equal(report.idleSampleCount, 6);
  assert.equal(report.workloadSampleCount, 8);
  assert.ok((report.metrics.cpuPackagePowerW.workloadMax ?? 0) > 27);
  assert.ok((report.metrics.gpuUtilizationPct.deltaMean ?? 0) > 50);
  assert.equal(Math.round(report.metrics.effectiveDdrMts.workloadMean ?? 0), 2424);
  assert.equal(report.throttling.workloadYesCount, 1);

  const byId = Object.fromEntries(report.verdicts.map((v) => [v.id, v]));
  assert.equal(byId['power-envelope'].status, 'VERIFIED');
  assert.equal(byId['gpu-execution'].status, 'VERIFIED');
  assert.equal(byId['memory-rate'].status, 'VERIFIED');
  assert.equal(byId['thermal-throttling'].status, 'FALSIFIED');
  assert.ok(report.sekedThermalGovernance.stateId >= 0 && report.sekedThermalGovernance.stateId <= 99999);
});

test('analyzeHwinfoSession correctly falsifies GPU execution when workload stays CPU-only', () => {
  const cpuOnlyCsv = [
    'Date,Time,"CPU Package Power [W]","CPU Package [°C]","Core Thermal Throttling [Yes/No]","GPU D3D Usage [%]","GPU Clock [MHz]","Memory Clock [MHz]","Core Effective Clocks (avg) [MHz]"',
    '27.12.2026,01:00:00,5.0,44,No,2.0,300,1211.9,600',
    '27.12.2026,01:00:02,5.1,44,No,2.2,300,1211.9,610',
    '27.12.2026,01:00:04,13.5,68,No,3.1,300,1211.9,2900',
    '27.12.2026,01:00:06,14.1,70,No,3.4,300,1211.9,2950',
  ].join('\n');

  const report = analyzeHwinfoSession(cpuOnlyCsv, {
    sourceKind: 'real-hwinfo-csv',
    sourceLabel: 'cpu-only-test.csv',
  });
  const byId = Object.fromEntries(report.verdicts.map((v) => [v.id, v]));
  assert.equal(byId['power-envelope'].status, 'FALSIFIED');
  assert.equal(byId['gpu-execution'].status, 'FALSIFIED');
  assert.equal(byId['thermal-throttling'].status, 'VERIFIED');
});

test('buildWindowsHwinfoProtocolScript outputs valid PowerShell capture protocol for HP ProBook 440 G8', () => {
  const script = buildWindowsHwinfoProtocolScript();
  assert.ok(script.includes('HP ProBook 440 G8'));
  assert.ok(script.includes('veklom-hwinfo-sensors.csv'));
  assert.ok(script.includes('127.0.0.1:11434'));
});

test('hwinfo-probook-telemetry and all Pocket Knife cartridges contain valid JavaScript syntax', () => {
  const lab = getCartridgeById('hwinfo-probook-telemetry');
  assert.ok(lab, 'hwinfo-probook-telemetry cartridge must exist');
  for (const c of POCKET_KNIFE_CARTRIDGES) {
    assert.doesNotThrow(() => new Function(c.code), `Cartridge "${c.id}" has invalid JS syntax`);
  }
});

