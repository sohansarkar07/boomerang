/**
 * Test the wallet sync endpoint
 */

const token = process.argv[2];
const orgId = process.argv[3];

if (!token || !orgId) {
  console.error('Usage: node test-sync.js <token> <org-id>');
  console.error('\nTo get token and org ID:');
  console.error('1. Open browser console on BOOMERANG app');
  console.error('2. Run: localStorage.getItem("auth_token")');
  console.error('3. Run: localStorage.getItem("current_organization_id")');
  process.exit(1);
}

async function testSync() {
  try {
    console.log('Calling sync endpoint...');
    console.log('Token:', token.substring(0, 20) + '...');
    console.log('Org ID:', orgId);
    
    const response = await fetch('http://localhost:3001/api/mpc-wallets/sync', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'X-Organization-Id': orgId,
        'Content-Type': 'application/json',
      },
    });

    const data = await response.json();
    
    console.log('\nResponse status:', response.status);
    console.log('Response data:', JSON.stringify(data, null, 2));
    
    if (response.ok) {
      console.log('\n✅ SUCCESS!');
      if (data.data) {
        console.log(`Imported: ${data.data.imported}`);
        console.log(`Skipped: ${data.data.skipped}`);
      }
    } else {
      console.log('\n❌ FAILED');
      console.error('Error:', data.error);
    }
  } catch (error) {
    console.error('\n❌ ERROR:', error.message);
  }
}

testSync();
