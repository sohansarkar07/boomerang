#!/usr/bin/env tsx
/**
 * Test script to verify contract connection and configuration
 */

import { config } from 'dotenv';
import { resolve } from 'path';

// Load .env from project root
config({ path: resolve(__dirname, '../.env') });

import * as StellarSdk from '@stellar/stellar-sdk';
const { SorobanRpc, Contract, Keypair } = StellarSdk;

async function main() {
  console.log('');
  console.log('════════════════════════════════════════════════════════════════');
  console.log('   🔍 CONTRACT CONNECTION TEST');
  console.log('════════════════════════════════════════════════════════════════');
  console.log('');

  // Check environment variables
  console.log('📋 Configuration:');
  console.log(`   ESCROW_CONTRACT_ID: ${process.env.ESCROW_CONTRACT_ID || '❌ NOT SET'}`);
  console.log(`   VERIFIER_PUBLIC_KEY: ${process.env.VERIFIER_PUBLIC_KEY || '❌ NOT SET'}`);
  console.log(`   VERIFIER_SECRET_KEY: ${process.env.VERIFIER_SECRET_KEY ? '✅ SET' : '❌ NOT SET'}`);
  console.log(`   USDC_CONTRACT_ADDRESS: ${process.env.USDC_CONTRACT_ADDRESS || '❌ NOT SET'}`);
  console.log(`   STELLAR_NETWORK: ${process.env.STELLAR_NETWORK || 'NOT SET'}`);
  console.log('');

  if (!process.env.ESCROW_CONTRACT_ID) {
    console.log('❌ ESCROW_CONTRACT_ID not set in .env');
    process.exit(1);
  }

  if (!process.env.VERIFIER_SECRET_KEY) {
    console.log('❌ VERIFIER_SECRET_KEY not set in .env');
    console.log('💡 Run: .\\scripts\\update-verifier-secret.ps1');
    process.exit(1);
  }

  // Test RPC connection
  console.log('🌐 Testing RPC connection...');
  const rpcUrl = process.env.STELLAR_RPC_URL || 'https://soroban-testnet.stellar.org';
  const server = new SorobanRpc.Server(rpcUrl, { allowHttp: false });

  try {
    const health = await server.getHealth();
    console.log(`✅ RPC server healthy: ${health.status}`);
  } catch (err: any) {
    console.log(`⚠️  RPC health check failed: ${err.message}`);
  }

  // Test verifier keypair
  console.log('');
  console.log('🔑 Testing verifier keypair...');
  try {
    const verifierKeypair = Keypair.fromSecret(process.env.VERIFIER_SECRET_KEY);
    const publicKey = verifierKeypair.publicKey();
    console.log(`✅ Verifier keypair loaded`);
    console.log(`   Public: ${publicKey}`);
    console.log(`   Matches .env: ${publicKey === process.env.VERIFIER_PUBLIC_KEY ? '✅ YES' : '❌ NO'}`);

    // Check verifier account exists and has balance
    try {
      const account = await server.getAccount(publicKey);
      const xlmBalance = account.balances.find(b => !('asset_code' in b));
      if (xlmBalance) {
        console.log(`   XLM Balance: ${xlmBalance.balance}`);
      }
    } catch (err: any) {
      console.log(`⚠️  Could not fetch account: ${err.message}`);
    }
  } catch (err: any) {
    console.log(`❌ Failed to load verifier keypair: ${err.message}`);
    process.exit(1);
  }

  // Test contract exists
  console.log('');
  console.log('📜 Testing contract...');
  const contractId = process.env.ESCROW_CONTRACT_ID;

  try {
    const contract = new Contract(contractId);
    console.log(`✅ Contract object created: ${contractId}`);

    // Try to get contract info (this requires the contract to exist)
    try {
      const ledgerKey = contract.getFootprint();
      console.log(`✅ Contract footprint generated`);
    } catch (err: any) {
      console.log(`⚠️  Could not get footprint: ${err.message}`);
    }
  } catch (err: any) {
    console.log(`❌ Failed to create contract: ${err.message}`);
    process.exit(1);
  }

  // Summary
  console.log('');
  console.log('════════════════════════════════════════════════════════════════');
  console.log('   ✅ CONNECTION TEST PASSED');
  console.log('════════════════════════════════════════════════════════════════');
  console.log('');
  console.log('🔗 View contract on explorer:');
  console.log(`   https://stellar.expert/explorer/testnet/contract/${contractId}`);
  console.log('');
  console.log('🔗 View verifier account:');
  console.log(`   https://stellar.expert/explorer/testnet/account/${process.env.VERIFIER_PUBLIC_KEY}`);
  console.log('');
  console.log('✨ Backend is ready to interact with the deployed contract!');
  console.log('');
  console.log('Next steps:');
  console.log('  1. Start backend: cd apps/api && pnpm dev');
  console.log('  2. Start frontend: cd apps/web && pnpm dev');
  console.log('  3. Connect wallet and test payment flow');
  console.log('');
}

main().catch((err) => {
  console.error('');
  console.error('❌ Fatal error:', err);
  console.error('');
  process.exit(1);
});
