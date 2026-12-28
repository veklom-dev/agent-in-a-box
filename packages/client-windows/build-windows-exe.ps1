<#
.SYNOPSIS
  Builds the VEKLOM Agent In A Box native Windows desktop package (.exe / .msi) via Tauri v2.
.DESCRIPTION
  1. Validates Node.js, Rust (cargo), and optional White-Label tenant configuration.
  2. Runs TypeScript verification and deterministic unit tests.
  3. Compiles the Vite production bundle (dist/).
  4. Invokes Tauri CLI against /src-tauri to generate NSIS (.exe) and WiX (.msi) installers.
#>

[CmdletBinding()]
param(
  [string]$TenantConfig = "",
  [switch]$SkipTests,
  [switch]$DryRun
)

$ErrorActionPreference = "Stop"
$RepoRoot = Resolve-Path (Join-Path $PSScriptRoot "..\..")
Set-Location $RepoRoot

Write-Host "=== VEKLOM Windows Native Build Pipeline ===" -ForegroundColor Cyan
Write-Host "Repository Root: $RepoRoot"

# 1. Validate White-Label Tenant Config if provided
if ($TenantConfig -ne "") {
  if (-not (Test-Path $TenantConfig)) {
    throw "TenantConfig not found: $TenantConfig"
  }
  $cfg = Get-Content $TenantConfig -Raw | ConvertFrom-Json
  if ($cfg.enforcePlane2Gate -eq $false -or $cfg.enforceEpochEStop -eq $false -or $cfg.preserveP5LgplAttribution -eq $false) {
    throw "BUILD BLOCKED: Non-waivable VEKLOM safety or LGPL-2.1 invariants cannot be disabled in white-label config."
  }
  $env:VEKLOM_TENANT_ID = [string]$cfg.tenantId
  $env:VEKLOM_TENANT_BRAND_NAME = [string]$cfg.brandName
  Write-Host "Validated White-Label Tenant: $($cfg.brandName) ($($cfg.tenantId))" -ForegroundColor Green
}

# 2. Verify toolchain presence
$requiredTools = @("node", "npm", "cargo")
foreach ($tool in $requiredTools) {
  if (-not (Get-Command $tool -ErrorAction SilentlyContinue)) {
    if ($DryRun) {
      Write-Warning "Missing tool '$tool' (continuing because -DryRun was passed)."
    } else {
      throw "Required build tool '$tool' is not installed on PATH."
    }
  }
}

if ($DryRun) {
  Write-Host "[DryRun] Toolchain and config checks completed cleanly." -ForegroundColor Yellow
  exit 0
}

# 3. Deterministic test gate
if (-not $SkipTests) {
  Write-Host "Running VEKLOM deterministic test suite..." -ForegroundColor Cyan
  npx --yes tsx --test lib/*.test.ts
  if ($LASTEXITCODE -ne 0) { throw "Unit tests failed. Aborting Windows build." }
}

# 4. Build compiled frontend assets
Write-Host "Building production frontend bundle (dist/)..." -ForegroundColor Cyan
npm run build
if ($LASTEXITCODE -ne 0) { throw "Frontend Vite build failed." }

# 5. Build native Windows .exe / .msi via Tauri v2 (/src-tauri)
Write-Host "Packaging native Windows installers via Tauri v2..." -ForegroundColor Cyan
npx --yes @tauri-apps/cli build --bundles nsis,msi
if ($LASTEXITCODE -ne 0) { throw "Tauri Windows bundle build failed." }

Write-Host ""
Write-Host "BUILD COMPLETE! Artifacts generated under:" -ForegroundColor Green
Write-Host "  src-tauri\target\release\bundle\nsis\*.exe"
Write-Host "  src-tauri\target\release\bundle\msi\*.msi"
