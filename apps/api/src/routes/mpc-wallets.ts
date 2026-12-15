/**
 * MPC Wallet Management Routes
 * 
 * Endpoints for creating and managing Fystack MPC wallets,
 * creating withdrawals, and tracking approval status.
 */

import { Router } from 'express';
import { createFystackService } from '../services/fystack-service.real.js';
import {
  createMpcWallet,
  getMpcWallet,
  getMpcWalletByFystackId,
  listActiveMpcWallets,
  updateMpcWalletStatus,
  createMpcWithdrawal,
  getMpcWithdrawalByFystackId,
  listPendingMpcWithdrawals,
  updateMpcWithdrawalByFystackId,
  linkPaymentToMpcWithdrawal,
  getMpcWalletStats,
} from '../services/mpc-wallet-service.js';

export const mpcWalletsRouter = Router();

// ══════════════════════════════════════════════════════════════════════════════
// Wallet Management
// ══════════════════════════════════════════════════════════════════════════════

/**
 * POST /api/mpc-wallets
 * Create a new MPC wallet
 */
mpcWalletsRouter.post('/', async (req, res, next) => {
  try {
    const { name } = req.body;

    if (!name || typeof name !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'VALIDATION_ERROR',
        message: 'Wallet name is required',
      });
    }

    // Create MPC wallet via Fystack
    const fystackService = createFystackService();
    const walletInfo = await fystackService.createMpcWallet(name);

    // Store in database
    const dbWallet = await createMpcWallet({
      fystackWalletId: walletInfo.walletId,
      name: walletInfo.name,
      stellarPublicKey: walletInfo.stellarPublicKey || undefined,
      status: walletInfo.status,
      network: 'stellar-testnet',
    });

    res.json({
      success: true,
      data: {
        id: dbWallet.id,
        fystackWalletId: dbWallet.fystackWalletId,
        name: dbWallet.name,
        stellarPublicKey: dbWallet.stellarPublicKey,
        status: dbWallet.status,
        network: dbWallet.network,
        createdAt: dbWallet.createdAt.toISOString(),
        message: 'MPC wallet creation initiated. Poll status endpoint until success.',
      },
      requestId: req.requestId,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/mpc-wallets/:id
 * Get MPC wallet details
 */
mpcWalletsRouter.get('/:id', async (req, res, next) => {
  try {
    const wallet = await getMpcWallet(req.params.id);

    if (!wallet) {
      return res.status(404).json({
        success: false,
        error: 'NOT_FOUND',
        message: 'MPC wallet not found',
      });
    }

    res.json({
      success: true,
      data: wallet,
      requestId: req.requestId,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/mpc-wallets/:id/status
 * Poll MPC wallet creation status
 */
mpcWalletsRouter.get('/:id/status', async (req, res, next) => {
  try {
    const wallet = await getMpcWallet(req.params.id);

    if (!wallet) {
      return res.status(404).json({
        success: false,
        error: 'NOT_FOUND',
        message: 'MPC wallet not found',
      });
    }

    // If still pending, check with Fystack
    if (wallet.status === 'pending') {
      const fystackService = createFystackService();
      const statusResult = await fystackService.getWalletCreationStatus(wallet.fystackWalletId);

      if (statusResult.status !== 'pending') {
        // Update database
        await updateMpcWalletStatus(wallet.fystackWalletId, statusResult.status as any);

        // If successful, try to derive Stellar address
        if (statusResult.status === 'success') {
          const stellarAddress = await fystackService.deriveStellarAddress(wallet.fystackWalletId);
          if (stellarAddress) {
            await updateMpcWalletStatus(wallet.fystackWalletId, 'active', stellarAddress);
          }
        }

        return res.json({
          success: true,
          data: {
            status: statusResult.status,
            message: statusResult.status === 'success' 
              ? 'MPC wallet provisioned successfully' 
              : 'MPC wallet creation failed',
          },
          requestId: req.requestId,
        });
      }
    }

    res.json({
      success: true,
      data: {
        status: wallet.status,
        stellarPublicKey: wallet.stellarPublicKey,
      },
      requestId: req.requestId,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/mpc-wallets
 * List all active MPC wallets
 */
mpcWalletsRouter.get('/', async (req, res, next) => {
  try {
    const wallets = await listActiveMpcWallets();

    res.json({
      success: true,
      data: wallets,
      requestId: req.requestId,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/mpc-wallets/:id/stats
 * Get wallet statistics
 */
mpcWalletsRouter.get('/:id/stats', async (req, res, next) => {
  try {
    const stats = await getMpcWalletStats(req.params.id);

    res.json({
      success: true,
      data: stats,
      requestId: req.requestId,
    });
  } catch (err) {
    next(err);
  }
});

// ══════════════════════════════════════════════════════════════════════════════
// Withdrawals / Approvals
// ══════════════════════════════════════════════════════════════════════════════

/**
 * POST /api/mpc-wallets/:id/withdrawals
 * Create a withdrawal request (requires dashboard approval)
 */
mpcWalletsRouter.post('/:id/withdrawals', async (req, res, next) => {
  try {
    const { asset, amount, recipientAddress, paymentId, notes } = req.body;

    // Validate inputs
    if (!asset || !amount || !recipientAddress) {
      return res.status(400).json({
        success: false,
        error: 'VALIDATION_ERROR',
        message: 'asset, amount, and recipientAddress are required',
      });
    }

    const wallet = await getMpcWallet(req.params.id);
    if (!wallet) {
      return res.status(404).json({
        success: false,
        error: 'NOT_FOUND',
        message: 'MPC wallet not found',
      });
    }

    if (wallet.status !== 'active' && wallet.status !== 'success') {
      return res.status(400).json({
        success: false,
        error: 'WALLET_NOT_ACTIVE',
        message: 'MPC wallet is not active. Current status: ' + wallet.status,
      });
    }

    // Create withdrawal via Fystack
    const fystackService = createFystackService();
    const withdrawal = await fystackService.createWithdrawal({
      asset,
      amount,
      recipientAddress,
      paymentId,
      notes,
    });

    // Store in database
    const dbWithdrawal = await createMpcWithdrawal({
      fystackWithdrawalId: withdrawal.withdrawalId,
      mpcWalletId: wallet.id,
      paymentId: paymentId || undefined,
      amount,
      asset,
      network: 'stellar-testnet',
      recipientAddress,
      status: withdrawal.status.toUpperCase(),
      approvalUrl: withdrawal.approvalUrl || undefined,
      notes: notes || undefined,
      autoApproved: withdrawal.currentApprovals >= withdrawal.requiredApprovers,
    });

    // Link to payment if provided
    if (paymentId) {
      await linkPaymentToMpcWithdrawal(
        paymentId,
        wallet.id,
        dbWithdrawal.id,
        withdrawal.status.toUpperCase()
      );
    }

    res.json({
      success: true,
      data: {
        id: dbWithdrawal.id,
        fystackWithdrawalId: dbWithdrawal.fystackWithdrawalId,
        amount: dbWithdrawal.amount.toString(),
        asset: dbWithdrawal.asset,
        recipientAddress: dbWithdrawal.recipientAddress,
        status: dbWithdrawal.status,
        approvalUrl: dbWithdrawal.approvalUrl,
        requiredApprovers: withdrawal.requiredApprovers,
        currentApprovals: withdrawal.currentApprovals,
        message: withdrawal.approvalUrl 
          ? 'Withdrawal created. Requires approval in Fystack dashboard.'
          : 'Withdrawal created and auto-approved.',
      },
      requestId: req.requestId,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/mpc-wallets/:id/withdrawals
 * List pending withdrawals for a wallet
 */
mpcWalletsRouter.get('/:id/withdrawals', async (req, res, next) => {
  try {
    const wallet = await getMpcWallet(req.params.id);
    if (!wallet) {
      return res.status(404).json({
        success: false,
        error: 'NOT_FOUND',
        message: 'MPC wallet not found',
      });
    }

    const withdrawals = await listPendingMpcWithdrawals(wallet.id);

    res.json({
      success: true,
      data: withdrawals,
      requestId: req.requestId,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/mpc-wallets/:walletId/withdrawals/:withdrawalId/status
 * Poll withdrawal status
 */
mpcWalletsRouter.get('/:walletId/withdrawals/:withdrawalId/status', async (req, res, next) => {
  try {
    const dbWithdrawal = await getMpcWithdrawalByFystackId(req.params.withdrawalId);

    if (!dbWithdrawal) {
      return res.status(404).json({
        success: false,
        error: 'NOT_FOUND',
        message: 'Withdrawal not found',
      });
    }

    // Query Fystack for latest status
    const fystackService = createFystackService();
    const withdrawal = await fystackService.getWithdrawalStatus(dbWithdrawal.fystackWithdrawalId);

    // Update database if status changed
    if (withdrawal.status.toUpperCase() !== dbWithdrawal.status) {
      await updateMpcWithdrawalByFystackId(dbWithdrawal.fystackWithdrawalId, {
        status: withdrawal.status.toUpperCase(),
        txHash: withdrawal.txHash || undefined,
        completedAt: withdrawal.completedAt ? new Date(withdrawal.completedAt) : undefined,
      });
    }

    res.json({
      success: true,
      data: {
        id: dbWithdrawal.id,
        fystackWithdrawalId: dbWithdrawal.fystackWithdrawalId,
        status: withdrawal.status,
        currentApprovals: withdrawal.currentApprovals,
        requiredApprovers: withdrawal.requiredApprovers,
        txHash: withdrawal.txHash,
        approvalUrl: withdrawal.approvalUrl,
        completedAt: withdrawal.completedAt,
      },
      requestId: req.requestId,
    });
  } catch (err) {
    next(err);
  }
});

// ══════════════════════════════════════════════════════════════════════════════
// Balance Queries
// ══════════════════════════════════════════════════════════════════════════════

/**
 * GET /api/mpc-wallets/:id/balance
 * Get real-time wallet balance from Stellar
 */
mpcWalletsRouter.get('/:id/balance', async (req, res, next) => {
  try {
    const wallet = await getMpcWallet(req.params.id);
    
    if (!wallet) {
      return res.status(404).json({
        success: false,
        error: 'NOT_FOUND',
        message: 'MPC wallet not found',
      });
    }

    if (!wallet.stellarPublicKey) {
      return res.status(400).json({
        success: false,
        error: 'NO_STELLAR_ADDRESS',
        message: 'Stellar public key not configured for this wallet',
      });
    }

    // Query Stellar Horizon for balance
    const fystackService = createFystackService();
    const balance = await fystackService.getBalance();

    res.json({
      success: true,
      data: balance,
      requestId: req.requestId,
    });
  } catch (err) {
    next(err);
  }
});
