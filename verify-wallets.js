/**
 * Verify wallets are correctly assigned to organization
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function verifyWallets() {
  try {
    const orgId = 'a7d6c028-870c-418b-9e8d-7233297473ac';
    
    console.log('Checking wallets for organization:', orgId);
    console.log('='.repeat(70));
    
    const org = await prisma.organization.findUnique({
      where: { id: orgId },
      include: {
        mpcWallets: true,
        members: {
          include: {
            user: true
          }
        }
      }
    });
    
    if (!org) {
      console.log('❌ Organization not found!');
      return;
    }
    
    console.log('\n✅ Organization Found:');
    console.log('   Name:', org.name);
    console.log('   ID:', org.id);
    console.log('   Members:', org.members.length);
    console.log('   Wallets:', org.mpcWallets.length);
    console.log('');
    
    if (org.mpcWallets.length === 0) {
      console.log('❌ NO WALLETS found for this organization!');
      console.log('\nLet me check if wallets exist in other organizations...\n');
      
      const allWallets = await prisma.mpcWallet.findMany({
        include: {
          organization: true
        }
      });
      
      console.log(`Found ${allWallets.length} total wallets in database:\n`);
      allWallets.forEach(w => {
        console.log(`- ${w.name}`);
        console.log(`  Org: ${w.organization.name} (${w.organizationId})`);
        console.log(`  Status: ${w.status}`);
        console.log(`  Active: ${w.isActive}`);
        console.log('');
      });
    } else {
      console.log('✅ Wallets in this organization:\n');
      org.mpcWallets.forEach(w => {
        console.log(`- ${w.name}`);
        console.log(`  ID: ${w.id}`);
        console.log(`  Fystack ID: ${w.fystackWalletId}`);
        console.log(`  Status: ${w.status}`);
        console.log(`  Active: ${w.isActive}`);
        console.log(`  Created: ${w.createdAt}`);
        console.log('');
      });
    }
    
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

verifyWallets();
