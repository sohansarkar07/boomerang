/**
 * Import Existing Fystack Wallets
 * 
 * This script fetches all wallets from Fystack and adds them to the database
 * so they show up in the institutional treasury page.
 */

import { PrismaClient } from '@prisma/client';
import { createFystackService } from '../services/fystack-service.real.js';

const prisma = new PrismaClient();

async function importFystackWallets(organizationId: string) {
  console.log('[import] Starting Fystack wallet import...');
  console.log('[import] Organization ID:', organizationId);

  try {
    // Initialize Fystack service
    const fystackService = createFystackService();
    
    // Get all wallets from Fystack
    console.log('[import] Fetching wallets from Fystack...');
    const fystackWallets = await fystackService.listWallets();
    console.log(`[import] Found ${fystackWallets.length} wallet(s) in Fystack`);

    if (fystackWallets.length === 0) {
      console.log('[import] No wallets found in Fystack');
      return;
    }

    // Import each wallet
    for (const wallet of fystackWallets) {
      console.log(`[import] Processing wallet: ${wallet.name} (${wallet.wallet_id})`);

      // Check if wallet already exists in database
      const existing = await prisma.mpcWallet.findFirst({
        where: {
          fystackWalletId: wallet.wallet_id,
        },
      });

      if (existing) {
        console.log(`[import] ✓ Wallet already exists in database: ${wallet.name}`);
        continue;
      }

      // Try to get Stellar address
      let stellarPublicKey: string | null = null;
      try {
        stellarPublicKey = await fystackService.deriveStellarAddress(wallet.wallet_id);
      } catch (err) {
        console.log(`[import] Could not derive Stellar address for ${wallet.name}`);
      }

      // Add wallet to database
      const dbWallet = await prisma.mpcWallet.create({
        data: {
          fystackWalletId: wallet.wallet_id,
          name: wallet.name,
          stellarPublicKey: stellarPublicKey,
          status: 'active', // Existing wallets are assumed active
          network: 'stellar-testnet',
          organizationId: organizationId,
        },
      });

      console.log(`[import] ✅ Added wallet to database: ${wallet.name} (${dbWallet.id})`);
    }

    console.log('[import] ✅ Import complete!');
  } catch (error) {
    console.error('[import] Error importing wallets:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Get organization ID from command line or use default
const orgId = process.argv[2];

if (!orgId) {
  console.error('[import] ❌ Error: Organization ID required');
  console.error('[import] Usage: tsx import-fystack-wallets.ts <organization-id>');
  console.error('[import] ');
  console.error('[import] To find your organization ID:');
  console.error('[import] 1. Open browser DevTools (F12)');
  console.error('[import] 2. Go to Console tab');
  console.error('[import] 3. Type: localStorage.getItem("current_organization_id")');
  console.error('[import] 4. Copy the ID and run: tsx import-fystack-wallets.ts <that-id>');
  process.exit(1);
}

console.log('[import] ═══════════════════════════════════════');
console.log('[import] Import Fystack Wallets to Database');
console.log('[import] ═══════════════════════════════════════');
console.log('');

importFystackWallets(orgId)
  .then(() => {
    console.log('');
    console.log('[import] ═══════════════════════════════════════');
    console.log('[import] ✅ SUCCESS! Wallets imported');
    console.log('[import] ═══════════════════════════════════════');
    console.log('[import] ');
    console.log('[import] Next steps:');
    console.log('[import] 1. Refresh your browser at http://localhost:5173/institutional');
    console.log('[import] 2. Your wallets should now appear!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('');
    console.error('[import] ═══════════════════════════════════════');
    console.error('[import] ❌ FAILED');
    console.error('[import] ═══════════════════════════════════════');
    console.error('[import] Error:', error.message);
    process.exit(1);
  });
