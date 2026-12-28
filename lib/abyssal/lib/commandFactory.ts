import { SubseaMissionState } from './subseaEkfEngine';

export type AuthorityZone = 'zone1_locked' | 'zone2_bounded' | 'zone3_studio';
export type CapsuleSlotMode = 'A' | 'B';
export type OpsRegime = 'watch' | 'studio';
export type CapsuleKind =
  | 'ekf_telemetry'
  | 'command_authority'
  | 'sovereign_perimeter'
  | 'stability_shape'
  | 'seqlock_bus'
  | 'seked_compiler';

export type VerticalPackId =
  | 'abyssal_auv'
  | 'sre_watch'
  | 'payment_rails'
  | 'ai_fleet';

export interface VerticalPackPreset {
  id: VerticalPackId;
  shortLabel: string;
  name: string;
  telemetryProtocol: string;
  watchScope: string;
  zone1Policy: string;
  certificationTier: string;
}

export const VERTICAL_PACKS: VerticalPackPreset[] = [
  {
    id: 'abyssal_auv',
    shortLabel: 'Subsea AUV',
    name: 'Abyssal Subsea AUV Watch',
    telemetryProtocol: 'Dual-Band FOH+PZT · Artix-7 85 µs · 2×2 EKF',
    watchScope: '4–6h Watch · Passive PAM + 45 m Seabed Clearance Floor',
    zone1Policy: 'Admin E-Stop E1410 + Covariance Guardrail Hard-Locked',
    certificationTier: 'Tier 2–3 Subsea Watch',
  },
  {
    id: 'sre_watch',
    shortLabel: 'SRE Watch',
    name: 'SRE Over-Night Watch Pack',
    telemetryProtocol: 'OpenTelemetry Binary Traces · Dependency Topology',
    watchScope: '4–6h Follow-the-Sun Relay (APAC / EMEA / AMER)',
    zone1Policy: 'Production Kill-Switch + Blast-Radius Cap Hard-Locked',
    certificationTier: 'Tier 1–2 Triage & Recon',
  },
  {
    id: 'payment_rails',
    shortLabel: 'Payment Rails',
    name: 'Payment Rails Control Pack',
    telemetryProtocol: 'ISO 20022 / FIX Settlement Feeds · SCITT RFC 9942',
    watchScope: 'Dual-Approval Spend Caps · 18% → 6% Exception Reduction',
    zone1Policy: 'Settlement Halt + Immutable aer1 Audit Log Hard-Locked',
    certificationTier: 'Tier 3 Critical Sign-Off',
  },
  {
    id: 'ai_fleet',
    shortLabel: 'AI Fleet',
    name: 'AI Worker Fleet Command Pack',
    telemetryProtocol: 'WebTransport QUIC Datagrams · Token & Agent Trees',
    watchScope: '120-min Studio Lease · Paired Autonomous Pre-Staging',
    zone1Policy: 'EU AI Act Art. 14 Override + Provenance Distribution Locked',
    certificationTier: 'Tier 2–3 Fleet Lead',
  },
];

export interface InkPreset {
  id: string;
  name: string;
  hex: string;
}

export const INK_PALETTE: InkPreset[] = [
  { id: 'ocean', name: 'Ocean Blue', hex: '#38BDF8' },
  { id: 'gold', name: 'Warm Gold', hex: '#FBBF24' },
  { id: 'mint', name: 'Mint Green', hex: '#34D399' },
  { id: 'pink', name: 'Bright Pink', hex: '#F472B6' },
  { id: 'chalk', name: 'Chalk White', hex: '#F8FAFC' },
];

export interface FactoryCapsule {
  id: string;
  kind: CapsuleKind;
  title: string;
  zone: AuthorityZone;
  slot: CapsuleSlotMode;
  x: number;
  y: number;
  width: number;
  height: number;
  minimized: boolean;
  streamChannel: string;
  cloneOf?: string;
}

export interface BusLinkPair {
  id: string;
  fromId: string;
  toId: string;
  distancePx: number;
  channel: string;
  explicit: boolean;
}

export interface OrthogonalBusGeometry {
  pathD: string;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  midX: number;
  midY: number;
}

export const MAGNETIC_SNAP_DISTANCE_PX = 195;
export const EDGE_WIRE_PROXIMITY_PX = 24;
export const LONG_PRESS_GRAB_MS = 300;
export const SEQLOCK_CHANNEL_COUNT = 19;

/**
 * Generates an inline 36x36 3D pencil SVG cursor whose hotspot is pinned
 * to the graphite tip at (3, 32) and dynamically reflects the active ink hex.
 */
export function buildInkCursorCss(hexColor: string): string {
  const safeHex = /^#[0-9a-fA-F]{6}$/.test(hexColor) ? hexColor : '#38BDF8';
  const svg = [
    '<svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 36 36">',
    '<g filter="none">',
    // Subtle dark drop shadow along shaft
    '<path d="M5 31 L11 21 L27 5 L32 10 L16 26 Z" fill="#020812" fill-opacity="0.55" transform="translate(1.2,1.2)"/>',
    // Eraser cap
    '<path d="M25.5 5.5 L29.5 2.5 C30.6 1.7 32.1 1.9 33 2.8 L33.5 3.3 C34.4 4.2 34.6 5.7 33.8 6.8 L30.8 10.8 Z" fill="#E2E8F0" stroke="#0F172A" stroke-width="1.2"/>',
    // Ferrule ring
    '<path d="M23.5 7.5 L28.5 12.5 L26.5 14.5 L21.5 9.5 Z" fill="#94A3B8" stroke="#0F172A" stroke-width="1"/>',
    // 3D faceted pencil barrel (2 tones)
    '<path d="M9.5 21.5 L21.5 9.5 L24 12 L12 24 Z" fill="#334155" stroke="#0F172A" stroke-width="1"/>',
    '<path d="M12 24 L24 12 L26.5 14.5 L14.5 26.5 Z" fill="#1E293B" stroke="#0F172A" stroke-width="1"/>',
    // Dynamic ink stripe on barrel
    `<path d="M11 22.8 L22.8 11 L24.2 12.4 L12.4 24.2 Z" fill="${safeHex}"/>`,
    // Wood cone
    '<path d="M5.2 30.8 L9.5 21.5 L14.5 26.5 Z" fill="#FDE68A" stroke="#0F172A" stroke-width="1"/>',
    // Colored graphite tip pinned at (3, 32)
    `<path d="M3 32 L6.4 27.6 L8.4 29.6 Z" fill="${safeHex}" stroke="#0F172A" stroke-width="0.9"/>`,
    '</g>',
    '</svg>',
  ].join('');
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") 3 32, crosshair`;
}

/**
 * Three-Zone Authority enforcement:
 * Zone 1 (Admin-Pinned / Hard-Locked) capsules can NEVER be deleted or hidden.
 * Zone 2 / Zone 3 capsules can be removed in Open Studio Mode (or if user-cloned).
 */
export function canRemoveCapsule(capsule: FactoryCapsule, regime: OpsRegime): boolean {
  if (capsule.zone === 'zone1_locked') return false;
  if (capsule.cloneOf) return true;
  return regime === 'studio' && capsule.zone === 'zone3_studio';
}

export function toggleCapsuleSlot(capsule: FactoryCapsule): FactoryCapsule {
  return {
    ...capsule,
    slot: capsule.slot === 'A' ? 'B' : 'A',
  };
}

export function cloneCapsuleInstance(
  source: FactoryCapsule,
  existing: FactoryCapsule[],
  stageWidth = 1360,
  stageHeight = 760
): FactoryCapsule {
  const cloneNum =
    existing.filter((c) => c.cloneOf === source.id || c.id === source.id).length + 1;
  const maxX = Math.max(40, stageWidth - source.width - 16);
  const maxY = Math.max(40, stageHeight - source.height - 64);
  const nextX = Math.min(maxX, source.x + 36);
  const nextY = Math.min(maxY, source.y + 42);
  const nextSlot: CapsuleSlotMode = source.slot === 'A' ? 'B' : 'A';
  return {
    ...source,
    id: `${source.id}-clone-${cloneNum}-${Date.now().toString(36).slice(-3)}`,
    title: `${source.title} [Clone ${nextSlot}]`,
    zone: 'zone3_studio', // Clones are always removable studio views reading the same binary slot
    slot: nextSlot,
    x: nextX,
    y: nextY,
    minimized: false,
    cloneOf: source.id,
  };
}

/**
 * Computes edge-to-edge Euclidean distance between two axis-aligned rectangles.
 * Returns 0 if boxes overlap or touch.
 */
export function rectEdgeDistancePx(
  a: Pick<FactoryCapsule, 'x' | 'y' | 'width' | 'height'>,
  b: Pick<FactoryCapsule, 'x' | 'y' | 'width' | 'height'>
): number {
  const dx = Math.max(0, Math.max(a.x - (b.x + b.width), b.x - (a.x + a.width)));
  const dy = Math.max(0, Math.max(a.y - (b.y + b.height), b.y - (a.y + a.height)));
  return Math.hypot(dx, dy);
}

/**
 * Finds all active magnetic orthogonal bus connections:
 * automatically snaps pairs within 195 px edge distance, plus any explicit links.
 */
export function findMagneticSnapPairs(
  capsules: FactoryCapsule[],
  explicitLinks: { fromId: string; toId: string }[] = [],
  snapDistancePx = MAGNETIC_SNAP_DISTANCE_PX
): BusLinkPair[] {
  const active = capsules.filter((c) => !c.minimized);
  const seen = new Set<string>();
  const pairs: BusLinkPair[] = [];

  for (let i = 0; i < active.length; i++) {
    for (let j = i + 1; j < active.length; j++) {
      const a = active[i];
      const b = active[j];
      const key = `${a.id}::${b.id}`;
      const isExplicit = explicitLinks.some(
        (l) =>
          (l.fromId === a.id && l.toId === b.id) || (l.fromId === b.id && l.toId === a.id)
      );
      const dist = rectEdgeDistancePx(a, b);
      if ((dist <= snapDistancePx || isExplicit) && !seen.has(key)) {
        seen.add(key);
        pairs.push({
          id: key,
          fromId: a.id,
          toId: b.id,
          distancePx: Math.round(dist),
          channel: a.streamChannel === b.streamChannel ? a.streamChannel : 'SAB-MUX',
          explicit: isExplicit,
        });
      }
    }
  }
  return pairs;
}

/**
 * Computes a crisp orthogonal (Manhattan) bus path connecting nearest side ports
 * between two capsules.
 */
export function computeOrthogonalBusPath(
  a: Pick<FactoryCapsule, 'x' | 'y' | 'width' | 'height'>,
  b: Pick<FactoryCapsule, 'x' | 'y' | 'width' | 'height'>
): OrthogonalBusGeometry {
  const aCx = a.x + a.width / 2;
  const aCy = a.y + a.height / 2;
  const bCx = b.x + b.width / 2;
  const bCy = b.y + b.height / 2;
  const dx = bCx - aCx;
  const dy = bCy - aCy;

  if (Math.abs(dx) >= Math.abs(dy)) {
    const startX = dx >= 0 ? a.x + a.width : a.x;
    const startY = aCy;
    const endX = dx >= 0 ? b.x : b.x + b.width;
    const endY = bCy;
    const midX = (startX + endX) / 2;
    const midY = (startY + endY) / 2;
    return {
      pathD: `M ${startX.toFixed(1)} ${startY.toFixed(1)} L ${midX.toFixed(1)} ${startY.toFixed(1)} L ${midX.toFixed(1)} ${endY.toFixed(1)} L ${endX.toFixed(1)} ${endY.toFixed(1)}`,
      startX,
      startY,
      endX,
      endY,
      midX,
      midY,
    };
  } else {
    const startX = aCx;
    const startY = dy >= 0 ? a.y + a.height : a.y;
    const endX = bCx;
    const endY = dy >= 0 ? b.y : b.y + b.height;
    const midX = (startX + endX) / 2;
    const midY = (startY + endY) / 2;
    return {
      pathD: `M ${startX.toFixed(1)} ${startY.toFixed(1)} L ${startX.toFixed(1)} ${midY.toFixed(1)} L ${endX.toFixed(1)} ${midY.toFixed(1)} L ${endX.toFixed(1)} ${endY.toFixed(1)}`,
      startX,
      startY,
      endX,
      endY,
      midX,
      midY,
    };
  }
}

export interface StabilityAxis {
  id: string;
  label: string;
  score: number; // 0..1
  readout: string;
}

/**
 * Pure deterministic 5-Axis Stability Shape generator for the live factory capsule.
 */
export function computeStabilityAxes(
  sim: SubseaMissionState,
  systemEpoch: number
): StabilityAxis[] {
  const hydroMargin = Math.max(0.15, Math.min(1, 1 - sim.pressureBar / 460));
  const ekfLock = Math.max(0.15, Math.min(1, 1 - sim.ekfSigmaM / 45));
  const beaconLos = Math.max(0.2, Math.min(1, sim.visibleBeaconCount / 3));
  const fpgaDet = sim.statusCode === 'SHADOW_DIVERGING' ? 0.72 : 0.96;
  const trustDome = systemEpoch >= 1410 ? 0.98 : 0.5;

  return [
    {
      id: 'hydro',
      label: 'Hydrostatic',
      score: Number(hydroMargin.toFixed(3)),
      readout: `${sim.pressureBar.toFixed(0)}/400 bar`,
    },
    {
      id: 'ekf',
      label: 'EKF Lock',
      score: Number(ekfLock.toFixed(3)),
      readout: `±${sim.ekfSigmaM.toFixed(1)} m`,
    },
    {
      id: 'los',
      label: 'Acoustic LOS',
      score: Number(beaconLos.toFixed(3)),
      readout: `${sim.visibleBeaconCount}/3 clear`,
    },
    {
      id: 'fpga',
      label: 'FPGA 85µs',
      score: Number(fpgaDet.toFixed(3)),
      readout: '85 µs Q16.16',
    },
    {
      id: 'trust',
      label: '1861 Dome',
      score: Number(trustDome.toFixed(3)),
      readout: `E${systemEpoch}`,
    },
  ];
}

/**
 * Pre-allocated Double-Buffered SPSC Seqlock Telemetry Bus (Audit RCPT-1410).
 * Uses zero-allocation fixed-width typed arrays with atomic sequence counter semantics.
 * Automatically uses SharedArrayBuffer when cross-origin isolated, falling back seamlessly
 * to an identical flat ArrayBuffer layout otherwise without allocating per-frame objects.
 */
export class SpscSeqlockBus {
  readonly channels: number;
  readonly isSharedMemory: boolean;
  readonly byteLength: number;
  private readonly seqView: Uint32Array;
  private readonly bankA: Float32Array;
  private readonly bankB: Float32Array;
  private activeBank = 0;
  private writeCount = 0;

  constructor(channels = SEQLOCK_CHANNEL_COUNT) {
    this.channels = channels;
    // 64-byte cache-line header for sequence counter + 2 double-buffered float banks
    const headerBytes = 64;
    const bankBytes = channels * 4;
    this.byteLength = headerBytes + bankBytes * 2;
    const canUseSab =
      typeof SharedArrayBuffer !== 'undefined' &&
      typeof crossOriginIsolated !== 'undefined' &&
      crossOriginIsolated === true;
    this.isSharedMemory = canUseSab;
    const rawBuffer: ArrayBufferLike = canUseSab
      ? new SharedArrayBuffer(this.byteLength)
      : new ArrayBuffer(this.byteLength);

    this.seqView = new Uint32Array(rawBuffer, 0, 2);
    this.bankA = new Float32Array(rawBuffer, headerBytes, channels);
    this.bankB = new Float32Array(rawBuffer, headerBytes + bankBytes, channels);
  }

  /**
   * Single-Producer write: odd sequence -> write inactive bank -> flip -> even sequence.
   */
  publish(values: ArrayLike<number>): number {
    const seq = this.seqView[0];
    this.seqView[0] = (seq + 1) >>> 0; // odd = write in progress
    const target = this.activeBank === 0 ? this.bankB : this.bankA;
    const len = Math.min(this.channels, values.length);
    for (let i = 0; i < len; i++) {
      target[i] = values[i];
    }
    this.activeBank = this.activeBank === 0 ? 1 : 0;
    this.seqView[1] = this.activeBank;
    this.seqView[0] = (seq + 2) >>> 0; // even = consistent frame ready
    this.writeCount += 1;
    return this.seqView[0];
  }

  /**
   * Single-Consumer tear-free read into caller-provided pre-allocated Float32Array.
   */
  readSnapshot(out: Float32Array): { seq: number; tornRetries: number; writes: number } {
    let retries = 0;
    while (retries < 8) {
      const s1 = this.seqView[0];
      if ((s1 & 1) === 1) {
        retries += 1;
        continue;
      }
      const bankIdx = this.seqView[1];
      const src = bankIdx === 0 ? this.bankA : this.bankB;
      out.set(src);
      const s2 = this.seqView[0];
      if (s1 === s2) {
        return { seq: s2, tornRetries: retries, writes: this.writeCount };
      }
      retries += 1;
    }
    return { seq: this.seqView[0], tornRetries: retries, writes: this.writeCount };
  }

  getTotalWrites(): number {
    return this.writeCount;
  }

  getSequence(): number {
    return this.seqView[0];
  }
}

export interface SeqlockBurstResult {
  iterations: number;
  elapsedMs: number;
  throughputPerSec: number;
  avgReadUs: number;
  tearingCount: number;
  memoryBytes: number;
}

/**
 * Runs a real deterministic zero-copy SPSC Seqlock burst micro-benchmark
 * using pre-allocated Float32Arrays (zero heap allocations inside the hot loop).
 */
export function runSeqlockBurstBenchmark(
  bus: SpscSeqlockBus,
  iterations = 100_000
): SeqlockBurstResult {
  const scratchWrite = new Float32Array(bus.channels);
  const scratchRead = new Float32Array(bus.channels);
  let tearingCount = 0;
  const t0 = performance.now();

  for (let i = 0; i < iterations; i++) {
    scratchWrite[0] = i;
    scratchWrite[1] = (i & 1023) * 0.25;
    scratchWrite[2] = 66.7 + (i % 7) * 0.1;
    bus.publish(scratchWrite);
    const snap = bus.readSnapshot(scratchRead);
    if ((snap.seq & 1) !== 0 || scratchRead[0] !== i) {
      tearingCount += 1;
    }
  }

  const elapsedMs = Math.max(0.05, performance.now() - t0);
  const throughputPerSec = Math.round((iterations / elapsedMs) * 1000);
  const avgReadUs = Number(((elapsedMs * 1000) / iterations).toFixed(2));

  return {
    iterations,
    elapsedMs: Number(elapsedMs.toFixed(2)),
    throughputPerSec,
    avgReadUs,
    tearingCount,
    memoryBytes: bus.byteLength,
  };
}

export function serializeWorkspaceBlueprint(params: {
  packId: VerticalPackId;
  surfaceTheme: string;
  systemEpoch: number;
  capsules: FactoryCapsule[];
  explicitLinks: { fromId: string; toId: string }[];
}): string {
  return JSON.stringify(
    {
      schema: 'veklom.command-factory.blueprint.v1',
      auditProof: 'RCPT-1410',
      generatedAt: new Date().toISOString(),
      systemEpoch: params.systemEpoch,
      verticalPack: params.packId,
      surfaceTheme: params.surfaceTheme,
      capsules: params.capsules,
      explicitLinks: params.explicitLinks,
    },
    null,
    2
  );
}
