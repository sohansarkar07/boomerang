/**
 * Update wallet to correct organization ID
 */

import { PrismaClient } from '@prisma/client';
import dotenv from 'dotenv';

dotenv.config();

const prisma = new PrismaClient();

const CORRECT_ORG_ID = 'a7d6c028-870c-418b-9e8d-7233297473ac';

async function main() {
  const walletId = process.env.FYSTACK_TREASURY_WALLET_ID;

  if (!walletId) {
    console.error('❌ FYSTACK_TREASURY_WALLET_ID not set');
    process.exit(1);
  }

  const wallet = await prisma.mpcWallet.findUnique({
    where: { fystackWalletId: walletId },
  });

  if (!wallet) {
    console.error('❌ Wallet not found');
    process.exit(1);
  }

  console.log('Found wallet:', wallet.name);
  console.log('Current organization ID:', wallet.organizationId);
  console.log('Target organization ID:', CORRECT_ORG_ID);

  if (wallet.organizationId === CORRECT_ORG_ID) {
    console.log('✓ Wallet is already assigned to correct organization');
    return;
  }

  await prisma.mpcWallet.update({
    where: { id: wallet.id },
    data: { organizationId: CORRECT_ORG_ID },
  });

  console.log('✓ Updated wallet organization ID');
}

main()
  .catch((error) => {
    console.error('Error:', error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
