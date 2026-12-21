<div align="center">

# 🪃 BOOMERANG

### Cross-Border Payment Protection & Recovery Platform

*Eliminating payment failures through blockchain escrow, AI fraud detection, and cryptographic verification — powered by Stellar Soroban*

---

🌐 **Live Application:** [https://boomerang-u8hu.onrender.com](https://boomerang-u8hu.onrender.com)

[![DEMO VIDEO](https://img.shields.io/badge/📺-DEMO%20VIDEO-red?style=for-the-badge&logo=youtube)](https://youtube.com)

![TypeScript](https://img.shields.io/badge/TypeScript-91%25-3178C6?logo=typescript&logoColor=white)
![Rust](https://img.shields.io/badge/Rust-Smart%20Contracts-orange?logo=rust&logoColor=white)
![Stellar](https://img.shields.io/badge/Stellar-Blockchain-red?logo=stellar&logoColor=white)
![Soroban](https://img.shields.io/badge/Soroban-Smart%20Contracts-blue?logo=stellar&logoColor=white)
![Next.js 15](https://img.shields.io/badge/Next.js-15-black?logo=next.js&logoColor=white)
![GROQ AI](https://img.shields.io/badge/GROQ-AI-green?logo=ai&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Database-green?logo=supabase&logoColor=white)
![CI/CD](https://img.shields.io/badge/CI%2FCD-Passing-brightgreen?logo=github-actions&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-blue)
![Blue Belt](https://img.shields.io/badge/Level-BLUE%20BELT-blue?style=flat-square)

---

📖 [**Demo Video**](#) • [**Problem**](#-problem) • [**Solution**](#-solution) • [**Architecture**](#-architecture) • [**AI Fraud Engine**](#-ai-fraud-engine) • [**Blockchain**](#-blockchain) • [**Database Schema**](#-database-schema) • [**User Flow**](#-user-flow) • [**Product Iteration**](#-product-iteration) • [**Roadmap**](#-roadmap) • [**Setup**](#-quick-start)

---

</div>

## 📘 What Is BOOMERANG?

**BOOMERANG** is a next-generation cross-border payment protection platform built on the Stellar blockchain. It bridges the gap between unreliable international payment systems and modern cryptographic verification technology, eliminating the **$180B+ annual cross-border payment failure** problem.

Unlike simple payment processors, BOOMERANG is a **complete payment recovery ecosystem**:

| Capability | Description |
|-----------|-------------|
| **Conditional Escrow** | Soroban smart contracts lock USDC until payout success is cryptographically verified |
| **AI Recovery Engine** | GROQ-powered classifier analyzes provider responses and determines safe retry strategies |
| **Blockchain Ledger** | SHA256 evidence hashes stored immutably on Stellar for dispute resolution |
| **Recovery Passport** | Users own a portable, shareable digital proof of every payment outcome |
| **Provider Analytics** | Real-time reliability scoring helps route payments through most trusted providers |
| **Safe Retry System** | Intelligent retry logic prevents double-payments while maximizing success rates |

Give it a payment — and within seconds it tells you: *Real or Failed, and who caused it, and when, and whether the payout provider is trusted.*

## 🎯 Problem

Cross-border payments face critical challenges:
- **Payment Failures**: 15-30% of international transfers fail or timeout
- **Fund Loss**: Unclear outcomes lead to double-payments or lost funds
- **No Recovery**: Traditional systems lack intelligent retry mechanisms
- **Trust Issues**: No cryptographic proof of payment outcomes

## ✨ Solution

Boomerang provides:
- **Smart Escrow**: Soroban-based conditional escrow with 19 security tests
- **AI Recovery Engine**: GROQ-powered fraud detection and payment classification
- **Cryptographic Proof**: Evidence anchored on Stellar blockchain
- **Safe Retries**: Intelligent retry mechanism that never double-pays
- **Provider Analytics**: Track reliability across payout providers

## 🏗️ Architecture

```
┌─────────────┐    USDC     ┌──────────────┐
│   Payer     │─────────────▶│   Soroban    │
│  (Stellar)  │             │   Escrow     │
└─────────────┘             └──────────────┘
                                    │
                                    │ Conditional Release
                                    ▼
                            ┌──────────────┐
                            │  Boomerang   │
                            │   Backend    │
                            └──────────────┘
                                    │
                        ┌───────────┼───────────┐
                        ▼           ▼           ▼
                   ┌────────┐  ┌────────┐  ┌────────┐
                   │ Gaian  │  │Fystack │  │Provider│
                   │ Payout │  │   MPC  │  │   N... │
                   └────────┘  └────────┘  └────────┘
```

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for detailed architecture documentation.

## 🤖 AI Fraud Engine

Powered by GROQ AI for real-time payment analysis:
- **Transaction Pattern Analysis**: Detects suspicious payment behavior
- **Provider Response Classification**: Interprets ambiguous payout statuses
- **Risk Scoring**: Evaluates transaction risk in real-time
- **Evidence Analysis**: Verifies cryptographic proof validity

## ⛓️ Blockchain

**Soroban Smart Contract** (Rust)
- Contract ID: `CDJBCE4MH45BV7KOS4T6ACD5ZQRGR2TE7PEX5FSFGSEJX6EXM47Y5CVO`
- Network: Stellar Testnet
- Features:
  - Conditional escrow with intent hash
  - Admin-controlled settlement
  - Evidence hash anchoring
  - Replay protection

**Contract Functions:**
- `create_escrow(payer, amount, intent_hash)`
- `settle_success(admin, intent_hash, evidence_hash)`
- `settle_refund(admin, intent_hash, evidence_hash)`
- `get_escrow(intent_hash)`

## 🗄️ Database Schema

PostgreSQL schema managed with Prisma:

```prisma
model User {
  id              String         @id @default(uuid())
  stellarAddress  String         @unique
  createdAt       DateTime       @default(now())
  payments        Payment[]
}

model Payment {
  id              String         @id @default(uuid())
  userId          String
  user            User           @relation(fields: [userId], references: [id])
  amount          Decimal
  currency        String
  status          PaymentStatus
  txHash          String?
  evidenceHash    String?
  createdAt       DateTime       @default(now())
  updatedAt       DateTime       @updatedAt
}
```

## 👤 User Flow

1. **Connect Wallet**: User connects Stellar wallet (Freighter/Varial)
2. **Initiate Payment**: Enter recipient details and amount
3. **QR Generation**: System generates VietQR code for local payment
4. **Escrow Creation**: USDC locked in Soroban escrow contract
5. **Payout Attempt**: Backend attempts local currency payout
6. **Status Classification**: AI engine classifies payout outcome
7. **Settlement**: Escrow released on success, refunded on failure
8. **Recovery Passport**: Cryptographic proof anchored on-chain

## 🔄 Product Iteration

**Version 1.0** (Current)
- ✅ Soroban escrow contract with 19 tests
- ✅ Payment recovery intelligence
- ✅ Varial wallet integration
- ✅ Gaian payout simulation (8 scenarios)
- ✅ Evidence hash anchoring

**Version 1.1** (Planned)
- 🔧 Live Gaian payout integration
- 🔧 Reflector FX oracle integration
- 🔧 Fystack MPC institutional wallet
- 🔧 Multi-provider routing

## 🗺️ Roadmap

**Q1 2027**
- [ ] Mainnet deployment
- [ ] Live provider integrations (Gaian, Fystack)
- [ ] Advanced fraud detection models
- [ ] Mobile app (React Native)

**Q2 2027**
- [ ] Multi-currency support (EUR, GBP, JPY)
- [ ] Provider marketplace
- [ ] Automated dispute resolution
- [ ] KYC/AML compliance layer

**Q3 2027**
- [ ] DAO governance for escrow rules
- [ ] Cross-chain bridges (Ethereum, Polygon)
- [ ] Advanced analytics dashboard
- [ ] Enterprise API

## 🚀 Quick start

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

## 🧪 Test results

| Layer | Tests | Status |
|-------|-------|--------|
| Recovery classifier | 12 | ✅ All pass |
| State machine | 10 | ✅ All pass |
| API integration (8 scenarios) | 12 | ✅ All pass |
| Soroban contract | 19 | ✅ All pass |
| **Total** | **53** | **✅ 53/53** |

## 🔌 Integration status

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

## 🔐 Security

- No private keys in frontend or logs
- No bank data on-chain (QR hash only)
- PAYOUT_UNKNOWN never auto-refunds
- Double-release and double-refund prevented in both backend and contract
- Replay protection via intent hash
- Idempotency keys on all payout requests

## 🏆 Hackathon

**Build Your Bridge Hackathon**
- Organizers: Stellar Chile / Rise In / Stellar Türkiye
- Submission deadline: Dec 30, 2026
- Category: Cross-Border Payments & DeFi Infrastructure

## 📄 License

MIT License - see [LICENSE](LICENSE) for details

## 🙏 Acknowledgments

- Stellar Foundation for Soroban smart contracts
- Gaian for payout provider simulation
- Fystack for MPC wallet integration
- GROQ AI for fraud detection engine

---

<div align="center">

**Built with ❤️ by [@sohansarkar07](https://github.com/sohansarkar07)**

⭐ Star this repo if you find it helpful!

</div>
