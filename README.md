<div align="center">

<img src="./assets/veklom-logo.svg" alt="VEKLOM" width="280">

# Agent In A Box

### Governed interactive p5.js studio, WebGPU/WebGL2 graphics runtime, and deterministic fail-closed authorization seam.

**A VEKLOM Technology Product**

[Live Studio](https://box.veklom.com/) |
[Website](https://veklom.com/) |
[Manifest (`veklom.yaml`)](./veklom.yaml) |
[Schema (`vgs-004`)](./schemas/vgs-004.schema.json) |
[Releases](https://github.com/veklom-dev/agent-in-a-box/releases)

</div>

> **Engineering Evidence Baseline:** See [`docs/ENGINEERING_EVIDENCE_BASELINE.md`](./docs/ENGINEERING_EVIDENCE_BASELINE.md) for scoped test conditions, `ISO-05..09` bare-metal proof digests, current CI status, and the 6 remaining external validation gates.

---

## 01. Corporate & Product Identity

| Field | Value |
|---|---|
| Legal Entity | Veklom Inc. |
| Jurisdiction | Canada (CBCA) |
| Corporate Statute | Canada Business Corporations Act (CBCA) |
| Product | Agent In A Box |
| Product ID | `VKLM-BOX-001` |
| Division | Governed Spatial Studio & Runtime |
| Repository Type | Source & Public Discovery |
| Product Version | `v5.2.0` (`c1d1cf1`) |
| Documentation Version | `VGS-004 1.0.0-draft` |
| Development Status | `EXPERIMENTAL` |
| Verification Status | `IN_PROGRESS` (MATH-03 live HTTP verified; formal Lean 4 pending) |
| Ownership Status | `PENDING_VERIFICATION` |
| License | See [`LICENSE`](./LICENSE) (All Rights Reserved — Evaluation & Discovery Only; formal review pending) |
| Maintainer | `veklomdev@gmail.com` |
| Last Reviewed | `2026-12-28` |

Corporate identity verification:
- Legal name: **Veklom Inc.**
- Incorporation number: `CBCA #18464669`
- Corporate record reference: [Corporations Canada Federal Search](https://ised-isde.canada.ca/cc/lgcy/fdrlCrpDtls.html?corpId=18464669&locale=en_CA)
- Verification date: `2026-12-28`

Corporate identity does not establish ownership of every asset contained in this repository.

---

## 02. Executive Overview

### What is Agent In A Box?

**VEKLOM Agent In A Box** is an interactive p5.js creative coding and simulation studio paired with a deterministic backend authorization gate (`MATH-03`). Instead of letting an AI model decide whether its own actions are safe, execution passes through explicit witness evaluation: missing evidence stays `OUTCOME_UNKNOWN` (`HTTP 403`), contradictory evidence fails closed (`HTTP 403`), and tampered restored state is rejected (`HTTP 403`). The existing `box.veklom.com` appearance and Studio UX are frozen while backend governance and verification guarantees are hardened independently.

### Who is it for?
- Creative technologists and developers building interactive p5.js / WebGPU / WebGL2 simulations.
- Enterprise security teams evaluating fail-closed agent authorization and signed execution receipts.
- Technical reviewers verifying reproducible backend governance against a live public endpoint.

### Who is it not for?
- Unverified safety-critical physical actuation without accredited hardware.
- Organizations requiring completed Lean 4 formal proofs or third-party certification today.

---

## 03. Problem, Solution & Differentiation

| Capability | VEKLOM Approach | Evidence |
|---|---|---|
| Fail-Closed Authorization | `MATH-03` 3-state model (`VERIFIED` / `DENIED` / `OUTCOME_UNKNOWN`) enforced on live HTTP routes | [`lib/epistemicMathGate.ts`](./lib/epistemicMathGate.ts) |
| Restart-Tamper Resistance | Re-evaluates witnesses on restore; forged `executionPermitted: true` returns `HTTP 403` | `POST /api/unified/sessions/:id/epistemic-check` |
| Exact Rational & Flux Checks | `MATH-01` Stern-Brocot `bigint` rationals and `MATH-04` Cauchy flux / K-positivity barrier checks | [`lib/epistemicMathGate.test.ts`](./lib/epistemicMathGate.test.ts) |
| Zero-UI-Drift Hardening | Preserves exact `box.veklom.com` Studio look while upgrading backend enforcement | [box.veklom.com](https://box.veklom.com) |

No competitive superiority is implied without documented comparative testing.

---

## 04. Capabilities & Maturity

| ID | Capability | Status | Evidence |
|---|---|---|---|
| `VKLM-CAP-001` | Live p5.js Studio & 4 Showcase Modes | `VERIFIED` | [box.veklom.com](https://box.veklom.com) |
| `VKLM-CAP-002` | MATH-03 Live HTTP 3-State Epistemic Gate | `VERIFIED` | `POST /api/unified/sessions/:id/epistemic-check` (`200` / `403`) |
| `VKLM-CAP-003` | MATH-01 / MATH-04 Research Primitives | `EXPERIMENTAL` | [`lib/epistemicMathGate.test.ts`](./lib/epistemicMathGate.test.ts) (`9/9 PASS`) |

A `VERIFIED` designation reflects documented reproducible evidence within the specified test scope and does not imply independent certification.

---

## 05. System Architecture & Trust Boundaries

- **Public Studio Surface:** `https://box.veklom.com/` (p5.js Studio, 4 showcase modes, Pocket Knife drawer).
- **Live Health & Discovery:** `GET /api/health`, `GET /.well-known/x402`, `GET /api/unified/public-key`.
- **Governed Execution Seam:** `POST /api/unified/sessions/:id/control` and `POST /api/unified/sessions/:id/epistemic-check` (MATH-03 fail-closed).
- **Secrets & Keys:** Kept strictly server-side in gitignored `.env`. Public manifests grant no execution authority.

---

## 06. Product Boundaries & Limitations

| ID | Limitation | Impact | Mitigation |
|---|---|---|---|
| `VKLM-LIM-001` | `MATH-01/03/04` are TypeScript implementations inspired by published research; Lean 4 verification is pending | Cannot be claimed as formally verified proofs | Seeded 1,000-trial property tests + live HTTP probes |
| `VKLM-LIM-002` | eBPF LSM, Landlock, cgroups v2, TEEs, optical diodes, and on-chain PQC are outside this runtime | Not enforced by Node.js/browser alone | Separated as `KERNEL_GATED`, `HARDWARE_GATED`, `LAB_GATED`, `CHAIN_GATED` |

---

## 07. System Requirements

| Requirement | Specification |
|---|---|
| Operating System | Windows 11 x64, macOS, or Linux |
| Runtime | Node.js `v22+` (`npx tsx`) |
| Browser | Chrome, Edge, or Safari 15+ |

---

## 08. Installation & Downloads

```bash
git clone https://github.com/veklom-dev/agent-in-a-box.git
cd agent-in-a-box
npm install
npx tsx server.ts
```

Live deployment: https://box.veklom.com/

---

## 09. Reproducibility & Evidence

```bash
# 1. TypeScript strict check
npx tsc --noEmit

# 2. MATH-03 / MATH-01 / MATH-04 unit + 1,000-trial property tests
npx tsx --test lib/epistemicMathGate.test.ts

# 3. Methodology-complete benchmark harness
npx tsx scripts/bench-math-gates.ts
```

**Live Probe (`VEKLOM-MATH-03-LIVE-001`, `2026-12-28`):**
- `ALLOW` → **`HTTP 200`** (`VERIFIED`, `executionPermitted: true`, `safetyModulusBps: "100"`)
- `MISSING` → **`HTTP 403`**
- `CONTRADICTORY` → **`HTTP 403`**
- `TAMPERED_RESTORE` → **`HTTP 403`**

Independent third-party verification status: **PENDING**.

---

## 10. Security & Privacy

- **Vulnerability Reporting:** Private disclosure via `mailto:veklomdev@gmail.com`.
- **Regulatory Note:** References to PIPEDA and Quebec Law 25 are design considerations and do not constitute compliance certification.

---

## 11. Intellectual Property & Licensing

Veklom Inc. identifies this repository as part of its technology portfolio. No patent protection or trademark registration is implied unless explicitly documented. Third-party components remain subject to their respective licenses. Commercial licensing inquiries: `veklomdev@gmail.com`.

---

## 14. Machine & AI Discovery

- **Manifest:** [`veklom.yaml`](./veklom.yaml)
- **JSON Schema:** [`schemas/vgs-004.schema.json`](./schemas/vgs-004.schema.json)
- **CI Validator:** [`.github/workflows/vgs-004-validate.yml`](./.github/workflows/vgs-004-validate.yml)
- **Discovery Boundary:** Public discovery metadata grants zero execution authority, private source access, or permission to bypass authentication.

---

## 17. Roadmap

- **Released:** `v5.2.0` (`c1d1cf1`) — Live p5.js Studio, MATH-03 HTTP gate, VGS-004 manifest & schema validator.
- **In Progress:** Independent reproduction, CI signing, and license/IP chain-of-title review.
- **Planned:** Formal Lean 4 verification and CapabilityOS Windows boundary integration.

---

## 19. Federal Incorporation Disclaimer & Legal Notices

Federal incorporation under the Canada Business Corporations Act does not constitute Government of Canada endorsement, regulatory certification, approval of software or security claims, patent protection, trademark registration, automatic transfer of intellectual property, or a guarantee of commercial or technical performance.

Copyright © 2026 Veklom Inc. All rights reserved except as expressly permitted by applicable licenses.

---

<div align="center">

**VEKLOM**
*Where Cloud Meets Its Private Side.*
Canadian Technology · Governed Execution · Sovereign Infrastructure
[https://veklom.com](https://veklom.com) · Standard: VGS-004 `1.0.0-draft` · Last Reviewed: `2026-12-28`

</div>
