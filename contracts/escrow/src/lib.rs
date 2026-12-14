/*!
 * Boomerang Escrow Contract
 *
 * Holds USDC on behalf of a payer until a payment outcome is verified.
 *
 * Security enforced:
 * - Only the authorised verifier may submit settlement attestations.
 * - A payment can be released OR refunded — never both.
 * - Each payment settled only once (replay protection via intent hash).
 * - A timeout alone never triggers a refund.
 * - Admin can rotate the verifier key.
 */

#![no_std]
#![allow(deprecated)]  // events().publish() deprecated in SDK 30 but still functional

use soroban_sdk::{
    contract, contracterror, contractimpl, contracttype,
    token, Address, BytesN, Env, Symbol,
};

#[cfg(test)]
mod test;

// ── Storage keys ─────────────────────────────────────────────────────────────

const ADMIN_KEY: &str     = "admin";
const VERIFIER_KEY: &str  = "verifier";
const USDC_KEY: &str      = "usdc_token";
const REIMBURSE_KEY: &str = "reimburse";

// ── Data types ────────────────────────────────────────────────────────────────

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub enum EscrowState {
    Active,
    Released,
    Refunded,
}

#[contracttype]
#[derive(Clone, Debug)]
pub struct Escrow {
    pub payer:         Address,
    pub amount:        i128,
    pub state:         EscrowState,
    pub intent_hash:   BytesN<32>,
    pub created_at:    u64,
    pub evidence_hash: Option<BytesN<32>>,
}

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq)]
#[repr(u32)]
pub enum EscrowError {
    AlreadyInitialized = 1,
    NotInitialized     = 2,
    Unauthorized       = 3,
    EscrowNotFound     = 4,
    AlreadySettled     = 5,
    ZeroAmount         = 6,
    ReplayDetected     = 7,
}

#[contract]
pub struct BoomerangEscrow;

#[contractimpl]
impl BoomerangEscrow {

    /// One-time initialisation. Called by the deployer.
    pub fn initialize(
        env: Env,
        admin: Address,
        verifier: Address,
        usdc_token: Address,
        reimburse_address: Address,
    ) -> Result<(), EscrowError> {
        if env.storage().instance().has(&Symbol::new(&env, ADMIN_KEY)) {
            return Err(EscrowError::AlreadyInitialized);
        }
        admin.require_auth();
        env.storage().instance().set(&Symbol::new(&env, ADMIN_KEY),     &admin);
        env.storage().instance().set(&Symbol::new(&env, VERIFIER_KEY),  &verifier);
        env.storage().instance().set(&Symbol::new(&env, USDC_KEY),      &usdc_token);
        env.storage().instance().set(&Symbol::new(&env, REIMBURSE_KEY), &reimburse_address);
        Ok(())
    }

    /// Payer deposits USDC and locks it against a payment intent.
    /// `intent_hash` = SHA-256(paymentId). No bank data stored on-chain.
    pub fn create_escrow(
        env: Env,
        payer: Address,
        amount: i128,
        intent_hash: BytesN<32>,
    ) -> Result<(), EscrowError> {
        Self::assert_initialized(&env)?;
        payer.require_auth();

        if amount <= 0 { return Err(EscrowError::ZeroAmount); }

        if env.storage().persistent().has(&intent_hash) {
            return Err(EscrowError::ReplayDetected);
        }

        let usdc: Address = env.storage().instance()
            .get(&Symbol::new(&env, USDC_KEY)).unwrap();
        token::Client::new(&env, &usdc)
            .transfer(&payer, &env.current_contract_address(), &amount);

        env.storage().persistent().set(&intent_hash.clone(), &Escrow {
            payer,
            amount,
            state: EscrowState::Active,
            intent_hash,
            created_at: env.ledger().timestamp(),
            evidence_hash: None,
        });
        Ok(())
    }

    /// Verifier attests successful payout → release USDC to reimbursement address.
    pub fn settle_success(
        env: Env,
        verifier: Address,
        intent_hash: BytesN<32>,
        evidence_hash: BytesN<32>,
    ) -> Result<(), EscrowError> {
        Self::assert_initialized(&env)?;
        Self::assert_is_verifier(&env, &verifier)?;
        verifier.require_auth();

        let mut escrow = Self::load_escrow(&env, &intent_hash)?;
        if escrow.state != EscrowState::Active {
            return Err(EscrowError::AlreadySettled);
        }

        escrow.state = EscrowState::Released;
        escrow.evidence_hash = Some(evidence_hash);
        env.storage().persistent().set(&intent_hash, &escrow);

        let reimburse: Address = env.storage().instance()
            .get(&Symbol::new(&env, REIMBURSE_KEY)).unwrap();
        let usdc: Address = env.storage().instance()
            .get(&Symbol::new(&env, USDC_KEY)).unwrap();
        token::Client::new(&env, &usdc)
            .transfer(&env.current_contract_address(), &reimburse, &escrow.amount);
        Ok(())
    }

    /// Verifier attests terminal failure → return USDC to payer.
    pub fn settle_refund(
        env: Env,
        verifier: Address,
        intent_hash: BytesN<32>,
        evidence_hash: BytesN<32>,
    ) -> Result<(), EscrowError> {
        Self::assert_initialized(&env)?;
        Self::assert_is_verifier(&env, &verifier)?;
        verifier.require_auth();

        let mut escrow = Self::load_escrow(&env, &intent_hash)?;
        if escrow.state != EscrowState::Active {
            return Err(EscrowError::AlreadySettled);
        }

        escrow.state = EscrowState::Refunded;
        escrow.evidence_hash = Some(evidence_hash);
        let payer = escrow.payer.clone();
        let amount = escrow.amount;
        env.storage().persistent().set(&intent_hash, &escrow);

        let usdc: Address = env.storage().instance()
            .get(&Symbol::new(&env, USDC_KEY)).unwrap();
        token::Client::new(&env, &usdc)
            .transfer(&env.current_contract_address(), &payer, &amount);
        Ok(())
    }

    /// Admin rotates the verifier key.
    pub fn rotate_verifier(
        env: Env,
        admin: Address,
        new_verifier: Address,
    ) -> Result<(), EscrowError> {
        Self::assert_initialized(&env)?;
        Self::assert_is_admin(&env, &admin)?;
        admin.require_auth();
        env.storage().instance().set(&Symbol::new(&env, VERIFIER_KEY), &new_verifier);
        Ok(())
    }

    pub fn get_escrow(env: Env, intent_hash: BytesN<32>) -> Result<Escrow, EscrowError> {
        Self::load_escrow(&env, &intent_hash)
    }

    pub fn get_verifier(env: Env) -> Result<Address, EscrowError> {
        Self::assert_initialized(&env)?;
        Ok(env.storage().instance().get(&Symbol::new(&env, VERIFIER_KEY)).unwrap())
    }

    pub fn get_admin(env: Env) -> Result<Address, EscrowError> {
        Self::assert_initialized(&env)?;
        Ok(env.storage().instance().get(&Symbol::new(&env, ADMIN_KEY)).unwrap())
    }

    // ── Helpers ──────────────────────────────────────────────────────────────

    fn assert_initialized(env: &Env) -> Result<(), EscrowError> {
        if !env.storage().instance().has(&Symbol::new(env, ADMIN_KEY)) {
            return Err(EscrowError::NotInitialized);
        }
        Ok(())
    }

    fn assert_is_admin(env: &Env, caller: &Address) -> Result<(), EscrowError> {
        let admin: Address = env.storage().instance()
            .get(&Symbol::new(env, ADMIN_KEY)).unwrap();
        if admin != *caller { return Err(EscrowError::Unauthorized); }
        Ok(())
    }

    fn assert_is_verifier(env: &Env, caller: &Address) -> Result<(), EscrowError> {
        let verifier: Address = env.storage().instance()
            .get(&Symbol::new(env, VERIFIER_KEY)).unwrap();
        if verifier != *caller { return Err(EscrowError::Unauthorized); }
        Ok(())
    }

    fn load_escrow(env: &Env, intent_hash: &BytesN<32>) -> Result<Escrow, EscrowError> {
        env.storage().persistent().get(intent_hash)
            .ok_or(EscrowError::EscrowNotFound)
    }
}
