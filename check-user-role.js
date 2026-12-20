/**
 * Check user role in organization
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function checkUserRole() {
  try {
    const orgId = 'a7d6c028-870c-418b-9e8d-7233297473ac';
    
    console.log('Checking members for organization:', orgId);
    console.log('='.repeat(70));
    
    const members = await prisma.organizationMember.findMany({
      where: {
        organizationId: orgId,
        status: 'ACTIVE'
      },
      include: {
        user: true
      }
    });
    
    console.log(`\nFound ${members.length} member(s):\n`);
    
    members.forEach(member => {
      console.log(`User: ${member.user.email}`);
      console.log(`  Name: ${member.user.name || 'N/A'}`);
      console.log(`  Role: ${member.role}`);
      console.log(`  Status: ${member.status}`);
      console.log(`  User ID: ${member.userId}`);
      console.log(`  Is Admin: ${member.role === 'ADMIN' ? '✅ YES' : '❌ NO'}`);
      console.log('');
    });
    
    console.log('='.repeat(70));
    const hasAdmin = members.some(m => m.role === 'ADMIN');
    if (!hasAdmin) {
      console.log('⚠️  NO ADMIN USERS FOUND!');
      console.log('The Members button will NOT show because no one is admin.');
      console.log('\nTo set a user as admin, I can create a script.');
    } else {
      console.log('✅ Admin user(s) exist. Members button should show.');
    }
    console.log('='.repeat(70));
    
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkUserRole();
