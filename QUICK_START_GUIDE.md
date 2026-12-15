# Quick Start Guide - Boomerang Testnet

**Status**: ✅ Servers Running  
**Frontend**: http://localhost:5173  
**Backend**: http://localhost:3001

---

## ✅ What's Running

### Frontend (Port 5173)
- Vite dev server active
- React application loaded
- Contract configuration set
- Ready for wallet connection

### Backend (Port 3001)
- Express API server active
- Contract ID: `CBOIK7IF564O44SAMNC7F5CX6NBLZXRSE4CW2FBHOBYTXRXQQAGY2K2P`
- Gaian: SIMULATED mode (sandbox)
- Verification poller: Running every 15 seconds
- Database: Connected to PostgreSQL

---

## 🎯 Next Steps

### 1. Install Wallet (If Not Already Installed)

**Option A: Freighter (Recommended)**
1. Chrome Web Store: Search "Freighter"
2. Click "Add to Chrome"
3. Pin extension to toolbar
4. Create new wallet (save recovery phrase!)
5. Switch to Testnet:
   - Open Freighter → Settings
   - Network → Select "Testnet"

**Option B: Varial**
Similar to Freighter, search "Varial Wallet" in Chrome Web Store

### 2. Fund Your Testnet Wallet

**Get XLM** (Required for transaction fees):
1. Copy your public key from wallet (starts with `G...`)
2. Visit: https://friendbot.stellar.org
3. Paste your public key
4. Click "Get test network lumens"
5. Wait 5-10 seconds
6. Verify: Wallet shows ~10,000 XLM

**Add USDC Trustline**:
1. Visit: https://laboratory.stellar.org/#txbuilder?network=test
2. Source Account: Paste your public key
3. Click "Fetch next sequence number"
4. Transaction Builder:
   - Operation Type: "Change Trust"
   - Asset Code: `USDC`
   - Issuer: `GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5`
   - Trust Limit: (leave blank for unlimited)
5. Click "Sign in Transaction Signer"
6. Select "Freighter" (your wallet)
7. Approve in wallet
8. Click "Submit to Post Transaction endpoint"

**Get Test USDC**:
⚠️ This is the tricky part - testnet USDC may not have a public faucet.

Options:
- Check if app has a `/setup` page with USDC faucet
- Request from Stellar community on Discord
- Use the app in demo mode (without actual USDC)

### 3. Connect Wallet to App

1. Browser should already be open to http://localhost:5173
2. Look for "Connect Wallet" button
3. Click it
4. Select "Freighter" (or Varial)
5. Approve connection in wallet popup
6. Your wallet address should display in the app

### 4. Test Payment Flow

**If you have USDC**:
1. Navigate to payment page (likely `/pay`)
2. Enter test recipient details
3. Amount: Try 10 USDC
4. Click "Get Quote"
5. Review quote details
6. Click "Confirm & Send"
7. Approve transaction in wallet
8. Watch backend logs for settlement

**If you DON'T have USDC**:
- App may work in demo/sandbox mode
- You can test the UI without actual transactions
- Backend will simulate responses

---

## 📊 Monitoring

### Watch Backend Logs

The backend terminal will show:
```
[poller] Started — checking every 15s
[poller] Checking payment <id>...
[poller] Payment <id> PAYOUT_SUCCESS — Gaian status: 10
[poller] Payment <id> COMPLETED — Soroban tx: <hash>
```

### Check Transaction on Stellar

After escrow creation:
```
https://stellar.expert/explorer/testnet/tx/<YOUR_TX_HASH>
```

After settlement:
```
https://stellar.expert/explorer/testnet/contract/CBOIK7IF564O44SAMNC7F5CX6NBLZXRSE4CW2FBHOBYTXRXQQAGY2K2P
```

---

## 🔧 Troubleshooting

### "Site Not Loading"
✅ **FIXED** - Servers are now running!
- Frontend: http://localhost:5173
- Backend: http://localhost:3001

### "Wallet Connection Failed"
- Ensure wallet extension is installed
- Ensure wallet is set to Testnet (not Mainnet)
- Try refreshing the page
- Check browser console (F12) for errors

### "Insufficient Balance"
- Need XLM for transaction fees (~0.001 XLM per tx)
- Need USDC for escrow deposits
- Use Friendbot for XLM: https://friendbot.stellar.org

### "Transaction Failed"
Common causes:
1. **No USDC trustline** - Add via Stellar Laboratory
2. **Insufficient USDC** - Need actual USDC balance
3. **Wrong network** - Wallet must be on Testnet
4. **Low XLM** - Need XLM for fees

### "Nothing Happens After Transaction"
- Verification poller runs every 15 seconds
- Wait up to 1 minute for settlement
- Check backend terminal for logs
- In sandbox mode, settlement is automatic

---

## 🛑 Stopping Servers

When you're done testing:

**Option 1: Using Terminal**
- Backend terminal: Press `Ctrl+C`
- Frontend terminal: Press `Ctrl+C`

**Option 2: Via Kiro** (if you have access)
I can stop the processes for you

---

## 📚 Additional Resources

**Documentation**:
- Full Guide: `docs/PHASE_2B_FIRST_TRANSACTION.md`
- Contract Summary: `docs/CONTRACT_DEPLOYMENT_SUMMARY.md`
- Troubleshooting: See above sections

**Stellar Tools**:
- Friendbot: https://friendbot.stellar.org
- Laboratory: https://laboratory.stellar.org
- Explorer: https://stellar.expert/explorer/testnet

**Contract Info**:
- ID: `CBOIK7IF564O44SAMNC7F5CX6NBLZXRSE4CW2FBHOBYTXRXQQAGY2K2P`
- Network: Testnet
- Status: Live and Operational

---

## ✅ Success Checklist

- [x] Servers running (Frontend + Backend)
- [x] Browser opened to http://localhost:5173
- [ ] Wallet installed and configured for testnet
- [ ] Wallet funded with XLM
- [ ] USDC trustline added
- [ ] Wallet connected to app
- [ ] First transaction executed
- [ ] Settlement verified on-chain

---

**Current Status**: Servers Running ✅  
**Next Action**: Install/configure wallet and connect to app  
**Need Help**: Check troubleshooting section or full documentation

Good luck with your first transaction! 🚀
