# ❌ Wallet Creation Error - ROOT CAUSE & SOLUTION

## 🔴 ROOT CAUSE FOUND

**The API server is NOT running!**

The diagnostic check revealed:
- ❌ API Server is NOT responding on port 3001
- ❌ `.env` file missing in `apps/api/`
- ❌ Database not initialized

**This is why wallet creation shows "unexpected error" - the frontend cannot communicate with the backend!**

## ✅ SOLUTION (Step-by-Step)

### Step 1: Create .env Configuration File

```bash
cd apps/api

# Copy the example file
copy .env.example .env

# Or create new .env file with these contents:
```

**apps/api/.env** (create this file):
```env
# Database
DATABASE_URL="file:./prisma/dev.db"

# JWT for authentication
JWT_SECRET="your-super-secret-jwt-key-change-this-in-production"

# Fystack MPC Configuration
FYSTACK_ENABLED=true
FYSTACK_API_KEY=your-fystack-workspace-api-key-here
FYSTACK_BASE_URL=https://api.fystack.com
FYSTACK_WORKSPACE_ID=your-workspace-id-here

# Server
PORT=3001
NODE_ENV=development
```

**Important:** 
- Replace `your-fystack-workspace-api-key-here` with your actual Fystack API key
- Make sure the key is **WORKSPACE-SCOPED** (not wallet-scoped)
- Get it from: https://dashboard.fystack.com → API Keys

### Step 2: Initialize Database

```bash
cd apps/api

# Install dependencies if needed
pnpm install

# Run database migrations
pnpm prisma migrate dev

# This creates:
# - apps/api/prisma/dev.db file
# - All database tables
```

### Step 3: Start API Server

```bash
cd apps/api
pnpm dev
```

**You should see:**
```
✅ API server listening on http://localhost:3001
✅ Database: Connected
✅ Fystack: Configured
```

**If you see errors:**
- "Fystack API error" → Check your FYSTACK_API_KEY in .env
- "Database error" → Run `pnpm prisma migrate dev` again
- "Port 3001 in use" → Kill the process or use different port

### Step 4: Verify API is Running

Open new terminal and test:

```powershell
# Test API health endpoint
Invoke-WebRequest -Uri "http://localhost:3001/api/health"

# Should return: 200 OK
```

Or open in browser: http://localhost:3001/api/health

### Step 5: Test Wallet Creation

1. Go to **http://localhost:5173/institutional**
2. Click **"Create Wallet"** button
3. Enter wallet name (e.g., "Treasury Main")
4. Click **"Create Wallet"**
5. Should work now! ✅

## 🧪 Verification Checklist

Before trying to create wallet again, verify:

- [ ] API server running (`cd apps/api && pnpm dev`)
- [ ] API responds at http://localhost:3001/api/health
- [ ] `.env` file exists in `apps/api/`
- [ ] `FYSTACK_API_KEY` is set in `.env`
- [ ] API key is **workspace-scoped** (check Fystack dashboard)
- [ ] Database file exists: `apps/api/prisma/dev.db`
- [ ] Frontend running at http://localhost:5173
- [ ] Browser console open (F12) to see errors

## 📊 System Architecture

```
┌─────────────────────────────────────────────┐
│  Frontend (localhost:5173)                  │
│  - React app                                │
│  - Sends wallet creation requests           │
└─────────────────┬───────────────────────────┘
                  │ HTTP POST /api/mpc-wallets
                  │ Authorization: Bearer token
                  ▼
┌─────────────────────────────────────────────┐
│  Backend API (localhost:3001) ← MUST BE RUNNING!│
│  - Express server                           │
│  - Handles wallet creation                  │
│  - Talks to Fystack                         │
└─────────────────┬───────────────────────────┘
                  │ Fystack API calls
                  ▼
┌─────────────────────────────────────────────┐
│  Fystack MPC Service                        │
│  - Creates MPC wallets                      │
│  - Returns Stellar public keys              │
└─────────────────────────────────────────────┘
```

**Without the API server, wallet creation CANNOT work!**

## 🐛 Debugging Tips

### Check if API Server is Running

```powershell
# Method 1: Check port
netstat -ano | findstr ":3001"

# Method 2: Try to connect
curl http://localhost:3001/api/health

# Method 3: Check processes
Get-Process -Name node | Where-Object {$_.Path -like "*apps\api*"}
```

### View API Logs

When API server is running, watch the terminal for:
- POST /api/mpc-wallets
- Error messages
- Fystack API responses

### Browser Console Logs

With API server running, you should see:
```
[treasury] Creating wallet: { name: "...", orgId: "...", hasToken: true }
[treasury] Create wallet response: { success: true, data: {...} }
```

Without API server:
```
[treasury] Create wallet response: { success: false, error: { code: "NETWORK_ERROR" } }
```

## 📁 Required File Structure

```
apps/
├── api/
│   ├── .env              ← CREATE THIS!
│   ├── .env.example      (template)
│   ├── package.json
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── dev.db        ← Created by migrations
│   └── src/
│       ├── index.ts
│       └── routes/
│           └── mpc-wallets.ts
└── web/
    └── (already working)
```

## ⚡ Quick Start (Copy-Paste)

```powershell
# 1. Navigate to API directory
cd apps/api

# 2. Create .env file (edit with your Fystack key)
@"
DATABASE_URL="file:./prisma/dev.db"
JWT_SECRET="change-this-secret-key"
FYSTACK_ENABLED=true
FYSTACK_API_KEY=YOUR_KEY_HERE
FYSTACK_BASE_URL=https://api.fystack.com
PORT=3001
NODE_ENV=development
"@ | Out-File -FilePath .env -Encoding UTF8

# 3. Install & setup database
pnpm install
pnpm prisma migrate dev

# 4. Start API server
pnpm dev

# Leave this running!
# In new terminal, test: http://localhost:5173/institutional
```

## 🎯 Expected Result

**After starting API server:**

1. Terminal shows:
   ```
   🚀 API server listening on http://localhost:3001
   ✅ Database connected
   ✅ Fystack configured
   ```

2. Browser console shows successful wallet creation:
   ```
   [treasury] Creating wallet: {...}
   [treasury] Create wallet response: { success: true }
   Toast: "MPC wallet created successfully!"
   ```

3. New wallet appears in the list immediately

## ❓ Still Not Working?

Check:
1. Is your Fystack API key **workspace-scoped**?
   - Go to https://dashboard.fystack.com
   - API Keys → Check the scope
   - Should say "Workspace" not "Wallet"

2. Do you have the correct permissions?
   - You need ADMIN role in the organization
   - Check in Members page

3. Are both servers running?
   - API: http://localhost:3001/api/health
   - Frontend: http://localhost:5173

4. Check API logs for specific errors

---

## 📞 Summary

**Problem:** API server not running = frontend cannot create wallets

**Solution:** 
1. Create `apps/api/.env` with Fystack key
2. Run `pnpm prisma migrate dev`
3. Run `pnpm dev` in `apps/api`
4. Try wallet creation again

**Files to Check:**
- `apps/api/.env` - Must exist with valid Fystack key
- `apps/api/prisma/dev.db` - Should be created by migrations

**Processes to Run:**
- Terminal 1: `cd apps/api && pnpm dev` (API server)
- Terminal 2: `cd apps/web && pnpm dev` (Frontend - already running)

That's it! 🚀
