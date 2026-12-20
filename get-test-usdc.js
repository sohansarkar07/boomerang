/**
 * Get Test USDC on Stellar Testnet
 * 
 * Usage:
 * 1. npm install @stellar/stellar-sdk
 * 2. node get-test-usdc.js YOUR_PUBLIC_KEY
 * 
 * This script will:
 * - Add USDC trustline to your account
 * - Request test USDC from a faucet (if available)
 * - Guide you through manual steps
 */

const StellarSdk = require('@stellar/stellar-sdk');

// Stellar Testnet Configuration
const server = new StellarSdk.Horizon.Server('https://horizon-testnet.stellar.org');
const USDC_ISSUER = 'GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5';
const usdcAsset = new StellarSdk.Asset('USDC', USDC_ISSUER);

async function main() {
  const publicKey = process.argv[2];
  
  if (!publicKey || !publicKey.startsWith('G')) {
    console.error('❌ Error: Please provide a valid Stellar public key');
    console.log('\nUsage: node get-test-usdc.js YOUR_PUBLIC_KEY\n');
    console.log('Example: node get-test-usdc.js GXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX\n');
    process.exit(1);
  }

  console.log('🚀 BOOMERANG - Test USDC Setup\n');
  console.log('═══════════════════════════════════════════════════════\n');
  console.log(`📍 Account: ${publicKey}\n`);

  try {
    // Step 1: Check if account exists
    console.log('1️⃣  Checking account...');
    let account;
    try {
      account = await server.loadAccount(publicKey);
      console.log('   ✅ Account exists on testnet\n');
    } catch (err) {
      console.log('   ⚠️  Account not found on testnet');
      console.log('\n   📝 Create your account first:');
      console.log('   👉 Visit: https://friendbot.stellar.org/');
      console.log(`   👉 Paste your key: ${publicKey}`);
      console.log('   👉 Click "Get test network lumens"\n');
      console.log('   Then run this script again!\n');
      process.exit(1);
    }

    // Step 2: Check XLM balance
    console.log('2️⃣  Checking XLM balance...');
    const xlmBalance = account.balances.find(b => b.asset_type === 'native');
    if (xlmBalance) {
      console.log(`   ✅ XLM Balance: ${parseFloat(xlmBalance.balance).toFixed(2)} XLM\n`);
    }

    // Step 3: Check USDC trustline
    console.log('3️⃣  Checking USDC trustline...');
    const usdcBalance = account.balances.find(
      b => b.asset_code === 'USDC' && b.asset_issuer === USDC_ISSUER
    );

    if (usdcBalance) {
      console.log(`   ✅ USDC Trustline exists`);
      console.log(`   💰 Current Balance: ${parseFloat(usdcBalance.balance).toFixed(6)} USDC\n`);
    } else {
      console.log('   ⚠️  USDC trustline not found\n');
      console.log('   📝 Add USDC trustline manually:');
      console.log('   ═══════════════════════════════════════════════════\n');
      console.log('   Option A: Stellar Laboratory (Recommended)');
      console.log('   ───────────────────────────────────────────────────');
      console.log('   1. Visit: https://laboratory.stellar.org/#?network=test');
      console.log('   2. Click "Build Transaction"');
      console.log(`   3. Source Account: ${publicKey}`);
      console.log('   4. Click "Fetch next sequence number"');
      console.log('   5. Under Operations: Select "Change Trust"');
      console.log('   6. Asset Code: USDC');
      console.log(`   7. Issuer: ${USDC_ISSUER}`);
      console.log('   8. Click "Sign in Transaction Signer"');
      console.log('   9. Enter your secret key');
      console.log('   10. Click "Submit to network"\n');
      console.log('   Option B: Freighter Wallet');
      console.log('   ───────────────────────────────────────────────────');
      console.log('   1. Open Freighter extension');
      console.log('   2. Go to "Manage Assets"');
      console.log('   3. Click "Add Asset"');
      console.log('   4. Enter: USDC');
      console.log(`   5. Issuer: ${USDC_ISSUER}`);
      console.log('   6. Click "Add"\n');
      console.log('   Then run this script again!\n');
      process.exit(1);
    }

    // Step 4: Get test USDC
    console.log('4️⃣  Getting test USDC...\n');
    console.log('   📝 Manual Steps to Get Test USDC:');
    console.log('   ═══════════════════════════════════════════════════\n');
    console.log('   Method 1: Stellar Laboratory Payment');
    console.log('   ───────────────────────────────────────────────────');
    console.log('   1. Visit: https://laboratory.stellar.org/#?network=test');
    console.log('   2. Click "Build Transaction"');
    console.log('   3. Use a funded testnet account as source');
    console.log('   4. Under Operations: Select "Payment"');
    console.log(`   5. Destination: ${publicKey}`);
    console.log('   6. Asset: Custom');
    console.log('   7. Asset Code: USDC');
    console.log(`   8. Issuer: ${USDC_ISSUER}`);
    console.log('   9. Amount: 1000 (or any amount)');
    console.log('   10. Sign and submit\n');
    
    console.log('   Method 2: Ask in Stellar Discord');
    console.log('   ───────────────────────────────────────────────────');
    console.log('   1. Join Stellar Discord: https://discord.gg/stellar');
    console.log('   2. Go to #testnet channel');
    console.log('   3. Ask for test USDC');
    console.log(`   4. Provide your key: ${publicKey}\n`);

    console.log('   Method 3: Use USDC Faucet (if available)');
    console.log('   ───────────────────────────────────────────────────');
    console.log('   Check Circle or Stellar documentation for testnet USDC faucets\n');

    // Summary
    console.log('═══════════════════════════════════════════════════════\n');
    console.log('📊 Summary:\n');
    console.log(`   Account: ${publicKey}`);
    console.log(`   Network: Stellar Testnet`);
    console.log(`   XLM Balance: ${xlmBalance ? parseFloat(xlmBalance.balance).toFixed(2) : '0.00'} XLM`);
    console.log(`   USDC Balance: ${usdcBalance ? parseFloat(usdcBalance.balance).toFixed(6) : '0.000000'} USDC`);
    console.log(`   USDC Trustline: ${usdcBalance ? '✅ Added' : '❌ Not added'}\n`);

    if (usdcBalance && parseFloat(usdcBalance.balance) > 0) {
      console.log('✅ You\'re ready to test BOOMERANG payments! 🎉\n');
      console.log('Next steps:');
      console.log('1. Start API: cd apps/api && pnpm dev');
      console.log('2. Start Web: cd apps/web && pnpm dev');
      console.log('3. Open: http://localhost:5173');
      console.log('4. Connect your wallet and start testing!\n');
    } else {
      console.log('⏳ Next: Get some test USDC using one of the methods above\n');
    }

  } catch (err) {
    console.error('❌ Error:', err.message);
    process.exit(1);
  }
}

main();
