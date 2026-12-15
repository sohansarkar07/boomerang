import { Router } from 'express';
import { fystackAdapter } from '../services/fystack-service';
import { createStellarMpcSigner } from '../services/stellar-mpc-signer';
import { getMpcWallet } from '../services/mpc-wallet-service';

export const institutionalRouter = Router();

// GET /api/institutional/balance
institutionalRouter.get('/balance', async (req, res, next) => {
  try {
    const balance = await fystackAdapter.getBalance();
    res.json({ success: true, data: balance, requestId: req.requestId });
  } catch (err) {
    if (err instanceof Error && err.message.includes('NOT_CONFIGURED')) {
      res.json({ 
        success: false, 
        error: 'NOT_CONFIGURED',
        message: 'MPC wallet integration is not configured. Set FYSTACK_ENABLED=true with valid credentials to enable institutional treasury features.',
        requestId: req.requestId 
      });
    } else {
      next(err);
    }
  }
});

// GET /api/institutional/approvals
institutionalRouter.get('/approvals', async (req, res, next) => {
  try {
    const approvals = await fystackAdapter.listApprovals();
    res.json({ success: true, data: approvals, requestId: req.requestId });
  } catch (err) {
    if (err instanceof Error && err.message.includes('NOT_CONFIGURED')) {
      res.json({ 
        success: false, 
        error: 'NOT_CONFIGURED',
        message: 'MPC wallet integration is not configured.',
        requestId: req.requestId 
      });
    } else {
      next(err);
    }
  }
});

// POST /api/institutional/approvals
institutionalRouter.post('/approvals', async (req, res, next) => {
  try {
    const { paymentId, amount } = req.body as { paymentId: string; amount: string };
    const approval = await fystackAdapter.createApproval(paymentId, amount);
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
 */
institutionalRouter.post('/sign-payment', async (req, res, next) => {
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
 */
institutionalRouter.post('/sign-escrow-deposit', async (req, res, next) => {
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
 * List all MPC wallets (shortcut to /api/mpc-wallets)
 */
institutionalRouter.get('/wallets', async (req, res, next) => {
  try {
    const walletId = process.env.FYSTACK_TREASURY_WALLET_ID;
    
    if (!walletId) {
      return res.json({
        success: false,
        error: 'NOT_CONFIGURED',
        message: 'Treasury wallet not configured',
      });
    }

    // Import dynamically to avoid circular dependencies
    const { getMpcWalletByFystackId } = await import('../services/mpc-wallet-service.js');
    const wallet = await getMpcWalletByFystackId(walletId);

    res.json({
      success: true,
      data: wallet ? [wallet] : [],
      requestId: req.requestId,
    });
  } catch (err) {
    next(err);
  }
});
