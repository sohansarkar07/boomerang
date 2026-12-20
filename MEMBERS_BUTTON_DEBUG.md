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
      console.log('');
    });
    
    console.log('='.repeat(70));
    console.log('To make a user ADMIN:');
    console.log('='.repeat(70));
    console.log('Run: node set-admin.js <user-email>');
    
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkUserRole();
