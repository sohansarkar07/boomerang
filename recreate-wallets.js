/**
 * Recreate the 2 wallets that were accidentally deleted
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function recreateWallets() {
  try {
    const orgId = 'a7d6c028-870c-418b-9e8d-7233297473ac';
    
    console.log('Recreating wallets for organization:', orgId);
    console.log('='.repeat(70));
    
    // Create Wallet 1: Treasury Wallet
    const wallet1 = await prisma.mpcWallet.create({
      data: {
        organizationId: orgId,
        fystackWalletId: '6b5d65e4-7354-48ff-b046-4f10b767a295',
        name: 'Treasury Wallet',
        stellarPublicKey: null,
        walletType: 'MPC',
        walletPurpose: 'General',
        status: 'active',
        network: 'stellar-testnet',
        isActive: true,
      }
    });
    
    console.log('✅ Created: Treasury Wallet');
    console.log('   ID:', wallet1.id);
    console.log('   Fystack ID:', wallet1.fystackWalletId);
    console.log('');
    
    // Create Wallet 2: orqesta1
    const wallet2 = await prisma.mpcWallet.create({
      data: {
        organizationId: orgId,
        fystackWalletId: 'eb49cd6a-5f7d-4ef7-b270-f182306e66ef',
        name: 'orqesta1',
        stellarPublicKey: null,
        walletType: 'MPC',
        walletPurpose: 'General',
        status: 'active', // Changed from pending to active
        network: 'stellar-testnet',
        isActive: true,
      }
    });
    
    console.log('✅ Created: orqesta1');
    console.log('   ID:', wallet2.id);
    console.log('   Fystack ID:', wallet2.fystackWalletId);
    console.log('');
    
    console.log('='.repeat(70));
    console.log('✅ DONE! Created 2 wallets');
    console.log('='.repeat(70));
    console.log('\nNow refresh your browser - wallets should appear!');
    
  } catch (error) {
    console.error('❌ Error:', error);
    if (error.code === 'P2002') {
      console.log('\n⚠️  Wallets with these Fystack IDs already exist!');
      console.log('They might be in a different organization.');
    }
  } finally {
    await prisma.$disconnect();
  }
}

recreateWallets();
