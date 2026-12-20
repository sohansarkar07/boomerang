# 🚀 Quick Start - Testing from India

## Setup (5 minutes)

### 1. Install Freighter Wallet
```
Visit: https://freighter.app/
Install browser extension
Create new wallet (save your secret key!)
Switch to TESTNET in settings
```

### 2. Get Test XLM
```
Visit: https://friendbot.stellar.org/
Paste your Freighter public key
Click "Get test network lumens"
Wait 5 seconds
```

### 3. Get Test USDC
```bash
# In BOOMERANG directory
npm install @stellar/stellar-sdk
node get-test-usdc.js YOUR_PUBLIC_KEY

# Follow the instructions to add USDC trustline
```

### 4. Start BOOMERANG
```bash
# Terminal 1 - API Server
cd d:\Boomerang\apps\api
pnpm dev

# Terminal 2 - Web App
cd d:\Boomerang\apps\web
pnpm dev
```

---

## Make Your First Payment (2 minutes)

### Step 1: Open BOOMERANG
```
http://localhost:5173
```

### Step 2: Login & Connect Wallet
- Register with any email
- Click "Connect Wallet"
- Select Freighter
- Approve connection

### Step 3: Start a Payment
- Click "Pay" in sidebar
- Paste this test string:
  ```
  970436|1234567890|500000|Test from India
  ```
- Click "Parse QR String"

### Step 4: Complete Payment
- Review recipient (simulated Vietnamese bank)
- Confirm VND amount: `500000` (500,000 VND)
- Click "Get Quote"
- Review exchange rate & fees
- Click "Confirm & Sign"
- Approve in Freighter wallet
- Wait ~10 seconds
- Payment complete! 🎉

---

## Test with Camera (Optional)

### Desktop Camera:
1. Click "Scan with Camera" button
2. Allow camera permissions
3. Point at any QR code
4. It will auto-scan (sandbox mode accepts any QR)

### Mobile Phone:
1. Find your computer's IP: `ipconfig` (Windows)
2. Update `apps/api/.env`:
   ```
   CORS_ORIGIN=http://192.168.1.XXX:5173
   ```
3. Restart API server
4. Access from phone: `http://192.168.1.XXX:5173`
5. Mobile camera works better for scanning

---

## Quick Test Strings

```bash
# Simple success
test-india-001

# With bank details
970436|1234567890|500000|Success Test

# Different amounts
970436|1234567890|50000|Small Payment     # 50,000 VND (~$2)
970436|1234567890|1000000|Large Payment   # 1M VND (~$40)

# Different banks
970407|9876543210|750000|Techcombank      # Techcombank
970432|1122334455|800000|VPBank           # VPBank
```

---

## What You'll See

### 1. Parse QR ✓
```
Bank: Vietcombank (Simulated)
Account: 1234567890
Name: NGUYEN VAN A (Simulated)
```

### 2. Quote ✓
```
VND Amount: 500,000
Exchange Rate: 25,200 VND/USDC
USDC Needed: ~19.84 USDC
Fee: 1.5% (~0.30 USDC)
Total: ~20.14 USDC
Expires: 120 seconds
```

### 3. Sign Transaction ✓
```
Freighter opens
Shows USDC escrow amount
Approve → Transaction submitted
```

### 4. Processing ✓
```
Escrow confirmed ✓ (~5 sec)
Payout initiated ✓ (simulated)
VND delivered ✓ (simulated)
Payment complete! ✓
```

### 5. Payment Passport ✓
```
Receipt with QR code
Transaction hash
Timeline of events
Share link
```

---

## Common Issues

### ❌ "Wallet not connected"
**Fix:** Make sure Freighter is on **TESTNET** network

### ❌ "Insufficient USDC"
**Fix:** Get more test USDC (see TESTING_GUIDE.md)

### ❌ "API not running"
**Fix:** Check terminal, run `pnpm dev` in `apps/api`

### ❌ "Quote expired"
**Fix:** Complete signing within 120 seconds, or get new quote

### ❌ Camera not working
**Fix:** Grant permissions, or use manual string input

---

## Understanding Sandbox Mode

**Everything is simulated:**
- ✅ No real Vietnamese banks
- ✅ No real USDC spent (testnet only)
- ✅ No Gaian API needed
- ✅ Works from anywhere (India, USA, etc.)
- ✅ All payments marked `isLive: false`

**What's real:**
- ✅ Stellar Testnet transactions (real blockchain)
- ✅ Smart contract escrow (real Soroban)
- ✅ Database records (real PostgreSQL)
- ✅ Payment state machine (real recovery engine)

---

## Explore More

### View Documentation
```
Click "Documentation" in navbar
Learn about:
- Gaian Solutions (VND settlement partner)
- Fystack (MPC wallet provider)
- Stellar Network (blockchain)
- Payment flow details
- API reference
```

### Try MPC Wallets
```
1. Click "Institutional" in navbar
2. Create organization
3. Create MPC wallet (simulated Fystack)
4. View treasury management
5. Add team members
```

### Check Analytics
```
Click "Analytics" in navbar
View:
- Payment volume charts
- Success rates
- Average transaction size
- Monthly trends
```

---

## Need Help?

📖 **Full Guide:** See `TESTING_GUIDE.md` for detailed instructions

🐛 **Issues:** Check browser console for errors

💬 **Questions:** Check the codebase documentation

---

## Summary

**You can test BOOMERANG from India with:**
- ✅ Freighter wallet (Testnet)
- ✅ Test USDC (free)
- ✅ Sandbox mode (no real banks)
- ✅ Any test QR string
- ✅ Camera scanning (desktop/mobile)

**Time to first payment:** ~7 minutes including setup! 🚀

**Have fun testing! 🎉**
