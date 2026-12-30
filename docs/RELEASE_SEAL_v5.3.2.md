# VEKLOM Agent In A Box — Release Seal (`v5.3.2`)

**Repository:** `https://github.com/veklom-dev/agent-in-a-box`  
**Live URL:** `https://box.veklom.com/`  
**Owner:** Veklom Inc. (Canada, CBCA)  
**Standard:** `VGS-004` (`1.0.0-draft`) · `VGS-API-001` (`1.0.0`)  
**Release Classification:** `SOFTWARE_VERIFIED` (independent third-party & Lean 4 verification pending)

---

## 1. Ownership, Boundaries & Claim Separation

- **Ownership:** Veklom Inc. identifies this repository as part of its technology portfolio. Legal ownership of every asset remains subject to documented chain of title and third-party licenses (`Apache-2.0`, review pending).
- **UI Freeze:** Zero visual, layout, or Studio UX changes to `box.veklom.com/`.
- **Demonstrated Today (`SOFTWARE_VERIFIED`):**
  - `MATH-01` / `MATH-03` / `MATH-04` (`lib/epistemicMathGate.ts`) + live `POST /api/unified/sessions/:id/epistemic-check` (`200` allow / `403` missing, contradictory, tampered restore).
  - `AQUI` quadtree cache, Zero-Inference Replay (`0` LLM calls, `0` tokens during replay), TOCTOU `HTTP 423` surface-check, and bounded ring buffer (`lib/paradigmProof.ts`).
  - Spinal Cord (`lib/spinalCord.ts`): Efference Copy, Myelination (demyelinates on hijack), Subsumption reflex, Hopfield `TOC`+`TOU` proofreading.
  - Ed25519-signed receipts (`lib/spinalSignedReceipt.ts`), forced `caller-supplied-test` provenance on HTTP routes, and standalone CLI verifier (`scripts/verify-spinal-receipt.mjs`).
  - Read-only Win32 `user32.dll` foreground window adapter (`lib/win32WindowAdapter.ts`).
  - 4-tier tenant policy hierarchy `ORG > TEAM > USER > TASK` (`lib/tenantPolicyHierarchy.ts`).
  - Two-tier Merkle-DAG memory + permanent-bit + `O(1)` Bloom filter (`lib/twoTierMerkleMemory.ts`).
- **Not Yet Proven / Externally Gated:**
  - `KERNEL_GATED`: eBPF LSM, Landlock, cgroups v2, Firecracker MicroVMs.
  - `HARDWARE_GATED` / `LAB_GATED`: TEE attestation, EAL 7+ optical data diodes, SDIP-27 Level A TEMPEST chambers, FIPS 140-3 Level 3 HSMs.
  - `CHAIN_GATED`: Live Base L2 `MLDSA44Verifier` settlement.
  - `FORMAL_PENDING`: Lean 4 proofs for `MATH-01/03/04` and third-party public-key pinning.
  - **Blank `.env` keys:** `GEMINI_API_KEY`, `OPENROUTER_API_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `X402_PAY_TO_ADDRESS`.

## 2. Falsification Conditions

| Module | Falsified If |
|---|---|
| `MATH-03` | Missing, contradictory, or negative-margin input returns `HTTP 200` / `executionPermitted: true`. |
| `AQUI` | Identical frames trigger `rebuilt: true` or shifted frames miss `mode: 'shifted'`. |
| Zero-Inference Replay | Any replay consumes `llmCalls > 0` or `tokensUsed > 0`. |
| `TOCTOU` / `SPINAL-003` | Mismatched window returns `HTTP 200`, or HTTP caller spoofs `targetSource: "trusted-adapter"`. |
| `SPINAL-002` | Tampered verdict/field passes `verifySpinalReceipt()`. |
| `TenantPolicyHierarchy` | Lower tier (`USER`/`TASK`) overrides `ORG`/`TEAM` E-Stop or denial. |
| `TwoTierMerkleMemory` | Permanent-bit rule is evicted by decay sweep or transient cache exceeds cap. |

## 3. Reproducible Verification Commands

```bash
# TypeScript strict check
npx tsc --noEmit

# Full 28-test regression suite
npx tsx --test lib/epistemicMathGate.test.ts lib/paradigmProof.test.ts lib/spinalCord.test.ts lib/tenantPolicyHierarchy.test.ts lib/twoTierMerkleMemory.test.ts lib/spinalSignedReceipt.test.ts lib/win32WindowAdapter.test.ts

# Verify SHA-256 manifest (Windows PowerShell)
Get-Content SHA256SUMS.txt | ForEach-Object { $h,$p = $_ -split '  '; if ((Get-FileHash $p -Algorithm SHA256).Hash.ToLower() -ne $h) { throw "MISMATCH: $p" } }; "ALL SHA256 OK"

# Independent receipt verification
node scripts/verify-spinal-receipt.mjs <receipt.json>
```

## 4. VGS-API-001 Final Report

```text
Rule: VGS-API-001
Commit: dba1170 -> v5.3.2
Interfaces affected: SHA256SUMS.txt, docs/RELEASE_SEAL_v5.3.2.md
Runtime verification: PASS (https://box.veklom.com GET /, /api/health, /spinal-demo.html, /morph-demo.html all HTTP 200)
Contract parity: PASS (schemas/vgs-004.schema.json + veklom.yaml + live HTTP 200/403/423 JSON verified)
Authorization parity: PASS (provenance spoof forced to caller-supplied-test; ORG > TEAM > USER > TASK enforced)
Negative tests: PASS (28/28 tests green)
Skipped tests: 0
Evidence: SHA256SUMS.txt, evidence/miniwob_live_run.json, evidence/miniwob_solved_run.json, evidence/rcpt1413_pseudolink_ablation.json
Release decision: KEEP
```
