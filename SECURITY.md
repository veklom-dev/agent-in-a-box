# Security Policy & Vulnerability Intake Contract

## Private Reporting Channel

Please report suspected security vulnerabilities privately through GitHub Private Vulnerability Reporting rather than opening public issues.

- **Initial acknowledgment SLA**: Within 5 business days.
- **Triage & reproduction**: Verified reports receive a coordinated disclosure timeline before publication.

## Threat Model

### In-Scope
- Sandbox escapes, host-storage bridge flaws, or XSS/injection defects in the playground shell or library bundles.
- Supply-chain integrity violations in build pipelines, lockfiles, or pinned CDN artifacts.
- Memory safety or denial-of-service defects in core rendering (`src/webgl/`, `src/webgpu/`, `src/strands/`) or audio addons (`p5.sound`).

### Out-of-Scope
- Untrusted user-authored sketches intentionally writing infinite loops or heavy allocations within their own sandboxed preview iframe.
- Automated scanner narratives or speculative reports lacking either a minimal offline reproduction or a concrete code-inspection trace.

## Reproduction & Code-Inspection Track

1. **Reproducible PoC**: Provide the exact affected version/commit SHA and a minimal offline test case runnable in an isolated container (`--network=none`).
2. **Code-Inspection Track**: When an offline harness is impractical for a clear security-boundary violation, provide the exact file path, line numbers, and broken invariant.
3. **CVE Policy**: CVEs are requested solely for verified boundary violations. Non-reproducing high-risk reports are routed to a rate-limited human quarantine digest for steward review.

## Coordinated Private Disclosure Contact

Please report suspected security vulnerabilities privately to **`security@veklom.com`** (or via GitHub Private Vulnerability Reporting when enabled) rather than opening a public issue. Do not include live secrets, private keys, or exploitable payloads in public issues or pull requests.
