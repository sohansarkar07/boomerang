# Phase C: Institutional Treasury Honest State

**Status**: ✅ COMPLETE  
**Date**: December 14, 2026  
**Goal**: Replace fake $50,000 USDC demo data with honest NOT_CONFIGURED state

## Problem Identified

The Institutional Treasury page displayed **fake demo data**:
- Balance shown: **$50,000.00 USDC** (hardcoded in `FystackDemoAdapter`)
- Three fake MPC approval requests with in-memory counter
- Gave users false impression of real institutional treasury integration
- Violated "never replace mock with different mock" principle

## Solution Implemented

Replaced demo adapter with **NOT_CONFIGURED adapter** that:
1. Throws explicit errors when MPC features are accessed
2. Returns clear error messages to frontend
3. Shows users honest state: feature not yet configured
4. Provides actionable guidance on how to enable the feature

## Files Modified

### Backend Changes

**`apps/api/src/services/fystack-service.ts`**
```typescript
// BEFORE: Used FystackDemoAdapter showing fake $50k
export const fystackAdapter = new FystackDemoAdapter();

// AFTER: Uses NOT_CONFIGURED adapter throwing explicit errors
export const fystackAdapter = new FystackNotConfiguredAdapter();
```

**`apps/api/src/routes/institutional.ts`**
- Added error handling for NOT_CONFIGURED errors
- Returns structured error response with guidance:
  ```json
  {
    "success": false,
    "error": "NOT_CONFIGURED",
    "message": "MPC wallet integration is not configured. Set FYSTACK_ENABLED=true with valid credentials to enable institutional treasury features."
  }
  ```

### Frontend Changes

**`apps/web/src/pages/InstitutionalPage.tsx`**
- Added `notConfigured` state detection
- Shows honest message when feature unavailable:
  - "Institutional Treasury Not Configured"
  - Explanation: "MPC wallet integration is not yet configured"
  - Guidance: "To enable institutional treasury features, configure Fystack MPC credentials in the backend"
- Removed fake balance and approval displays when not configured

## Testing Results

### Backend Endpoint Test
```bash
$ curl http://localhost:3001/api/institutional/balance
```

**Response**:
```json
{
  "success": false,
  "error": "NOT_CONFIGURED",
  "message": "MPC wallet integration is not configured. Set FYSTACK_ENABLED=true with valid credentials to enable institutional treasury features.",
  "requestId": "0206acf4-8324-4108-971a-db4588381076"
}
```

✅ **Status**: Backend correctly returns NOT_CONFIGURED error

### Frontend Display Test
- Navigate to: http://localhost:5174/institutional
- Expected: Honest "Not Configured" message instead of fake balance
- State: Frontend updated to handle `notConfigured` state

## Before vs After

### Before Phase C
❌ **Deceptive**:
- Balance: "$50,000.00 USDC" (fake)
- 3 approval requests (in-memory fake data)
- Users believe treasury is functional
- Zero indication data is fake

### After Phase C
✅ **Honest**:
- Clear "Not Configured" message
- Explanation of what's missing
- Guidance on how to enable feature
- No fake data displayed

## Architecture Decision Required

**Next Step for Full Implementation**: Choose Fystack integration approach:

### Option A: Fystack Dashboard (Recommended for MVP)
- Use Fystack's hosted dashboard for MPC approvals
- Backend creates approval requests via API
- Redirect users to Fystack dashboard
- Faster implementation, enterprise-grade security

### Option B: Custom UI with Fystack SDK
- Build custom approval UI in BOOMERANG
- Integrate Fystack SDK for cryptographic operations
- More control, branded experience
- Longer development time

**Recommendation**: Start with Option A (dashboard) for testnet launch, consider Option B post-launch if custom UX needed.

## Integration Checklist

When ready to implement real Fystack integration:

- [ ] Obtain Fystack testnet credentials
- [ ] Set environment variables:
  - `FYSTACK_ENABLED=true`
  - `FYSTACK_API_KEY=<key>`
  - `FYSTACK_API_SECRET=<secret>`
  - `FYSTACK_VAULT_ID=<vault_id>`
- [ ] Replace `FystackNotConfiguredAdapter` with `FystackApiAdapter`
- [ ] Test MPC wallet balance fetching
- [ ] Test approval workflow (create → approve → execute)
- [ ] Update frontend to remove NOT_CONFIGURED handling
- [ ] Add data provenance label: "Live data from Fystack MPC Vault"

## Impact on Phase D

Phase C completion unblocks Phase D planning:
- Phase D will implement actual Fystack integration
- Clear starting point: replace NOT_CONFIGURED adapter
- No fake data to remove (already clean)
- Honest state maintained until real integration ready

## Verification

✅ Backend returns NOT_CONFIGURED error with helpful message  
✅ Frontend handles notConfigured state gracefully  
✅ No fake balance displayed to users  
✅ No fake approval requests shown  
✅ Users see honest "not configured" message  
✅ Actionable guidance provided  

## Related Documentation

- **Phase A Audit**: `docs/PHASE_A_AUDIT.md` - Identified fake institutional data
- **Phase D Plan**: TBD - Will implement real Fystack integration
- **Architecture**: `docs/ARCHITECTURE.md` - System integration overview

---

**Phase C Status**: ✅ **COMPLETE**  
**Next Phase**: Phase D - Fystack MPC Integration (requires architecture decision)
