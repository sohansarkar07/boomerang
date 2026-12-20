# 🔐 Environment Variables for Vercel Deployment

## Important Strategy

Since we're deploying **Frontend (Web App)** to Vercel first, and keeping the **API running locally** for now, here's what you need:

---

## ✅ STEP 1: Deploy Frontend Only (Simplest Approach)

### For Frontend Web App on Vercel:

**Add ONLY this one variable:**

```
Name: VITE_API_URL
Value: https://your-ngrok-url.ngrok.io
```

**OR** if you want to test locally first:

```
Name: VITE_API_URL  
Value: http://localhost:3001
```

⚠️ **Note:** `localhost` won't work from Vercel. You need to either:
- Use ngrok to expose your local API (temporary testing)
- Deploy API to Railway/Render (permanent solution)

---

## 🚀 STEP 2: Expose Your Local API (For Testing)

### Option A: Use ngrok (Free & Quick)

1. **Install ngrok:**
   ```bash
   winget install --id ngrok.ngrok
   ```

2. **Start your API:**
   ```bash
   cd d:\Boomerang\apps\api
   npm run dev
   ```

3. **Expose it with ngrok:**
   ```bash
   ngrok http 3001
   ```

4. **Copy the HTTPS URL** (looks like: `https://abc123.ngrok.io`)

5. **Add to Vercel Environment Variables:**
   ```
   VITE_API_URL=https://abc123.ngrok.io
   ```

6. **Redeploy on Vercel** (it will pick up the new env var)

---

## 🏗️ STEP 3: Deploy API Permanently (Recommended)

### Deploy API to Railway (Easiest):

1. **Go to:** https://railway.app
2. **Sign up with GitHub**
3. **Create New Project** → **Deploy from GitHub**
4. **Select:** `sohansarkar07/boomerang`
5. **Root Directory:** `apps/api`
6. **Add ALL these environment variables:**

```env
# Database (Same as yours)
DATABASE_URL=postgresql://neondb_owner:npg_7uTQfwvPh3yr@ep-silent-sound-avxk7c3b-pooler.c-11.us-east-1.aws.neon.tech/neondb?sslmode=require

# JWT Secret
JWT_SECRET=boomerang-jwt-secret-change-in-production-2024

# Fystack MPC
FYSTACK_ENABLED=true
FYSTACK_API_KEY=5dedb676-93cf-433b-874f-e9b15c8a2aa7
FYSTACK_BASE_URL=https://api.enterprise-sandbox.fystack.io
FYSTACK_WORKSPACE_ID=your-workspace-id

# Server
PORT=3001
NODE_ENV=production

# CORS (IMPORTANT - Add your Vercel domain here!)
CORS_ORIGIN=https://your-app-name.vercel.app

# Stellar Escrow Contract
ESCROW_CONTRACT_ID=CDJBCE4MH45BV7KOS4T6ACD5ZQRGR2TE7PEX5FSFGSEJX6EXM47Y5CVO
VERIFIER_PUBLIC_KEY=GD5BE35H4O7TSX2D5CQ6EUVU5TQUCLWY632DBLAYZYGDZNOP3VZIISKF
VERIFIER_SECRET_KEY=SCNSJYMIDPZJ5EFVZITAUP7MHIGXJ5WQ3SIIRGNYQHCR7BLF6ISV3VCT

# Stellar Network
STELLAR_HORIZON_URL=https://horizon-testnet.stellar.org
STELLAR_NETWORK=testnet
```

7. **Deploy** - Railway will give you a URL like: `https://your-api.railway.app`

8. **Update Frontend Environment Variable in Vercel:**
   ```
   VITE_API_URL=https://your-api.railway.app
   ```

9. **Redeploy Vercel frontend**

---

## 📋 Summary of Approaches

### Approach 1: Quick Test (5 minutes)
```
Frontend (Vercel) → ngrok → API (Local)
```
- ✅ Fast setup
- ✅ Test immediately
- ❌ Temporary (ngrok URL changes)
- ❌ Computer must stay on

### Approach 2: Production Ready (15 minutes)
```
Frontend (Vercel) → API (Railway) → Database (Neon)
```
- ✅ Permanent URLs
- ✅ Always online
- ✅ Professional setup
- ✅ Free tier available

---

## 🎯 My Recommendation

### For Right Now (Immediate Testing):

**Step 1:** Deploy frontend to Vercel with:
```
VITE_API_URL=http://localhost:3001
```

**Step 2:** Test if the deployment works (you'll see errors connecting to API - that's expected)

**Step 3:** Then choose:
- **Quick:** Use ngrok to expose local API
- **Better:** Deploy API to Railway

---

## 🔧 How to Add Environment Variables in Vercel

1. In Vercel Dashboard, go to your project
2. Click **"Settings"** tab
3. Click **"Environment Variables"** in sidebar
4. For each variable:
   - Click **"Add"**
   - Enter **Name** (e.g., `VITE_API_URL`)
   - Enter **Value** (e.g., `https://your-api.railway.app`)
   - Select **"Production"**, **"Preview"**, and **"Development"**
   - Click **"Save"**

5. After adding variables, go to **"Deployments"** tab
6. Click **"..."** menu on latest deployment
7. Click **"Redeploy"**

---

## ⚠️ SECURITY NOTES

### ✅ SAFE to expose publicly:
- `VITE_API_URL` - Frontend needs this
- `FYSTACK_BASE_URL` - Public API endpoint
- `ESCROW_CONTRACT_ID` - Public blockchain address
- `VERIFIER_PUBLIC_KEY` - Public key (not secret)

### 🔒 NEVER expose in frontend:
- `DATABASE_URL` - Keep in backend only
- `JWT_SECRET` - Keep in backend only  
- `FYSTACK_API_KEY` - Keep in backend only
- `VERIFIER_SECRET_KEY` - Keep in backend only

**Remember:** Only variables starting with `VITE_` are accessible in frontend code!

---

## 🚀 Which Approach Do You Want?

**Tell me:**
1. **Quick Test?** (ngrok + local API)
2. **Production Ready?** (Deploy API to Railway)

I'll guide you through whichever you choose! 🎯
