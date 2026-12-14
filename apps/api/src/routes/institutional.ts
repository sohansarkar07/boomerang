import { Router } from 'express';
import { fystackAdapter } from '../services/fystack-service';

export const institutionalRouter = Router();

// GET /api/institutional/balance
institutionalRouter.get('/balance', async (req, res, next) => {
  try {
    const balance = await fystackAdapter.getBalance();
    res.json({ success: true, data: balance, requestId: req.requestId });
  } catch (err) {
    next(err);
  }
});

// GET /api/institutional/approvals
institutionalRouter.get('/approvals', async (req, res, next) => {
  try {
    const approvals = await fystackAdapter.listApprovals();
    res.json({ success: true, data: approvals, requestId: req.requestId });
  } catch (err) {
    next(err);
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
