# ============================================================
# set-render-env.ps1
# Sets PolyVault environment variables on a Render service via API.
#
# HOW TO USE:
#   1. Keep your secrets in .env.local (not committed)
#   2. Get your Render API key: https://dashboard.render.com/u/settings#api-keys
#   3. Get your Service ID from Render dashboard URL
#   4. Run: .\set-render-env.ps1 -ApiKey "rnd_..." -ServiceId "srv-..."
# ============================================================

param(
    [Parameter(Mandatory=$true)]
    [string]$ApiKey,

    [Parameter(Mandatory=$true)]
    [string]$ServiceId,

    [string]$EnvFile = ".env.local",

    # Optional override. If omitted, uses NEXT_PUBLIC_SITE_URL from EnvFile.
    [string]$SiteUrl
)

if (-not (Test-Path $EnvFile)) {
    Write-Error "Env file '$EnvFile' not found."
    exit 1
}

$localEnv = @{}
Get-Content $EnvFile | ForEach-Object {
    $line = $_.Trim()
    if (-not $line -or $line.StartsWith("#")) { return }

    $parts = $line -split "=", 2
    if ($parts.Count -ne 2) { return }

    $key = $parts[0].Trim()
    $value = $parts[1].Trim()
    $localEnv[$key] = $value
}

$requiredKeys = @(
    "NEXT_PUBLIC_SUPABASE_URL",
    "NEXT_PUBLIC_SUPABASE_ANON_KEY",
    "SUPABASE_SERVICE_ROLE_KEY",
    "R2_ACCOUNT_ID",
    "R2_ACCESS_KEY_ID",
    "R2_SECRET_ACCESS_KEY",
    "R2_BUCKET_NAME",
    "NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY",
    "STRIPE_SECRET_KEY",
    "STRIPE_WEBHOOK_SECRET"
)

$missing = @()
foreach ($k in $requiredKeys) {
    if (-not $localEnv.ContainsKey($k) -or [string]::IsNullOrWhiteSpace($localEnv[$k])) {
        $missing += $k
    }
}

if ($missing.Count -gt 0) {
    Write-Error "Missing required keys in ${EnvFile}: $($missing -join ', ')"
    exit 1
}

$resolvedSiteUrl = $SiteUrl
if ([string]::IsNullOrWhiteSpace($resolvedSiteUrl)) {
    if ($localEnv.ContainsKey("NEXT_PUBLIC_SITE_URL") -and -not [string]::IsNullOrWhiteSpace($localEnv["NEXT_PUBLIC_SITE_URL"])) {
        $resolvedSiteUrl = $localEnv["NEXT_PUBLIC_SITE_URL"]
    } else {
        $resolvedSiteUrl = "https://polyvault.onrender.com"
    }
}

$envVars = @(
    @{ key = "NODE_ENV";                            value = "production" }
    @{ key = "NEXT_PUBLIC_SUPABASE_URL";            value = $localEnv["NEXT_PUBLIC_SUPABASE_URL"] }
    @{ key = "NEXT_PUBLIC_SUPABASE_ANON_KEY";       value = $localEnv["NEXT_PUBLIC_SUPABASE_ANON_KEY"] }
    @{ key = "SUPABASE_SERVICE_ROLE_KEY";           value = $localEnv["SUPABASE_SERVICE_ROLE_KEY"] }
    @{ key = "NEXT_PUBLIC_SITE_URL";                value = $resolvedSiteUrl }
    @{ key = "R2_ACCOUNT_ID";                       value = $localEnv["R2_ACCOUNT_ID"] }
    @{ key = "R2_ACCESS_KEY_ID";                    value = $localEnv["R2_ACCESS_KEY_ID"] }
    @{ key = "R2_SECRET_ACCESS_KEY";                value = $localEnv["R2_SECRET_ACCESS_KEY"] }
    @{ key = "R2_BUCKET_NAME";                      value = $localEnv["R2_BUCKET_NAME"] }
    @{ key = "NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY";  value = $localEnv["NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY"] }
    @{ key = "STRIPE_SECRET_KEY";                   value = $localEnv["STRIPE_SECRET_KEY"] }
    @{ key = "STRIPE_WEBHOOK_SECRET";               value = $localEnv["STRIPE_WEBHOOK_SECRET"] }
)

$headers = @{
    "Authorization" = "Bearer $ApiKey"
    "Content-Type"  = "application/json"
}

$body = $envVars | ConvertTo-Json -Depth 5

Write-Host "Setting $($envVars.Count) environment variables on service $ServiceId ..." -ForegroundColor Cyan

try {
    $response = Invoke-RestMethod `
        -Uri "https://api.render.com/v1/services/$ServiceId/env-vars" `
        -Method PUT `
        -Headers $headers `
        -Body $body

    Write-Host "Done! Env vars set successfully." -ForegroundColor Green
    Write-Host "Render will redeploy automatically." -ForegroundColor Green
}
catch {
    Write-Error "Failed to set env vars on Render: $($_.Exception.Message)"
    exit 1
}
