/**
 * PaymentService — orchestrates the full payment lifecycle.
 *
 * Owns all state transitions and writes every change to the database.
 * Never modifies state without going through applyTransition().
 */

import { randomUUID, createHash } from 'crypto';
import { PrismaClient, PaymentState as DBPaymentState } from '@prisma/client';
import {
  PaymentState,
  TimelineEventType,
} from '@boomerang/shared';
import { applyTransition } from '@boomerang/recovery-engine';
import { createGaianProvider } from '@boomerang/gaian';
import type { GaianProvider } from '@boomerang/gaian';
import { AppError } from '../middleware/error-handler';
import { prisma } from '../lib/prisma';

function hashQr(qrString: string): string {
  return createHash('sha256').update(qrString).digest('hex');
}

export class PaymentService {
  private gaian: GaianProvider;

  constructor() {
    this.gaian = createGaianProvider();
  }

  async parseQR(qrString: string) {
    const result = await this.gaian.parseQR(qrString);
    return {
      ...result,
      recipientQrHash: hashQr(qrString),
    };
  }

  async createQuote(params: {
    qrString: string;
    vndAmount: number;
    payerWalletAddress: string;
  }) {
    const userId = `wallet_${params.payerWalletAddress.slice(0, 8)}`;
    const quote = await this.gaian.quotePrefund({
      qrString: params.qrString,
      vndAmount: params.vndAmount,
      userId,
    });

    if (new Date() > quote.expiresAt) {
      throw new AppError(400, 'QUOTE_EXPIRED', 'The obtained quote has already expired.');
    }

    return quote;
  }

  async initiatePayment(params: {
    quoteId: string;
    payerWalletAddress: string;
    qrString: string;
    vndAmount: number;
    usdcAmount: string;
    exchangeRate: number;
    fee: string;
    quoteExpiresAt: Date;
    recipientBankBin: string;
    recipientAccountNumber: string;
    recipientAccountName?: string;
    isSimulated: boolean;
    isLive: boolean;
  }) {
    const id = randomUUID();
    const qrHash = hashQr(params.qrString);

    // Check if payment already exists with this quoteId
    const existingPayment = await prisma.payment.findUnique({
      where: { quoteId: params.quoteId }
    });

    // If payment exists and is still in CREATED or QUOTED state, return it
    if (existingPayment && (existingPayment.state === 'CREATED' || existingPayment.state === 'QUOTED')) {
      return existingPayment;
    }

    // If payment exists but in another state, delete it and create new
    if (existingPayment) {
      await prisma.payment.delete({
        where: { id: existingPayment.id }
      });
    }

    const payment = await prisma.payment.create({
      data: {
        id,
        state: 'CREATED',
        payerWalletAddress: params.payerWalletAddress,
        recipientQrHash: qrHash,
        recipientBankBin: params.recipientBankBin,
        recipientAccountNumber: params.recipientAccountNumber,
        recipientAccountName: params.recipientAccountName,
        quoteId: params.quoteId,
        vndAmount: params.vndAmount,
        usdcAmount: params.usdcAmount,
        exchangeRate: params.exchangeRate,
        fee: params.fee,
        quoteExpiresAt: params.quoteExpiresAt,
        quoteIsLive: params.isLive,
        isSimulated: params.isSimulated,
        timeline: {
          create: {
            eventType: 'PAYMENT_CREATED',
            source: 'backend',
            simulated: params.isSimulated,
            metadata: { payerWalletAddress: params.payerWalletAddress },
          },
        },
        stateHistory: {
          create: {
            fromState: 'CREATED',
            toState: 'CREATED',
            triggeredBy: 'system_init',
          },
        },
      },
    });

    // Transition to QUOTED
    await this.transitionState(id, 'CREATED', 'QUOTED', 'quote_accepted', params.quoteId);

    return payment;
  }

  async confirmEscrow(paymentId: string, params: {
    stellarTxHash: string;
    ledgerSequence?: number;
  }) {
    const payment = await this.getPaymentOrThrow(paymentId);

    if (payment.state !== 'QUOTED' && payment.state !== 'ESCROWED') {
      throw new AppError(409, 'INVALID_STATE', `Cannot confirm escrow in state ${payment.state}`);
    }

    // Check quote hasn't expired
    if (new Date() > payment.quoteExpiresAt) {
      throw new AppError(400, 'QUOTE_EXPIRED', 'The quote expired before escrow was confirmed.');
    }

    await prisma.payment.update({
      where: { id: paymentId },
      data: {
        escrowTransactionHash: params.stellarTxHash,
        escrowLedgerSequence: params.ledgerSequence,
      },
    });

    await this.transitionState(
      paymentId,
      'QUOTED',
      'ESCROWED',
      'escrow_confirmed',
      params.stellarTxHash,
    );

    // Immediately initiate payout
    await this.initiatePayout(paymentId);

    return this.getPaymentOrThrow(paymentId);
  }

  async initiatePayout(paymentId: string) {
    const payment = await this.getPaymentOrThrow(paymentId);

    if (payment.state !== 'ESCROWED' && payment.state !== 'RETRY_PENDING') {
      throw new AppError(409, 'INVALID_STATE', `Cannot initiate payout in state ${payment.state}`);
    }

    const idempotencyKey = `payout_${paymentId}_attempt_${payment.retryCount + 1}`;

    const payout = await this.gaian.placePrefundedOrder({
      quoteId: payment.quoteId,
      idempotencyKey,
    });

    await prisma.payment.update({
      where: { id: paymentId },
      data: { providerOrderId: payout.orderId },
    });

    await this.addTimelineEvent(paymentId, 'PAYOUT_INITIATED', 'backend', {
      orderId: payout.orderId,
      isLive: payout.isLive,
      idempotencyKey,
    }, payout.orderId, payment.isSimulated);

    await this.transitionState(
      paymentId,
      payment.state as PaymentState,
      'PAYOUT_PROCESSING',
      'payout_initiated',
      payout.orderId,
    );

    return payout;
  }

  async checkPayoutStatus(paymentId: string): Promise<{
    statusCode: number;
    statusLabel: string;
    isTerminal: boolean;
    newState: string;
  }> {
    const payment = await this.getPaymentOrThrow(paymentId);

    if (!payment.providerOrderId) {
      throw new AppError(400, 'NO_ORDER_ID', 'No provider order ID on record for this payment.');
    }

    const status = await this.gaian.getOrderStatus({ orderId: payment.providerOrderId });
    const decision = this.gaian.classifyResponse(status);

    // Record the status check
    await this.addTimelineEvent(paymentId, 'PROVIDER_STATUS_UPDATE', 'provider', {
      statusCode: status.statusCode,
      statusLabel: status.statusLabel,
      reasonCode: status.reasonCode,
      isLive: status.isLive,
      _raw: status.rawResponse,
    }, payment.providerOrderId, payment.isSimulated);

    // Update recovery fields
    await prisma.payment.update({
      where: { id: paymentId },
      data: {
        recoveryCategory: decision.category,
        recoveryFailureReason: decision.failureReason,
        recoveryExplanation: decision.explanation,
        recoveryRetryPermitted: decision.retryPermitted,
        recoveryRefundPermitted: decision.refundPermitted,
        providerStatusRaw: decision.providerStatusRaw,
        providerReasonCodeRaw: decision.providerReasonCodeRaw,
      },
    });

    let newState: PaymentState | null = null;

    if (status.statusCode === 10) {
      // Confirmed success
      newState = PaymentState.PAYOUT_SUCCESS;
    } else if (status.isTerminal && status.statusCode !== 10) {
      // Confirmed failure
      newState = PaymentState.PAYOUT_FAILED;
    } else if (status.statusCode === 99) {
      // Unknown outcome — funds stay locked, no auto-action
      newState = PaymentState.PAYOUT_UNKNOWN;
    }
    // All other non-terminal statuses: stay in PAYOUT_PROCESSING

    if (newState && newState !== payment.state) {
      await this.transitionState(
        paymentId,
        payment.state as PaymentState,
        newState,
        'provider_verification',
        payment.providerOrderId,
      );
    }

    return {
      statusCode: status.statusCode,
      statusLabel: status.statusLabel,
      isTerminal: status.isTerminal,
      newState: newState ?? payment.state,
    };
  }

  async releaseEscrow(paymentId: string, releaseTxHash: string) {
    const payment = await this.getPaymentOrThrow(paymentId);
    if (payment.state !== 'PAYOUT_SUCCESS') {
      throw new AppError(
        409, 'INVALID_STATE',
        `Escrow release requires PAYOUT_SUCCESS state. Current: ${payment.state}`,
      );
    }

    await prisma.payment.update({
      where: { id: paymentId },
      data: { finalTransactionHash: releaseTxHash },
    });

    await this.transitionState(
      paymentId, 'PAYOUT_SUCCESS', PaymentState.COMPLETED,
      'escrow_released', releaseTxHash,
    );

    await this.addTimelineEvent(paymentId, 'ESCROW_RELEASED', 'contract', {
      txHash: releaseTxHash,
    }, releaseTxHash, payment.isSimulated);
  }

  async processRefund(paymentId: string, refundTxHash: string) {
    const payment = await this.getPaymentOrThrow(paymentId);

    if (payment.state !== 'REFUND_AVAILABLE') {
      throw new AppError(
        409, 'INVALID_STATE',
        `Refund requires REFUND_AVAILABLE state. Current: ${payment.state}`,
      );
    }

    // Double-refund check
    if (payment.finalTransactionHash) {
      throw new AppError(
        409, 'ALREADY_SETTLED',
        'This payment has already been settled.',
      );
    }

    await prisma.payment.update({
      where: { id: paymentId },
      data: { finalTransactionHash: refundTxHash },
    });

    await this.transitionState(
      paymentId, 'REFUND_AVAILABLE', PaymentState.REFUNDED,
      'refund_processed', refundTxHash,
    );

    await this.addTimelineEvent(paymentId, 'REFUND_CONFIRMED', 'contract', {
      txHash: refundTxHash,
    }, refundTxHash, payment.isSimulated);
  }

  async enableRefund(paymentId: string) {
    const payment = await this.getPaymentOrThrow(paymentId);
    if (payment.state !== 'PAYOUT_FAILED') {
      throw new AppError(409, 'INVALID_STATE', `Cannot enable refund from ${payment.state}`);
    }
    await this.transitionState(
      paymentId, 'PAYOUT_FAILED', PaymentState.REFUND_AVAILABLE,
      'recovery_engine', 'refund_eligible',
    );
  }

  async getPayment(id: string) {
    return prisma.payment.findUnique({
      where: { id },
      include: { timeline: { orderBy: { createdAt: 'asc' } } },
    });
  }

  async listPayments(payerWalletAddress: string) {
    return prisma.payment.findMany({
      where: { payerWalletAddress },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }

  // ── Private helpers ────────────────────────────────────────────────────────

  private async getPaymentOrThrow(id: string) {
    const payment = await prisma.payment.findUnique({ where: { id } });
    if (!payment) {
      throw new AppError(404, 'NOT_FOUND', `Payment ${id} not found.`);
    }
    return payment;
  }

  private async transitionState(
    paymentId: string,
    fromState: PaymentState | DBPaymentState,
    toState: PaymentState,
    triggeredBy: string,
    evidenceRef?: string,
    note?: string,
  ) {
    // Validate the transition (throws on invalid)
    const record = applyTransition(
      fromState as PaymentState,
      toState,
      triggeredBy,
      evidenceRef,
      note,
    );

    await prisma.$transaction([
      prisma.payment.update({
        where: { id: paymentId },
        data: { state: toState as DBPaymentState },
      }),
      prisma.stateHistory.create({
        data: {
          paymentId,
          fromState: record.fromState as DBPaymentState,
          toState: record.toState as DBPaymentState,
          triggeredBy: record.triggeredBy,
          evidenceRef: record.evidenceRef,
          note: record.note,
        },
      }),
    ]);
  }

  private async addTimelineEvent(
    paymentId: string,
    eventType: TimelineEventType,
    source: string,
    metadata: Record<string, unknown>,
    relatedId?: string,
    simulated = false,
  ) {
    await prisma.timelineEvent.create({
      data: {
        paymentId,
        eventType,
        source,
        relatedId,
        metadata,
        simulated,
        verificationStatus: source === 'contract' ? 'verified' : 'unverified',
      },
    });
  }
}
