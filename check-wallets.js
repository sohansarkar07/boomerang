/**
 * Quick script to check if wallets already exist in database
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function checkWallets() {
  try {
    console.log('Checking for existing wallets...\n');
    
    // Get all organizations
    const orgs = await prisma.organization.findMany({
      select: {
        id: true,
        name: true,
        createdAt: true,
      }
    });
    
    console.log('Organizations:');
    orgs.forEach(org => {
      console.log(`  - ${org.name} (${org.id})`);
    });
    console.log('');
    
    // Get all wallets
    const wallets = await prisma.mpcWallet.findMany({
      include: {
        organization: true,
      }
    });
    
    console.log(`Found ${wallets.length} wallets:\n`);
    
    if (wallets.length === 0) {
      console.log('No wallets found in database.');
      console.log('You need to either:');
      console.log('1. Get valid Fystack API key and sync');
      console.log('2. Manually insert wallet records');
    } else {
      wallets.forEach(wallet => {
        console.log(`Wallet: ${wallet.name}`);
        console.log(`  ID: ${wallet.id}`);
        console.log(`  Fystack ID: ${wallet.fystackWalletId}`);
        console.log(`  Organization: ${wallet.organization.name}`);
        console.log(`  Status: ${wallet.status}`);
        console.log(`  Network: ${wallet.network}`);
        console.log(`  Created: ${wallet.createdAt}`);
        console.log('');
      });
    }
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkWallets();
