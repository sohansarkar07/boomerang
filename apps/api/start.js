/**
 * Startup script that ensures DATABASE_URL is set before loading Prisma
 */

// Load .env from project root
require('dotenv').config({ path: '../../.env' });

// Verify DATABASE_URL is set
if (!process.env.DATABASE_URL) {
  console.error('❌ DATABASE_URL not found in environment');
  console.error('   Make sure .env file exists at project root with DATABASE_URL');
  process.exit(1);
}

console.log('✓ DATABASE_URL loaded');
console.log('✓ Starting API server...\n');

// Now start the server
require('./src/server.ts');
