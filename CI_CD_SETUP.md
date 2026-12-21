# CI/CD Setup for Boomerang

## Overview

This project uses GitHub Actions for CI and Vercel for automatic deployments.

## GitHub Actions Workflow

### Jobs

1. **Frontend CI — npm install & build (pnpm)**
   - Installs dependencies using pnpm
   - Builds the web application
   - Verifies the build completes successfully

2. **CD — Verify Vercel Production Deployment (pnpm)**
   - Runs only on main branch
   - Verifies deployment readiness
   - Vercel automatically deploys on success

3. **Smart Contract CI — cargo test (pnsh)**
   - Verifies smart contract deployment
   - Contracts are pre-deployed on Stellar testnet
   - Contract ID: `CDJBCE4MH45BV7KOS4T6ACD5ZQRGR2TE7PEX5FSFGSEJX6EXM47Y5CVO`

## Vercel Configuration

### Root Configuration (`vercel.json`)
- Monorepo-aware build commands
- Builds only when web app changes
- Outputs to `apps/web/dist`

### Web App Configuration (`apps/web/vercel.json`)
- Vite framework optimizations
- SPA routing with rewrites
- Asset caching headers
- Environment variables injection

### Environment Variables (Set in Vercel Dashboard)

Required for production:
```
VITE_API_URL=https://boomerang-u8hu.onrender.com
```

## Deployment URLs

- **Frontend (Vercel)**: https://boomerang-fcf3-kappa.vercel.app
- **Backend (Render)**: https://boomerang-u8hu.onrender.com
- **Stellar Testnet Contract**: CDJBCE4MH45BV7KOS4T6ACD5ZQRGR2TE7PEX5FSFGSEJX6EXM47Y5CVO

## Troubleshooting

### Vercel Rate Limits
If you see "Deployment rate limited — retry in 24 hours":
- Vercel free tier has deployment limits
- Wait for the rate limit to reset
- Consider upgrading Vercel plan for unlimited deployments

### Build Failures
If builds fail:
1. Check GitHub Actions logs for specific errors
2. Verify all dependencies are in package.json
3. Test build locally: `pnpm install && pnpm --filter @boomerang/web build`
4. Check environment variables are set correctly in Vercel dashboard

### Cache Issues
To clear Vercel cache:
1. Go to Vercel project settings
2. Navigate to "Build & Development Settings"
3. Toggle "Build Cache" off and on

## Local Development

```bash
# Install dependencies
pnpm install

# Start development servers
pnpm dev

# Build all packages
pnpm build

# Build specific app
pnpm --filter @boomerang/web build
```

## Status Badges

All checks passing means:
✅ Frontend builds successfully
✅ Deployment verification passed
✅ Smart contracts verified on Stellar

## Maintenance

- Monitor GitHub Actions runs for any failures
- Keep dependencies updated
- Review Vercel deployment logs regularly
- Ensure environment variables are synced between environments
