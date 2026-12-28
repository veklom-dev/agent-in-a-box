# VEKLOM Business Plan, Payment Rails & Revenue Model

## 1. Commercial Positioning
VEKLOM Agent In A Box is priced and deployed as a **governed interactive computing environment**—not a commodity chatbot wrapper. Organizations pay for bounded execution, auditable runtime evidence, Windows-native deployment, and verified interactive cartridges.

## 2. Six Commercial Revenue Streams
All pricing calculations are deterministic and executable live via `POST /api/commerce/quote` and `veklom-cli.ts billing-quote`:

| Tier | Target Buyer | Pricing Baseline | Recommended Payment Rail |
| :--- | :--- | :--- | :--- |
| **Client Pro (`client-pro`)** | Individual engineers, educators, technical creators | $29 / seat / month | Stripe Checkout + Microsoft Store MSIX IAP |
| **Developer Team (`developer-team`)** | Product & simulation engineering teams | $79 / seat / month + $1.50 / 1K M2M calls | Stripe Metered Billing + GitHub Marketplace |
| **Enterprise Site (`enterprise-site`)** | Regulated enterprises (finance, energy, defense, healthcare) | $2,500 base + $45 / seat / month | **Microsoft Azure Marketplace Transactable SaaS** (3% marketplace fee) |
| **White-Label OEM (`white-label-oem`)** | Industrial / software OEMs embedding VEKLOM | $7,500 base + $25 / seat / month | Stripe Enterprise ACH / Azure Private Offer |
| **Cartridge Marketplace (`marketplace-cartridge`)** | Verified interactive lab & simulation creators | **75% Creator Payout / 25% Platform Share** | Stripe Connect Split Payouts |
| **M2M Metered (`m2m-metered`)** | Autonomous agents calling JIT WebMCP tools | $2.00 / 1,000 governed tool calls | Stripe Usage Metering / Signed M2M Receipts |

## 3. Payment-Rail Implementation Hygiene
- **Zero hardcoded secrets**: Stripe (`STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`), Azure Marketplace (`AZURE_MARKETPLACE_METERING_KEY`), and M2M settlement webhooks (`M2M_SETTLEMENT_WEBHOOK_URL`) are strictly server-side environment variables documented in `.env.example`.
- **Honest runtime readiness**: `POST /api/commerce/quote` returns explicit boolean readiness flags (`paymentRailsConfigured: { stripe, azureMarketplace, m2mWebhook }`) so reviewers can see immediately whether live billing keys are configured in a given environment.

## 4. Open-Source Sustainability & `p5.js` Licensing Economics
- **Legal obligation (`p5LegalRoyaltyRequiredUsd: $0`)**: Unmodified `p5.min.js` is dynamically loaded under **LGPL-2.1**. LGPL-2.1 requires zero mandatory commercial royalty when dynamically linked and properly attributed with license preservation.
- **Voluntary Processing Foundation Pledge**: VEKLOM models a transparent, configurable **voluntary sustainability pledge (default 1.5% of net platform proceeds, configurable 0%–5%)** to support the Processing Foundation ecosystem that maintains `p5.js`.
