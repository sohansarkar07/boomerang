/**
 * Payment State Machine
 *
 * Enforces allowed transitions and records every change with its evidence source.
 * This is the single source of truth for state changes — nothing bypasses it.
 */

import {
  PaymentState,
  ALLOWED_TRANSITIONS,
  isTerminalState,
} from '@boomerang/shared';

export interface StateTransitionRecord {
  fromState: PaymentState;
  toState: PaymentState;
  triggeredBy: string; // e.g. 'backend_verifier', 'user_refund_request'
  evidenceRef?: string; // provider order ID, tx hash, etc.
  timestamp: string; // ISO-8601
  note?: string;
}

export class StateMachineError extends Error {
  constructor(
    message: string,
    public readonly fromState: PaymentState,
    public readonly toState: PaymentState,
  ) {
    super(message);
    this.name = 'StateMachineError';
  }
}

/**
 * Validates and records a state transition.
 * Throws StateMachineError if the transition is not allowed.
 *
 * This function is PURE — it does not write to the database.
 * The caller is responsible for persisting the returned record.
 */
export function applyTransition(
  currentState: PaymentState,
  targetState: PaymentState,
  triggeredBy: string,
  evidenceRef?: string,
  note?: string,
): StateTransitionRecord {
  if (isTerminalState(currentState)) {
    throw new StateMachineError(
      `Payment is in terminal state ${currentState} — no further transitions are allowed.`,
      currentState,
      targetState,
    );
  }

  const allowed = ALLOWED_TRANSITIONS[currentState];
  if (!allowed.includes(targetState)) {
    throw new StateMachineError(
      `Transition from ${currentState} to ${targetState} is not allowed. ` +
        `Permitted next states: ${allowed.join(', ') || 'none'}.`,
      currentState,
      targetState,
    );
  }

  return {
    fromState: currentState,
    toState: targetState,
    triggeredBy,
    evidenceRef,
    timestamp: new Date().toISOString(),
    note,
  };
}

/** Convenience — verify without throwing, returns a reason string on failure */
export function validateTransition(
  current: PaymentState,
  target: PaymentState,
): { valid: true } | { valid: false; reason: string } {
  if (isTerminalState(current)) {
    return {
      valid: false,
      reason: `State ${current} is terminal — no transitions allowed.`,
    };
  }
  if (!ALLOWED_TRANSITIONS[current].includes(target)) {
    return {
      valid: false,
      reason: `${current} → ${target} is not an allowed transition.`,
    };
  }
  return { valid: true };
}
