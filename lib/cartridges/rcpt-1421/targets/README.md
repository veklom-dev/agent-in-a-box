# RCPT-1421 Multi-Platform Target Adapters

Every folder below is a **pickable, thin gap-filler** around the exact same compiled core (`../guard.ts` + `../shadowJudge.ts`).
No platform duplicates rule logic, so `parityHash` and `lutDigest` stay identical everywhere.

```text
lib/cartridges/rcpt-1421/
├── guard.ts              # Shared Uint8Array[8] LUT core (48B, branchless)
├── shadowJudge.ts        # Shared shadow-mode comparator
├── falsifier.test.ts     # Core pass/fail falsifier gate
└── targets/
    ├── windows/adapter.ts  # Job Objects (64 MB) + ETW event + TPM 2.0 slot
    ├── linux/adapter.ts    # cgroup v2 (64 MB) + journald + seccomp/eBPF profile
    ├── azure/adapter.ts    # Microsoft Sentinel DCR record (VeklomGovernanceAudit_CL)
    ├── gcp/adapter.ts      # Cloud Logging JSON pinned to northamerica-northeast1
    └── targets.test.ts     # Cross-target parity & drift verification
```

| Target | Dormant Native API Used | Gap Filled by RCPT-1421 |
| :--- | :--- | :--- |
| **Windows** | Job Objects, ETW, CNG/TPM 2.0 | Deterministic `violationBitmask` policy gate before agent retries/actions |
| **Linux** | cgroup v2, seccomp/eBPF, journald | Same `parityHash` + multi-breach bitmask without prose drift |
| **Azure** | Azure Monitor DCR / Microsoft Sentinel | Ready-to-ingest `VeklomGovernanceAudit_CL` audit row |
| **GCP** | Cloud Logging (`northamerica-northeast1`) | Regional structured verdict with drift flag |
