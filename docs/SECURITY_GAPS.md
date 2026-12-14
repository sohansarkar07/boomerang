# Security Gaps & Mitigation Plan

**Document Version**: 1.0  
**Last Updated**: 2024-01-XX  
**Risk Assessment**: Phase 1 testnet deployment

---

## Executive Summary

Boomerang's current implementation is **secure for testnet** but has 6 critical gaps that must be addressed before mainnet deployment.

**Risk Categories**:
- 🔴 **CRITICAL**: Exploitable on mainnet, can result in fund loss
- 🟠 **HIGH**: Can cause service disruption or partial fund lock
- 🟡 **MEDIUM**: Operational risk, can be exploited with coordination
- 🟢 **LOW**: Minor vulnerability, requires privileged access

**Current Status**: 2 CRITICAL, 3 HIGH, 4 MEDIUM, 2 LOW

---

## Critical Gaps (Mainnet Blockers)

### 🔴 C-1: No On-Chain Timeout Enforcement

**Risk**: If verifier goes offline permanently, user funds are locked in escrow forever with no recovery mechanism.

**Current Implementation**:
```rust
// contracts/escrow/src/lib.rs
pub fn create_escrow(env: Env, payer: Address, amount: i128, intent_hash: BytesN<32>) {
    // Stores escrow with no expiry timestamp
    env.storage().instance().set(&DataKey::Escrow(intent_hash.clone()), &escrow);
}
```

**Attack Scenario**:
1. User deposits 10,000 USDC into escrow
2. Verifier server crashes permanently (AWS region outage, company bankrupt, etc.)
3. Payout fails, but refund requires verifier signature
4. User has no way to claim their funds — **permanent loss**

**Impact**: 🔴 **CRITICAL** — Total fund loss for all in-flight payments if verifier fails

**Mitigation** (Phase 2 priority):

Add on-chain timeout:
```rust
pub struct Escrow {
    payer: Address,
    amount: i128,
    state: EscrowState,
    intent_hash: BytesN<32>,
    created_at: u64,
    max_escrow_ttl: u64, // NEW: Unix timestamp for timeout
    evidence_hash: Option<BytesN<32>>,
}

pub fn create_escrow(env: Env, payer: Address, amount: i128, intent_hash: BytesN<32>) {
    let now = env.ledger().timestamp();
    let max_ttl = now + (7 * 24 * 60 * 60); // 7 days
    
    let escrow = Escrow {
        payer: payer.clone(),
        amount,
        state: EscrowState::Active,
        intent_hash: intent_hash.clone(),
        created_at: now,
        max_escrow_ttl: max_ttl, // NEW
        evidence_hash: None,
    };
    // ...
}

// NEW FUNCTION: User can claim timeout refund after TTL expires
pub fn claim_timeout_refund(env: Env, payer: Address, intent_hash: BytesN<32>) -> Result<(), ContractError> {
    let escrow: Escrow = env.storage().instance().get(&DataKey::Escrow(intent_hash.clone()))
        .ok_or(ContractError::EscrowNotFound)?;
    
    // Only original payer can claim
    payer.require_auth();
    if escrow.payer != payer {
        return Err(ContractError::Unauthorized);
    }
    
    // Only after timeout
    let now = env.ledger().timestamp();
    if now < escrow.max_escrow_ttl {
        return Err(ContractError::TimeoutNotReached);
    }
    
    // Only if still active (not already settled)
    if escrow.state != EscrowState::Active {
        return Err(ContractError::InvalidState);
    }
    
    // Refund to payer
    let usdc_token: Address = env.storage().instance().get(&DataKey::USDCToken).unwrap();
    let client = token::Client::new(&env, &usdc_token);
    client.transfer(&env.current_contract_address(), &payer, &escrow.amount);
    
    // Mark as refunded
    escrow.state = EscrowState::Refunded;
    env.storage().instance().set(&DataKey::Escrow(intent_hash), &escrow);
    
    env.events().publish(("escrow", "timeout_refund"), (intent_hash, payer, escrow.amount));
    Ok(())
}
```

**Deployment Plan**:
1. Add timeout functions to contract
2. Redeploy to testnet
3. Test timeout scenarios (use 60-second timeout for testing)
4. Document timeout in user terms of service: "Refunds available after 7 days if payout unresolved"

---

### 🔴 C-2: Single-Point-of-Failure Verifier

**Risk**: Verifier keypair is a single secret key — if stolen, attacker can drain all escrows.

**Current Implementation**:
```bash
# .env (plaintext file)
VERIFIER_SECRET_KEY=SABC123... # Single key, full control over all settlements
```

**Attack Scenario**:
1. Attacker gains access to backend server (via RCE, compromised SSH, etc.)
2. Reads `VERIFIER_SECRET_KEY` from `.env` or memory
3. Calls `settle_refund` with fake evidence hashes on all active escrows
4. Funds sent to attacker-controlled wallets
5. **All in-flight escrows drained** (~100-1000 payments at scale)

**Impact**: 🔴 **CRITICAL** — Total loss of all escrowed funds

**Mitigation** (Phase 2 priority):

Implement **multi-signature verifier**:

```rust
// Contract: Require M-of-N signatures for settlement
pub struct Config {
    admin: Address,
    verifiers: Vec<Address>, // NEW: List of authorized verifiers
    required_sigs: u32,      // NEW: e.g., 2 for 2-of-3
    usdc_token: Address,
    reimburse_addr: Address,
}

pub fn settle_success(
    env: Env,
    verifiers: Vec<Address>, // Multiple verifiers sign
    intent_hash: BytesN<32>,
    evidence_hash: BytesN<32>,
) -> Result<(), ContractError> {
    let config: Config = env.storage().instance().get(&DataKey::Config).unwrap();
    
    // Verify all signers are authorized
    for verifier in &verifiers {
        verifier.require_auth();
        if !config.verifiers.contains(verifier) {
            return Err(ContractError::Unauthorized);
        }
    }
    
    // Require minimum signatures
    if verifiers.len() < config.required_sigs as usize {
        return Err(ContractError::InsufficientSignatures);
    }
    
    // ... rest of settlement logic
}
```

**Backend Implementation**:
```typescript
// Generate 3 verifier keypairs (different machines/regions)
const verifier1 = Keypair.fromSecret(process.env.VERIFIER1_SECRET);
const verifier2 = Keypair.fromSecret(process.env.VERIFIER2_SECRET);
const verifier3 = Keypair.fromSecret(process.env.VERIFIER3_SECRET);

// Require 2-of-3 signatures for settlement
async function settleSuccessMultisig(paymentId: string, evidenceHash: string) {
    const tx = buildSettlementTx(paymentId, evidenceHash);
    
    // Sign with 2 verifiers (threshold)
    tx.sign(verifier1);
    tx.sign(verifier2);
    
    // Submit to Stellar
    return await server.submitTransaction(tx);
}
```

**Deployment Plan**:
1. Generate 3 verifier keypairs on separate secure machines
2. Store keys in AWS Secrets Manager (encrypted at rest)
3. Update contract to support multi-sig
4. Test with 2-of-3 threshold on testnet
5. Document key rotation procedure

---

## High-Risk Gaps

### 🟠 H-1: No Rate Limiting on Escrow Creation

**Risk**: Attacker can spam contract with tiny escrow deposits, bloating storage and DOS-ing the contract.

**Current Implementation**: No limit on `create_escrow` calls per account.

**Attack Scenario**:
1. Attacker creates 10,000 escrows with 0.01 USDC each
2. Contract storage fills with escrow records
3. Legitimate users unable to create escrows (storage full)
4. OR: Contract storage rent costs skyrocket (mainnet)

**Impact**: 🟠 **HIGH** — Service disruption, storage bloat

**Mitigation**:

Add per-account rate limit:
```rust
pub fn create_escrow(env: Env, payer: Address, amount: i128, intent_hash: BytesN<32>) -> Result<(), ContractError> {
    payer.require_auth();
    
    // Minimum deposit: 1 USDC (prevents dust spam)
    if amount < 10_000_000 { // 1 USDC = 10^7 stroops
        return Err(ContractError::AmountTooSmall);
    }
    
    // Rate limit: Max 10 active escrows per payer
    let active_count = count_active_escrows(&env, &payer);
    if active_count >= 10 {
        return Err(ContractError::TooManyActiveEscrows);
    }
    
    // ... rest of logic
}
```

**Alternative**: Charge storage rent (refunded on settlement) to disincentivize spam.

---

### 🟠 H-2: No Dead-Letter Queue for Stuck Payments

**Risk**: Payments stuck in `PAYOUT_PROCESSING` for >7 days with no escalation path.

**Current Implementation**:
```typescript
// verification-poller.ts
// Polls every 15 seconds indefinitely — no escalation for long-stuck payments
```

**Attack Scenario**:
1. Gaian API goes down for 48 hours
2. 500 payments stuck in `PAYOUT_PROCESSING`
3. Poller keeps retrying every 15 seconds forever
4. No admin notification, no manual intervention trigger
5. Users see "processing..." for days — lose trust

**Impact**: 🟠 **HIGH** — Service disruption, reputation damage

**Mitigation**:

Add dead-letter queue with exponential backoff:
```typescript
async function checkSinglePayment(payment) {
    const ageHours = (Date.now() - payment.createdAt.getTime()) / (1000 * 60 * 60);
    
    // Exponential backoff after 1 hour
    if (ageHours > 1) {
        const backoffMinutes = Math.min(5, Math.pow(2, Math.floor(ageHours)));
        const lastChecked = payment.lastPolledAt;
        if (Date.now() - lastChecked < backoffMinutes * 60 * 1000) {
            return; // Skip this poll cycle
        }
    }
    
    // Escalate to dead-letter after 7 days
    if (ageHours > 168) { // 7 days
        await escalateToDeadLetter(payment.id);
        await notifyAdmin({
            type: 'STUCK_PAYMENT',
            paymentId: payment.id,
            ageHours,
            lastStatus: payment.providerStatusRaw,
        });
    }
    
    // ... poll provider
}
```

**Admin Dashboard**: Add "Stuck Payments" page with manual investigation tools.

---

### 🟠 H-3: No Provider API Rate Limiting

**Risk**: Verification poller can exhaust Gaian API quota, causing all payments to fail.

**Current Implementation**: Poller calls Gaian API every 15 seconds for every in-flight payment.

**Example**: 1000 in-flight payments = 4000 API calls/minute → exceeds typical 1000/min quota

**Impact**: 🟠 **HIGH** — All payments fail due to API ban

**Mitigation**:

Add API rate limiter:
```typescript
import { RateLimiter } from 'limiter';

const gaianLimiter = new RateLimiter({
    tokensPerInterval: 500,  // Max 500 calls
    interval: 'minute',       // per minute
});

async function checkSinglePayment(payment) {
    // Wait for rate limit token
    await gaianLimiter.removeTokens(1);
    
    const status = await gaian.getOrderStatus({ orderId: payment.providerOrderId });
    // ... rest of logic
}
```

**Alternative**: Batch status checks (if Gaian supports bulk queries).

---

## Medium-Risk Gaps

### 🟡 M-1: Evidence Hash Not Anchored Immutably

**Risk**: Backend could modify evidence bundle after settlement, invalidating audit trail.

**Current Implementation**:
```typescript
// Evidence bundle stored only in database (mutable)
await prisma.payment.update({
    where: { id },
    data: { evidenceHash },
});
```

**Mitigation**: Already implemented! `anchorEvidenceOnStellar()` writes hash to Stellar memo.

**Remaining issue**: Not all settlements call `anchorEvidenceOnStellar()` (optional in current code).

**Fix**: Make evidence anchoring mandatory:
```typescript
async function settleSuccess(paymentId, evidenceHash) {
    // 1. Submit settlement to Soroban contract
    const settleTxHash = await submitSuccessAttestation({ paymentId, evidenceHash });
    
    // 2. Anchor evidence hash on-chain (REQUIRED)
    const anchorTxHash = await anchorEvidenceOnStellar(evidenceHash);
    if (!anchorTxHash) {
        throw new Error('Evidence anchoring failed — settlement aborted');
    }
    
    // 3. Record both tx hashes
    await prisma.payment.update({
        where: { id: paymentId },
        data: { 
            finalTransactionHash: settleTxHash,
            stellarEvidenceTxHash: anchorTxHash, // NEW: required field
        },
    });
}
```

---

### 🟡 M-2: No HMAC Verification on Gaian Webhooks

**Risk**: Attacker can forge Gaian webhook callbacks, triggering false settlements.

**Current Implementation**: No webhook support yet (Phase 2).

**Future Risk**: If webhooks implemented without HMAC, attacker can POST to webhook endpoint:
```bash
curl -X POST http://boomerang.com/webhooks/gaian \
  -d '{"orderId": "xyz", "status": "completed", "txHash": "fake123"}'
```

**Mitigation** (for Phase 2 webhook implementation):
```typescript
import crypto from 'crypto';

function verifyGaianWebhook(req: Request): boolean {
    const signature = req.headers['x-gaian-signature'];
    const payload = JSON.stringify(req.body);
    
    const expectedSig = crypto.createHmac('sha256', process.env.GAIAN_WEBHOOK_SECRET!)
        .update(payload)
        .digest('hex');
    
    return crypto.timingSafeEqual(
        Buffer.from(signature),
        Buffer.from(expectedSig),
    );
}

app.post('/webhooks/gaian', (req, res) => {
    if (!verifyGaianWebhook(req)) {
        return res.status(401).json({ error: 'Invalid signature' });
    }
    // ... process webhook
});
```

---

### 🟡 M-3: Reflector Oracle Fail-Open Design

**Risk**: If Reflector returns fake data, payment proceeds with no protection.

**Current Implementation**:
```typescript
// reflector-service.ts
if (!result || stale) {
    return { available: false, note: 'Oracle unavailable — proceeding without FX protection' };
}
```

**Tradeoff**: Fail-open = better UX (payments don't block), worse security (no protection)

**Mitigation Options**:
1. **Hybrid approach**: Require oracle check for amounts >$500 (high-value gate)
2. **Multi-oracle**: Check 3 oracles (Reflector, Chainlink, Band Protocol) — proceed if 2/3 agree
3. **User consent**: Show warning: "FX protection unavailable — accept risk to proceed?"

**Recommendation**: Option 1 (hybrid) — balance security and UX.

---

### 🟡 M-4: Database Connection String in Plaintext

**Risk**: `.env` file contains Neon.tech connection string with credentials.

**Current Implementation**:
```bash
# .env
DATABASE_URL="postgresql://neondb_owner:npg_7uTQ...@ep-silent-sound-avxk7c3b.aws.neon.tech/neondb?sslmode=require"
```

**Mitigation**:
1. **Testnet (current)**: Acceptable — no sensitive data, low stakes
2. **Production**: Use AWS Secrets Manager or environment-injected secrets
   ```typescript
   // apps/api/src/config.ts
   const databaseUrl = process.env.AWS_ENV === 'production'
       ? await getSecretFromAWS('boomerang/db/url')
       : process.env.DATABASE_URL;
   ```

---

## Low-Risk Gaps

### 🟢 L-1: No XLM Balance Monitoring for Verifier

**Risk**: Verifier runs out of XLM for gas fees, all settlements fail.

**Mitigation**: Add Datadog/Sentry alert:
```typescript
// cron job: check balance every hour
async function checkVerifierBalance() {
    const account = await server.loadAccount(VERIFIER_PUBLIC_KEY);
    const xlmBalance = parseFloat(account.balances.find(b => b.asset_type === 'native').balance);
    
    if (xlmBalance < 100) {
        await sendAlert('VERIFIER_LOW_BALANCE', { balance: xlmBalance });
    }
}
```

---

### 🟢 L-2: No Contract Upgrade Path

**Risk**: If critical bug found in contract, no way to upgrade without redeploying + migrating all escrows.

**Mitigation** (Phase 3): Implement proxy pattern or state migration function.

---

## Mitigation Priority Roadmap

### Phase 1 (Before Mainnet) — CRITICAL BLOCKERS
- [ ] C-1: Add on-chain timeout mechanism (2 days)
- [ ] C-2: Implement multi-sig verifier 2-of-3 (3 days)
- [ ] H-1: Add minimum deposit + rate limit (1 day)
- [ ] Testing: Verify all mitigations on testnet (2 days)

**Timeline**: 8 days

### Phase 2 (Post-Mainnet Launch) — HIGH PRIORITY
- [ ] H-2: Dead-letter queue with admin alerts (2 days)
- [ ] H-3: API rate limiter + backoff (1 day)
- [ ] M-1: Mandatory evidence anchoring (1 day)
- [ ] M-2: HMAC webhook verification (when webhooks implemented)

**Timeline**: 4 days

### Phase 3 (Optimization) — MEDIUM PRIORITY
- [ ] M-3: Multi-oracle FX protection (3 days)
- [ ] M-4: Production secret management (1 day)
- [ ] L-1: Balance monitoring + alerts (1 day)
- [ ] L-2: Contract upgrade mechanism (5 days)

**Timeline**: 10 days

---

## Security Audit Checklist

Before mainnet deployment, verify:

- [ ] All CRITICAL gaps mitigated (C-1, C-2)
- [ ] Penetration testing completed (external firm)
- [ ] Bug bounty program launched (Immunefi, HackenProof)
- [ ] Multi-sig verifier keys stored in HSM or Fireblocks
- [ ] Incident response plan documented (see `INCIDENT_RESPONSE.md`)
- [ ] Insurance/coverage for escrow funds (e.g., Nexus Mutual)
- [ ] Smart contract audit by reputable firm (Trail of Bits, OpenZeppelin, Halborn)
- [ ] Formal verification of escrow state machine (optional but recommended)

**Estimated audit cost**: $50K-$100K  
**Timeline**: 4-6 weeks

---

## Responsible Disclosure

If you discover a security vulnerability in Boomerang:

1. **DO NOT** disclose publicly or exploit
2. Email: security@boomerang.example (PGP key: [link])
3. Include: Description, reproduction steps, potential impact
4. Expected response time: 48 hours
5. Bug bounty rewards: Up to $10,000 for critical findings

**Hall of Fame**: Security researchers will be credited (with permission) in `SECURITY.md`.

---

## Conclusion

**Current security posture**: ✅ Testnet-safe, ❌ Not mainnet-ready

**Critical path to production**:
1. Implement C-1 (timeout) + C-2 (multi-sig)
2. External smart contract audit
3. Bug bounty program (testnet)
4. Incident response testing
5. Gradual mainnet rollout (limits on escrow amounts)

**Estimated time to mainnet-ready**: 6-8 weeks (including audit)

**Risk acceptance**: Phase 1 testnet deployment is LOW RISK — no real funds, educational purposes only.
