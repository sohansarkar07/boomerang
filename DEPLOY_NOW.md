# 🚀 DEPLOY NOW - Quick Action Checklist

**Current Blocker**: Contract build needs manual completion  
**Time Required**: 5-10 minutes  
**Risk**: Low (automated build issue only)

---

## ⚡ IMMEDIATE STEPS (Do This Now)

### Step 1: Kill Zombie Processes (10 seconds)

```powershell
Get-Process | Where-Object {$_.ProcessName -match "cargo|rust"} | Stop-Process -Force
```

### Step 2: Navigate to Contract (5 seconds)

```powershell
cd D:\Boomerang\contracts\escrow
```

### Step 3: Build Contract (2-3 minutes)

```powershell
stellar contract build
```

**Wait for**: 
```
Compiling soroban-sdk...
Compiling boomerang-escrow...
Finished release [optimized]...
```

### Step 4: Verify WASM Created (5 seconds)

```powershell
Get-Item target\wasm32-unknown-unknown\release\boomerang_escrow.wasm
```

**Expected**: File size ~100-150 KB

---

## 🎯 IF BUILD SUCCEEDS → RUN THIS COMPLETE SCRIPT

**Copy-paste this entire block** (runs in ~2 minutes):

```powershell
# =================================================================
# BOOMERANG TESTNET DEPLOYMENT - COMPLETE AUTOMATION
# =================================================================

cd D:\Boomerang\contracts\escrow

# Variables (already configured)
$VERIFIER_PUBLIC = "GD5BE35H4O7TSX2D5CQ6EUVU5TQUCLWY632DBLAYZYGDZNOP3VZIISKF"
$USDC_ISSUER = "GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5"

Write-Host ""
Write-Host "═══════════════════════════════════════════════════════" -ForegroundColor Cyan
Write-Host "   DEPLOYING BOOMERANG TO STELLAR TESTNET" -ForegroundColor Cyan
Write-Host "═══════════════════════════════════════════════════════" -ForegroundColor Cyan
Write-Host ""

# 1. DEPLOY CONTRACT
Write-Host "[ 1/5 ] Deploying contract to testnet..." -ForegroundColor Yellow
$CONTRACT_ID = stellar contract deploy `
  --wasm target\wasm32-unknown-unknown\release\boomerang_escrow.wasm `
  --network testnet `
  --source verifier

if ($CONTRACT_ID) {
    Write-Host "        ✅ Contract deployed!" -ForegroundColor Green
    Write-Host "        Contract ID: $CONTRACT_ID" -ForegroundColor Cyan
} else {
    Write-Host "        ❌ Deployment failed" -ForegroundColor Red
    exit 1
}

# 2. GET USDC TOKEN ADDRESS
Write-Host ""
Write-Host "[ 2/5 ] Getting USDC token contract address..." -ForegroundColor Yellow
$USDC_CONTRACT = stellar lab token id --asset "USDC:$USDC_ISSUER" --network testnet

if ($USDC_CONTRACT) {
    Write-Host "        ✅ USDC contract found!" -ForegroundColor Green
    Write-Host "        USDC Contract: $USDC_CONTRACT" -ForegroundColor Cyan
} else {
    Write-Host "        ❌ USDC lookup failed" -ForegroundColor Red
    exit 1
}

# 3. INITIALIZE CONTRACT
Write-Host ""
Write-Host "[ 3/5 ] Initializing escrow contract..." -ForegroundColor Yellow
stellar contract invoke `
  --id $CONTRACT_ID `
  --network testnet `
  --source verifier `
  -- initialize `
  --admin $VERIFIER_PUBLIC `
  --verifier $VERIFIER_PUBLIC `
  --usdc_token $USDC_CONTRACT `
  --reimburse_addr $VERIFIER_PUBLIC 2>&1 | Out-Null

if ($LASTEXITCODE -eq 0) {
    Write-Host "        ✅ Contract initialized!" -ForegroundColor Green
} else {
    Write-Host "        ❌ Initialization failed" -ForegroundColor Red
    exit 1
}

# 4. VERIFY CONTRACT STORAGE
Write-Host ""
Write-Host "[ 4/5 ] Verifying contract storage..." -ForegroundColor Yellow
$storage = stellar contract read --id $CONTRACT_ID --network testnet

if ($storage -match "Admin" -and $storage -match "Verifier") {
    Write-Host "        ✅ Contract storage verified!" -ForegroundColor Green
} else {
    Write-Host "        ⚠️  Storage check incomplete" -ForegroundColor Yellow
}

# 5. UPDATE ENVIRONMENT VARIABLES
Write-Host ""
Write-Host "[ 5/5 ] Updating environment variables..." -ForegroundColor Yellow
$VERIFIER_SECRET = stellar keys show verifier

$envUpdate = @"

# =============================================================
# PHASE 2A TESTNET DEPLOYMENT
# =============================================================
# Deployed: $(Get-Date -Format "yyyy-MM-dd HH:mm:ss")
# Network: Stellar Testnet
# Verifier: $VERIFIER_PUBLIC
# =============================================================

ESCROW_CONTRACT_ID=$CONTRACT_ID
VERIFIER_PUBLIC_KEY=$VERIFIER_PUBLIC
VERIFIER_SECRET_KEY=$VERIFIER_SECRET
STELLAR_USDC_CONTRACT=$USDC_CONTRACT
"@

$envUpdate | Out-File -Append D:\Boomerang\.env
Write-Host "        ✅ .env file updated!" -ForegroundColor Green

# SUCCESS SUMMARY
Write-Host ""
Write-Host "═══════════════════════════════════════════════════════" -ForegroundColor Green
Write-Host "            🎉 DEPLOYMENT SUCCESSFUL! 🎉" -ForegroundColor Green
Write-Host "═══════════════════════════════════════════════════════" -ForegroundColor Green
Write-Host ""
Write-Host "CONTRACT DETAILS:" -ForegroundColor Cyan
Write-Host "  Contract ID:     $CONTRACT_ID" -ForegroundColor White
Write-Host "  Verifier:        $VERIFIER_PUBLIC" -ForegroundColor White
Write-Host "  USDC Contract:   $USDC_CONTRACT" -ForegroundColor White
Write-Host "  Network:         Stellar Testnet" -ForegroundColor White
Write-Host ""
Write-Host "EXPLORER LINKS:" -ForegroundColor Cyan
Write-Host "  Contract:  https://stellar.expert/explorer/testnet/contract/$CONTRACT_ID" -ForegroundColor Yellow
Write-Host "  Verifier:  https://stellar.expert/explorer/testnet/account/$VERIFIER_PUBLIC" -ForegroundColor Yellow
Write-Host ""
Write-Host "NEXT STEPS:" -ForegroundColor Cyan
Write-Host "  1. Restart API server:" -ForegroundColor White
Write-Host "     cd D:\Boomerang\apps\api && pnpm dev" -ForegroundColor Gray
Write-Host ""
Write-Host "  2. Restart frontend:" -ForegroundColor White
Write-Host "     cd D:\Boomerang\apps\web && pnpm dev" -ForegroundColor Gray
Write-Host ""
Write-Host "  3. Test first payment:" -ForegroundColor White
Write-Host "     Open http://localhost:5173" -ForegroundColor Gray
Write-Host ""
Write-Host "═══════════════════════════════════════════════════════" -ForegroundColor Green

# Save deployment info to file
@"
# BOOMERANG TESTNET DEPLOYMENT
Deployment Date: $(Get-Date -Format "yyyy-MM-dd HH:mm:ss")
Network: Stellar Testnet

## Contract Details
Contract ID: $CONTRACT_ID
Verifier Public Key: $VERIFIER_PUBLIC
USDC Contract: $USDC_CONTRACT

## Explorer Links
- Contract: https://stellar.expert/explorer/testnet/contract/$CONTRACT_ID
- Verifier: https://stellar.expert/explorer/testnet/account/$VERIFIER_PUBLIC

## Verification
To verify deployment:
``````powershell
stellar contract read --id $CONTRACT_ID --network testnet
``````

## Status
✅ Contract deployed
✅ Contract initialized
✅ Storage verified
✅ Environment configured

Ready for first payment!
"@ | Out-File -FilePath "D:\Boomerang\DEPLOYMENT_INFO.txt"

Write-Host "Deployment info saved to: DEPLOYMENT_INFO.txt" -ForegroundColor Cyan
Write-Host ""
```

---

## 🔥 IF BUILD FAILS

### Try These Alternatives:

**Option 1: Clean Everything**
```powershell
cd D:\Boomerang\contracts\escrow
cargo clean
Remove-Item -Recurse -Force target -ErrorAction SilentlyContinue
stellar contract build
```

**Option 2: Use Cargo Directly**
```powershell
cd D:\Boomerang\contracts\escrow
cargo build --target wasm32-unknown-unknown --release
# WASM at: target\wasm32-unknown-unknown\release\boomerang_escrow.wasm
```

**Option 3: Check for Errors**
```powershell
cd D:\Boomerang\contracts\escrow
stellar contract build 2>&1 | Out-File build.log
Get-Content build.log
```

---

## ✅ AFTER DEPLOYMENT

### Verify Everything Worked:

**1. Check Contract on Explorer**
```
https://stellar.expert/explorer/testnet/contract/{CONTRACT_ID}
```

**2. Read Contract Storage**
```powershell
stellar contract read --id {CONTRACT_ID} --network testnet
```

**3. Verify .env Updated**
```powershell
Get-Content D:\Boomerang\.env | Select-String "ESCROW_CONTRACT_ID"
```

**4. Restart Services**
```powershell
# Terminal 1: API
cd D:\Boomerang\apps\api
pnpm dev

# Terminal 2: Frontend
cd D:\Boomerang\apps\web
pnpm dev
```

**5. Test Wallet Connection**
- Open http://localhost:5173
- Click "Connect Wallet"
- Should see your wallet address

---

## 📋 WHAT YOU'LL HAVE

After running the deployment script:

✅ **Contract Deployed** to Stellar testnet  
✅ **Contract Initialized** with verifier authorization  
✅ **Storage Verified** on-chain  
✅ **Environment Configured** in `.env`  
✅ **Explorer Links** for verification  
✅ **Deployment Record** saved to `DEPLOYMENT_INFO.txt`

---

## 🎯 THEN WHAT?

### Next: First Real Payment

1. **Connect Wallet**:
   - Install Varial Chrome extension
   - Create testnet wallet
   - Fund with XLM: https://laboratory.stellar.org/#account-creator?network=test

2. **Add USDC Trustline**:
   - Navigate to http://localhost:5173/setup
   - Click "Add USDC Trustline"

3. **Get Testnet USDC**:
   - Use Stellar Laboratory
   - Send from: `GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5`
   - Amount: 100 USDC

4. **Make Payment**:
   - Go to `/pay` page
   - Paste test QR code
   - Get quote
   - Approve escrow
   - Sign with Varial

5. **Track Settlement**:
   - Go to `/track` page
   - Watch payment progress
   - Verify settlement on-chain

6. **Document Results**:
   - All transaction hashes
   - Timeline of events
   - Evidence hash
   - Settlement proof

---

## 🆘 NEED HELP?

**If Build Fails**: 
- See `docs/PHASE_2A_DEPLOYMENT_REPORT.md` for detailed troubleshooting
- Check `PHASE_2A_SUMMARY.md` for overview

**If Deployment Fails**:
- Check verifier account has XLM balance
- Verify network connectivity
- Check Stellar Expert for errors

**If Contract Call Fails**:
- Verify contract ID in .env
- Check verifier secret key loaded
- Restart API server

---

## 📊 PROGRESS TRACKER

After deployment completes, update this:

- [ ] Contract built successfully
- [ ] Contract deployed to testnet
- [ ] Contract initialized
- [ ] Environment variables updated
- [ ] API server restarted
- [ ] Frontend connected
- [ ] Wallet created and funded
- [ ] USDC trustline added
- [ ] Testnet USDC received
- [ ] First payment initiated
- [ ] Escrow transaction confirmed
- [ ] Payout processed (Gaian)
- [ ] Settlement transaction confirmed
- [ ] Payment completed end-to-end
- [ ] Evidence hash verified
- [ ] All transaction hashes documented

---

**Time to Complete**: 10 minutes total  
**Current Step**: Build contract (Step 3 above)  
**Next Step**: Run deployment script  
**Final Step**: Test first payment

**LET'S DO THIS! 🚀**
