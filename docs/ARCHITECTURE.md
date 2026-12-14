# BOOMERANG — Architecture

## Overview

Boomerang is a payment protection layer that sits between a USDC payer on Stellar
and an external local-currency payout provider (Gaian Network). Its core innovation
is the Payment Recovery Engine — a deterministic system that classifies every payment
outcome and enforces safe fund handling regardless of what the provider reports.

## System Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│  Payer (browser)                                                │
│  ┌────────────────────────────────────────────────────────────┐ │
│  │  React / Vite frontend                                     │ │
│  │  - VietQR scan / upload                                   │ │
│  │  - Quote confirmation                                     │ │
│  │  - Wallet signing (Freighter / Stellar wallet)            │ │
│  │  - Payment timeline                                       │ │
│  │  - Recovery Passport                                      │ │
│  └────────────────────┬───────────────────────────────────────┘ │
└───────────────────────│─────────────────────────────────────────┘
                        │ REST API
┌───────────────────────▼─────────────────────────────────────────┐
│  Node.js / Express API (apps/api)                               │
│                                                                  │
│  PaymentService ──▶ StateMachine ──▶ DB (PostgreSQL / Prisma)  │
│       │                                                          │
│       ├──▶ GaianProvider (interface)                            │
│       │        ├── GaianLiveAdapter (live API)                  │
│       │        └── GaianSandboxAdapter (simulator)              │
│       │                                                          │
│       ├──▶ RecoveryEngine (classifier)                          │
│       │        └── classifyProviderOutcome() — deterministic    │
│       │                                                          │
│       └──▶ StellarService                                       │
│                └── Builds escrow deposit/release XDR txs       │
└───────────────────────┬─────────────────────────────────────────┘
                        │ Soroban RPC
┌───────────────────────▼─────────────────────────────────────────┐
│  Soroban Escrow Contract (contracts/escrow)                     │
│                                                                  │
│  - Locks USDC per payment intent                                │
│  - Accepts authorised settlement attestations only             │
│  - Releases to provider reimbursement address (success)        │
│  - Returns to payer (verified failure)                         │
│  - Rejects: double-release, double-refund, replay, bad signer │
└─────────────────────────────────────────────────────────────────┘
                        │
         ┌──────────────┴──────────────┐
         ▼                             ▼
┌────────────────┐           ┌──────────────────────┐
│  Gaian Network │           │  Reflector Oracle    │
│  (payout)      │           │  (FX reference rate) │
└────────────────┘           └──────────────────────┘
```

## Package Structure

```
boomerang/
  apps/
    web/              React + Vite + Tailwind frontend
    api/              Express + Prisma backend
  packages/
    shared/           Shared TypeScript types (payment states, API shapes)
    recovery-engine/  State machine + recovery classifier (pure, testable)
    gaian/            GaianProvider interface + live/sandbox adapters
    stellar/          Stellar/Soroban helpers (USDC asset, tx building)
    evidence/         Evidence hash generation + passport utilities
  contracts/
    escrow/           Soroban escrow contract (Rust)
  prisma/             Database schema
```

## Payment State Machine

```
CREATED → QUOTED → ESCROWED → PAYOUT_PROCESSING
                                    │
              ┌─────────────────────┼─────────────────────┐
              ▼                     ▼                     ▼
        PAYOUT_SUCCESS       PAYOUT_FAILED         PAYOUT_UNKNOWN
              │                     │                     │
              ▼              ┌──────┴──────┐              │  (never auto-refunds)
           COMPLETED    REFUND_AVAILABLE  RETRY_PENDING   UNDER_REVIEW
                              │                │               │
                           REFUNDED    PAYOUT_PROCESSING    (manual)
```

Invalid transitions are rejected by both the backend state machine
and the Soroban contract. The contract enforces the final terminal state.

## Trust Model

| What          | Who enforces it                     |
|---------------|-------------------------------------|
| Payout status | Gaian API (backend polls directly)  |
| Attestation   | Backend verifier signs with VERIFIER_SECRET_KEY |
| Fund release  | Soroban contract (checks signer + state) |
| Fund refund   | Soroban contract (checks state = PAYOUT_FAILED) |
| Evidence hash | SHA-256 of canonical JSON bundle    |
| On-chain anchor | Stellar transaction with evidence hash in memo |

**What the hash does NOT prove**: receipt by the beneficiary bank.
This is stated explicitly in the Recovery Passport.

## Gaian Integration Notes

Gaian v2 SDK chain enum does not include Stellar. We use the **prefunded flow**:
- `quotePrefund` — quote against tenant USDC balance
- `placePrefundedOrder` — initiate payout from tenant balance
- Poll `getOrderStatus` — no on-chain Gaian step

The Soroban escrow is entirely independent of Gaian's settlement flow.
Escrow reimbursement arrangement must be confirmed with Gaian before production.

## Security Properties

- Private keys never leave the backend (VERIFIER_SECRET_KEY in env only)
- No sensitive bank data stored on-chain
- Duplicate webhook detection via DuplicateWebhookLog table
- Idempotency keys on all payout requests
- State machine rejects duplicate releases and refunds
- Soroban contract independently enforces terminal state rules
- Unknown outcomes never auto-refund
