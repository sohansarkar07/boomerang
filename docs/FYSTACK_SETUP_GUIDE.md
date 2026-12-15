# Fystack MPC Wallet Setup Guide

**Last Updated**: December 14, 2026  
**Purpose**: Step-by-step guide to configure Fystack MPC wallet for BOOMERANG institutional treasury

---

## 🎯 Overview

This guide will walk you through:
1. Creating a Fystack sandbox account
2. Generating API credentials
3. Creating your first MPC wallet
4. Configuring BOOMERANG to use it

**Time Required**: ~15 minutes

---

## Step 1: Create Fystack Sandbox Account

### 1.1 Sign Up
1. Visit: https://enterprise-sandbox.fystack.io
2. Click "Sign Up" or "Create Account"
3. Enter your email and create a password
4. Verify your email address

### 1.2 Create Workspace
1. After login, you'll be prompted to create a workspace
2. Enter workspace name: "BOOMERANG Treasury" (or any name)
3. Select region: Choose closest to your location
4. Click "Create Workspace"

**Note**: Your workspace ID will be shown - save this!

---

## Step 2: Generate API Credentials

### 2.1 Navigate to API Keys
1. In Fystack dashboard, go to: **Developers** → **API Keys**
2. Click "Create API Key"

### 2.2 Choose Authentication Method

**Option A: HMAC-SHA256 (Recommended for Testing)**
- Simpler setup
- API Key + API Secret
- Good for sandbox/development

**Option B: Ed25519 (Recommended for Production)**
- More secure
- Uses public/private key pairs
- Required for production

**For this guide, use Option A (HMAC)**

### 2.3 Create Key
1. Name: "BOOMERANG Backend"
2. Permissions: Select "Full Access" (or at minimum: wallets.create, wallets.read, withdrawals.create, withdrawals.read)
3. Click "Create"

### 2.4 Save Credentials
You'll see:
- **API Key**: `fys_xxxxxxxxxxxx`
- **API Secret**: `fys_secret_xxxxxxxxxxxx`

**⚠️ IMPORTANT**: 
- API Secret is shown **only once**
- Copy both and save securely
- Never commit to git

---

## Step 3: Configure BOOMERANG

### 3.1 Update `.env` File

Open `d:\Boomerang\.env` and update:

```bash
# Fystack - MPC Wallet Integration
FYSTACK_ENABLED=true
FYSTACK_API_KEY=fys_xxxxxxxxxxxx          # From Step 2.4
FYSTACK_API_SECRET=fys_secret_xxxxxxxxxxxx # From Step 2.4
FYSTACK_WORKSPACE_ID=your_workspace_id     # From Step 1.2
FYSTACK_ENVIRONMENT=sandbox
```

### 3.2 Install Dependencies (if not already done)

```bash
cd d:\Boomerang
pnpm install
```

### 3.3 Run Database Migration

```bash
cd d:\Boomerang
pnpm prisma migrate dev --name add_mpc_wallet_tables
pnpm prisma generate
```

---

## Step 4: Create MPC Wallet

### 4.1 Run Setup Script

```bash
cd d:\Boomerang
tsx scripts/setup-mpc-wallet.ts
```

**What this does**:
1. Validates Fystack credentials
2. Creates MPC wallet via Fystack API
3. Waits for provisioning (30-60 seconds)
4. Saves wallet to database
5. Outputs configuration for `.env`

**Expected Output**:
```
═══════════════════════════════════════════════════════════════
  BOOMERANG MPC Wallet Setup
═══════════════════════════════════════════════════════════════

✓ Fystack credentials configured
  Environment: sandbox
  Workspace ID: ws_xxx

→ Creating MPC wallet...
  Name: BOOMERANG Treasury
  Type: MPC (2-of-3 threshold)

✓ MPC wallet creation initiated
  Wallet ID: wallet_xxx
  Status: pending

→ Waiting for MPC wallet provisioning...
  This typically takes 30-60 seconds
  
✓ MPC wallet provisioned successfully!

→ Deriving Stellar public key...
⚠ Stellar address derivation not yet implemented
  Please configure manually:
  
  1. Query Fystack API for wallet public key
  2. Convert Ed25519 pubkey to Stellar G... address
  3. Set FYSTACK_STELLAR_PUBKEY in .env

═══════════════════════════════════════════════════════════════
  Next Steps
═══════════════════════════════════════════════════════════════

1. Add these lines to your .env file:

   FYSTACK_TREASURY_WALLET_ID=wallet_xxx
   FYSTACK_STELLAR_PUBKEY=<derive_from_fystack>
```

### 4.2 Get Stellar Address

**Option A: Query Fystack API**
```bash
# Use Fystack API to get wallet public key
curl -X GET https://api.enterprise-sandbox.fystack.io/api/v1/wallets/wallet_xxx \
  -H "X-Api-Key: $FYSTACK_API_KEY" \
  -H "X-Api-Secret: $FYSTACK_API_SECRET"
```

**Option B: Use Fystack Dashboard**
1. Go to: Wallets → BOOMERANG Treasury
2. Click "View Details"
3. Copy the Stellar address (G...)
4. If not shown, copy Ed25519 public key and convert

**Option C: Manual Configuration (Temporary)**
For testing, you can use the Fystack wallet's internal address. The setup script will guide you.

### 4.3 Update `.env` with Wallet Details

Add the wallet ID and Stellar address:

```bash
FYSTACK_TREASURY_WALLET_ID=wallet_xxx  # From setup script output
FYSTACK_STELLAR_PUBKEY=GXXXXXXXXXXX   # Stellar address
```

---

## Step 5: Fund the Stellar Account

### 5.1 Fund with XLM (Testnet)

```bash
# Replace with your Stellar address from Step 4.2
curl "https://friendbot.stellar.org?addr=GXXXXXXXXXXX"
```

**Expected**: Account receives 10,000 XLM (testnet)

### 5.2 Add USDC Trustline

**Using Stellar Laboratory**:
1. Visit: https://laboratory.stellar.org/#account-creator?network=test
2. Select "Build Transaction"
3. Source Account: Your Stellar address
4. Operation Type: "Change Trust"
5. Asset Code: `USDC`
6. Issuer: `GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5`
7. Build → Sign (you'll need to approve in Fystack) → Submit

**Note**: This requires MPC signing through Fystack dashboard

### 5.3 Get Testnet USDC

**Option A**: Transfer from another testnet account  
**Option B**: Use a testnet USDC faucet (if available)  
**Option C**: For testing, transfer from BOOMERANG funded accounts

---

## Step 6: Configure Approval Policies (Optional)

### 6.1 Set Spending Thresholds
1. Go to Fystack Dashboard → **Policies**
2. Click "Create Policy"
3. Name: "Treasury Payments"
4. Rules:
   - Amount ≤ $1,000: Requires 1 approval
   - Amount > $1,000: Requires 2 approvals
5. Assign to "BOOMERANG Treasury" wallet

### 6.2 Add Approvers
1. Go to **Team** → **Invite Members**
2. Add team members as approvers
3. Assign approval permissions

---

## Step 7: Test the Integration

### 7.1 Start BOOMERANG Backend

```bash
cd d:\Boomerang\apps\api
pnpm dev
```

**Expected logs**:
```
[boomerang-api] Listening on port 3001
[boomerang-api] Fystack: ENABLED
[mpc-approval-poller] Starting approval poller...
[fystack-mpc] Initialized with environment: sandbox
```

### 7.2 Test Balance Query

```bash
curl http://localhost:3001/api/institutional/balance
```

**Expected Response**:
```json
{
  "success": true,
  "data": {
    "walletId": "wallet_xxx",
    "usdcBalance": "0.000000",
    "xlmBalance": "10000.0000000",
    "network": "stellar-testnet",
    "stellarAddress": "GXXXXXXXXXXX",
    "isDemo": false
  }
}
```

### 7.3 Test Frontend

1. Start frontend: `cd d:\Boomerang\apps\web && pnpm dev`
2. Open: http://localhost:5174/institutional
3. **Expected**: Treasury balance displayed with live data
4. **Should see**: 
   - Treasury Wallet card with balances
   - "● Live" badge (not "⚠ Demo")
   - Real XLM and USDC balances
   - "View on Stellar" link

---

## Step 8: Test Withdrawal Creation

### 8.1 Create Test Withdrawal

```bash
curl -X POST http://localhost:3001/api/mpc-wallets/YOUR_WALLET_DB_ID/withdrawals \
  -H "Content-Type: application/json" \
  -d '{
    "asset": "XLM",
    "amount": "10.0",
    "recipientAddress": "GXXXXXXXXXXX",
    "notes": "Test withdrawal"
  }'
```

**Expected Response**:
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "fystackWithdrawalId": "withdrawal_xxx",
    "status": "PENDING_APPROVAL",
    "approvalUrl": "https://app.enterprise-sandbox.fystack.io/workspace/xxx/withdrawals/xxx",
    "message": "Withdrawal created. Requires approval in Fystack dashboard."
  }
}
```

### 8.2 Approve in Dashboard

1. Click the `approvalUrl` from response
2. Log into Fystack dashboard (https://enterprise-sandbox.fystack.io)
3. Review withdrawal details
4. Click "Approve"
5. If 2-of-3 required, have second approver do the same

### 8.3 Watch Automatic Status Updates

Backend logs will show:
```
[mpc-approval-poller] Started tracking withdrawal xxx
[mpc-approval-poller] withdrawal_xxx: PENDING_APPROVAL → PENDING (attempt 1/720)
[mpc-approval-poller] Status changed: PENDING → EXECUTED
[mpc-approval-poller] Transaction hash: stellar_tx_hash
[mpc-approval-poller] Terminal state reached: EXECUTED
```

### 8.4 Verify on Stellar

Visit: `https://stellar.expert/explorer/testnet/tx/{tx_hash}`

---

## Troubleshooting

### "NOT_CONFIGURED" Error
**Problem**: API still returns NOT_CONFIGURED

**Solution**:
```bash
# Check .env
grep FYSTACK .env

# Must have:
FYSTACK_ENABLED=true  # Exactly 'true', not 'True'
FYSTACK_API_KEY=fys_... # Must be set
FYSTACK_API_SECRET=fys_secret_... # Must be set

# Restart backend
cd apps/api && pnpm dev
```

### "No Fystack wallets configured"
**Problem**: Setup script succeeded but balance query fails

**Solution**:
```bash
# Check wallet ID is set
grep FYSTACK_TREASURY_WALLET_ID .env

# Should show:
FYSTACK_TREASURY_WALLET_ID=wallet_xxx

# If missing, run setup script again or add manually
```

### "Account not funded"
**Problem**: Balance query fails with 404

**Solution**:
```bash
# Fund with Friendbot
curl "https://friendbot.stellar.org?addr=$FYSTACK_STELLAR_PUBKEY"

# Check account
curl "https://horizon-testnet.stellar.org/accounts/$FYSTACK_STELLAR_PUBKEY"
```

### "Stellar transactions not yet supported"
**Problem**: Withdrawal creation fails with network error

**Solution**: 
This means Fystack's withdrawal API doesn't recognize `stellar-testnet`. 
Contact Fystack support or implement custom signing (documented in Phase 3).

### Webhook Not Receiving Events
**Problem**: Approval status doesn't update automatically

**Solution**:
1. Check webhook configured in Fystack dashboard
2. Webhook URL must be publicly accessible (use ngrok for local dev)
3. Background poller should still update status every 5 seconds

---

## Production Migration Checklist

Before deploying to mainnet:

### Security
- [ ] Switch to Ed25519 API keys (not HMAC)
- [ ] Configure 3-of-5 MPC threshold (not 2-of-3)
- [ ] Set up role-based access control
- [ ] Enable IP whitelisting
- [ ] Configure webhook signature verification
- [ ] Review and test key rotation procedures

### Configuration
- [ ] Change `FYSTACK_ENVIRONMENT=production`
- [ ] Create production workspace
- [ ] Generate production API keys
- [ ] Create production MPC wallet
- [ ] Fund mainnet Stellar account
- [ ] Add mainnet USDC trustline
- [ ] Set up spending policies
- [ ] Configure approval thresholds

### Testing
- [ ] Test with small amounts first
- [ ] Verify approval workflow
- [ ] Test webhook delivery
- [ ] Verify transaction confirmations
- [ ] Load test approval poller
- [ ] Test error scenarios

### Monitoring
- [ ] Set up transaction monitoring
- [ ] Configure balance alerts
- [ ] Enable audit logging
- [ ] Set up error alerting
- [ ] Monitor approval latency
- [ ] Track success rates

---

## Support & Resources

### Fystack Resources
- **Documentation**: https://docs.fystack.io
- **Sandbox Dashboard**: https://enterprise-sandbox.fystack.io (testnet)
- **Production Dashboard**: https://app.fystack.io (mainnet)
- **Support**: support@fystack.io

### BOOMERANG Documentation
- **Phase 1 Audit**: `docs/PHASE_1_FYSTACK_AUDIT.md`
- **Implementation Guide**: `docs/PHASE_2_MPC_IMPLEMENTATION.md`
- **Complete Integration**: `docs/MPC_INTEGRATION_COMPLETE.md`
- **API Reference**: See artifact documentation

### Common Commands
```bash
# Check backend status
curl http://localhost:3001/health

# Check Fystack connection
curl http://localhost:3001/api/institutional/balance

# Check webhook health
curl http://localhost:3001/api/webhooks/health

# View MPC wallet in database
psql $DATABASE_URL -c "SELECT * FROM \"MpcWallet\";"

# View pending withdrawals
psql $DATABASE_URL -c "SELECT * FROM \"MpcWithdrawal\" WHERE status = 'PENDING_APPROVAL';"

# Check approval poller status
# (logs will show tracking info)
```

---

**Setup Complete!** 🎉

Once you've completed these steps, your BOOMERANG institutional treasury will be fully operational with real Fystack MPC wallet integration.

The UI will automatically switch from "NOT CONFIGURED" to showing live treasury data, pending approvals, and real-time balance updates.
