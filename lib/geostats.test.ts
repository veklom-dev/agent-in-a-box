import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  anisotropicLag,
  computeEmpiricalVariogram,
  createKrigingField,
  evaluateSemivariogram,
  evaluateStructureUnit,
  type SpatialSample,
  type VariogramModel,
} from './geostats';

test('geostats: spherical, exponential, and gaussian unit structures satisfy boundary invariants', () => {
  assert.equal(evaluateStructureUnit('spherical', 0), 0);
  assert.equal(evaluateStructureUnit('spherical', 1), 1);
  assert.equal(evaluateStructureUnit('spherical', 3.0), 1);
  assert.ok(Math.abs(evaluateStructureUnit('spherical', 0.5) - 0.6875) < 1e-12);

  assert.equal(evaluateStructureUnit('exponential', 0), 0);
  assert.ok(evaluateStructureUnit('exponential', 1) > 0.94 && evaluateStructureUnit('exponential', 1) < 0.96);

  assert.equal(evaluateStructureUnit('gaussian', 0), 0);
  // Gaussian is strictly smoother near the origin than exponential
  assert.ok(evaluateStructureUnit('gaussian', 0.2) < evaluateStructureUnit('exponential', 0.2));
});

test('geostats: directional anisotropy transform and azimuth rotation are exact', () => {
  const origin = { x: 0, y: 0, z: 0 };
  const aniso = { majorRange: 100, minorRange: 25, verticalRange: 10, azimuthDeg: 0 };
  assert.ok(Math.abs(anisotropicLag(origin, { x: 100, y: 0, z: 0 }, aniso) - 1) < 1e-12);
  assert.ok(Math.abs(anisotropicLag(origin, { x: 0, y: 25, z: 0 }, aniso) - 1) < 1e-12);
  assert.ok(Math.abs(anisotropicLag(origin, { x: 0, y: 0, z: 10 }, aniso) - 1) < 1e-12);

  const rotated = { majorRange: 100, minorRange: 25, verticalRange: 10, azimuthDeg: 90 };
  assert.ok(Math.abs(anisotropicLag(origin, { x: 0, y: 100, z: 0 }, rotated) - 1) < 1e-12);
});

test('geostats: nested variogram model combines nugget and multi-scale structures', () => {
  const model: VariogramModel = {
    nugget: 0.2,
    structures: [
      { type: 'spherical', sill: 0.3, anisotropy: { majorRange: 20, minorRange: 20, verticalRange: 10 } },
      { type: 'exponential', sill: 0.5, anisotropy: { majorRange: 100, minorRange: 50, verticalRange: 25 } },
    ],
  };

  const a = { x: 0, y: 0, z: 0 };
  assert.equal(evaluateSemivariogram(a, a, model), 0);
  const near = evaluateSemivariogram(a, { x: 1, y: 0, z: 0 }, model);
  assert.ok(near > 0.2 && near < 1.0);
  const far = evaluateSemivariogram(a, { x: 500, y: 0, z: 0 }, model);
  assert.ok(Math.abs(far - 1.0) < 1e-4);
});

test('geostats: empirical variogram binning produces non-negative semivariances', () => {
  const samples: SpatialSample[] = [
    { id: 's1', x: 0, y: 0, z: 0, value: 10 },
    { id: 's2', x: 10, y: 0, z: 0, value: 12 },
    { id: 's3', x: 20, y: 0, z: 0, value: 14 },
    { id: 's4', x: 50, y: 0, z: 0, value: 25 },
  ];
  const bins = computeEmpiricalVariogram(samples, { numLags: 5 });
  assert.ok(bins.length > 0);
  assert.ok(bins.every((b) => b.pairCount > 0 && b.semivariance >= 0));
});

test('geostats: Ordinary Kriging is exact, unbiased, reproducible, and classifies epistemic states', () => {
  const samples: SpatialSample[] = [
    { id: 'BH-1', x: 0, y: 0, z: 0, value: 10 },
    { id: 'BH-2', x: 20, y: 0, z: 0, value: 20 },
    { id: 'BH-3', x: 0, y: 20, z: 0, value: 15 },
    { id: 'BH-4', x: 20, y: 20, z: 0, value: 25 },
  ];
  const model: VariogramModel = {
    nugget: 0,
    structures: [
      { type: 'spherical', sill: 10, anisotropy: { majorRange: 50, minorRange: 50, verticalRange: 20 } },
    ],
  };
  const field = createKrigingField(samples, model);

  // Exact interpolation at measured node
  const atSample = field.evaluate({ x: 0, y: 0, z: 0 });
  assert.ok(Math.abs(atSample.estimate - 10) < 1e-6);
  assert.ok(atSample.variance < 1e-6);
  assert.equal(atSample.epistemicState, 'verified');

  // Unbiased midpoint estimate + bit-identical reproducibility across calls
  const mid1 = field.evaluate({ x: 10, y: 10, z: 0 });
  const mid2 = field.evaluate({ x: 10, y: 10, z: 0 });
  assert.equal(mid1.estimate, mid2.estimate);
  assert.equal(mid1.variance, mid2.variance);
  const weightSum = mid1.weights.reduce((acc, w) => acc + w, 0);
  assert.ok(Math.abs(weightSum - 1) < 1e-6);
  assert.ok(Math.abs(mid1.estimate - 17.5) < 1e-6);

  // Extrapolation beyond correlation range must be marked degraded
  const far = field.evaluate({ x: 500, y: 500, z: 0 });
  assert.equal(far.epistemicState, 'degraded');
  assert.ok(far.variance >= 10 * 0.75);
});

test('geostats falsification: rejects negative nugget, non-positive ranges, and duplicate coordinates', () => {
  const origin = { x: 0, y: 0, z: 0 };
  assert.throws(
    () => anisotropicLag(origin, origin, { majorRange: 0, minorRange: 10, verticalRange: 5 }),
    /strictly positive/
  );

  assert.throws(
    () =>
      createKrigingField(
        [{ id: 'a', x: 0, y: 0, z: 0, value: 1 }],
        { nugget: -0.1, structures: [{ type: 'spherical', sill: 1, anisotropy: { majorRange: 10, minorRange: 10, verticalRange: 5 } }] }
      ),
    /non-negative/
  );

  assert.throws(
    () =>
      createKrigingField(
        [
          { id: 'dup-1', x: 5, y: 5, z: 0, value: 10 },
          { id: 'dup-2', x: 5, y: 5, z: 0, value: 12 },
        ],
        { nugget: 0, structures: [{ type: 'spherical', sill: 5, anisotropy: { majorRange: 10, minorRange: 10, verticalRange: 5 } }] }
      ).evaluate({ x: 1, y: 1, z: 0 }),
    /Singular Kriging matrix/
  );
});
