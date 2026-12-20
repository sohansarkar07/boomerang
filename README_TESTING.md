# 🧪 BOOMERANG Testing Documentation

## 📚 Available Guides

### 1. **QUICKSTART_INDIA.md** ⭐ START HERE
**For:** First-time testing from India  
**Time:** 7 minutes  
**What:** Step-by-step setup and first payment  
**Perfect for:** Getting started quickly

### 2. **TESTING_GUIDE.md** 📖 COMPREHENSIVE
**For:** Detailed testing instructions  
**Coverage:** Complete testing scenarios  
**What:** All features, troubleshooting, advanced scenarios  
**Perfect for:** Deep testing and development

### 3. **generate-test-qr.html** 🎯 TOOL
**For:** Generating test QR codes  
**Usage:** Open in browser  
**What:** Visual QR generator with copy/paste  
**Perfect for:** Creating test payment strings

### 4. **get-test-usdc.js** 💰 TOOL
**For:** Setting up test USDC  
**Usage:** `node get-test-usdc.js YOUR_PUBLIC_KEY`  
**What:** Checks account and guides USDC setup  
**Perfect for:** Wallet preparation

---

## 🚀 Quick Reference

### Start the Application
```bash
# Terminal 1 - API Server
cd apps/api
pnpm dev
# Running on http://localhost:3001

# Terminal 2 - Web App
cd apps/web
pnpm dev
# Running on http://localhost:5173
```

### Test Payment String (Copy-Paste Ready)
```
970436|1234567890|500000|Test from India
```

### Generate Custom Test QR
```bash
# Open in browser
start generate-test-qr.html

# Or manually format:
# bankBin|accountNumber|amount|description
970407|9876543210|750000|My Custom Test
```

---

## 📱 Testing Methods

### Method 1: Manual String Input (Easiest)
1. Copy test string
2. Go to Pay page
3. Paste in text area
4. Click "Parse QR String"

### Method 2: Camera Scan
1. Generate QR code (use generate-test-qr.html)
2. Click "Scan with Camera"
3. Point at QR code
4. Auto-fills text area

### Method 3: Generated QR
1. Open generate-test-qr.html
2. Customize bank, amount, etc.
3. Copy string or scan QR
4. Use in BOOMERANG

---

## 🌍 Testing from India - What You Need

### ✅ Required (Free)
- Freighter Wallet (browser extension)
- Stellar Testnet account (free from Friendbot)
- Test XLM (free from Friendbot)
- Test USDC (free, see guides)

### ❌ NOT Required
- Real money
- Vietnamese bank account
- Real USDC
- Gaian API access
- VPN or location spoofing
- Vietnamese phone number

---

## 🎓 Test Scenarios

### Basic Success Flow
```
String: 970436|1234567890|500000|Success Test
Expected: Payment completes successfully
Time: ~10 seconds
```

### Small Payment
```
String: 970436|1234567890|50000|Small Payment
Amount: 50,000 VND (~$2 USD)
Expected: Success
```

### Large Payment
```
String: 970436|1234567890|5000000|Large Payment
Amount: 5,000,000 VND (~$200 USD)
Expected: Success (if you have enough test USDC)
```

### Different Banks
```
Vietcombank:  970436|1234567890|500000|VCB Test
Techcombank:  970407|9876543210|500000|TCB Test
VPBank:       970432|1122334455|500000|VPB Test
MBBank:       970422|9999888877|500000|MBB Test
```

---

## 🔧 Troubleshooting Quick Fixes

### Issue: "Wallet not connected"
```bash
✓ Check Freighter is on TESTNET
✓ Click "Connect Wallet" button
✓ Approve connection in Freighter
```

### Issue: "Insufficient USDC balance"
```bash
✓ Check balance in Freighter
✓ Run: node get-test-usdc.js YOUR_KEY
✓ Follow instructions to get test USDC
```

### Issue: "API not running"
```bash
✓ cd apps/api
✓ pnpm dev
✓ Check http://localhost:3001/health
```

### Issue: "Quote expired"
```bash
✓ Complete signing within 120 seconds
✓ Click "Get Fresh Quote" to restart
```

### Issue: Camera not working
```bash
✓ Grant camera permissions
✓ Use HTTPS or localhost
✓ Or use manual string input instead
```

---

## 📊 Expected Results

### Parse QR Response
```json
{
  "success": true,
  "data": {
    "bankBin": "970436",
    "bankName": "Vietcombank (Simulated)",
    "accountNumber": "1234567890",
    "accountName": "NGUYEN VAN A (Simulated)",
    "amount": 500000,
    "isLive": false
  }
}
```

### Quote Response
```json
{
  "success": true,
  "data": {
    "quoteId": "sim_quote_1234567890",
    "vndAmount": 500000,
    "usdcAmount": "19.841270",
    "exchangeRate": 25200,
    "fee": "0.297619",
    "expiresAt": "2024-01-15T10:30:00Z",
    "isLive": false
  }
}
```

### Payment Complete
```
State: COMPLETED
Escrow: Confirmed on Stellar
Payout: Simulated VND delivery
Time: ~10 seconds total
Receipt: Payment passport generated
```

---

## 🎯 Testing Checklist

### Setup Phase
- [ ] Freighter installed
- [ ] Switched to Testnet
- [ ] Got test XLM from Friendbot
- [ ] Added USDC trustline
- [ ] Got test USDC (~100+ USDC)
- [ ] API server running
- [ ] Web app running

### Payment Flow
- [ ] Connected wallet to BOOMERANG
- [ ] Generated/copied test QR string
- [ ] Parsed QR successfully
- [ ] Reviewed recipient details
- [ ] Got quote (120s timer)
- [ ] Signed transaction in Freighter
- [ ] Escrow confirmed on Stellar
- [ ] Payment completed
- [ ] Viewed payment passport

### Features
- [ ] Camera scan (if available)
- [ ] Manual string input
- [ ] Dashboard shows payment
- [ ] Analytics updated
- [ ] MPC wallet creation
- [ ] Documentation accessible
- [ ] Mobile responsive layout

---

## 🌟 Advanced Testing

### Test with Different Wallets
- Freighter (recommended)
- Albedo
- Lobstr
- xBull

### Test on Different Devices
- Desktop browser
- Mobile browser (use IP address)
- Tablet

### Test Different Browsers
- Chrome/Edge (recommended)
- Firefox
- Safari
- Brave

### Test MPC Wallets
1. Go to Institutional page
2. Create organization
3. Create MPC wallet (simulated Fystack)
4. View treasury management
5. Add team members (simulated)

---

## 📞 Support Resources

### Documentation
- `QUICKSTART_INDIA.md` - Fast start guide
- `TESTING_GUIDE.md` - Complete testing manual
- `Documentation` page in app - Feature guide

### Tools
- `generate-test-qr.html` - QR generator
- `get-test-usdc.js` - USDC setup helper

### Code Reference
- `apps/api/src/services/payment-service.ts` - Payment logic
- `apps/web/src/pages/PayPage.redesign.tsx` - Payment UI
- `packages/gaian/src/sandbox-adapter.ts` - Sandbox mode

---

## 🎉 You're Ready!

**Everything you need to test BOOMERANG from India:**
✅ No real money  
✅ No Vietnamese bank  
✅ No special access  
✅ Works everywhere  

**Start testing in under 10 minutes! 🚀**

---

## 📝 Notes

**Sandbox Mode (Default):**
- All payments are simulated
- Marked with `isLive: false`
- No real Gaian API calls
- No real Vietnamese banks involved
- Perfect for testing and development

**Testnet (Stellar):**
- Real blockchain (Stellar Testnet)
- Real smart contracts (Soroban)
- Real transactions (but test tokens)
- Free to use
- Reset anytime with new account

**Production Mode (Requires Gaian):**
- Set `GAIAN_USE_LIVE=true` in .env
- Real Gaian API credentials needed
- Real Vietnamese bank integration
- Real VND settlements
- Requires licensing and compliance

---

**Happy Testing! 🎊**
