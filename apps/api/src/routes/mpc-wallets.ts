/**
 * MPC Wallet Management Routes
 * 
 * Endpoints for creating and managing Fystack MPC wallets,
 * creating withdrawals, and tracking approval status.
 * 
 * All routes require authentication and organization membership.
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
  getOrganizationMpcWallets,
} from '../services/mpc-wallet-service.js';
import { requireAuth } from '../middleware/auth.js';
import { requireOrganization, requireAdmin, requireOperator, requireMember } from '../middleware/rbac.js';
import { logAuditEvent } from '../services/audit-service.js';

export const mpcWalletsRouter = Router();

// All routes require authentication and organization context
mpcWalletsRouter.use(requireAuth);
mpcWalletsRouter.use(requireOrganization());

// ══════════════════════════════════════════════════════════════════════════════
// Sync Existing Wallets from Fystack
// ══════════════════════════════════════════════════════════════════════════════

/**
 * POST /api/mpc-wallets/sync
 * Sync existing wallets from Fystack to database
 * This is useful when wallets were created outside the app
 */
mpcWalletsRouter.post('/sync', requireAdmin(), async (req, res, next) => {
  try {
    console.log('[mpc-wallets] Syncing wallets from Fystack for org:', req.organization!.id);

    // Use simple HTTP client instead of SDK
    const { createSimpleFystackClient } = await import('../services/fystack-simple.js');
    const fystackClient = createSimpleFystackClient();
    const fystackWallets = await fystackClient.listWallets();
    
    console.log(`[mpc-wallets] Found ${fystackWallets.length} wallets in Fystack`);

    const imported = [];
    const skipped = [];

    for (const wallet of fystackWallets) {
      // Check if already exists
      const existing = await getMpcWalletByFystackId(wallet.wallet_id);
      
      if (existing) {
        skipped.push(wallet.name);
        continue;
      }

      // Add to database
      const dbWallet = await createMpcWallet({
        fystackWalletId: wallet.wallet_id,
        name: wallet.name,
        stellarPublicKey: undefined, // Will be derived if needed
        status: 'active',
        network: 'stellar-testnet',
        organizationId: req.organization!.id,
      });

      imported.push(dbWallet);
      
      // Audit log
      await logAuditEvent({
        organizationId: req.organization!.id,
        userId: req.user!.id,
        action: 'mpc_wallet.synced',
        resourceType: 'mpc_wallet',
        resourceId: dbWallet.id,
        metadata: {
          fystackWalletId: dbWallet.fystackWalletId,
          name: dbWallet.name,
        },
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
      });
    }

    console.log(`[mpc-wallets] Import complete: ${imported.length} imported, ${skipped.length} skipped`);

    res.json({
      success: true,
      data: {
        imported: imported.length,
        skipped: skipped.length,
        wallets: imported,
      },
      requestId: req.requestId,
    });
  } catch (err) {
    next(err);
  }
});

// ══════════════════════════════════════════════════════════════════════════════
// Capabilities Check
// ══════════════════════════════════════════════════════════════════════════════

/**
 * GET /api/mpc-wallets/capabilities
 * Check what MPC operations are available with current API key
 */
mpcWalletsRouter.get('/capabilities', requireMember(), async (req, res, next) => {
  try {
    // Check if Fystack is configured
    const isConfigured = process.env.FYSTACK_ENABLED === 'true' && process.env.FYSTACK_API_KEY;
    
    // Always assume workspace key - let the actual API call fail if it's wallet-scoped
    // The error handling in the create endpoint will provide a clear message
    const hasWorkspaceKey = true; // We can't reliably detect this, so assume yes
    
    res.json({
      success: true,
      data: {
        canCreateWallets: isConfigured,
        canListWallets: isConfigured,
        canCreateWithdrawals: isConfigured,
        keyScope: 'workspace', // Assume workspace, actual call will error if not
        message: 'MPC wallet management available',
      },
      requestId: req.requestId,
    });
  } catch (err) {
    next(err);
  }
});

// ══════════════════════════════════════════════════════════════════════════════
// Wallet Management
// ══════════════════════════════════════════════════════════════════════════════

/**
 * POST /api/mpc-wallets
 * Create a new MPC wallet
 * Requires ADMIN role
 */
mpcWalletsRouter.post('/', requireAdmin(), async (req, res, next) => {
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

    // Store in database with organization scoping
    const dbWallet = await createMpcWallet({
      fystackWalletId: walletInfo.walletId,
      name: walletInfo.name,
      stellarPublicKey: walletInfo.stellarPublicKey || undefined,
      status: walletInfo.status,
      network: 'stellar-testnet',
      organizationId: req.organization!.id,
    });

    // Audit log
    await logAuditEvent({
      organizationId: req.organization!.id,
      userId: req.user!.id,
      action: 'mpc_wallet.created',
      resourceType: 'mpc_wallet',
      resourceId: dbWallet.id,
      metadata: {
        fystackWalletId: dbWallet.fystackWalletId,
        name: dbWallet.name,
        network: dbWallet.network,
      },
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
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
  } catch (err: any) {
    // Handle Fystack API errors with better messages
    if (err.statusCode === 403) {
      // Check for different types of 403 errors
      if (err.message?.includes('Wallet-scoped')) {
        return res.status(403).json({
          success: false,
          error: {
            code: 'INSUFFICIENT_PERMISSIONS',
            message: 'Your Fystack API key is wallet-scoped. Please use a workspace-scoped API key to create new wallets.',
          },
        });
      } else if (err.message?.includes('allows up to') || err.message?.includes('Upgrade your plan')) {
        return res.status(403).json({
          success: false,
          error: {
            code: 'FYSTACK_WALLET_LIMIT',
            message: 'Fystack wallet limit reached. ' + err.message,
          },
        });
      } else {
        return res.status(403).json({
          success: false,
          error: {
            code: 'FORBIDDEN',
            message: err.message || 'Permission denied',
          },
        });
      }
    }
    next(err);
  }
});

/**
 * GET /api/mpc-wallets/:id
 * Get MPC wallet details
 * Requires MEMBER role
 */
mpcWalletsRouter.get('/:id', requireMember(), async (req, res, next) => {
  try {
    const wallet = await getMpcWallet(req.params.id);

    if (!wallet) {
      return res.status(404).json({
        success: false,
        error: 'NOT_FOUND',
        message: 'MPC wallet not found',
      });
    }

    // Verify organization ownership
    if (wallet.organizationId !== req.organization!.id) {
      return res.status(403).json({
        success: false,
        error: 'FORBIDDEN',
        message: 'Wallet belongs to a different organization',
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
 * Requires MEMBER role
 */
mpcWalletsRouter.get('/:id/status', requireMember(), async (req, res, next) => {
  try {
    const wallet = await getMpcWallet(req.params.id);

    if (!wallet) {
      return res.status(404).json({
        success: false,
        error: 'NOT_FOUND',
        message: 'MPC wallet not found',
      });
    }

    // Verify organization ownership
    if (wallet.organizationId !== req.organization!.id) {
      return res.status(403).json({
        success: false,
        error: 'FORBIDDEN',
        message: 'Wallet belongs to a different organization',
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
 * List all MPC wallets for the current organization
 * Requires MEMBER role
 */
mpcWalletsRouter.get('/', requireMember(), async (req, res, next) => {
  try {
    // Get wallets scoped to the current organization
    const wallets = await getOrganizationMpcWallets(req.organization!.id);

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
 * Requires MEMBER role
 */
mpcWalletsRouter.get('/:id/stats', requireMember(), async (req, res, next) => {
  try {
    const wallet = await getMpcWallet(req.params.id);

    if (!wallet) {
      return res.status(404).json({
        success: false,
        error: 'NOT_FOUND',
        message: 'MPC wallet not found',
      });
    }

    // Verify organization ownership
    if (wallet.organizationId !== req.organization!.id) {
      return res.status(403).json({
        success: false,
        error: 'FORBIDDEN',
        message: 'Wallet belongs to a different organization',
      });
    }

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
 * Requires OPERATOR role
 */
mpcWalletsRouter.post('/:id/withdrawals', requireOperator(), async (req, res, next) => {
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

    // Verify organization ownership
    if (wallet.organizationId !== req.organization!.id) {
      return res.status(403).json({
        success: false,
        error: 'FORBIDDEN',
        message: 'Wallet belongs to a different organization',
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
      initiatedBy: req.user!.id,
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

    // Audit log
    await logAuditEvent({
      organizationId: req.organization!.id,
      userId: req.user!.id,
      action: 'mpc_withdrawal.created',
      resourceType: 'mpc_withdrawal',
      resourceId: dbWithdrawal.id,
      metadata: {
        fystackWithdrawalId: dbWithdrawal.fystackWithdrawalId,
        mpcWalletId: wallet.id,
        amount: amount.toString(),
        asset,
        recipientAddress,
        paymentId: paymentId || null,
      },
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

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
 * Requires MEMBER role
 */
mpcWalletsRouter.get('/:id/withdrawals', requireMember(), async (req, res, next) => {
  try {
    const wallet = await getMpcWallet(req.params.id);
    if (!wallet) {
      return res.status(404).json({
        success: false,
        error: 'NOT_FOUND',
        message: 'MPC wallet not found',
      });
    }

    // Verify organization ownership
    if (wallet.organizationId !== req.organization!.id) {
      return res.status(403).json({
        success: false,
        error: 'FORBIDDEN',
        message: 'Wallet belongs to a different organization',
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
 * Requires MEMBER role
 */
mpcWalletsRouter.get('/:walletId/withdrawals/:withdrawalId/status', requireMember(), async (req, res, next) => {
  try {
    const dbWithdrawal = await getMpcWithdrawalByFystackId(req.params.withdrawalId);

    if (!dbWithdrawal) {
      return res.status(404).json({
        success: false,
        error: 'NOT_FOUND',
        message: 'Withdrawal not found',
      });
    }

    // Verify organization ownership via wallet
    const wallet = await getMpcWallet(dbWithdrawal.mpcWalletId);
    if (!wallet || wallet.organizationId !== req.organization!.id) {
      return res.status(403).json({
        success: false,
        error: 'FORBIDDEN',
        message: 'Withdrawal belongs to a different organization',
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
 * Requires MEMBER role
 */
mpcWalletsRouter.get('/:id/balance', requireMember(), async (req, res, next) => {
  try {
    const wallet = await getMpcWallet(req.params.id);
    
    if (!wallet) {
      return res.status(404).json({
        success: false,
        error: 'NOT_FOUND',
        message: 'MPC wallet not found',
      });
    }

    // Verify organization ownership
    if (wallet.organizationId !== req.organization!.id) {
      return res.status(403).json({
        success: false,
        error: 'FORBIDDEN',
        message: 'Wallet belongs to a different organization',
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
