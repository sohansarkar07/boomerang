/**
 * Recovery Classification Engine
 *
 * Maps raw Gaian order status + reason codes to a deterministic RecoveryDecision.
 *
 * Rules:
 * - Never treat a timeout as a confirmed failure.
 * - Never return refundPermitted=true for UNKNOWN_OUTCOME.
 * - Never invent failure reasons — only map when evidence supports it.
 * - All financial decisions are deterministic; no LLM involvement here.
 */

import {
  RecoveryCategory,
  RecoveryDecision,
  RecoveryNextAction,
  FailureReason,
} from '@boomerang/shared';

/** Raw input from the provider verification service */
export interface ProviderVerificationInput {
  /** Gaian OrderStatus integer (or string label) */
  orderStatus: number | string;
  /** Raw reason/error label from provider, if any — preserved verbatim */
  providerReasonCode?: string;
  /** Milliseconds since the order was created */
  ageMs: number;
  /** Number of consecutive status-check timeouts */
  consecutiveTimeouts: number;
  /** Whether the original order creation was confirmed (HTTP 200 from placeOrder) */
  orderCreationConfirmed: boolean;
  /** Whether any terminal webhook/status was received */
  terminalStatusReceived: boolean;
}

// Gaian OrderStatus numeric values (from SDK docs)
const GaianOrderStatus = {
  PENDING: 0,
  AWAITING_DEPOSIT: 1,
  PAYMENT_RECEIVED: 2,
  QUEUED: 3,
  PROCESSING: 4,
  COMPLETED: 10,
  FAILED: 20,
  CANCELLED: 21,
  EXPIRED: 22,
  UNKNOWN: 99,
} as const;

const TERMINAL_STATUSES = new Set([
  GaianOrderStatus.COMPLETED,
  GaianOrderStatus.FAILED,
  GaianOrderStatus.CANCELLED,
  GaianOrderStatus.EXPIRED,
]);

const NON_TERMINAL_STATUSES = new Set([
  GaianOrderStatus.PENDING,
  GaianOrderStatus.AWAITING_DEPOSIT,
  GaianOrderStatus.PAYMENT_RECEIVED,
  GaianOrderStatus.QUEUED,
  GaianOrderStatus.PROCESSING,
]);

function normalizeStatus(raw: number | string): number {
  if (typeof raw === 'number') return raw;
  const map: Record<string, number> = {
    pending: 0,
    awaiting_deposit: 1,
    payment_received: 2,
    queued: 3,
    processing: 4,
    completed: 10,
    failed: 20,
    cancelled: 21,
    expired: 22,
    unknown: 99,
  };
  return map[raw.toLowerCase()] ?? 99;
}

/**
 * Maps a provider reason code (verbatim) to an internal FailureReason.
 * Unmapped codes become UNKNOWN_OUTCOME to avoid inventing a reason.
 */
function classifyFailureReason(
  reasonCode: string | undefined,
): FailureReason {
  if (!reasonCode) return FailureReason.UNKNOWN_OUTCOME;
  const lower = reasonCode.toLowerCase();

  if (
    lower.includes('invalid_account') ||
    lower.includes('invalid_beneficiary') ||
    lower.includes('account_not_found') ||
    lower.includes('wrong_account')
  ) {
    return FailureReason.BENEFICIARY_DETAILS_INVALID;
  }
  if (
    lower.includes('bank_reject') ||
    lower.includes('bank_refused') ||
    lower.includes('nack')
  ) {
    return FailureReason.BANK_REJECTED;
  }
  if (
    lower.includes('provider_reject') ||
    lower.includes('service_unavailable') ||
    lower.includes('provider_error')
  ) {
    return FailureReason.PROVIDER_REJECTED;
  }
  if (lower.includes('timeout') || lower.includes('timed_out')) {
    return FailureReason.PAYOUT_TIMEOUT;
  }
  if (lower.includes('compliance') || lower.includes('kyc') || lower.includes('aml')) {
    return FailureReason.COMPLIANCE_REVIEW;
  }
  if (
    lower.includes('unavailable') ||
    lower.includes('maintenance') ||
    lower.includes('offline')
  ) {
    return FailureReason.PROVIDER_UNAVAILABLE;
  }

  return FailureReason.UNKNOWN_OUTCOME;
}

function isRetryable(reason: FailureReason): boolean {
  return (
    reason === FailureReason.BENEFICIARY_DETAILS_INVALID ||
    reason === FailureReason.BANK_REJECTED ||
    reason === FailureReason.PROVIDER_UNAVAILABLE
  );
}

/** Main classification function — pure, deterministic, testable */
export function classifyProviderOutcome(
  input: ProviderVerificationInput,
): RecoveryDecision {
  const status = normalizeStatus(input.orderStatus);
  const rawStatusStr = String(input.orderStatus);

  // ── Confirmed success ──────────────────────────────────────────────────────
  if (status === GaianOrderStatus.COMPLETED) {
    return {
      category: RecoveryCategory.CONFIRMED_SUCCESS,
      explanation: 'The payout was verified as completed by the provider.',
      retryPermitted: false,
      refundPermitted: false,
      manualReviewRequired: false,
      nextAction: RecoveryNextAction.NONE,
      providerStatusRaw: rawStatusStr,
      providerReasonCodeRaw: input.providerReasonCode,
    };
  }

  // ── Confirmed terminal failure ─────────────────────────────────────────────
  if (
    status === GaianOrderStatus.FAILED ||
    status === GaianOrderStatus.CANCELLED ||
    status === GaianOrderStatus.EXPIRED
  ) {
    const reason = classifyFailureReason(input.providerReasonCode);
    const retryable = isRetryable(reason);

    let explanation: string;
    switch (reason) {
      case FailureReason.BENEFICIARY_DETAILS_INVALID:
        explanation =
          'The payout failed because the recipient account details could not be validated. You may retry with corrected details.';
        break;
      case FailureReason.BANK_REJECTED:
        explanation =
          'The receiving bank rejected the transfer. You may retry or request a refund.';
        break;
      case FailureReason.PROVIDER_REJECTED:
        explanation =
          'The payment provider rejected the payout. A refund is available.';
        break;
      case FailureReason.PAYOUT_TIMEOUT:
        explanation =
          'The payout timed out. The original order confirmed as failed — a refund is available.';
        break;
      case FailureReason.COMPLIANCE_REVIEW:
        explanation =
          'The payout is under compliance review. Manual investigation is required before a refund can be issued.';
        break;
      case FailureReason.PROVIDER_UNAVAILABLE:
        explanation =
          'The payment provider was temporarily unavailable. You may retry.';
        break;
      default:
        explanation =
          'The payout failed with an unrecognised reason. A refund is available.';
    }

    return {
      category: RecoveryCategory.CONFIRMED_FAILURE,
      failureReason: reason,
      explanation,
      retryPermitted: retryable,
      refundPermitted: reason !== FailureReason.COMPLIANCE_REVIEW,
      manualReviewRequired: reason === FailureReason.COMPLIANCE_REVIEW,
      nextAction: reason === FailureReason.COMPLIANCE_REVIEW
        ? RecoveryNextAction.CONTACT_SUPPORT
        : retryable
        ? RecoveryNextAction.RETRY_WITH_CORRECTION
        : RecoveryNextAction.REQUEST_REFUND,
      providerStatusRaw: rawStatusStr,
      providerReasonCodeRaw: input.providerReasonCode,
    };
  }

  // ── Unknown / inconclusive — checked BEFORE "still processing" ───────────
  // Order creation unconfirmed: treat as unknown regardless of status
  if (!input.orderCreationConfirmed) {
    return {
      category: RecoveryCategory.UNKNOWN_OUTCOME,
      failureReason: FailureReason.UNKNOWN_OUTCOME,
      explanation:
        'The order creation could not be confirmed. Funds remain locked for investigation. Do not retry until the original order status is determined.',
      retryPermitted: false,
      refundPermitted: false, // NEVER auto-refund on unknown outcome
      manualReviewRequired: true,
      nextAction: RecoveryNextAction.VERIFY_MANUALLY,
      providerStatusRaw: rawStatusStr,
      providerReasonCodeRaw: input.providerReasonCode,
    };
  }

  // Too many consecutive timeouts — unknown even if status says "processing"
  if (input.consecutiveTimeouts >= 3) {
    return {
      category: RecoveryCategory.UNKNOWN_OUTCOME,
      failureReason: FailureReason.UNKNOWN_OUTCOME,
      explanation:
        'The payout outcome is unknown — repeated status check timeouts. Funds remain locked. Manual investigation is required.',
      retryPermitted: false,
      refundPermitted: false,
      manualReviewRequired: true,
      nextAction: RecoveryNextAction.VERIFY_MANUALLY,
      providerStatusRaw: rawStatusStr,
      providerReasonCodeRaw: input.providerReasonCode,
    };
  }

  // ── Still processing ──────────────────────────────────────────────────────
  if (NON_TERMINAL_STATUSES.has(status as 0 | 1 | 2 | 3 | 4)) {
    return {
      category: RecoveryCategory.PROCESSING,
      explanation: 'The payout is still being processed by the provider. Funds remain protected.',
      retryPermitted: false,
      refundPermitted: false,
      manualReviewRequired: false,
      nextAction: RecoveryNextAction.WAIT,
      providerStatusRaw: rawStatusStr,
      providerReasonCodeRaw: input.providerReasonCode,
    };
  }

  if (status === GaianOrderStatus.UNKNOWN) {
    return {
      category: RecoveryCategory.UNKNOWN_OUTCOME,
      failureReason: FailureReason.UNKNOWN_OUTCOME,
      explanation:
        'The payout outcome is unknown — the provider returned an inconclusive status. Funds remain locked. Manual investigation is required.',
      retryPermitted: false,
      refundPermitted: false,
      manualReviewRequired: true,
      nextAction: RecoveryNextAction.VERIFY_MANUALLY,
      providerStatusRaw: rawStatusStr,
      providerReasonCodeRaw: input.providerReasonCode,
    };
  }


  // Catch-all — treat as requires review
  return {
    category: RecoveryCategory.REQUIRES_REVIEW,
    explanation:
      'The payment outcome could not be determined with sufficient evidence. Manual review is required.',
    retryPermitted: false,
    refundPermitted: false,
    manualReviewRequired: true,
    nextAction: RecoveryNextAction.CONTACT_SUPPORT,
    providerStatusRaw: rawStatusStr,
    providerReasonCodeRaw: input.providerReasonCode,
  };
}
