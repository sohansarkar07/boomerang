/**
 * Update wallet organization to match current logged-in org
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function updateWalletOrganization() {
  try {
    // The organization we're keeping
    const currentOrgId = 'a7d6c028-870c-418b-9e8d-7233297473ac';
    
    // Check if organization exists
    const org = await prisma.organization.findUnique({
      where: { id: currentOrgId }
    });
    
    if (!org) {
      console.error('❌ Organization not found:', currentOrgId);
      return;
    }
    
    console.log(`✅ Found organization: ${org.name}\n`);
    
    // Get wallets with wrong org
    const walletsToUpdate = await prisma.mpcWallet.findMany({
      where: {
        organizationId: {
          not: currentOrgId
        }
      }
    });
    
    console.log(`Found ${walletsToUpdate.length} wallets to update:\n`);
    
    // Update each wallet
    for (const wallet of walletsToUpdate) {
      console.log(`Updating: ${wallet.name}`);
      console.log(`  From org: ${wallet.organizationId}`);
      console.log(`  To org: ${currentOrgId}`);
      
      await prisma.mpcWallet.update({
        where: { id: wallet.id },
        data: { organizationId: currentOrgId }
      });
      
      console.log(`  ✅ Updated!\n`);
    }
    
    console.log('='.repeat(70));
    console.log('✅ ALL DONE!');
    console.log('='.repeat(70));
    console.log('\nNow refresh your browser and your wallets should appear!');
    console.log('Go to: /institutional page');
    
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

updateWalletOrganization();
