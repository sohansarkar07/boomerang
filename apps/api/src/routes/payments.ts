import { Router } from 'express';
import { z } from 'zod';
import { PaymentService } from '../services/payment-service';
import { AppError } from '../middleware/error-handler';
import { initiateRetry } from '../services/retry-service';
import { buildDepositInstructions } from '../services/stellar-service';
import { checkFxSpread } from '../services/reflector-service';

export const paymentsRouter = Router();
const svc = new PaymentService();

function ok<T>(res: Parameters<typeof res.json>[0], data: T, requestId: string) {
  res.json({ success: true, data, requestId });
}

// GET /api/payments/contract-status - Debug endpoint to check contract initialization
paymentsRouter.get('/contract-status', async (req, res, next) => {
  process.stdout.write('\n=== CONTRACT STATUS DEBUG ENDPOINT CALLED ===\n');
  
  try {
    const contractId = process.env.ESCROW_CONTRACT_ID;
    const verifierKey = process.env.VERIFIER_SECRET_KEY;
    
    process.stdout.write(`Contract ID from env: ${contractId || 'NOT SET'}\n`);
    process.stdout.write(`Verifier key: ${verifierKey ? 'SET' : 'NOT SET'}\n`);
    
    // Try to get escrow client
    process.stdout.write('Attempting to get escrow client...\n');
    const { getEscrowClient } = await import('../services/stellar-service');
    const client = getEscrowClient();
    process.stdout.write(`Escrow client result: ${client ? 'SUCCESS' : 'NULL'}\n`);
    
    const status = {
      contractIdSet: !!contractId,
      contractId: contractId || null,
      verifierKeySet: !!verifierKey,
      escrowClientInitialized: !!client,
      environment: process.env.NODE_ENV || 'development',
      timestamp: new Date().toISOString(),
    };
    
    process.stdout.write('=== STATUS CHECK COMPLETE ===\n\n');
    res.json({ success: true, data: status });
  } catch (error) {
    process.stdout.write(`=== STATUS CHECK ERROR: ${error} ===\n\n`);
    res.json({ 
      success: false, 
      error: {
        message: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined
      }
    });
  }
});

// POST /api/payments/parse-qr
paymentsRouter.post('/parse-qr', async (req, res, next) => {
  try {
    const { qrString } = z.object({ qrString: z.string().min(1) }).parse(req.body);
    const result = await svc.parseQR(qrString);
    ok(res, result, req.requestId);
  } catch (err) {
    next(err);
  }
});

// POST /api/payments/quote
paymentsRouter.post('/quote', async (req, res, next) => {
  try {
    const body = z.object({
      qrString: z.string().min(1),
      vndAmount: z.number().int().positive(),
      payerWalletAddress: z.string().min(1),
    }).parse(req.body);

    const quote = await svc.createQuote(body);

    // Optional Reflector FX sanity check
    const reflector = await checkFxSpread({
      providerRateVndPerUsdc: quote.exchangeRate,
    });

    ok(res, { ...quote, reflector }, req.requestId);
  } catch (err) {
    next(err);
  }
});

// POST /api/payments
paymentsRouter.post('/', async (req, res, next) => {
  try {
    const body = z.object({
      quoteId: z.string(),
      payerWalletAddress: z.string().min(1),
      qrString: z.string().min(1),
      vndAmount: z.number().positive(),
      usdcAmount: z.string(),
      exchangeRate: z.number().positive(),
      fee: z.string(),
      quoteExpiresAt: z.string().datetime(),
      recipientBankBin: z.string(),
      recipientAccountNumber: z.string(),
      recipientAccountName: z.string().optional(),
      isSimulated: z.boolean().default(false),
      isLive: z.boolean().default(false),
    }).parse(req.body);

    const payment = await svc.initiatePayment({
      ...body,
      quoteExpiresAt: new Date(body.quoteExpiresAt),
    });
    ok(res, { paymentId: payment.id, state: payment.state }, req.requestId);
  } catch (err) {
    next(err);
  }
});

// GET /api/payments/:id
paymentsRouter.get('/:id', async (req, res, next) => {
  try {
    const payment = await svc.getPayment(req.params.id!);
    if (!payment) throw new AppError(404, 'NOT_FOUND', 'Payment not found.');
    ok(res, payment, req.requestId);
  } catch (err) {
    next(err);
  }
});

// GET /api/payments/:id/timeline
paymentsRouter.get('/:id/timeline', async (req, res, next) => {
  try {
    const payment = await svc.getPayment(req.params.id!);
    if (!payment) throw new AppError(404, 'NOT_FOUND', 'Payment not found.');
    ok(res, payment.timeline, req.requestId);
  } catch (err) {
    next(err);
  }
});

// POST /api/payments/:id/confirm — confirm escrow deposit (wallet sends signed XDR)
paymentsRouter.post('/:id/confirm', async (req, res, next) => {
  try {
    const body = z.object({
      // The wallet-signed transaction XDR (from Varial) OR a prefunded mode flag
      stellarTxHash: z.string().min(1),
      ledgerSequence: z.number().optional(),
    }).parse(req.body);

    // If the value starts with "prefunded_" it's the no-contract prefunded flow
    const isPrefunded = body.stellarTxHash.startsWith('prefunded_');
    let confirmedTxHash = body.stellarTxHash;

    if (!isPrefunded && process.env.ESCROW_CONTRACT_ID) {
      // Submit the wallet-signed XDR to Stellar testnet
      try {
        const { submitSignedEscrowTx } = await import('../services/stellar-service');
        confirmedTxHash = await submitSignedEscrowTx(body.stellarTxHash);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        throw new AppError(502, 'STELLAR_SUBMIT_FAILED', `Failed to submit escrow tx: ${msg}`);
      }
    }

    const payment = await svc.confirmEscrow(req.params.id!, {
      stellarTxHash: confirmedTxHash,
      ledgerSequence: body.ledgerSequence,
    });
    ok(res, { paymentId: payment.id, state: payment.state, txHash: confirmedTxHash }, req.requestId);
  } catch (err) {
    next(err);
  }
});

// POST /api/payments/:id/check — poll provider status
paymentsRouter.post('/:id/check', async (req, res, next) => {
  try {
    const result = await svc.checkPayoutStatus(req.params.id!);
    ok(res, result, req.requestId);
  } catch (err) {
    next(err);
  }
});

// POST /api/payments/:id/refund
paymentsRouter.post('/:id/refund', async (req, res, next) => {
  try {
    const body = z.object({
      // Wallet-signed refund XDR, OR a prefunded_refund_ prefix for no-contract mode
      refundTxHash: z.string().min(1),
    }).parse(req.body);

    const isPrefunded = body.refundTxHash.startsWith('prefunded_');
    let confirmedTxHash = body.refundTxHash;

    if (!isPrefunded && process.env.ESCROW_CONTRACT_ID) {
      // Submit the signed refund XDR to Stellar
      try {
        const { submitSignedEscrowTx } = await import('../services/stellar-service');
        confirmedTxHash = await submitSignedEscrowTx(body.refundTxHash);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        throw new AppError(502, 'STELLAR_SUBMIT_FAILED', `Failed to submit refund tx: ${msg}`);
      }
    }

    await svc.processRefund(req.params.id!, confirmedTxHash);
    ok(res, { message: 'Refund confirmed.', txHash: confirmedTxHash }, req.requestId);
  } catch (err) {
    next(err);
  }
});

// GET /api/payments — list by wallet
paymentsRouter.get('/', async (req, res, next) => {
  try {
    const { walletAddress } = z.object({
      walletAddress: z.string().min(1),
    }).parse(req.query);

    const payments = await svc.listPayments(walletAddress);
    ok(res, payments, req.requestId);
  } catch (err) {
    next(err);
  }
});

// POST /api/payments/:id/retry
paymentsRouter.post('/:id/retry', async (req, res, next) => {
  try {
    const body = z.object({
      correctedAccountNumber: z.string().optional(),
      correctedBankBin: z.string().optional(),
    }).parse(req.body);

    const result = await initiateRetry({ paymentId: req.params.id!, ...body });
    ok(res, result, req.requestId);
  } catch (err) {
    next(err);
  }
});

// GET /api/payments/:id/escrow-instructions
// Returns the unsigned XDR for the wallet to sign
// ?type=deposit (default) or ?type=refund
paymentsRouter.get('/:id/escrow-instructions', async (req, res, next) => {
  const startTime = Date.now();
  process.stdout.write('\n========================================\n');
  process.stdout.write('[payments route] GET /escrow-instructions CALLED\n');
  process.stdout.write(`[payments route] Payment ID: ${req.params.id}\n`);
  process.stdout.write(`[payments route] Type: ${req.query.type || 'deposit'}\n`);
  process.stdout.write(`[payments route] ENV CHECK - ESCROW_CONTRACT_ID: ${process.env.ESCROW_CONTRACT_ID || 'NOT SET'}\n`);
  process.stdout.write(`[payments route] ENV CHECK - VERIFIER_SECRET_KEY: ${process.env.VERIFIER_SECRET_KEY ? 'SET (length: ' + process.env.VERIFIER_SECRET_KEY.length + ')' : 'NOT SET'}\n`);
  process.stdout.write('========================================\n\n');
  
  try {
    process.stdout.write('[payments route] Step 1: Fetching payment from database...\n');
    const payment = await svc.getPayment(req.params.id!);
    if (!payment) {
      process.stdout.write('[payments route] ERROR: Payment not found\n');
      throw new AppError(404, 'NOT_FOUND', 'Payment not found.');
    }
    process.stdout.write(`[payments route] Payment found: ${payment.id}\n`);

    const type = (req.query.type as string) ?? 'deposit';

    if (type === 'refund') {
      process.stdout.write('[payments route] Processing refund type\n');
      if (!payment.evidenceHash) {
        throw new AppError(400, 'NO_EVIDENCE', 'No evidence hash yet — wait for payout status to be classified.');
      }
      const { buildRefundInstructions } = await import('../services/stellar-service');
      const instructions = await buildRefundInstructions({
        payerPublicKey: payment.payerWalletAddress,
        paymentId: payment.id,
        evidenceHash: payment.evidenceHash,
      });
      ok(res, instructions, req.requestId);
    } else {
      process.stdout.write('[payments route] Step 2: Building deposit instructions...\n');
      process.stdout.write(`[payments route] Payer: ${payment.payerWalletAddress}\n`);
      process.stdout.write(`[payments route] USDC Amount: ${payment.usdcAmount.toString()}\n`);
      
      const instructions = await buildDepositInstructions({
        payerPublicKey: payment.payerWalletAddress,
        usdcAmountUsdc: payment.usdcAmount.toString(),
        paymentId: payment.id,
      });
      
      const duration = Date.now() - startTime;
      process.stdout.write(`[payments route] Step 3: Instructions built successfully in ${duration}ms\n`);
      process.stdout.write(`[payments route] Result: isLive=${instructions.isLive}, xdrLength=${instructions.unsignedXdr.length}\n`);
      process.stdout.write('[payments route] ========================================\n\n');
      ok(res, instructions, req.requestId);
    }
  } catch (err) {
    const duration = Date.now() - startTime;
    process.stdout.write(`\n[payments route] !!!!! ERROR CAUGHT after ${duration}ms !!!!!\n`);
    process.stdout.write(`[payments route] Error type: ${err instanceof Error ? err.constructor.name : typeof err}\n`);
    process.stdout.write(`[payments route] Error message: ${err instanceof Error ? err.message : String(err)}\n`);
    if (err instanceof Error && err.stack) {
      process.stdout.write(`[payments route] Stack trace:\n${err.stack}\n`);
    }
    process.stdout.write('[payments route] ========================================\n\n');
    next(err);
  }
});
