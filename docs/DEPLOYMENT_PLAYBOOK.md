# Deployment Playbook - Boomerang Escrow Contract

## Overview

Step-by-step guide for deploying the Boomerang escrow contract to Stellar testnet or mainnet.

**Prerequisites**:
- Stellar CLI v30.0.1+ installed
- Rust toolchain with wasm32 target
- Funded deployer account
- USDC issuer address for target network

---

## Phase 1: Pre-Deployment Checklist

### 1.1 Verify Development Environment

```powershell
# Check versions
stellar --version  # Should be 30.0.1+
rustc --version    # Should be 1.88+
cargo --version

# Verify wasm target
rustup target list --installed | Select-String "wasm32"
```

### 1.2 Run Tests

```powershell
cd D:\Boomerang\contracts\escrow

# Unit tests
cargo test

# Should show: test result: ok. 41 passed
```

### 1.3 Review Contract Configuration

Check `Cargo.toml` has correct settings:

```toml
[profile.release]
opt-level = "z"
overflow-checks = true  # Required by Stellar
debug = 0
strip = "symbols"
panic = "abort"
codegen-units = 1
lto = true
```

---

## Phase 2: Build Contract

### 2.1 Clean Previous Builds

```powershell
cd D:\Boomerang\contracts\escrow
cargo clean
```

### 2.2 Build Optimized WASM

```powershell
stellar contract build
```

**Expected output**:
```
Finished `release` profile [optimized] target(s) in 15-20s
```

### 2.3 Verify WASM Artifact

```powershell
# Check file exists
Test-Path ..\target\wasm32v1-none\release\boomerang_escrow.wasm

# Check size (should be ~6-7 KB after optimization)
Get-Item ..\target\wasm32v1-none\release\boomerang_escrow.wasm | Select-Object Name, Length

# Get hash for verification
Get-FileHash ..\target\wasm32v1-none\release\boomerang_escrow.wasm -Algorithm SHA256
```

---

## Phase 3: Configure Deployment

### 3.1 Create/Load Deployer Keypair

**For testnet** (create new):
```powershell
stellar keys generate deployer --network testnet

# Get public key
$DEPLOYER_PUBLIC = stellar keys address deployer

# Fund via Friendbot
curl "https://friendbot.stellar.org/?addr=$DEPLOYER_PUBLIC"
```

**For mainnet** (load existing):
```powershell
# Option A: Import from secret key
stellar keys add deployer --secret-key

# Option B: Use hardware wallet
stellar keys add deployer --ledger
```

### 3.2 Get USDC Contract Address

**Testnet**:
```powershell
$USDC_ISSUER = "GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5"
$USDC_CONTRACT = stellar contract id asset --asset "USDC:$USDC_ISSUER" --network testnet
Write-Host "USDC Contract: $USDC_CONTRACT"
```

**Mainnet**:
```powershell
$USDC_ISSUER = "GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN"
$USDC_CONTRACT = stellar contract id asset --asset "USDC:$USDC_ISSUER" --network mainnet
Write-Host "USDC Contract: $USDC_CONTRACT"
```

### 3.3 Define Role Addresses

**Testnet** (can use same address):
```powershell
$ADMIN = $DEPLOYER_PUBLIC
$VERIFIER = $DEPLOYER_PUBLIC
$REIMBURSE = $DEPLOYER_PUBLIC
```

**Mainnet** (must use separate addresses):
```powershell
# Admin: Cold storage, multisig
$ADMIN = "G..." # From hardware wallet or multisig

# Verifier: HSM-backed signing service
$VERIFIER = "G..." # From KMS/HSM

# Reimburse: Operational hot wallet
$REIMBURSE = "G..." # Treasury address
```

---

## Phase 4: Deploy Contract

### 4.1 Deploy WASM to Network

```powershell
cd D:\Boomerang\contracts\escrow

$CONTRACT_ID = stellar contract deploy `
  --wasm ..\target\wasm32v1-none\release\boomerang_escrow.wasm `
  --network testnet `  # or mainnet
  --source deployer

Write-Host "✅ Contract deployed!"
Write-Host "Contract ID: $CONTRACT_ID"
Write-Host "Explorer: https://stellar.expert/explorer/testnet/contract/$CONTRACT_ID"
```

**What happens**:
1. WASM uploaded to network (TX 1)
2. Contract instance created (TX 2)
3. Contract ID returned

**Save output**:
```powershell
$CONTRACT_ID | Out-File contract-id.txt
```

### 4.2 Verify Deployment

```powershell
# Check contract exists
stellar contract info --id $CONTRACT_ID --network testnet

# View on explorer
Start-Process "https://stellar.expert/explorer/testnet/contract/$CONTRACT_ID"
```

---

## Phase 5: Initialize Contract

### 5.1 Initialize with Configuration

```powershell
stellar contract invoke `
  --id $CONTRACT_ID `
  --source deployer `
  --network testnet `
  -- initialize `
  --admin $ADMIN `
  --verifier $VERIFIER `
  --usdc_token $USDC_CONTRACT `
  --reimburse_address $REIMBURSE
```

**Expected output**: Success (empty output or success message)

### 5.2 Verify Initialization

```powershell
# Query admin
stellar contract invoke --id $CONTRACT_ID --source deployer --network testnet -- get_admin

# Query verifier  
stellar contract invoke --id $CONTRACT_ID --source deployer --network testnet -- get_verifier

# Should return the addresses you configured
```

---

## Phase 6: Post-Deployment

### 6.1 Update Environment Configuration

**Update `.env`**:
```env
ESCROW_CONTRACT_ID=<contract-id-from-deployment>
VERIFIER_PUBLIC_KEY=<verifier-address>
USDC_CONTRACT_ADDRESS=<usdc-contract-address>

# For testnet
STELLAR_NETWORK=testnet
STELLAR_RPC_URL=https://soroban-testnet.stellar.org
STELLAR_HORIZON_URL=https://horizon-testnet.stellar.org

# For mainnet
STELLAR_NETWORK=mainnet
STELLAR_RPC_URL=https://soroban-mainnet.stellar.org
STELLAR_HORIZON_URL=https://horizon.stellar.org
```

### 6.2 Update Application Config

**Backend** (`apps/api/src/config/stellar.config.ts`):
```typescript
export const stellarConfig = {
  contractId: process.env.ESCROW_CONTRACT_ID!,
  verifierPublicKey: process.env.VERIFIER_PUBLIC_KEY!,
  usdcContractAddress: process.env.USDC_CONTRACT_ADDRESS!,
  network: process.env.STELLAR_NETWORK as 'testnet' | 'mainnet',
  rpcUrl: process.env.STELLAR_RPC_URL!,
  horizonUrl: process.env.STELLAR_HORIZON_URL!,
};
```

**Frontend** (`apps/web/src/config/stellar.ts`):
```typescript
export const CONTRACT_ADDRESS = import.meta.env.VITE_ESCROW_CONTRACT_ID;
export const USDC_ADDRESS = import.meta.env.VITE_USDC_CONTRACT_ADDRESS;
export const NETWORK = import.meta.env.VITE_STELLAR_NETWORK;
```

### 6.3 Document Deployment

Create deployment record:

```powershell
@"
# Deployment Record

**Date**: $(Get-Date -Format "yyyy-MM-dd HH:mm:ss")
**Network**: testnet
**Contract ID**: $CONTRACT_ID
**WASM Hash**: <hash-from-build>
**Deployer**: $DEPLOYER_PUBLIC
**Admin**: $ADMIN
**Verifier**: $VERIFIER
**Reimburse**: $REIMBURSE
**USDC Contract**: $USDC_CONTRACT

## Transactions
- Deploy TX 1: <wasm-upload-tx-hash>
- Deploy TX 2: <contract-create-tx-hash>
- Initialize TX: <init-tx-hash>

## Explorer Links
- Contract: https://stellar.expert/explorer/testnet/contract/$CONTRACT_ID
- Admin Account: https://stellar.expert/explorer/testnet/account/$ADMIN
- Verifier Account: https://stellar.expert/explorer/testnet/account/$VERIFIER
"@ | Out-File docs/DEPLOYMENT_$(Get-Date -Format "yyyyMMdd").md
```

---

## Phase 7: Verification & Testing

### 7.1 Smoke Test - Query Functions

```powershell
# Get admin (should return configured admin)
stellar contract invoke --id $CONTRACT_ID --source deployer --network testnet -- get_admin

# Get verifier (should return configured verifier)
stellar contract invoke --id $CONTRACT_ID --source deployer --network testnet -- get_verifier
```

### 7.2 Integration Test - Create Test Escrow

**Prerequisites**:
- Test payer account with USDC
- USDC trustline established

```powershell
# Create test escrow with 1 USDC
$TEST_PAYER = "G..." # Test account with USDC
$INTENT_HASH = "0000000000000000000000000000000000000000000000000000000000000001" # Test hash

stellar contract invoke `
  --id $CONTRACT_ID `
  --source test-payer `
  --network testnet `
  -- create_escrow `
  --payer $TEST_PAYER `
  --amount 1000000 `
  --intent_hash $INTENT_HASH
```

**Expected**: Success, USDC transferred to contract

### 7.3 Test Settlement

```powershell
# Settle success
$EVIDENCE_HASH = "0000000000000000000000000000000000000000000000000000000000000002"

stellar contract invoke `
  --id $CONTRACT_ID `
  --source verifier `
  --network testnet `
  -- settle_success `
  --verifier $VERIFIER `
  --intent_hash $INTENT_HASH `
  --evidence_hash $EVIDENCE_HASH
```

**Expected**: Success, USDC released to reimburse address

### 7.4 Security Tests

Run automated security test suite:

```powershell
cd D:\Boomerang\apps\api
pnpm test:security
```

**Test scenarios**:
- Unauthorized verifier attempt (should fail)
- Duplicate settlement (should fail)
- Replay attack (should fail)
- Invalid state transitions (should fail)

---

## Troubleshooting

### Build Fails

**Error**: `overflow-checks not enabled`
```powershell
# Check workspace Cargo.toml has profile settings
Get-Content ..\Cargo.toml | Select-String "overflow-checks"

# Should show: overflow-checks = true
```

**Error**: `file lock on build directory`
```powershell
# Kill all cargo processes
Get-Process | Where-Object {$_.ProcessName -match "cargo|rust"} | Stop-Process -Force

# Clean and retry
cargo clean
stellar contract build
```

### Deployment Fails

**Error**: `Account not found`
```powershell
# Check deployer is funded
stellar account info --account $DEPLOYER_PUBLIC --network testnet

# If not funded (testnet):
curl "https://friendbot.stellar.org/?addr=$DEPLOYER_PUBLIC"
```

**Error**: `Insufficient balance`
```powershell
# Check XLM balance
stellar account info --account $DEPLOYER_PUBLIC --network testnet

# Testnet: use Friendbot
# Mainnet: transfer XLM to deployer
```

### Initialization Fails

**Error**: `AlreadyInitialized` (error #1)
```
# Contract was already initialized (possibly failed partial init)
# Options:
# 1. Deploy new instance
# 2. Use existing contract if config correct
```

**Error**: `Unauthorized` (error #3)
```powershell
# Deployer must sign initialization
# Check you're using --source deployer (or admin account)
```

**Error**: Invalid parameter name
```powershell
# Check exact parameter names with --help
stellar contract invoke --id $CONTRACT_ID --network testnet -- initialize --help

# Common mistake: reimburse_addr vs reimburse_address
```

---

## Mainnet Deployment Differences

### Additional Precautions

1. **Multi-signature Admin**
   - Use multisig account for admin role
   - Require 2-of-3 or 3-of-5 for admin operations

2. **Hardware Wallet for Verifier**
   - Load verifier key from Ledger
   - Sign all settlement transactions offline

3. **Separate Reimburse Address**
   - Use dedicated treasury wallet
   - Monitor balance and set alerts

4. **Dry Run on Testnet**
   - Deploy to testnet first
   - Run full test suite
   - Simulate production scenarios

5. **Gradual Rollout**
   - Start with small transaction limits
   - Monitor for 1-2 weeks
   - Gradually increase limits

### Mainnet Checklist

- [ ] Code audited by security firm
- [ ] All tests passing (unit + integration)
- [ ] Testnet deployment successful
- [ ] Admin keys in cold storage
- [ ] Verifier keys in HSM/KMS
- [ ] Monitoring and alerting configured
- [ ] Incident response plan documented
- [ ] Rollback procedure tested
- [ ] Team trained on operations
- [ ] Insurance/risk mitigation in place

---

## Quick Reference

### Key Commands

```powershell
# Build
stellar contract build

# Deploy
stellar contract deploy --wasm <path> --network <net> --source <key>

# Initialize
stellar contract invoke --id <id> --source <key> --network <net> -- initialize --admin <addr> --verifier <addr> --usdc_token <addr> --reimburse_address <addr>

# Query admin
stellar contract invoke --id <id> --source <key> --network <net> -- get_admin

# Create escrow
stellar contract invoke --id <id> --source <payer> --network <net> -- create_escrow --payer <addr> --amount <i128> --intent_hash <bytes32>

# Settle success
stellar contract invoke --id <id> --source verifier --network <net> -- settle_success --verifier <addr> --intent_hash <bytes32> --evidence_hash <bytes32>

# Settle refund
stellar contract invoke --id <id> --source verifier --network <net> -- settle_refund --verifier <addr> --intent_hash <bytes32> --evidence_hash <bytes32>
```

### Network Configurations

**Testnet**:
- RPC: `https://soroban-testnet.stellar.org`
- Horizon: `https://horizon-testnet.stellar.org`
- Passphrase: `Test SDF Network ; September 2015`
- USDC Issuer: `GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5`
- Friendbot: `https://friendbot.stellar.org`

**Mainnet**:
- RPC: `https://soroban-mainnet.stellar.org`
- Horizon: `https://horizon.stellar.org`
- Passphrase: `Public Global Stellar Network ; September 2015`
- USDC Issuer: `GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN`

---

**Last Updated**: 2024-12-14  
**Stellar CLI Version**: 30.0.1  
**Soroban SDK**: 30.0.0
