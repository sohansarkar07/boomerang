/**
 * Seed existing Fystack treasury wallet into database
 * 
 * This adds the wallet that's already configured in .env
 * so it appears in the institutional treasury page.
 */

import { PrismaClient } from '@prisma/client';
import dotenv from 'dotenv';

dotenv.config();

const prisma = new PrismaClient();

async function main() {
  console.log('═══════════════════════════════════════════════════════════════');
  console.log('  Seed Existing Fystack Wallet');
  console.log('═══════════════════════════════════════════════════════════════\n');

  const walletId = process.env.FYSTACK_TREASURY_WALLET_ID;
  const stellarPubkey = process.env.FYSTACK_STELLAR_PUBKEY;

  if (!walletId) {
    console.error('❌ FYSTACK_TREASURY_WALLET_ID not set in .env');
    process.exit(1);
  }

  console.log('Wallet ID:', walletId);
  console.log('Stellar Pubkey:', stellarPubkey || '(not set)');
  console.log();

  // Check if wallet already exists
  const existing = await prisma.mpcWallet.findUnique({
    where: { fystackWalletId: walletId },
  });

  if (existing) {
    console.log('✓ Wallet already exists in database');
    console.log('  ID:', existing.id);
    console.log('  Name:', existing.name);
    console.log('  Status:', existing.status);
    console.log('  Organization:', existing.organizationId || '(not assigned)');
    
    if (!existing.organizationId) {
      console.log('\n⚠️  Wallet exists but not assigned to any organization');
      console.log('   You need to assign it to an organization manually');
    }
    
    return;
  }

  // Find the first organization to assign to
  const organization = await prisma.organization.findFirst({
    orderBy: { createdAt: 'asc' },
  });

  if (!organization) {
    console.log('⚠️  No organizations found. Creating wallet without organization.');
    console.log('   You will need to assign it to an organization later.\n');
  } else {
    console.log('→ Assigning to organization:', organization.name);
    console.log();
  }

  // Create the wallet
  const wallet = await prisma.mpcWallet.create({
    data: {
      fystackWalletId: walletId,
      name: 'Treasury Wallet',
      stellarPublicKey: stellarPubkey || null,
      status: 'active',
      network: 'stellar-testnet',
      organizationId: organization?.id || null,
      isActive: true,
    },
  });

  console.log('✓ Wallet added to database');
  console.log('  ID:', wallet.id);
  console.log('  Fystack Wallet ID:', wallet.fystackWalletId);
  console.log('  Name:', wallet.name);
  console.log('  Status:', wallet.status);
  console.log('  Network:', wallet.network);
  console.log('  Organization:', wallet.organizationId || '(none)');
  console.log('\n═══════════════════════════════════════════════════════════════');
  console.log('  Next Steps');
  console.log('═══════════════════════════════════════════════════════════════\n');
  
  if (!organization) {
    console.log('1. Create an organization in the app');
    console.log('2. Update the wallet to assign it to your organization');
  } else {
    console.log('✓ Wallet is ready to use in Institutional Treasury page');
  }
}

main()
  .catch((error) => {
    console.error('Error:', error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
