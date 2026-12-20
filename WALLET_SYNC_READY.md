# ✅ Wallet Sync Feature Ready

## Status: READY TO TEST

Your existing Fystack wallets can now be imported into the BOOMERANG app!

---

## What Was Added

### 1. API Client Method
Added `syncMpcWallets()` to `apps/web/src/lib/api.ts`:
- Calls `POST /api/mpc-wallets/sync`
- Requires admin authentication
- Returns count of imported and skipped wallets

### 2. Sync Button in UI
Added "Sync" button in Treasury page (`apps/web/src/pages/InstitutionalPage.redesign.tsx`):
- **Location**: Top right, next to "Add New" button
- **Appearance**: Green text with rotating RefreshCw icon
- **States**: Shows "Syncing..." with spinning icon while loading
- **Admin Only**: Only visible to organization admins

### 3. User Feedback
Success messages show:
- ✅ "Successfully imported X wallet(s) from Fystack!"
- 📋 "All X Fystack wallet(s) already synced"
- ℹ️ "No wallets found in Fystack"

---

## How to Sync Your Wallets

### Steps:
1. **Open the app** in your browser (should be running on http://localhost:5173)
2. **Go to Treasury page** (/institutional)
3. **Click the "Sync" button** in the top-right corner (next to "Add New")
4. **Wait for confirmation** - should see success message
5. **Refresh the page** - your 2 Fystack wallets should now appear!

### What Happens Behind the Scenes:
1. Frontend calls `api.syncMpcWallets(token, organizationId)`
2. API calls Fystack's `listWallets()` endpoint
3. For each wallet from Fystack:
   - Check if it already exists in database (by `fystackWalletId`)
   - If not exists → import to database
   - If exists → skip (count as "already synced")
4. Return summary: imported count + skipped count
5. Frontend shows toast and refreshes wallet list

---

## Expected Result

**Before Sync:**
```
MPC Wallets
[Empty state: "No MPC wallets yet"]
```

**After Sync:**
```
MPC Wallets
┌────────────────────────────────┐
│ 🔑 Wallet 1 Name        ACTIVE │
│ G...XXXX                       │
│ stellar-testnet • Created...   │
└────────────────────────────────┘

┌────────────────────────────────┐
│ 🔑 Wallet 2 Name        ACTIVE │
│ G...XXXX                       │
│ stellar-testnet • Created...   │
└────────────────────────────────┘
```

---

## Technical Details

### API Endpoint: POST /api/mpc-wallets/sync

**Request:**
```
Headers:
  Authorization: Bearer <token>
  X-Organization-Id: <org-id>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "imported": 2,
    "skipped": 0,
    "wallets": [
      {
        "id": "uuid",
        "name": "Wallet Name",
        "fystackWalletId": "fystack-id",
        "stellarPublicKey": null,
        "status": "active",
        "network": "stellar-testnet",
        "organizationId": "org-uuid",
        "createdAt": "2024-01-19T..."
      }
    ]
  }
}
```

### Database Schema
Synced wallets are stored in the `mpc_wallets` table:
```sql
mpc_wallets (
  id TEXT PRIMARY KEY,
  fystack_wallet_id TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  stellar_public_key TEXT,
  status TEXT DEFAULT 'active',
  network TEXT DEFAULT 'stellar-testnet',
  organization_id TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
)
```

---

## Troubleshooting

### "Permission denied: You need admin access"
- **Cause**: Only organization admins can sync wallets
- **Solution**: Make sure you're logged in as an admin user

### "Cannot reach API server"
- **Cause**: API server not running
- **Solution**: Start API server with `cd apps/api; pnpm dev`

### "Failed to sync wallets"
- **Cause**: Fystack API key invalid or expired
- **Solution**: Check `apps/api/.env` → `FYSTACK_API_KEY=5dedb676-93cf-433b-874f-e9b15c8a2aa7`

### Wallets still not showing after sync
- **Cause**: Frontend cache or state issue
- **Solution**: 
  1. Hard refresh page (Ctrl+Shift+R)
  2. Check browser console for errors
  3. Verify sync was successful (check toast message)

### "All X Fystack wallets are already synced" but UI shows empty
- **Cause**: Wallets are in database but organization ID mismatch
- **Solution**: 
  1. Check `localStorage.getItem("current_organization_id")` in browser console
  2. Verify organization context is set correctly
  3. Try logging out and back in

---

## Why This Was Needed

### The Problem:
- You created 2 wallets directly in Fystack dashboard
- Those wallets existed in Fystack's system
- But they were NOT in your local PostgreSQL database
- UI only shows wallets from the database → shows "No wallets"

### The Solution:
- Fetch existing wallets from Fystack API
- Import them into your local database
- Now UI can display them

### Why Not Automatic?
- Prevents accidental imports
- Gives you control over which wallets to sync
- Requires admin permission for security

---

## Next Steps

After syncing:
1. ✅ **Click on a wallet card** → should see green ring selection
2. ✅ **Check balance display** → top card should update
3. ✅ **Test wallet selection** → clicking different wallets updates UI
4. ✅ **Go to Members page** → /institutional/members should work

---

## Known Limitations

### Cannot Create More Wallets
- **Status**: Fystack free plan limit (2/2 wallets used)
- **Error Message**: "You have reached the maximum number of wallets for your plan"
- **Solutions**:
  - Delete an existing wallet in Fystack dashboard
  - Upgrade to Fystack paid plan
  - Use different Fystack account

### Wallet-Scoped API Key Warning
- If you see: "Please use a workspace-scoped API key"
- **Cause**: Current API key is wallet-scoped, not workspace-scoped
- **Impact**: Can only access one specific wallet
- **Solution**: Generate new workspace-scoped key in Fystack dashboard

---

## Files Modified

1. **apps/web/src/lib/api.ts**
   - Added `syncMpcWallets()` method

2. **apps/web/src/pages/InstitutionalPage.redesign.tsx**
   - Added `syncing` state
   - Added `handleSyncWallets()` function
   - Added Sync button in UI

3. **apps/api/src/routes/mpc-wallets.ts** (already existed)
   - POST /sync endpoint

---

## Success Criteria ✅

After clicking "Sync" button:
- ✅ See success toast: "Successfully imported 2 wallets from Fystack!"
- ✅ Wallet list shows 2 wallet cards
- ✅ Each card shows: wallet name, status badge, public key, network
- ✅ Clicking wallet card shows green selection ring
- ✅ Selected wallet updates balance display

---

**Ready to test!** Open the app and click the Sync button. 🚀
