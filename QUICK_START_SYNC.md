# ⚡ Quick Start: Sync Your Fystack Wallets

## TL;DR - Just Do This

1. **Open BOOMERANG app** in browser (http://localhost:5173)
2. **Go to Treasury** page (/institutional)
3. **Click "Sync"** button (green, top-right corner)
4. **Wait 2-5 seconds** → Should see success message
5. **Refresh page** → Your 2 wallets should appear!

That's it! ✅

---

## What Changed (Technical Summary)

### Before:
- Used Fystack SDK (`@fystack/sdk`)
- Required API key + API secret
- Constructor failed → sync didn't work

### After:
- Direct HTTP API calls with `fetch()`
- Only needs API key (Bearer token)
- Simpler, more reliable

---

## Visual Guide

### Before Sync:
```
╔══════════════════════════════════════╗
║  MPC Wallets          [+] Add New    ║
╠══════════════════════════════════════╣
║                                      ║
║           🔓 (empty icon)            ║
║      No MPC wallets yet              ║
║   Create your first MPC wallet       ║
║          to get started              ║
║                                      ║
║      [+ Create MPC Wallet]           ║
║                                      ║
╚══════════════════════════════════════╝
```

### After Clicking Sync:
```
╔══════════════════════════════════════╗
║  MPC Wallets    [🔄 Sync] [+] Add    ║
╠══════════════════════════════════════╣
║  ┌────────────────────────────────┐ ║
║  │ 🔑 Treasury Wallet    [ACTIVE] │ ║
║  │ G...XXXX                       │ ║
║  │ stellar-testnet • Created...   │ ║
║  └────────────────────────────────┘ ║
║                                      ║
║  ┌────────────────────────────────┐ ║
║  │ 🔑 Operations Wallet  [ACTIVE] │ ║
║  │ G...XXXX                       │ ║
║  │ stellar-testnet • Created...   │ ║
║  └────────────────────────────────┘ ║
╚══════════════════════════════════════╝
```

### Success Toast:
```
┌──────────────────────────────────────────────┐
│ ✅ Successfully imported 2 wallet(s) from    │
│    Fystack!                                  │
└──────────────────────────────────────────────┘
```

---

## Expected Behavior

### Click Sync → Server Logs:
```
[mpc-wallets] Syncing wallets from Fystack for org: <your-org-id>
[fystack-simple] Initialized with API key: 5dedb676...
[fystack-simple] Listing wallets...
[fystack-simple] Found wallets: [Array]
[mpc-wallets] Found 2 wallets in Fystack
[mpc-wallets] Import complete: 2 imported, 0 skipped
```

### Browser Console:
```javascript
[treasury] Syncing wallets from Fystack
[treasury] Sync response: {
  success: true,
  data: {
    imported: 2,
    skipped: 0,
    wallets: [...]
  }
}
```

### UI Toast:
```
✅ Successfully imported 2 wallet(s) from Fystack!
```

---

## If Sync Button Not Visible

### Reason: You need admin role

**Check your role:**
```javascript
// In browser console
localStorage.getItem("user_role")
```

**Admin roles:**
- `"ADMIN"` → Can sync ✅
- `"OPERATOR"` → Cannot sync ❌
- `"VIEWER"` → Cannot sync ❌

**Solution:**
1. Log in as admin user
2. Or have admin grant you admin role
3. Or use admin account to perform sync

---

## Common Issues & Quick Fixes

### Issue 1: "Cannot reach API server"
```bash
# Check if running
netstat -ano | findstr :3001

# If not, start it
cd apps/api
pnpm dev
```

### Issue 2: "Permission denied"
- Need admin role
- Check: `localStorage.getItem("user_role")` should be `"ADMIN"`

### Issue 3: "Fystack API error: 401"
- Invalid API key
- Check: `apps/api/.env` → `FYSTACK_API_KEY=...`

### Issue 4: Wallets still empty after sync
- Hard refresh: Ctrl+Shift+R
- Check organization: `localStorage.getItem("current_organization_id")`
- Try logging out and back in

---

## Verify It Worked

### Database Check (Technical):
```bash
# If you have database access
# Check the mpc_wallets table should have 2 rows
```

### API Check:
```bash
# Call list endpoint
curl -X GET http://localhost:3001/api/mpc-wallets \
  -H "Authorization: Bearer <your-token>" \
  -H "X-Organization-Id: <your-org-id>"
```

### UI Check:
1. Wallet list shows 2 cards ✅
2. Each card clickable ✅
3. Clicking card shows green ring ✅
4. Balance updates for selected wallet ✅

---

## What Happens During Sync

```mermaid
sequenceDiagram
    Browser->>API: POST /api/mpc-wallets/sync
    API->>Fystack: GET /v1/wallets
    Fystack-->>API: [wallet1, wallet2]
    API->>Database: Check if wallet1 exists
    Database-->>API: Not found
    API->>Database: INSERT wallet1
    API->>Database: Check if wallet2 exists
    Database-->>API: Not found
    API->>Database: INSERT wallet2
    API-->>Browser: {imported: 2, skipped: 0}
    Browser->>Browser: Show success toast
    Browser->>API: GET /api/mpc-wallets
    API->>Database: SELECT * FROM mpc_wallets
    Database-->>API: [wallet1, wallet2]
    API-->>Browser: Return wallets
    Browser->>Browser: Display 2 wallet cards
```

---

## What Gets Synced

Each wallet imported includes:
- ✅ Wallet ID (Fystack ID)
- ✅ Wallet name
- ✅ Wallet type (MPC)
- ✅ Status (active)
- ✅ Network (stellar-testnet)
- ✅ Organization link
- ✅ Creation timestamp

**NOT included (until derived later):**
- ⏳ Stellar public key (requires additional API call)
- ⏳ Balance info (fetched separately)

---

## After Successful Sync

### Next Actions:
1. ✅ **Click wallet card** → Select wallet
2. ✅ **View balance** → Top card shows USDC/XLM
3. ✅ **Create withdrawal** → Send funds (requires approval)
4. ✅ **Invite members** → Add team to organization
5. ✅ **Set up policies** → Configure approval rules

### Cannot Do (Fystack Limit):
- ❌ **Create new wallet** → Free plan: 2/2 used
- 💡 **Solution**: Delete old wallet OR upgrade plan

---

## Pro Tips

### Tip 1: Run Sync After Creating Wallet in Dashboard
If you create a wallet directly in Fystack dashboard:
1. Go to BOOMERANG app
2. Click "Sync" button
3. New wallet appears instantly!

### Tip 2: Sync is Idempotent
Running sync multiple times is safe:
- Already synced wallets are skipped
- Only new wallets are imported
- No duplicates created

### Tip 3: Check Logs for Debugging
API server logs show detailed info:
```bash
cd apps/api
pnpm dev
# Watch console output
```

---

## Need Help?

### Still not working?
1. Check **SYNC_FIX_APPLIED.md** for detailed troubleshooting
2. Run **test-sync.js** script to test endpoint directly
3. Share:
   - Browser console errors
   - API server logs
   - Screenshot of UI

---

**You're all set!** 🎉

Just click that Sync button and your wallets will appear!
