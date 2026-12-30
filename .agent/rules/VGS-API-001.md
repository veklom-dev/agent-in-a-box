---
trigger: always_on
alwaysApply: true
description: Mandatory VEKLOM Workspace Security Rule VGS-API-001 — Runtime Authority & API Contract Integrity (FAIL_CLOSED)
---

# VGS-API-001 — Runtime Authority & API Contract Integrity

**Version:** 1.0.0 · **Owner:** VEKLOM Inc. · **Classification:** Mandatory Workspace Security Rule · **Default Enforcement:** `FAIL_CLOSED`

## 1. Purpose
Ensure every VEKLOM execution interface enforces its declared authentication, authorization, and execution policies. Documentation is not evidence of enforcement.
- `CONNECTED != AUTHORIZED`
- `DISCOVERABLE != INVOCABLE`
- `EVIDENCE != PERMISSION`

## 2. Scope
Applies to all REST APIs, CLI commands, MCP JSON-RPC tools, WebSocket interfaces, browser automation bridges, native Windows execution interfaces, internal service-to-service execution, and future agent execution transports across CapabilityOS, Browser Agent, ActiveCore, Skies, and all VEKLOM repositories.

## 3. Source of Truth
- **Runtime implementation** is the source of truth for observed behavior.
- **Approved security policy** is the source of truth for intended behavior.
- OpenAPI, CLI docs, MCP schemas, and contracts MUST match approved and implemented behavior.
- On discrepancy: identify → determine intended policy → fix runtime or docs → run regression tests → preserve evidence. **Never weaken a security requirement merely to make docs match an insecure runtime.**

## 4. Authentication & Authorization Requirements
- Every protected operation MUST reject missing, invalid, expired, revoked, or wrongly scoped credentials with **zero unauthenticated fallback**.
- Every consequential operation MUST pass through the designated authority boundary checking actor identity, role/permissions, requested operation, resource scope, policy constraints, E-Stop state, required approvals, and credential validity.
- Denied operations MUST produce **zero consequential side effects**.

## 5. Public Endpoint Policy
Every route without bearer auth MUST carry an explicit, reviewed, tested classification: `PUBLIC_INFORMATION`, `HEALTH_PROBE`, `LOCAL_DIAGNOSTIC`, `PAIRING_BOOTSTRAP`, or `OAUTH_CALLBACK`. Public routes MUST NOT expose secrets, tokens, private keys, PII, unauthorized operational data, or privileged execution capabilities.

## 6. Contract Parity & Negative Testing
Every release MUST verify parity of runtime routes, HTTP methods, auth declarations, request/response schemas, error codes, and CLI/MCP/REST authority. Negative tests MUST verify unauthorized operations cannot reach execution sinks (missing/invalid auth, insufficient permissions, E-Stop engaged, policy denial, approval timeout, client disconnect, audit persistence failure).

## 7. Evidence & Release Gate
Record commit SHA, test command, OS, runtime versions, passed/failed/skipped counts, exit code, security assertions, and artifact hashes. Skipped security tests MUST remain visible and MUST NOT be reported as `PASS`. Place releases on `HOLD` if any protected endpoint allows unauthenticated execution, any denied op produces side effects, runtime and contracts disagree, required security tests fail, or evidence is missing/unreproducible.

## 8. AI Agent Instructions & Required Final Report
When modifying VEKLOM code: discover affected interfaces → identify authority boundary → preserve fail-closed behavior → update contracts → add positive/negative tests → run verification → record exact results (never claim verification without execution, never invent benchmarks, never bypass controls). Conclude every security-relevant change with:
```text
Rule: VGS-API-001
Commit: <SHA>
Interfaces affected: <list>
Runtime verification: PASS | FAIL | NOT_RUN
Contract parity: PASS | FAIL | NOT_RUN
Authorization parity: PASS | FAIL | NOT_RUN
Negative tests: PASS | FAIL | NOT_RUN
Skipped tests: <count and reason>
Evidence: <artifact paths>
Release decision: KEEP | REVISE | HOLD
```
