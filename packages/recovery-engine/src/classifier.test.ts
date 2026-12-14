import { describe, it, expect } from 'vitest';
import { classifyProviderOutcome } from './classifier';
import { RecoveryCategory, RecoveryNextAction, FailureReason } from '@boomerang/shared';

const BASE_INPUT = {
  ageMs: 30_000,
  consecutiveTimeouts: 0,
  orderCreationConfirmed: true,
  terminalStatusReceived: false,
};

describe('classifyProviderOutcome', () => {
  it('classifies status=10 as CONFIRMED_SUCCESS', () => {
    const result = classifyProviderOutcome({ ...BASE_INPUT, orderStatus: 10 });
    expect(result.category).toBe(RecoveryCategory.CONFIRMED_SUCCESS);
    expect(result.retryPermitted).toBe(false);
    expect(result.refundPermitted).toBe(false);
    expect(result.nextAction).toBe(RecoveryNextAction.NONE);
  });

  it('classifies status="completed" as CONFIRMED_SUCCESS', () => {
    const result = classifyProviderOutcome({ ...BASE_INPUT, orderStatus: 'completed' });
    expect(result.category).toBe(RecoveryCategory.CONFIRMED_SUCCESS);
  });

  it('classifies status=20 (failed) with invalid_account as BENEFICIARY_DETAILS_INVALID', () => {
    const result = classifyProviderOutcome({
      ...BASE_INPUT,
      orderStatus: 20,
      providerReasonCode: 'invalid_account_number',
    });
    expect(result.category).toBe(RecoveryCategory.CONFIRMED_FAILURE);
    expect(result.failureReason).toBe(FailureReason.BENEFICIARY_DETAILS_INVALID);
    expect(result.retryPermitted).toBe(true);
    expect(result.refundPermitted).toBe(true);
    expect(result.nextAction).toBe(RecoveryNextAction.RETRY_WITH_CORRECTION);
  });

  it('classifies status=20 with bank_reject as BANK_REJECTED', () => {
    const result = classifyProviderOutcome({
      ...BASE_INPUT,
      orderStatus: 20,
      providerReasonCode: 'bank_rejected',
    });
    expect(result.category).toBe(RecoveryCategory.CONFIRMED_FAILURE);
    expect(result.failureReason).toBe(FailureReason.BANK_REJECTED);
    expect(result.retryPermitted).toBe(true);
  });

  it('classifies status=21 (cancelled) with no reason code', () => {
    const result = classifyProviderOutcome({ ...BASE_INPUT, orderStatus: 21 });
    expect(result.category).toBe(RecoveryCategory.CONFIRMED_FAILURE);
    expect(result.refundPermitted).toBe(true);
  });

  it('classifies status=22 (expired) as CONFIRMED_FAILURE', () => {
    const result = classifyProviderOutcome({ ...BASE_INPUT, orderStatus: 22 });
    expect(result.category).toBe(RecoveryCategory.CONFIRMED_FAILURE);
    expect(result.refundPermitted).toBe(true);
  });

  it('classifies compliance_review failure correctly', () => {
    const result = classifyProviderOutcome({
      ...BASE_INPUT,
      orderStatus: 20,
      providerReasonCode: 'compliance_hold',
    });
    expect(result.category).toBe(RecoveryCategory.CONFIRMED_FAILURE);
    expect(result.failureReason).toBe(FailureReason.COMPLIANCE_REVIEW);
    expect(result.refundPermitted).toBe(false); // blocked pending review
    expect(result.manualReviewRequired).toBe(true);
    expect(result.nextAction).toBe(RecoveryNextAction.CONTACT_SUPPORT);
  });

  it('classifies status=4 (processing) as PROCESSING — no refund', () => {
    const result = classifyProviderOutcome({ ...BASE_INPUT, orderStatus: 4 });
    expect(result.category).toBe(RecoveryCategory.PROCESSING);
    expect(result.refundPermitted).toBe(false);
    expect(result.retryPermitted).toBe(false);
    expect(result.nextAction).toBe(RecoveryNextAction.WAIT);
  });

  it('classifies status=99 as UNKNOWN_OUTCOME — no refund', () => {
    const result = classifyProviderOutcome({ ...BASE_INPUT, orderStatus: 99 });
    expect(result.category).toBe(RecoveryCategory.UNKNOWN_OUTCOME);
    expect(result.refundPermitted).toBe(false);
    expect(result.retryPermitted).toBe(false);
    expect(result.manualReviewRequired).toBe(true);
  });

  it('never permits refund when outcome is unknown — even after many timeouts', () => {
    const result = classifyProviderOutcome({
      ...BASE_INPUT,
      orderStatus: 4,
      consecutiveTimeouts: 10,
    });
    expect(result.refundPermitted).toBe(false);
    expect(result.category).toBe(RecoveryCategory.UNKNOWN_OUTCOME);
  });

  it('classifies unconfirmed order creation as UNKNOWN_OUTCOME', () => {
    const result = classifyProviderOutcome({
      ...BASE_INPUT,
      orderStatus: 0,
      orderCreationConfirmed: false,
    });
    expect(result.category).toBe(RecoveryCategory.UNKNOWN_OUTCOME);
    expect(result.refundPermitted).toBe(false);
    expect(result.retryPermitted).toBe(false);
  });

  it('preserves raw provider status in every decision', () => {
    const result = classifyProviderOutcome({ ...BASE_INPUT, orderStatus: 20, providerReasonCode: 'bank_rejected' });
    expect(result.providerStatusRaw).toBe('20');
    expect(result.providerReasonCodeRaw).toBe('bank_rejected');
  });
});
