# Real Database Setup Guide

Since you want everything real (not dummy/mock), here's how to set up a real PostgreSQL database:

## Quick Setup (5 minutes) - Neon.tech Free Tier

1. **Visit Neon.tech**
   - Go to https://neon.tech
   - Click "Sign Up" (free tier available, no credit card needed)

2. **Create a Project**
   - After signing in, click "Create Project"
   - Name it: `boomerang-dev`
   - Region: Choose closest to you
   - Click "Create Project"

3. **Get Connection String**
   - On the project dashboard, you'll see "Connection string"
   - Click the copy icon
   - It looks like: `postgresql://user:password@host.neon.tech/dbname?sslmode=require`

4. **Update .env File**
   - Open `D:\Boomerang\.env`
   - Replace the DATABASE_URL line with your Neon connection string:
   ```
   DATABASE_URL="postgresql://user:password@host.neon.tech/dbname?sslmode=require"
   ```

5. **Run Setup Commands**
   ```bash
   cd D:\Boomerang
   pnpm exec prisma generate
   pnpm exec prisma db push
   ```

6. **Start the Real API**
   ```bash
   cd apps\api
   pnpm dev
   ```

## Alternative: Supabase (Also Free)

1. Visit https://supabase.com
2. Create new project
3. Go to Settings → Database
4. Copy the "Connection string" (Pooler, Transaction mode)
5. Follow steps 4-6 above

## Alternative: Local PostgreSQL with Docker

If you prefer local development:

1. **Start Docker Desktop** (required)

2. **Run PostgreSQL container:**
   ```bash
   docker run -d \
     --name boomerang-db \
     -e POSTGRES_PASSWORD=boomerang \
     -e POSTGRES_DB=boomerang \
     -p 5432:5432 \
     postgres:16
   ```

3. **Update .env:**
   ```
   DATABASE_URL="postgresql://postgres:boomerang@localhost:5432/boomerang"
   ```

4. **Run migrations:**
   ```bash
   pnpm exec prisma generate
   pnpm exec prisma db push
   ```

5. **Start API:**
   ```bash
   cd apps\api
   pnpm dev
   ```

## What You'll Get

Once set up, you'll have:
- ✅ Real PostgreSQL database with all tables
- ✅ Real API server with actual business logic
- ✅ Payment state machine with recovery classification
- ✅ Gaian sandbox integration (simulated payouts)
- ✅ Timeline events and state history tracking
- ✅ Recovery passport generation
- ✅ Full payment lifecycle from quote to completion

## Verification

After setup, test the API:
```bash
curl http://localhost:3001/health
```

Should return:
```json
{"status":"healthy","database":"connected"}
```

---

**Need help?** The console logs will show any errors. Most common issues:
- Wrong connection string format
- Firewall blocking database connection
- Prisma client not generated
