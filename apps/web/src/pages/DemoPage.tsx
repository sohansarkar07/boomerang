/**
 * Demo / Adversarial Scenario Simulator
 *
 * Shows judges all 8 recovery scenarios with deterministic outcomes.
 * Every scenario is visibly labelled SIMULATED.
 * Never mixed with live provider results.
 */

import { useState } from 'react';
import {
  CheckCircle2, XCircle, AlertTriangle, Clock,
  Shield, RefreshCw, ChevronRight, Play, Zap,
} from 'lucide-react';
import { cn } from '@/lib/cn';

interface Scenario {
  id: string;
  label: string;
  description: string;
  outcome: 'success' | 'failure' | 'unknown' | 'review';
  steps: ScenarioStep[];
}

interface ScenarioStep {
  label: string;
  detail: string;
  status: 'blocked' | 'permitted' | 'info' | 'protected';
}

const SCENARIOS: Scenario[] = [
  {
    id: 'A',
    label: 'Successful payout',
    description: 'Provider verifies completion → escrow released.',
    outcome: 'success',
    steps: [
      { label: 'What happened', detail: 'Gaian processed the VietQR payout. Status: completed (10).', status: 'info' },
      { label: 'What Boomerang detected', detail: 'CONFIRMED_SUCCESS — provider evidence verified.', status: 'info' },
      { label: 'Action permitted', detail: 'Escrow released to provider reimbursement address.', status: 'permitted' },
      { label: 'Why safe', detail: 'Release only triggers after authenticated terminal status = 10.', status: 'info' },
      { label: 'Final state', detail: 'COMPLETED', status: 'permitted' },
    ],
  },
  {
    id: 'B',
    label: 'Confirmed failure → refund',
    description: 'Bank rejects transfer → verified failure → payer refund.',
    outcome: 'failure',
    steps: [
      { label: 'What happened', detail: 'Receiving bank returned NACK. Gaian status: failed (20), reason: bank_rejected.', status: 'info' },
      { label: 'What Boomerang detected', detail: 'CONFIRMED_FAILURE · BANK_REJECTED — reason code preserved verbatim.', status: 'info' },
      { label: 'Action permitted', detail: 'Refund available. Payer can reclaim USDC.', status: 'permitted' },
      { label: 'Why safe', detail: 'Refund only permitted after terminal failure with authenticated evidence.', status: 'info' },
      { label: 'Final state', detail: 'REFUNDED', status: 'permitted' },
    ],
  },
  {
    id: 'C',
    label: 'Provider timeout → unknown',
    description: 'No response after 3 consecutive timeouts.',
    outcome: 'unknown',
    steps: [
      { label: 'What happened', detail: 'Status checks returned HTTP timeout 3× in a row.', status: 'info' },
      { label: 'What Boomerang detected', detail: 'UNKNOWN_OUTCOME — insufficient evidence to determine fate of funds.', status: 'info' },
      { label: 'Action BLOCKED', detail: 'Automatic refund BLOCKED. Automatic release BLOCKED.', status: 'blocked' },
      { label: 'Why safe', detail: 'A timeout is not a confirmed failure. Funds remain locked for investigation.', status: 'protected' },
      { label: 'Final state', detail: 'PAYOUT_UNKNOWN — awaiting manual investigation.', status: 'protected' },
    ],
  },
  {
    id: 'D',
    label: 'Duplicate webhook rejected',
    description: 'Provider sends same event twice.',
    outcome: 'review',
    steps: [
      { label: 'What happened', detail: 'Webhook event ID "evt_7x9abc" received twice.', status: 'info' },
      { label: 'What Boomerang detected', detail: 'Duplicate event ID in idempotency log.', status: 'info' },
      { label: 'Action BLOCKED', detail: 'Second event silently rejected — no state change, no duplicate settlement.', status: 'blocked' },
      { label: 'Why safe', detail: 'All webhook events checked against DuplicateWebhookLog before processing.', status: 'info' },
      { label: 'Final state', detail: 'Unchanged — idempotent processing confirmed.', status: 'permitted' },
    ],
  },
  {
    id: 'E',
    label: 'Replayed attestation rejected',
    description: 'Attacker replays a settlement attestation.',
    outcome: 'review',
    steps: [
      { label: 'What happened', detail: 'Settlement attestation for payment-123 submitted a second time.', status: 'info' },
      { label: 'What Boomerang detected', detail: 'Soroban contract: payment already in COMPLETED state — transition REJECTED.', status: 'info' },
      { label: 'Action BLOCKED', detail: 'Contract panics on attempted double-release.', status: 'blocked' },
      { label: 'Why safe', detail: 'State machine enforces: COMPLETED → any = forbidden. Contract enforces this independently.', status: 'info' },
      { label: 'Final state', detail: 'COMPLETED — unchanged.', status: 'permitted' },
    ],
  },
  {
    id: 'F',
    label: 'Expired quote',
    description: 'User tries to pay after quote TTL.',
    outcome: 'review',
    steps: [
      { label: 'What happened', detail: 'Quote quoteId-789 had a 120s TTL. User submitted after 180s.', status: 'info' },
      { label: 'What Boomerang detected', detail: 'quoteExpiresAt in the past at escrow confirmation time.', status: 'info' },
      { label: 'Action BLOCKED', detail: 'Payment rejected with QUOTE_EXPIRED. Escrow deposit not initiated.', status: 'blocked' },
      { label: 'Why safe', detail: 'No USDC was locked — no escrow transaction created.', status: 'info' },
      { label: 'Final state', detail: 'QUOTED — user must fetch a new quote.', status: 'info' },
    ],
  },
  {
    id: 'G',
    label: 'Conflicting evidence',
    description: 'Provider returns contradictory status codes.',
    outcome: 'review',
    steps: [
      { label: 'What happened', detail: 'First poll: processing (4). Second poll: completed (10). Third poll: failed (20).', status: 'info' },
      { label: 'What Boomerang detected', detail: 'Terminal statuses conflict — REQUIRES_REVIEW classification.', status: 'info' },
      { label: 'Action', detail: 'Flagged UNDER_REVIEW. No automatic release or refund.', status: 'protected' },
      { label: 'Why safe', detail: 'Conflicting evidence is treated as unknown — requires human investigation.', status: 'info' },
      { label: 'Final state', detail: 'UNDER_REVIEW — awaiting support resolution.', status: 'protected' },
    ],
  },
  {
    id: 'H',
    label: 'Delayed completion — no duplicate',
    description: 'Original order succeeds after delay; no second payout created.',
    outcome: 'success',
    steps: [
      { label: 'What happened', detail: 'Payout appeared stuck. Backend polled original order ID rather than creating a new one.', status: 'info' },
      { label: 'What Boomerang detected', detail: 'Order still in processing (4) state — not a timeout failure.', status: 'info' },
      { label: 'Action BLOCKED', detail: 'New payout creation BLOCKED — original order outcome still open.', status: 'blocked' },
      { label: 'On completion', detail: 'Original order reached completed (10). Escrow released normally.', status: 'permitted' },
      { label: 'Final state', detail: 'COMPLETED — single payout, single release.', status: 'permitted' },
    ],
  },
];

const OUTCOME_STYLE: Record<Scenario['outcome'], string> = {
  success: 'bg-success-bg border-success/20 text-success',
  failure: 'bg-info-bg border-info/20 text-info',
  unknown: 'bg-danger-bg border-danger/20 text-danger',
  review: 'bg-warning-bg border-warning/20 text-warning',
};

const STEP_STYLE: Record<ScenarioStep['status'], string> = {
  blocked:   'bg-danger-bg border-danger/20 text-danger',
  permitted: 'bg-success-bg border-success/20 text-success',
  protected: 'bg-warning-bg border-warning/20 text-warning',
  info:      'bg-surface-raised border-border text-ink-secondary',
};

export function DemoPage() {
  const [expanded, setExpanded] = useState<string | null>('A');

  return (
    <div className="max-w-3xl mx-auto px-6 py-8 animate-fade-in">
      {/* Header */}
      <div className="mb-8">
        <div className="section-label mb-4 w-fit">
          <span className="w-1.5 h-1.5 rounded-full bg-warning animate-pulse-soft" />
          All scenarios simulated
        </div>
        <h1 className="text-2xl font-bold tracking-tight mb-2">
          Adversarial Recovery Scenarios
        </h1>
        <p className="text-sm text-ink-secondary">
          Eight deterministic scenarios showing how Boomerang handles every payment
          outcome — including the ones providers don't tell you about.
        </p>
      </div>

      {/* Warning banner */}
      <div className="flex items-start gap-2.5 p-4 bg-warning-bg border border-warning/20 rounded-button mb-6 text-sm text-warning">
        <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
        <p>
          <strong>Demonstration environment.</strong> All scenarios below use the
          deterministic sandbox simulator. No live provider API calls are made.
          Simulated results are never mixed with real transactions.
        </p>
      </div>

      {/* Scenario list */}
      <div className="space-y-3">
        {SCENARIOS.map((scenario) => {
          const isOpen = expanded === scenario.id;
          return (
            <div
              key={scenario.id}
              className={cn(
                'card overflow-hidden transition-shadow duration-200',
                isOpen && 'shadow-card-raised',
              )}
            >
              {/* Scenario header */}
              <button
                className="w-full flex items-center gap-4 p-5 text-left hover:bg-surface-raised transition-colors"
                onClick={() => setExpanded(isOpen ? null : scenario.id)}
              >
                <span className="font-mono text-xs text-ink-muted w-5 shrink-0">{scenario.id}</span>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm">{scenario.label}</p>
                  <p className="text-xs text-ink-secondary mt-0.5">{scenario.description}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className={cn(
                    'badge text-xs border',
                    OUTCOME_STYLE[scenario.outcome],
                  )}>
                    {scenario.outcome}
                  </span>
                  <ChevronRight className={cn(
                    'w-4 h-4 text-ink-muted transition-transform duration-200',
                    isOpen && 'rotate-90',
                  )} />
                </div>
              </button>

              {/* Expanded steps */}
              {isOpen && (
                <div className="border-t border-border px-5 pb-5 pt-4 space-y-2.5 animate-slide-up">
                  {scenario.steps.map((step, i) => (
                    <div
                      key={i}
                      className={cn(
                        'flex items-start gap-3 p-3 rounded-button border text-xs',
                        STEP_STYLE[step.status],
                      )}
                    >
                      <span className="font-mono text-[10px] opacity-60 mt-0.5 shrink-0 w-3">{i + 1}</span>
                      <div>
                        <p className="font-semibold mb-0.5">{step.label}</p>
                        <p className="opacity-80">{step.detail}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Try it */}
      <div className="card p-6 mt-8 text-center">
        <div className="w-10 h-10 bg-ink rounded-full flex items-center justify-center mx-auto mb-4">
          <Zap className="w-5 h-5 text-white" />
        </div>
        <h2 className="font-bold text-lg mb-2">Try it live</h2>
        <p className="text-sm text-ink-secondary mb-4">
          Send a simulated payment and watch the recovery engine classify it in real time.
        </p>
        <a href="/pay" className="btn-primary inline-flex">
          <Play className="w-4 h-4" />
          Start a payment
        </a>
      </div>
    </div>
  );
}
