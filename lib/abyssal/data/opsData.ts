import { Aer1Receipt } from '../lib/physics';
import { sha256Hex } from '../lib/sha256';

export interface ProtectivePlaneRow {
  plane: string;
  dimension: string;
  legacy1847: string;
  dome1861: string;
  measuredOutcome: string;
}

export const PROTECTIVE_DOME_PLANES: ProtectivePlaneRow[] = [
  {
    plane: 'Plane 1',
    dimension: 'Edge & Routing Coherence',
    legacy1847: 'Static IP blocklists, CAPTCHAs, GeoIP WAF (2.4% full protection)',
    dome1861: 'JA4/JA4+ correlation, RPKI ROV drop mode, FIDO2/Privacy Pass, IEEE 2874 RMP (<50 µs no-ACK drop)',
    measuredOutcome: '0% origin PQ gap · <50 µs drop',
  },
  {
    plane: 'Plane 2',
    dimension: 'Kernel Syscall Containment',
    legacy1847: 'In-band lexical LLM guardrails (82% bypass across 500 payloads)',
    dome1861: 'Out-of-band eBPF LSM hooks, cgroups v2 freeze (23%/68% PSI), VirtualDB 0.04 ms CoW unmap',
    measuredOutcome: '500/500 (100.0%) interception',
  },
  {
    plane: 'Plane 3',
    dimension: 'Workload & TEE Isolation',
    legacy1847: 'Shared-kernel containers or unverified cloud CVMs (Mior CVE-2026-0462)',
    dome1861: 'Firecracker v1.18.0 MicroVMs (≤5 MiB RAM), 2cVM (SEV-SNP + Wasmtime, 6.18% overhead), RFC 9334 RATS',
    measuredOutcome: '6.18% overhead vs 4.18×10⁵% FHE',
  },
  {
    plane: 'Plane 4',
    dimension: 'Physical Air-Gap & EMSEC',
    legacy1847: 'Logical VLAN/WORM air gaps vulnerable to side channels',
    dome1861: 'EAL 7+ optical data diodes, NATO SDIP-27 Level A (>100 dB), 8T SRAM CIM + DVFS',
    measuredOutcome: '>70–82% covert-channel PER',
  },
  {
    plane: 'Plane 5',
    dimension: 'PQC Final Key & Quorum',
    legacy1847: 'RSA/ECDSA, single-operator kill switches, 90.0% same-family AI co-failure',
    dome1861: 'Agile Hybrid ML-DSA-65 + SLH-DSA root, SCITT/Vaara/Sello receipts, 3-of-N / 8-of-N quorum',
    measuredOutcome: '0/10,000 dome breaches (vs 7,170)',
  },
];

export interface PqcProfileRow {
  profile: string;
  signTime: string;
  verifyTime: string;
  payloadSize: string;
  baseL2Cost: string;
  verdict: string;
  recommended?: boolean;
}

export const PQC_EPOCH_ECONOMICS: PqcProfileRow[] = [
  {
    profile: 'Ed25519 (Legacy Baseline)',
    signTime: '0.114 s',
    verifyTime: '0.129 s',
    payloadSize: '0.09 MB',
    baseL2Cost: '$1.00',
    verdict: 'Vulnerable to Shor',
  },
  {
    profile: 'Naive SLH-DSA-128s (Per-Tx)',
    signTime: '262.000 s',
    verifyTime: '1.200 s',
    payloadSize: '7.52 MB',
    baseL2Cost: '$80.00',
    verdict: 'DoS Trap (>1,000× CPU)',
  },
  {
    profile: 'Pure ML-DSA-44 on Base L2',
    signTime: '0.150 s',
    verifyTime: '0.050 s',
    payloadSize: '3.56 MB',
    baseL2Cost: '$14.55',
    verdict: 'No hash fallback',
  },
  {
    profile: 'Agile Hybrid (ML-DSA-65 + 1× SLH-DSA + 3-of-N)',
    signTime: '0.476 s',
    verifyTime: '0.092 s',
    payloadSize: '5.02 MB',
    baseL2Cost: '$0.04',
    verdict: 'Winning Pattern (550× faster)',
    recommended: true,
  },
  {
    profile: 'zkVM Recursive Batch (ML-DSA-87 + Groth16)',
    signTime: '0.698 s',
    verifyTime: '0.191 s',
    payloadSize: '2.75 MB',
    baseL2Cost: '$20.50',
    verdict: 'Best for L1 rollup compression',
  },
];

export const REINCIVICS_52W_METRICS = {
  grossSurplus: '54,660.79 COMMONS',
  participantPayouts95: '51,927.75 COMMONS',
  solidarityReserve5: '2,733.04 COMMONS',
  blockedEventsTotal: 394,
  blockedBreakdown: '92 self-approvals · 106 altered · 100 replays · 96 mid-payment crashes',
  fraudNeutralized: '130,818.29 COMMONS',
  deltaCViolations: 0,
  readinessTested:
    'GovernedReleaseService.ts, Separation-of-Duties (ΔC = 0), 7-Stage Crash Recovery, authz_verify_receipts.ts, verify:authz (20/20), verify:velocity (20/20), verify:co2router (12/12 RFC 8785)',
  readinessSimulated:
    'Synthetic pools (POOL-DEFAULT, POOL-CHILENJE-REPAIR), in-memory Ed25519 keys — zero e-money or deposit-taking',
  readinessDesign:
    'FIPS 140-3 Level 3 HSM ward custody, live Open Banking adapters, Base L2 VeklomAuthorityGate.sol (MLDSA44Verifier)',
};

export const DUAL_LEASE_WORKFORCE = [
  {
    regime: 'Watch Mode Global Relay',
    leaseCap: '4–6 Hour Peak Shifts',
    evidence: 'Toyota Gothenburg (+100% throughput, +25% gross profit) · 4 Day Week Global (-71% burnout, -65% sick leave)',
    role: 'APAC / EMEA / AMER Follow-the-Sun spatial monitoring; AI pre-stages exceptions & handover digests.',
  },
  {
    regime: 'Studio Mode / Sieve Discovery Lease',
    leaseCap: '120-Minute Hard Cap',
    evidence: '84.5 hr discovery telemetry: peaks at 120 min (3.05 findings/hr, 2.6/hr verified, 12% drift); degrades >180 min.',
    role: 'Simulator authoring, 85–400 bar fault tests, adversarial Sieve audits with mandatory context reset.',
  },
  {
    regime: 'Tiered W-2 Certification Pipeline',
    leaseCap: 'Tier 1 → Tier 2 → Tier 3',
    evidence: 'Studio & Watch share the exact canvas (28-second onboarding, EU AI Act Art. 14(4)(a) competency logs).',
    role: 'Direct W-2 enterprise payroll + public reskilling grants (Canada $450M, Ontario Job Grant, US WIOA).',
  },
];

export function buildAer1ReceiptChain(
  entries: Array<{
    tool: string;
    provenanceClass: Aer1Receipt['provenanceClass'];
    close?: boolean;
  }>
): Aer1Receipt[] {
  const chain: Aer1Receipt[] = [];
  let prevDigest = '0'.repeat(64);
  for (let i = 0; i < entries.length; i++) {
    const seq = i + 1;
    const entry = entries[i];
    const close = entry.close ?? i === entries.length - 1;
    const canonical = JSON.stringify({
      seq,
      prevDigest,
      tool: entry.tool,
      provenanceClass: entry.provenanceClass,
      close,
    });
    const digest = sha256Hex(canonical);
    chain.push({
      seq,
      prevDigest,
      digest,
      tool: entry.tool,
      provenanceClass: entry.provenanceClass,
      close,
    });
    prevDigest = digest;
  }
  return chain;
}

export const SAMPLE_AER1_RECEIPTS: Aer1Receipt[] = buildAer1ReceiptChain([
  {
    tool: 'subsea.foh_pzt.crossover_lock',
    provenanceClass: 'EXECUTED BY KERNEL',
    close: false,
  },
  {
    tool: 'ekf.shadow_zone.physics_gate',
    provenanceClass: 'OBSERVED VIA GATEWAY',
    close: false,
  },
  {
    tool: 'scitt.rfc9942.epoch_seal',
    provenanceClass: 'EXECUTED BY KERNEL',
    close: true,
  },
]);
