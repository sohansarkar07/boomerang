#![cfg(test)]

use soroban_sdk::{
    testutils::Address as _,
    token, Address, BytesN, Env,
};

use crate::{BoomerangEscrow, BoomerangEscrowClient, EscrowState};

// Error codes matching EscrowError enum repr(u32)
const E_ALREADY_INITIALIZED: &str = "Error(Contract, #1)";
const E_UNAUTHORIZED:         &str = "Error(Contract, #3)";
const E_ESCROW_NOT_FOUND:     &str = "Error(Contract, #4)";
const E_ALREADY_SETTLED:      &str = "Error(Contract, #5)";
const E_ZERO_AMOUNT:          &str = "Error(Contract, #6)";
const E_REPLAY_DETECTED:      &str = "Error(Contract, #7)";

struct TestSetup {
    env: Env,
    contract_id: Address,
    admin: Address,
    verifier: Address,
    payer: Address,
    usdc_token: Address,
    reimburse: Address,
}

fn intent_hash(env: &Env, id: &str) -> BytesN<32> {
    let bytes = soroban_sdk::Bytes::from_slice(env, id.as_bytes());
    env.crypto().sha256(&bytes).into()
}

fn setup() -> TestSetup {
    let env = Env::default();
    env.mock_all_auths();

    let admin     = Address::generate(&env);
    let verifier  = Address::generate(&env);
    let payer     = Address::generate(&env);
    let reimburse = Address::generate(&env);

    let usdc_token = env.register_stellar_asset_contract_v2(admin.clone()).address();
    token::StellarAssetClient::new(&env, &usdc_token).mint(&payer, &10_000_000);

    let contract_id = env.register(BoomerangEscrow, ());
    BoomerangEscrowClient::new(&env, &contract_id)
        .initialize(&admin, &verifier, &usdc_token, &reimburse);

    TestSetup { env, contract_id, admin, verifier, payer, usdc_token, reimburse }
}

fn client(s: &TestSetup) -> BoomerangEscrowClient<'_> {
    BoomerangEscrowClient::new(&s.env, &s.contract_id)
}

// ── Initialization ────────────────────────────────────────────────────────────

#[test]
fn test_initialize_stores_verifier() {
    let s = setup();
    assert_eq!(client(&s).get_verifier(), s.verifier);
}

#[test]
#[should_panic(expected = "Error(Contract, #1)")]
fn test_double_initialize_rejected() {
    let s = setup();
    client(&s).initialize(&s.admin, &s.verifier, &s.usdc_token, &s.reimburse);
}

// ── Create escrow ─────────────────────────────────────────────────────────────

#[test]
fn test_create_escrow_transfers_funds_to_contract() {
    let s = setup();
    let token = token::Client::new(&s.env, &s.usdc_token);
    let hash = intent_hash(&s.env, "p001");
    let before = token.balance(&s.payer);
    client(&s).create_escrow(&s.payer, &1_000_000, &hash);
    assert_eq!(before - token.balance(&s.payer), 1_000_000);
    assert_eq!(token.balance(&s.contract_id), 1_000_000);
}

#[test]
#[should_panic(expected = "Error(Contract, #6)")]
fn test_zero_amount_rejected() {
    let s = setup();
    client(&s).create_escrow(&s.payer, &0, &intent_hash(&s.env, "z001"));
}

#[test]
#[should_panic(expected = "Error(Contract, #7)")]
fn test_duplicate_intent_hash_rejected() {
    let s = setup();
    let hash = intent_hash(&s.env, "dup001");
    client(&s).create_escrow(&s.payer, &500_000, &hash);
    client(&s).create_escrow(&s.payer, &500_000, &hash);
}

// ── Settle success ────────────────────────────────────────────────────────────

#[test]
fn test_settle_success_releases_to_reimburse() {
    let s = setup();
    let token = token::Client::new(&s.env, &s.usdc_token);
    let hash = intent_hash(&s.env, "s001");
    let ev   = intent_hash(&s.env, "ev001");
    client(&s).create_escrow(&s.payer, &1_000_000, &hash);
    let before = token.balance(&s.reimburse);
    client(&s).settle_success(&s.verifier, &hash, &ev);
    assert_eq!(token.balance(&s.reimburse) - before, 1_000_000);
    assert_eq!(client(&s).get_escrow(&hash).state, EscrowState::Released);
}

#[test]
#[should_panic(expected = "Error(Contract, #5)")]
fn test_double_release_rejected() {
    let s = setup();
    let hash = intent_hash(&s.env, "dr001");
    let ev   = intent_hash(&s.env, "dr_ev");
    client(&s).create_escrow(&s.payer, &1_000_000, &hash);
    client(&s).settle_success(&s.verifier, &hash, &ev);
    client(&s).settle_success(&s.verifier, &hash, &ev);
}

#[test]
#[should_panic(expected = "Error(Contract, #5)")]
fn test_release_after_refund_rejected() {
    let s = setup();
    let hash = intent_hash(&s.env, "rar001");
    let ev   = intent_hash(&s.env, "rar_ev");
    client(&s).create_escrow(&s.payer, &1_000_000, &hash);
    client(&s).settle_refund(&s.verifier, &hash, &ev);
    client(&s).settle_success(&s.verifier, &hash, &ev);
}

// ── Settle refund ─────────────────────────────────────────────────────────────

#[test]
fn test_settle_refund_returns_to_payer() {
    let s = setup();
    let token = token::Client::new(&s.env, &s.usdc_token);
    let hash = intent_hash(&s.env, "r001");
    let ev   = intent_hash(&s.env, "r_ev");
    client(&s).create_escrow(&s.payer, &2_000_000, &hash);
    let mid = token.balance(&s.payer);
    client(&s).settle_refund(&s.verifier, &hash, &ev);
    assert_eq!(token.balance(&s.payer) - mid, 2_000_000);
    assert_eq!(client(&s).get_escrow(&hash).state, EscrowState::Refunded);
}

#[test]
#[should_panic(expected = "Error(Contract, #5)")]
fn test_double_refund_rejected() {
    let s = setup();
    let hash = intent_hash(&s.env, "dref001");
    let ev   = intent_hash(&s.env, "dref_ev");
    client(&s).create_escrow(&s.payer, &1_000_000, &hash);
    client(&s).settle_refund(&s.verifier, &hash, &ev);
    client(&s).settle_refund(&s.verifier, &hash, &ev);
}

#[test]
#[should_panic(expected = "Error(Contract, #5)")]
fn test_refund_after_release_rejected() {
    let s = setup();
    let hash = intent_hash(&s.env, "refar001");
    let ev   = intent_hash(&s.env, "refar_ev");
    client(&s).create_escrow(&s.payer, &1_000_000, &hash);
    client(&s).settle_success(&s.verifier, &hash, &ev);
    client(&s).settle_refund(&s.verifier, &hash, &ev);
}

// ── Unauthorized ─────────────────────────────────────────────────────────────

#[test]
#[should_panic(expected = "Error(Contract, #3)")]
fn test_fake_verifier_cannot_settle_success() {
    let s = setup();
    let hash  = intent_hash(&s.env, "unauth_s");
    let ev    = intent_hash(&s.env, "unauth_ev");
    let faker = Address::generate(&s.env);
    client(&s).create_escrow(&s.payer, &1_000_000, &hash);
    client(&s).settle_success(&faker, &hash, &ev);
}

#[test]
#[should_panic(expected = "Error(Contract, #3)")]
fn test_fake_verifier_cannot_settle_refund() {
    let s = setup();
    let hash  = intent_hash(&s.env, "unauth_r");
    let ev    = intent_hash(&s.env, "unauth_r_ev");
    let faker = Address::generate(&s.env);
    client(&s).create_escrow(&s.payer, &1_000_000, &hash);
    client(&s).settle_refund(&faker, &hash, &ev);
}

// ── Admin / rotation ──────────────────────────────────────────────────────────

#[test]
fn test_admin_can_rotate_verifier() {
    let s = setup();
    let new_v = Address::generate(&s.env);
    client(&s).rotate_verifier(&s.admin, &new_v);
    assert_eq!(client(&s).get_verifier(), new_v);
}

#[test]
#[should_panic(expected = "Error(Contract, #3)")]
fn test_non_admin_cannot_rotate_verifier() {
    let s = setup();
    let non_admin = Address::generate(&s.env);
    let new_v = Address::generate(&s.env);
    client(&s).rotate_verifier(&non_admin, &new_v);
}

#[test]
fn test_new_verifier_works_after_rotation() {
    let s = setup();
    let new_v = Address::generate(&s.env);
    let hash = intent_hash(&s.env, "rot001");
    let ev   = intent_hash(&s.env, "rot_ev");
    client(&s).create_escrow(&s.payer, &1_000_000, &hash);
    client(&s).rotate_verifier(&s.admin, &new_v);
    client(&s).settle_success(&new_v, &hash, &ev);
    assert_eq!(client(&s).get_escrow(&hash).state, EscrowState::Released);
}

// ── Edge cases ────────────────────────────────────────────────────────────────

#[test]
#[should_panic(expected = "Error(Contract, #4)")]
fn test_settle_nonexistent_escrow_fails() {
    let s = setup();
    let hash = intent_hash(&s.env, "ghost");
    let ev   = intent_hash(&s.env, "ghost_ev");
    client(&s).settle_success(&s.verifier, &hash, &ev);
}

#[test]
fn test_exact_amount_returned_on_refund() {
    let s = setup();
    let token = token::Client::new(&s.env, &s.usdc_token);
    let amount = 7_654_321i128;
    let hash = intent_hash(&s.env, "exact");
    let ev   = intent_hash(&s.env, "exact_ev");
    let before = token.balance(&s.payer);
    client(&s).create_escrow(&s.payer, &amount, &hash);
    client(&s).settle_refund(&s.verifier, &hash, &ev);
    assert_eq!(token.balance(&s.payer), before);
}

#[test]
fn test_evidence_hash_stored_on_settlement() {
    let s = setup();
    let hash = intent_hash(&s.env, "ev_stored");
    let ev   = intent_hash(&s.env, "ev_stored_hash");
    client(&s).create_escrow(&s.payer, &1_000_000, &hash);
    client(&s).settle_success(&s.verifier, &hash, &ev);
    assert_eq!(client(&s).get_escrow(&hash).evidence_hash, Some(ev));
}
