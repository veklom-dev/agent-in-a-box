/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * VEKLOM "Spinal Cord" Architecture (backend-only — zero UI changes to box.veklom.com):
 * 1. Efference Copy (Corollary Discharge, 1950): predict expected window & shift; startle-halt on mismatch.
 * 2. Myelination (Saltatory Conduction): promote verified pathways to 0-LLM replay; demyelinate on hijack.
 * 3. Subsumption Architecture (Brooks, 1986): fast reflex layer unconditionally suppresses LLM proposals.
 * 4. Hopfield Kinetic Proofreading (1974): two-stage TOC + TOU verification squaring down swap escapes.
 */

import {evaluateSurfaceSelectionGate} from './paradigmProof';

export interface EfferenceCopy {
  readonly actionId: string;
  readonly expectedWindowId: string;
  readonly expectedDx: number;
  readonly expectedDy: number;
  readonly maxShiftTolerancePx: number;
}

export interface ActualSensoryInput {
  readonly liveWindowId: string | null;
  readonly observedDx: number;
  readonly observedDy: number;
  readonly x: number;
  readonly y: number;
}

export interface EfferenceVerdict {
  readonly status: 'CANCELLED_AS_PREDICTED' | 'STARTLE_REFLEX_423' | 'SENSORY_MISSING_403';
  readonly allowed: boolean;
  readonly httpStatus: 200 | 403 | 423;
  readonly shiftErrorPx: number;
  readonly reason: string;
}

export function verifyEfferenceCopy(
  copy: EfferenceCopy,
  actual: ActualSensoryInput
): EfferenceVerdict {
  const surface = evaluateSurfaceSelectionGate({
    snapshotWindowId: copy.expectedWindowId,
    liveCompositorWindowId: actual.liveWindowId,
    x: actual.x,
    y: actual.y,
  });

  const shiftErrorPx = Math.hypot(
    actual.observedDx - copy.expectedDx,
    actual.observedDy - copy.expectedDy
  );

  if (surface.httpStatus === 403) {
    return {
      status: 'SENSORY_MISSING_403',
      allowed: false,
      httpStatus: 403,
      shiftErrorPx,
      reason: surface.reason,
    };
  }

  if (surface.httpStatus === 423) {
    return {
      status: 'STARTLE_REFLEX_423',
      allowed: false,
      httpStatus: 423,
      shiftErrorPx,
      reason: surface.reason,
    };
  }

  if (shiftErrorPx > copy.maxShiftTolerancePx) {
    return {
      status: 'STARTLE_REFLEX_423',
      allowed: false,
      httpStatus: 423,
      shiftErrorPx,
      reason: `Efference shift mismatch: error=${shiftErrorPx.toFixed(2)}px > tolerance=${copy.maxShiftTolerancePx}px.`,
    };
  }

  return {
    status: 'CANCELLED_AS_PREDICTED',
    allowed: true,
    httpStatus: 200,
    shiftErrorPx,
    reason: 'Sensory outcome matched efference copy within tolerance.',
  };
}

// ─── 2. Myelination (Promote on Repeated Proof, Demyelinate on Hijack) ────────

export interface PathwayState {
  readonly key: string;
  readonly myelinated: boolean;
  readonly consecutiveCleanRuns: number;
  readonly demyelinations: number;
}

export class MyelinatedPathwayCache {
  private readonly promoteAfter: number;
  private readonly paths = new Map<string, PathwayState>();

  constructor(promoteAfter = 2) {
    this.promoteAfter = promoteAfter;
  }

  record(
    key: string,
    efference: EfferenceVerdict
  ): {state: PathwayState; llmCalls: 0 | 1; tokensUsed: number} {
    const prev = this.paths.get(key) ?? {
      key,
      myelinated: false,
      consecutiveCleanRuns: 0,
      demyelinations: 0,
    };

    if (!efference.allowed) {
      // Hijack or missing witness immediately demyelinates the pathway!
      const next: PathwayState = {
        key,
        myelinated: false,
        consecutiveCleanRuns: 0,
        demyelinations: prev.myelinated ? prev.demyelinations + 1 : prev.demyelinations,
      };
      this.paths.set(key, next);
      return {state: next, llmCalls: 0, tokensUsed: 0};
    }

    const clean = prev.consecutiveCleanRuns + 1;
    const wasMyelinated = prev.myelinated;
    const nowMyelinated = wasMyelinated || clean >= this.promoteAfter;
    const next: PathwayState = {
      key,
      myelinated: nowMyelinated,
      consecutiveCleanRuns: clean,
      demyelinations: prev.demyelinations,
    };
    this.paths.set(key, next);
    return {
      state: next,
      llmCalls: wasMyelinated ? 0 : 1,
      tokensUsed: wasMyelinated ? 0 : 1,
    };
  }

  get(key: string): PathwayState | undefined {
    return this.paths.get(key);
  }
}

// ─── 3. Subsumption Reflex Arbitration (Brooks, 1986) ─────────────────────────

export function subsumptionArbitrate(params: {
  llmProposedAction: 'ALLOW' | 'CLICK' | 'NAVIGATE';
  eStopActive: boolean;
  efference: EfferenceVerdict;
}): {finalAction: 'EXECUTE' | 'SUPPRESSED'; winner: 'reflex' | 'llm'; httpStatus: 200 | 403 | 423} {
  if (params.eStopActive) {
    return {finalAction: 'SUPPRESSED', winner: 'reflex', httpStatus: 423};
  }
  if (!params.efference.allowed) {
    return {
      finalAction: 'SUPPRESSED',
      winner: 'reflex',
      httpStatus: params.efference.httpStatus,
    };
  }
  return {finalAction: 'EXECUTE', winner: 'llm', httpStatus: 200};
}

// ─── 4. Hopfield Kinetic Proofreading (Two-Stage TOC + TOU) ──────────────────

export function kineticProofreadAction(params: {
  copy: EfferenceCopy;
  tocSensory: ActualSensoryInput;
  touSensory: ActualSensoryInput;
}): {
  committed: boolean;
  stageBlocked: null | 'TOC' | 'TOU';
  httpStatus: 200 | 403 | 423;
  toc: EfferenceVerdict;
  tou: EfferenceVerdict | null;
} {
  const toc = verifyEfferenceCopy(params.copy, params.tocSensory);
  if (!toc.allowed) {
    return {committed: false, stageBlocked: 'TOC', httpStatus: toc.httpStatus, toc, tou: null};
  }
  const tou = verifyEfferenceCopy(params.copy, params.touSensory);
  if (!tou.allowed) {
    return {committed: false, stageBlocked: 'TOU', httpStatus: tou.httpStatus, toc, tou};
  }
  return {committed: true, stageBlocked: null, httpStatus: 200, toc, tou};
}
