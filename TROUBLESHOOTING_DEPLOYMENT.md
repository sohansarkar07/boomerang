# 🔧 Deployment Troubleshooting Guide

## Common Issues & Solutions

---

## ❌ Issue 1: "Build Failed" or "Command Failed"

### Error Message:
```
Error: Build failed with exit code 1
```

### Solution:
This usually means pnpm isn't installing correctly.

**Fix:**
1. Go to Vercel Project Settings
2. Click "General"
3. Under "Build & Development Settings"
4. Change Install Command to:
   ```
   npm install -g pnpm@8 && pnpm install
   ```
5. Redeploy

---

## ❌ Issue 2: "Cannot find module '@boomerang/stellar'"

### Error Message:
```
Error: Cannot find package '@boomerang/stellar'
```

### Solution:
Monorepo workspace not building correctly.

**Fix:**
1. Change Root Directory to: `.` (root)
2. Change Build Command to:
   ```
   cd apps/web && pnpm install && pnpm build
   ```
3. Change Output Directory to:
   ```
   apps/web/dist
   ```

---

## ❌ Issue 3: "404 Not Found" on Routes

### Error:
Going to `/analytics` or `/dashboard` shows 404

### Solution:
Need SPA fallback configuration.

**Fix:**
Vercel should use the `vercel.json` we created. If not:
1. Create file in Vercel dashboard
2. Click "Settings" → "Functions"
3. Add rewrite rule (already in vercel.json)

---

## ❌ Issue 4: "Module not found: Can't resolve 'fs'"

### Error Message:
```
Module not found: Can't resolve 'fs'
```

### Solution:
Some backend code is being imported in frontend.

**Fix:**
This is usually okay - Vite should handle it. If it doesn't:
1. Check if any backend imports in frontend code
2. Remove them or make them conditional

---

## ❌ Issue 5: Build Takes Too Long (>10 minutes)

### Issue:
Build stuck on "Installing dependencies"

### Solution:
1. Cancel the deployment
2. Try again (sometimes network issues)
3. Or change to npm instead of pnpm:
   ```
   Install Command: npm install
   Build Command: npm run build
   ```

---

## ❌ Issue 6: Environment Variables Not Working

### Issue:
`VITE_API_URL` is undefined in the app

### Solution:
1. Make sure variable name starts with `VITE_`
2. After adding variables, MUST redeploy
3. Check all three environments are selected:
   - Production ✓
   - Preview ✓
   - Development ✓

---

## ❌ Issue 7: "Repository Not Found"

### Issue:
Can't find `boomerang` in the list

### Solution:
1. Make sure you're logged into Vercel with GitHub
2. Click "Adjust GitHub App Permissions"
3. Grant Vercel access to `boomerang` repo
4. Refresh the import page

---

## ❌ Issue 8: Deploy Button Greyed Out

### Issue:
Can't click the Deploy button

### Solution:
Make sure all required fields are filled:
- ✓ Project name
- ✓ Framework selected
- ✓ Root directory (if changed)

---

## ❌ Issue 9: "Failed to Compile" - TypeScript Errors

### Error:
```
Type error: Cannot find module...
```

### Solution:
TypeScript strict checking failing.

**Fix:**
1. In project settings, add environment variable:
   ```
   CI=false
   ```
2. Or change Build Command to:
   ```
   pnpm build --mode production
   ```

---

## ❌ Issue 10: Site Loads But Shows Blank Page

### Issue:
Deployment succeeds but page is blank

### Solution:
Check browser console (F12) for errors.

**Common fixes:**
1. API URL might be wrong
2. Check if assets are loading
3. Look for JavaScript errors
4. Try accessing: `https://your-site.vercel.app/index.html`

---

## ✅ Verification Checklist

After deployment, verify:
- [ ] Site loads (even if features don't work)
- [ ] Landing page shows
- [ ] CSS/styling looks correct
- [ ] No 404 errors on routes
- [ ] Can navigate between pages
- [ ] Logo shows up

---

## 🔄 How to Redeploy

If you need to deploy again:

**Method 1: From Dashboard**
1. Go to project in Vercel
2. Click "Deployments" tab
3. Click "..." menu on latest deployment
4. Click "Redeploy"

**Method 2: Push to GitHub**
1. Any push to `main` branch auto-deploys
2. Vercel picks it up automatically

---

## 📊 Build Logs

If deployment fails:
1. Click on the failed deployment
2. Click "View Build Logs"
3. Scroll to the error (usually at bottom)
4. Copy the error message
5. Tell me the error - I'll help fix it!

---

## 🆘 Still Stuck?

**Tell me:**
1. What step you're on
2. What error message you see (copy the full text)
3. Screenshot if possible

**I'll help you fix it!** 🚀

---

## 💡 Pro Tips

### Faster Builds:
- Use npm instead of pnpm (faster on Vercel)
- Remove unnecessary dependencies
- Use `.vercelignore` (we already have this)

### Better Performance:
- Enable Vercel Analytics (free)
- Use Edge Functions if needed
- Configure caching headers

### Debugging:
- Use Vercel CLI: `vercel logs`
- Check deployment logs carefully
- Test locally first: `pnpm build`

---

## 📚 Resources

- **Vercel Docs:** https://vercel.com/docs
- **Vite Deployment:** https://vitejs.dev/guide/static-deploy.html
- **Our Guide:** VERCEL_DEPLOYMENT_GUIDE.md
- **Quick Ref:** VERCEL_QUICK_REFERENCE.txt

---

**Most deployments work on first try! But if not, we'll fix it!** ✨
