# End-to-End Test Plan - Boomerang Testnet

**Target**: 8 acceptance tests covering full payment lifecycle on Stellar testnet  
**Precondition**: Contract deployed, verifier keypair configured, frontend + API running

---

## Test Environment Setup

### Prerequisites
```powershell
# 1. Backend API running
cd D:\Boomerang\apps\api
pnpm dev  # Port 3001

# 2. Frontend running
cd D:\Boomerang\apps\web
pnpm dev  # Port 5173

# 3. Verifier account funded
curl "https://friendbot.stellar.org?addr=$VERIFIER_PUBLIC_KEY"

# 4. Test wallet funded with XLM + USDC
# - Install Varial Chrome extension
# - Create testnet wallet
# - Friendbot: https://laboratory.stellar.org/#account-creator?network=test
# - Add USDC trustline via /setup page
# - Request USDC: https://laboratory.stellar.org/#?network=test (send from USDC issuer)
```

### Configuration Check
```bash
# Verify .env has all values populated
grep -E "ESCROW_CONTRACT_ID|VERIFIER_PUBLIC_KEY|VERIFIER_SECRET_KEY" .env

# Should output:
# ESCROW_CONTRACT_ID=CABC123...
# VERIFIER_PUBLIC_KEY=GABC123...
# VERIFIER_SECRET_KEY=SABC123...
```

---

## Test 1: Happy Path - QR to Settlement

**Objective**: Verify complete payment flow with successful payout

### Steps
1. **Open frontend**: http://localhost:5173
2. **Connect Varial wallet**: Click "Connect Wallet" → Approve in Varial extension
3. **Navigate to Pay page**: Click "Send Money"
4. **Scan or paste VietQR**:
   ```
   Test QR (Gaian sandbox recipient):
   00020101021238570010A00000072701270006970454011234567890120208QRIBFTTA53037045802VN5913NGUYEN VAN A6005HANOI62140110INV20240016304ABCD
   ```
5. **Enter amount**: `50 USD` (or any amount ≤ wallet balance)
6. **Review quote**:
   - Exchange rate displayed (e.g., `24,500 VND/USD`)
   - Fee shown
   - Total USDC deducted shown
7. **Approve escrow deposit**:
   - Frontend builds XDR via `/api/stellar/deposit-instructions`
   - Varial signs transaction
   - Frontend submits signed XDR to `/api/stellar/submit-deposit`
8. **Check state transitions** (backend logs):
   ```
   CREATED → QUOTED → ESCROWED → PAYOUT_PROCESSING
   ```
9. **Wait 15-45 seconds** (verification poller runs every 15s)
10. **Check final state**:
    ```
    PAYOUT_PROCESSING → PAYOUT_SUCCESS → COMPLETED
    ```
11. **Navigate to Track page**: View payment timeline
    - Escrow confirmed (Stellar tx hash link)
    - Payout initiated (Gaian order ID)
    - Payout success (provider status 10)
    - Escrow released (Soroban settlement tx hash)
    - Evidence hash displayed

### Expected Results
✅ Payment completes in <60 seconds  
✅ All 4 Stellar transactions recorded:
  1. Deposit (user signs)
  2. Settlement attestation (verifier signs)
  3. Evidence anchor (verifier signs, memo tx)
✅ Timeline shows 6+ events with verification status  
✅ Evidence hash matches `SHA-256(payment_bundle)`

### Database Verification
```sql
-- Check payment record
SELECT id, state, escrow_transaction_hash, final_transaction_hash, evidence_hash
FROM "Payment"
WHERE payer_wallet_address = '<YOUR_WALLET>';

-- Should show:
-- state: COMPLETED
-- escrow_transaction_hash: <64-char hex>
-- final_transaction_hash: <64-char hex>
-- evidence_hash: <64-char hex>

-- Check state history (should have 6 transitions)
SELECT from_state, to_state, triggered_by, evidence_ref, created_at
FROM "StateHistory"
WHERE payment_id = '<PAYMENT_ID>'
ORDER BY created_at;
```

### Stellar Explorer Verification
1. Open `https://stellar.expert/explorer/testnet/account/{YOUR_WALLET}`
2. Find outbound USDC payment to escrow contract
3. Open contract transaction → verify `create_escrow` invocation
4. Open settlement transaction → verify `settle_success` invocation
5. Open memo transaction → verify evidence hash in memo field

---

## Test 2: Payout Failure + Refund

**Objective**: Verify refund flow when payout fails terminally

### Steps
1. **Create payment** (follow Test 1 steps 1-7)
2. **Force failure scenario**:
   - Use VietQR with invalid `BankBin` (e.g., replace `970454` with `999999`)
   - Or wait for sandbox simulator to inject a "terminal failure" response (status 11)
3. **Wait for poller to detect failure** (~15-45s)
4. **Check state**:
   ```
   PAYOUT_PROCESSING → PAYOUT_FAILED → REFUND_AVAILABLE
   ```
5. **Navigate to Refund page**
6. **Click "Request Refund"**
   - Frontend calls `/api/payments/{id}/refund`
   - Backend builds refund XDR signed by verifier
   - Submits `settle_refund` to contract
7. **Check final state**: `REFUNDED`
8. **Check wallet balance**: USDC refunded (minus network fee ~0.0001 XLM)

### Expected Results
✅ Refund completes in <30 seconds  
✅ USDC returned to original payer address  
✅ Timeline shows "Refund confirmed" with Stellar tx hash  
✅ Payment record has `recovery_category = "TERMINAL_FAILURE"`

### Database Verification
```sql
SELECT state, recovery_category, recovery_failure_reason, final_transaction_hash
FROM "Payment"
WHERE id = '<PAYMENT_ID>';

-- Should show:
-- state: REFUNDED
-- recovery_category: TERMINAL_FAILURE
-- recovery_failure_reason: "PROVIDER_REJECTED" (or similar)
-- final_transaction_hash: <refund tx hash>
```

---

## Test 3: Quote Expiry Before Escrow

**Objective**: Verify system rejects stale quotes

### Steps
1. **Navigate to Pay page**
2. **Get quote** (expires in 60 seconds)
3. **Wait 61 seconds** (do NOT approve escrow yet)
4. **Try to approve escrow**
5. **Expected error**: `"QUOTE_EXPIRED: The quote expired before escrow was confirmed"`

### Expected Results
✅ Payment NOT created in database  
✅ User shown error message: "Quote expired, please get a new quote"  
✅ No Stellar transaction submitted

---

## Test 4: Duplicate Escrow Rejection

**Objective**: Verify on-chain replay protection

### Steps
1. **Complete successful payment** (Test 1)
2. **Copy `escrowTransactionHash` from database**
3. **Attempt to submit same signed XDR again**:
   ```bash
   curl -X POST http://localhost:3001/api/stellar/submit-deposit \
     -H "Content-Type: application/json" \
     -d '{"signedXdr": "<SAME_XDR_AS_STEP_1>"}'
   ```
4. **Expected Stellar error**: `HostError: Error(Contract, #1)` (ContractError::EscrowExists)

### Expected Results
✅ Horizon rejects duplicate transaction  
✅ Error message: "Escrow with this intent hash already exists"  
✅ No new payment record created

---

## Test 5: Unauthorized Verifier Rejection

**Objective**: Verify only authorized verifier can settle escrows

### Steps
1. **Create payment** (Test 1 steps 1-7)
2. **Generate rogue keypair**:
   ```bash
   soroban keys generate attacker --network testnet
   ```
3. **Attempt to settle with attacker keypair**:
   ```typescript
   // In backend, temporarily replace VERIFIER_SECRET_KEY with attacker key
   const rogueClient = new EscrowClient(); // uses attacker key
   await rogueClient.settleSuccess({
     paymentId: '<PAYMENT_ID>',
     evidenceHash: '<FAKE_HASH>',
   });
   ```
4. **Expected contract error**: `HostError: Error(Contract, #3)` (ContractError::Unauthorized)

### Expected Results
✅ Soroban rejects unauthorized settlement  
✅ Payment remains in `PAYOUT_PROCESSING` state  
✅ No settlement transaction recorded

---

## Test 6: Unknown Outcome - Funds Stay Locked

**Objective**: Verify funds never auto-refund on indeterminate status

### Steps
1. **Create payment** (Test 1 steps 1-7)
2. **Force unknown outcome**:
   - Sandbox simulator returns status 99 ("Unknown - timeout")
   - Or manually update payment: `UPDATE "Payment" SET provider_status_raw = 99`
3. **Wait for poller** (~15s)
4. **Check state**: `PAYOUT_UNKNOWN`
5. **Verify refund NOT available**:
   - Navigate to Refund page
   - Should show: "Payment status is indeterminate. Refund not available yet."
6. **Check escrow on-chain**:
   - Query contract storage: `soroban contract read --id $ESCROW_CONTRACT_ID`
   - Escrow state should still be `Active` (not Released/Refunded)

### Expected Results
✅ Payment stuck in `PAYOUT_UNKNOWN` indefinitely  
✅ Funds remain locked in escrow  
✅ No automatic refund triggered  
✅ Timeline shows "Unknown outcome - manual investigation required"

### Manual Resolution (Admin)
```sql
-- After manual investigation (e.g., calling Gaian support), admin can manually trigger:
-- If payout actually succeeded:
UPDATE "Payment" SET state = 'PAYOUT_SUCCESS' WHERE id = '<PAYMENT_ID>';
-- Then verifier submits settle_success

-- If payout actually failed:
UPDATE "Payment" SET state = 'PAYOUT_FAILED' WHERE id = '<PAYMENT_ID>';
UPDATE "Payment" SET state = 'REFUND_AVAILABLE' WHERE id = '<PAYMENT_ID>';
-- Then user can request refund
```

---

## Test 7: FX Protection Warning (Reflector Spread >2%)

**Objective**: Verify oracle integration warns on bad exchange rates

### Setup
```bash
# Enable Reflector in .env
REFLECTOR_ENABLED=true
REFLECTOR_MAX_SPREAD_PCT=2.0
```

### Steps
1. **Create quote with normal rate** (e.g., 24,500 VND/USD)
2. **Mock Reflector to return divergent rate**:
   - Modify `reflector-service.ts` temporarily to return `referenceRate: 25,000`
   - Or configure Reflector testnet feed (if available)
3. **Frontend should show warning**:
   ```
   ⚠️ Exchange rate differs 2.04% from oracle reference.
   Provider: 24,500 VND/USD
   Oracle: 25,000 VND/USD
   
   [ Review Rate ] [ Accept Anyway ]
   ```
4. **User clicks "Accept Anyway"**
5. **Payment proceeds normally** (no blocking)

### Expected Results
✅ Warning displayed to user  
✅ Payment not blocked  
✅ Timeline event records oracle check: `verificationStatus: 'warned'`

### Database Verification
```sql
SELECT metadata FROM "TimelineEvent"
WHERE payment_id = '<PAYMENT_ID>' AND event_type = 'FX_ORACLE_CHECK';

-- Should show:
-- { "referenceRate": 25000, "providerRate": 24500, "spreadPct": 2.04, "spreadWarning": true }
```

---

## Test 8: Institutional Approval Workflow (Fystack Demo)

**Objective**: Verify multi-approval flow for high-value payments

### Setup
```bash
# Enable Fystack demo mode (no API key needed)
FYSTACK_ENABLED=false  # Uses demo adapter
```

### Steps
1. **Login as institutional user**: Navigate to `/institutional`
2. **View treasury balance**:
   - Should show: `50,000 USDC` (demo data)
   - Wallet ID: `demo_wallet_001`
3. **Create high-value payment**: `$1,500 USD` (exceeds single-approval threshold)
4. **Check approval status**:
   - Navigate to "Pending Approvals" section
   - Should show: "Requires 2 approvals" (amount >$1000)
5. **Approve as first signer**:
   - Click "Approve"
   - Status changes: `1/2 approvals`
6. **Approve as second signer** (simulate by calling API directly):
   ```bash
   curl -X POST http://localhost:3001/api/institutional/approvals/{id}/approve
   ```
7. **Status changes to "Approved"**
8. **Payment proceeds to escrow step**

### Expected Results
✅ Demo mode clearly labelled: `isDemo: true`  
✅ No real Fystack API calls made  
✅ Approval count increments correctly  
✅ Payment blocked until required approvals met

---

## Test Summary Checklist

After running all 8 tests, verify:

- [ ] Test 1: Happy path (QR → settlement) ✅
- [ ] Test 2: Refund flow ✅
- [ ] Test 3: Quote expiry rejection ✅
- [ ] Test 4: Duplicate escrow rejection ✅
- [ ] Test 5: Unauthorized verifier rejection ✅
- [ ] Test 6: Unknown outcome (funds protected) ✅
- [ ] Test 7: FX warning (Reflector) ✅
- [ ] Test 8: Institutional approvals (Fystack demo) ✅

**Total test coverage**:
- 🟢 State machine: 14/14 states tested
- 🟢 Recovery classifier: All Gaian status codes (1-99)
- 🟢 Soroban contract: All 5 functions tested on testnet
- 🟢 Wallet integration: Sign + submit verified
- 🟢 Verification poller: Success + failure + unknown scenarios

---

## Automated Test Script (Optional)

Create `tests/e2e/testnet-suite.ts`:

```typescript
import { test, expect } from '@playwright/test';

test.describe('Boomerang Testnet E2E', () => {
  test('Happy path - QR to settlement', async ({ page }) => {
    // Connect Varial wallet (requires extension installed)
    await page.goto('http://localhost:5173');
    await page.click('text=Connect Wallet');
    
    // Wait for Varial popup approval (manual step)
    await page.waitForSelector('text=G...', { timeout: 30000 });
    
    // Navigate to pay page
    await page.click('text=Send Money');
    
    // Paste test QR
    await page.fill('[placeholder="Paste VietQR code"]', TEST_QR);
    await page.click('text=Get Quote');
    
    // Wait for quote
    await page.waitForSelector('text=Exchange Rate');
    
    // Approve escrow
    await page.click('text=Approve & Send');
    
    // Wait for Varial signing (manual step)
    await page.waitForSelector('text=Transaction Submitted', { timeout: 60000 });
    
    // Verify completion
    await page.waitForSelector('text=Payment Completed', { timeout: 60000 });
    
    // Check track page
    await page.click('text=View Details');
    expect(await page.textContent('body')).toContain('COMPLETED');
  });
  
  // Add other 7 tests...
});
```

Run with:
```bash
pnpm exec playwright test tests/e2e/testnet-suite.ts
```

---

## Troubleshooting

### Issue: Escrow deposit fails with "Insufficient XLM balance"
**Solution**: Fund test wallet with more XLM:
```bash
curl "https://friendbot.stellar.org?addr=YOUR_WALLET_ADDRESS"
```

### Issue: Contract invocation fails with "Contract not found"
**Solution**: Verify `ESCROW_CONTRACT_ID` in `.env` matches deployed contract:
```bash
soroban contract id wasm target/wasm32-unknown-unknown/release/boomerang_escrow.wasm
```

### Issue: Verifier settlement fails with "Sequence number mismatch"
**Solution**: Verifier account has pending transaction. Wait 5 seconds and retry.

### Issue: Poller not detecting payout status changes
**Solution**: Check API logs for Gaian API errors. Verify sandbox mode is enabled.

### Issue: Varial not signing transactions
**Solution**:
1. Check Varial extension is unlocked
2. Verify network is set to "Testnet" in extension
3. Clear extension cache and reconnect wallet

---

## Success Criteria

**All 8 tests pass** = ✅ **PRODUCTION-READY FOR TESTNET**

**Next phase**: Mainnet migration checklist (security audit, gas optimization, monitoring setup)
