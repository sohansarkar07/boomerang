# MPC Wallet Creation - Diagnostic Script
# Run this to check if everything is configured correctly

Write-Host "`n════════════════════════════════════════" -ForegroundColor Cyan
Write-Host "   MPC Wallet Setup Diagnostic" -ForegroundColor Cyan
Write-Host "════════════════════════════════════════`n" -ForegroundColor Cyan

$allGood = $true

# Check 1: API Server
Write-Host "1. Checking API Server..." -ForegroundColor Yellow
try {
    $response = Invoke-WebRequest -Uri "http://localhost:3001/api/health" -TimeoutSec 2 -ErrorAction Stop
    if ($response.StatusCode -eq 200) {
        Write-Host "   ✅ API Server is running on port 3001" -ForegroundColor Green
    }
} catch {
    Write-Host "   ❌ API Server is NOT running" -ForegroundColor Red
    Write-Host "      Start it with: cd apps/api && pnpm dev" -ForegroundColor Yellow
    $allGood = $false
}

# Check 2: .env file exists
Write-Host "`n2. Checking .env file..." -ForegroundColor Yellow
$envPath = "apps\api\.env"
if (Test-Path $envPath) {
    Write-Host "   ✅ .env file exists" -ForegroundColor Green
    
    # Check 3: Fystack configuration
    Write-Host "`n3. Checking Fystack configuration..." -ForegroundColor Yellow
    $envContent = Get-Content $envPath -Raw
    
    if ($envContent -match "FYSTACK_ENABLED=true") {
        Write-Host "   ✅ FYSTACK_ENABLED=true" -ForegroundColor Green
    } else {
        Write-Host "   ❌ FYSTACK_ENABLED not set to true" -ForegroundColor Red
        $allGood = $false
    }
    
    if ($envContent -match "FYSTACK_API_KEY=(.+)") {
        $keyLength = $matches[1].Trim().Length
        if ($keyLength -gt 10) {
            Write-Host "   ✅ FYSTACK_API_KEY is set ($keyLength chars)" -ForegroundColor Green
            Write-Host "      Note: Make sure this is a WORKSPACE-scoped key" -ForegroundColor Yellow
        } else {
            Write-Host "   ❌ FYSTACK_API_KEY seems invalid (too short)" -ForegroundColor Red
            $allGood = $false
        }
    } else {
        Write-Host "   ❌ FYSTACK_API_KEY not found" -ForegroundColor Red
        $allGood = $false
    }
} else {
    Write-Host "   ❌ .env file not found at $envPath" -ForegroundColor Red
    Write-Host "      Copy .env.example to .env and configure it" -ForegroundColor Yellow
    $allGood = $false
}

# Check 4: Database
Write-Host "`n4. Checking Database..." -ForegroundColor Yellow
$dbPath = "apps\api\prisma\dev.db"
if (Test-Path $dbPath) {
    Write-Host "   ✅ Database file exists" -ForegroundColor Green
} else {
    Write-Host "   ⚠️  Database file not found" -ForegroundColor Yellow
    Write-Host "      Run: cd apps/api && pnpm prisma migrate dev" -ForegroundColor Yellow
}

# Check 5: Frontend server
Write-Host "`n5. Checking Frontend Server..." -ForegroundColor Yellow
try {
    $response = Invoke-WebRequest -Uri "http://localhost:5173" -TimeoutSec 2 -ErrorAction Stop
    if ($response.StatusCode -eq 200) {
        Write-Host "   ✅ Frontend is running on port 5173" -ForegroundColor Green
    }
} catch {
    Write-Host "   ⚠️  Frontend is NOT running" -ForegroundColor Yellow
    Write-Host "      Start it with: cd apps/web && pnpm dev" -ForegroundColor Yellow
}

# Check 6: Node modules
Write-Host "`n6. Checking Dependencies..." -ForegroundColor Yellow
if (Test-Path "node_modules") {
    Write-Host "   ✅ node_modules exists" -ForegroundColor Green
} else {
    Write-Host "   ❌ node_modules not found" -ForegroundColor Red
    Write-Host "      Run: pnpm install" -ForegroundColor Yellow
    $allGood = $false
}

# Summary
Write-Host "`n════════════════════════════════════════" -ForegroundColor Cyan
if ($allGood) {
    Write-Host "   ✅ All Checks Passed!" -ForegroundColor Green
    Write-Host "`n   Try creating a wallet at:" -ForegroundColor White
    Write-Host "   http://localhost:5173/institutional`n" -ForegroundColor Cyan
} else {
    Write-Host "   ⚠️  Some Issues Found" -ForegroundColor Yellow
    Write-Host "`n   Fix the ❌ items above and try again`n" -ForegroundColor White
}
Write-Host "════════════════════════════════════════`n" -ForegroundColor Cyan

# Next steps
Write-Host "Next Steps:" -ForegroundColor Yellow
Write-Host "1. Make sure API server is running: cd apps/api && pnpm dev" -ForegroundColor White
Write-Host "2. Make sure frontend is running: cd apps/web && pnpm dev" -ForegroundColor White
Write-Host "3. Open browser console (F12) and check for errors" -ForegroundColor White
Write-Host "4. See WALLET_CREATION_TROUBLESHOOTING.md for detailed help`n" -ForegroundColor White
