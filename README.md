<div align="center">

<img src="./assets/veklom-logo.svg" alt="VEKLOM" width="280">

# VEKLOM Agent In A Box

### Governed interactive p5.js studio, WebGPU/WebGL2 graphics runtime, and deterministic fail-closed authorization seam.

**A VEKLOM Technology Product**

[Website](https://veklom.com/) |
[Live Studio](https://box.veklom.com/) |
[Releases](https://github.com/veklom-dev/agent-in-a-box/releases) |
[Manifest (`veklom.yaml`)](./veklom.yaml) |
[Schema (`vgs-004`)](./schemas/vgs-004.schema.json)

![Status](https://img.shields.io/badge/Status-Experimental-blue)
![MATH-03](https://img.shields.io/badge/MATH--03-Live%20Verified-brightgreen)
![Jurisdiction](https://img.shields.io/badge/Jurisdiction-Canada-red)
![VGS-004](https://img.shields.io/badge/VGS--004-Draft-blue)

</div>

---

## 01. Corporate & Product Identity

| Field | Value |
|---|---|
| Legal Entity | Veklom Inc. |
| Jurisdiction | Canada (CBCA · Corp ID `18464669`, reported) |
| Product | VEKLOM Agent In A Box |
| Product ID | `VKLM-BOX-001` |
| Version | `v5.2.0` (`c1d1cf1`) |
| Live URL | https://box.veklom.com |
| Repository | https://github.com/veklom-dev/agent-in-a-box |
| Standard | VGS-004 (`1.0.0-draft`, pending formal approval) |
| License | `Apache-2.0` (review pending) |
| Maintainer | `veklomdev@gmail.com` |
| Last Reviewed | `2026-12-28` |

---

## 02. Executive Overview

**VEKLOM Agent In A Box** is an interactive p5.js creative coding and simulation studio paired with a deterministic backend authorization gate (`MATH-03`). Instead of letting an AI model decide whether its own actions are safe, execution passes through explicit witness evaluation: missing or contradictory evidence always fails closed (`HTTP 403`).

---

## 03. Capabilities & Maturity

| ID | Capability | Status | Evidence |
|---|---|---|---|
| `VKLM-CAP-001` | Live p5.js Studio & 4 Showcase Modes | `VERIFIED` | [box.veklom.com](https://box.veklom.com) |
| `VKLM-CAP-002` | MATH-03 Live HTTP 3-State Epistemic Gate | `VERIFIED` | `POST /api/unified/sessions/:id/epistemic-check` (`200` allow / `403` missing, contradictory, tampered restore) |
| `VKLM-CAP-003` | MATH-01 / MATH-04 Research Primitives | `EXPERIMENTAL` | [`lib/epistemicMathGate.test.ts`](./lib/epistemicMathGate.test.ts) (`9/9 PASS`, 1,000-trial seeded property test) |

---

## 04. Product Boundaries & Limitations

- **Research wording:** `MATH-01`, `MATH-03`, and `MATH-04` are TypeScript implementations inspired by published mathematical research, supported by reproducible property and adversarial testing; **formal Lean 4 verification is pending**.
- **Scope separation:** Live kernel enforcement (eBPF LSM, Landlock, cgroups v2), hardware TEEs, optical data diodes, and on-chain PQC verification are tracked separately (`KERNEL_GATED`, `HARDWARE_GATED`, `LAB_GATED`, `CHAIN_GATED`).
- **UI freeze:** Backend hardening and verification changes preserve the existing `box.veklom.com` appearance and Studio UX.

---

## 09. Reproducibility & Evidence

```bash
# TypeScript strict check
npx tsc --noEmit

# MATH-03 / MATH-01 / MATH-04 unit + property tests (9/9)
npx tsx --test lib/epistemicMathGate.test.ts

# Methodology-complete benchmark harness
npx tsx scripts/bench-math-gates.ts
```

### Live Probe (`VEKLOM-MATH-03-LIVE-001`, verified `2026-12-28`)
- `ALLOW` (`allowWitness: true, denyWitness: false, [150, 100]`) → **`HTTP 200`** (`VERIFIED`, `executionPermitted: true`, `safetyModulusBps: "100"`)
- `MISSING` (`allowWitness: false, denyWitness: false, [100]`) → **`HTTP 403`**
- `CONTRADICTORY` (`allowWitness: true, denyWitness: true, [100]`) → **`HTTP 403`**
- `TAMPERED_RESTORE` (forged `VERIFIED`) → **`HTTP 403`**

---

## 19. Federal Incorporation Disclaimer

Federal incorporation under the Canada Business Corporations Act does not constitute Government of Canada endorsement, regulatory certification, patent protection, trademark registration, automatic intellectual property assignment, or a guarantee of technical or commercial performance.

Copyright © 2026 Veklom Inc. All rights reserved except as expressly permitted by applicable licenses.
