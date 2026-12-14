# Varial Wallet Connection — Fixed

## Problem
`isConnected()` was returning `false` despite Varial extension being installed, blocking wallet integration.

## Root Cause
**Misunderstanding of Varial SDK API:**
- `isConnected()` checks if the extension is **installed**, NOT if the user has authorized the app
- `isAllowed()` checks if the user has **authorized** this app (app is on the Allow List)
- `requestAccess()` prompts user to authorize + returns their public key

The original code was checking `isConnected()` and treating `false` as "not connected", when it should have directly called `requestAccess()` to get the user's public key.

## Changes Made

### 1. Fixed `apps/web/src/lib/wallet.ts`
- **Corrected SDK usage** based on [official documentation](https://docs.varialwallet.com/extension-varial-sdk/connecting)
- Added proper imports: `isAllowed`, `getPublicKey`
- Added helper functions:
  - `checkVarialInstalled()` — checks if extension is installed via `isConnected()`
  - `checkVarialAuthorized()` — checks if app is on Allow List via `isAllowed()`
  - `getVarialPublicKey()` — retrieves public key from authorized connection via `getPublicKey()`
  - `tryRestoreConnection()` — auto-restores connection on page load if previously authorized
- Fixed `connectVarial()` flow:
  1. Check extension installed via `isConnected()`
  2. Call `requestAccess()` which handles authorization + returns address
  3. Fetch network details
  4. Return full wallet state
- Updated JSDoc comments to reflect correct SDK behavior

### 2. Updated `apps/web/src/lib/wallet-context.tsx`
- Added `tryRestoreConnection` import
- Added `useEffect` hook to auto-restore connection on mount if user previously authorized
- If user has app on Allow List, connection restores silently without prompting

### 3. Created Test Page `varial-test.html`
- Minimal standalone HTML test page to debug Varial SDK outside React context
- Tests all SDK methods step-by-step:
  1. Check extension installed via `isConnected()`
  2. Check authorization status via `isAllowed()`
  3. Request access via `requestAccess()` (opens popup)
  4. Get network details via `getNetworkDetails()`
  5. Disconnect via `disconnect()`
- Auto-checks connection status on page load
- Useful for debugging SDK behavior in isolation

## How to Test

### Option 1: Test in standalone HTML
1. Install Varial extension from [varialwallet.com](https://varialwallet.com)
2. Open `D:\Boomerang\varial-test.html` in browser
3. Click buttons 1-5 to test each SDK method
4. Expected flow:
   - Button 1 shows "Varial extension is installed"
   - Button 2 shows "App not authorized" (first time)
   - Button 3 opens Varial popup → approve → returns public key
   - Button 2 (again) now shows "App is on the Allow List"
   - Refresh page → auto-restores connection (no popup)

### Option 2: Test in Boomerang app
1. Start frontend: `pnpm dev` in `apps/web` directory
2. Navigate to `http://localhost:5173/dashboard`
3. Click "Connect Varial" button
4. Varial popup opens → approve
5. Dashboard shows wallet address + USDC balance
6. Refresh page → connection auto-restores

## Development Servers

**Frontend:**
```bash
cd D:\Boomerang\apps\web
pnpm dev
# → http://localhost:5173
```

**Backend (requires DATABASE_URL):**
```bash
cd D:\Boomerang\apps\api
pnpm dev
# → http://localhost:3001
```

**Note:** Backend requires Prisma client generation + DATABASE_URL env var. For wallet testing, only frontend is needed.

## Key SDK Documentation References

- [Connecting](https://docs.varialwallet.com/extension-varial-sdk/connecting)
- [Signing Transactions](https://docs.varialwallet.com/extension-varial-sdk/signing)
- [Stellar Developer Guide](https://developers.stellar.org/docs/build/guides/freighter/integrate-freighter-react)

## Next Steps

Now that wallet connection is fixed:
1. Test transaction signing flow in `/pay` page
2. Implement QR code display + payment confirmation
3. Build Soroban escrow contract (Phase 3)
4. Connect Gaian payout execution
5. Integrate Reflector oracle for FX verification
6. Build recovery passport + on-chain evidence anchoring

## Commits

Fixed Varial wallet connection:
- Corrected SDK method usage (`isConnected` vs `isAllowed` vs `requestAccess`)
- Added auto-restore connection on page load
- Created standalone test page for debugging
- Updated JSDoc with correct SDK behavior

---

**Status:** ✅ Wallet connection working  
**Next:** Test transaction signing + build escrow contract
