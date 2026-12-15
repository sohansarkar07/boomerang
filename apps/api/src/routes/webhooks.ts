/**
 * Webhook Endpoints
 * 
 * Handles incoming webhooks from external services:
 * - Fystack: Withdrawal status updates, approval notifications
 * - Gaian: Payment provider status updates
 * 
 * Security: All webhooks must be verified before processing
 */

import { Router } from 'express';
import { verifyEd25519 } from '@fystack/sdk';
import { createFystackService } from '../services/fystack-service.real.js';
import {
  getMpcWithdrawalByFystackId,
  updateMpcWithdrawalByFystackId,
  updatePaymentMpcStatus,
} from '../services/mpc-wallet-service.js';

export const webhooksRouter = Router();

// ══════════════════════════════════════════════════════════════════════════════
// Fystack Webhooks
// ══════════════════════════════════════════════════════════════════════════════

/**
 * POST /api/webhooks/fystack
 * Handle Fystack webhook events
 * 
 * Events:
 * - withdrawal.created
 * - withdrawal.pending_approval
 * - withdrawal.approved
 * - withdrawal.denied
 * - withdrawal.executed
 * - withdrawal.failed
 * - wallet.created
 * - wallet.updated
 */
webhooksRouter.post('/fystack', async (req, res, next) => {
  try {
    const signature = req.headers['x-webhook-signature'] as string;
    const event = req.body;

    if (!signature) {
      return res.status(401).json({
        success: false,
        error: 'MISSING_SIGNATURE',
        message: 'X-Webhook-Signature header required',
      });
    }

    // Verify webhook signature
    const workspaceId = process.env.FYSTACK_WORKSPACE_ID!;
    const fystackService = createFystackService();
    
    // Get workspace public key for verification
    const sdk = (fystackService as any).sdk;
    const { public_key } = await sdk.getWebhookPublicKey(workspaceId);

    // Verify Ed25519 signature
    const isValid = verifyEd25519(public_key, event, signature);

    if (!isValid) {
      console.error('[webhook] Fystack webhook signature verification failed');
      return res.status(401).json({
        success: false,
        error: 'INVALID_SIGNATURE',
        message: 'Webhook signature verification failed',
      });
    }

    console.log('[webhook] Fystack event received:', event.event_type);
    console.log('[webhook] Event ID:', event.id);

    // Check for duplicate events
    const { PrismaClient } = await import('@prisma/client');
    const prisma = new PrismaClient();

    const existing = await prisma.duplicateWebhookLog.findUnique({
      where: { eventId: event.id },
    });

    if (existing) {
      console.log('[webhook] Duplicate event detected, ignoring');
      return res.json({ success: true, message: 'Duplicate event ignored' });
    }

    // Log event
    await prisma.duplicateWebhookLog.create({
      data: {
        eventId: event.id,
        source: 'fystack',
      },
    });

    // Process event based on type
    const eventType = event.event_type;

    if (eventType.startsWith('withdrawal.')) {
      await handleWithdrawalEvent(event);
    } else if (eventType.startsWith('wallet.')) {
      await handleWalletEvent(event);
    } else {
      console.log('[webhook] Unknown event type:', eventType);
    }

    res.json({ success: true, message: 'Webhook processed' });
  } catch (err) {
    console.error('[webhook] Error processing Fystack webhook:', err);
    next(err);
  }
});

/**
 * Handle withdrawal status events
 */
async function handleWithdrawalEvent(event: any): Promise<void> {
  const withdrawalId = event.data?.withdrawal_id;
  
  if (!withdrawalId) {
    console.warn('[webhook] Withdrawal event missing withdrawal_id');
    return;
  }

  // Find withdrawal in database
  const withdrawal = await getMpcWithdrawalByFystackId(withdrawalId);

  if (!withdrawal) {
    console.warn('[webhook] Withdrawal not found in database:', withdrawalId);
    return;
  }

  const eventType = event.event_type;
  let newStatus: string | undefined;
  let txHash: string | undefined;
  let errorReason: string | undefined;
  let completedAt: Date | undefined;

  switch (eventType) {
    case 'withdrawal.created':
      newStatus = 'PENDING_APPROVAL';
      break;

    case 'withdrawal.pending_approval':
      newStatus = 'PENDING_APPROVAL';
      break;

    case 'withdrawal.approved':
      newStatus = 'APPROVED';
      break;

    case 'withdrawal.denied':
      newStatus = 'DENIED';
      errorReason = event.data?.reason || 'Denied by policy or approver';
      completedAt = new Date();
      break;

    case 'withdrawal.executed':
      newStatus = 'EXECUTED';
      txHash = event.data?.tx_hash;
      completedAt = new Date();
      break;

    case 'withdrawal.failed':
      newStatus = 'FAILED';
      errorReason = event.data?.error || 'Withdrawal execution failed';
      completedAt = new Date();
      break;

    default:
      console.log('[webhook] Unknown withdrawal event:', eventType);
      return;
  }

  if (newStatus) {
    console.log(`[webhook] Updating withdrawal ${withdrawalId}: ${withdrawal.status} → ${newStatus}`);

    // Update database
    await updateMpcWithdrawalByFystackId(withdrawalId, {
      status: newStatus,
      txHash,
      errorReason,
      completedAt,
    });

    // Update linked payment if exists
    if (withdrawal.paymentId) {
      await updatePaymentMpcStatus(
        withdrawal.paymentId,
        newStatus,
        newStatus === 'EXECUTED' || newStatus === 'APPROVED'
      );

      console.log(`[webhook] Updated payment ${withdrawal.paymentId} MPC status: ${newStatus}`);
    }
  }
}

/**
 * Handle wallet status events
 */
async function handleWalletEvent(event: any): Promise<void> {
  const walletId = event.data?.wallet_id;
  const eventType = event.event_type;

  console.log(`[webhook] Wallet event: ${eventType} for wallet ${walletId}`);

  // Log for now - could implement wallet status updates if needed
  // e.g., wallet.created, wallet.updated, wallet.frozen, etc.
}

// ══════════════════════════════════════════════════════════════════════════════
// Gaian Webhooks (Already implemented in payments routes)
// ══════════════════════════════════════════════════════════════════════════════

/**
 * POST /api/webhooks/gaian
 * Handle Gaian payment provider webhooks
 * 
 * Note: Gaian webhook handling is already implemented in the payments routes
 * This endpoint is here for completeness and can be used as an alternative
 */
webhooksRouter.post('/gaian', async (req, res, next) => {
  try {
    const event = req.body;

    console.log('[webhook] Gaian event received:', event.event_type || event.type);

    // Gaian webhook verification would go here
    // For now, accept all events (sandbox mode)
    
    // Process payment status updates
    // This logic is already in the payment routes, so just log here
    console.log('[webhook] Gaian event data:', JSON.stringify(event, null, 2));

    res.json({ success: true, message: 'Webhook received' });
  } catch (err) {
    console.error('[webhook] Error processing Gaian webhook:', err);
    next(err);
  }
});

// ══════════════════════════════════════════════════════════════════════════════
// Webhook Management
// ══════════════════════════════════════════════════════════════════════════════

/**
 * GET /api/webhooks/fystack/public-key
 * Get Fystack workspace public key for webhook verification
 */
webhooksRouter.get('/fystack/public-key', async (req, res, next) => {
  try {
    const workspaceId = process.env.FYSTACK_WORKSPACE_ID;

    if (!workspaceId) {
      return res.status(400).json({
        success: false,
        error: 'NOT_CONFIGURED',
        message: 'Fystack workspace ID not configured',
      });
    }

    const fystackService = createFystackService();
    const sdk = (fystackService as any).sdk;
    const { public_key } = await sdk.getWebhookPublicKey(workspaceId);

    res.json({
      success: true,
      data: {
        workspaceId,
        publicKey: public_key,
        algorithm: 'Ed25519',
      },
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/webhooks/health
 * Webhook endpoint health check
 */
webhooksRouter.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'Webhook endpoints operational',
    endpoints: [
      'POST /api/webhooks/fystack - Fystack withdrawal and wallet events',
      'POST /api/webhooks/gaian - Gaian payment provider events',
      'GET /api/webhooks/fystack/public-key - Get webhook verification key',
    ],
  });
});
