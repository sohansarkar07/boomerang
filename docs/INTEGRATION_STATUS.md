# BOOMERANG — Integration Status

_Last updated: Phase 0 (initial assessment)_

## External APIs

### Gaian Network
- **SDK**: `@gaian-network/sdk` (npm, TypeScript, MIT) — available, documented
- **API version**: v2, HMAC-SHA256 signed requests
- **Sandbox base URL**: `https://sandbox.gaian.network`
- **Supported chains**: Ethereum, Optimism, BSC, Polygon, Base, Arbitrum, Solana — **Stellar is NOT listed**
- **VietQR**: Supported via `parseQr` + `quote` / `quotePrefund`
- **Prefunded flow**: Available — `quotePrefund` → `placePrefundedOrder` → poll `getOrderStatus`
- **Standard flow**: Requires signing an on-chain transaction; Stellar not in the chain enum
- **Status semantics**: `completed` (10), `failed` (20), `cancelled` (21), `expired` (22), `unknown` (99)
- **Credential source**: Client Admin Portal (API key + secret) — credentials required
- **Webhook**: Not documented in the public SDK; polling is the confirmed path
- **CRITICAL GAP**: Gaian's SDK chain enum does not include Stellar. The standard flow (which returns an `encodedTransaction`) targets EVM/Solana chains. The **prefunded flow** (`quotePrefund` / `placePrefundedOrder`) does not require an on-chain step and settles from tenant balance — this is the **only viable flow for Stellar USDC integration**. Escrow reimbursement arrangement must be confirmed with Gaian before making production claims.

### Reflector Oracle
- **Contract library**: `@reflector/contract-client` (npm) — `PulseClient` for free 5-min feeds
- **Testnet Pulse contract**: `CCYOZJCOPG34LLQQ7N24YXBM7LL62R7ONMZ3G6WZAAYPB5OYKOMJRN63`
- **Asset support**: BTC, BRL confirmed as `Other` symbols; USDC/VND pair availability must be verified at runtime
- **Feed staleness**: Returns `undefined` on stale/unavailable — must never treat as 0
- **Integration status**: SDK available; actual USDC/VND feed must be confirmed before enabling FX protection
- **Planned phase**: Phase 10 (after core payment lifecycle)

### Fystack
- **SDK**: `@fystack/sdk` (npm, TypeScript)
- **Stellar support**: `fystack/stellar-wallet` repo exists (MPC, testnet only, unaudited)
- **Sandbox host**: `api.enterprise-sandbox.fystack.io`
- **Capabilities**: MPC wallet creation, threshold signing, withdrawal approval policies, cosigners
- **Credential source**: Fystack API key + secret — credentials required
- **Integration status**: SDK available; Stellar wallet is experimental/unaudited; no production claims
- **Planned phase**: Phase 11 (institutional mode)

### Stellar / Soroban
- **Testnet RPC**: `https://soroban-testnet.stellar.org`
- **Horizon testnet**: `https://horizon-testnet.stellar.org`
- **Network passphrase**: `Test SDF Network ; September 2015`
- **USDC issuer (testnet)**: `GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5`
- **SDK**: `@stellar/stellar-sdk` (npm)
- **Friendbot**: Available for testnet account funding
- **Status**: Well-documented; full integration feasible

## Tooling

| Tool | Version | Status |
|------|---------|--------|
| Node.js | 24.19.0 | ✅ Available |
| npm | 11.17.0 | ✅ Available |
| pnpm | 12.16.1 | ✅ Available |
| Rust / cargo | — | ❌ Not installed |
| Docker | 29.9.3 | ✅ Installed (daemon offline) |
| PostgreSQL | — | ❌ Not installed locally |
| Git | 2.55.0 | ✅ Available |

**Blockers**:
1. Rust is not installed — required for Soroban contract compilation. Must be installed before Phase 3.
2. Docker daemon is offline — required for PostgreSQL in development. Alternative: use `pg` with a remote DB or SQLite for development.
3. No Gaian API credentials yet — prefunded flow testing will use a deterministic sandbox simulator until credentials are available.
4. No Fystack credentials yet — institutional mode will use a local demo adapter.

## Credential Requirements

```
GAIAN_API_KEY=
GAIAN_API_SECRET=
STELLAR_NETWORK=testnet
STELLAR_RPC_URL=https://soroban-testnet.stellar.org
STELLAR_HORIZON_URL=https://horizon-testnet.stellar.org
ESCROW_CONTRACT_ID=        # set after contract deployment
VERIFIER_SECRET_KEY=       # backend signing key for attestations
REFLECTOR_CONTRACT_ID=CCYOZJCOPG34LLQQ7N24YXBM7LL62R7ONMZ3G6WZAAYPB5OYKOMJRN63
REFLECTOR_PUBLIC_KEY=      # any valid G... address for simulation
FYSTACK_API_KEY=
FYSTACK_API_SECRET=
FYSTACK_WORKSPACE_ID=
DATABASE_URL=postgresql://...
```

## Simulation Boundaries

The following will use clearly labelled deterministic simulators until real credentials are obtained:

- Gaian payout execution (`GaianSandboxAdapter` — returns scripted status sequences)
- Fystack institutional approval (`FystackDemoAdapter`)
- Reflector FX comparison (falls back gracefully if feed unavailable)

All simulated interactions are labelled `[SIMULATED]` in the UI and in API responses.
