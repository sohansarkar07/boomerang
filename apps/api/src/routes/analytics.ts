import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { prisma } from '../lib/prisma';

export const analyticsRouter = Router();

// GET /api/analytics/providers
analyticsRouter.get('/providers', async (req, res, next) => {
  try {
    const [total, completed, failed, refunded, unknown, inProgress] =
      await Promise.all([
        prisma.payment.count(),
        prisma.payment.count({ where: { state: 'COMPLETED' } }),
        prisma.payment.count({ where: { state: 'PAYOUT_FAILED' } }),
        prisma.payment.count({ where: { state: 'REFUNDED' } }),
        prisma.payment.count({ where: { state: 'PAYOUT_UNKNOWN' } }),
        prisma.payment.count({
          where: {
            state: {
              in: ['ESCROWED', 'PAYOUT_PROCESSING', 'RETRY_PENDING'],
            },
          },
        }),
      ]);

    const successRate =
      total > 0 ? ((completed / total) * 100).toFixed(1) : null;

    res.json({
      success: true,
      data: {
        total,
        completed,
        failed,
        refunded,
        unknown,
        inProgress,
        successRate,
        // These are real counts from actual stored records.
        // No fabricated metrics.
        _note: 'All metrics calculated from stored payment records.',
      },
      requestId: req.requestId,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/analytics/dashboard
analyticsRouter.get('/dashboard', async (req, res, next) => {
  try {
    const walletAddress = req.query.walletAddress as string | undefined;
    const where = walletAddress ? { payerWalletAddress: walletAddress } : {};

    const [total, active, completed, refunded, underReview] =
      await Promise.all([
        prisma.payment.count({ where }),
        prisma.payment.count({
          where: {
            ...where,
            state: { in: ['ESCROWED', 'PAYOUT_PROCESSING', 'PAYOUT_UNKNOWN', 'RETRY_PENDING'] },
          },
        }),
        prisma.payment.count({ where: { ...where, state: 'COMPLETED' } }),
        prisma.payment.count({ where: { ...where, state: 'REFUNDED' } }),
        prisma.payment.count({ where: { ...where, state: 'UNDER_REVIEW' } }),
      ]);

    res.json({
      success: true,
      data: { total, active, completed, refunded, underReview },
      requestId: req.requestId,
    });
  } catch (err) {
    next(err);
  }
});
