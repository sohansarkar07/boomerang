import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import { requireOrganization, requireOperator, requireMember } from '../middleware/rbac';
import { fystackAdapter } from '../services/fystack-service';
import { createStellarMpcSigner } from '../services/stellar-mpc-signer';
import { getOrganizationMpcWallets } from '../services/mpc-wallet-service';
import { logAuditEvent } from '../services/audit-service';

export const institutionalRouter = Router();

// All institutional routes require authentication and organization membership
institutionalRouter.use(requireAuth);

// GET /api/institutional/balance
// Requires: Organization member (VIEWER+)
institutionalRouter.get('/balance', requireOrganization(), requireMember(), async (req, res, next) => {
  try {
    const balance = await fystackAdapter.getBalance();
    
    // Log audit event
    await logAuditEvent({
      organizationId: req.organization!.id,
      userId: req.user!.id,
      action: 'treasury.balance_viewed',
      resourceType: 'mpc_wallet',
      metadata: { balance },
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });
    
    res.json({ success: true, data: balance, requestId: req.requestId });
  } catch (err) {
    if (err instanceof Error && err.message.includes('NOT_CONFIGURED')) {
      res.json({ 
        success: false, 
        error: {
          code: 'NOT_CONFIGURED',
          message: 'MPC wallet integration is not configured. Set FYSTACK_ENABLED=true with valid credentials to enable institutional treasury features.',
        },
        requestId: req.requestId 
      });
    } else {
      next(err);
    }
  }
});

// GET /api/institutional/approvals
// Requires: Organization member (VIEWER+)
institutionalRouter.get('/approvals', requireOrganization(), requireMember(), async (req, res, next) => {
  try {
    const approvals = await fystackAdapter.listApprovals();
    res.json({ success: true, data: approvals, requestId: req.requestId });
  } catch (err) {
    if (err instanceof Error && err.message.includes('NOT_CONFIGURED')) {
      res.json({ 
        success: false, 
        error: {
          code: 'NOT_CONFIGURED',
          message: 'MPC wallet integration is not configured.',
        },
        requestId: req.requestId 
      });
    } else {
      next(err);
    }
  }
});

// POST /api/institutional/approvals
// Requires: Operator or Admin
institutionalRouter.post('/approvals', requireOrganization(), requireOperator(), async (req, res, next) => {
  try {
    const { paymentId, amount } = req.body as { paymentId: string; amount: string };
    const approval = await fystackAdapter.createApproval(paymentId, amount);
    
    // Log audit event
    await logAuditEvent({
      organizationId: req.organization!.id,
      userId: req.user!.id,
      action: 'treasury.approval_created',
      resourceType: 'mpc_withdrawal',
      resourceId: approval.id,
      metadata: { paymentId, amount },
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });
    
    res.json({ success: true, data: approval, requestId: req.requestId });
  } catch (err) {
    next(err);
  }
});

// POST /api/institutional/approvals/:id/approve
institutionalRouter.post('/approvals/:id/approve', async (req, res, next) => {
  try {
    const approval = await fystackAdapter.approve(req.params.id!);
    res.json({ success: true, data: approval, requestId: req.requestId });
  } catch (err) {
    next(err);
  }
});

// ══════════════════════════════════════════════════════════════════════════════
// Enhanced Endpoints: MPC Transaction Signing
// ══════════════════════════════════════════════════════════════════════════════

/**
 * POST /api/institutional/sign-payment
 * Sign a Stellar payment with MPC wallet
 * Requires: Operator or Admin
 */
institutionalRouter.post('/sign-payment', requireOrganization(), requireOperator(), async (req, res, next) => {
  try {
    const { destination, amount, asset, memo, paymentId } = req.body;

    if (!destination || !amount) {
      return res.status(400).json({
        success: false,
        error: 'VALIDATION_ERROR',
        message: 'destination and amount are required',
      });
    }

    const signer = createStellarMpcSigner();
    const result = await signer.createAndSignPayment({
      destination,
      amount,
      asset: asset || 'native',
      memo,
      paymentId,
    });

    // Log audit event
    await logAuditEvent({
      organizationId: req.organization!.id,
      userId: req.user!.id,
      action: 'treasury.payment_created',
      resourceType: 'mpc_withdrawal',
      resourceId: result.withdrawalId,
      metadata: { destination, amount, asset, paymentId },
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });

    res.json({
      success: true,
      data: {
        withdrawalId: result.withdrawalId,
        approvalUrl: result.approvalUrl,
        status: result.status,
        message: 'Payment created. Requires approval in Fystack dashboard.',
      },
      requestId: req.requestId,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/institutional/sign-escrow-deposit
 * Create escrow deposit from MPC treasury wallet
 * Requires: Operator or Admin
 */
institutionalRouter.post('/sign-escrow-deposit', requireOrganization(), requireOperator(), async (req, res, next) => {
  try {
    const { paymentId, usdcAmount } = req.body;

    if (!paymentId || !usdcAmount) {
      return res.status(400).json({
        success: false,
        error: 'VALIDATION_ERROR',
        message: 'paymentId and usdcAmount are required',
      });
    }

    const contractId = process.env.ESCROW_CONTRACT_ID;
    if (!contractId) {
      return res.status(400).json({
        success: false,
        error: 'CONTRACT_NOT_CONFIGURED',
        message: 'Escrow contract not deployed',
      });
    }

    const signer = createStellarMpcSigner();
    const result = await signer.createEscrowDeposit({
      contractId,
      usdcAmount,
      paymentId,
    });

    // Log audit event
    await logAuditEvent({
      organizationId: req.organization!.id,
      userId: req.user!.id,
      action: 'treasury.escrow_deposit_created',
      resourceType: 'mpc_withdrawal',
      resourceId: result.withdrawalId,
      metadata: { paymentId, usdcAmount, contractId },
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });

    res.json({
      success: true,
      data: {
        withdrawalId: result.withdrawalId,
        approvalUrl: result.approvalUrl,
        status: result.status,
        message: 'Escrow deposit created. Requires approval in Fystack dashboard.',
      },
      requestId: req.requestId,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/institutional/wallets
 * List organization's MPC wallets
 * Requires: Organization member (VIEWER+)
 */
institutionalRouter.get('/wallets', requireOrganization(), requireMember(), async (req, res, next) => {
  try {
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
