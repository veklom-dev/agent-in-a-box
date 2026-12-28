/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {analyzeSketchPerformance, applySafeOptimizations} from './sketchOptimizer';

export interface ImageAttachment {
  id: string;
  name: string;
  mimeType: string;
  dataUrl: string;
  base64Data: string;
}

export interface AutoOptimizationOutcome {
  code: string;
  appliedTransforms: string[];
  needsStructuralRefinement: boolean;
  refinementReasons: string[];
}

/**
 * Deterministically optimizes p5.js sketch code behind the scenes without requiring
 * any manual user configuration.
 *
 * 1. Ensures `p5.disableFriendlyErrors = true;` is set.
 * 2. Strips per-frame `console.log()` / `print()` calls inside `draw()`.
 * 3. Adds `pixelDensity(1);` inside `setup()` for pixel-buffer (`loadPixels`) sketches
 *    to avoid 4x-9x high-DPI fill-rate penalties automatically.
 * 4. Flags structural bottlenecks (unpartitioned O(n^2) loops, `.copy()` allocations in loops,
 *    or asset loading in `draw()`) so the silent post-generation pass can refactor them.
 */
export function optimizeSketchAutomatically(rawCode: string): AutoOptimizationOutcome {
  if (!rawCode || !rawCode.trim()) {
    return {
      code: rawCode,
      appliedTransforms: [],
      needsStructuralRefinement: false,
      refinementReasons: [],
    };
  }

  const safe = applySafeOptimizations(rawCode);
  let code = safe.code;
  const appliedTransforms = [...safe.changes];

  // If the sketch manipulates raw pixels and doesn't already configure pixelDensity,
  // automatically enforce pixelDensity(1) inside setup() for deterministic 4x+ speedup on Retina displays.
  const usesPixelBuffer = /\bloadPixels\s*\(\s*\)/.test(code);
  const setsPixelDensity = /\bpixelDensity\s*\(/.test(code);
  if (usesPixelBuffer && !setsPixelDensity) {
    const setupRe = /(function\s+setup\s*\([^)]*\)\s*\{)/;
    if (setupRe.test(code)) {
      code = code.replace(setupRe, '$1\n  pixelDensity(1);');
      appliedTransforms.push('Set pixelDensity(1) in setup() for pixel-buffer performance');
    }
  }

  // Analyze remaining structural bottlenecks
  const analysis = analyzeSketchPerformance(code);
  const highImpact = analysis.diagnostics.filter((d) => d.severity === 'high');

  return {
    code,
    appliedTransforms,
    needsStructuralRefinement: highImpact.length > 0,
    refinementReasons: highImpact.map(
      (d) => `${d.title} (${d.category}): ${d.recommendation}`,
    ),
  };
}

/**
 * Extracts raw base64 payload and MIME type from a browser Data URL.
 */
export function parseImageDataUrl(
  dataUrl: string,
  fallbackMime = 'image/png',
): {mimeType: string; base64Data: string} | null {
  const match = /^data:([^;,]+);base64,(.+)$/i.exec(dataUrl.trim());
  if (!match) return null;
  const mimeType = match[1] || fallbackMime;
  if (!mimeType.startsWith('image/')) return null;
  return {
    mimeType,
    base64Data: match[2],
  };
}

/**
 * Builds the multipart message payload for the Gemini proxy (text + optional attached images).
 */
export function buildMultimodalMessageParts(
  text: string,
  images: ImageAttachment[],
): Array<{text: string} | {inlineData: {mimeType: string; data: string}}> {
  const parts: Array<{text: string} | {inlineData: {mimeType: string; data: string}}> = [];

  for (const img of images) {
    if (img.base64Data && img.mimeType.startsWith('image/')) {
      parts.push({
        inlineData: {
          mimeType: img.mimeType,
          data: img.base64Data,
        },
      });
    }
  }

  const trimmed = text.trim();
  if (trimmed.length > 0) {
    parts.push({text: trimmed});
  } else if (images.length > 0) {
    parts.push({
      text: 'Create an interactive, high-performance p5.js sketch inspired by or directly incorporating the attached image(s).',
    });
  }

  return parts;
}
