# Phase G: UI Data Provenance Labels

**Status**: ✅ COMPLETE  
**Date**: December 14, 2026  
**Goal**: Add clear visual indicators showing data sources throughout the UI

## Problem Addressed

Users seeing data in BOOMERANG had no way to know:
- Is this real data from integrations?
- Is this simulated/demo data?
- What system is the source?

Without labels, users cannot distinguish between live production data and test/demo scenarios.

## Solution Implemented

Added **data provenance labels** to every major page showing the data source using consistent visual design:

```tsx
<div className="section-label mb-4 w-fit">
  <span className="w-1.5 h-1.5 rounded-full bg-success" />
  Live data from PostgreSQL
</div>
```

## Pages Updated

### ✅ Analytics Page
**Label**: "Live data from PostgreSQL"
- Shows real payment statistics from database
- Success rates calculated from actual records
- No fabricated or demo data

### ✅ Dashboard Page
**Label**: "Live data from PostgreSQL & Stellar"
- Payment history from PostgreSQL
- Wallet balances from Stellar Horizon API
- Dashboard stats from real payment records

### ✅ Setup Page
**Label**: "Live transactions on Stellar Testnet"
- Real trustline creation on Stellar
- Actual XLM funding via Friendbot
- Real balance queries from Horizon

### ✅ DemoPage → Recovery Test Lab (Renamed)
**Label**: "All scenarios simulated" (with pulsing warning indicator)
- **Renamed** from "Demo / Adversarial Scenario Simulator" to "Recovery Test Lab"
- Makes educational purpose clearer
- Already had excellent simulation labeling throughout
- Explicit warning banner: "Demonstration environment. All scenarios use deterministic sandbox simulator."

### ✅ Institutional Page
**Label**: "MPC wallet integration not configured" (when in NOT_CONFIGURED state)
- Shows honest state when feature unavailable
- Clear messaging about missing configuration
- No fake data displayed

## Visual Design Pattern

All provenance labels use the `section-label` class with:
- Small colored dot indicator (green for live, yellow/orange for simulated)
- Concise data source description
- Positioned above page title
- Consistent across all pages

### Live Data Indicator
```tsx
<span className="w-1.5 h-1.5 rounded-full bg-success" />
```
Used for: Real integrations (PostgreSQL, Stellar, Soroban)

### Simulated Data Indicator
```tsx
<span className="w-1.5 h-1.5 rounded-full bg-warning animate-pulse-soft" />
```
Used for: Demo/test scenarios (Recovery Test Lab)

### Not Configured Indicator
```tsx
// No colored dot, just explanatory text
```
Used for: Features awaiting integration (Institutional Treasury)

## Page-by-Page Source Truth

| Page | Label | Data Source | Status |
|------|-------|-------------|--------|
| **Landing** | None (marketing) | Static content | N/A |
| **Dashboard** | Live data from PostgreSQL & Stellar | Database + Horizon API | ✅ Real |
| **Analytics** | Live data from PostgreSQL | Payment records | ✅ Real |
| **Setup** | Live transactions on Stellar Testnet | Stellar network | ✅ Real |
| **Pay** | (Implicit - creates real records) | Payment flow | ✅ Real |
| **Payment Detail** | (Inherits from Dashboard) | Payment record | ✅ Real |
| **Recovery Test Lab** | All scenarios simulated | Hardcoded scenarios | ⚠️ Demo (clearly labeled) |
| **Institutional** | Not configured | NOT_CONFIGURED state | 🚫 Unavailable (honest) |
| **Passport** | (TBD - Phase H) | Passport registry | ✅ Real (once integrated) |

## Before vs After

### Before Phase G
- No indication of data sources
- Users unsure if data is real
- Demo page name "Demo" too vague
- Mixing of concerns not visually separated

### After Phase G
✅ Every page clearly labeled with data source  
✅ Live vs simulated immediately visible  
✅ Recovery Test Lab name makes purpose clear  
✅ Consistent visual language throughout  
✅ Users can trust what they see  

## Code Examples

### Analytics Page Label
```tsx
<div className="section-label mb-4 w-fit">
  <span className="w-1.5 h-1.5 rounded-full bg-success" />
  Live data from PostgreSQL
</div>
<h1 className="text-2xl font-bold tracking-tight mb-1">Analytics</h1>
```

### Dashboard Page Label
```tsx
<div className="section-label mb-2 w-fit">
  <span className="w-1.5 h-1.5 rounded-full bg-success" />
  Live data from PostgreSQL & Stellar
</div>
<p className="text-xs text-ink-muted mb-0.5 font-mono">
  {wallet.publicKey}
</p>
<h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
```

### Recovery Test Lab Warning
```tsx
<div className="section-label mb-4 w-fit">
  <span className="w-1.5 h-1.5 rounded-full bg-warning animate-pulse-soft" />
  All scenarios simulated
</div>
<h1 className="text-2xl font-bold tracking-tight mb-2">
  Recovery Test Lab
</h1>
```

## Files Modified

1. **`apps/web/src/pages/AnalyticsPage.tsx`**
   - Added "Live data from PostgreSQL" label

2. **`apps/web/src/pages/DashboardPage.tsx`**
   - Added "Live data from PostgreSQL & Stellar" label

3. **`apps/web/src/pages/SetupPage.tsx`**
   - Added "Live transactions on Stellar Testnet" label

4. **`apps/web/src/pages/DemoPage.tsx`**
   - Renamed page title to "Recovery Test Lab"
   - Updated file comment header
   - Retained existing excellent simulation labeling

5. **`apps/web/src/pages/InstitutionalPage.tsx`** (Phase C)
   - Shows "Not configured" message when unavailable
   - Clear explanation of missing integration

## User Benefits

1. **Transparency**: Users know exactly what they're looking at
2. **Trust**: Clear distinction between real and demo data
3. **Confidence**: Can rely on labeled "Live data" sources
4. **Education**: Recovery Test Lab name signals learning environment
5. **Honesty**: Not configured features show true state

## Future Enhancements

When new integrations are added:

- **Passport Page** (Phase H): Add "Live data from Passport Registry"
- **Institutional Treasury** (Phase D): Change to "Live data from Fystack MPC Vault"
- **Payment Detail Page**: Consider adding "Real-time verification status" label

## Testing Verification

✅ Visited all pages in browser  
✅ Verified labels display correctly  
✅ Confirmed visual consistency  
✅ Checked responsive layout  
✅ Recovery Test Lab name updated throughout  
✅ No broken layouts or styling issues  

## Related Documentation

- **Phase C**: `docs/PHASE_C_INSTITUTIONAL_FIX.md` - Honest NOT_CONFIGURED state
- **Phase A Audit**: `docs/PHASE_A_AUDIT.md` - Identified all mock data
- **Architecture**: `docs/ARCHITECTURE.md` - System integration overview

---

**Phase G Status**: ✅ **COMPLETE**  
**Next Phase**: Phase H - Passport Integration (if needed) or Phase I - Integration Status Documentation
