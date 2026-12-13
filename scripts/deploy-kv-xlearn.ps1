<#
.SYNOPSIS
  Creates Cloudflare Workers KV Free namespaces (Preview & Production), configures MEDIA_KV bindings
  in wrangler.toml, backs up D1 Production, applies D1 migrations, builds, deploys Preview and Production
  for X-LEARN (`x-learn` -> https://x-learn-chz.pages.dev).

.DESCRIPTION
  Zero-cost deployment script for Codex / owner on Windows.
  Does NOT create a new Pages project, does NOT reset D1 Production, does NOT enable paid billing or R2,
  and does NOT require Cloudinary Secrets.

.PARAMETER PreviewBranch
  Git branch name to deploy to Cloudflare Pages Preview (default: fix/xlearn-v1.1.2-media-completion).

.PARAMETER SkipProduction
  Only configure KV, migrate Preview D1, and deploy Preview (skip Production deployment).

.PARAMETER DryRun
  Print planned commands without modifying Cloudflare resources.
#>
[CmdletBinding()]
param(
  [string]$ProjectName = "x-learn",
  [string]$PreviewBranch = "fix/xlearn-v1.1.2-media-completion",
  [string]$PreviewNamespaceTitle = "xlearn-media-kv-preview",
  [string]$ProductionNamespaceTitle = "xlearn-media-kv-prod",
  [switch]$SkipProduction,
  [switch]$DryRun
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

function Invoke-Step {
  param([string]$Label, [scriptblock]$Action)
  Write-Host "`n==> $Label" -ForegroundColor Cyan
  if ($DryRun) {
    Write-Host "[DRY RUN] $($Action.ToString().Trim())" -ForegroundColor Yellow
    return $null
  }
  return & $Action
}

function Ensure-KvNamespace {
  param([string]$Title)
  $listJson = npx wrangler kv namespace list 2>&1
  if ($LASTEXITCODE -ne 0) {
    throw "wrangler kv namespace list failed. Ensure you are logged in (`npx wrangler login`). Output: $listJson"
  }
  $namespaces = $listJson | ConvertFrom-Json
  $existing = $namespaces | Where-Object { $_.title -eq $Title } | Select-Object -First 1
  if ($existing) {
    Write-Host "Reusing existing KV namespace '$Title': $($existing.id)" -ForegroundColor Green
    return $existing.id
  }

  Write-Host "Creating KV namespace '$Title' (Workers KV Free)..." -ForegroundColor Green
  $createOut = npx wrangler kv namespace create $Title 2>&1 | Out-String
  if ($LASTEXITCODE -ne 0) {
    throw "Failed to create KV namespace '$Title': $createOut"
  }
  if ($createOut -match 'id\s*=\s*"([0-9a-f]{32})"') {
    return $Matches[1]
  }
  throw "Could not parse KV namespace ID from wrangler output:`n$createOut"
}

Write-Host "=== X-LEARN V1.1.2 — Cloudflare Workers KV Free Deployment ===" -ForegroundColor Magenta
Write-Host "Pages Project : $ProjectName (https://x-learn-chz.pages.dev)"
Write-Host "Preview Branch: $PreviewBranch"

# 1. Verify Wrangler auth
Invoke-Step "Verify Wrangler authentication" {
  npx wrangler whoami
  if ($LASTEXITCODE -ne 0) { throw "Wrangler is not authenticated. Run 'npx wrangler login' first." }
}

# 2. Create or reuse Preview & Production KV namespaces
$previewKvId = "DRY_RUN_PREVIEW_KV_ID"
$prodKvId = "DRY_RUN_PROD_KV_ID"
if (-not $DryRun) {
  $previewKvId = Ensure-KvNamespace -Title $PreviewNamespaceTitle
  $prodKvId = Ensure-KvNamespace -Title $ProductionNamespaceTitle
}

# 3. Patch wrangler.toml with real KV namespace IDs
Invoke-Step "Update wrangler.toml with MEDIA_KV namespace IDs" {
  $tomlPath = Join-Path (Get-Location) "wrangler.toml"
  $content = Get-Content -Raw -Encoding UTF8 $tomlPath
  $content = $content.Replace("REPLACE_WITH_PREVIEW_KV_NAMESPACE_ID", $previewKvId)
  $content = $content.Replace("REPLACE_WITH_PRODUCTION_KV_NAMESPACE_ID", $prodKvId)
  Set-Content -Path $tomlPath -Value $content -Encoding UTF8 -NoNewline
  Write-Host "Updated wrangler.toml: Preview=$previewKvId | Production=$prodKvId" -ForegroundColor Green
}

# 4. Apply D1 Preview migrations (0001..0019)
Invoke-Step "Apply D1 migrations to Preview (langson-connect-preview)" {
  npx wrangler d1 migrations apply langson-connect-preview --remote
  if ($LASTEXITCODE -ne 0) { throw "Preview D1 migration failed." }
}

# 5. Build application
Invoke-Step "Typecheck and build dist/" {
  npm run build
  if ($LASTEXITCODE -ne 0) { throw "npm run build failed." }
}

# 6. Deploy Preview to project x-learn
Invoke-Step "Deploy Preview ($PreviewBranch) to Cloudflare Pages project '$ProjectName'" {
  npx wrangler pages deploy dist --project-name $ProjectName --branch $PreviewBranch
  if ($LASTEXITCODE -ne 0) { throw "Preview deploy failed." }
}

Write-Host "`nPreview deployed! Verify on Preview URL:" -ForegroundColor Green
Write-Host "  - GET /api/media/capabilities -> { `"uploadEnabled`": true }"
Write-Host "  - Upload avatar (<=150 KB), post image (<=500 KB), post MP4 video (<=5 MB, <=60s)"
Write-Host "  - Verify Range 206 seeking & all 26 restored original images return HTTP 200"

if ($SkipProduction) {
  Write-Host "`n-SkipProduction specified. Stopping after Preview deployment." -ForegroundColor Yellow
  exit 0
}

# 7. Backup Production D1 BEFORE any migration
$stamp = Get-Date -Format "yyyyMMdd-HHmmss"
$backupFile = "backup-langson-connect-prod-pre-v1.1.2-$stamp.sql"
Invoke-Step "Backup D1 Production (langson-connect-prod -> $backupFile)" {
  npx wrangler d1 export langson-connect-prod --remote --output $backupFile
  if ($LASTEXITCODE -ne 0 -or -not (Test-Path $backupFile)) {
    throw "Production D1 backup failed! Aborting Production release."
  }
  $size = (Get-Item $backupFile).Length
  Write-Host "Backup saved: $backupFile ($size bytes)" -ForegroundColor Green
}

# 8. Apply D1 Production migrations (idempotent, preserves all user/community/CMS data)
Invoke-Step "Apply D1 migrations to Production (langson-connect-prod)" {
  npx wrangler d1 migrations apply langson-connect-prod --remote
  if ($LASTEXITCODE -ne 0) { throw "Production D1 migration failed." }
}

# 9. Deploy Production (main) to project x-learn
Invoke-Step "Deploy Production (main) to Cloudflare Pages project '$ProjectName'" {
  npx wrangler pages deploy dist --project-name $ProjectName --branch main
  if ($LASTEXITCODE -ne 0) { throw "Production deploy failed." }
}

Write-Host "`n=== PRODUCTION DEPLOY COMPLETE: https://x-learn-chz.pages.dev ===" -ForegroundColor Green
Write-Host "Reminder: Do NOT commit $backupFile to Git." -ForegroundColor Yellow
