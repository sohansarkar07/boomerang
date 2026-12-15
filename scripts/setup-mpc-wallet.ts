/**
 * MPC Wallet Setup Script
 * 
 * Creates the first Fystack MPC wallet for BOOMERANG treasury management.
 * Run this once to set up the institutional treasury wallet.
 * 
 * Usage:
 *   tsx scripts/setup-mpc-wallet.ts
 */

import { config } from 'dotenv';
import { resolve } from 'path';

// Load environment
config({ path: resolve(__dirname, '../.env') });

import { createFystackService } from '../apps/api/src/services/fystack-service.real';
import { createMpcWallet, updateMpcWalletStatus } from '../apps/api/src/services/mpc-wallet-service';

async function setupMpcWallet() {
  console.log('═══════════════════════════════════════════════════════════════');
  console.log('  BOOMERANG MPC Wallet Setup');
  console.log('═══════════════════════════════════════════════════════════════\n');

  // Check environment
  if (process.env.FYSTACK_ENABLED !== 'true') {
    console.error('❌ FYSTACK_ENABLED is not set to true');
    console.error('   Set FYSTACK_ENABLED=true in .env to continue\n');
    process.exit(1);
  }

  if (!process.env.FYSTACK_API_KEY || !process.env.FYSTACK_API_SECRET || !process.env.FYSTACK_WORKSPACE_ID) {
    console.error('❌ Fystack credentials not configured');
    console.error('   Required environment variables:');
    console.error('   - FYSTACK_API_KEY');
    console.error('   - FYSTACK_API_SECRET');
    console.error('   - FYSTACK_WORKSPACE_ID\n');
    process.exit(1);
  }

  console.log('✓ Fystack credentials configured');
  console.log(`  Environment: ${process.env.FYSTACK_ENVIRONMENT || 'sandbox'}`);
  console.log(`  Workspace ID: ${process.env.FYSTACK_WORKSPACE_ID}\n`);

  try {
    // Initialize Fystack service
    console.log('→ Initializing Fystack SDK...');
    const fystackService = createFystackService();
    console.log('✓ SDK initialized\n');

    // Create MPC wallet
    console.log('→ Creating MPC wallet...');
    console.log('  Name: BOOMERANG Treasury');
    console.log('  Type: MPC (2-of-3 threshold)');
    console.log('  Purpose: General\n');

    const walletInfo = await fystackService.createMpcWallet('BOOMERANG Treasury');

    console.log('✓ MPC wallet creation initiated');
    console.log(`  Wallet ID: ${walletInfo.walletId}`);
    console.log(`  Status: ${walletInfo.status}\n`);

    // Store in database
    console.log('→ Storing wallet in database...');
    const dbWallet = await createMpcWallet({
      fystackWalletId: walletInfo.walletId,
      name: walletInfo.name,
      stellarPublicKey: walletInfo.stellarPublicKey || undefined,
      status: walletInfo.status,
      network: 'stellar-testnet',
    });

    console.log('✓ Wallet stored in database');
    console.log(`  Database ID: ${dbWallet.id}\n`);

    // Poll for completion
    console.log('→ Waiting for MPC wallet provisioning...');
    console.log('  This typically takes 30-60 seconds');
    console.log('  Polling every 3 seconds...\n');

    let attempts = 0;
    const maxAttempts = 40; // 2 minutes
    let status = 'pending';

    while (status === 'pending' && attempts < maxAttempts) {
      await new Promise(resolve => setTimeout(resolve, 3000));
      attempts++;

      const statusResult = await fystackService.getWalletCreationStatus(walletInfo.walletId);
      status = statusResult.status;

      if (status === 'pending') {
        process.stdout.write(`  Attempt ${attempts}/${maxAttempts}...\r`);
      }
    }

    console.log(''); // New line

    if (status === 'success') {
      console.log('✓ MPC wallet provisioned successfully!\n');

      // Try to derive Stellar address
      console.log('→ Deriving Stellar public key...');
      const stellarAddress = await fystackService.deriveStellarAddress(walletInfo.walletId);

      if (stellarAddress) {
        console.log('✓ Stellar address derived');
        console.log(`  Address: ${stellarAddress}\n`);

        // Update database
        await updateMpcWalletStatus(walletInfo.walletId, 'active', stellarAddress);
      } else {
        console.log('⚠ Stellar address derivation not yet implemented');
        console.log('  Please configure manually:\n');
        console.log('  1. Query Fystack API for wallet public key');
        console.log('  2. Convert Ed25519 pubkey to Stellar G... address');
        console.log('  3. Set FYSTACK_STELLAR_PUBKEY in .env');
        console.log('  4. Update database with:');
        console.log(`     UPDATE "MpcWallet" SET "stellarPublicKey" = 'G...', "status" = 'active'`);
        console.log(`     WHERE "fystackWalletId" = '${walletInfo.walletId}';\n`);

        // Update to success status (pending manual Stellar config)
        await updateMpcWalletStatus(walletInfo.walletId, 'success');
      }

      // Update .env instructions
      console.log('═══════════════════════════════════════════════════════════════');
      console.log('  Next Steps');
      console.log('═══════════════════════════════════════════════════════════════\n');
      console.log('1. Add these lines to your .env file:\n');
      console.log(`   FYSTACK_TREASURY_WALLET_ID=${walletInfo.walletId}`);
      
      if (stellarAddress) {
        console.log(`   FYSTACK_STELLAR_PUBKEY=${stellarAddress}`);
      } else {
        console.log(`   FYSTACK_STELLAR_PUBKEY=<derive_from_fystack>`);
      }

      console.log('\n2. Fund the Stellar account (testnet):');
      
      if (stellarAddress) {
        console.log(`   curl "https://friendbot.stellar.org?addr=${stellarAddress}"`);
      } else {
        console.log('   curl "https://friendbot.stellar.org?addr=<stellar_address>"');
      }

      console.log('\n3. Add USDC trustline:');
      console.log('   - Use Stellar Laboratory or build transaction');
      console.log('   - Asset: USDC');
      console.log('   - Issuer: GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5');

      console.log('\n4. Get testnet USDC from faucet or transfer from another account');

      console.log('\n5. Restart the backend:');
      console.log('   cd apps/api && pnpm dev');

      console.log('\n6. Test the integration:');
      console.log('   curl http://localhost:3001/api/institutional/balance\n');

      console.log('═══════════════════════════════════════════════════════════════\n');

    } else if (status === 'error') {
      console.error('❌ MPC wallet provisioning failed');
      console.error('   Check Fystack dashboard for error details\n');
      await updateMpcWalletStatus(walletInfo.walletId, 'error');
      process.exit(1);
    } else {
      console.error('⏱ MPC wallet provisioning timed out');
      console.error('   Poll manually using:');
      console.error(`   curl http://localhost:3001/api/mpc-wallets/${dbWallet.id}/status\n`);
      process.exit(1);
    }

  } catch (error) {
    console.error('\n❌ Setup failed:');
    console.error((error as Error).message);
    console.error('\nStack trace:');
    console.error((error as Error).stack);
    process.exit(1);
  }
}

// Run setup
setupMpcWallet()
  .then(() => {
    console.log('✓ Setup complete!');
    process.exit(0);
  })
  .catch((err) => {
    console.error('Fatal error:', err);
    process.exit(1);
  });
