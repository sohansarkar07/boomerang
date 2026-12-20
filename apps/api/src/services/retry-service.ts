/**
 * Safe Retry Service
 *
 * Rules enforced:
 * - Only permits retry after a verified RETRYABLE failure.
 * - Never retries when outcome is UNKNOWN.
 * - Never creates concurrent payout attempts.
 * - Reuses same escrow balance — no new USDC deposit.
 * - Preserves original payment intent ID.
 * - Records retry history.
 */

import { PrismaClient } from '@prisma/client';
import { createGaianProvider } from '@boomerang/gaian';
import { PaymentState } from '@boomerang/shared';
import { applyTransition } from '@boomerang/recovery-engine';
import { AppError } from '../middleware/error-handler';
import { prisma } from '../lib/prisma';

const gaian = createGaianProvider();

export async function initiateRetry(params: {
  paymentId: string;
  correctedAccountNumber?: string;
  correctedBankBin?: string;
}) {
  const payment = await prisma.payment.findUnique({ where: { id: params.paymentId } });
  if (!payment) throw new AppError(404, 'NOT_FOUND', 'Payment not found.');

  // Guard: only retryable after confirmed failure
  if (payment.state !== 'PAYOUT_FAILED' && payment.state !== 'REFUND_AVAILABLE') {
    throw new AppError(409, 'INVALID_STATE',
      `Retry requires PAYOUT_FAILED or REFUND_AVAILABLE state. Current: ${payment.state}. ` +
      `Never retry when outcome is unknown.`);
  }

  // Guard: recovery engine must have approved retry
  if (!payment.recoveryRetryPermitted) {
    throw new AppError(409, 'RETRY_NOT_PERMITTED',
      `Recovery engine classified this failure as non-retryable. Reason: ${payment.recoveryFailureReason}`);
  }

  // Guard: no concurrent active payouts
  const activePayout = await prisma.retryRecord.findFirst({
    where: { paymentId: params.paymentId, resolvedAt: null },
  });
  if (activePayout) {
    throw new AppError(409, 'CONCURRENT_PAYOUT',
      'A payout attempt is already active. Wait for it to resolve before retrying.');
  }

  // Apply corrections to recipient details
  const updateData: Record<string, string> = {};
  if (params.correctedAccountNumber) {
    updateData['recipientAccountNumber'] = params.correctedAccountNumber;
  }
  if (params.correctedBankBin) {
    updateData['recipientBankBin'] = params.correctedBankBin;
  }

  // Transition to RETRY_PENDING
  const transition = applyTransition(
    payment.state as PaymentState,
    PaymentState.RETRY_PENDING,
    'retry_service',
    `attempt_${payment.retryCount + 1}`,
  );

  await prisma.$transaction([
    prisma.payment.update({
      where: { id: params.paymentId },
      data: {
        state: 'RETRY_PENDING',
        retryCount: { increment: 1 },
        providerOrderId: null, // cleared — new order ID will be assigned
        ...updateData,
      },
    }),
    prisma.stateHistory.create({
      data: {
        paymentId: params.paymentId,
        fromState: transition.fromState as Parameters<typeof prisma.stateHistory.create>[0]['data']['fromState'],
        toState: transition.toState as Parameters<typeof prisma.stateHistory.create>[0]['data']['toState'],
        triggeredBy: transition.triggeredBy,
        evidenceRef: transition.evidenceRef,
      },
    }),
    prisma.timelineEvent.create({
      data: {
        paymentId: params.paymentId,
        eventType: 'RETRY_INITIATED',
        source: 'user',
        metadata: {
          attemptNumber: payment.retryCount + 1,
          corrections: updateData,
        },
        simulated: payment.isSimulated,
        verificationStatus: 'unverified',
      },
    }),
  ]);

  // Initiate new payout
  const idempotencyKey = `payout_${params.paymentId}_attempt_${payment.retryCount + 1}`;
  const payout = await gaian.placePrefundedOrder({
    quoteId: payment.quoteId,
    idempotencyKey,
  });

  // Record retry
  await prisma.retryRecord.create({
    data: {
      paymentId: params.paymentId,
      attemptNumber: payment.retryCount + 1,
      providerOrderId: payout.orderId,
      status: 'pending',
    },
  });

  // Advance to PAYOUT_PROCESSING
  const transition2 = applyTransition(
    PaymentState.RETRY_PENDING,
    PaymentState.PAYOUT_PROCESSING,
    'retry_payout_initiated',
    payout.orderId,
  );

  await prisma.$transaction([
    prisma.payment.update({
      where: { id: params.paymentId },
      data: { state: 'PAYOUT_PROCESSING', providerOrderId: payout.orderId },
    }),
    prisma.stateHistory.create({
      data: {
        paymentId: params.paymentId,
        fromState: transition2.fromState as Parameters<typeof prisma.stateHistory.create>[0]['data']['fromState'],
        toState: transition2.toState as Parameters<typeof prisma.stateHistory.create>[0]['data']['toState'],
        triggeredBy: transition2.triggeredBy,
        evidenceRef: transition2.evidenceRef,
      },
    }),
  ]);

  return { orderId: payout.orderId, attemptNumber: payment.retryCount + 1 };
}
