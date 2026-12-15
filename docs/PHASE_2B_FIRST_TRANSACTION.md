# Phase 2B: First Transaction Testing

**Status**: Ready to execute  
**Prerequisites**: Phase 2A complete (contract deployed)  
**Goal**: Execute first real escrow transaction on Stellar testnet

---

## Overview

This phase tests the complete escrow flow:
1. User connects wallet (Varial)
2. User requests a payment quote
3. User deposits USDC into escrow contract
4. Backend initiates payout to provider (Gaian sandbox)
5. Verification poller monitors payout status
6. Backend submits settlement attestation
7. Contract releases USDC to reimburse address

---

## Prerequisites Checklist

### ✅ Contract Deployment (Phase 2A)
- [x] Contract deployed: `CBOIK7IF564O44SAMNC7F5CX6NBLZXRSE4CW2FBHOBYTXRXQQAGY2K2P`
- [x] Contract initialized
- [x] Verifier keypair configured
- [x] `.env` file updated with contract details
- [x] VERIFIER_SECRET_KEY set in `.env`

### ⏸️ User Setup (This Phase)
- [ ] Varial wallet extension installed
- [ ] Testnet wallet created
- [ ] Wallet funded with XLM (via Friendbot)
- [ ] USDC trustline established
- [ ] Wallet has testnet USDC balance

### ⏸️ Application Setup
- [ ] Backend API running (`apps/api`)
- [ ] Frontend dev server running (`apps/web`)
- [ ] Database migrations applied

---

## Step 1: Install Varial Wallet

### 1.1 Install Extension

**Chrome/Brave/Edge**:
1. Visit Chrome Web Store
2. Search "Varial Wallet" or "Freighter Wallet" (Varial is a Freighter fork)
3. Click "Add to Chrome"
4. Pin extension to toolbar

**Alternative**: Use Freighter Wallet directly (more established)
- Chrome Web Store: https://chrome.google.com/webstore/detail/freighter/bcacfldlkkdogcmkkibnjlakofdplcbk

### 1.2 Create Testnet Wallet

1. Click Varial/Freighter icon in toolbar
2. Select "Create a new wallet"
3. **IMPORTANT**: Write down your 24-word recovery phrase
4. Store recovery phrase securely (not in git, not in screenshots)
5. Set a strong password
6. Confirm creation

### 1.3 Switch to Testnet

1. Click Varial icon → Settings
2. Network → Select "Testnet"
3. Verify network indicator shows "Testnet"

### 1.4 Get Your Public Key

1. Click on account name
2. Copy public key (starts with `G...`)
3. Save for next step

**Example**: `GDQZX7T3IKMQ5R...` (56 characters)

---

## Step 2: Fund Wallet with XLM

### 2.1 Use Friendbot

Testnet accounts need minimum 1 XLM to exist and pay transaction fees.

**Option A: Stellar Laboratory** (Recommended)
1. Visit https://laboratory.stellar.org/#account-creator?network=test
2. Paste your public key
3. Click "Get test network lumens"
4. Wait 5-10 seconds

**Option B: Direct Friendbot API**
```powershell
# Replace with your public key
$PUBLIC_KEY = "G..."
curl "https://friendbot.stellar.org/?addr=$PUBLIC_KEY"
```

### 2.2 Verify Balance

**Check in Varial**:
- Click Varial icon
- Should show "10,000 XLM" (testnet starting balance)

**Check on Explorer**:
```powershell
$PUBLIC_KEY = "G..."
Start-Process "https://stellar.expert/explorer/testnet/account/$PUBLIC_KEY"
```

---

## Step 3: Get Testnet USDC

### 3.1 Add USDC Trustline

Before receiving USDC, your account must trust the USDC issuer.

**Using Stellar Laboratory** (Recommended):
1. Visit https://laboratory.stellar.org/#txbuilder?network=test
2. Source Account: Paste your public key
3. Click "Fetch next sequence number"
4. Transaction Builder:
   - Operation Type: "Change Trust"
   - Asset Code: `USDC`
   - Issuer Account ID: `GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5`
   - Trust Limit: Leave blank (unlimited)
5. Click "Sign in Transaction Signer"
6. Select "Freighter" (or Varial)
7. Approve in wallet
8. Submit transaction

**Verify**:
- Varial should now show "USDC" in assets list
- Balance: 0 USDC (trustline created, no balance yet)

### 3.2 Get Test USDC

**Option A: Testnet USDC Faucet** (if available)
Some testnet faucets provide USDC directly.

**Option B: Self-Issue** (we can set this up)
Since USDC issuer is known but may not have a public faucet, we can:
1. Use our verifier account to send USDC
2. First fund verifier with USDC from issuer (if possible)

**Option C: Use App's `/setup` Page**
The Boomerang app may have a testnet USDC faucet feature.

### 3.3 Verify USDC Balance

```powershell
# Check on Stellar Explorer
$PUBLIC_KEY = "G..."
Start-Process "https://stellar.expert/explorer/testnet/account/$PUBLIC_KEY"
```

Should show:
- XLM: ~9,999.9 (after trustline fee)
- USDC: 10 or more (depending on faucet amount)

---

## Step 4: Start Development Servers

### 4.1 Apply Database Migrations

```powershell
cd D:\Boomerang\apps\api

# Generate Prisma client
pnpm prisma generate

# Apply migrations
pnpm prisma migrate deploy

# Verify database is ready
pnpm prisma migrate status
```

Expected output: "Database schema is up to date!"

### 4.2 Start Backend API

```powershell
cd D:\Boomerang\apps\api
pnpm dev
```

Expected console output:
```
[boomerang-api] Listening on port 3001
[boomerang-api] Gaian: SIMULATED
[boomerang-api] Reflector: DISABLED
[boomerang-api] Contract: CBOIK7IF564O44SAMNC7F5CX6NBLZXRSE4CW2FBHOBYTXRXQQAGY2K2P
[poller] Started — checking every 15s
```

✅ **Verify**: "Contract: CBOIK..." should show actual contract ID, not "NOT DEPLOYED"

### 4.3 Start Frontend Dev Server

**New terminal**:
```powershell
cd D:\Boomerang\apps\web
pnpm dev
```

Expected output:
```
VITE v5.x.x ready in XXX ms
➜  Local:   http://localhost:5173/
```

### 4.4 Verify Frontend Config

Check frontend has contract details:

```powershell
cd D:\Boomerang\apps\web

# Check if .env.local exists
Test-Path .env.local
```

If not exists, create:
```powershell
@"
VITE_ESCROW_CONTRACT_ID=CBOIK7IF564O44SAMNC7F5CX6NBLZXRSE4CW2FBHOBYTXRXQQAGY2K2P
VITE_USDC_CONTRACT_ADDRESS=CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA
VITE_STELLAR_NETWORK=testnet
VITE_API_URL=http://localhost:3001/api
"@ | Out-File apps\web\.env.local
```

**Restart frontend** after creating `.env.local`.

---

## Step 5: Execute First Transaction

### 5.1 Connect Wallet

1. Open browser: http://localhost:5173
2. Click "Connect Wallet" button
3. Select "Freighter" (or Varial)
4. Approve connection in wallet popup
5. Verify wallet address displayed in UI

### 5.2 Navigate to Payment Page

1. Click "Send Payment" or navigate to `/pay`
2. Should see payment form

### 5.3 Get Payment Quote

**Option A: Scan Test QR Code**
If app has QR scanner, generate a test QR:
```json
{
  "recipientId": "0123456789",
  "recipientName": "Test Recipient",
  "recipientBank": "BIDV",
  "recipientCountry": "VN"
}
```

**Option B: Manual Entry**
1. Recipient Mobile: `+84123456789` (test number)
2. Amount USD: `10.00`
3. Click "Get Quote"

### 5.4 Review Quote

Backend should return:
```json
{
  "quoteId": "...",
  "sendAmount": "10.00",
  "sendCurrency": "USDC",
  "receiveAmount": "250000.00",
  "receiveCurrency": "VND",
  "exchangeRate": "25000.00",
  "fee": "0.50",
  "totalAmount": "10.50",
  "expiresAt": "..."
}
```

### 5.5 Approve & Sign Transaction

1. Click "Confirm & Send"
2. Backend builds escrow deposit XDR
3. Frontend sends XDR to wallet
4. Wallet shows transaction preview:
   - Contract: `CBOIK7IF564O44...`
   - Function: `create_escrow`
   - Amount: 10.5 USDC
5. **Review carefully** then click "Approve"
6. Transaction submitted to Stellar network

### 5.6 Verify Escrow Created

**In Browser**:
- UI should show "Payment Processing"
- Status: "Escrow Created"
- Escrow TX hash displayed

**On Stellar Explorer**:
```powershell
$ESCROW_TX = "<hash-from-ui>"
Start-Process "https://stellar.expert/explorer/testnet/tx/$ESCROW_TX"
```

Should show:
- Status: Success
- Operations: `invoke_contract` (create_escrow)
- Contract: Your escrow contract ID
- Amount: USDC transferred to contract

**Check Contract Balance**:
```powershell
# Contract should now hold the USDC
Start-Process "https://stellar.expert/explorer/testnet/contract/CBOIK7IF564O44SAMNC7F5CX6NBLZXRSE4CW2FBHOBYTXRXQQAGY2K2P"
```

---

## Step 6: Monitor Settlement

### 6.1 Backend Processing

Backend automatically:
1. Records escrow transaction in database
2. Initiates payout with Gaian (sandbox mode)
3. Receives simulated payout ID
4. Updates payment state to `PAYOUT_PROCESSING`

### 6.2 Verification Polling

Every 15 seconds, the verification poller:
1. Queries Gaian for payout status
2. In sandbox mode: Status progresses: 1 → 2 → 10 (completed)
3. When status = 10: Builds evidence bundle
4. Submits settlement attestation to contract

### 6.3 Watch Backend Logs

```
[poller] Started — checking every 15s
[poller] Checking payment abc123...
[poller] Payment abc123 PAYOUT_SUCCESS — Gaian status: 10
[poller] Payment abc123 COMPLETED — Soroban tx: f1a2b3c4...
```

### 6.4 Verify Settlement on Stellar

```powershell
$SETTLEMENT_TX = "<hash-from-logs>"
Start-Process "https://stellar.expert/explorer/testnet/tx/$SETTLEMENT_TX"
```

Should show:
- Status: Success
- Operations: `invoke_contract` (settle_success)
- Signed by: Verifier account
- Result: USDC released to reimburse address

---

## Step 7: Verify Final State

### 7.1 Check Payment Status in UI

Frontend should update to:
- Status: "✅ Completed"
- Escrow TX: `<hash>`
- Settlement TX: `<hash>`
- Evidence Hash: `<hash>`
- Timeline showing all events

### 7.2 Check Database

```powershell
cd D:\Boomerang\apps\api

# Query payment
pnpm prisma studio
```

In Prisma Studio:
1. Navigate to `Payment` table
2. Find your payment by ID
3. Verify:
   - `state`: `COMPLETED`
   - `escrowTransactionHash`: set
   - `finalTransactionHash`: set
   - `evidenceHash`: set
   - `providerOrderId`: set

### 7.3 Check Contract State (Advanced)

```powershell
# Query escrow by intent hash
# (This requires building the query manually — complex)

# Easier: Check on StellarExpert contract events
Start-Process "https://stellar.expert/explorer/testnet/contract/CBOIK7IF564O44SAMNC7F5CX6NBLZXRSE4CW2FBHOBYTXRXQQAGY2K2P"
```

---

## Success Criteria

- [x] Wallet connected to testnet
- [x] USDC deposited into escrow contract
- [x] Escrow transaction confirmed on-chain
- [x] Backend initiated payout to provider
- [x] Verification poller detected success
- [x] Settlement attestation submitted
- [x] USDC released to reimburse address
- [x] Payment state updated to COMPLETED
- [x] All transaction hashes recorded

---

## Troubleshooting

### Wallet Issues

**"Failed to connect wallet"**
- Ensure Varial/Freighter is installed and unlocked
- Check network is set to "Testnet" in wallet settings
- Try refreshing page and reconnecting

**"Insufficient balance"**
- Check XLM balance (need ~1 XLM for fees)
- Check USDC balance matches quote amount
- Verify trustline is established

### Transaction Fails

**"Transaction failed: insufficient funds"**
- Ensure USDC balance ≥ quote total amount
- Check XLM balance for transaction fees (~0.001 XLM per tx)

**"Transaction failed: auth failed"**
- Wallet didn't sign the transaction
- Try again and approve in wallet popup

**"Contract error #7 (ReplayDetected)"**
- Payment ID was already used
- This is correct behavior — prevents double spending
- Create a new payment with fresh payment ID

### Backend Issues

**"Contract: NOT DEPLOYED" in logs**
- `.env` file doesn't have `ESCROW_CONTRACT_ID` set
- Run `Get-Content D:\Boomerang\.env | Select-String CONTRACT`
- Should show: `ESCROW_CONTRACT_ID=CBOIK7...`

**"VERIFIER_SECRET_KEY is not set"**
- Run script: `.\scripts\update-verifier-secret.ps1`
- Verify: `.env` has `VERIFIER_SECRET_KEY=S...`

**"Settlement attestation failed"**
- Check verifier account has sufficient XLM
- Check verifier secret is correct
- Verify contract is initialized
- Check RPC endpoint is reachable

### Polling Issues

**"Payment stuck in PAYOUT_PROCESSING"**
- Check backend logs for poller activity
- Verify Gaian sandbox is responding
- Check payment has `providerOrderId` in database

**"Status never reaches COMPLETED"**
- Poller runs every 15 seconds — wait up to 1 minute
- Check sandbox mode is simulating success (status 10)
- Verify settlement transaction succeeded on Stellar

---

## Next Steps: Phase 2C

After successful first transaction:

### Security Test Suite
```powershell
cd D:\Boomerang\apps\api
pnpm test:security
```

Test scenarios:
1. Unauthorized verifier attempt
2. Duplicate settlement
3. Replay attack (same intent hash)
4. Invalid state transitions
5. Timeout/failure flows
6. Refund flows

### Documentation
Create `FIRST_TESTNET_SETTLEMENT.md` with:
- Complete transaction timeline
- All transaction hashes
- Screenshots/evidence
- Gas costs analysis
- Performance metrics

---

## Quick Command Reference

```powershell
# Fund wallet (Friendbot)
curl "https://friendbot.stellar.org/?addr=G..."

# Start backend
cd D:\Boomerang\apps\api && pnpm dev

# Start frontend
cd D:\Boomerang\apps\web && pnpm dev

# Check database
cd D:\Boomerang\apps\api && pnpm prisma studio

# View contract on explorer
Start-Process "https://stellar.expert/explorer/testnet/contract/CBOIK7IF564O44SAMNC7F5CX6NBLZXRSE4CW2FBHOBYTXRXQQAGY2K2P"

# View verifier account
Start-Process "https://stellar.expert/explorer/testnet/account/GD5BE35H4O7TSX2D5CQ6EUVU5TQUCLWY632DBLAYZYGDZNOP3VZIISKF"
```

---

**Status**: Ready to execute first transaction  
**Next**: Install wallet, fund with USDC, execute payment flow

**Estimated Time**: 30-45 minutes for complete first transaction
