import { describe, it, expect } from 'vitest';
import { applyTransition, validateTransition, StateMachineError } from './state-machine';
import { PaymentState } from '@boomerang/shared';

describe('applyTransition', () => {
  it('allows CREATED → QUOTED', () => {
    const record = applyTransition(
      PaymentState.CREATED,
      PaymentState.QUOTED,
      'user',
    );
    expect(record.fromState).toBe(PaymentState.CREATED);
    expect(record.toState).toBe(PaymentState.QUOTED);
    expect(record.timestamp).toBeTruthy();
  });

  it('allows ESCROWED → PAYOUT_PROCESSING', () => {
    const record = applyTransition(
      PaymentState.ESCROWED,
      PaymentState.PAYOUT_PROCESSING,
      'backend_verifier',
      'order_123',
    );
    expect(record.evidenceRef).toBe('order_123');
  });

  it('throws on invalid transition CREATED → ESCROWED', () => {
    expect(() =>
      applyTransition(PaymentState.CREATED, PaymentState.ESCROWED, 'test'),
    ).toThrow(StateMachineError);
  });

  it('throws when transitioning from a terminal state', () => {
    expect(() =>
      applyTransition(PaymentState.COMPLETED, PaymentState.REFUNDED, 'test'),
    ).toThrow(StateMachineError);

    expect(() =>
      applyTransition(PaymentState.REFUNDED, PaymentState.COMPLETED, 'test'),
    ).toThrow(StateMachineError);
  });

  it('prevents double refund (REFUNDED → REFUNDED)', () => {
    expect(() =>
      applyTransition(PaymentState.REFUNDED, PaymentState.REFUNDED, 'test'),
    ).toThrow(StateMachineError);
  });

  it('prevents double release (COMPLETED → COMPLETED)', () => {
    expect(() =>
      applyTransition(PaymentState.COMPLETED, PaymentState.COMPLETED, 'test'),
    ).toThrow(StateMachineError);
  });

  it('prevents PAYOUT_UNKNOWN → REFUND_AVAILABLE directly', () => {
    expect(() =>
      applyTransition(
        PaymentState.PAYOUT_UNKNOWN,
        PaymentState.REFUND_AVAILABLE,
        'test',
      ),
    ).toThrow(StateMachineError);
  });

  it('prevents PAYOUT_UNKNOWN → REFUNDED directly', () => {
    expect(() =>
      applyTransition(
        PaymentState.PAYOUT_UNKNOWN,
        PaymentState.REFUNDED,
        'test',
      ),
    ).toThrow(StateMachineError);
  });
});

describe('validateTransition', () => {
  it('returns valid:true for allowed transitions', () => {
    expect(
      validateTransition(PaymentState.QUOTED, PaymentState.ESCROWED),
    ).toEqual({ valid: true });
  });

  it('returns valid:false for disallowed transitions', () => {
    const result = validateTransition(PaymentState.CREATED, PaymentState.REFUNDED);
    expect(result.valid).toBe(false);
    if (!result.valid) {
      expect(result.reason).toContain('CREATED');
    }
  });
});
