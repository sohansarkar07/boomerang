# ==========================================
# BOOMERANG - Deploy to Vercel Script
# ==========================================

Write-Host ""
Write-Host "════════════════════════════════════════════════════════════" -ForegroundColor Cyan
Write-Host "  🚀 BOOMERANG - Vercel Deployment Helper" -ForegroundColor Cyan
Write-Host "════════════════════════════════════════════════════════════" -ForegroundColor Cyan
Write-Host ""

# Check if Vercel CLI is installed
Write-Host "1️⃣  Checking Vercel CLI..." -ForegroundColor Yellow
$vercelInstalled = Get-Command vercel -ErrorAction SilentlyContinue

if (-not $vercelInstalled) {
    Write-Host "   ❌ Vercel CLI not found!" -ForegroundColor Red
    Write-Host ""
    Write-Host "   Installing Vercel CLI..." -ForegroundColor Yellow
    npm install -g vercel
    Write-Host "   ✅ Vercel CLI installed!" -ForegroundColor Green
} else {
    Write-Host "   ✅ Vercel CLI found!" -ForegroundColor Green
}

Write-Host ""
Write-Host "2️⃣  Checking git status..." -ForegroundColor Yellow
$gitStatus = git status --porcelain

if ($gitStatus) {
    Write-Host "   ⚠️  You have uncommitted changes!" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "   Do you want to commit them? (y/n): " -NoNewline -ForegroundColor Yellow
    $commit = Read-Host
    
    if ($commit -eq "y") {
        git add vercel.json .vercelignore .env.vercel.example
        git commit -m "chore: Add Vercel deployment configuration"
        git push origin main
        Write-Host "   ✅ Changes committed and pushed!" -ForegroundColor Green
    }
} else {
    Write-Host "   ✅ Git is clean!" -ForegroundColor Green
}

Write-Host ""
Write-Host "3️⃣  Deployment Options:" -ForegroundColor Yellow
Write-Host ""
Write-Host "   A) Deploy via Vercel CLI (Quick)" -ForegroundColor Cyan
Write-Host "   B) Open Vercel Dashboard (Manual)" -ForegroundColor Cyan
Write-Host "   C) View Deployment Guide" -ForegroundColor Cyan
Write-Host "   Q) Quit" -ForegroundColor Gray
Write-Host ""
Write-Host "   Choose option: " -NoNewline -ForegroundColor Yellow
$option = Read-Host

switch ($option.ToUpper()) {
    "A" {
        Write-Host ""
        Write-Host "   🚀 Deploying to Vercel..." -ForegroundColor Green
        Write-Host ""
        
        # Login first
        Write-Host "   Logging in to Vercel..." -ForegroundColor Yellow
        vercel login
        
        Write-Host ""
        Write-Host "   Starting deployment..." -ForegroundColor Yellow
        vercel
        
        Write-Host ""
        Write-Host "   ✅ Deployment started!" -ForegroundColor Green
        Write-Host ""
        Write-Host "   📝 Next steps:" -ForegroundColor Yellow
        Write-Host "      1. Set environment variables in Vercel dashboard"
        Write-Host "      2. Redeploy: vercel --prod"
        Write-Host "      3. Visit your site!"
        Write-Host ""
    }
    
    "B" {
        Write-Host ""
        Write-Host "   Opening Vercel Dashboard..." -ForegroundColor Green
        Start-Process "https://vercel.com/new"
        Write-Host ""
        Write-Host "   📝 Steps in Vercel Dashboard:" -ForegroundColor Yellow
        Write-Host "      1. Click 'Import Project'"
        Write-Host "      2. Select your GitHub repository"
        Write-Host "      3. Configure build settings:"
        Write-Host "         - Framework: Vite"
        Write-Host "         - Root Directory: apps/web"
        Write-Host "         - Build Command: pnpm build"
        Write-Host "         - Output Directory: dist"
        Write-Host "      4. Add environment variables from .env.vercel.example"
        Write-Host "      5. Click 'Deploy'!"
        Write-Host ""
    }
    
    "C" {
        Write-Host ""
        Write-Host "   Opening Deployment Guide..." -ForegroundColor Green
        Start-Process "VERCEL_DEPLOYMENT_GUIDE.md"
        Write-Host ""
    }
    
    "Q" {
        Write-Host ""
        Write-Host "   Goodbye! 👋" -ForegroundColor Gray
        Write-Host ""
        exit
    }
    
    default {
        Write-Host ""
        Write-Host "   ❌ Invalid option!" -ForegroundColor Red
        Write-Host ""
    }
}

Write-Host ""
Write-Host "════════════════════════════════════════════════════════════" -ForegroundColor Cyan
Write-Host "  📚 For detailed guide, see: VERCEL_DEPLOYMENT_GUIDE.md" -ForegroundColor Cyan
Write-Host "════════════════════════════════════════════════════════════" -ForegroundColor Cyan
Write-Host ""
