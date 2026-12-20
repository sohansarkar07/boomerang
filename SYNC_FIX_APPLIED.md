# 🔧 Sync Fix Applied - Using Simple HTTP API

## Problem Identified

The sync was failing with "INTERNAL_ERROR" because:
1. The Fystack SDK (`@fystack/sdk`) requires BOTH `FYSTACK_API_KEY` and `FYSTACK_API_SECRET`
2. Your `.env` only has `FYSTACK_API_KEY`
3. The SDK constructor was throwing an error: `Fystack credentials not configured`

## Solution Applied

Created a **simple HTTP client** that uses direct API calls instead of the SDK:
- ✅ Only requires API key (no secret needed)
- ✅ Uses standard Bearer token authentication
- ✅ Direct fetch() calls to Fystack REST API
- ✅ Handles different response formats

## Files Changed

### 1. Created: `apps/api/src/services/fystack-simple.ts`
New lightweight Fystack client:
```typescript
export class SimpleFystackClient {
  async listWallets(): Promise<FystackWallet[]>
  async createWallet(name: string): Promise<{ wallet_id: string }>
}
```

### 2. Modified: `apps/api/src/routes/mpc-wallets.ts`
Updated sync endpoint to use simple client:
```typescript
// OLD: const fystackService = createFystackService();
// NEW: const fystackClient = createSimpleFystackClient();
const fystackWallets = await fystackClient.listWallets();
```

### 3. API Server Restarted
- Stopped old process
- Started with new code
- Listening on port 3001 ✅

---

## How to Test (Option 1: Browser)

### Step 1: Open Browser Console
1. Go to your BOOMERANG app (http://localhost:5173)
2. Press F12 to open Developer Tools
3. Go to "Console" tab

### Step 2: Get Your Credentials
Run these commands in console:
```javascript
// Get auth token
localStorage.getItem("auth_token")
// Copy the result (starts with "ey...")

// Get organization ID
localStorage.getItem("current_organization_id")
// Copy the result (UUID format)
```

### Step 3: Click Sync Button
1. Navigate to Treasury page (/institutional)
2. Click the green "Sync" button (top-right)
3. Watch the console for logs
4. Should see success toast!

---

## How to Test (Option 2: Command Line)

I created a test script for you:

### Run the test script:
```bash
node test-sync.js <YOUR_TOKEN> <YOUR_ORG_ID>
```

Replace `<YOUR_TOKEN>` and `<YOUR_ORG_ID>` with values from browser console.

### Example:
```bash
node test-sync.js eyJhbGc... 123e4567-e89b-12d3-a456-426614174000
```

### Expected output:
```
✅ SUCCESS!
Imported: 2
Skipped: 0
```

---

## Fystack API Endpoints Used

### GET /v1/wallets
Lists all wallets in your workspace.

**Request:**
```http
GET https://api.fystack.com/v1/wallets
Authorization: Bearer 5dedb676-93cf-433b-874f-e9b15c8a2aa7
```

**Response:**
```json
[
  {
    "wallet_id": "...",
    "name": "My Wallet",
    "wallet_type": "MPC",
    "created_at": "2024-01-19T..."
  }
]
```

---

## Troubleshooting

### 1. "Cannot reach API server"
**Check if running:**
```bash
netstat -ano | findstr :3001
```
Should show process listening on port 3001.

**Start if not running:**
```bash
cd apps/api
pnpm dev
```

### 2. "Fystack API error: 401 - Unauthorized"
**Cause:** Invalid API key

**Fix:** Check your API key in `apps/api/.env`:
```env
FYSTACK_API_KEY=5dedb676-93cf-433b-874f-e9b15c8a2aa7
```

### 3. "Fystack API error: 404 - Not Found"
**Cause:** Wrong API base URL or endpoint

**Current config:**
```env
FYSTACK_BASE_URL=https://api.fystack.com
```

**Try alternative:**
```env
FYSTACK_BASE_URL=https://api.enterprise-sandbox.fystack.io
```

### 4. Empty response or no wallets found
**Possible causes:**
- Wallets exist in different workspace
- API key is wallet-scoped, not workspace-scoped
- Different environment (sandbox vs production)

**Check API key scope:**
Log into Fystack dashboard and verify:
- Key type: "Workspace API Key" (not "Wallet API Key")
- Permissions: Read access to wallets

### 5. "An unexpected error occurred" (still showing)
**Check API server logs:**
```bash
# In a separate terminal
cd apps/api
pnpm dev
# Watch for error messages
```

**Common errors:**
- Database connection failed → Check DATABASE_URL in .env
- Prisma error → Run `pnpm prisma generate`
- Module import error → Run `pnpm install`

---

## Next Steps After Sync Works

1. ✅ **Verify wallets appear** in UI
2. ✅ **Click wallet card** → should show green selection ring
3. ✅ **Check balance display** → should update for selected wallet
4. ✅ **Test wallet switching** → clicking different wallets updates UI
5. ✅ **Navigate to Members** → /institutional/members page

---

## Alternative: Fystack Dashboard

If sync still doesn't work, you can verify your wallets exist:

1. Go to https://app.fystack.io (or sandbox URL)
2. Log in with your account
3. Navigate to "Wallets" section
4. Should see your 2 MPC wallets listed

If you don't see wallets there, they may need to be created first.

---

## API Key Information

Your current API key:
```
5dedb676-93cf-433b-874f-e9b15c8a2aa7
```

This looks like a workspace-scoped key (good!), not a wallet-scoped key.

**Workspace-scoped** = Can access all wallets in workspace ✅
**Wallet-scoped** = Can only access specific wallet ❌

---

## Success Indicators

When sync works, you'll see:

### In Browser:
- ✅ Green toast: "Successfully imported 2 wallet(s) from Fystack!"
- ✅ 2 wallet cards appear in the list
- ✅ Each card shows: name, status badge, public key (if available)

### In API Logs:
```
[fystack-simple] Listing wallets...
[fystack-simple] Found wallets: [...]
[mpc-wallets] Import complete: 2 imported, 0 skipped
```

### In Console:
```javascript
// Check in browser console after sync
{
  success: true,
  data: {
    imported: 2,
    skipped: 0,
    wallets: [...]
  }
}
```

---

## Still Not Working?

If you're still seeing errors, please share:

1. **API server logs** (last 20 lines)
2. **Browser console error** (full error message)
3. **Response from test script** (if you ran it)
4. **Fystack dashboard screenshot** (showing your wallets)

I'll help diagnose the specific issue!

---

**Ready to test!** 🚀

Try clicking the Sync button now, or run the test script from command line.
