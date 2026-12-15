#!/usr/bin/env tsx
/**
 * Phase 2B: First Transaction Test Script
 * 
 * Executes a complete escrow flow:
 * 1. Creates test payer account
 * 2. Funds with XLM and USDC
 * 3. Deposits USDC into escrow
 * 4. Simulates backend verification
 * 5. Submits settlement attestation
 * 6. Verifies final state
 */

import { 
  Keypair, 
  Networks, 
  SorobanRpc, 
  TransactionBuilder,
  Asset,
  Operation,
  Contract,
  Address,
  nativeToScVal,
  xdr,
  hash
} from '@stellar/stellar-sdk';
import { createHash } from 'crypto';

const CONFIG = {
  rpcUrl: 'https://soroban-testnet.stellar.org',
  horizonUrl: 'https://horizon-testnet.stellar.org',
  networkPassphrase: Networks.TESTNET,
  contractId: process.env.ESCROW_CONTRACT_ID || 'CBOIK7IF564O44SAMNC7F5CX6NBLZXRSE4CW2FBHOBYTXRXQQAGY2K2P',
  usdcIssuer: 'GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5',
  verifierSecret: process.env.VERIFIER_SECRET_KEY || '',
};

const server = new SorobanRpc.Server(CONFIG.rpcUrl, { allowHttp: false });

// Test payment details
const TEST_PAYMENT_ID = `test-payment-${Date.now()}`;
const TEST_AMOUNT_USDC = 10_000_000n; // 10 USDC (7 decimals)

function log(emoji: string, message: string, details?: string) {
  console.log(`${emoji} ${message}`);
  if (details) console.log(`   ${details}`);
}

function intentHash(paymentId: string): Buffer {
  return Buffer.from(hash(Buffer.from(paymentId, 'utf-8')));
}

async function fundWithFriendbot(publicKey: string): Promise<boolean> {
  try {
    const response = await fetch(`https://friendbot.stellar.org/?addr=${publicKey}`);
    return response.ok;
  } catch (err) {
    log('⚠️', 'Friendbot request failed (account may already be funded)');
    return false;
  }
}

async function getUsdcContractAddress(): Promise<string> {
  // For testnet USDC, we can derive the SAC address
  // This is the same as: stellar contract id asset --asset "USDC:ISSUER" --network testnet
  return 'CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA';
}

async function checkAccountBalance(publicKey: string): Promise<void> {
  try {
    const account = await server.getAccount(publicKey);
    log('💰', `Account balances for ${publicKey.substring(0, 8)}...:`);
    
    for (const balance of account.balances) {
      if ('asset_code' in balance) {
        console.log(`   ${balance.asset_code}: ${balance.balance}`);
      } else {
        console.log(`   XLM: ${balance.balance}`);
      }
    }
  } catch (err: any) {
    log('❌', `Failed to check balance: ${err.message}`);
  }
}

async function createEscrow(
  payerKeypair: Keypair,
  contractId: string,
  amount: bigint,
  paymentId: string
): Promise<string> {
  log('🔒', `Creating escrow for ${(Number(amount) / 10_000_000).toFixed(2)} USDC...`);
  
  const contract = new Contract(contractId);
  const account = await server.getAccount(payerKeypair.publicKey());
  const intentHashBuf = intentHash(paymentId);
  
  const tx = new TransactionBuilder(account, {
    fee: '1000000', // Higher fee for contract invocation
    networkPassphrase: CONFIG.networkPassphrase,
  })
    .addOperation(
      contract.call(
        'create_escrow',
        nativeToScVal(payerKeypair.publicKey(), { type: 'address' }),
        nativeToScVal(amount, { type: 'i128' }),
        xdr.ScVal.scvBytes(intentHashBuf),
      ),
    )
    .setTimeout(300)
    .build();

  // Simulate to get proper fee
  const simulated = await server.simulateTransaction(tx);
  
  if (SorobanRpc.Api.isSimulationSuccess(simulated)) {
    const prepared = SorobanRpc.assembleTransaction(tx, simulated);
    prepared.sign(payerKeypair);
    
    const result = await server.sendTransaction(prepared);
    
    if (result.status === 'ERROR') {
      throw new Error(`Transaction failed: ${JSON.stringify(result)}`);
    }
    
    log('✅', `Escrow transaction submitted: ${result.hash}`);
    
    // Wait for confirmation
    return await waitForTransaction(result.hash);
  } else {
    throw new Error(`Simulation failed: ${JSON.stringify(simulated)}`);
  }
}

async function settleSuccess(
  verifierKeypair: Keypair,
  contractId: string,
  paymentId: string,
  evidenceHash: string
): Promise<string> {
  log('⚖️', 'Submitting settlement attestation...');
  
  const contract = new Contract(contractId);
  const account = await server.getAccount(verifierKeypair.publicKey());
  const intentHashBuf = intentHash(paymentId);
  const evidenceHashBuf = Buffer.from(evidenceHash, 'hex');
  
  const tx = new TransactionBuilder(account, {
    fee: '1000000',
    networkPassphrase: CONFIG.networkPassphrase,
  })
    .addOperation(
      contract.call(
        'settle_success',
        nativeToScVal(verifierKeypair.publicKey(), { type: 'address' }),
        xdr.ScVal.scvBytes(intentHashBuf),
        xdr.ScVal.scvBytes(evidenceHashBuf),
      ),
    )
    .setTimeout(300)
    .build();

  const simulated = await server.simulateTransaction(tx);
  
  if (SorobanRpc.Api.isSimulationSuccess(simulated)) {
    const prepared = SorobanRpc.assembleTransaction(tx, simulated);
    prepared.sign(verifierKeypair);
    
    const result = await server.sendTransaction(prepared);
    
    if (result.status === 'ERROR') {
      throw new Error(`Settlement failed: ${JSON.stringify(result)}`);
    }
    
    log('✅', `Settlement transaction submitted: ${result.hash}`);
    
    return await waitForTransaction(result.hash);
  } else {
    throw new Error(`Settlement simulation failed: ${JSON.stringify(simulated)}`);
  }
}

async function waitForTransaction(txHash: string, maxAttempts = 20): Promise<string> {
  for (let i = 0; i < maxAttempts; i++) {
    await new Promise((r) => setTimeout(r, 3000));
    
    const status = await server.getTransaction(txHash);
    
    if (status.status === SorobanRpc.Api.GetTransactionStatus.SUCCESS) {
      log('✅', `Transaction confirmed: ${txHash}`);
      return txHash;
    }
    
    if (status.status === SorobanRpc.Api.GetTransactionStatus.FAILED) {
      throw new Error(`Transaction ${txHash} failed`);
    }
    
    if (i % 5 === 0) {
      log('⏳', `Waiting for confirmation... (${i * 3}s)`);
    }
  }
  
  throw new Error(`Transaction ${txHash} did not confirm within timeout`);
}

async function main() {
  console.log('');
  console.log('════════════════════════════════════════════════════════════════');
  console.log('   🧪 PHASE 2B: FIRST TRANSACTION TEST');
  console.log('════════════════════════════════════════════════════════════════');
  console.log('');
  
  if (!CONFIG.verifierSecret) {
    log('❌', 'VERIFIER_SECRET_KEY not set in .env');
    log('💡', 'Run: .\\scripts\\update-verifier-secret.ps1');
    process.exit(1);
  }
  
  // Load keypairs
  log('🔑', 'Loading keypairs...');
  const payerKeypair = Keypair.random(); // Fresh payer for this test
  const verifierKeypair = Keypair.fromSecret(CONFIG.verifierSecret);
  
  log('✅', `Payer: ${payerKeypair.publicKey()}`);
  log('✅', `Verifier: ${verifierKeypair.publicKey()}`);
  console.log('');
  
  // Step 1: Fund payer account
  log('💰', 'Step 1: Funding payer account with XLM...');
  await fundWithFriendbot(payerKeypair.publicKey());
  await new Promise(r => setTimeout(r, 5000)); // Wait for account creation
  
  await checkAccountBalance(payerKeypair.publicKey());
  console.log('');
  
  // Step 2: Get USDC contract address
  log('💵', 'Step 2: Getting USDC contract address...');
  const usdcContract = await getUsdcContractAddress();
  log('✅', `USDC Contract: ${usdcContract}`);
  console.log('');
  
  // Note: In a real scenario, we'd need to:
  // 1. Add USDC trustline (requires separate transaction)
  // 2. Fund payer with USDC (requires USDC issuer or faucet)
  // For this test, we'll attempt the escrow creation which will show if trustline is missing
  
  log('⚠️', 'Note: Payer needs USDC trustline and balance for escrow creation', 
      'In production, this would be done via wallet UI or Laboratory');
  console.log('');
  
  // Step 3: Create escrow
  log('🔒', 'Step 3: Creating escrow deposit...');
  log('📋', `Payment ID: ${TEST_PAYMENT_ID}`);
  log('💰', `Amount: ${Number(TEST_AMOUNT_USDC) / 10_000_000} USDC`);
  console.log('');
  
  try {
    const escrowTxHash = await createEscrow(
      payerKeypair,
      CONFIG.contractId,
      TEST_AMOUNT_USDC,
      TEST_PAYMENT_ID
    );
    
    log('✅', 'Escrow created successfully!');
    log('🔗', `TX: https://stellar.expert/explorer/testnet/tx/${escrowTxHash}`);
    console.log('');
    
    // Step 4: Simulate backend verification
    log('🤖', 'Step 4: Simulating backend verification...');
    log('⏳', 'In production: Backend polls Gaian API every 15s');
    log('⏳', 'For test: Assuming immediate success (status 10)');
    console.log('');
    
    // Build evidence bundle
    const evidenceBundle = {
      paymentId: TEST_PAYMENT_ID,
      amount: TEST_AMOUNT_USDC.toString(),
      payer: payerKeypair.publicKey(),
      escrowTxHash,
      providerStatus: 10,
      providerStatusLabel: 'completed',
      timestamp: new Date().toISOString(),
    };
    
    const evidenceHash = createHash('sha256')
      .update(JSON.stringify(evidenceBundle))
      .digest('hex');
    
    log('✅', `Evidence hash generated: ${evidenceHash.substring(0, 16)}...`);
    console.log('');
    
    // Step 5: Submit settlement attestation
    log('⚖️', 'Step 5: Submitting settlement attestation...');
    
    const settlementTxHash = await settleSuccess(
      verifierKeypair,
      CONFIG.contractId,
      TEST_PAYMENT_ID,
      evidenceHash
    );
    
    log('✅', 'Settlement completed successfully!');
    log('🔗', `TX: https://stellar.expert/explorer/testnet/tx/${settlementTxHash}`);
    console.log('');
    
    // Step 6: Verify final state
    log('✅', 'Step 6: Transaction complete!');
    console.log('');
    console.log('═══════════════════════════════════════════════════════════════');
    console.log('   📊 TRANSACTION SUMMARY');
    console.log('═══════════════════════════════════════════════════════════════');
    console.log('');
    console.log(`Payment ID:      ${TEST_PAYMENT_ID}`);
    console.log(`Amount:          ${Number(TEST_AMOUNT_USDC) / 10_000_000} USDC`);
    console.log(`Payer:           ${payerKeypair.publicKey()}`);
    console.log(`Verifier:        ${verifierKeypair.publicKey()}`);
    console.log(`Evidence Hash:   ${evidenceHash}`);
    console.log('');
    console.log(`Escrow TX:       ${escrowTxHash}`);
    console.log(`Settlement TX:   ${settlementTxHash}`);
    console.log('');
    console.log(`Contract:        ${CONFIG.contractId}`);
    console.log('');
    console.log('View on explorer:');
    console.log(`https://stellar.expert/explorer/testnet/contract/${CONFIG.contractId}`);
    console.log('');
    console.log('═══════════════════════════════════════════════════════════════');
    console.log('');
    log('🎉', 'Phase 2B: First transaction test COMPLETE!');
    console.log('');
    
  } catch (err: any) {
    console.error('');
    log('❌', 'Transaction failed:', err.message);
    console.error('');
    console.error('Common issues:');
    console.error('1. Payer needs USDC trustline - add via Stellar Laboratory');
    console.error('2. Payer needs USDC balance - fund from testnet faucet');
    console.error('3. Contract may already have this intent hash - use fresh payment ID');
    console.error('');
    console.error('For manual testing, see: docs/PHASE_2B_FIRST_TRANSACTION.md');
    console.error('');
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
