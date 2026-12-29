/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * RCPT-1429: Two-Tier Merkle-DAG Memory with Permanent-Bit Tagging & O(1) Bloom Filter.
 * Zero UI changes to box.veklom.com. Pure Node.js/TypeScript module.
 *
 * Tier 1 (Permanent Vault): content-addressed SHA-256 nodes with permanent=true — never evicted,
 *   verified on every read so tampered content fails closed.
 * Tier 2 (Transient Whiteboard): bounded decay cache — evicts non-permanent entries past maxAgeMs
 *   or when capacity is exceeded.
 */

import crypto from 'node:crypto';

export interface MemoryEntry {
  readonly id: string;
  readonly hash: string;
  readonly parentHash: string | null;
  readonly content: string;
  readonly permanent: boolean;
  readonly createdAtMs: number;
}

function sha256Hex(input: string): string {
  return crypto.createHash('sha256').update(input, 'utf8').digest('hex');
}

export class FixedDepthBloomFilter {
  private readonly bits: Uint8Array;
  private readonly bitSize: number;

  constructor(bitSize = 8192) {
    this.bitSize = bitSize;
    this.bits = new Uint8Array(Math.ceil(bitSize / 8));
  }

  private indexes(key: string): [number, number, number] {
    const h = crypto.createHash('sha256').update(key, 'utf8').digest();
    const i1 = h.readUInt32BE(0) % this.bitSize;
    const i2 = h.readUInt32BE(4) % this.bitSize;
    const i3 = h.readUInt32BE(8) % this.bitSize;
    return [i1, i2, i3];
  }

  add(key: string): void {
    for (const idx of this.indexes(key)) {
      this.bits[idx >> 3] |= 1 << (idx & 7);
    }
  }

  mightContain(key: string): boolean {
    for (const idx of this.indexes(key)) {
      if ((this.bits[idx >> 3] & (1 << (idx & 7))) === 0) return false;
    }
    return true;
  }
}

export class TwoTierMerkleMemory {
  private readonly permanentVault = new Map<string, MemoryEntry>();
  private readonly transientCache = new Map<string, MemoryEntry>();
  private readonly bloom: FixedDepthBloomFilter;
  private readonly maxTransientEntries: number;
  private readonly maxTransientAgeMs: number;
  private headHash: string | null = null;
  private decayedCount = 0;

  constructor(options: {maxTransientEntries?: number; maxTransientAgeMs?: number; bloomBits?: number} = {}) {
    this.maxTransientEntries = options.maxTransientEntries ?? 128;
    this.maxTransientAgeMs = options.maxTransientAgeMs ?? 365 * 24 * 60 * 60 * 1000;
    this.bloom = new FixedDepthBloomFilter(options.bloomBits ?? 8192);
  }

  put(params: {id: string; content: string; permanent: boolean; nowMs?: number}): MemoryEntry {
    const nowMs = params.nowMs ?? Date.now();
    const parentHash = this.headHash;
    const hash = sha256Hex(`${parentHash ?? 'GENESIS'}|${params.id}|${params.permanent ? 1 : 0}|${params.content}`);
    const entry: MemoryEntry = {
      id: params.id,
      hash,
      parentHash,
      content: params.content,
      permanent: params.permanent,
      createdAtMs: nowMs,
    };

    if (params.permanent) {
      this.permanentVault.set(params.id, entry);
      this.headHash = hash;
    } else {
      this.transientCache.set(params.id, entry);
      if (this.transientCache.size > this.maxTransientEntries) {
        const oldestKey = this.transientCache.keys().next().value;
        if (oldestKey !== undefined) {
          this.transientCache.delete(oldestKey);
          this.decayedCount += 1;
        }
      }
    }
    this.bloom.add(params.id);
    return entry;
  }

  get(id: string): {found: boolean; entry: MemoryEntry | null; integrityOk: boolean; tier: 'permanent' | 'transient' | null} {
    if (!this.bloom.mightContain(id)) {
      return {found: false, entry: null, integrityOk: true, tier: null};
    }
    const perm = this.permanentVault.get(id);
    if (perm) {
      const expected = sha256Hex(`${perm.parentHash ?? 'GENESIS'}|${perm.id}|1|${perm.content}`);
      if (expected !== perm.hash) {
        return {found: false, entry: null, integrityOk: false, tier: 'permanent'};
      }
      return {found: true, entry: perm, integrityOk: true, tier: 'permanent'};
    }
    const trans = this.transientCache.get(id);
    if (trans) {
      return {found: true, entry: trans, integrityOk: true, tier: 'transient'};
    }
    return {found: false, entry: null, integrityOk: true, tier: null};
  }

  sweepDecay(nowMs: number): number {
    let evicted = 0;
    for (const [id, entry] of this.transientCache.entries()) {
      if (!entry.permanent && nowMs - entry.createdAtMs > this.maxTransientAgeMs) {
        this.transientCache.delete(id);
        evicted += 1;
        this.decayedCount += 1;
      }
    }
    return evicted;
  }

  stats() {
    return {
      permanentCount: this.permanentVault.size,
      transientCount: this.transientCache.size,
      decayedCount: this.decayedCount,
      headHash: this.headHash,
    };
  }
}
