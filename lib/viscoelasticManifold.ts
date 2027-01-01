/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * VEKLOM v3 — Kelvin-Voigt Viscoelastic Manifold (backend/headless core, zero UI changes).
 *
 * Enforces:
 *   1. Strict 0.7 m peripersonal boundary: distal raycasting is disallowed inside 0.7 m.
 *   2. Kelvin-Voigt constitutive response: F = k * displacement + c * velocity.
 *   3. Fail-closed finite-number validation (rejects NaN / Infinity poisoning payloads).
 */

export const PERIPERSONAL_BOUNDARY_M = 0.7;

export interface ViscoelasticConfig {
  readonly stiffnessK: number; // N/m (> 0)
  readonly dampingC: number; // N·s/m (> 0)
  readonly massKg: number; // kg (> 0)
  readonly maxDisplacementM: number; // clamp (> 0)
}

export interface ManifoldStepResult {
  readonly ok: boolean;
  readonly reason: string;
  readonly positionM: number;
  readonly velocityMs: number;
  readonly accelerationMs2: number;
  readonly forceN: number;
}

export function isRaycastingAllowed(depthMeters: number): boolean {
  if (!Number.isFinite(depthMeters) || depthMeters < 0) return false;
  return depthMeters >= PERIPERSONAL_BOUNDARY_M;
}

export function stepKelvinVoigt(
  state: {positionM: number; velocityMs: number},
  targetM: number,
  dtSec: number,
  cfg: ViscoelasticConfig
): ManifoldStepResult {
  if (
    !Number.isFinite(state.positionM) ||
    !Number.isFinite(state.velocityMs) ||
    !Number.isFinite(targetM) ||
    !Number.isFinite(dtSec) ||
    dtSec <= 0 ||
    cfg.stiffnessK <= 0 ||
    cfg.dampingC <= 0 ||
    cfg.massKg <= 0
  ) {
    return {
      ok: false,
      reason: 'INVALID_NON_FINITE_OR_BOUNDS',
      positionM: state.positionM,
      velocityMs: state.velocityMs,
      accelerationMs2: 0,
      forceN: 0,
    };
  }

  const clampedTarget = Math.max(-cfg.maxDisplacementM, Math.min(cfg.maxDisplacementM, targetM));
  const displacement = clampedTarget - state.positionM;
  const forceN = cfg.stiffnessK * displacement - cfg.dampingC * state.velocityMs;
  const accelerationMs2 = forceN / cfg.massKg;
  const velocityMs = state.velocityMs + accelerationMs2 * dtSec;
  const positionM = state.positionM + velocityMs * dtSec;

  return {
    ok: true,
    reason: 'STEPPED',
    positionM,
    velocityMs,
    accelerationMs2,
    forceN,
  };
}

/**
 * Computes mean absolute jerk (m/s^3) across a sampled position series.
 */
export function computeMeanAbsJerk(positionsM: readonly number[], dtSec: number): number {
  if (positionsM.length < 4 || dtSec <= 0) return 0;
  const vel: number[] = [];
  for (let i = 1; i < positionsM.length; i += 1) {
    vel.push((positionsM[i] - positionsM[i - 1]) / dtSec);
  }
  const acc: number[] = [];
  for (let i = 1; i < vel.length; i += 1) {
    acc.push((vel[i] - vel[i - 1]) / dtSec);
  }
  let jerkSum = 0;
  for (let i = 1; i < acc.length; i += 1) {
    jerkSum += Math.abs((acc[i] - acc[i - 1]) / dtSec);
  }
  return jerkSum / (acc.length - 1);
}
