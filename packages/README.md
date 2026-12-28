# VEKLOM Agent In A Box — Enterprise Lifecycle Packages

This `/packages/` folder tree organizes VEKLOM by audience so the **default client-facing studio stays calm and uncluttered** while every stakeholder receives the exact artifacts they need.

| Folder | Audience | Purpose & Contents |
| :--- | :--- | :--- |
| [`/packages/client-windows/`](./client-windows/README.md) | **End Users & OEM Clients** | Windows native desktop build script (`.exe`, `.msi`, `.msix` via `/src-tauri/`), installation guide, and White-Label OEM tenant config schema. |
| [`/packages/developer-sdk/`](./developer-sdk/README.md) | **Developer Teams & System Integrators** | Zero-dependency TypeScript SDK (`veklom-sdk.ts`), executable CLI (`veklom-cli.ts`), and browser WebMCP bridge (`webmcp-bridge.js`) for CI/CD and external agent workflows. |
| [`/packages/investor-edition/`](./investor-edition/README.md) | **Investors, Partners & Microsoft Reviewers** | Interactive Investor Mode (`/?edition=investor`), Business Plan & Revenue Model, White-Label IP & LGPL-2.1 Lifecycle, and the 5-Minute Microsoft Controlled Demo Runbook. |
| [`/packages/enterprise-governance/`](./enterprise-governance/API_MATURITY_LIFECYCLE.md) | **Security, Compliance & M2M Architects** | API Maturity & Deprecation Lifecycle, Just-In-Time (JIT) Scoped WebMCP Tool Leasing spec, and Machine-to-Machine (M2M) settlement architecture. |

## Core Positioning

**VEKLOM Agent In A Box** is a **governed interactive computing environment**—combining an interactive visual workspace (`p5.js` spatial sandbox), deterministic safety governance (Plane-2 Guard Spine + Seked 100,000-state FSM), cryptographic receipts (RFC-8785 / Vaara chain), and Windows-native deployment readiness (`/src-tauri/`).

- **Default Client Route (`/`)**: Unchanged calm creative and simulation studio.
- **Investor & Executive Route (`/?edition=investor`)**: Identical workspace plus a single `Investor Value & Pitch →` button opening live proof verification and commercial modeling.
- **Pocket Knife Presentation Levels**: `Simple` (Cartridges + 5-Step Demo) | `Advanced` (Routing, HWiNFO Hardware Baseline, Backends, JIT WebMCP) | `Evidence` (Proof Slab + Glass-Box + HTTP 423 E-Stop).
