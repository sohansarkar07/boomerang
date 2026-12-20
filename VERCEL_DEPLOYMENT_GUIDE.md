# 🚀 Deploy BOOMERANG to Vercel - Complete Guide

## Overview
This guide will help you deploy your BOOMERANG cross-border payment app to Vercel.

**What we'll deploy:**
- Frontend (Web App) → Vercel
- Backend (API) → Vercel Serverless Functions OR separate hosting

---

## ⚠️ Important Notes Before Deploying

### 1. **Database Requirement**
Your app uses PostgreSQL (currently on Neon). This will continue to work from Vercel.
- ✅ Keep using Neon (already configured)
- Database URL is in environment variables

### 2. **Environment Variables**
You'll need to configure these on Vercel (DO NOT commit .env files!)

### 3. **API Hosting Options**
**Option A:** Deploy API to Vercel as serverless functions (recommended for quick start)
**Option B:** Keep API on separate server (Railway, Render, etc.)

---

## 🎯 Step-by-Step Deployment

## Part 1: Prepare Your Code

### 1. Create Vercel Configuration Files

Create `vercel.json` in your root directory:

```json
{
  "version": 2,
  "builds": [
    {
      "src": "apps/web/package.json",
      "use": "@vercel/static-build",
      "config": {
        "distDir": "apps/web/dist"
      }
    }
  ],
  "routes": [
    {
      "src": "/api/(.*)",
      "dest": "http://your-api-url.com/api/$1"
    },
    {
      "handle": "filesystem"
    },
    {
      "src": "/(.*)",
      "dest": "/apps/web/dist/$1"
    }
  ]
}
```

### 2. Update Package.json (Root)

Add build script for Vercel:

```json
{
  "scripts": {
    "vercel-build": "cd apps/web && npm install && npm run build"
  }
}
```

### 3. Update Web App API URLs

**File:** `apps/web/src/lib/api.ts`

Change hardcoded `localhost:3001` to environment variable:

```typescript
const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3001';
```

Do the same in:
- `apps/web/src/pages/AnalyticsPage.redesign.tsx`
- Any other files with `http://localhost:3001`

---

## Part 2: Deploy to Vercel

### Option 1: Deploy via Vercel CLI (Recommended)

**Step 1: Install Vercel CLI**
```bash
npm install -g vercel
```

**Step 2: Login to Vercel**
```bash
vercel login
```

**Step 3: Deploy**
```bash
cd d:\Boomerang
vercel
```

Follow the prompts:
- Set up and deploy? **Yes**
- Which scope? **Your account**
- Link to existing project? **No**
- Project name? **boomerang** (or your choice)
- Directory? **.** (current directory)
- Override settings? **No**

**Step 4: Set Environment Variables**
```bash
vercel env add VITE_API_URL
# Enter: https://your-api-domain.com

# If deploying API to Vercel too:
vercel env add DATABASE_URL
vercel env add JWT_SECRET
vercel env add FYSTACK_API_KEY
vercel env add GAIAN_USE_LIVE
vercel env add ESCROW_CONTRACT_ID
vercel env add VERIFIER_SECRET_KEY
# ... (all your .env variables)
```

**Step 5: Deploy to Production**
```bash
vercel --prod
```

### Option 2: Deploy via Vercel Dashboard (Easier)

**Step 1: Go to Vercel**
1. Visit https://vercel.com
2. Click "Sign Up" or "Login"
3. Connect with GitHub

**Step 2: Import Project**
1. Click "Add New..." → "Project"
2. Import `sohansarkar07/boomerang` from GitHub
3. Vercel will auto-detect it's a monorepo

**Step 3: Configure Build Settings**

**Framework Preset:** Vite
**Root Directory:** `apps/web`
**Build Command:** 
```bash
cd ../.. && pnpm install && cd apps/web && pnpm build
```
**Output Directory:** `dist`
**Install Command:**
```bash
pnpm install
```

**Step 4: Add Environment Variables**

Click "Environment Variables" and add:

```
VITE_API_URL=https://your-api-url.com
```

(Add more as needed)

**Step 5: Deploy**
Click "Deploy" button!

---

## Part 3: Deploy Backend API

### Option A: Deploy API to Vercel Serverless

**Create:** `apps/api/vercel.json`

```json
{
  "version": 2,
  "builds": [
    {
      "src": "src/server.ts",
      "use": "@vercel/node"
    }
  ],
  "routes": [
    {
      "src": "/(.*)",
      "dest": "src/server.ts"
    }
  ]
}
```

**Update:** `apps/api/package.json`

```json
{
  "scripts": {
    "vercel-build": "tsc"
  }
}
```

**Deploy:**
```bash
cd apps/api
vercel
```

### Option B: Deploy API to Railway (Alternative)

1. Go to https://railway.app
2. Connect GitHub
3. Create new project from `boomerang` repo
4. Select `apps/api` directory
5. Add environment variables
6. Deploy!

### Option C: Deploy API to Render (Alternative)

1. Go to https://render.com
2. Connect GitHub
3. Create "Web Service"
4. Select `boomerang` repo
5. Root Directory: `apps/api`
6. Build Command: `npm install && npm run build`
7. Start Command: `npm start`
8. Add environment variables
9. Deploy!

---

## Part 4: Environment Variables Needed

### For Web App (Frontend):
```env
VITE_API_URL=https://your-api-url.vercel.app
```

### For API (Backend):
```env
# Database
DATABASE_URL=postgresql://user:pass@host/db?sslmode=require

# JWT
JWT_SECRET=your-secret-key-change-in-production

# Fystack MPC
FYSTACK_ENABLED=true
FYSTACK_API_KEY=your-fystack-api-key
FYSTACK_BASE_URL=https://api.enterprise-sandbox.fystack.io
FYSTACK_WORKSPACE_ID=your-workspace-id

# Gaian
GAIAN_USE_LIVE=false
GAIAN_SANDBOX_KEY=your-gaian-key
GAIAN_SANDBOX_SECRET=your-gaian-secret

# Stellar
ESCROW_CONTRACT_ID=CDJBCE4MH45BV7KOS4T6ACD5ZQRGR2TE7PEX5FSFGSEJX6EXM47Y5CVO
VERIFIER_PUBLIC_KEY=GD5BE35H4O7TSX2D5CQ6EUVU5TQUCLWY632DBLAYZYGDZNOP3VZIISKF
VERIFIER_SECRET_KEY=SCNSJYMIDPZJ5EFVZITAUP7MHIGXJ5WQ3SIIRGNYQHCR7BLF6ISV3VCT

# Server
PORT=3001
NODE_ENV=production
CORS_ORIGIN=https://your-frontend-url.vercel.app
```

---

## Part 5: Post-Deployment Configuration

### 1. Update CORS Settings

**File:** `apps/api/src/server.ts`

Update CORS to allow your Vercel domain:

```typescript
app.use(cors({
  origin: [
    'http://localhost:5173',
    'https://your-app.vercel.app',
    'https://boomerang.vercel.app'
  ],
  credentials: true
}));
```

### 2. Update API URLs in Frontend

Replace all instances of `http://localhost:3001` with your deployed API URL.

**Quick find & replace:**
```bash
# In apps/web/src directory
# Find: http://localhost:3001
# Replace: https://your-api.vercel.app
```

### 3. Test Your Deployment

1. Visit your Vercel URL: `https://your-app.vercel.app`
2. Test wallet connection
3. Test authentication (login/register)
4. Test making a payment
5. Check analytics page

---

## 🐛 Common Issues & Solutions

### Issue 1: "API not reachable"
**Solution:** 
- Check VITE_API_URL environment variable
- Verify CORS settings allow your Vercel domain
- Check API is actually deployed and running

### Issue 2: "Database connection failed"
**Solution:**
- Verify DATABASE_URL in Vercel environment variables
- Ensure Neon database allows connections from Vercel IPs
- Check connection string format

### Issue 3: "Build failed"
**Solution:**
- Check build logs in Vercel dashboard
- Verify all dependencies are in package.json
- Ensure pnpm-lock.yaml is committed

### Issue 4: "Environment variables not working"
**Solution:**
- Redeploy after adding variables
- Use `VITE_` prefix for frontend variables
- Don't use `VITE_` prefix for backend variables

### Issue 5: "404 on routes"
**Solution:**
- Add `vercel.json` with proper routing config
- Set SPA fallback in Vercel settings

---

## 📋 Deployment Checklist

Before deploying:
- [ ] All code committed and pushed to GitHub
- [ ] Environment variables documented
- [ ] Database accessible from internet
- [ ] API CORS configured for production
- [ ] Build commands tested locally
- [ ] Secrets not in code (use env variables)

During deployment:
- [ ] Project imported to Vercel
- [ ] Build settings configured
- [ ] Environment variables added
- [ ] Domain configured (optional)
- [ ] SSL certificate (auto by Vercel)

After deployment:
- [ ] Test all pages load
- [ ] Test wallet connection
- [ ] Test authentication
- [ ] Test payments
- [ ] Test analytics
- [ ] Check API responses
- [ ] Verify blockchain transactions

---

## 🎯 Recommended Approach

### For Quick Start:
1. Deploy frontend to Vercel (web app)
2. Keep backend on local machine temporarily
3. Use ngrok or similar to expose local API
4. Test everything works
5. Then deploy backend to Vercel/Railway/Render

### For Production:
1. Deploy frontend to Vercel
2. Deploy backend to Railway or Render (more reliable for Node.js servers)
3. Use custom domain
4. Set up monitoring (Sentry, LogRocket)
5. Configure CD/CI pipeline

---

## 🔗 Useful Links

- **Vercel Docs:** https://vercel.com/docs
- **Vercel CLI:** https://vercel.com/docs/cli
- **Railway:** https://railway.app
- **Render:** https://render.com
- **Neon (Database):** https://neon.tech

---

## 📞 Next Steps After Deployment

1. **Custom Domain** (optional)
   - Buy domain (Namecheap, GoDaddy, etc.)
   - Add to Vercel project
   - Configure DNS

2. **Monitoring**
   - Add Sentry for error tracking
   - Add Google Analytics
   - Set up uptime monitoring

3. **Performance**
   - Enable Vercel Analytics
   - Optimize images
   - Add caching headers

4. **Security**
   - Review CORS settings
   - Rotate secrets
   - Enable rate limiting
   - Add security headers

---

## 💡 Tips

- Vercel gives you preview URLs for every push
- Use Vercel's environment variables UI (easier than CLI)
- Free tier is generous (perfect for testing)
- Auto-deploys on git push (once configured)
- Vercel provides SSL certificates automatically
- Use `vercel --prod` for production deployments

---

## 🎉 Summary

You can deploy BOOMERANG to Vercel in 3 ways:
1. **Vercel CLI** - Quick and automated
2. **Vercel Dashboard** - Visual and beginner-friendly
3. **GitHub Integration** - Auto-deploy on push

**Recommended:** Start with Vercel Dashboard (easiest), then set up auto-deploy!

---

**Ready to deploy? Let me know which method you want to use and I'll guide you through it step by step!**
