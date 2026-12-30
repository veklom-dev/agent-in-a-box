import test from 'node:test';
import assert from 'node:assert/strict';
import {readLiveOsForegroundWindow} from './win32WindowAdapter';
import {evaluateAndSignSpinalCheck, verifySpinalReceipt} from './spinalSignedReceipt';

test('SPINAL-004: Win32 adapter reads real OS HWND/PID and binds Ed25519 receipt', () => {
  if (process.platform !== 'win32') {
    assert.equal(readLiveOsForegroundWindow(), null);
    return;
  }
  const osWin = readLiveOsForegroundWindow();
  assert.ok(osWin !== null, 'Expected real Win32 foreground window reading');
  assert.match(osWin.hwnd, /^0x[0-9A-F]+$/);
  assert.ok(osWin.windowIdentity.startsWith('win32:0x'));

  // Matching real OS window identity -> HTTP 200 VERIFIED + signed trusted-adapter receipt
  const allow = evaluateAndSignSpinalCheck({
    snapshotWindowId: osWin.windowIdentity,
    liveCompositorWindowId: osWin.windowIdentity,
    x: 0,
    y: 0,
    targetSource: 'trusted-adapter',
  });
  assert.equal(allow.verdict.httpStatus, 200);
  assert.equal(allow.targetSource, 'trusted-adapter');
  assert.equal(verifySpinalReceipt(allow), true);

  // Simulated swap against real OS window identity -> HTTP 423 DENIED + signed receipt
  const swap = evaluateAndSignSpinalCheck({
    snapshotWindowId: 'win32:0xDEAD:pid=99999',
    liveCompositorWindowId: osWin.windowIdentity,
    x: 0,
    y: 0,
    targetSource: 'trusted-adapter',
  });
  assert.equal(swap.verdict.httpStatus, 423);
  assert.equal(swap.verdict.decision, 'DENIED');
  assert.equal(verifySpinalReceipt(swap), true);
});
