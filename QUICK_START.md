# Boomerang - Quick Start Guide

**Goal**: Deploy Boomerang to Stellar testnet in 30 minutes

---

## Prerequisites Check

```powershell
# 1. Verify Rust installed
rustc --version  # Should show 1.88 or higher ✅

# 2. Install Stellar CLI (choose ONE option below)
```

### Option A: Windows Installer (Fastest)
```powershell
# Download and run
Invoke-WebRequest -Uri "https://github.com/stellar/stellar-cli/releases/download/v30.0.1/stellar-cli-installer-30.0.1-x86_64-pc-windows-msvc.exe" -OutFile "$env:TEMP\stellar-installer.exe"
& "$env:TEMP\stellar-installer.exe" /S

# Restart PowerShell, then verify
stellar --version  # Should show 30.0.1
```

### Option B: Cargo Install (Reliable, but slow ~20 min)
```powershell
cargo install --locked stellar-cli
# Wait for compile to finish...
stellar --version
```

---

## Deployment (8 Steps)

### Step 1: Generate Verifier Keypair
```powershell
cd D:\Boomerang\contracts\escrow
stellar keys generate verifier --network testnet
$VERIFIER_PUBLIC = stellar keys address verifier
Write-Host "Verifier Public Key: $VERIFIER_PUBLIC"
```

### Step 2: Fund Verifier
```powershell
Invoke-WebRequest "https://friendbot.stellar.org?addr=$VERIFIER_PUBLIC"
```

### Step 3: Build Contract
```powershell
stellar contract build
# Output: target/wasm32-unknown-unknown/release/boomerang_escrow.wasm
```

### Step 4: Deploy Contract
```powershell
$CONTRACT_ID = stellar contract deploy `
  --wasm target\wasm32-unknown-unknown\release\boomerang_escrow.wasm `
  --network testnet `
  --source verifier

Write-Host "🎉 Contract deployed: $CONTRACT_ID"
```

### Step 5: Get USDC Token Address
```powershell
$USDC_ISSUER = "GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5"
$USDC_CONTRACT = stellar lab token id --asset "USDC:$USDC_ISSUER" --network testnet
Write-Host "USDC Contract: $USDC_CONTRACT"
```

### Step 6: Initialize Contract
```powershell
stellar contract invoke `
  --id $CONTRACT_ID `
  --network testnet `
  --source verifier `
  -- initialize `
  --admin $VERIFIER_PUBLIC `
  --verifier $VERIFIER_PUBLIC `
  --usdc_token $USDC_CONTRACT `
  --reimburse_addr $VERIFIER_PUBLIC

Write-Host "✅ Contract initialized!"
```

### Step 7: Update .env
```powershell
# Get verifier secret key
$VERIFIER_SECRET = stellar keys show verifier

# Update .env file (use a text editor or:)
@"
ESCROW_CONTRACT_ID=$CONTRACT_ID
VERIFIER_PUBLIC_KEY=$VERIFIER_PUBLIC
VERIFIER_SECRET_KEY=$VERIFIER_SECRET
"@ | Out-File -Append D:\Boomerang\.env
```

### Step 8: Restart Services
```powershell
# Terminal 1: API
cd D:\Boomerang\apps\api
pnpm dev  # Should see: "[stellar] EscrowClient initialized"

# Terminal 2: Frontend
cd D:\Boomerang\apps\web
pnpm dev  # Open http://localhost:5173
```

---

## Verify Deployment

### Check Contract on Stellar Expert
```
https://stellar.expert/explorer/testnet/contract/{CONTRACT_ID}
```

Should show:
- Contract Type: Wasm
- Deployed by: `{VERIFIER_PUBLIC}`

### Check Contract Storage
```powershell
stellar contract read --id $CONTRACT_ID --network testnet
```

Should show:
- Admin
- Verifier  
- USDCToken
- ReimburseAddr

---

## Run First Test

### Setup Test Wallet
1. Install Varial Chrome extension
2. Create testnet wallet
3. Fund with XLM: https://laboratory.stellar.org/#account-creator?network=test
4. Open frontend: http://localhost:5173
5. Connect wallet (top-right button)
6. Navigate to `/setup` page
7. Click "Add USDC Trustline"
8. Request testnet USDC: https://laboratory.stellar.org/#?network=test
   - From: `GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5`
   - To: Your wallet address
   - Asset: USDC
   - Amount: 100

### Execute Test Payment
1. Navigate to `/pay` page
2. Paste test QR:
   ```
   00020101021238570010A00000072701270006970454011234567890120208QRIBFTTA53037045802VN5913NGUYEN VAN A6005HANOI62140110INV20240016304ABCD
   ```
3. Enter amount: `10 USD`
4. Click "Get Quote"
5. Review rate and fees
6. Click "Approve & Send"
7. Sign transaction in Varial
8. Wait 30-60 seconds
9. Navigate to `/track` page
10. Verify payment shows `COMPLETED`

**Expected result**: Payment completes with 4 Stellar transactions:
1. Deposit (you signed)
2. Settlement (verifier signed)
3. Evidence anchor (verifier signed)

---

## Troubleshooting

### "Command not found: stellar"
- Restart PowerShell after installation
- Or manually add to PATH: `$env:PATH += ";$HOME\.stellar"`

### "Contract not found" error
- Verify `ESCROW_CONTRACT_ID` in .env matches deployed contract
- Check typos (contract IDs are 56 chars starting with C)

### "Insufficient XLM balance" on wallet
- Fund wallet with Friendbot: https://friendbot.stellar.org?addr=YOUR_ADDRESS

### "No USDC balance" after testnet faucet
- Verify USDC trustline added (green checkmark on /setup page)
- Check Stellar Explorer: https://stellar.expert/explorer/testnet/account/YOUR_ADDRESS

### Payment stuck in PAYOUT_PROCESSING
- Check API logs for Gaian API errors
- Wait 60 seconds for poller to run
- Verify backend verification poller is running

---

## Next Steps

1. ✅ Run all 8 acceptance tests (see `docs/END_TO_END_TEST_PLAN.md`)
2. ✅ Read security audit (`docs/PHASE_1_AUDIT.md`)
3. ✅ Review security gaps (`docs/SECURITY_GAPS.md`)
4. ✅ Monitor verifier XLM balance (refill if <100 XLM)

---

## Support

**Documentation**:
- Full audit: `docs/PHASE_1_AUDIT.md`
- Deployment guide: `docs/TESTNET_DEPLOYMENT.md`
- Test plan: `docs/END_TO_END_TEST_PLAN.md`
- Status: `docs/DEPLOYMENT_STATUS.md`

**Stellar Resources**:
- Developer docs: https://developers.stellar.org
- Discord: https://discord.gg/stellar
- Testnet explorer: https://stellar.expert/explorer/testnet

**Contract Addresses** (fill in after Step 4):
```
ESCROW_CONTRACT_ID=C_____________________________
VERIFIER_PUBLIC_KEY=G_____________________________
USDC_CONTRACT=C_____________________________
```

---

**Time estimate**: 30 minutes (after Stellar CLI installed)  
**Difficulty**: Easy (copy-paste PowerShell commands)  
**Risk**: Low (testnet only, no real funds)
