# Testnet Deployment Guide - Boomerang Escrow Contract

**Target**: Deploy Soroban escrow contract to Stellar testnet  
**Duration**: ~30 minutes  
**Prerequisites**: Windows PowerShell, Rust 1.88+, Soroban CLI 21.0.0+

---

## Step 0: Prerequisites Check

### Install Rust (if not installed)
```powershell
# Using winget (Windows Package Manager)
winget install Rustlang.Rustup

# Verify installation
rustc --version
# Expected: rustc 1.88.0 or higher

cargo --version
# Expected: cargo 1.88.0 or higher
```

### Install Soroban CLI
```powershell
# Install latest Soroban CLI with optimized features
cargo install --locked soroban-cli --features opt

# Verify installation
soroban --version
# Expected: soroban 21.5.1 or higher
```

**Troubleshooting**:
- If `cargo install` fails with "linker error", install Visual Studio Build Tools:
  ```powershell
  winget install Microsoft.VisualStudio.2022.BuildTools
  ```
- If `soroban` command not found, add `%USERPROFILE%\.cargo\bin` to PATH

---

## Step 1: Generate Verifier Keypair

The **verifier** is the backend service account that signs settlement attestations.

```powershell
cd D:\Boomerang\contracts\escrow

# Generate keypair and save to Soroban keystore
soroban keys generate verifier --network testnet

# Get public key
$VERIFIER_PUBLIC_KEY = soroban keys address verifier
Write-Host "Verifier Public Key: $VERIFIER_PUBLIC_KEY"

# Get secret key (WARNING: sensitive!)
soroban keys show verifier
# Output: S... (56 characters starting with S)
```

**Security note**: The secret key is stored in:
- Windows: `%APPDATA%\soroban\identity\verifier.toml`
- Never commit this file to git

### Update `.env` File

```powershell
# Open .env and add:
VERIFIER_PUBLIC_KEY=G...  # (paste output from above)
VERIFIER_SECRET_KEY=S...  # (paste secret from soroban keys show)
```

---

## Step 2: Fund Verifier Account

The verifier account needs XLM for transaction fees (~0.0001 XLM per transaction).

```powershell
# Fund with Friendbot (testnet faucet)
$VERIFIER_PUBLIC_KEY = soroban keys address verifier
Invoke-WebRequest "https://friendbot.stellar.org?addr=$VERIFIER_PUBLIC_KEY"

# Verify balance
soroban contract invoke `
  --network testnet `
  --source verifier `
  -- `
  --help
# If this runs without "account not found" error, funding succeeded
```

**Expected balance**: 10,000 XLM (testnet only, no real value)

**Verification**: Check account on Stellar Expert:
```
https://stellar.expert/explorer/testnet/account/{VERIFIER_PUBLIC_KEY}
```

---

## Step 3: Build Escrow Contract

```powershell
cd D:\Boomerang\contracts\escrow

# Build optimized WASM binary
soroban contract build

# Verify output
Get-Item target\wasm32-unknown-unknown\release\boomerang_escrow.wasm
# Expected: File size ~50-100 KB
```

**Output location**: `target/wasm32-unknown-unknown/release/boomerang_escrow.wasm`

**Troubleshooting**:
- If `soroban contract build` fails, run `rustup target add wasm32-unknown-unknown`
- If build hangs, check Cargo.toml `rust-version = "1.88"` matches installed rustc version

---

## Step 4: Deploy Contract to Testnet

```powershell
cd D:\Boomerang\contracts\escrow

# Deploy contract
$CONTRACT_ID = soroban contract deploy `
  --wasm target\wasm32-unknown-unknown\release\boomerang_escrow.wasm `
  --network testnet `
  --source verifier

Write-Host "Deployed Contract ID: $CONTRACT_ID"
# Output: CABC123... (56 characters starting with C)
```

**Save this contract ID** — you'll need it for initialization and in `.env`.

**Verification**: Check contract on Stellar Expert:
```
https://stellar.expert/explorer/testnet/contract/{CONTRACT_ID}
```

Should show:
- Contract Type: Wasm
- Code Hash: `<64-char hex>`
- Deployed by: `{VERIFIER_PUBLIC_KEY}`

---

## Step 5: Get USDC Token Contract Address

Stellar wraps classic assets (like USDC) into Soroban-compatible contracts.

```powershell
# Get USDC asset contract address
$USDC_ISSUER = "GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5"
$USDC_CONTRACT = soroban lab token id `
  --asset "USDC:$USDC_ISSUER" `
  --network testnet

Write-Host "USDC Contract Address: $USDC_CONTRACT"
# Output: CABC123... (another 56-char contract ID)
```

**What this does**:
- Testnet USDC issuer: `GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5`
- Wrapped USDC contract: Deterministically derived from asset code + issuer
- This contract handles `transfer_from` calls in our escrow

---

## Step 6: Initialize Escrow Contract

The contract must be initialized before first use.

```powershell
$CONTRACT_ID = "CABC123..."  # (from Step 4)
$USDC_CONTRACT = "CXYZ789..."  # (from Step 5)
$VERIFIER_PUBLIC_KEY = soroban keys address verifier

# Initialize contract
soroban contract invoke `
  --id $CONTRACT_ID `
  --network testnet `
  --source verifier `
  -- initialize `
  --admin $VERIFIER_PUBLIC_KEY `
  --verifier $VERIFIER_PUBLIC_KEY `
  --usdc_token $USDC_CONTRACT `
  --reimburse_addr $VERIFIER_PUBLIC_KEY

# Expected output: null (success)
```

**What this sets**:
- `admin`: Account that can rotate the verifier (should be a multisig in production)
- `verifier`: Backend service account authorized to settle escrows
- `usdc_token`: Wrapped USDC contract address (for `transfer_from` calls)
- `reimburse_addr`: Address to receive gas fee reimbursements (future feature)

**Troubleshooting**:
- Error `HostError: Error(Contract, #4)`: Contract already initialized — safe to ignore
- Error `HostError: Error(Auth, ...)`: Verifier account not funded — repeat Step 2

---

## Step 7: Verify Contract Storage

Check that initialization wrote the correct values to contract storage.

```powershell
# Read all contract storage entries
soroban contract read `
  --id $CONTRACT_ID `
  --network testnet

# Expected output (formatted):
# Key: Admin
# Value: Address(G...)
#
# Key: Verifier
# Value: Address(G...)
#
# Key: USDCToken
# Value: Address(C...)
#
# Key: ReimburseAddr
# Value: Address(G...)
```

**Verification checklist**:
- ✅ Admin address matches verifier public key
- ✅ Verifier address matches verifier public key
- ✅ USDCToken address matches output from Step 5
- ✅ ReimburseAddr matches verifier public key

---

## Step 8: Update Application Configuration

Update `.env` with deployed contract addresses.

```powershell
# Open D:\Boomerang\.env and update:
ESCROW_CONTRACT_ID=CABC123...  # (from Step 4)
VERIFIER_PUBLIC_KEY=GABC123...  # (from Step 1)
VERIFIER_SECRET_KEY=SABC123...  # (from Step 1, keep SECRET!)
STELLAR_USDC_CONTRACT=CXYZ789...  # (from Step 5, optional)
```

**Security reminder**:
- `.env` is in `.gitignore` — never commit to git
- Production secret keys should use AWS Secrets Manager or similar

---

## Step 9: Test Contract Functions

Run basic smoke tests to verify contract is functional.

### Test 1: Create Escrow (Read-Only Simulation)

```powershell
# Generate test intent hash
$PAYMENT_ID = "test-payment-$(Get-Random)"
$INTENT_HASH = (soroban contract invoke `
  --id $CONTRACT_ID `
  --network testnet `
  --source verifier `
  -- create_escrow `
  --payer $VERIFIER_PUBLIC_KEY `
  --amount "1000000" `
  --intent_hash $PAYMENT_ID)

Write-Host "Create escrow result: $INTENT_HASH"
# If this fails, check that verifier has USDC trustline
```

**Note**: This will fail with "insufficient balance" unless verifier account has USDC. This is expected — full escrow flow requires wallet integration.

### Test 2: Query Escrow (Read-Only)

```powershell
# Try to read a non-existent escrow (should return null)
soroban contract invoke `
  --id $CONTRACT_ID `
  --network testnet `
  --source verifier `
  -- get_escrow `
  --intent_hash "00000000000000000000000000000000"

# Expected: Error or null (escrow doesn't exist)
```

### Test 3: Rotate Verifier (Admin Function)

```powershell
# Generate a second keypair
soroban keys generate verifier2 --network testnet
$VERIFIER2_PUBLIC = soroban keys address verifier2

# Rotate verifier (as admin)
soroban contract invoke `
  --id $CONTRACT_ID `
  --network testnet `
  --source verifier `
  -- rotate_verifier `
  --admin $VERIFIER_PUBLIC_KEY `
  --new_verifier $VERIFIER2_PUBLIC

# Verify storage updated
soroban contract read --id $CONTRACT_ID --network testnet
# Key: Verifier should now show verifier2 address

# Rotate back (for testing)
soroban contract invoke `
  --id $CONTRACT_ID `
  --network testnet `
  --source verifier `
  -- rotate_verifier `
  --admin $VERIFIER_PUBLIC_KEY `
  --new_verifier $VERIFIER_PUBLIC_KEY
```

---

## Step 10: Restart Services

Restart backend API to load new contract configuration.

```powershell
# Stop current API server (Ctrl+C)
cd D:\Boomerang\apps\api
pnpm dev

# Verify contract client loads
# Should see log: "[stellar] EscrowClient initialized with contract CABC123..."
```

---

## Step 11: Run End-to-End Tests

Follow the test plan in `docs/END_TO_END_TEST_PLAN.md`.

**Quick sanity check**:
1. Open frontend: http://localhost:5173
2. Connect Varial wallet
3. Navigate to `/setup` and add USDC trustline
4. Request testnet USDC: https://laboratory.stellar.org/#?network=test
   - From: `GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5`
   - To: Your wallet address
   - Asset: USDC
   - Amount: 100
5. Try a small payment ($1) on Pay page
6. Check Track page for completion

**If all steps succeed**: ✅ Deployment complete!

---

## Deployment Summary

| Component | Value | Verification Link |
|-----------|-------|-------------------|
| Contract ID | `CABC123...` | https://stellar.expert/explorer/testnet/contract/{ID} |
| Verifier Public Key | `GABC123...` | https://stellar.expert/explorer/testnet/account/{KEY} |
| USDC Contract | `CXYZ789...` | https://stellar.expert/explorer/testnet/contract/{ID} |
| Network | Stellar Testnet | https://horizon-testnet.stellar.org |
| Horizon URL | https://horizon-testnet.stellar.org | - |
| RPC URL | https://soroban-testnet.stellar.org | - |

**Contract Functions Deployed**:
- ✅ `initialize` (admin setup)
- ✅ `create_escrow` (user deposits USDC)
- ✅ `settle_success` (verifier releases funds)
- ✅ `settle_refund` (verifier refunds to payer)
- ✅ `rotate_verifier` (admin security)

**Next Steps**:
1. Run 8 acceptance tests (see `END_TO_END_TEST_PLAN.md`)
2. Monitor verifier account XLM balance (refill if <100 XLM)
3. Create testnet demo video for stakeholders
4. Document any issues in GitHub Issues
5. Begin Phase 2: Security hardening (multi-sig verifier, timeout mechanism)

---

## Troubleshooting

### Error: "Contract not found"
**Cause**: `ESCROW_CONTRACT_ID` in `.env` doesn't match deployed contract  
**Solution**: Verify contract ID with `soroban contract id wasm <WASM_FILE>`

### Error: "Unauthorized" on settle_success
**Cause**: `VERIFIER_SECRET_KEY` doesn't match contract's stored verifier address  
**Solution**: Check contract storage with `soroban contract read` — verifier address should match `soroban keys address verifier`

### Error: "Insufficient balance" on create_escrow
**Cause**: User wallet doesn't have USDC or hasn't set trustline  
**Solution**:
1. Add USDC trustline via `/setup` page
2. Request USDC from issuer via Stellar Laboratory

### Error: "Transaction failed: op_no_trust"
**Cause**: Escrow contract doesn't have USDC trustline (classic asset interaction)  
**Solution**: This is normal — Soroban contracts use `transfer_from`, no trustline needed. Check that `usdc_token` is set to wrapped USDC contract address (not classic asset).

### Error: "Sequence number mismatch"
**Cause**: Multiple transactions submitted too quickly from verifier account  
**Solution**: Wait 5 seconds between transactions, or implement nonce tracking in backend

---

## Rollback Procedure

If deployment fails and you need to start over:

```powershell
# 1. Delete Soroban keystore (WARNING: deletes verifier keypair)
Remove-Item "$env:APPDATA\soroban\identity\verifier.toml"

# 2. Clear .env values
# Manually edit .env and set:
ESCROW_CONTRACT_ID=
VERIFIER_PUBLIC_KEY=
VERIFIER_SECRET_KEY=

# 3. Re-run Steps 1-8
```

**Contract cleanup**: Not needed — testnet contracts don't cost money, and old deployments are harmless.

---

## Mainnet Deployment Checklist

**DO NOT deploy to mainnet until**:
- [ ] All 8 testnet acceptance tests passing
- [ ] Security audit completed (see `SECURITY_GAPS.md`)
- [ ] Multi-sig verifier implemented (minimum 2-of-3)
- [ ] On-chain timeout mechanism added (C-1 from audit)
- [ ] Production secret management configured (AWS Secrets Manager)
- [ ] Monitoring/alerting setup (Sentry, DataDog, or similar)
- [ ] Gas fee reserve funded (minimum 1000 XLM in verifier account)
- [ ] Incident response plan documented
- [ ] Mainnet USDC issuer verified: `GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN`

**Mainnet differences**:
- Replace `--network testnet` with `--network mainnet` in all commands
- Use `https://horizon.stellar.org` and `https://mainnet.sorobanrpc.com`
- Real USDC issuer address (see checklist above)
- Friendbot not available — fund accounts with real XLM

---

## Post-Deployment Monitoring

### Track Verifier Account Balance
```powershell
# Check XLM balance every day
soroban contract invoke `
  --network testnet `
  --source verifier `
  -- --help

# If balance <100 XLM, refill with Friendbot
```

### Monitor Contract Invocations
- Stellar Expert: https://stellar.expert/explorer/testnet/contract/{CONTRACT_ID}
- Look for failed transactions (red) — investigate errors

### Database Checks
```sql
-- Count payments by state
SELECT state, COUNT(*) FROM "Payment" GROUP BY state;

-- Find stuck payments (>1 hour in PAYOUT_PROCESSING)
SELECT id, state, created_at FROM "Payment"
WHERE state = 'PAYOUT_PROCESSING' AND created_at < NOW() - INTERVAL '1 hour';
```

---

## Success Criteria

✅ **Contract deployed**: Contract ID starts with `C`, visible on Stellar Expert  
✅ **Verifier funded**: Account has >100 XLM for fees  
✅ **Storage initialized**: Admin, Verifier, USDCToken keys present  
✅ **Function tests pass**: create_escrow, settle_success, settle_refund callable  
✅ **Backend connected**: API logs show "EscrowClient initialized"  
✅ **Frontend works**: Payment completes end-to-end on testnet

**Deployment status**: 🟢 COMPLETE  
**Next phase**: E2E testing + security audit
