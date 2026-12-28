# VEKLOM Microsoft 5-Minute Controlled Demonstration Runbook

**Goal**: Show a senior Microsoft engineer or enterprise security reviewer—in under five minutes—both the visual product identity *and* independently verifiable backend execution controls, without overclaiming.

---

## Important Boundary Statement (Say This Upfront)
> *"An exported standalone HTML canvas proves our visual interaction model (3D polyhedron, vector swarm, routing graph, responsive canvas), but it does not by itself prove enterprise governance. Today we separate the demonstration into three clear layers: **Layer A (Experience)**, **Layer B (Live Backend Execution Controls)**, and **Layer C (Platform & Windows Architecture)**."*

---

## Minute 0:00–1:30 — Layer A: The Experience (Curiosity First)
1. Open the default client studio at `/` (clean 3D polyhedron / Agent In A Box view).
2. Interact with the canvas directly (pointer orbit, mode switches). Show how a non-specialist manipulates a real 3D geometry and routing simulation intuitively.
3. Point out the visual restraint: zero dashboard clutter, zero wall of toggles on first load.

## Minute 1:30–3:15 — Layer B: The Execution Controls (Live Proof)
1. Open the **Pocket Knife** drawer (defaults to **`Simple`** presentation level).
2. Click **`Run 5-Step Governed Demo`** (calls `GET /api/demo/five-step-proof` on the Express server).
3. Walk through the six live server verdicts:
   - **Step 1 (Ask)**: Bounded simulation request prepared.
   - **Step 2 (Execute Spec)**: Plane-2 Capability Manifest verifies required vs. denied browser capabilities.
   - **Step 3 (Govern)**: Plane-2 bitwise guard spine (`ALLOW`, sub-millisecond) + Seked 100,000-state deterministic FSM (`GRIND`, capped token budget).
   - **Step 4 (Observe)**: Approved strictly for sandboxed iframe execution (`allow-scripts allow-forms allow-modals`).
   - **Step 5 (Verify)**: 6 executable mathematical invariant checks pass + RFC-8785 canonical digest computed. *(Clarify honestly: these are targeted executable runtime invariant checks, not a full formal proof of the entire application.)*
   - **Step 6 (Deliberate Unauthorized Rejection)**: An exfiltration payload (`fetch` + `document.cookie`) is **blocked fail-closed (`HTTP 403`)** before canvas mount, and crisis-friction coordinates drive Seked into **`HALT` (token budget 0)**.
4. **Independent Verification (Zero UI Trust Required)**: In a terminal, run:
   ```bash
   npx --yes tsx packages/developer-sdk/veklom-cli.ts demo-5step
   ```
   Show the reviewer that the headless CLI reproduces the identical canonical digests and rejection status directly from the backend.

## Minute 3:15–4:15 — Layer C: The Platform & Architecture
1. Switch Pocket Knife to **`Advanced`** (Routing, HWiNFO Windows hardware telemetry baseline, JIT WebMCP least-privilege tool scoping) and **`Evidence`** (Proof Slab + Glass-Box + Zone 1 Human E-Stop `HTTP 423`).
2. State cryptographic assurance accurately:
   - **Live today**: RFC-8785 canonical digests, SHA-256 hash-linked Vaara Decision/Execution receipts, monotonic Epoch fencing (`HTTP 423`), and Microsoft Sentinel DCR JSON export.
   - **In active native integration**: Production FIPS 204 ML-DSA signing and Windows TPM / HVCI workload attestation inside the compiled `/src-tauri/` Windows runtime (currently represented via asynchronous signing-queue modeling in the browser/Node sandbox).

## Minute 4:15–5:00 — Commercial & Ecosystem Opportunity
1. Open `/?edition=investor` and click **`Investor Value & Pitch →`**.
2. Show the Azure Marketplace Transactable SaaS / Enterprise Site / White-Label OEM quote calculator and discuss a scoped Windows + Sentinel pilot.

---

## The Five Evidentiary Questions Answered
| Reviewer Question | VEKLOM Evidence Answer |
| :--- | :--- |
| **1. What was verified?** | Candidate simulation safety rules, deterministic Seked 100K-state transitions, 6 executable math invariant checks, and fail-closed rejection of an unauthorized exfiltration payload. |
| **2. Which component verified it?** | Server-side deterministic TypeScript/Node modules (`lib/governanceGate.ts`, `lib/sekedGovernor.ts`, `lib/mathSlab.ts`) invoked identically by Express and CLI. |
| **3. Can it be checked independently?** | Yes—via `veklom-cli.ts demo-5step` or `curl http://localhost:3000/api/demo/five-step-proof`. |
| **4. What happens on failure?** | Fail-closed block before canvas mount or AI streaming (`HTTP 403` for policy violations; `HTTP 423 Locked` for Zone 1 E-Stop or stale Epoch replay). |
| **5. Is there a reproducible evidence bundle?** | Yes—exportable as canonical JSON (`/api/demo/five-step-proof`) and Microsoft Sentinel DCR format (`/api/siem/sentinel/export`). |

---

## Verified Local Benchmarks & Live Proof Addendum (`2026-12-27`)

- **Tagline:** *Agent In A Box — Open the Box. Unleash Your Imagination.*
- **Governance Decision Pipeline (`bench-governed-action.mjs`, `Node v22.23.5`, `win32-x64`, 8 CPUs):**
  - `schemaValidation`: `2.22 µs` avg (`450,450 ops/s`, `p99: 7.8 µs`)
  - `authorityCascade`: `4.22 µs` avg (`236,967 ops/s`, `p99: 12.8 µs`)
  - `surfaceSelection`: `6.40 µs` avg (`156,250 ops/s`, `p99: 44.1 µs`)
  - `escrowReceipt` *(in-memory + SHA-256)*: `10.86 µs` avg (`92,081 ops/s`, `p99: 61.1 µs`)
  - `fullGovernedLoop`: **`20.91 µs` avg (`47,824 ops/s`, `p99: 178.7 µs`)**
  - Fixtures: `12/12` adversarial rejected, `12/12` benign allowed, schema negative checks `PASS`.
- **In-Process Concurrency (`VEKLOM-CONCURRENT-GOVERNANCE-001` — no network/DB/fsync):**
  - `1` client (`Individual`): `50/50` receipts, `crossTenantIsolation: PASS`
  - `30` clients (`Classroom`): `18,929 ops/s`, `p99: 714.4 µs`, `1,500/1,500` receipts, `PASS`
  - `1,000` clients (`Enterprise sim`): `30,416 ops/s`, `p99: 276.2 µs`, `10,000/10,000` receipts, `PASS`
- **Live Bridge & Sovereign Proof:**
  - `vbridge` (`127.0.0.1:47821`): `52/52` tests passing, `audit: verified (529 records)`, `Chrome/159.0.0.0` connected.
  - `VDX-002` browser guard: `8/8` tests passing; `vdx_vs2026_check.py`: `2` VS 2026 windows detected, `0` sensor errors.
  - **Veklom Inc.** federal CBCA incorporation submitted (`Request ID: 21675841`, `2026-12-22 4:56 p.m. EST`); **CRA Taxpayer Relief** `GB263560839046` + `5/5` docs submitted.
