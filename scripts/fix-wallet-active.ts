/**
 * Fix existing wallet to set isActive = true
 */

import { PrismaClient } from '@prisma/client';
import dotenv from 'dotenv';

dotenv.config();

const prisma = new PrismaClient();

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
    console.error('❌ Wallet not found in database');
    process.exit(1);
  }

  console.log('Found wallet:', wallet.name);
  console.log('Current isActive:', wallet.isActive);

  if (wallet.isActive) {
    console.log('✓ Wallet is already active');
    return;
  }

  await prisma.mpcWallet.update({
    where: { id: wallet.id },
    data: { isActive: true },
  });

  console.log('✓ Updated wallet to isActive = true');
}

main()
  .catch((error) => {
    console.error('Error:', error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
