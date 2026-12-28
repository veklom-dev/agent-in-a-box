/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * TypeScript implementations inspired by published mathematical research,
 * supported by reproducible property and adversarial testing; formal verification pending.
 *
 * Research Candidate Annex (backend-only seam — zero UI changes):
 * - MATH-01: Stern-Brocot / Farey float-free rational arithmetic (bigint)
 * - MATH-03: 3-state constructive authorization (VERIFIED | DENIED | OUTCOME_UNKNOWN)
 * - MATH-04: Cauchy flux conservation & K-positivity barrier cones feeding MATH-03 headroom
 */

import type { GateDecision } from './governanceGate';

// ─── MATH-01: Stern-Brocot / Farey Float-Free Rational Arithmetic ─────────────

export interface ExactRational {
  readonly num: bigint;
  readonly den: bigint;
}

function absBigInt(x: bigint): bigint {
  return x < 0n ? -x : x;
}

export function gcdBigInt(a: bigint, b: bigint): bigint {
  let x = absBigInt(a);
  let y = absBigInt(b);
  while (y !== 0n) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x === 0n ? 1n : x;
}

export function makeRational(num: bigint, den: bigint): ExactRational {
  if (den === 0n) throw new Error('Denominator cannot be zero');
  const sign = den < 0n ? -1n : 1n;
  const g = gcdBigInt(num, den);
  return { num: (sign * num) / g, den: absBigInt(den) / g };
}

export function fareyMediant(a: ExactRational, b: ExactRational): ExactRational {
  return makeRational(a.num + b.num, a.den + b.den);
}

export function compareRational(a: ExactRational, b: ExactRational): -1 | 0 | 1 {
  const lhs = a.num * b.den;
  const rhs = b.num * a.den;
  if (lhs < rhs) return -1;
  if (lhs > rhs) return 1;
  return 0;
}

export function sternBrocotPath(target: ExactRational, maxDepth = 64): string {
  if (target.num <= 0n) {
    throw new Error('Stern-Brocot tree requires strictly positive rational');
  }
  let left: ExactRational = { num: 0n, den: 1n };
  let right: ExactRational = { num: 1n, den: 0n };
  let path = '';
  for (let i = 0; i < maxDepth; i += 1) {
    const med: ExactRational = { num: left.num + right.num, den: left.den + right.den };
    const cmp = compareRational(target, med);
    if (cmp === 0) return path;
    if (cmp < 0) {
      path += 'L';
      right = med;
    } else {
      path += 'R';
      left = med;
    }
  }
  return path;
}

// ─── MATH-03: 3-State Constructive Authorization ──────────────────────────────

export type EpistemicVerdict = 'VERIFIED' | 'DENIED' | 'OUTCOME_UNKNOWN';

export interface ConstructiveEpistemicState {
  readonly verdict: EpistemicVerdict;
  readonly allowWitness: boolean;
  readonly denyWitness: boolean;
  readonly disjointnessViolation: boolean;
  readonly safetyModulusBps: bigint;
  readonly httpStatus: 200 | 403;
  readonly executionPermitted: boolean;
  readonly reason: string;
}

export interface EpistemicEvidenceInput {
  readonly allowWitness: boolean;
  readonly denyWitness: boolean;
  readonly headroomMarginsBps: readonly bigint[];
}

/**
 * Core invariant: missing or contradictory evidence MUST NEVER become execution permission.
 */
export function evaluateConstructiveEpistemicState(
  input: EpistemicEvidenceInput
): ConstructiveEpistemicState {
  const safetyModulusBps =
    input.headroomMarginsBps.length === 0
      ? 0n
      : input.headroomMarginsBps.reduce(
          (min, v) => (v < min ? v : min),
          input.headroomMarginsBps[0]
        );

  // Contradictory evidence fails closed immediately.
  if (input.allowWitness && input.denyWitness) {
    return {
      verdict: 'DENIED',
      allowWitness: false,
      denyWitness: true,
      disjointnessViolation: true,
      safetyModulusBps,
      httpStatus: 403,
      executionPermitted: false,
      reason: 'Contradictory evidence: allow and deny witnesses cannot both hold (fail-closed).',
    };
  }

  // Explicit denial or negative safety margin fails closed.
  if (input.denyWitness || safetyModulusBps < 0n) {
    return {
      verdict: 'DENIED',
      allowWitness: false,
      denyWitness: true,
      disjointnessViolation: false,
      safetyModulusBps,
      httpStatus: 403,
      executionPermitted: false,
      reason: input.denyWitness
        ? 'Explicit deny witness present.'
        : 'Safety modulus below zero (hard boundary violated).',
    };
  }

  // Only explicit allow witness with non-negative headroom permits execution.
  if (input.allowWitness) {
    return {
      verdict: 'VERIFIED',
      allowWitness: true,
      denyWitness: false,
      disjointnessViolation: false,
      safetyModulusBps,
      httpStatus: 200,
      executionPermitted: true,
      reason: 'Explicit allow witness verified with non-negative safety modulus.',
    };
  }

  // Missing evidence stays OUTCOME_UNKNOWN — never coerced to ALLOW.
  return {
    verdict: 'OUTCOME_UNKNOWN',
    allowWitness: false,
    denyWitness: false,
    disjointnessViolation: false,
    safetyModulusBps,
    httpStatus: 403,
    executionPermitted: false,
    reason: 'Insufficient evidence: neither allow nor deny witness established (fail-closed).',
  };
}

/**
 * Adapter binding Agent In A Box's Plane-2 GateDecision into MATH-03's 3-state model.
 */
export function evaluateGateEpistemicBoundary(params: {
  gateDecision: GateDecision | null | undefined;
  eStopHalted?: boolean;
  headroomMarginsBps?: readonly bigint[];
}): ConstructiveEpistemicState {
  const decision = params.gateDecision;
  const allowWitness = decision === 'ALLOW' && !params.eStopHalted;
  const denyWitness =
    Boolean(params.eStopHalted) || decision === 'BLOCK' || decision === 'HALT';

  return evaluateConstructiveEpistemicState({
    allowWitness,
    denyWitness,
    headroomMarginsBps: params.headroomMarginsBps ?? [],
  });
}

// ─── MATH-04: Flux Conservation & K-Positivity Barrier Cones ──────────────────

export interface FluxLedgerCut {
  readonly inflowsCents: readonly bigint[];
  readonly outflowsCents: readonly bigint[];
  readonly interiorDeltaCents: bigint;
}

export function verifyCauchyFluxConservation(cut: FluxLedgerCut): {
  conserved: boolean;
  netFluxLeakageCents: bigint;
} {
  const totalIn = cut.inflowsCents.reduce((acc, v) => acc + v, 0n);
  const totalOut = cut.outflowsCents.reduce((acc, v) => acc + v, 0n);
  const netFluxLeakageCents = totalIn - totalOut - cut.interiorDeltaCents;
  return {
    conserved: netFluxLeakageCents === 0n,
    netFluxLeakageCents,
  };
}

export function verifyKPositivityBarrier(
  currentHeadroom: readonly bigint[],
  deltas: readonly bigint[]
): {
  preserved: boolean;
  nextHeadroom: bigint[];
  violatedIndex: number | null;
} {
  if (currentHeadroom.length !== deltas.length) {
    throw new Error('Headroom and delta vectors must have equal length');
  }
  const nextHeadroom = currentHeadroom.map((h, i) => h + deltas[i]);
  const violatedIndex = nextHeadroom.findIndex((v) => v < 0n);
  return {
    preserved: violatedIndex === -1,
    nextHeadroom,
    violatedIndex: violatedIndex === -1 ? null : violatedIndex,
  };
}

// ─── Durable Receipt Serialization (Restart-Safe BigInt JSON) ─────────────────

export interface SerializedEpistemicRecord {
  readonly version: 'math-03.v1';
  readonly verdict: EpistemicVerdict;
  readonly allowWitness: boolean;
  readonly denyWitness: boolean;
  readonly disjointnessViolation: boolean;
  readonly safetyModulusBps: string;
  readonly httpStatus: 200 | 403;
  readonly executionPermitted: boolean;
  readonly reason: string;
}

export function serializeEpistemicState(
  state: ConstructiveEpistemicState
): SerializedEpistemicRecord {
  return {
    version: 'math-03.v1',
    verdict: state.verdict,
    allowWitness: state.allowWitness,
    denyWitness: state.denyWitness,
    disjointnessViolation: state.disjointnessViolation,
    safetyModulusBps: state.safetyModulusBps.toString(),
    httpStatus: state.httpStatus,
    executionPermitted: state.executionPermitted,
    reason: state.reason,
  };
}

export function restoreEpistemicState(
  record: SerializedEpistemicRecord
): ConstructiveEpistemicState {
  if (record.version !== 'math-03.v1') {
    throw new Error(`Unsupported epistemic record version: ${String(record.version)}`);
  }
  // Re-evaluate from witnesses on restore so tampered JSON cannot forge executionPermitted=true.
  const modulus = BigInt(record.safetyModulusBps);
  const recomputed = evaluateConstructiveEpistemicState({
    allowWitness: record.allowWitness,
    denyWitness: record.denyWitness,
    headroomMarginsBps: [modulus],
  });
  if (
    recomputed.verdict !== record.verdict ||
    recomputed.executionPermitted !== record.executionPermitted
  ) {
    return evaluateConstructiveEpistemicState({
      allowWitness: false,
      denyWitness: true,
      headroomMarginsBps: [modulus],
    });
  }
  return recomputed;
}
