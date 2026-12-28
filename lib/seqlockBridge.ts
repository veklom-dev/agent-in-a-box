/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Hardware-aligned 64-byte cache-line Seqlock Double-Buffer (Veklom v5 Section 2.1).
 *
 * Memory layout (192 bytes total, 3 contiguous 64-byte cache lines):
 *   Offset 0x00 (64 B): Control cache line
 *     - Int32[0] = monotonic sequence counter S (even = stable, odd = writer active)
 *     - Int32[1] = active slot index (0 or 1)
 *     - Bytes 8..63 = zero padding to isolate S on its own cache line (zero false-sharing)
 *   Offset 0x40 (64 B): Slot 0 telemetry frame
 *     - BigInt64[0] (8 B) = monotonic timestampNs (> 2^53 safe, zero IEEE-754 truncation)
 *     - Float64[1..7] (56 B) = [fps, frameMs, heapUsedMb, rssMb, eventLoopLagMs, systemEpoch, packetCount]
 *   Offset 0x80 (64 B): Slot 1 telemetry frame (identical 64-byte layout)
 */

export const SEQLOCK_CACHE_LINE_BYTES = 64;
export const SEQLOCK_SLOT0_OFFSET = 64;
export const SEQLOCK_SLOT1_OFFSET = 128;
export const SEQLOCK_TOTAL_BYTES = 192;

export interface SeqlockTelemetryFrame {
  timestampNs: bigint;
  fps: number;
  frameMs: number;
  heapUsedMb: number;
  rssMb: number;
  eventLoopLagMs: number;
  systemEpoch: number;
  packetCount: number;
}

export interface SeqlockReadResult {
  ok: boolean;
  retries: number;
  sequence: number;
  slotIndex: 0 | 1;
  frame: SeqlockTelemetryFrame;
}

export class SeqlockTelemetryBridge {
  readonly buffer: SharedArrayBuffer | ArrayBuffer;
  readonly isSharedMemory: boolean;
  private readonly ctrl: Int32Array;
  private readonly slotBigInt: [BigInt64Array, BigInt64Array];
  private readonly slotFloat: [Float64Array, Float64Array];
  private writeCount = 0;

  constructor(existingBuffer?: SharedArrayBuffer | ArrayBuffer) {
    if (existingBuffer) {
      if (existingBuffer.byteLength < SEQLOCK_TOTAL_BYTES) {
        throw new Error(
          `Seqlock buffer must be at least ${SEQLOCK_TOTAL_BYTES} bytes (64-byte aligned).`,
        );
      }
      this.buffer = existingBuffer;
      this.isSharedMemory =
        typeof SharedArrayBuffer !== 'undefined' &&
        existingBuffer instanceof SharedArrayBuffer;
    } else if (
      typeof SharedArrayBuffer !== 'undefined' &&
      (typeof globalThis.crossOriginIsolated === 'undefined' ||
        globalThis.crossOriginIsolated === true)
    ) {
      this.buffer = new SharedArrayBuffer(SEQLOCK_TOTAL_BYTES);
      this.isSharedMemory = true;
    } else {
      this.buffer = new ArrayBuffer(SEQLOCK_TOTAL_BYTES);
      this.isSharedMemory = false;
    }

    this.ctrl = new Int32Array(this.buffer, 0, 16);
    this.slotBigInt = [
      new BigInt64Array(this.buffer, SEQLOCK_SLOT0_OFFSET, 1),
      new BigInt64Array(this.buffer, SEQLOCK_SLOT1_OFFSET, 1),
    ];
    this.slotFloat = [
      new Float64Array(this.buffer, SEQLOCK_SLOT0_OFFSET, 8),
      new Float64Array(this.buffer, SEQLOCK_SLOT1_OFFSET, 8),
    ];
  }

  private loadInt32(index: number): number {
    return this.isSharedMemory
      ? Atomics.load(this.ctrl, index)
      : this.ctrl[index];
  }

  private storeInt32(index: number, value: number): void {
    if (this.isSharedMemory) {
      Atomics.store(this.ctrl, index, value);
    } else {
      this.ctrl[index] = value;
    }
  }

  /**
   * Lock-free Seqlock producer write:
   *  1. Advances S from 2k -> 2k+1 (odd = writer active)
   *  2. Writes whole frame into inactive double-buffer slot
   *  3. Publishes slot index and advances S to 2k+2 (even = stable)
   */
  publish(frame: SeqlockTelemetryFrame): number {
    const prevSeq = this.loadInt32(0);
    const oddSeq = (prevSeq & ~1) + 1;
    this.storeInt32(0, oddSeq);

    const writeSlot: 0 | 1 = (this.writeCount & 1) === 0 ? 0 : 1;
    this.slotBigInt[writeSlot][0] = frame.timestampNs;
    const f = this.slotFloat[writeSlot];
    f[1] = Number.isFinite(frame.fps) ? frame.fps : 0;
    f[2] = Number.isFinite(frame.frameMs) ? frame.frameMs : 0;
    f[3] = Number.isFinite(frame.heapUsedMb) ? frame.heapUsedMb : 0;
    f[4] = Number.isFinite(frame.rssMb) ? frame.rssMb : 0;
    f[5] = Number.isFinite(frame.eventLoopLagMs) ? frame.eventLoopLagMs : 0;
    f[6] = Number.isFinite(frame.systemEpoch) ? frame.systemEpoch : 0;
    f[7] = Number.isFinite(frame.packetCount) ? frame.packetCount : 0;

    this.storeInt32(1, writeSlot);
    const evenSeq = oddSeq + 1;
    this.storeInt32(0, evenSeq);
    this.writeCount += 1;
    return evenSeq;
  }

  /**
   * Lock-free optimistic Seqlock consumer read:
   * Retries if sequence S is odd or mutated mid-copy, guaranteeing zero torn frames.
   */
  readLatest(maxRetries = 16): SeqlockReadResult {
    let retries = 0;
    while (retries <= maxRetries) {
      const s1 = this.loadInt32(0);
      if ((s1 & 1) !== 0) {
        retries += 1;
        continue;
      }
      const slotIndex: 0 | 1 = this.loadInt32(1) === 1 ? 1 : 0;
      const ts = this.slotBigInt[slotIndex][0];
      const f = this.slotFloat[slotIndex];
      const frame: SeqlockTelemetryFrame = {
        timestampNs: ts,
        fps: f[1],
        frameMs: f[2],
        heapUsedMb: f[3],
        rssMb: f[4],
        eventLoopLagMs: f[5],
        systemEpoch: f[6],
        packetCount: f[7],
      };
      const s2 = this.loadInt32(0);
      if (s1 === s2) {
        return {
          ok: true,
          retries,
          sequence: s2,
          slotIndex,
          frame,
        };
      }
      retries += 1;
    }

    return {
      ok: false,
      retries,
      sequence: this.loadInt32(0),
      slotIndex: 0,
      frame: {
        timestampNs: 0n,
        fps: 0,
        frameMs: 0,
        heapUsedMb: 0,
        rssMb: 0,
        eventLoopLagMs: 0,
        systemEpoch: 0,
        packetCount: 0,
      },
    };
  }

  getStats(): {
    byteLength: number;
    cacheLineBytes: number;
    isSharedMemory: boolean;
    sequence: number;
    writes: number;
  } {
    return {
      byteLength: this.buffer.byteLength,
      cacheLineBytes: SEQLOCK_CACHE_LINE_BYTES,
      isSharedMemory: this.isSharedMemory,
      sequence: this.loadInt32(0),
      writes: this.writeCount,
    };
  }
}
