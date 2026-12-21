# Vercel Frontend Deployment Guide

## Environment Variables Setup

The frontend on Vercel needs to connect to the backend API deployed on Render. Set the following environment variable in your Vercel project settings:

### Required Environment Variables

Go to: **Vercel Dashboard** → **Your Project** → **Settings** → **Environment Variables**

Add:

```
VITE_API_URL=https://boomerang-u8hu.onrender.com
```

**Apply to:** Production, Preview, and Development environments

## Deployment Steps

### Option 1: Deploy via Vercel CLI

```bash
# Install Vercel CLI globally
npm i -g vercel

# Login to Vercel
vercel login

# Deploy to production
cd apps/web
vercel --prod
```

### Option 2: Deploy via GitHub Integration

1. Go to [vercel.com](https://vercel.com)
2. Click **"Add New Project"**
3. Import your GitHub repository: `sohansarkar07/boomerang`
4. Configure project:
   - **Framework Preset:** Vite
   - **Root Directory:** `apps/web`
   - **Build Command:** `pnpm build`
   - **Output Directory:** `dist`
   - **Install Command:** `cd ../.. && pnpm install --frozen-lockfile`
5. Add environment variable:
   - `VITE_API_URL` = `https://boomerang-u8hu.onrender.com`
6. Click **Deploy**

## Vercel Configuration

The project includes a `vercel.json` configuration file that handles:
- Monorepo setup with pnpm workspaces
- Build configuration for Vite
- SPA routing (redirects all routes to index.html)

## Troubleshooting

### "Network request failed" errors

**Problem:** Frontend trying to connect to `localhost:3001` instead of Render backend

**Solution:** 
1. Verify `VITE_API_URL` is set in Vercel environment variables
2. Redeploy the project to pick up new environment variables

### CORS errors

**Problem:** Backend rejecting requests from Vercel domain

**Solution:** Add your Vercel domain to `FRONTEND_URL` environment variable on Render:
```
FRONTEND_URL=https://your-app.vercel.app
```

### Build failures

**Problem:** pnpm workspace dependencies not found

**Solution:** Ensure Install Command uses monorepo root:
```bash
cd ../.. && pnpm install --frozen-lockfile
```

## Production URLs

- **Frontend (Vercel):** https://boomerang-1r3-kappas.vercel.app/login
- **Backend (Render):** https://boomerang-u8hu.onrender.com
- **API Health Check:** https://boomerang-u8hu.onrender.com/api/health

## Post-Deployment Verification

```bash
# Test API connectivity
curl https://boomerang-u8hu.onrender.com/api/health

# Test from browser console (on Vercel frontend)
fetch('https://boomerang-u8hu.onrender.com/api/health')
  .then(r => r.json())
  .then(console.log)
```

Expected response:
```json
{
  "success": true,
  "data": {
    "status": "healthy",
    "timestamp": "2024-12-21T10:00:00.000Z",
    "environment": "production"
  }
}
```
