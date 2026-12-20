# BOOMERANG Testing Guide - India Edition

## Overview
You can test BOOMERANG from India using **sandbox mode**. All transactions are simulated and don't require real Vietnamese banks, real USDC, or Vietnamese banking connections.

---

## Prerequisites

### 1. **Stellar Testnet Wallet**
You need a Stellar wallet with **test USDC** on Stellar Testnet.

**Option A: Use Freighter Wallet (Recommended)**
1. Install Freighter browser extension: https://freighter.app/
2. Create a new wallet (save your secret key!)
3. Switch to **Testnet** in Freighter settings
4. Copy your public key (starts with `G...`)

**Option B: Use Albedo or Lobstr**
- Both support Stellar Testnet
- Follow their setup instructions

### 2. **Get Test XLM & USDC**

**Step 1: Get Test XLM (for transaction fees)**
```bash
# Method 1: Friendbot (easiest)
Visit: https://friendbot.stellar.org/
Paste your public key and click "Get test network lumens"

# Method 2: Stellar Laboratory
Visit: https://laboratory.stellar.org/#account-creator?network=test
Enter your public key and click "Get test lumens"
```

**Step 2: Add USDC Trustline**
1. Go to: https://laboratory.stellar.org/#?network=test
2. Click "Build Transaction"
3. Source Account: Your public key
4. Transaction Type: `Change Trust`
5. Asset Code: `USDC`
6. Issuer: `GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5` (Circle testnet USDC)
7. Sign with your secret key
8. Submit to network

**Step 3: Get Test USDC**
```bash
# Use Stellar Laboratory to send yourself test USDC
# Or use this Node.js script:
```

Create a file `get-test-usdc.js`:
```javascript
const StellarSdk = require('@stellar/stellar-sdk');

const server = new StellarSdk.Horizon.Server('https://horizon-testnet.stellar.org');
const sourceKeys = StellarSdk.Keypair.fromSecret('YOUR_SECRET_KEY');
const destinationId = 'YOUR_PUBLIC_KEY';

// USDC on testnet
const usdcAsset = new StellarSdk.Asset(
  'USDC',
  'GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5'
);

(async function() {
  const account = await server.loadAccount(destinationId);
  const transaction = new StellarSdk.TransactionBuilder(account, {
    fee: StellarSdk.BASE_FEE,
    networkPassphrase: StellarSdk.Networks.TESTNET
  })
    .addOperation(StellarSdk.Operation.payment({
      destination: destinationId,
      asset: usdcAsset,
      amount: '1000.00' // 1000 test USDC
    }))
    .setTimeout(30)
    .build();
  
  transaction.sign(sourceKeys);
  const result = await server.submitTransaction(transaction);
  console.log('Success! USDC sent:', result.hash);
})();
```

---

## Running the Application

### 1. **Start the API Server**
```bash
cd d:\Boomerang\apps\api
pnpm dev
```

The API will start on http://localhost:3001

**Note:** Sandbox mode is **enabled by default** (no Gaian API needed)

### 2. **Start the Web App**
```bash
cd d:\Boomerang\apps\web
pnpm dev
```

The web app will start on http://localhost:5173

---

## Testing Payment Flow

### Method 1: Camera Scan (Mobile/Desktop with Camera)

1. **Open BOOMERANG:** http://localhost:5173
2. **Login/Register** with your test account
3. **Connect Wallet:** Click "Connect Wallet" → Select Freighter → Approve
4. **Go to Pay Page:** Click "Pay" in sidebar
5. **Click "Scan with Camera"** button
6. **Scan a Test QR Code:**
   - Generate a test VietQR at: https://vietqr.io/
   - Or use a sample QR image (search "VietQR example" online)
   - Or create your own test QR with format: `970436|1234567890|500000|Test Payment`

**Note:** The camera scanner will work with any QR code. In sandbox mode, it will be parsed as simulated Vietnamese banking data.

### Method 2: Manual String Input (Recommended for Testing)

1. **Open BOOMERANG:** http://localhost:5173
2. **Login/Register** with your test account
3. **Connect Wallet**
4. **Go to Pay Page**
5. **Paste Test QR String:**

**Test QR String Format:**
```
bankBin|accountNumber|amount|description
```

**Example Test Strings:**

```bash
# Success scenario (payment completes)
970436|1234567890|500000|Test Payment Success

# Different amounts
970436|9876543210|1000000|Large Payment Test
970436|1111222233|50000|Small Payment Test

# Any random string will work (sandbox mode)
test-payment-india-001
my-test-transaction-123
```

6. **Click "Parse QR String"**
7. **Review Recipient Details:**
   - Bank: Vietcombank (Simulated)
   - Account: 1234567890
   - Name: NGUYEN VAN A (Simulated)

8. **Enter VND Amount:** e.g., `500000` (500,000 VND = ~$20 USD equivalent)
9. **Click "Get Quote"**
10. **Review Quote:**
    - Exchange Rate: 25,200 VND per USDC
    - Fee: 1.5%
    - Total USDC needed
    - Quote expires in 120 seconds

11. **Click "Confirm & Sign"**
12. **Approve in Freighter Wallet**
13. **Wait for Processing** (simulated, takes ~5-10 seconds)
14. **Payment Complete!** You'll see the payment passport

---

## Test Scenarios

The sandbox supports different scenarios. You can test various outcomes:

### 1. **Successful Payment (Default)**
```
970436|1234567890|500000|Success Test
```
- Payment completes successfully
- Funds escrowed and released
- VND delivered to recipient

### 2. **Different Banks**
```bash
# Vietcombank (970436)
970436|1234567890|500000|Vietcombank Test

# Techcombank (970407)
970407|9876543210|750000|Techcombank Test

# VPBank (970432)
970432|1122334455|1000000|VPBank Test
```

### 3. **Various Amounts**
```bash
# Minimum (1,000 VND)
970436|1234567890|1000|Minimum Amount

# Small (50,000 VND ~ $2)
970436|1234567890|50000|Small Payment

# Medium (500,000 VND ~ $20)
970436|1234567890|500000|Medium Payment

# Large (5,000,000 VND ~ $200)
970436|1234567890|5000000|Large Payment
```

---

## Expected Flow

### Step 1: Parse QR ✓
- API parses the QR string
- Returns recipient bank details (simulated)
- Status: `isLive: false` indicates sandbox mode

### Step 2: Get Quote ✓
- Exchange rate: 25,200 VND/USDC (simulated)
- Fee: 1.5% of USDC amount
- Quote valid for 120 seconds
- USDC amount calculated automatically

### Step 3: Confirm & Sign ✓
- Payment created in database
- Status: `CREATED` → `QUOTED`
- Escrow XDR generated for Stellar

### Step 4: Sign Transaction ✓
- Freighter wallet opens
- Shows USDC amount being escrowed
- User approves transaction
- Signed XDR submitted to Stellar Testnet

### Step 5: Escrow Confirmed ✓
- Stellar transaction mined (~5 seconds)
- Status: `QUOTED` → `ESCROWED`
- Backend detects escrow transaction

### Step 6: Payout Initiated ✓
- Simulated payout to Vietnamese bank
- Status: `ESCROWED` → `PAYOUT_INITIATED`
- Sandbox simulates bank transfer

### Step 7: Payment Complete ✓
- Sandbox simulates successful delivery (~5 seconds)
- Status: `PAYOUT_INITIATED` → `COMPLETED`
- Escrow released on Stellar
- Payment passport available

---

## Troubleshooting

### "Wallet not connected"
- Make sure Freighter is on **Testnet** network
- Click "Connect Wallet" and approve the connection

### "Insufficient USDC balance"
- Check your USDC balance in Freighter
- Get more test USDC from the script above
- Minimum: ~0.5 USDC for small payments

### "Quote expired"
- Quotes expire in 120 seconds
- Click "Get Fresh Quote" to restart
- Complete signing within 2 minutes

### "API not running"
- Check if `pnpm dev` is running in `apps/api`
- API should be on http://localhost:3001
- Check browser console for errors

### "Camera not working"
- Grant camera permissions in browser
- Use HTTPS or localhost (required for camera API)
- Try manual string input as fallback

### "Transaction failed on Stellar"
- Check you have enough XLM for fees (~0.00001 XLM per tx)
- Verify USDC trustline is added
- Check Freighter is on Testnet network

---

## Viewing Payment History

1. **Dashboard Page:** Shows recent payments
2. **Analytics Page:** Shows charts and statistics
3. **Payment Detail:** Click any payment to see full details
4. **Payment Passport:** Shareable receipt with QR code

---

## Testing from Mobile (iPhone/Android)

### Local Network Testing

1. **Find your computer's IP:**
   ```bash
   # Windows
   ipconfig
   # Look for "IPv4 Address" (e.g., 192.168.1.100)
   ```

2. **Update CORS in API:**
   Edit `apps/api/.env`:
   ```env
   CORS_ORIGIN=http://192.168.1.100:5173
   ```

3. **Access from mobile:**
   ```
   http://192.168.1.100:5173
   ```

4. **Connect mobile wallet:**
   - Install Freighter mobile or Lobstr
   - Switch to Testnet
   - Connect via WalletConnect (if supported)

### Camera Testing on Mobile
- Mobile cameras work better for QR scanning
- Point camera at any VietQR code
- Scanner auto-detects and fills the input

---

## Real Gaian Integration (Optional)

If you want to test with **real Gaian API** (requires Gaian account):

1. **Get Gaian API credentials** from Gaian Solutions
2. **Update `apps/api/.env`:**
   ```env
   GAIAN_USE_LIVE=true
   GAIAN_API_KEY=your_api_key
   GAIAN_API_SECRET=your_api_secret
   GAIAN_BASE_URL=https://api.gaian.solutions
   ```
3. **Restart API server**
4. **Use real VietQR codes** from Vietnamese banking apps

**Note:** Real Gaian requires Vietnamese banking verification and is not available in India without proper licensing.

---

## Summary

**For India Testing:**
- ✅ Use Sandbox Mode (default)
- ✅ Stellar Testnet (not mainnet)
- ✅ Test USDC (free from faucets)
- ✅ Camera scanning works with any QR
- ✅ Manual string input (easiest)
- ✅ All payments are simulated
- ✅ No real money involved
- ✅ No Vietnamese bank needed

**Quick Start:**
```bash
# Terminal 1
cd d:\Boomerang\apps\api
pnpm dev

# Terminal 2
cd d:\Boomerang\apps\web
pnpm dev

# Browser
http://localhost:5173
```

**Test String:**
```
970436|1234567890|500000|Test from India
```

**Enjoy testing BOOMERANG! 🚀**
