/**
 * MPC Wallet Database Service
 * 
 * Manages MPC wallet records and withdrawal tracking in PostgreSQL.
 * Works alongside fystack-service.real.ts to provide persistent storage.
 */

import { PrismaClient } from '@prisma/client';
import { prisma } from '../lib/prisma';

export interface CreateMpcWalletData {
  organizationId: string;
  fystackWalletId: string;
  name: string;
  stellarPublicKey?: string;
  walletType?: string;
  walletPurpose?: string;
  status: 'pending' | 'success' | 'error' | 'active';
  network?: string;
}

export interface CreateMpcWithdrawalData {
  fystackWithdrawalId: string;
  mpcWalletId: string;
  initiatedBy?: string;
  paymentId?: string;
  amount: string;
  asset: string;
  network: string;
  recipientAddress: string;
  status: string;
  approvalUrl?: string;
  notes?: string;
  autoApproved?: boolean;
}

export interface UpdateMpcWithdrawalData {
  status?: string;
  txHash?: string;
  errorReason?: string;
  completedAt?: Date;
}

// ══════════════════════════════════════════════════════════════════════════════
// MPC Wallet CRUD
// ══════════════════════════════════════════════════════════════════════════════

export async function createMpcWallet(data: CreateMpcWalletData) {
  return await prisma.mpcWallet.create({
    data: {
      organizationId: data.organizationId,
      fystackWalletId: data.fystackWalletId,
      name: data.name,
      stellarPublicKey: data.stellarPublicKey || null,
      walletType: data.walletType || 'MPC',
      walletPurpose: data.walletPurpose || 'General',
      status: data.status,
      network: data.network || 'stellar-testnet',
      isActive: true,
    },
  });
}

export async function getMpcWallet(id: string) {
  return await prisma.mpcWallet.findUnique({
    where: { id },
    include: {
      organization: true,
      withdrawals: {
        orderBy: { createdAt: 'desc' },
        take: 10,
      },
    },
  });
}

export async function getMpcWalletByFystackId(fystackWalletId: string) {
  return await prisma.mpcWallet.findUnique({
    where: { fystackWalletId },
    include: {
      organization: true,
      withdrawals: {
        orderBy: { createdAt: 'desc' },
        take: 10,
      },
    },
  });
}

export async function getOrganizationMpcWallets(organizationId: string) {
  console.log('[mpc-wallet-service] Getting wallets for organization:', organizationId);
  const wallets = await prisma.mpcWallet.findMany({
    where: { organizationId, isActive: true },
    orderBy: { createdAt: 'desc' },
  });
  console.log('[mpc-wallet-service] Found', wallets.length, 'wallets');
  return wallets;
}

export async function listActiveMpcWallets() {
  return await prisma.mpcWallet.findMany({
    where: { isActive: true },
    orderBy: { createdAt: 'desc' },
  });
}

export async function updateMpcWallet(id: string, data: Partial<CreateMpcWalletData>) {
  return await prisma.mpcWallet.update({
    where: { id },
    data: {
      ...data,
      updatedAt: new Date(),
    },
  });
}

export async function updateMpcWalletStatus(
  fystackWalletId: string,
  status: 'pending' | 'success' | 'error' | 'active',
  stellarPublicKey?: string
) {
  return await prisma.mpcWallet.update({
    where: { fystackWalletId },
    data: {
      status,
      stellarPublicKey: stellarPublicKey || undefined,
      updatedAt: new Date(),
    },
  });
}

// ══════════════════════════════════════════════════════════════════════════════
// MPC Withdrawal CRUD
// ══════════════════════════════════════════════════════════════════════════════

export async function createMpcWithdrawal(data: CreateMpcWithdrawalData) {
  return await prisma.mpcWithdrawal.create({
    data: {
      fystackWithdrawalId: data.fystackWithdrawalId,
      mpcWalletId: data.mpcWalletId,
      initiatedBy: data.initiatedBy || null,
      paymentId: data.paymentId || null,
      amount: data.amount,
      asset: data.asset,
      network: data.network,
      recipientAddress: data.recipientAddress,
      status: data.status,
      approvalUrl: data.approvalUrl || null,
      notes: data.notes || null,
      autoApproved: data.autoApproved || false,
    },
  });
}

export async function getMpcWithdrawal(id: string) {
  return await prisma.mpcWithdrawal.findUnique({
    where: { id },
    include: {
      mpcWallet: true,
      payment: true,
    },
  });
}

export async function getMpcWithdrawalByFystackId(fystackWithdrawalId: string) {
  return await prisma.mpcWithdrawal.findUnique({
    where: { fystackWithdrawalId },
    include: {
      mpcWallet: true,
      payment: true,
    },
  });
}

export async function listPendingMpcWithdrawals(mpcWalletId?: string) {
  return await prisma.mpcWithdrawal.findMany({
    where: {
      mpcWalletId,
      status: {
        in: ['PENDING_APPROVAL', 'PENDING', 'EXECUTED'],
      },
    },
    include: {
      mpcWallet: true,
      payment: true,
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function updateMpcWithdrawal(id: string, data: UpdateMpcWithdrawalData) {
  const updateData: any = {
    ...data,
    updatedAt: new Date(),
  };

  if (data.completedAt) {
    updateData.completedAt = data.completedAt;
  }

  return await prisma.mpcWithdrawal.update({
    where: { id },
    data: updateData,
  });
}

export async function updateMpcWithdrawalByFystackId(
  fystackWithdrawalId: string,
  data: UpdateMpcWithdrawalData
) {
  return await prisma.mpcWithdrawal.update({
    where: { fystackWithdrawalId },
    data: {
      ...data,
      updatedAt: new Date(),
      completedAt: data.completedAt || undefined,
    },
  });
}

// ══════════════════════════════════════════════════════════════════════════════
// Payment Linking
// ══════════════════════════════════════════════════════════════════════════════

export async function linkPaymentToMpcWithdrawal(
  paymentId: string,
  mpcWalletId: string,
  mpcWithdrawalId: string,
  approvalStatus: string
) {
  return await prisma.payment.update({
    where: { id: paymentId },
    data: {
      mpcWalletId,
      mpcWithdrawalId,
      mpcApprovalStatus: approvalStatus,
      updatedAt: new Date(),
    },
  });
}

export async function updatePaymentMpcStatus(
  paymentId: string,
  approvalStatus: string,
  treasuryPaid?: boolean
) {
  return await prisma.payment.update({
    where: { id: paymentId },
    data: {
      mpcApprovalStatus: approvalStatus,
      mpcTreasuryPaid: treasuryPaid !== undefined ? treasuryPaid : undefined,
      updatedAt: new Date(),
    },
  });
}

// ══════════════════════════════════════════════════════════════════════════════
// Analytics & Reporting
// ══════════════════════════════════════════════════════════════════════════════

export async function getMpcWalletStats(mpcWalletId: string) {
  const withdrawals = await prisma.mpcWithdrawal.findMany({
    where: { mpcWalletId },
  });

  const totalWithdrawals = withdrawals.length;
  const pendingApproval = withdrawals.filter(w => w.status === 'PENDING_APPROVAL').length;
  const executed = withdrawals.filter(w => w.status === 'SUCCESS' || w.status === 'EXECUTED').length;
  const failed = withdrawals.filter(w => w.status === 'FAILED').length;

  const totalAmount = withdrawals
    .filter(w => w.status === 'SUCCESS' || w.status === 'EXECUTED')
    .reduce((sum, w) => sum + parseFloat(w.amount.toString()), 0);

  return {
    totalWithdrawals,
    pendingApproval,
    executed,
    failed,
    totalAmount: totalAmount.toFixed(6),
  };
}

// ══════════════════════════════════════════════════════════════════════════════
// Cleanup & Export
// ══════════════════════════════════════════════════════════════════════════════

export async function disconnectPrisma() {
  await prisma.$disconnect();
}

export { prisma };
