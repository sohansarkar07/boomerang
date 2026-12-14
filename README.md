# BOOMERANG

> Pay globally. Recover intelligently. Prove every outcome.

Cross-border payment protection and intelligent payment recovery infrastructure built on Stellar and Soroban.

## What it does

Boomerang sits between a USDC payer on Stellar and an external local-currency payout provider. When a payout fails, times out, or returns an ambiguous status, Boomerang classifies the outcome, keeps funds protected, and enables safe recovery — without ever auto-refunding on an unknown outcome.

**Core engines:**
1. QR-to-USDC Payment Engine (VietQR → USDC quote → Soroban escrow)
2. Conditional Escrow Engine (Soroban contract, 19 security tests pass)
3. Payment Recovery Intelligence (deterministic classifier, 22 TypeScript tests pass)
4. Safe Retry Engine
5. Payment Recovery Passport (evidence hash + Stellar anchor)
6. Provider Reliability Intelligence

## Hackathon

Build Your Bridge Hackathon (Stellar Chile / Rise In / Stellar Türkiye)
Submission deadline: Dec 30, 2026

## Test results

| Layer | Tests | Status |
|-------|-------|--------|
| Recovery classifier | 12 | ✅ All pass |
| State machine | 10 | ✅ All pass |
| API integration (8 scenarios) | 12 | ✅ All pass |
| Soroban contract | 19 | ✅ All pass |
| **Total** | **53** | **✅ 53/53** |

## Quick start

### Prerequisites

- Node.js 18+
- pnpm 12+
- Rust (stable, 1.100+)
- PostgreSQL (or Docker)
- Stellar testnet account + USDC
- **[Varial wallet extension](https://varialwallet.com)** (for wallet connection)

### Setup

```bash
cp .env.example .env
# Fill in required values (see .env.example)

pnpm install
```

### Database

```bash
# With Docker:
docker run -d --name boomerang-db -e POSTGRES_PASSWORD=boomerang -e POSTGRES_DB=boomerang -p 5432:5432 postgres:16

# Then:
pnpm db:generate  # Generate Prisma client
pnpm db:push      # Push schema to database
```

### Run

```bash
# Terminal 1 — API (requires DATABASE_URL)
cd apps/api && pnpm dev

# Terminal 2 — Frontend
cd apps/web && pnpm dev
```

Open http://localhost:5173

**Note:** Frontend wallet connection works without the backend. API is only needed for payment processing.

### Contract

```bash
# Tests (Rust 1.100 + MSVC required on Windows)
scripts\run-contract-tests.bat

# Build WASM
scripts\build-contract.bat

# Deploy (requires stellar CLI)
scripts\deploy-contract.bat
```

## Integration status

| Integration | Status |
|-------------|--------|
| **Varial wallet connection** | ✅ **Fixed** — `isConnected()` vs `requestAccess()` corrected |
| Gaian payout (sandbox) | ✅ Simulated — 8 deterministic scenarios |
| Gaian payout (live) | 🔧 Adapter ready — needs `GAIAN_API_KEY` |
| Soroban escrow contract | ✅ Built + 19 tests pass |
| Stellar testnet | 🔧 Client ready — needs `ESCROW_CONTRACT_ID` |
| Reflector FX oracle | 🔧 Adapter ready — enabled via `REFLECTOR_ENABLED=true` |
| Fystack institutional | 🔧 Demo adapter active — needs `FYSTACK_API_KEY` |

**Wallet fix details:** See [`VARIAL_WALLET_FIX.md`](./VARIAL_WALLET_FIX.md) for full explanation + test instructions.

## Architecture

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)

## Implementation status

See [docs/IMPLEMENTATION_PLAN.md](docs/IMPLEMENTATION_PLAN.md)

## Security

- No private keys in frontend or logs
- No bank data on-chain (QR hash only)
- PAYOUT_UNKNOWN never auto-refunds
- Double-release and double-refund prevented in both backend and contract
- Replay protection via intent hash
- Idempotency keys on all payout requests
