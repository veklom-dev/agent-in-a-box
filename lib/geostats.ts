/**
 * Headless Subsurface Spatial Modeling & Ordinary Kriging Engine
 *
 * Pure, zero-dependency, deterministic geostatistics core:
 *   Measured Samples -> Empirical Variogram -> Nested Variogram Model -> Ordinary Kriging
 *
 * Designed around a coordinate-first continuous field API:
 *   const field = createKrigingField(samples, model);
 *   const result = field.evaluate({ x, y, z });
 */

export interface SpatialPoint {
  x: number;
  y: number;
  z: number;
}

export interface SpatialSample extends SpatialPoint {
  id: string;
  value: number;
}

export type VariogramModelType = 'spherical' | 'exponential' | 'gaussian';

export interface AnisotropyConfig {
  /** Range along the direction of greatest horizontal continuity (> 0). */
  majorRange: number;
  /** Range perpendicular to the major axis in the horizontal plane (> 0). */
  minorRange: number;
  /** Vertical continuity range (> 0). */
  verticalRange: number;
  /** Azimuth of the major axis in degrees (0 = +X, 90 = +Y). Defaults to 0. */
  azimuthDeg?: number;
}

export interface VariogramStructure {
  type: VariogramModelType;
  /** Partial sill contribution (>= 0). */
  sill: number;
  /** Directional continuity ranges for this nested structure. */
  anisotropy: AnisotropyConfig;
}

export interface VariogramModel {
  /** Short-range / measurement variability at h > 0 (>= 0). */
  nugget: number;
  /** One or more nested variogram structures. */
  structures: VariogramStructure[];
}

export interface EmpiricalVariogramBin {
  lagCenter: number;
  meanDistance: number;
  semivariance: number;
  pairCount: number;
}

export type EpistemicState = 'verified' | 'present' | 'degraded';

export interface KrigingEstimate {
  point: SpatialPoint;
  estimate: number;
  variance: number;
  totalSill: number;
  nearestDistance: number;
  weights: number[];
  lagrangeMultiplier: number;
  epistemicState: EpistemicState;
}

export interface KrigingField {
  samples: readonly SpatialSample[];
  model: VariogramModel;
  totalSill: number;
  evaluate: (point: SpatialPoint) => KrigingEstimate;
  evaluateGrid: (points: readonly SpatialPoint[]) => KrigingEstimate[];
}

const EPSILON = 1e-12;

/** Clamp subnormal / floating-point noise near zero for deterministic outputs. */
function clampNearZero(value: number): number {
  return Math.abs(value) < EPSILON ? 0 : value;
}

export function euclideanDistance(a: SpatialPoint, b: SpatialPoint): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dz = a.z - b.z;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

/**
 * Transform a lag vector into dimensionless anisotropic distance `h`.
 * `h = 1` corresponds to the effective/practical range in every direction.
 */
export function anisotropicLag(
  a: SpatialPoint,
  b: SpatialPoint,
  anisotropy: AnisotropyConfig
): number {
  const { majorRange, minorRange, verticalRange, azimuthDeg = 0 } = anisotropy;
  if (majorRange <= 0 || minorRange <= 0 || verticalRange <= 0) {
    throw new Error('Anisotropy ranges must all be strictly positive.');
  }

  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dz = a.z - b.z;

  const rad = (azimuthDeg * Math.PI) / 180;
  const cosA = Math.cos(rad);
  const sinA = Math.sin(rad);

  const u = dx * cosA + dy * sinA;
  const v = -dx * sinA + dy * cosA;

  const su = u / majorRange;
  const sv = v / minorRange;
  const sz = dz / verticalRange;

  return Math.sqrt(su * su + sv * sv + sz * sz);
}

/** Evaluate a single unit-sill variogram basis function at dimensionless lag `h >= 0`. */
export function evaluateStructureUnit(type: VariogramModelType, h: number): number {
  if (h <= 0) return 0;
  switch (type) {
    case 'spherical': {
      if (h >= 1) return 1;
      return 1.5 * h - 0.5 * h * h * h;
    }
    case 'exponential':
      return 1 - Math.exp(-3 * h);
    case 'gaussian':
      return 1 - Math.exp(-3 * h * h);
    default: {
      const exhaustive: never = type;
      throw new Error(`Unsupported variogram model type: ${String(exhaustive)}`);
    }
  }
}

export function getTotalSill(model: VariogramModel): number {
  if (model.nugget < 0) {
    throw new Error('Variogram nugget must be non-negative.');
  }
  if (!model.structures || model.structures.length === 0) {
    throw new Error('Variogram model must contain at least one structure.');
  }
  let sum = model.nugget;
  for (const structure of model.structures) {
    if (structure.sill < 0) {
      throw new Error('Variogram structure sill must be non-negative.');
    }
    sum += structure.sill;
  }
  return sum;
}

/** Evaluate the full nested semivariogram γ(a, b). */
export function evaluateSemivariogram(
  a: SpatialPoint,
  b: SpatialPoint,
  model: VariogramModel
): number {
  const dist = euclideanDistance(a, b);
  if (dist < EPSILON) return 0;

  let gamma = model.nugget;
  for (const structure of model.structures) {
    const h = anisotropicLag(a, b, structure.anisotropy);
    gamma += structure.sill * evaluateStructureUnit(structure.type, h);
  }
  return gamma;
}

/** Evaluate the covariance function C(a, b) = totalSill - γ(a, b). */
export function evaluateCovariance(
  a: SpatialPoint,
  b: SpatialPoint,
  model: VariogramModel,
  totalSill = getTotalSill(model)
): number {
  return totalSill - evaluateSemivariogram(a, b, model);
}

/**
 * Compute an isotropic empirical variogram from measured samples.
 */
export function computeEmpiricalVariogram(
  samples: readonly SpatialSample[],
  options: { numLags: number; maxDistance?: number }
): EmpiricalVariogramBin[] {
  const { numLags } = options;
  if (numLags <= 0 || !Number.isInteger(numLags)) {
    throw new Error('numLags must be a positive integer.');
  }
  if (samples.length < 2) {
    return [];
  }

  let maxDist = options.maxDistance ?? 0;
  if (!options.maxDistance) {
    for (let i = 0; i < samples.length; i++) {
      for (let j = i + 1; j < samples.length; j++) {
        const d = euclideanDistance(samples[i], samples[j]);
        if (d > maxDist) maxDist = d;
      }
    }
  }
  if (maxDist <= EPSILON) {
    return [];
  }

  const lagWidth = maxDist / numLags;
  const distSums = new Float64Array(numLags);
  const sqDiffSums = new Float64Array(numLags);
  const counts = new Int32Array(numLags);

  for (let i = 0; i < samples.length; i++) {
    for (let j = i + 1; j < samples.length; j++) {
      const d = euclideanDistance(samples[i], samples[j]);
      if (d <= 0 || d > maxDist) continue;
      let binIndex = Math.floor(d / lagWidth);
      if (binIndex >= numLags) binIndex = numLags - 1;
      const diff = samples[i].value - samples[j].value;
      distSums[binIndex] += d;
      sqDiffSums[binIndex] += diff * diff;
      counts[binIndex] += 1;
    }
  }

  const bins: EmpiricalVariogramBin[] = [];
  for (let k = 0; k < numLags; k++) {
    if (counts[k] === 0) continue;
    bins.push({
      lagCenter: (k + 0.5) * lagWidth,
      meanDistance: distSums[k] / counts[k],
      semivariance: sqDiffSums[k] / (2 * counts[k]),
      pairCount: counts[k],
    });
  }
  return bins;
}

/** Deterministic Gaussian elimination with partial pivoting. */
function solveLinearSystem(matrix: number[][], rhs: number[]): number[] {
  const n = rhs.length;
  const a = matrix.map((row) => row.slice());
  const b = rhs.slice();

  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    let maxAbs = Math.abs(a[col][col]);
    for (let row = col + 1; row < n; row++) {
      const val = Math.abs(a[row][col]);
      if (val > maxAbs) {
        maxAbs = val;
        pivotRow = row;
      }
    }

    if (maxAbs < EPSILON) {
      throw new Error('Singular Kriging matrix: duplicate sample locations or invalid variogram model.');
    }

    if (pivotRow !== col) {
      const tmpRow = a[col];
      a[col] = a[pivotRow];
      a[pivotRow] = tmpRow;
      const tmpVal = b[col];
      b[col] = b[pivotRow];
      b[pivotRow] = tmpVal;
    }

    const pivot = a[col][col];
    for (let row = col + 1; row < n; row++) {
      const factor = a[row][col] / pivot;
      if (factor === 0) continue;
      for (let j = col; j < n; j++) {
        a[row][j] -= factor * a[col][j];
      }
      b[row] -= factor * b[col];
    }
  }

  const x = new Array<number>(n).fill(0);
  for (let row = n - 1; row >= 0; row--) {
    let sum = b[row];
    for (let col = row + 1; col < n; col++) {
      sum -= a[row][col] * x[col];
    }
    x[row] = sum / a[row][row];
  }
  return x;
}

function classifyEpistemicState(variance: number, totalSill: number): EpistemicState {
  if (totalSill <= EPSILON) return 'verified';
  const ratio = variance / totalSill;
  if (ratio <= 0.25) return 'verified';
  if (ratio <= 0.75) return 'present';
  return 'degraded';
}

/**
 * Build a reusable Ordinary Kriging continuous field from measured samples
 * and a valid nested variogram model.
 */
export function createKrigingField(
  samples: readonly SpatialSample[],
  model: VariogramModel
): KrigingField {
  if (!samples || samples.length === 0) {
    throw new Error('At least one measured sample is required to build a Kriging field.');
  }

  const totalSill = getTotalSill(model);
  const n = samples.length;
  const size = n + 1;

  // Assemble the (n + 1) x (n + 1) Ordinary Kriging covariance matrix once.
  const matrix: number[][] = Array.from({ length: size }, () => new Array<number>(size).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      matrix[i][j] = evaluateCovariance(samples[i], samples[j], model, totalSill);
    }
    matrix[i][n] = 1;
    matrix[n][i] = 1;
  }
  matrix[n][n] = 0;

  const evaluate = (point: SpatialPoint): KrigingEstimate => {
    let nearestDistance = Infinity;
    const rhs = new Array<number>(size).fill(0);

    for (let i = 0; i < n; i++) {
      const dist = euclideanDistance(samples[i], point);
      if (dist < nearestDistance) nearestDistance = dist;
      rhs[i] = evaluateCovariance(samples[i], point, model, totalSill);
    }
    rhs[n] = 1;

    const solution = solveLinearSystem(matrix, rhs);
    const weights = solution.slice(0, n);
    const lagrangeMultiplier = solution[n];

    let estimate = 0;
    let covDot = 0;
    for (let i = 0; i < n; i++) {
      estimate += weights[i] * samples[i].value;
      covDot += weights[i] * rhs[i];
    }

    const rawVariance = totalSill - covDot - lagrangeMultiplier;
    const variance = Math.max(0, clampNearZero(rawVariance));

    return {
      point,
      estimate: clampNearZero(estimate),
      variance,
      totalSill,
      nearestDistance: clampNearZero(nearestDistance),
      weights,
      lagrangeMultiplier: clampNearZero(lagrangeMultiplier),
      epistemicState: classifyEpistemicState(variance, totalSill),
    };
  };

  return {
    samples,
    model,
    totalSill,
    evaluate,
    evaluateGrid: (points: readonly SpatialPoint[]) => points.map(evaluate),
  };
}
