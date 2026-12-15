#!/usr/bin/env pwsh
# Script to safely update VERIFIER_SECRET_KEY in .env
# DO NOT LOG OUTPUT - contains secret key

$ErrorActionPreference = "Stop"

Write-Host "🔐 Retrieving verifier secret key from keystore..." -ForegroundColor Cyan

# Get secret from Stellar CLI keystore
$VERIFIER_SECRET = stellar keys show verifier 2>&1

if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ Failed to retrieve verifier secret key" -ForegroundColor Red
    Write-Host "   Make sure 'verifier' identity exists in stellar keystore" -ForegroundColor Yellow
    Write-Host "   Location: %APPDATA%\soroban\identity\verifier.toml" -ForegroundColor Yellow
    exit 1
}

# Verify it's a valid secret key (starts with 'S')
if (-not ($VERIFIER_SECRET -match '^S[A-Z0-9]{55}$')) {
    Write-Host "❌ Retrieved value doesn't look like a valid Stellar secret key" -ForegroundColor Red
    exit 1
}

# Update .env file
$envPath = Join-Path $PSScriptRoot "..\..\.env"

if (-not (Test-Path $envPath)) {
    Write-Host "❌ .env file not found at: $envPath" -ForegroundColor Red
    exit 1
}

# Read current .env content
$envContent = Get-Content $envPath -Raw

# Replace the verifier secret key line
$envContent = $envContent -replace 'VERIFIER_SECRET_KEY=.*', "VERIFIER_SECRET_KEY=$VERIFIER_SECRET"

# Write back to .env
$envContent | Set-Content $envPath -NoNewline

Write-Host "✅ VERIFIER_SECRET_KEY updated in .env" -ForegroundColor Green
Write-Host ""
Write-Host "⚠️  SECURITY REMINDER:" -ForegroundColor Yellow
Write-Host "   - Never commit .env to git (already in .gitignore)" -ForegroundColor Yellow
Write-Host "   - Never log or print the secret key" -ForegroundColor Yellow
Write-Host "   - For production: use HSM or cloud KMS" -ForegroundColor Yellow
Write-Host ""
Write-Host "✅ Ready to start backend: cd apps/api && pnpm dev" -ForegroundColor Green
