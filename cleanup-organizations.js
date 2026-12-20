/**
 * Clean up duplicate organizations
 * Keep only: a7d6c028-870c-418b-9e8d-7233297473ac
 * Delete all others
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function cleanupOrganizations() {
  try {
    // The organization to KEEP
    const keepOrgId = 'a7d6c028-870c-418b-9e8d-7233297473ac';
    
    console.log('🔍 Checking organizations...\n');
    
    // Get all organizations
    const allOrgs = await prisma.organization.findMany({
      include: {
        _count: {
          select: {
            members: true,
            mpcWallets: true,
          }
        }
      }
    });
    
    console.log(`Found ${allOrgs.length} organizations:\n`);
    
    const keepOrg = allOrgs.find(o => o.id === keepOrgId);
    const deleteOrgs = allOrgs.filter(o => o.id !== keepOrgId);
    
    if (keepOrg) {
      console.log('✅ KEEPING:');
      console.log(`   ${keepOrg.name} (${keepOrg.id})`);
      console.log(`   Members: ${keepOrg._count.members}, Wallets: ${keepOrg._count.mpcWallets}\n`);
    }
    
    console.log(`🗑️  DELETING ${deleteOrgs.length} organizations:\n`);
    deleteOrgs.forEach(org => {
      console.log(`   - ${org.name} (${org.id})`);
      console.log(`     Members: ${org._count.members}, Wallets: ${org._count.mpcWallets}`);
    });
    
    console.log('\n' + '='.repeat(70));
    console.log('⚠️  WARNING: This will permanently delete these organizations!');
    console.log('='.repeat(70));
    console.log('\nDeleting in 2 seconds...\n');
    
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Delete all organizations except the one to keep
    const result = await prisma.organization.deleteMany({
      where: {
        id: {
          not: keepOrgId
        }
      }
    });
    
    console.log(`✅ Deleted ${result.count} organizations!\n`);
    
    // Update localStorage organization to the correct one
    console.log('='.repeat(70));
    console.log('📝 IMPORTANT: Update your browser localStorage');
    console.log('='.repeat(70));
    console.log('\n1. Open browser console (F12)');
    console.log('2. Run this command:\n');
    console.log(`   localStorage.setItem("current_organization_id", "${keepOrgId}")`);
    console.log('\n3. Refresh the page\n');
    console.log('='.repeat(70));
    
  } catch (error) {
    console.error('❌ Error:', error);
    console.log('\nIf you see foreign key constraint errors, it means some');
    console.log('organizations have related data (members, wallets, etc.)');
    console.log('The database will not delete them to prevent data loss.');
  } finally {
    await prisma.$disconnect();
  }
}

cleanupOrganizations();
