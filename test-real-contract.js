/**
 * Test Real Contract Mode
 */

const API_URL = 'http://localhost:3001';
const TEST_QR = '970436|1234567890|500000|Real Contract Test';
// Valid Stellar test address (Stellar development fund)
const TEST_WALLET = 'GAAZI4TCR3TY5OJHCTJC2A4QSY6CJWJH5IAJTGKIN2ER7LBNVKOCCWN7';

async function testRealContract() {
  console.log('🧪 Testing Real Contract Mode\n');
  console.log('═══════════════════════════════════════\n');

  try {
    // 1. Parse QR
    console.log('1️⃣  Parsing QR...');
    const parseRes = await fetch(`${API_URL}/api/payments/parse-qr`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ qrString: TEST_QR })
    });
    const parseData = await parseRes.json();
    console.log('   ✅ QR Parsed\n');

    // 2. Get Quote
    console.log('2️⃣  Getting quote...');
    const quoteRes = await fetch(`${API_URL}/api/payments/quote`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        qrString: TEST_QR,
        vndAmount: 500000,
        payerWalletAddress: TEST_WALLET
      })
    });
    const quoteData = await quoteRes.json();
    console.log('   ✅ Quote Generated\n');

    // 3. Create Payment
    console.log('3️⃣  Creating payment...');
    const createRes = await fetch(`${API_URL}/api/payments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        quoteId: quoteData.data.quoteId,
        payerWalletAddress: TEST_WALLET,
        qrString: TEST_QR,
        vndAmount: quoteData.data.vndAmount,
        usdcAmount: quoteData.data.usdcAmount,
        exchangeRate: quoteData.data.exchangeRate,
        fee: quoteData.data.fee,
        quoteExpiresAt: quoteData.data.expiresAt,
        recipientBankBin: parseData.data.bankBin,
        recipientAccountNumber: parseData.data.accountNumber,
        recipientAccountName: parseData.data.accountName,
        isSimulated: true,
        isLive: false
      })
    });

    if (!createRes.ok) {
      console.log('   ❌ Payment creation failed with:', createRes.status);
      const error = await createRes.json();
      console.log('   Error:', JSON.stringify(error, null, 2));
      return false;
    }

    const createData = await createRes.json();
    const paymentId = createData.data.paymentId;
    console.log('   ✅ Payment Created:', paymentId, '\n');

    // 4. Get Escrow Instructions (THE KEY TEST!)
    console.log('4️⃣  Getting escrow instructions...');
    const instrRes = await fetch(`${API_URL}/api/payments/${paymentId}/escrow-instructions`);
    
    if (!instrRes.ok) {
      console.log('   ❌ Failed with:', instrRes.status);
      const error = await instrRes.json();
      console.log('   Error:', JSON.stringify(error, null, 2));
      return false;
    }

    const instrData = await instrRes.json();
    
    console.log('   📊 Escrow Instructions:');
    console.log('   ─────────────────────────────────────');
    console.log('   Contract ID:', instrData.data.contractId);
    console.log('   isLive:', instrData.data.isLive);
    console.log('   Has XDR:', !!instrData.data.unsignedXdr);
    console.log('   XDR Length:', instrData.data.unsignedXdr?.length || 0);
    console.log('   ─────────────────────────────────────\n');

    if (instrData.data.contractId === 'CDJBCE4MH45BV7KOS4T6ACD5ZQRGR2TE7PEX5FSFGSEJX6EXM47Y5CVO' &&
        instrData.data.isLive === true &&
        instrData.data.unsignedXdr) {
      console.log('   ✅ ✅ ✅ REAL CONTRACT MODE WORKING! ✅ ✅ ✅\n');
      console.log('   • Contract: Real deployed contract ✓');
      console.log('   • isLive: true ✓');
      console.log('   • Has unsigned XDR for signing ✓\n');
      console.log('═══════════════════════════════════════\n');
      console.log('✅ SUCCESS! Real blockchain transactions enabled!\n');
      console.log('Now when you make a payment:');
      console.log('1. Freighter will open');
      console.log('2. You sign the transaction');
      console.log('3. REAL Stellar transaction created');
      console.log('4. Transaction visible on Stellar.expert ✓\n');
      return true;
    } else {
      console.log('   ⚠️  Unexpected result\n');
      return false;
    }

  } catch (err) {
    console.error('   ❌ Error:', err.message);
    return false;
  }
}

testRealContract().then((success) => {
  process.exit(success ? 0 : 1);
});
