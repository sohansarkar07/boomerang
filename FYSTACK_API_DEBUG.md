# 🔍 Fystack API Debugging Guide

## Current Issue

The sync endpoint is failing with:
```
SyntaxError: Failed to execute 'json' on 'Response': Unexpected end of JSON input
```

This means the Fystack API is either:
1. Returning an empty response
2. Returning HTML error page instead of JSON
3. Using a different authentication method
4. Requiring different headers or endpoint path

## What We've Updated

### 1. Changed Base URL
```env
# OLD
FYSTACK_BASE_URL=https://api.fystack.com

# NEW
FYSTACK_BASE_URL=https://api.enterprise-sandbox.fystack.io
```

### 2. Added Extensive Logging
The API now logs:
- Endpoint being tried
- Response status code
- Response content-type header
- Response body (first 500 chars)
- JSON parsing attempts

### 3. Try Multiple Endpoints
The code now tries these paths in order:
1. `/api/v1/wallets`
2. `/v1/wallets`
3. `/wallets`
4. `/api/wallets`

## Next Steps to Debug

### Option 1: Check API Server Logs (Recommended)

After clicking Sync button, check the API logs:

```bash
# The logs will show detailed info like:
[fystack-simple] Trying endpoint: https://...
[fystack-simple] Response status: 401
[fystack-simple] Response body: {"error": "Invalid API key"}
```

**Share these logs** so I can see exactly what Fystack is returning!

### Option 2: Test Direct API Call

Try calling Fystack API directly to see if it works:

```bash
# Test 1: Using your API key
curl -X GET "https://api.enterprise-sandbox.fystack.io/v1/wallets" \
  -H "Authorization: Bearer 5dedb676-93cf-433b-874f-e9b15c8a2aa7" \
  -H "Content-Type: application/json" \
  -v

# Test 2: Try production URL
curl -X GET "https://api.fystack.com/v1/wallets" \
  -H "Authorization: Bearer 5dedb676-93cf-433b-874f-e9b15c8a2aa7" \
  -H "Content-Type: application/json" \
  -v

# Test 3: Try without /v1
curl -X GET "https://api.fystack.com/wallets" \
  -H "Authorization: Bearer 5dedb676-93cf-433b-874f-e9b15c8a2aa7" \
  -H "Content-Type: application/json" \
  -v
```

**Share the response** from whichever one works!

### Option 3: Check Fystack Dashboard

1. Log into https://app.fystack.io (or your Fystack dashboard)
2. Go to Settings → API Keys
3. Check:
   - Is your API key valid?
   - What type of key is it? (Workspace vs Wallet-scoped)
   - What's the correct base URL?
   - Are there any usage restrictions?

### Option 4: Check Fystack Documentation

Look for:
- API reference documentation
- Authentication guide
- Example API calls
- Base URL for your environment (sandbox/production)

## Possible Issues & Solutions

### Issue 1: Wrong Environment
Your API key might be for a different environment.

**Check:**
- Sandbox key → Use `https://api.enterprise-sandbox.fystack.io`
- Production key → Use `https://api.fystack.com`

### Issue 2: API Key Format
Your key `5dedb676-93cf-433b-874f-e9b15c8a2aa7` looks like a UUID.

**Try:**
- Maybe it needs to be in header as `X-API-Key` instead of `Authorization: Bearer`
- Maybe it needs workspace ID in the URL: `/workspaces/{id}/wallets`

### Issue 3: Wallet-Scoped Key
If your key is wallet-scoped (not workspace-scoped):
- Cannot list all wallets
- Can only access one specific wallet
- Need to get wallet ID from somewhere else

**Solution:**
Get a **workspace-scoped API key** from Fystack dashboard.

### Issue 4: SDK Required
Fystack might require using their SDK for authentication (signing requests).

**Check:**
- Do they use request signing?
- Do they require SDK for MPC operations?

## Alternative: Manual Wallet Import

If the API continues to fail, we can manually add wallets to the database.

### Step 1: Get Wallet IDs from Fystack Dashboard
1. Log into Fystack dashboard
2. Go to Wallets section
3. Note down:
   - Wallet ID
   - Wallet name
   - Public key (if available)

### Step 2: Run SQL Insert

```sql
INSERT INTO mpc_wallets (
  id,
  organization_id,
  fystack_wallet_id,
  name,
  stellar_public_key,
  wallet_type,
  wallet_purpose,
  status,
  network,
  is_active,
  created_at,
  updated_at
) VALUES (
  gen_random_uuid(),
  '<YOUR_ORG_ID>',
  '<FYSTACK_WALLET_ID>',
  '<WALLET_NAME>',
  NULL,
  'MPC',
  'General',
  'active',
  'stellar-testnet',
  true,
  now(),
  now()
);
```

Replace:
- `<YOUR_ORG_ID>` - Get from `localStorage.getItem("current_organization_id")`
- `<FYSTACK_WALLET_ID>` - From Fystack dashboard
- `<WALLET_NAME>` - Your wallet's name

### Step 3: Run for Each Wallet
Repeat the INSERT for each of your 2 wallets.

### Step 4: Refresh App
Your wallets should now appear in the UI!

## Questions to Answer

To help debug, please provide:

1. **What do the API server logs show** when you click Sync?
   - Look for `[fystack-simple]` lines
   - What endpoints were tried?
   - What was the response status?
   - What was the response body?

2. **Can you access Fystack dashboard?**
   - Yes/No
   - If yes, what URL?

3. **What type of API key do you have?**
   - Workspace-scoped or Wallet-scoped?
   - From dashboard Settings → API Keys

4. **Have you created wallets in Fystack?**
   - How many?
   - What are their names?
   - Can you see them in the dashboard?

5. **Is there Fystack documentation available?**
   - Link to API docs?
   - Example curl commands?

## Temporary Workaround

Until we fix the API integration, you can:

### Option A: Use Test/Demo Mode
Create local wallets (not MPC) for testing:
- These won't use Fystack
- Just for UI/flow testing
- Not real MPC security

### Option B: Manual Database Insert
Use SQL to add your Fystack wallets directly (see above).

### Option C: Different Integration
If Fystack requires SDK for authentication:
- We need to add `FYSTACK_API_SECRET`
- Or use their SDK with proper credentials
- Check their documentation for setup

---

**Please share the API server logs** after clicking Sync - that's the most helpful info right now!
