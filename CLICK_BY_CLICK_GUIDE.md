# 🖱️ CLICK-BY-CLICK DEPLOYMENT GUIDE

Follow these EXACT steps. I'll tell you exactly what to click!

---

## 🌐 STEP 1: Login to Vercel

**Browser should be open at:** https://vercel.com/login

1. ✅ Click **"Continue with GitHub"** button
2. ✅ Enter your GitHub username/password if asked
3. ✅ Click **"Authorize Vercel"** if asked
4. ✅ Wait until you see the Vercel dashboard

**You should see:** A page with "Add New..." button

---

## 📦 STEP 2: Import Your Project

1. ✅ Click **"Add New..."** button (top right)
2. ✅ Click **"Project"** from the dropdown
3. ✅ You'll see "Import Git Repository" page
4. ✅ Find **"sohansarkar07/boomerang"** in the list
5. ✅ Click **"Import"** button next to it

**You should see:** Configure Project page

---

## ⚙️ STEP 3: Configure Settings

### Project Name:
- ✅ Type: `boomerang`

### Framework Preset:
- ✅ Select: `Vite` from dropdown

### Root Directory:
- ✅ Click **"Edit"** button
- ✅ Type: `apps/web`
- ✅ Click **"Continue"** or checkmark

### Build and Output Settings:
- ✅ Click **"Override"** toggle if needed
- **Build Command:** Type `pnpm build`
- **Output Directory:** Type `dist`
- **Install Command:** Type `pnpm install`

---

## 🔐 STEP 4: Add Environment Variable

1. ✅ Scroll down to **"Environment Variables"** section
2. ✅ Click **"Add"** or the input field
3. ✅ Type in **Name:** `VITE_API_URL`
4. ✅ Type in **Value:** `http://localhost:3001`
5. ✅ Make sure all three checkboxes are checked:
   - ✅ Production
   - ✅ Preview  
   - ✅ Development
6. ✅ Click **"Add"** button

**You should see:** The variable added in the list below

---

## 🚀 STEP 5: Deploy!

1. ✅ Scroll to bottom of page
2. ✅ Click the BIG blue **"Deploy"** button
3. ✅ Wait and watch the progress
   - **~1 min:** Installing dependencies
   - **~1 min:** Building
   - **~30 sec:** Deploying
4. ✅ When done, you'll see **"Congratulations!"** 🎉

---

## 🎉 STEP 6: Get Your URL

After deployment finishes:

1. ✅ You'll see your site URL (like: `https://boomerang-abc123.vercel.app`)
2. ✅ Click **"Visit"** button to open it
3. ✅ Copy the URL

---

## ⚠️ WHAT YOU'LL SEE

Your site will load BUT:
- ❌ Analytics page won't work (needs API)
- ❌ Payments won't work (needs API)
- ✅ Landing page WILL work!
- ✅ Login page WILL show!
- ✅ Design WILL look great!

**This is EXPECTED** because API is still on your local machine.

---

## 🔄 NEXT STEPS (After Frontend Deploys)

Option A: **Keep API local + use ngrok** (5 more minutes)
Option B: **Deploy API to Railway** (15 more minutes)

**Tell me which one and I'll guide you!**

---

## 🆘 IF YOU GET STUCK

Take a screenshot of your screen and tell me:
- What step you're on
- What you see
- Any error messages

I'll help you fix it immediately!

---

## 📸 Screenshots Reference

### What "Import Git Repository" looks like:
```
┌─────────────────────────────────────┐
│  Import Git Repository              │
├─────────────────────────────────────┤
│  sohansarkar07/boomerang   [Import] │
│  your-other-repos          [Import] │
└─────────────────────────────────────┘
```

### What "Configure Project" looks like:
```
┌──────────────────────────────────────┐
│ Project Name: [boomerang________]    │
│ Framework:    [Vite ▼]              │
│ Root Dir:     [apps/web] (Edit)     │
│                                      │
│ Build Command: [pnpm build_____]    │
│ Output Dir:    [dist___________]    │
│                                      │
│ Environment Variables                │
│ Name: [____________] Value: [____]  │
│                                      │
│          [Deploy]                    │
└──────────────────────────────────────┘
```

---

## ✅ Checklist

Before clicking Deploy, verify:
- [ ] Project name: `boomerang`
- [ ] Framework: `Vite`
- [ ] Root directory: `apps/web`
- [ ] Build command: `pnpm build`
- [ ] Output directory: `dist`
- [ ] Install command: `pnpm install`
- [ ] Environment variable added: `VITE_API_URL`
- [ ] All three environments selected

---

**NOW GO DO IT! You got this! 🚀**

**I'm here if you need help with any step!**
