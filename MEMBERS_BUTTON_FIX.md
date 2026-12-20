# 🔧 Members Button Debug & Fix

## Status Check

✅ **User Role**: ADMIN (Sohan Sarkar)  
✅ **Organization**: orqesta (a7d6c028...)  
✅ **Route exists**: /institutional/members  
✅ **Code looks correct**: Button has onClick handler  

## Debug Steps

### Step 1: Check Browser Console

After refreshing the page, open console (F12) and look for:

```
[InstitutionalPage] Render - isAdmin: true currentOrg: orqesta
```

**If you see `isAdmin: false`:**
- Organization context isn't loading properly
- Cached placeholder org doesn't have role info

**If you see `isAdmin: true`:**
- Button should be visible
- Check if it's hidden by CSS or layout

### Step 2: Inspect the Button

1. Open DevTools (F12)
2. Go to Elements tab
3. Search for "Members" text
4. Check if button exists in DOM

**If button exists:**
- Check CSS styles (display, visibility, opacity)
- Check z-index issues
- Check if parent has overflow:hidden

**If button doesn't exist:**
- `isAdmin` is false in React
- Conditional rendering is blocking it

### Step 3: Click the Button

When you click Members button, console should show:
```
[treasury] Navigating to members, isAdmin: true
```

Then navigate to `/institutional/members`

**If nothing happens:**
- JavaScript error (check console for red errors)
- Event handler not attached
- Button disabled

## Common Issues & Fixes

### Issue 1: isAdmin is false in browser

**Cause**: Organization context placeholder doesn't have role

**Fix**: The organization context creates placeholder with hardcoded `role: 'ADMIN'`

Check organization-context.tsx line ~150:
```typescript
const placeholderOrg: OrganizationMembership = {
  id: storedOrgId,
  name: 'orqesta',
  role: 'ADMIN',  // ← Should be here
  status: 'ACTIVE',
  ...
};
```

### Issue 2: Button hidden by CSS

**Check these in DevTools:**
- `display: none` - Hidden
- `visibility: hidden` - Hidden
- `opacity: 0` - Invisible
- Parent has `overflow: hidden` - Clipped

### Issue 3: Button behind another element

**Check z-index:**
- Button should have higher z-index than background
- Check if overlay or modal is blocking it

### Issue 4: onClick not firing

**Possible causes:**
- Pointer-events disabled
- Another element capturing clicks
- JavaScript error preventing handler

## Quick Test

Run this in browser console:

```javascript
// Check if isAdmin is set
console.log('Current org:', localStorage.getItem('current_organization_id'))

// Try navigating manually
window.location.href = '/institutional/members'
```

If manual navigation works → Button has issue  
If manual navigation fails → Route has issue

## Alternative: Use Link instead of button

If onClick isn't working, change to Link:

```tsx
{isAdmin && (
  <Link 
    to="/institutional/members"
    className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold transition-all hover:scale-[1.02] active:scale-98 focus:outline-none focus:ring-2 focus:ring-[#3FB950] focus:ring-offset-2"
    style={{ background: 'white', color: '#111', border: '1px solid rgba(0,0,0,0.06)' }}
  >
    <Users className="w-4 h-4" />
    <span className="hidden sm:inline">Members</span>
  </Link>
)}
```

## Test the Fix

1. **Refresh browser** (Ctrl+Shift+R)
2. **Open console** (F12)
3. **Look for debug log**: `[InstitutionalPage] Render - isAdmin: ...`
4. **Check if button visible**
5. **Click Members button**
6. **Look for**: `[treasury] Navigating to members...`
7. **Should navigate** to members page

## If Still Not Working

Share screenshot showing:
1. The header area (where button should be)
2. Browser console logs
3. DevTools Elements tab (inspect the button)

I can then identify the exact issue!

---

**Refresh your browser and check the console for the debug logs!** 🔍
