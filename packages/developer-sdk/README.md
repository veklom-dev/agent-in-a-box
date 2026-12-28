# VEKLOM Developer SDK, CLI & WebMCP Bridge

This package gives engineering teams, CI/CD pipelines, and external AI agents programmatic access to every deterministic VEKLOM verification primitive without clicking through the browser UI.

## Included Files
- **`veklom-sdk.ts`**: Zero-dependency TypeScript client for `/api/health`, `/api/glassbox/verify`, `/api/seked/*`, `/api/math-slab/evaluate`, `/api/webmcp/tools`, `/api/demo/five-step-proof`, `/api/commerce/quote`, and `/api/siem/sentinel/export`.
- **`veklom-cli.ts`**: Executable command-line tool runnable directly via `npx tsx packages/developer-sdk/veklom-cli.ts <command>`.
- **`webmcp-bridge.js`**: Drop-in browser script that registers least-privilege JIT-scoped VEKLOM tools onto `navigator.modelContext` (and `window.__VEKLOM_WEBMCP__`) for browser-based AI agents.

## CLI Quickstart

```bash
# 1. Check live server health and Zone 1 E-Stop status
npx --yes tsx packages/developer-sdk/veklom-cli.ts health

# 2. Run the 5-step independently reproducible Microsoft governed demo
npx --yes tsx packages/developer-sdk/veklom-cli.ts demo-5step

# 3. Inspect Just-In-Time (JIT) scoped WebMCP tools for a specific role
npx --yes tsx packages/developer-sdk/veklom-cli.ts webmcp-tools --scope=observer
npx --yes tsx packages/developer-sdk/veklom-cli.ts webmcp-tools --scope=auditor
npx --yes tsx packages/developer-sdk/veklom-cli.ts webmcp-tools --scope=operator

# 4. Verify a sketch snippet against Plane-2 Guard Spine
npx --yes tsx packages/developer-sdk/veklom-cli.ts verify-sketch "function draw(){ circle(50,50,20); }"

# 5. Run live deterministic mathematical proof suite
npx --yes tsx packages/developer-sdk/veklom-cli.ts proofs

# 6. Calculate a commercial / M2M / marketplace revenue quote
npx --yes tsx packages/developer-sdk/veklom-cli.ts billing-quote --tier=enterprise-site --seats=25

# 7. Export Microsoft Sentinel DCR JSON evidence bundle
npx --yes tsx packages/developer-sdk/veklom-cli.ts export-evidence
```

Point the CLI at any staging or enterprise host with `VEKLOM_BASE_URL=https://your-host.example`.
