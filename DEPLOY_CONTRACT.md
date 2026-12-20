# 🚀 Deploy Escrow Contract to Stellar Testnet

## Quick Fix for "Contract not deployed yet" Warning

Your payment is working but needs the escrow smart contract deployed to actually lock USDC on-chain.

---

## Option 1: Skip Contract (Testing Mode) ⚡ FASTEST

**For testing purposes, you can skip the contract and use "prefunded mode":**

### Update `.env`:
```bash
# Edit d:\Boomerang\apps\api\.env
# Add this line:
ESCROW_CONTRACT_ID=skip
```

This will make payments work in **prefunded mode** where:
- ✅ Payment flow completes
- ✅ Gaian sandbox simulates everything
- ⚠️ No actual USDC locked in smart contract
- ✅ Perfect for testing the UI/UX

**Restart API server after adding this.**

---

## Option 2: Deploy Real Contract (Full Testing) 🔧

To deploy the actual Soroban smart contract:

### Prerequisites:
1. **Stellar CLI** installed
2. **Rust** toolchain (for building contract)
3. **Freighter wallet** with test XLM

### Step 1: Install Stellar CLI

**Windows:**
```bash
# Download from: https://github.com/stellar/stellar-cli/releases
# Or use cargo:
cargo install --locked stellar-cli --features opt
```

**Check installation:**
```bash
stellar --version
```

### Step 2: Configure Stellar CLI for Testnet

```bash
# Add testnet network
stellar network add testnet --rpc-url https://soroban-testnet.stellar.org --network-passphrase "Test SDF Network ; September 2015"

# Create identity from your Freighter secret key
stellar keys add deployer --secret-key YOUR_SECRET_KEY

# Or generate a new one:
stellar keys generate deployer --network testnet
```

### Step 3: Fund Deployer Account

```bash
# Get your deployer public key
stellar keys address deployer

# Fund it from Friendbot
curl "https://friendbot.stellar.org/?addr=YOUR_PUBLIC_KEY"
```

### Step 4: Build the Contract

```bash
cd d:\Boomerang\contracts\escrow

# Build optimized WASM
stellar contract build
```

This creates: `target/wasm32-unknown-unknown/release/boomerang_escrow.wasm`

### Step 5: Deploy to Testnet

```bash
# Deploy the contract
stellar contract deploy \
  --wasm target/wasm32-unknown-unknown/release/boomerang_escrow.wasm \
  --source deployer \
  --network testnet

# Returns: CXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX
# This is your contract ID!
```

### Step 6: Initialize the Contract

```bash
# Initialize with USDC token address
stellar contract invoke \
  --id CXXXX_YOUR_CONTRACT_ID_XXXX \
  --source deployer \
  --network testnet \
  -- \
  initialize \
  --usdc CBXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX \
  --operator GXXXX_YOUR_PUBLIC_KEY_XXXX
```

**Testnet USDC Address:**
```
CBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5
```

### Step 7: Update Backend .env

```bash
# Edit d:\Boomerang\apps\api\.env
ESCROW_CONTRACT_ID=CXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX
```

### Step 8: Restart API Server

```bash
cd d:\Boomerang\apps\api
pnpm dev
```

---

## Option 3: Use Pre-Deployed Contract (If Available)

If there's already a deployed contract on testnet:

```bash
# Just add to .env:
ESCROW_CONTRACT_ID=CXXXXXX_EXISTING_CONTRACT_ID_XXXXXX
```

---

## 🎯 Recommended for Quick Testing:

**Use Option 1 (Skip Contract)** - Add `ESCROW_CONTRACT_ID=skip` to `.env`

This lets you:
- ✅ Test the entire payment UI
- ✅ See all payment states
- ✅ Experience the full flow
- ✅ No blockchain complexity
- ✅ Works immediately

**Use Option 2 (Deploy Contract)** when you want to:
- ✅ Test real on-chain escrow
- ✅ Verify smart contract logic
- ✅ See actual USDC locking
- ✅ Full end-to-end testing

---

## Verification

After deploying, test a payment:

```bash
# 1. Go to Pay page
# 2. Use test string: 970436|1234567890|500000|Test
# 3. Get quote
# 4. Confirm & sign
# 5. Check Stellar transaction:
#    https://stellar.expert/explorer/testnet/tx/TRANSACTION_HASH
```

You should see:
- ✅ USDC deducted from your wallet
- ✅ Contract invoke operation
- ✅ Escrow deposit recorded
- ✅ Payment proceeds to payout

---

## Troubleshooting

### "stellar: command not found"
Install Stellar CLI first (see Step 1)

### "insufficient balance"
Fund your deployer account with more test XLM from Friendbot

### "contract already exists"
You've already deployed it! Just use that contract ID

### "WASM file not found"
Run `stellar contract build` first in the escrow directory

### "initialize failed"
Check the USDC token address is correct for testnet

---

## What the Warning Means

The warning **"Contract not deployed yet"** means:

**Current behavior:**
- Quote is generated ✓
- UI shows the transaction ✓
- BUT: No actual USDC locking happens
- Payment works in "prefunded" mode instead

**After deploying:**
- Quote is generated ✓
- UI shows the transaction ✓
- AND: USDC is actually locked in smart contract ✓
- Real escrow security ✓

---

## For Now: Quick Fix

**Add to `apps/api/.env`:**
```env
ESCROW_CONTRACT_ID=skip
```

**Restart API:**
```bash
cd d:\Boomerang\apps\api
pnpm dev
```

**Try your payment again!** The warning will disappear and payment will complete in prefunded mode.

---

**You can deploy the real contract later when you want full blockchain testing! 🎉**
