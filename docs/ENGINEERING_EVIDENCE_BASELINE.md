# VEKLOM Engineering Evidence Baseline

> **Document Classification:** Engineering Evidence Baseline (`VERIFIED_LOCAL` + Scoped GitHub Actions CI) — **Not an Independent Third-Party Certification, Security Audit, or Legal Opinion**  
> **Entity:** Veklom Inc. (Federal CBCA Corporation, Canada, `#1846466-9`)  
> **Repository:** `https://github.com/veklom-dev/agent-in-a-box`  
> **Canonical Schemas:** `veklom.native_state_governance.v1` · `MATH-01/03/04` · `ISO-05..09`

---

## 1. Defensible Positioning Proposition

> **VEKLOM is developing a portable governance layer that separates what an AI agent wants to do from what it is authorized to execute, while recording verifiable evidence of consequential actions — enforcing `Discoverable ≠ Authorized ≠ Executed ≠ Verified`.**

---

## 2. Scoped Technical Claims (Exact Test Conditions)

### 2.1 Browser Evaluation Benchmark (MiniWoB++ Offline)
- **Defensible Statement:** *In VEKLOM's reported 16-task offline MiniWoB++ evaluation (HP ProBook 440 G8, 8 logical CPUs, 16.9 GB RAM, offline), its deterministic CDP-based approach achieved `36.62 ms` average end-to-end execution versus `8,735.74 ms` for the specified AXTree/Ollama (`qwen3.5:4b`) baseline, representing a `238.55×` improvement under those test conditions.*
- **Boundary:** This is **not** a general-purpose speed guarantee across arbitrary websites or external benchmarks (`WorkArena` and `WebArena` remain `EXTERNAL_ENV_NOT_INSTALLED`).

### 2.2 Adversarial UI-Substitution Scope
- **Defensible Statement:** *VEKLOM's reported adversarial tests demonstrate prevention of the 4 tested UI-substitution scenarios (**DOM Node Spoofing**, **BID Hijacking**, **Shadow DOM Occlusion**, and **Transparent Visual Overlay**; `8/8` probes across Approaches B & C) through state verification and fail-closed controls.*
- **Boundary:** Passing these 4 tested scenarios does **not** prove immunity against all possible UI or browser-level attacks.

### 2.3 Bare-Metal Semmelweis-ISO Proof (`ISO-05..09`)
- **Raw Proof Artifact:** [`docs/semmelweis_iso_baremetal_proof.json`](./semmelweis_iso_baremetal_proof.json) (`File SHA-256: 64554a0a810147649ad173c7b0ade2d9d9e4c394f1787973d80d5df50f9a9454`; internal canonical RFC 8785 digest recorded inside file).
- **Interactive Workbench:** `/iso-demo` (`lib/isoCenterpiecePage.ts`), clearly labeled as `VERIFIED_LOCAL` Engineering Evidence Baseline (separate from the frozen `/` Studio UX).

### 2.4 Current CI Status (Transparent Split)
- **`VEKLOM Verify & Falsify CI` (`verify-and-falsify.yml`):** Run [`52595116775`](https://github.com/veklom-dev/agent-in-a-box/actions/runs/52595116775) (`f640362`) — **success**.
- **`VGS-004 Manifest Validation` (`vgs-004-validate.yml`):** Run [`52595116743`](https://github.com/veklom-dev/agent-in-a-box/actions/runs/52595116743) (`f640362`) — **success**.
- **`Windows Native MSI & MSIX Release` (`windows-msix-release.yml`):** Run [`52595116784`](https://github.com/veklom-dev/agent-in-a-box/actions/runs/52595116784) (`f640362`) — **failure** at step 7 (`Build Tauri v2 Windows WebView2 Installer (MSI + NSIS)`); TypeScript and unit test step passed (`success`).

---

## 3. Six Remaining Non-Administrative External Validation Gates

1. **Independent third-party security testing / penetration audit.**
2. **External benchmark validation** (`WorkArena`, `WebArena`, independent reproduction on external hardware).
3. **Cross-platform execution evidence** (including completed green Apple macOS/Swift `swift test` CI in `veklom-agent-runtime` and resolving the `agent-in-a-box` `windows-msix-release.yml` Tauri WebView2 installer bundling failure).
4. **Live production x402 billing & settlement verification** on Base Mainnet (`eip155:8453`) with an independent facilitator and multi-signer wallet custody.
5. **Real external customer production deployment evidence.**
6. **Closure & verification of open security holds** (`HOLD_SECRET_ROTATION_OPEN`, including Google Cloud Console HTTP-referrer/API restrictions on tracked `firebase-applet-config.json` files and final sign-off on prior-history key rotation in `skies-by-veklom`).

---

## 4. 60-Second Independent Evaluator Verification Guide

```bash
git clone https://github.com/veklom-dev/agent-in-a-box.git
cd agent-in-a-box

npm install --no-audit --no-fund
npx tsc --noEmit
npx tsx --test lib/semmelweisIsoEngine.test.ts lib/nativeStateGovernanceLoop.test.ts lib/epistemicMathGate.test.ts lib/abyssalSubseaBridge.test.ts
sha256sum docs/semmelweis_iso_baremetal_proof.json
```
