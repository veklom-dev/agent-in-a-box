import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FactoryCapsule,
  INK_PALETTE,
  MAGNETIC_SNAP_DISTANCE_PX,
  SpscSeqlockBus,
  buildInkCursorCss,
  canRemoveCapsule,
  cloneCapsuleInstance,
  computeOrthogonalBusPath,
  computeStabilityAxes,
  findMagneticSnapPairs,
  runSeqlockBurstBenchmark,
  toggleCapsuleSlot,
} from './commandFactory';
import { createInitialSubseaState } from './subseaEkfEngine';

const sampleCapsules: FactoryCapsule[] = [
  {
    id: 'cap-ekf',
    kind: 'ekf_telemetry',
    title: 'SUBSEA EKF',
    zone: 'zone2_bounded',
    slot: 'A',
    x: 20,
    y: 20,
    width: 360,
    height: 220,
    minimized: false,
    streamChannel: 'SAB-CH0',
  },
  {
    id: 'cap-cmd',
    kind: 'command_authority',
    title: 'ZONE 1 COMMAND',
    zone: 'zone1_locked',
    slot: 'A',
    x: 490,
    y: 20,
    width: 320,
    height: 220,
    minimized: false,
    streamChannel: 'SAB-CH0',
  },
  {
    id: 'cap-far',
    kind: 'sovereign_perimeter',
    title: 'SOVEREIGN PERIMETER',
    zone: 'zone3_studio',
    slot: 'A',
    x: 1100,
    y: 450,
    width: 300,
    height: 200,
    minimized: false,
    streamChannel: 'SAB-CH2',
  },
];

test('SPSC Seqlock bus writes and reads tear-free binary frames at high throughput', () => {
  const bus = new SpscSeqlockBus(19);
  const payload = new Float32Array(19);
  payload[0] = 1130.5;
  payload[1] = 715.25;
  payload[2] = 71.5;

  const seq = bus.publish(payload);
  assert.equal(seq % 2, 0, 'Published sequence counter must be even');

  const out = new Float32Array(19);
  const snap = bus.readSnapshot(out);
  assert.equal(snap.seq, seq);
  assert.equal(snap.tornRetries, 0);
  assert.equal(out[0], 1130.5);
  assert.equal(out[1], 715.25);

  const burst = runSeqlockBurstBenchmark(bus, 25_000);
  assert.equal(burst.tearingCount, 0, 'Zero visual tearing allowed under burst load');
  assert.ok(burst.throughputPerSec > 50_000, `Expected high throughput, got ${burst.throughputPerSec}`);
});

test('Magnetic orthogonal bus snaps pairs within 195 px and skips distant pairs', () => {
  // cap-ekf right edge is 380, cap-cmd left edge is 490 -> distance 110 px (<= 195 px)
  const pairs = findMagneticSnapPairs(sampleCapsules, [], MAGNETIC_SNAP_DISTANCE_PX);
  assert.equal(pairs.length, 1);
  assert.equal(pairs[0].fromId, 'cap-ekf');
  assert.equal(pairs[0].toId, 'cap-cmd');
  assert.equal(pairs[0].distancePx, 110);

  const geo = computeOrthogonalBusPath(sampleCapsules[0], sampleCapsules[1]);
  assert.ok(geo.pathD.startsWith('M '), 'Should emit valid SVG path');
  assert.equal(geo.startX, 380);
  assert.equal(geo.endX, 490);
});

test('Clone + A/B slot toggle and Zone 1 hard-lock deletion protection work strictly', () => {
  assert.equal(canRemoveCapsule(sampleCapsules[1], 'watch'), false);
  assert.equal(canRemoveCapsule(sampleCapsules[1], 'studio'), false, 'Zone 1 must never be removable');
  assert.equal(canRemoveCapsule(sampleCapsules[2], 'watch'), false);
  assert.equal(canRemoveCapsule(sampleCapsules[2], 'studio'), true);

  const flipped = toggleCapsuleSlot(sampleCapsules[0]);
  assert.equal(flipped.slot, 'B');
  assert.equal(sampleCapsules[0].slot, 'A', 'Original capsule must remain immutable');

  const cloned = cloneCapsuleInstance(sampleCapsules[0], sampleCapsules);
  assert.equal(cloned.streamChannel, sampleCapsules[0].streamChannel);
  assert.equal(cloned.slot, 'B', 'Cloned capsule initializes to opposite A/B view');
  assert.equal(cloned.cloneOf, sampleCapsules[0].id);
  assert.equal(canRemoveCapsule(cloned, 'watch'), true);
});

test('Ink-aware 3D pencil cursor encodes dynamic tip hex and (3, 32) hotspot', () => {
  for (const preset of INK_PALETTE) {
    const css = buildInkCursorCss(preset.hex);
    assert.ok(css.includes('3 32, crosshair'), 'Must pin hotspot at (3, 32)');
    assert.ok(
      css.includes(encodeURIComponent(preset.hex)),
      `Must embed active ink hex ${preset.hex}`
    );
  }
});

test('5-axis stability shape maps live SubseaMissionState into bounded [0..1] axes', () => {
  const sim = createInitialSubseaState(67);
  const axes = computeStabilityAxes(sim, 1410);
  assert.equal(axes.length, 5);
  for (const axis of axes) {
    assert.ok(axis.score >= 0 && axis.score <= 1, `${axis.label} score out of bounds`);
  }
});
