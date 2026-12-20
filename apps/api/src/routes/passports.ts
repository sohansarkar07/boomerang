import { Router } from 'express';
import { createHash } from 'crypto';
import { PrismaClient } from '@prisma/client';
import { prisma } from '../lib/prisma';

export const passportsRouter = Router();

// GET /api/payments/:id/passport
passportsRouter.get('/payments/:id/passport', async (req, res, next) => {
  try {
    const payment = await prisma.payment.findUnique({
      where: { id: req.params.id! },
      include: {
        timeline: { orderBy: { createdAt: 'asc' } },
        retryRecords: true,
        stateHistory: { orderBy: { createdAt: 'asc' } },
      },
    });

    if (!payment) {
      res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Payment not found.' },
        requestId: req.requestId,
      });
      return;
    }

    // Build the evidence bundle (sensitive data omitted)
    const bundle = {
      paymentId: payment.id,
      payerWalletAddress: payment.payerWalletAddress,
      recipientQrHash: payment.recipientQrHash,
      recipientBankBin: payment.recipientBankBin,
      // Account number deliberately omitted — not safe to include in a shareable receipt
      quote: {
        quoteId: payment.quoteId,
        vndAmount: payment.vndAmount.toString(),
        usdcAmount: payment.usdcAmount.toString(),
        exchangeRate: payment.exchangeRate.toString(),
        fee: payment.fee.toString(),
        expiresAt: payment.quoteExpiresAt.toISOString(),
        isLive: payment.quoteIsLive,
      },
      escrow: {
        transactionHash: payment.escrowTransactionHash,
        ledgerSequence: payment.escrowLedgerSequence,
      },
      payout: {
        providerOrderId: payment.providerOrderId,
        finalState: payment.state,
        finalTransactionHash: payment.finalTransactionHash,
      },
      recovery: {
        category: payment.recoveryCategory,
        failureReason: payment.recoveryFailureReason,
        explanation: payment.recoveryExplanation,
        providerStatusRaw: payment.providerStatusRaw,
      },
      retryCount: payment.retryCount,
      stateHistory: payment.stateHistory.map((h) => ({
        from: h.fromState,
        to: h.toState,
        at: h.createdAt.toISOString(),
        by: h.triggeredBy,
        ref: h.evidenceRef,
      })),
      createdAt: payment.createdAt.toISOString(),
      finalizedAt: payment.updatedAt.toISOString(),
      isSimulated: payment.isSimulated,
    };

    // Canonical JSON hash
    const canonical = JSON.stringify(bundle, Object.keys(bundle).sort());
    const evidenceHash = createHash('sha256').update(canonical).digest('hex');

    res.json({
      success: true,
      data: {
        bundle,
        evidenceHash,
        storedHash: payment.evidenceHash,
        hashMatch:
          payment.evidenceHash != null
            ? payment.evidenceHash === evidenceHash
            : null,
        stellarEvidenceTxHash: payment.stellarEvidenceTxHash,
        _verification:
          'The evidence hash is computed from stored payment data. ' +
          'It does not independently prove receipt by the beneficiary bank.',
      },
      requestId: req.requestId,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/passports/:hash/verify
passportsRouter.get('/:hash/verify', async (req, res, next) => {
  try {
    const { hash } = req.params;
    const payment = await prisma.payment.findFirst({
      where: { evidenceHash: hash },
    });

    if (!payment) {
      res.status(404).json({
        success: false,
        data: {
          found: false,
          message: 'No payment evidence record found for this hash.',
        },
        requestId: req.requestId,
      });
      return;
    }

    res.json({
      success: true,
      data: {
        found: true,
        paymentId: payment.id,
        state: payment.state,
        stellarEvidenceTxHash: payment.stellarEvidenceTxHash,
        isSimulated: payment.isSimulated,
        createdAt: payment.createdAt.toISOString(),
      },
      requestId: req.requestId,
    });
  } catch (err) {
    next(err);
  }
});
