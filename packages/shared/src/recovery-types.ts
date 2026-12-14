/**
 * Recovery Engine — classification types.
 * All financial decisions are deterministic; never LLM-driven.
 */

export const RecoveryCategory = {
  CONFIRMED_SUCCESS: 'CONFIRMED_SUCCESS',
  CONFIRMED_FAILURE: 'CONFIRMED_FAILURE',
  PROCESSING: 'PROCESSING',
  UNKNOWN_OUTCOME: 'UNKNOWN_OUTCOME',
  REQUIRES_REVIEW: 'REQUIRES_REVIEW',
} as const;

export type RecoveryCategory = (typeof RecoveryCategory)[keyof typeof RecoveryCategory];

export const FailureReason = {
  BENEFICIARY_DETAILS_INVALID: 'BENEFICIARY_DETAILS_INVALID',
  BANK_REJECTED: 'BANK_REJECTED',
  PROVIDER_REJECTED: 'PROVIDER_REJECTED',
  PAYOUT_TIMEOUT: 'PAYOUT_TIMEOUT',
  PROVIDER_UNAVAILABLE: 'PROVIDER_UNAVAILABLE',
  COMPLIANCE_REVIEW: 'COMPLIANCE_REVIEW',
  UNKNOWN_OUTCOME: 'UNKNOWN_OUTCOME',
} as const;

export type FailureReason = (typeof FailureReason)[keyof typeof FailureReason];

export interface RecoveryDecision {
  category: RecoveryCategory;
  failureReason?: FailureReason;
  /** Human-readable explanation safe to show the payer */
  explanation: string;
  /** Whether this failure is retryable after correcting recipient details */
  retryPermitted: boolean;
  /** Whether a refund can be initiated */
  refundPermitted: boolean;
  /** Whether a human needs to investigate */
  manualReviewRequired: boolean;
  /** Recommended next action for the UI */
  nextAction: RecoveryNextAction;
  /** Raw provider status at time of classification — preserved for audit */
  providerStatusRaw: string;
  /** Raw provider reason code if any — preserved verbatim */
  providerReasonCodeRaw?: string;
}

export const RecoveryNextAction = {
  WAIT: 'WAIT',
  RETRY_WITH_CORRECTION: 'RETRY_WITH_CORRECTION',
  REQUEST_REFUND: 'REQUEST_REFUND',
  CONTACT_SUPPORT: 'CONTACT_SUPPORT',
  VERIFY_MANUALLY: 'VERIFY_MANUALLY',
  NONE: 'NONE',
} as const;

export type RecoveryNextAction =
  (typeof RecoveryNextAction)[keyof typeof RecoveryNextAction];
