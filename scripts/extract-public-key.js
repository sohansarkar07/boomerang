/**
 * Extract public key from existing Ed25519 private key
 */

const crypto = require('crypto');
const fs = require('fs');

// Read the private key from .env file
const envContent = fs.readFileSync('.env', 'utf-8');
const match = envContent.match(/FYSTACK_API_SECRET=["']?(-----BEGIN PRIVATE KEY-----[^"']+-----END PRIVATE KEY-----)["']?/);

if (!match) {
  console.error('❌ FYSTACK_API_SECRET not found in .env');
  process.exit(1);
}

const privateKeyPem = match[1].replace(/\\n/g, '\n');

try {
  // Create private key object
  const privateKey = crypto.createPrivateKey({
    key: privateKeyPem,
    format: 'pem',
    type: 'pkcs8'
  });
  
  // Export public key
  const publicKeyPem = crypto.createPublicKey(privateKey).export({
    type: 'spki',
    format: 'pem'
  });
  
  console.log('✓ Public key extracted successfully!\n');
  console.log('Copy this PUBLIC KEY and paste it into Fystack dashboard:\n');
  console.log('═══════════════════════════════════════════════════════════════');
  console.log(publicKeyPem);
  console.log('═══════════════════════════════════════════════════════════════');
  
  // Also save to file
  fs.writeFileSync('fystack-public-key.pem', publicKeyPem);
  console.log('\n✓ Also saved to: fystack-public-key.pem');
  
} catch (error) {
  console.error('❌ Error extracting public key:', error.message);
  process.exit(1);
}
