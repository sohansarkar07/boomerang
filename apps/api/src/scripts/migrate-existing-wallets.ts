/**
 * Data Migration Script: Populate organizationId for existing MPC wallets
 * 
 * This script handles the migration of pre-auth MPC wallets to organization-scoped wallets.
 * 
 * Strategy:
 * 1. Find all MPC wallets with null organizationId
 * 2. For each wallet, either:
 *    a. Assign to an existing organization (if only one exists)
 *    b. Create a default organization and assign
 *    c. Skip and log (if multiple orgs exist - requires manual assignment)
 * 
 * Usage:
 *   tsx apps/api/src/scripts/migrate-existing-wallets.ts
 */

import { config } from 'dotenv';
import { resolve } from 'path';
import { PrismaClient } from '@prisma/client';

// Load .env from project root
config({ path: resolve(__dirname, '../../../../.env') });

const prisma = new PrismaClient();

async function migrateExistingWallets() {
  console.log('[migration] Starting MPC wallet organization migration...\n');

  try {
    // Find wallets without organizationId
    const walletsWithoutOrg = await prisma.mpcWallet.findMany({
      where: {
        organizationId: null,
      },
      include: {
        withdrawals: true,
      },
    });

    if (walletsWithoutOrg.length === 0) {
      console.log('✅ No wallets need migration. All wallets are already assigned to organizations.\n');
      return;
    }

    console.log(`📊 Found ${walletsWithoutOrg.length} wallet(s) without organization assignment:\n`);
    
    for (const wallet of walletsWithoutOrg) {
      console.log(`  - ${wallet.name} (ID: ${wallet.id}, Fystack: ${wallet.fystackWalletId})`);
      console.log(`    Status: ${wallet.status}, Withdrawals: ${wallet.withdrawals.length}`);
    }

    console.log('');

    // Check existing organizations
    const organizations = await prisma.organization.findMany({
      include: {
        members: true,
      },
    });

    if (organizations.length === 0) {
      console.log('⚠️  No organizations exist yet. Please create an organization first.');
      console.log('   Options:');
      console.log('   1. Register a user via POST /api/auth/register');
      console.log('   2. Create an organization via POST /api/organizations');
      console.log('   3. Run this script again after organization creation\n');
      return;
    }

    console.log(`📊 Found ${organizations.length} existing organization(s):\n`);
    
    for (const org of organizations) {
      console.log(`  - ${org.name} (ID: ${org.id})`);
      console.log(`    Members: ${org.members.length}`);
    }

    console.log('');

    // Migration strategy
    if (organizations.length === 1) {
      // Only one organization - assign all wallets to it
      const targetOrg = organizations[0];
      
      console.log(`✅ Single organization detected: "${targetOrg.name}"`);
      console.log(`   Assigning all ${walletsWithoutOrg.length} wallet(s) to this organization...\n`);

      let updated = 0;

      for (const wallet of walletsWithoutOrg) {
        await prisma.mpcWallet.update({
          where: { id: wallet.id },
          data: { organizationId: targetOrg.id },
        });

        console.log(`  ✓ ${wallet.name} → ${targetOrg.name}`);
        updated++;
      }

      console.log(`\n✅ Migration complete! Updated ${updated} wallet(s).\n`);
    } else {
      // Multiple organizations - require manual assignment
      console.log('⚠️  Multiple organizations detected. Manual assignment required.');
      console.log('   Please update wallets individually using SQL:\n');

      for (const wallet of walletsWithoutOrg) {
        console.log(`   UPDATE "MpcWallet" SET "organizationId" = '<org_id>' WHERE id = '${wallet.id}';`);
      }

      console.log('');
      console.log('   Or create a new organization for these wallets and assign them accordingly.\n');
    }

    // Check for orphaned withdrawals (withdrawals without initiatedBy)
    const withdrawalsWithoutInitiator = await prisma.mpcWithdrawal.findMany({
      where: {
        initiatedBy: null,
      },
      include: {
        wallet: true,
      },
    });

    if (withdrawalsWithoutInitiator.length > 0) {
      console.log(`\n📊 Found ${withdrawalsWithoutInitiator.length} withdrawal(s) without initiator (initiatedBy is null):`);
      console.log('   These withdrawals were created before user tracking was implemented.');
      console.log('   They will continue to function normally but won\'t have audit trail.\n');

      for (const withdrawal of withdrawalsWithoutInitiator) {
        console.log(`  - Withdrawal ${withdrawal.id} (Wallet: ${withdrawal.wallet.name})`);
        console.log(`    Amount: ${withdrawal.amount} ${withdrawal.asset}, Status: ${withdrawal.status}`);
      }

      console.log('');
    }

  } catch (error) {
    console.error('❌ Migration failed:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Run migration
migrateExistingWallets()
  .then(() => {
    console.log('✅ Migration script completed successfully.');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Migration script failed:', error);
    process.exit(1);
  });
