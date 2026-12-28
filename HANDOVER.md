# VEKLOM Agent In A Box — Enterprise Engineering Handover (`v5.0`)

This repository is a complete, zero-mock, production-hardened implementation of **VEKLOM Agent In A Box** prepared for seamless handover to the next engineering agent, CI/CD release pipeline, or Microsoft Partner Center / Azure Marketplace submission.

---

## 1. Architecture & Subsystem Map

| Pillar | Key Files | Verification Command |
| :--- | :--- | :--- |
| **1. Windows Native + Offline PWA + Tauri v2 MSIX** | `vite.config.ts`, `public/manifest.webmanifest`, `scripts/generate-veklom-icons.mjs`, `public/icon-*.png`, `public/pwa-*.png`, `src-tauri/*`, `.github/workflows/windows-msix-release.yml` | `node scripts/generate-veklom-icons.mjs && npm run build` |
| **2. 4 Flagship Vertical Packs** | `lib/cartridges.ts` (`factory-floor-twin`, `interactive-ai-classroom`, `executive-telemetry-wall`, `financial-risk-sandbox`) | `npx tsx --test lib/cartridges.test.ts` |
| **3. Live Telemetry, Sentinel SIEM & Firebase Cloud Sync** | `lib/enterpriseConnectors.ts`, `lib/firebaseClient.ts`, `firebase-blueprint.json`, `firestore.rules`, `security_spec.md`, `server.ts` (`/api/telemetry/stream`, `/api/connectors/rest-probe`, `/api/siem/sentinel/export`) | `npx tsx --test lib/enterpriseConnectors.test.ts firestore.rules.test.ts && npx eslint firestore.rules` |
| **4. Embeddable Modular Widget SDK (16-Box Pool)** | `lib/veklomWidgetSdk.ts`, `public/veklom-sdk.js`, `public/embed-demo.html` (`<veklom-agent-box>`) | `npx tsx --test lib/veklomWidgetSdk.test.ts` |
| **5. Bilingual `en-CA`/`fr-CA` & MCP JSON-RPC 2.0 API** | `lib/i18n.ts`, `lib/mcpContract.ts`, `server.ts` (`/api/mcp/manifest`, `/api/mcp/rpc`) | `npx tsx --test lib/i18n.test.ts lib/mcpContract.test.ts` |
| **Core Veklom v5 Kernel** | `lib/seqlockBridge.ts`, `lib/governanceGate.ts`, `lib/mathSlab.ts`, `lib/modelRouter.ts`, `lib/exportBundle.ts`, `playground.tsx` | `npx tsx --test lib/*.test.ts` |

---

## 2. Full Verification Suite (Run Anytime)

```bash
# 1. TypeScript strict check
npx tsc --noEmit

# 2. All unit + Firestore rules tests
npx tsx --test lib/*.test.ts firestore.rules.test.ts

# 3. Firebase security-rules ESLint audit
npx eslint firestore.rules

# 4. Production build (includes VitePWA Workbox Service Worker)
npm run build
```

---

## 3. Environment Secrets Matrix (`.env.example`)

All private keys live strictly server-side (`process.env`). Never expose them with `VITE_` prefixes:

* `GEMINI_API_KEY` — Primary Gemini proxy key (server-side `/api/chat-stream`, `/api/generate-content-stream`).
* `OPENAI_COMPAT_BASE_URL` / `OPENAI_COMPAT_API_KEY` / `OPENAI_COMPAT_MODEL` — Optional multi-breed provider adapter.
* `OLLAMA_BASE_URL` / `OLLAMA_MODEL` — Optional local/VPC sovereign LLM endpoint.
* `SENTINEL_DCR_WEBHOOK_URL` / `SENTINEL_BEARER_TOKEN` — Optional Microsoft Sentinel Azure Monitor Data Collection Rule (DCR) endpoint for pushing `VeklomGovernanceAudit_CL` Vaara receipt batches.

---

## 4. Shipping to Windows Store, Azure Marketplace & MISA

1. **Consumer Microsoft Store (Fastest via PWABuilder):**
   * Deploy this app over HTTPS, open [pwabuilder.com](https://www.pwabuilder.com), enter your live URL, and export the **Windows MSIX** package (manifest, `16px–512px` VEKLOM icons, `window-controls-overlay`, and Workbox Service Worker are pre-configured).
2. **Deep Native Windows Installer (Tauri v2 + WebView2):**
   * Push this repo to GitHub and create a version tag (`git tag v5.0.0 && git push --tags`).
   * `.github/workflows/windows-msix-release.yml` automatically compiles `src-tauri/` into native Windows `.msi` and `.exe` (NSIS) installers (~10 MB) and runs **Azure Trusted Signing** once `AZURE_TRUSTED_SIGNING_*` repository secrets are configured.
3. **Azure Marketplace & MISA Alignment:**
   * Register as a Microsoft Partner Center publisher and publish the Express + Governance plane as a **Transactable SaaS** or **Azure Managed Application** with Microsoft Entra ID SSO.
   * Point `SENTINEL_DCR_WEBHOOK_URL` to your customer's Azure Monitor DCR ingest URI (`VeklomGovernanceAudit_CL`) to stream fail-closed **HTTP 423 Epoch Gate + Vaara cryptographic receipts** directly into **Microsoft Sentinel**.

---

## 5. Firebase Canadian Data Residency & Security Note

* **Data Residency:** Cloud Workspaces and user profiles are stored in Firestore Enterprise database `veklom-ca-montreal-151d7d4e` provisioned in **`northamerica-northeast1` (Montréal, Canada)** to align with Canadian data residency requirements (PIPEDA / Québec Law 25).
* **Security Rules:** `firestore.rules` is deployed to `veklom-ca-montreal-151d7d4e` and audited with `@firebase/eslint-plugin-security-rules` (default-deny catch-all, strict `hasOnly` schema blueprints synchronized with `firebase-blueprint.json`, `email_verified == true` writes, owner-only PII isolation on `/users/{userId}`, and rule-enforced `allow list` scoping on `/workspaces/{workspaceId}`). Before onboarding external production tenants, review `firestore.rules` and `security_spec.md` with your security team and configure domain allowlists in the Firebase Console.
