# VEKLOM Client Edition — Windows Native Desktop (.exe / .msi / .msix)

This package wraps the calm **VEKLOM Agent In A Box** client studio into a native Windows 11 desktop application using the Rust/Tauri v2 shell located in `/src-tauri/` (WebView2 runtime, no bundled Chromium bloat, signed installer support).

## What the Client Gets
- **Calm, uncluttered workspace**: Live visual canvas + AI code & simulation studio with zero enterprise clutter visible by default.
- **3-Level Pocket Knife Drawer**: Starts in `Simple` mode (`Cartridges` + `5-Step Proof`) with opt-in `Advanced` and `Evidence` modes.
- **Local-First Windows Packaging**: Uses `/src-tauri/tauri.conf.json` and Windows WebView2 to produce:
  - Standalone portable / installer `.exe` (NSIS)
  - Enterprise Group Policy / Intune `.msi` (WiX)
  - Microsoft Store / Windows App SDK `.msix` (optional signing step)

## Quick Build on Windows 11 (HP ProBook 440 G8 or Any x64 Machine)

1. Install prerequisites once:
   - Node.js 20+ LTS
   - Rust (`rustup`) + MSVC Build Tools (`Desktop development with C++`)
   - WebView2 Runtime (pre-installed on Windows 11)
2. Run the PowerShell build script from the repository root:

```powershell
pwsh -ExecutionPolicy Bypass -File .\packages\client-windows\build-windows-exe.ps1
```

Optional white-label tenant build:

```powershell
pwsh -ExecutionPolicy Bypass -File .\packages\client-windows\build-windows-exe.ps1 `
  -TenantConfig .\packages\client-windows\white-label.config.example.json
```

## Non-Waivable Safety Invariants (All Client & White-Label Builds)
Every client and white-label build enforces three immutable invariants validated via `POST /api/white-label/validate`:
1. `enforcePlane2Gate: true` — Deterministic bitwise safety inspection before execution.
2. `enforceEpochEStop: true` — Zone 1 Human E-Stop (HTTP 423 Locked) cannot be bypassed.
3. `preserveP5LgplAttribution: true` — Dynamic loading and LGPL-2.1 notice for unmodified `p5.min.js`.
