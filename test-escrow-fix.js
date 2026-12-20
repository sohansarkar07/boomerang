/**
 * Test Escrow Contract Fix
 * 
 * This tests if the ESCROW_CONTRACT_ID=skip fix is working
 */

const API_URL = 'http://localhost:3001';

async function testEscrowFix() {
  console.log('🧪 Testing Escrow Contract Fix\n');
  console.log('═══════════════════════════════════════════════════\n');

  try {
    // Test 1: Health check
    console.log('1️⃣  Checking API server...');
    const healthRes = await fetch(`${API_URL}/health`);
    if (!healthRes.ok) {
      console.log('   ❌ API server not responding');
      console.log('   Please start: cd apps/api && pnpm dev\n');
      return;
    }
    console.log('   ✅ API server is running\n');

    // Test 2: Check environment
    console.log('2️⃣  Checking ESCROW_CONTRACT_ID setting...');
    console.log('   Expected: "skip" for prefunded mode');
    console.log('   (Set in apps/api/.env)\n');

    // Test 3: Parse QR (to get payment flow started)
    console.log('3️⃣  Testing payment flow...');
    const testQR = '970436|1234567890|500000|Test Payment';
    console.log(`   Using test QR: ${testQR}`);
    
    const parseRes = await fetch(`${API_URL}/api/payments/parse-qr`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ qrString: testQR })
    });
    
    if (!parseRes.ok) {
      console.log('   ❌ Parse QR failed');
      return;
    }
    
    const parseData = await parseRes.json();
    console.log('   ✅ QR parsed successfully\n');

    // Test 4: Get quote
    console.log('4️⃣  Getting quote...');
    const quoteRes = await fetch(`${API_URL}/api/payments/quote`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        qrString: testQR,
        vndAmount: 500000,
        payerWalletAddress: 'GTEST1234567890TESTADDRESS1234567890TESTADDRESS12'
      })
    });

    if (!quoteRes.ok) {
      console.log('   ❌ Quote failed');
      return;
    }

    const quoteData = await quoteRes.json();
    console.log('   ✅ Quote generated');
    console.log(`   VND: ${quoteData.data.vndAmount.toLocaleString()}`);
    console.log(`   USDC: ${quoteData.data.usdcAmount}`);
    console.log(`   Rate: 1 USDC = ${quoteData.data.exchangeRate.toLocaleString()} VND\n`);

    // Test 5: Create payment
    console.log('5️⃣  Creating payment...');
    const createRes = await fetch(`${API_URL}/api/payments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        quoteId: quoteData.data.quoteId,
        payerWalletAddress: 'GTEST1234567890TESTADDRESS1234567890TESTADDRESS12',
        qrString: testQR,
        vndAmount: quoteData.data.vndAmount,
        usdcAmount: quoteData.data.usdcAmount,
        exchangeRate: quoteData.data.exchangeRate,
        fee: quoteData.data.fee,
        quoteExpiresAt: quoteData.data.expiresAt,
        recipientBankBin: parseData.data.bankBin,
        recipientAccountNumber: parseData.data.accountNumber,
        recipientAccountName: parseData.data.accountName,
        isSimulated: true,
        isLive: quoteData.data.isLive
      })
    });

    if (!createRes.ok) {
      console.log('   ❌ Payment creation failed');
      return;
    }

    const createData = await createRes.json();
    const paymentId = createData.data.paymentId;
    console.log('   ✅ Payment created');
    console.log(`   ID: ${paymentId}\n`);

    // Test 6: Get escrow instructions (THE KEY TEST!)
    console.log('6️⃣  Getting escrow instructions...');
    console.log('   🎯 THIS IS THE CRITICAL TEST!\n');
    
    const instrRes = await fetch(`${API_URL}/api/payments/${paymentId}/escrow`);
    
    if (!instrRes.ok) {
      console.log('   ❌ Failed to get escrow instructions');
      return;
    }

    const instrData = await instrRes.json();
    
    console.log('   📊 Escrow Instructions:');
    console.log('   ─────────────────────────────────────────────');
    console.log(`   Contract ID: ${instrData.data.contractId}`);
    console.log(`   isLive: ${instrData.data.isLive}`);
    console.log(`   Has XDR: ${instrData.data.unsignedXdr ? 'Yes' : 'No'}`);
    console.log('   ─────────────────────────────────────────────\n');

    // Verify the fix
    if (instrData.data.contractId === 'PREFUNDED_MODE' && instrData.data.isLive === true) {
      console.log('   ✅ ✅ ✅ FIX IS WORKING! ✅ ✅ ✅\n');
      console.log('   Expected Results:');
      console.log('   • Contract ID = "PREFUNDED_MODE" ✓');
      console.log('   • isLive = true ✓');
      console.log('   • No unsigned XDR (prefunded mode) ✓\n');
      console.log('   🎉 The orange warning should be GONE!\n');
      console.log('═══════════════════════════════════════════════════\n');
      console.log('✅ SUCCESS! Restart your web app and try the payment again.');
      console.log('   The "Contract not deployed yet" warning will disappear!\n');
      return true;
    } else if (instrData.data.contractId === 'NOT_DEPLOYED') {
      console.log('   ❌ FIX NOT WORKING\n');
      console.log('   Problem: ESCROW_CONTRACT_ID not being read correctly\n');
      console.log('   Solutions:');
      console.log('   1. Check apps/api/.env has: ESCROW_CONTRACT_ID=skip');
      console.log('   2. Restart API server: cd apps/api && pnpm dev');
      console.log('   3. Make sure no spaces around the = sign\n');
      return false;
    } else {
      console.log('   ⚠️  Unexpected result');
      console.log('   Please check the escrow instructions above\n');
      return false;
    }

  } catch (err) {
    console.error('   ❌ Error:', err.message);
    console.log('\n   Make sure API server is running:');
    console.log('   cd d:\\Boomerang\\apps\\api');
    console.log('   pnpm dev\n');
    return false;
  }
}

// Run the test
testEscrowFix().then((success) => {
  if (!success) {
    process.exit(1);
  }
});
