/**
 * Verification Poller — background job that checks in-flight payments.
 *
 * Runs every 15 seconds. For each PAYOUT_PROCESSING or PAYOUT_UNKNOWN payment:
 * 1. Polls the provider for the latest authenticated status.
 * 2. Classifies the outcome deterministically.
 * 3. Advances the state machine only when evidence is sufficient.
 * 4. On confirmed success: submits settlement attestation to Soroban.
 * 5. On confirmed failure: marks PAYOUT_FAILED and enables refund eligibility.
 * 6. On unknown: marks PAYOUT_UNKNOWN — funds stay locked, never auto-refunded.
 *
 * Rules:
 * - Never advance to COMPLETED without a real Soroban tx or explicit
 *   "contract not deployed" flag recorded in the payment.
 * - Never write fake tx hashes. If the contract is not deployed, record null
 *   and mark the settlement as pending contract deployment.
 * - Never auto-refund on unknown outcomes.
 */

import { PrismaClient } from '@prisma/client';
import { createGaianProvider } from '@boomerang/gaian';
import { PaymentState } from '@boomerang/shared';
import { applyTransition } from '@boomerang/recovery-engine';
import {
  submitSuccessAttestation,
  submitRefundAttestation,
  generateEvidenceHash,
  anchorEvidenceOnStellar,
} from './stellar-service';
import { prisma } from '../lib/prisma';

const gaian = createGaianProvider();

const POLL_INTERVAL_MS = 15_000;

let running = false;

export function startVerificationPoller() {
  if (running) return;
  running = true;
  console.log('[poller] Started — checking every 15s');
  setInterval(runPollCycle, POLL_INTERVAL_MS);
  runPollCycle();
}

async function runPollCycle() {
  try {
    const inFlight = await prisma.payment.findMany({
      where: {
        state: { in: ['PAYOUT_PROCESSING', 'PAYOUT_UNKNOWN'] },
        providerOrderId: { not: null },
      },
      take: 20,
    });

    for (const payment of inFlight) {
      try {
        await checkSinglePayment(payment);
      } catch (err) {
        console.error(`[poller] Error checking ${payment.id}:`, err);
      }
    }
  } catch (err) {
    console.error('[poller] Cycle error:', err);
  }
}

async function checkSinglePayment(payment: {
  id: string;
  state: string;
  providerOrderId: string | null;
}) {
  if (!payment.providerOrderId) return;

  const status = await gaian.getOrderStatus({ orderId: payment.providerOrderId });
  const decision = gaian.classifyResponse(status);

  // Record every status check in the timeline
  await prisma.timelineEvent.create({
    data: {
      paymentId: payment.id,
      eventType: 'PROVIDER_STATUS_UPDATE',
      source: status.isLive ? 'provider' : 'backend',
      relatedId: payment.providerOrderId,
      metadata: {
        statusCode: status.statusCode,
        statusLabel: status.statusLabel,
        reasonCode: status.reasonCode ?? null,
        isLive: status.isLive,
        retrievedAt: status.retrievedAt.toISOString(),
      },
      simulated: !status.isLive,
      verificationStatus: status.isLive ? 'verified' : 'unverified',
    },
  });

  // Update recovery classification on the payment record
  await prisma.payment.update({
    where: { id: payment.id },
    data: {
      recoveryCategory: decision.category,
      recoveryFailureReason: decision.failureReason ?? null,
      recoveryExplanation: decision.explanation,
      recoveryRetryPermitted: decision.retryPermitted,
      recoveryRefundPermitted: decision.refundPermitted,
      providerStatusRaw: decision.providerStatusRaw,
      providerReasonCodeRaw: decision.providerReasonCodeRaw ?? null,
    },
  });

  const currentState = payment.state as PaymentState;

  // ── Confirmed success (status 10 = completed) ─────────────────────────────
  if (status.statusCode === 10 && currentState !== PaymentState.PAYOUT_SUCCESS) {
    await advanceState(
      payment.id, currentState, PaymentState.PAYOUT_SUCCESS,
      'poller_verified_success', payment.providerOrderId,
    );

    const fullPayment = await prisma.payment.findUnique({ where: { id: payment.id } });
    if (!fullPayment) return;

    // Build evidence bundle — no sensitive bank data included
    const evidenceBundle = {
      paymentId: fullPayment.id,
      recipientQrHash: fullPayment.recipientQrHash,
      quoteId: fullPayment.quoteId,
      usdcAmount: fullPayment.usdcAmount.toString(),
      vndAmount: fullPayment.vndAmount.toString(),
      exchangeRate: fullPayment.exchangeRate.toString(),
      fee: fullPayment.fee.toString(),
      escrowTransactionHash: fullPayment.escrowTransactionHash,
      providerOrderId: fullPayment.providerOrderId,
      providerStatusCode: status.statusCode,
      providerStatusLabel: status.statusLabel,
      createdAt: fullPayment.createdAt.toISOString(),
      settledAt: new Date().toISOString(),
    };

    const evidenceHash = generateEvidenceHash(evidenceBundle);
    await prisma.payment.update({
      where: { id: payment.id },
      data: { evidenceHash },
    });

    // Submit settlement attestation to Soroban contract
    // Returns null when ESCROW_CONTRACT_ID is not configured — recorded as null, not a fake hash
    const stellarTxHash = await submitSuccessAttestation({
      paymentId: payment.id,
      evidenceHash,
    });

    // Anchor evidence hash on Stellar (memo tx) regardless of contract status
    const anchorTxHash = await anchorEvidenceOnStellar(evidenceHash);

    await prisma.payment.update({
      where: { id: payment.id },
      data: {
        // Only write a real tx hash — null if contract not deployed yet
        finalTransactionHash: stellarTxHash ?? null,
        stellarEvidenceTxHash: anchorTxHash ?? null,
      },
    });

    await advanceState(
      payment.id, PaymentState.PAYOUT_SUCCESS, PaymentState.COMPLETED,
      stellarTxHash ? 'soroban_escrow_released' : 'prefunded_settlement_pending_contract',
      stellarTxHash ?? undefined,
    );

    await prisma.timelineEvent.create({
      data: {
        paymentId: payment.id,
        eventType: 'ESCROW_RELEASED',
        source: stellarTxHash ? 'contract' : 'backend',
        relatedId: stellarTxHash ?? undefined,
        metadata: {
          evidenceHash,
          stellarTxHash: stellarTxHash ?? null,
          anchorTxHash: anchorTxHash ?? null,
          contractDeployed: !!stellarTxHash,
        },
        simulated: !status.isLive,
        verificationStatus: stellarTxHash ? 'verified' : 'unverified',
      },
    });

    console.log(
      `[poller] Payment ${payment.id} COMPLETED` +
      (stellarTxHash ? ` — Soroban tx: ${stellarTxHash}` : ' — contract not deployed, prefunded mode'),
    );
    return;
  }

  // ── Confirmed terminal failure ─────────────────────────────────────────────
  if (
    status.isTerminal &&
    status.statusCode !== 10 &&
    currentState !== PaymentState.PAYOUT_FAILED &&
    currentState !== PaymentState.REFUND_AVAILABLE
  ) {
    await advanceState(
      payment.id, currentState, PaymentState.PAYOUT_FAILED,
      'poller_verified_failure', payment.providerOrderId,
    );
    // Enable refund — the user must still explicitly request it
    await advanceState(
      payment.id, PaymentState.PAYOUT_FAILED, PaymentState.REFUND_AVAILABLE,
      'recovery_engine', 'terminal_failure_confirmed',
    );
    console.log(`[poller] Payment ${payment.id} REFUND_AVAILABLE — reason: ${decision.failureReason}`);
    return;
  }

  // ── Unknown outcome — NEVER auto-refund, NEVER release ────────────────────
  if (
    decision.category === 'UNKNOWN_OUTCOME' &&
    currentState !== PaymentState.PAYOUT_UNKNOWN
  ) {
    await advanceState(
      payment.id, currentState, PaymentState.PAYOUT_UNKNOWN,
      'poller_unknown_outcome', payment.providerOrderId,
    );
    console.log(`[poller] Payment ${payment.id} PAYOUT_UNKNOWN — funds protected`);
  }
}

async function advanceState(
  paymentId: string,
  from: PaymentState | string,
  to: PaymentState,
  triggeredBy: string,
  evidenceRef?: string,
) {
  try {
    const record = applyTransition(from as PaymentState, to, triggeredBy, evidenceRef);
    await prisma.$transaction([
      prisma.payment.update({
        where: { id: paymentId },
        data: { state: to as Parameters<typeof prisma.payment.update>[0]['data']['state'] },
      }),
      prisma.stateHistory.create({
        data: {
          paymentId,
          fromState: record.fromState as Parameters<typeof prisma.stateHistory.create>[0]['data']['fromState'],
          toState: record.toState as Parameters<typeof prisma.stateHistory.create>[0]['data']['toState'],
          triggeredBy: record.triggeredBy,
          evidenceRef: record.evidenceRef ?? null,
          note: record.note ?? null,
        },
      }),
    ]);
  } catch (err) {
    console.error(`[poller] State transition failed ${from} → ${to}:`, err);
  }
}
