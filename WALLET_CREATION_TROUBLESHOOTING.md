# MPC Wallet Creation - Troubleshooting Guide

## Error: "Unexpected Error" when creating wallet

### Common Causes & Solutions

#### 1. ⚠️ API Server Not Running
**Symptom:** Cannot reach API server error

**Check:**
```bash
# Check if API server is running on port 3001
curl http://localhost:3001/api/health

# Or check with PowerShell
Invoke-WebRequest -Uri "http://localhost:3001/api/health"
```

**Solution:**
```bash
# Start API server
cd apps/api
pnpm dev
```

#### 2. 🔑 Fystack API Key Issues

##### A. Wallet-Scoped Key (Most Common)
**Symptom:** Error message contains "wallet-scoped" or "Insufficient Permissions"

**Problem:** Your Fystack API key can only manage existing wallets, not create new ones.

**Solution:**
1. Go to Fystack dashboard: https://dashboard.fystack.com
2. Navigate to API Keys section
3. Create a **NEW** API key with:
   - **Scope:** Workspace (NOT Wallet)
   - **Permissions:** Full access
4. Update your `.env` file:
   ```env
   FYSTACK_API_KEY=your-new-workspace-key-here
   FYSTACK_ENABLED=true
   ```
5. Restart API server

##### B. Missing API Key
**Symptom:** "Fystack not configured" error

**Solution:**
Check your `apps/api/.env` file has:
```env
FYSTACK_ENABLED=true
FYSTACK_API_KEY=your-api-key-here
```

##### C. Invalid/Expired API Key
**Symptom:** 401 or 403 errors

**Solution:**
1. Test API key:
   ```bash
   curl -H "Authorization: Bearer YOUR_KEY" https://api.fystack.com/v1/workspaces
   ```
2. If fails, regenerate key in Fystack dashboard

#### 3. 🔐 Organization/Permission Issues

**Symptom:** "You need admin access" or "INSUFFICIENT_PERMISSIONS"

**Check:**
1. Open browser console (F12)
2. Look for logs:
   ```
   [treasury] Creating wallet: { name: ..., orgId: ..., hasToken: true }
   ```
3. Verify you have ADMIN role in organization

**Solution:**
- Make sure you created the organization (auto-assigns ADMIN role)
- Or have another admin invite you with ADMIN role

#### 4. 🌐 Network/CORS Issues

**Symptom:** Network errors, failed to fetch

**Check:**
```bash
# Test API endpoint directly
curl -X POST http://localhost:3001/api/mpc-wallets \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "X-Organization-Id: YOUR_ORG_ID" \
  -H "Content-Type: application/json" \
  -d '{"name":"Test Wallet"}'
```

**Solution:**
- Ensure API server allows CORS from localhost:5173
- Check `apps/api/src/index.ts` has CORS configured

#### 5. 📊 Database Issues

**Symptom:** Database errors in API logs

**Check:**
```bash
# Verify database connection
cd apps/api
pnpm prisma studio
```

**Solution:**
```bash
# Reset database if needed
pnpm prisma migrate reset
pnpm prisma migrate dev
```

## Debug Steps

### Step 1: Check Browser Console
1. Open DevTools (F12)
2. Go to Console tab
3. Try creating wallet
4. Look for these logs:
   ```
   [treasury] Creating wallet: {...}
   [treasury] Create wallet response: {...}
   ```

### Step 2: Check Network Tab
1. Go to Network tab in DevTools
2. Try creating wallet
3. Find POST request to `/api/mpc-wallets`
4. Check:
   - **Status Code:** Should be 200
   - **Request Headers:** Has Authorization and X-Organization-Id
   - **Request Body:** Has wallet name
   - **Response:** Check error details

### Step 3: Check API Server Logs
```bash
# In terminal where API is running, look for:
POST /api/mpc-wallets
Error: ...
```

### Step 4: Test API Directly
```bash
# Get your auth token from browser:
# 1. Open DevTools > Application > Local Storage
# 2. Copy value of 'auth_token'

# Get your organization ID:
# Open DevTools > Console > Type:
# localStorage.getItem('current_organization_id')

# Test API:
curl -X POST http://localhost:3001/api/mpc-wallets \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -H "X-Organization-Id: YOUR_ORG_ID_HERE" \
  -H "Content-Type: application/json" \
  -d '{"name":"Test Wallet"}'
```

## Expected Successful Response

```json
{
  "success": true,
  "data": {
    "id": "abc-123",
    "fystackWalletId": "fystack-wallet-id",
    "name": "My Test Wallet",
    "stellarPublicKey": "GABC...",
    "status": "active",
    "network": "stellar-testnet",
    "createdAt": "2024-01-19T...",
    "message": "MPC wallet creation initiated..."
  },
  "requestId": "req-123"
}
```

## Expected Error Responses

### Wallet-Scoped API Key
```json
{
  "success": false,
  "error": "INSUFFICIENT_PERMISSIONS",
  "message": "Your Fystack API key is wallet-scoped...",
  "details": "Go to Fystack dashboard > API Keys > Create workspace-scoped key"
}
```

### Not Admin
```json
{
  "success": false,
  "error": "INSUFFICIENT_PERMISSIONS",
  "message": "You need ADMIN role to create wallets"
}
```

### Missing Name
```json
{
  "success": false,
  "error": "VALIDATION_ERROR",
  "message": "Wallet name is required"
}
```

## Quick Fixes Checklist

- [ ] API server running on port 3001?
- [ ] Browser can reach http://localhost:3001/api/health?
- [ ] `.env` file has FYSTACK_ENABLED=true?
- [ ] `.env` file has valid FYSTACK_API_KEY?
- [ ] API key is **workspace-scoped** (not wallet-scoped)?
- [ ] You have ADMIN role in organization?
- [ ] Organization ID exists in localStorage?
- [ ] Auth token exists in localStorage?
- [ ] Browser console shows the create wallet request?
- [ ] Network tab shows 200 or error details?

## Still Not Working?

### Get Full Debug Info

1. **Browser Console Logs:**
   ```javascript
   // Run in browser console:
   console.log('Token:', localStorage.getItem('auth_token'));
   console.log('Org ID:', localStorage.getItem('current_organization_id'));
   ```

2. **Test Organization Context:**
   ```javascript
   // In browser console while on /institutional page:
   // Open React DevTools > Components > InstitutionalPageRedesign
   // Check currentOrganization prop
   ```

3. **API Server Logs:**
   - Check terminal where `pnpm dev` is running in `apps/api`
   - Look for error stack traces

4. **Database Check:**
   ```bash
   cd apps/api
   pnpm prisma studio
   # Check:
   # - Organizations table: Does your org exist?
   # - OrganizationMembers: Are you listed as ADMIN?
   # - MpcWallets: Any existing wallets?
   ```

## Contact Info

If still having issues, provide:
1. Browser console logs (full output)
2. Network tab screenshot of failed request
3. API server logs
4. `.env` configuration (hide actual API key values)
5. Your role in organization

---

**Last Updated:** 2024-01-19
**Relates To:** Treasury Page - Create Wallet Feature
