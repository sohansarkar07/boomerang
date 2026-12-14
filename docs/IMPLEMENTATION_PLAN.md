# BOOMERANG — Implementation Plan

## Status Key
- ✅ Complete and tested
- 🔧 Implemented, not yet tested end-to-end
- 🏗️ Scaffolded / in progress
- ⬜ Not started
- 🚫 Blocked (see notes)

---

## Phase 0 — Inspection, Architecture, API Verification ✅
- ✅ Workspace inspected (clean slate)
- ✅ Tooling verified: Node 24, pnpm 12, Docker available
- ✅ Rust NOT installed — Soroban contract blocked until installed
- ✅ Gaian SDK discovered: `@gaian-network/sdk` — prefunded flow confirmed
- ✅ Reflector SDK discovered: `@reflector/contract-client` — PulseClient
- ✅ Fystack SDK discovered: `@fystack/sdk` — Stellar wallet experimental
- ✅ Stellar testnet USDC issuer: `GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5`
- ✅ docs/ARCHITECTURE.md written
- ✅ docs/IMPLEMENTATION_PLAN.md written
- ✅ docs/INTEGRATION_STATUS.md written

## Phase 1 — Monorepo, Schema, Shared Types ✅
- ✅ pnpm workspace configured
- ✅ packages/shared — PaymentState, RecoveryTypes, payment types, API types
- ✅ prisma/schema.prisma — full payment lifecycle schema
- ✅ packages/recovery-engine scaffold
- ✅ packages/gaian scaffold
- ✅ packages/stellar scaffold
- ✅ packages/evidence scaffold
- ✅ apps/api scaffold
- ✅ apps/web scaffold
- ✅ Dependencies installed

## Phase 2 — Payment State Machine + Recovery Engine ✅
- ✅ State machine (applyTransition, validateTransition) — 10 tests pass
- ✅ Recovery classifier (classifyProviderOutcome) — 12 tests pass
- ✅ All 22 tests pass
- ✅ PAYOUT_UNKNOWN never auto-refunds (tested)
- ✅ Terminal state blocks further transitions (tested)
- ✅ Double-release, double-refund prevented (tested)
- ✅ Unconfirmed order = UNKNOWN_OUTCOME (tested)
- ✅ 3+ consecutive timeouts = UNKNOWN_OUTCOME (tested)

## Phase 3 — Soroban Escrow Contract ✅
- ✅ Rust 1.100 installed
- ✅ MSVC Build Tools + Windows SDK 10.0.26100 installed
- ✅ Contract: initialize_verifier
- ✅ Contract: create_escrow (with replay protection)
- ✅ Contract: settle_success (verifier-only, AlreadySettled guard)
- ✅ Contract: settle_refund (verifier-only, AlreadySettled guard)
- ✅ Contract: rotate_verifier (admin-only)
- ✅ Contract tests: 19/19 pass
  - double-release rejected ✅
  - double-refund rejected ✅
  - release-after-refund rejected ✅
  - refund-after-release rejected ✅
  - unauthorized verifier rejected ✅
  - non-admin rotation rejected ✅
  - duplicate intent hash rejected ✅
  - nonexistent escrow rejected ✅
  - exact amount returned on refund ✅
  - evidence hash stored ✅
- ✅ WASM binary built (25.9 KB)
- 🔧 Deployment: stellar CLI compiling (large binary — may take 15+ min on first run)

## Phase 4 — Stellar Testnet + USDC Integration 🏗️
- ✅ packages/stellar — USDC issuer, testnet config
- ⬜ Escrow deposit transaction builder
- ⬜ Freighter wallet integration
- ⬜ Testnet USDC trustline setup
- ⬜ Friendbot funding

## Phase 5 — Gaian Sandbox Adapter ✅ / 🔧
- ✅ GaianProvider interface
- ✅ GaianSandboxAdapter — all 8 scenarios (success, bank_rejected, invalid_account, timeout, unknown, compliance, delayed)
- ✅ GaianLiveAdapter — wraps @gaian-network/sdk (untested, needs credentials)
- ✅ createGaianProvider() factory
- 🔧 Live adapter: requires GAIAN_API_KEY + GAIAN_API_SECRET

## Phase 6 — Backend Verification + Settlement Attestation 🏗️
- ✅ PaymentService — full payment lifecycle orchestration
- ✅ All routes: parse-qr, quote, create, confirm, check, refund
- ✅ Error handling, request IDs, rate limiting
- ⬜ Backend signing of settlement attestations
- ⬜ Soroban contract calls from backend (blocked on Phase 3)

## Phase 7 — Frontend ✅
- ✅ Design system (Tailwind — matches reference images)
- ✅ Off-white monochrome aesthetic, pill buttons, card components
- ✅ LandingPage
- ✅ DashboardPage (stats, payment list, balance card)
- ✅ PayPage (3-step: scan → quote → confirm)
- ✅ PaymentDetailPage (status, timeline, actions)
- ✅ DemoPage (8 adversarial scenarios, all labelled SIMULATED)
- ✅ PassportPage (evidence hash, verification)
- ✅ AnalyticsPage
- ⬜ Wallet connection (Freighter)

## Phase 8 — Safe Refund, Unknown Outcome, Retry ⬜
- ⬜ Safe retry service
- ⬜ Retry prevents concurrent payout attempts
- ⬜ Retry reuses same escrow balance
- ⬜ Unknown outcome investigation workflow

## Phase 9 — Recovery Passport 🏗️
- ✅ Passport API endpoint (evidence bundle, hash computation)
- ✅ PassportPage (hash display, verification, download)
- ⬜ Stellar evidence anchoring (tx with evidence hash in memo)
- ⬜ Hash stored on payment record after anchoring

## Phase 10 — Reflector FX Protection ⬜
- ⬜ PulseClient integration
- ⬜ USDC/VND feed availability check
- ⬜ Spread calculation
- ⬜ Gate: block if oracle stale or spread > configured max

## Phase 11 — Fystack Institutional Mode ⬜
- ⬜ FystackDemoAdapter (local demo mode)
- ⬜ Approval threshold configuration
- ⬜ Manager approval workflow
- ⬜ Audit log display

## Phase 12 — Security, Testing, Demo Prep ⬜
- ⬜ Integration tests (Supertest)
- ⬜ Duplicate webhook test
- ⬜ Replay attack test
- ⬜ Race condition test
- ⬜ Demo script rehearsal

---

## Blockers

| Blocker | Impact | Resolution |
|---------|--------|------------|
| Rust not installed | Phase 3 (Soroban contract) | Install Rust + Stellar CLI |
| No Gaian API credentials | Live payout flow | Obtain from Gaian portal |
| Docker daemon offline | Local PostgreSQL | Use remote DB or SQLite for dev |
| No Fystack credentials | Phase 11 | Obtain from Fystack |

## What is simulated vs real (current state)

| Feature | Status |
|---------|--------|
| QR parsing | Simulated (sandbox adapter) |
| Quote generation | Simulated (sandbox adapter) |
| Payout initiation | Simulated (sandbox adapter) |
| Status polling | Simulated (deterministic sequences) |
| Recovery classification | Real — deterministic engine |
| State machine | Real — enforced server-side |
| Evidence hash | Real — SHA-256 |
| Stellar transactions | Stubbed — no live wallet yet |
| Soroban contract | Not yet compiled |
| Reflector FX | Disabled |
| Fystack | Not integrated |
