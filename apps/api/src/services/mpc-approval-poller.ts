/**
 * MPC Approval Poller
 * 
 * Background service that polls pending MPC withdrawals for status updates.
 * Similar to verification-poller.ts but for Fystack approval tracking.
 * 
 * Responsibilities:
 * - Poll pending withdrawals every 5 seconds
 * - Update database when status changes
 * - Trigger payment state transitions when withdrawal completes
 * - Handle approval timeouts and failures
 */

import { createFystackService } from './fystack-service.real.js';
import {
  listPendingMpcWithdrawals,
  updateMpcWithdrawalByFystackId,
  updatePaymentMpcStatus,
  getMpcWithdrawalByFystackId,
} from './mpc-wallet-service.js';

// ══════════════════════════════════════════════════════════════════════════════
// Configuration
// ══════════════════════════════════════════════════════════════════════════════

const POLL_INTERVAL_MS = 5000;  // Poll every 5 seconds
const MAX_POLL_ATTEMPTS = 720;  // 1 hour timeout (720 * 5s = 3600s)
const ENABLED = process.env.FYSTACK_ENABLED === 'true';

// ══════════════════════════════════════════════════════════════════════════════
// State Tracking
// ══════════════════════════════════════════════════════════════════════════════

interface WithdrawalTracker {
  withdrawalId: string;
  fystackWithdrawalId: string;
  attempts: number;
  lastStatus: string;
  paymentId?: string;
}

const trackedWithdrawals = new Map<string, WithdrawalTracker>();
let pollerInterval: NodeJS.Timeout | null = null;

// ══════════════════════════════════════════════════════════════════════════════
// Poller Logic
// ══════════════════════════════════════════════════════════════════════════════

async function pollWithdrawalStatus(tracker: WithdrawalTracker): Promise<void> {
  try {
    const fystackService = createFystackService();
    const withdrawal = await fystackService.getWithdrawalStatus(tracker.fystackWithdrawalId);

    console.log(
      `[mpc-approval-poller] ${tracker.fystackWithdrawalId}: ` +
      `${tracker.lastStatus} → ${withdrawal.status} ` +
      `(attempt ${tracker.attempts}/${MAX_POLL_ATTEMPTS})`
    );

    // Check if status changed
    const statusChanged = withdrawal.status.toUpperCase() !== tracker.lastStatus;

    if (statusChanged) {
      console.log(`[mpc-approval-poller] Status changed: ${tracker.lastStatus} → ${withdrawal.status}`);

      // Update database
      await updateMpcWithdrawalByFystackId(tracker.fystackWithdrawalId, {
        status: withdrawal.status.toUpperCase(),
        txHash: withdrawal.txHash || undefined,
        completedAt: withdrawal.completedAt ? new Date(withdrawal.completedAt) : undefined,
      });

      // Update payment if linked
      if (tracker.paymentId) {
        await updatePaymentMpcStatus(
          tracker.paymentId,
          withdrawal.status.toUpperCase(),
          withdrawal.status === 'executed' || withdrawal.status === 'approved'
        );
      }

      // Update tracker
      tracker.lastStatus = withdrawal.status.toUpperCase();
    }

    // Check if terminal state reached
    const isTerminal = ['EXECUTED', 'SUCCESS', 'FAILED', 'CANCELLED', 'DENIED_BY_POLICY'].includes(
      withdrawal.status.toUpperCase()
    );

    if (isTerminal) {
      console.log(`[mpc-approval-poller] Terminal state reached: ${withdrawal.status}`);
      console.log(`[mpc-approval-poller] Stopping tracking for ${tracker.fystackWithdrawalId}`);
      
      // Remove from tracking
      trackedWithdrawals.delete(tracker.withdrawalId);

      // If successful, log transaction details
      if (withdrawal.txHash) {
        console.log(`[mpc-approval-poller] Transaction hash: ${withdrawal.txHash}`);
        
        if (tracker.paymentId) {
          console.log(`[mpc-approval-poller] Payment ${tracker.paymentId} treasury paid successfully`);
        }
      }
    }

    // Increment attempts
    tracker.attempts++;

    // Check timeout
    if (tracker.attempts >= MAX_POLL_ATTEMPTS && !isTerminal) {
      console.warn(`[mpc-approval-poller] Timeout reached for ${tracker.fystackWithdrawalId}`);
      console.warn(`[mpc-approval-poller] Last status: ${tracker.lastStatus}`);
      
      // Update database with timeout
      await updateMpcWithdrawalByFystackId(tracker.fystackWithdrawalId, {
        status: 'TIMEOUT',
        errorReason: `Approval timeout after ${MAX_POLL_ATTEMPTS * POLL_INTERVAL_MS / 1000} seconds`,
      });

      // Remove from tracking
      trackedWithdrawals.delete(tracker.withdrawalId);
    }
  } catch (error) {
    console.error(`[mpc-approval-poller] Error polling ${tracker.fystackWithdrawalId}:`, error);
    
    // Don't remove from tracking - will retry on next interval
    // But log error for investigation
    tracker.attempts++;
  }
}

async function pollAllPendingWithdrawals(): Promise<void> {
  try {
    // Get all pending withdrawals from database
    const pendingWithdrawals = await listPendingMpcWithdrawals();

    // Add new withdrawals to tracking
    for (const withdrawal of pendingWithdrawals) {
      if (!trackedWithdrawals.has(withdrawal.id)) {
        trackedWithdrawals.set(withdrawal.id, {
          withdrawalId: withdrawal.id,
          fystackWithdrawalId: withdrawal.fystackWithdrawalId,
          attempts: 0,
          lastStatus: withdrawal.status,
          paymentId: withdrawal.paymentId || undefined,
        });

        console.log(`[mpc-approval-poller] Started tracking withdrawal ${withdrawal.id}`);
      }
    }

    // Poll each tracked withdrawal
    const promises = Array.from(trackedWithdrawals.values()).map(tracker =>
      pollWithdrawalStatus(tracker).catch(err => {
        console.error(`[mpc-approval-poller] Failed to poll ${tracker.withdrawalId}:`, err);
      })
    );

    await Promise.all(promises);

    // Log active tracking count
    if (trackedWithdrawals.size > 0) {
      console.log(`[mpc-approval-poller] Tracking ${trackedWithdrawals.size} withdrawal(s)`);
    }
  } catch (error) {
    console.error('[mpc-approval-poller] Error in poll cycle:', error);
  }
}

// ══════════════════════════════════════════════════════════════════════════════
// Public API
// ══════════════════════════════════════════════════════════════════════════════

export function startMpcApprovalPoller(): void {
  if (!ENABLED) {
    console.log('[mpc-approval-poller] Fystack disabled, poller not started');
    return;
  }

  if (pollerInterval) {
    console.log('[mpc-approval-poller] Already running');
    return;
  }

  console.log('[mpc-approval-poller] Starting approval poller...');
  console.log(`[mpc-approval-poller] Poll interval: ${POLL_INTERVAL_MS}ms`);
  console.log(`[mpc-approval-poller] Max attempts: ${MAX_POLL_ATTEMPTS} (${MAX_POLL_ATTEMPTS * POLL_INTERVAL_MS / 1000}s)`);

  // Start immediate poll
  pollAllPendingWithdrawals().catch(err => {
    console.error('[mpc-approval-poller] Initial poll failed:', err);
  });

  // Start interval
  pollerInterval = setInterval(() => {
    pollAllPendingWithdrawals().catch(err => {
      console.error('[mpc-approval-poller] Poll cycle failed:', err);
    });
  }, POLL_INTERVAL_MS);

  console.log('[mpc-approval-poller] Poller started');
}

export function stopMpcApprovalPoller(): void {
  if (!pollerInterval) {
    console.log('[mpc-approval-poller] Not running');
    return;
  }

  clearInterval(pollerInterval);
  pollerInterval = null;
  
  console.log('[mpc-approval-poller] Poller stopped');
  console.log(`[mpc-approval-poller] ${trackedWithdrawals.size} withdrawal(s) were being tracked`);
  
  // Clear tracking
  trackedWithdrawals.clear();
}

export function getPollerStatus(): {
  enabled: boolean;
  running: boolean;
  trackedCount: number;
  tracked: Array<{ withdrawalId: string; fystackWithdrawalId: string; attempts: number; status: string }>;
} {
  return {
    enabled: ENABLED,
    running: pollerInterval !== null,
    trackedCount: trackedWithdrawals.size,
    tracked: Array.from(trackedWithdrawals.values()).map(t => ({
      withdrawalId: t.withdrawalId,
      fystackWithdrawalId: t.fystackWithdrawalId,
      attempts: t.attempts,
      status: t.lastStatus,
    })),
  };
}

/**
 * Manually trigger a poll cycle (useful for testing)
 */
export async function triggerPollCycle(): Promise<void> {
  if (!ENABLED) {
    throw new Error('Fystack not enabled');
  }

  await pollAllPendingWithdrawals();
}

/**
 * Track a specific withdrawal manually
 */
export function trackWithdrawal(
  withdrawalId: string,
  fystackWithdrawalId: string,
  paymentId?: string
): void {
  if (!ENABLED) {
    console.warn('[mpc-approval-poller] Fystack disabled, withdrawal not tracked');
    return;
  }

  trackedWithdrawals.set(withdrawalId, {
    withdrawalId,
    fystackWithdrawalId,
    attempts: 0,
    lastStatus: 'PENDING_APPROVAL',
    paymentId,
  });

  console.log(`[mpc-approval-poller] Manually added withdrawal ${withdrawalId} to tracking`);
}
