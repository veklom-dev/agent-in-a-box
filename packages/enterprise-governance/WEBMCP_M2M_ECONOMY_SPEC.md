# VEKLOM WebMCP & Machine-to-Machine (M2M) Economy Specification

## 1. Just-In-Time (JIT) Scoped Tool Leasing
Conventional agent integrations expose every administrative and mutating tool to every caller, widening blast radius. VEKLOM implements **Just-In-Time (JIT) Scoped Tool Leasing** via `GET /api/webmcp/tools?scope=<scope>` (`lib/m2mEconomy.ts`):

| Scope | Granted Tools | Mutating Access | Typical Caller |
| :--- | :--- | :--- | :--- |
| `observer` (default fallback) | `veklom.get_state`, `veklom.list_cartridges` | None (0 mutating) | External discovery, read-only dashboards |
| `builder` | `get_state`, `list_cartridges`, `evaluate_guard_spine`, `run_math_proofs`, `evaluate_seked_fsm` | None (0 mutating) | IDE assistants, simulation authoring agents |
| `auditor` | `get_state`, `evaluate_guard_spine`, `run_math_proofs`, `evaluate_seked_fsm`, `export_sentinel_audit` | None (0 mutating) | Compliance scanners, Sentinel/SOC reviewers |
| `commerce` | `get_state`, `list_cartridges` | None (0 mutating) | Marketplace catalog indexers, billing estimators |
| `operator` | `get_state`, `evaluate_guard_spine`, `evaluate_seked_fsm`, `export_sentinel_audit`, `submit_epoch_command` | 1 mutating (`submit_epoch_command`) | Authorized incident responders & governance operators |

### Fail-Closed Zone 1 E-Stop Revocation
Whenever Zone 1 Human E-Stop (`HTTP 423`) is active on the server, `resolveScopedWebMcpTools` automatically revokes **all mutating tools** (even for `operator`), leaving strictly read-only inspection tools available.

## 2. Metered M2M Usage Units & Settlement
Each tool lease carries an explicit deterministic `estimatedMeterUnits` weight (`1` to `5` units) so autonomous agents and enterprise gateways can budget calls before execution:
- **Read-only discovery** (`get_state`, `list_cartridges`): `1 unit`
- **Deterministic gate / FSM evaluation** (`evaluate_guard_spine`, `evaluate_seked_fsm`): `2 units`
- **Executable math invariant suite** (`run_math_proofs`): `3 units`
- **SIEM Sentinel DCR export** (`export_sentinel_audit`): `4 units`
- **Epoch state mutation** (`submit_epoch_command`): `5 units`

Settlement integrates server-side with **Stripe Usage-Based Metering**, **Microsoft Azure Marketplace Transactable Metering**, or signed M2M webhook receipts (`M2M_SETTLEMENT_WEBHOOK_URL`), strictly configured via environment variables.
