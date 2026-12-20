/**
 * Fix wallet organization assignment
 * Your wallets exist but are linked to wrong organization
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function fixWallets() {
  try {
    console.log('Current wallets in database:\n');
    
    const wallets = await prisma.mpcWallet.findMany({
      include: {
        organization: true,
      }
    });
    
    wallets.forEach(wallet => {
      console.log(`- ${wallet.name}`);
      console.log(`  Organization: ${wallet.organization.name} (${wallet.organizationId})`);
      console.log(`  Status: ${wallet.status}`);
      console.log('');
    });
    
    console.log('\n' + '='.repeat(70));
    console.log('From the browser console, what is your current organization ID?');
    console.log('Run: localStorage.getItem("current_organization_id")');
    console.log('='.repeat(70));
    console.log('\nIf your current org ID is: fdfb69c1-41d7-4971-b2fc-cf587a253868');
    console.log('I can update the wallets to belong to that organization.');
    console.log('\nShould I proceed? (This will make the wallets visible in your UI)');
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

fixWallets();
