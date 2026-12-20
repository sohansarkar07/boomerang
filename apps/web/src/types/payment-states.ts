/**
 * Payment state machine — canonical states and allowed transitions.
 * Every financial decision in Boomerang is rooted here.
 */

export const PaymentState = {
  CREATED: 'CREATED',
  QUOTED: 'QUOTED',
  ESCROWED: 'ESCROWED',
  PAYOUT_PROCESSING: 'PAYOUT_PROCESSING',
  PAYOUT_UNKNOWN: 'PAYOUT_UNKNOWN',
  PAYOUT_SUCCESS: 'PAYOUT_SUCCESS',
  PAYOUT_FAILED: 'PAYOUT_FAILED',
  RETRY_PENDING: 'RETRY_PENDING',
  REFUND_AVAILABLE: 'REFUND_AVAILABLE',
  REFUNDED: 'REFUNDED',
  COMPLETED: 'COMPLETED',
  UNDER_REVIEW: 'UNDER_REVIEW',
} as const;

export type PaymentState = (typeof PaymentState)[keyof typeof PaymentState];

/**
 * Allowed state transitions. Any transition not listed here is FORBIDDEN.
 * The backend enforces this; the Soroban contract enforces the terminal ones.
 */
export const ALLOWED_TRANSITIONS: Record<PaymentState, PaymentState[]> = {
  [PaymentState.CREATED]: [PaymentState.QUOTED],
  [PaymentState.QUOTED]: [PaymentState.ESCROWED, PaymentState.CREATED],
  [PaymentState.ESCROWED]: [PaymentState.PAYOUT_PROCESSING],
  [PaymentState.PAYOUT_PROCESSING]: [
    PaymentState.PAYOUT_SUCCESS,
    PaymentState.PAYOUT_FAILED,
    PaymentState.PAYOUT_UNKNOWN,
  ],
  [PaymentState.PAYOUT_UNKNOWN]: [
    PaymentState.PAYOUT_PROCESSING, // re-check
    PaymentState.PAYOUT_SUCCESS,
    PaymentState.PAYOUT_FAILED,
    PaymentState.UNDER_REVIEW,
  ],
  [PaymentState.PAYOUT_SUCCESS]: [PaymentState.COMPLETED],
  [PaymentState.PAYOUT_FAILED]: [
    PaymentState.REFUND_AVAILABLE,
    PaymentState.RETRY_PENDING,
  ],
  [PaymentState.RETRY_PENDING]: [PaymentState.PAYOUT_PROCESSING],
  [PaymentState.REFUND_AVAILABLE]: [PaymentState.REFUNDED],
  // Terminal states — no further transitions allowed
  [PaymentState.REFUNDED]: [],
  [PaymentState.COMPLETED]: [],
  [PaymentState.UNDER_REVIEW]: [
    PaymentState.REFUND_AVAILABLE,
    PaymentState.PAYOUT_PROCESSING,
  ],
};

export function isTransitionAllowed(from: PaymentState, to: PaymentState): boolean {
  return ALLOWED_TRANSITIONS[from].includes(to);
}

export function isTerminalState(state: PaymentState): boolean {
  return (
    state === PaymentState.REFUNDED ||
    state === PaymentState.COMPLETED
  );
}

/** States where funds are still locked in escrow */
export function isFundsLocked(state: PaymentState): boolean {
  const lockedStates: PaymentState[] = [
    PaymentState.ESCROWED,
    PaymentState.PAYOUT_PROCESSING,
    PaymentState.PAYOUT_UNKNOWN,
    PaymentState.PAYOUT_FAILED,
    PaymentState.RETRY_PENDING,
    PaymentState.REFUND_AVAILABLE,
    PaymentState.UNDER_REVIEW,
  ];
  return lockedStates.includes(state);
}

/** PAYOUT_UNKNOWN must never auto-refund */
export function canAutoRefund(state: PaymentState): boolean {
  return state === PaymentState.REFUND_AVAILABLE;
}

/** Safe to initiate a new payout attempt */
export function canInitiatePayout(state: PaymentState): boolean {
  return (
    state === PaymentState.ESCROWED || state === PaymentState.RETRY_PENDING
  );
}
