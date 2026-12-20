# Restart API Server Script
# This kills the old API server and starts a fresh one

Write-Host "🔄 Restarting BOOMERANG API Server..." -ForegroundColor Cyan
Write-Host ""

# Kill any existing Node processes running from Boomerang directory
Write-Host "1️⃣  Stopping old API server..." -ForegroundColor Yellow
$processes = Get-Process node -ErrorAction SilentlyContinue | Where-Object {
    $_.Path -like "*Boomerang*"
}

if ($processes) {
    $processes | Stop-Process -Force
    Write-Host "   ✅ Stopped $($processes.Count) Node process(es)" -ForegroundColor Green
    Start-Sleep -Seconds 2
} else {
    Write-Host "   ℹ️  No running Node processes found" -ForegroundColor Gray
}

Write-Host ""
Write-Host "2️⃣  Starting fresh API server..." -ForegroundColor Yellow
Write-Host ""
Write-Host "   📂 Directory: d:\Boomerang\apps\api" -ForegroundColor Gray
Write-Host "   🚀 Command: pnpm dev" -ForegroundColor Gray
Write-Host ""
Write-Host "─────────────────────────────────────────" -ForegroundColor DarkGray
Write-Host ""

# Navigate and start
Set-Location "d:\Boomerang\apps\api"
& pnpm dev
