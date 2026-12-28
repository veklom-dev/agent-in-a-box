# VEKLOM White-Label OEM Licensing, IP Boundaries & Restrictions Lifecycle

## 1. Accurate Intellectual Property & Chain-of-Title Posture
Before any enterprise acquisition, strategic investment, or OEM distribution agreement, VEKLOM distinguishes clearly between proprietary layers and third-party open-source dependencies:

| Layer | Stewardship / License Posture | Verification Requirement |
| :--- | :--- | :--- |
| **VEKLOM Application & Governance Spine** (`lib/governanceGate.ts`, `lib/sekedGovernor.ts`, `lib/mathSlab.ts`, `lib/m2mEconomy.ts`, UI shell, custom cartridges) | Developed as proprietary VEKLOM software | Subject to formal corporate chain-of-title verification, contributor IP assignment review, and clean-room audit prior to M&A or OEM closing. |
| **`p5.min.js` Visual Canvas Runtime** | Third-party open source (**LGPL-2.1**) | Dynamically loaded unmodified; attribution and LGPL-2.1 notice preserved (`preserveP5LgplAttribution: true`). Zero mandatory commercial royalty. |
| **Web / Node / Rust Tooling** (Lit, Express, Vite, Tauri v2, CodeMirror, Highlight.js) | Permissive open source (MIT / Apache-2.0 / BSD) | Tracked via `package.json` / `Cargo.toml` SBOM during dependency-license review. |

## 2. White-Label / OEM Leasing Capabilities
Approved OEM partners can brand VEKLOM via a validated tenant configuration (`packages/client-windows/white-label.config.example.json`, validated live by `POST /api/white-label/validate`):
- Custom `tenantId`, `brandName`, and `accentHex`.
- Choice of default bilingual Canadian locale (`en-CA` or `fr-CA`).
- Choice of default Pocket Knife presentation level (`simple`, `advanced`, or `evidence`).
- Opt-in or opt-out of external telemetry connectors (`allowExternalTelemetry`).

## 3. Non-Waivable Safety & Compliance Restrictions (Hard-Coded)
No White-Label or OEM licensee may disable the following invariants. Attempting to set any of them to `false` causes `POST /api/white-label/validate` (HTTP 422) and `build-windows-exe.ps1` to reject the build fail-closed:
1. **`enforcePlane2Gate: true`** — Deterministic bitwise pre-execution screening cannot be bypassed.
2. **`enforceEpochEStop: true`** — Zone 1 Human E-Stop (`HTTP 423 Locked`) and monotonic Epoch fencing remain active across all execution lanes.
3. **`preserveP5LgplAttribution: true`** — LGPL-2.1 dynamic loading and attribution notice for `p5.min.js` must remain intact.

## 4. Operational & Scope Limits (Honest Disclosures)
- **Executable Math Checks vs. Full Formal Verification**: VEKLOM's 6 math checks validate bounded runtime invariants deterministically—they do not represent a machine-checked formal proof of the entire TypeScript/Node/browser stack.
- **Browser Sandbox Crypto vs. Hardware Attestation**: The web/Node server computes real RFC-8785 canonical JSON digests and SHA-256 hash-linked Vaara receipt chains, while modeling ML-DSA async queue latency. Hardware-backed TPM/HVCI attestation and native FIPS 204 ML-DSA signing belong to the compiled Windows native service layer.
- **Hardware Telemetry Scope**: HWiNFO static snapshots establish hardware presence (e.g., HP ProBook 440 G8 i5-1135G7 / Iris Xe / 28 W TDP) but require live Sensors-Only CSV recording to verify real workload power, thermal throttling, and GPU utilization.
