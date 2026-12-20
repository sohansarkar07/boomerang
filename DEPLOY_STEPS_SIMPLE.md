# 🚀 Simple Deployment Steps - Choose Your Path

## 🎯 EASIEST PATH: Frontend Only (For Now)

### What You'll Do:
1. Deploy frontend to Vercel
2. Keep API running on your local machine
3. Frontend will show some errors (expected - API isn't accessible)
4. Later, we'll deploy the API

### Environment Variable Needed:
```
VITE_API_URL=http://localhost:3001
```

**Result:** 
- ✅ Your frontend will be live on Vercel
- ⚠️ It won't connect to API (since API is local)
- 🎓 Good for seeing the deployment process work

---

## 🚀 RECOMMENDED PATH: Deploy Both

### Path A: Quick Test (Use ngrok)

**What You'll Do:**
1. Deploy frontend to Vercel
2. Install ngrok on your computer
3. Expose local API through ngrok
4. Update Vercel with ngrok URL

**Steps:**

```powershell
# Step 1: Install ngrok
winget install ngrok.ngrok

# Step 2: Start your API (in one terminal)
cd d:\Boomerang\apps\api
npm run dev

# Step 3: Expose API (in another terminal)
ngrok http 3001

# Step 4: Copy the HTTPS URL it shows
# Example: https://abc123.ngrok.io
```

**Add to Vercel:**
```
VITE_API_URL=https://abc123.ngrok.io
```

**Pros:** ✅ Works immediately, ✅ Free
**Cons:** ❌ URL changes each time, ❌ Computer must stay on

---

### Path B: Production Ready (Use Railway)

**What You'll Do:**
1. Deploy API to Railway.app
2. Deploy frontend to Vercel
3. Connect them together

**Steps:**

#### Part 1: Deploy API to Railway

1. **Go to:** https://railway.app
2. **Sign in with GitHub**
3. **Click "New Project"**
4. **Select "Deploy from GitHub repo"**
5. **Choose:** `sohansarkar07/boomerang`
6. **Click "Add variables"** and add ALL these:

```env
DATABASE_URL=postgresql://neondb_owner:npg_7uTQfwvPh3yr@ep-silent-sound-avxk7c3b-pooler.c-11.us-east-1.aws.neon.tech/neondb?sslmode=require

JWT_SECRET=boomerang-jwt-secret-change-in-production-2024

FYSTACK_ENABLED=true
FYSTACK_API_KEY=5dedb676-93cf-433b-874f-e9b15c8a2aa7
FYSTACK_BASE_URL=https://api.enterprise-sandbox.fystack.io
FYSTACK_WORKSPACE_ID=your-workspace-id

PORT=3001
NODE_ENV=production

ESCROW_CONTRACT_ID=CDJBCE4MH45BV7KOS4T6ACD5ZQRGR2TE7PEX5FSFGSEJX6EXM47Y5CVO
VERIFIER_PUBLIC_KEY=GD5BE35H4O7TSX2D5CQ6EUVU5TQUCLWY632DBLAYZYGDZNOP3VZIISKF
VERIFIER_SECRET_KEY=SCNSJYMIDPZJ5EFVZITAUP7MHIGXJ5WQ3SIIRGNYQHCR7BLF6ISV3VCT

STELLAR_HORIZON_URL=https://horizon-testnet.stellar.org
STELLAR_NETWORK=testnet
```

7. **Important:** Set Root Directory to `apps/api`
8. **Click "Deploy"**
9. **Wait 2-3 minutes**
10. **Copy your Railway URL** (like: `https://your-api.railway.app`)

#### Part 2: Deploy Frontend to Vercel

1. **Add this variable in Vercel:**
```
VITE_API_URL=https://your-api.railway.app
```

2. **Deploy!**

#### Part 3: Update CORS in Railway

After frontend is deployed, update Railway environment variable:
```
CORS_ORIGIN=https://your-frontend.vercel.app
```

Then redeploy Railway API.

**Pros:** ✅ Permanent, ✅ Professional, ✅ Always online
**Cons:** ⏱️ Takes 15-20 minutes total

---

## 📊 Comparison Table

| Feature | Local API | ngrok | Railway |
|---------|-----------|-------|---------|
| Setup Time | 0 min | 5 min | 15 min |
| Permanent | ❌ | ❌ | ✅ |
| Always Online | ❌ | ❌ | ✅ |
| Free | ✅ | ✅ | ✅ |
| Production Ready | ❌ | ❌ | ✅ |
| Internet Access | ❌ | ✅ | ✅ |

---

## 🎯 My Specific Recommendation for YOU

Since you want to deploy to Vercel:

### TODAY (Next 10 minutes):
1. **Deploy frontend to Vercel** with `VITE_API_URL=http://localhost:3001`
2. See that it works (even though API won't connect)
3. Verify the build and deployment process

### NEXT (Next 20 minutes):
4. **Deploy API to Railway**
5. **Update Vercel** with Railway URL
6. **Test everything works together**

### Result:
- ✅ Fully deployed app
- ✅ Frontend on Vercel
- ✅ Backend on Railway
- ✅ Everything working together
- ✅ Can share with others!

---

## 🤔 What Do You Want To Do?

**Option 1:** Deploy frontend only right now (fastest - 5 mins)
**Option 2:** Deploy frontend + API with ngrok (quick test - 10 mins)
**Option 3:** Deploy both properly to Vercel + Railway (production - 20 mins)

**Tell me which option and I'll walk you through it step by step!** 🚀
