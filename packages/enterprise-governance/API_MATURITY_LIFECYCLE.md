# VEKLOM API Maturity, Stability & Deprecation Lifecycle

Every server endpoint in VEKLOM is classified by operational maturity so enterprise security teams and integrators know exactly what is live today versus what requires environment credentials or native Windows packaging.

## 1. Endpoint Maturity Matrix

| Endpoint | Maturity | Verification Mechanism | Failure Behavior |
| :--- | :--- | :--- | :--- |
| `GET /api/health` | **GA (Live)** | Direct Node/Express status + E-Stop flag | Always returns JSON status |
| `GET /api/demo/five-step-proof` | **GA (Live)** | Executes live Plane-2, Seked FSM, 6 math invariant checks, and unauthorized rejection | Returns per-step PASS/FAIL + canonical bundle digest |
| `POST /api/glassbox/verify` | **GA (Live)** | Deterministic bitwise Guard Spine (`lib/governanceGate.ts`) | Fail-closed `HTTP 403` (policy violation) or `HTTP 423` (E-Stop) |
| `GET/POST /api/seked/*` | **GA (Live)** | 100,000-state deterministic FSM (`lib/sekedGovernor.ts`) | Clamped finite inputs; crisis friction forces `HALT` (token cap 0) |
| `POST /api/e-stop` & `/api/governance/epoch` | **GA (Live)** | Monotonic Epoch fencing + SHA-256 hash-linked Vaara receipt pairs | Stale/replayed epochs fail-closed `HTTP 423 Locked` |
| `GET /api/webmcp/tools` | **Beta (Live)** | Least-privilege JIT scope filter (`observer`, `builder`, `auditor`, `operator`, `commerce`) | Unknown scopes downgrade to `observer`; E-Stop revokes all mutating tools |
| `POST /api/mcp/rpc` | **Beta (Live)** | JSON-RPC 2.0 contract (`lib/mcpContract.ts`) | Strict parameter validation (`-32600` / `-32602` / `-32601`) |
| `POST /api/siem/sentinel/export` | **Beta (Live Download / Env-Gated Push)** | Formats Microsoft Sentinel DCR JSON batch + SSRF-checked HTTPS push | Download works offline; push requires valid HTTPS URL & optional `SENTINEL_BEARER_TOKEN` |
| `POST /api/commerce/quote` | **Beta (Live Math / Env-Gated Rails)** | Deterministic commercial/M2M/pledge calculator (`lib/m2mEconomy.ts`) | Explicitly reports `paymentRailsConfigured` booleans without exposing secrets |
| `POST /api/white-label/validate` | **Beta (Live)** | Tenant branding & non-waivable invariant validator | Rejects unsafe configs with `HTTP 422` + violation list |
| `POST /api/hardware/hwinfo/analyze` | **Beta (Live CSV Analyzer)** | Parses real HWiNFO Sensors-Only CSV idle vs. load windows | Rejects empty/malformed CSV (`400`/`422`) and payloads >5 MB (`413`) |
| Native TPM / Hardware ML-DSA Signing | **Planned (Windows Native Layer)** | Target integration inside `/src-tauri/` Rust service | Not claimed as active inside the web sandbox |

## 2. Deprecation & Breaking-Change Policy
- **Additive-only within `v1`**: New fields may be added to JSON responses; existing field names and HTTP status semantics (`200`, `403`, `422`, `423`) remain stable.
- **90-day enterprise notice**: Any breaking schema change requires a new schema identifier (e.g., `veklom.five-step-evidence.v2`) with parallel support for at least 90 days.
