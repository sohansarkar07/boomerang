#!/usr/bin/env pwsh
# Quick-start script for testnet development
# Starts both backend API and frontend dev servers

$ErrorActionPreference = "Stop"

Write-Host "🚀 Boomerang Testnet Development Environment" -ForegroundColor Cyan
Write-Host "=============================================" -ForegroundColor Cyan
Write-Host ""

# Check if .env has required variables
$envPath = Join-Path $PSScriptRoot "..\.env"
$envContent = Get-Content $envPath -Raw

$requiredVars = @(
    'ESCROW_CONTRACT_ID',
    'VERIFIER_PUBLIC_KEY',
    'VERIFIER_SECRET_KEY',
    'DATABASE_URL'
)

Write-Host "🔍 Checking configuration..." -ForegroundColor Yellow
$missingVars = @()

foreach ($var in $requiredVars) {
    if ($envContent -match "$var=\s*$" -or $envContent -notmatch $var) {
        $missingVars += $var
    }
}

if ($missingVars.Count -gt 0) {
    Write-Host "❌ Missing required environment variables:" -ForegroundColor Red
    foreach ($var in $missingVars) {
        Write-Host "   - $var" -ForegroundColor Red
    }
    Write-Host ""
    Write-Host "Please update D:\Boomerang\.env with required values" -ForegroundColor Yellow
    
    if ($missingVars -contains 'VERIFIER_SECRET_KEY') {
        Write-Host ""
        Write-Host "To set VERIFIER_SECRET_KEY, run:" -ForegroundColor Cyan
        Write-Host "   .\scripts\update-verifier-secret.ps1" -ForegroundColor White
    }
    
    exit 1
}

Write-Host "✅ Configuration verified" -ForegroundColor Green
Write-Host ""

# Display contract info
$contractId = ($envContent | Select-String -Pattern 'ESCROW_CONTRACT_ID=(.+)').Matches.Groups[1].Value.Trim()
$verifierPublic = ($envContent | Select-String -Pattern 'VERIFIER_PUBLIC_KEY=(.+)').Matches.Groups[1].Value.Trim()

Write-Host "📋 Contract Configuration:" -ForegroundColor Cyan
Write-Host "   Contract ID: $contractId" -ForegroundColor White
Write-Host "   Verifier:    $verifierPublic" -ForegroundColor White
Write-Host "   Network:     Stellar Testnet" -ForegroundColor White
Write-Host ""

# Check if ports are available
$apiPort = 3001
$webPort = 5173

$apiInUse = Get-NetTCPConnection -LocalPort $apiPort -State Listen -ErrorAction SilentlyContinue
$webInUse = Get-NetTCPConnection -LocalPort $webPort -State Listen -ErrorAction SilentlyContinue

if ($apiInUse) {
    Write-Host "⚠️  Port $apiPort (API) is already in use" -ForegroundColor Yellow
    Write-Host "   Kill the existing process or use a different port" -ForegroundColor Yellow
    exit 1
}

if ($webInUse) {
    Write-Host "⚠️  Port $webPort (Frontend) is already in use" -ForegroundColor Yellow
    Write-Host "   Kill the existing process or use a different port" -ForegroundColor Yellow
    exit 1
}

Write-Host "✅ Ports available" -ForegroundColor Green
Write-Host ""

# Start backend API
Write-Host "🔧 Starting Backend API..." -ForegroundColor Cyan
$apiPath = Join-Path $PSScriptRoot "..\apps\api"

Start-Process pwsh -ArgumentList "-NoExit", "-Command", @"
cd '$apiPath'
Write-Host '🔧 Backend API Server' -ForegroundColor Green
Write-Host '=====================' -ForegroundColor Green
Write-Host ''
pnpm dev
"@ -WindowStyle Normal

Start-Sleep -Seconds 3

# Start frontend dev server
Write-Host "🌐 Starting Frontend Dev Server..." -ForegroundColor Cyan
$webPath = Join-Path $PSScriptRoot "..\apps\web"

Start-Process pwsh -ArgumentList "-NoExit", "-Command", @"
cd '$webPath'
Write-Host '🌐 Frontend Dev Server' -ForegroundColor Blue
Write-Host '=====================' -ForegroundColor Blue
Write-Host ''
pnpm dev
"@ -WindowStyle Normal

Start-Sleep -Seconds 2

Write-Host ""
Write-Host "✅ Development servers started!" -ForegroundColor Green
Write-Host ""
Write-Host "📱 Frontend:  http://localhost:5173" -ForegroundColor Cyan
Write-Host "🔧 Backend:   http://localhost:3001" -ForegroundColor Cyan
Write-Host "💾 Database:  Neon PostgreSQL" -ForegroundColor Cyan
Write-Host ""
Write-Host "📖 Next Steps:" -ForegroundColor Yellow
Write-Host "   1. Install Varial/Freighter wallet extension" -ForegroundColor White
Write-Host "   2. Create testnet wallet" -ForegroundColor White
Write-Host "   3. Fund wallet: https://friendbot.stellar.org" -ForegroundColor White
Write-Host "   4. Add USDC trustline" -ForegroundColor White
Write-Host "   5. Navigate to http://localhost:5173" -ForegroundColor White
Write-Host "   6. Connect wallet and test payment" -ForegroundColor White
Write-Host ""
Write-Host "📚 Documentation: docs/PHASE_2B_FIRST_TRANSACTION.md" -ForegroundColor Cyan
Write-Host ""
Write-Host "Press any key to open browser..." -ForegroundColor Yellow
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")

Start-Process "http://localhost:5173"

Write-Host ""
Write-Host "✨ Happy testing!" -ForegroundColor Green
