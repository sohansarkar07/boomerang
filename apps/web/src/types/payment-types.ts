import type { PaymentState } from './payment-states';
import type { RecoveryDecision } from './recovery-types';

export interface VietQRData {
  bankBin: string;
  bankName?: string;
  accountNumber: string;
  accountName?: string;
  amount?: number; // VND
  description?: string;
  raw: string; // original QR string, hashed for evidence
}

export interface QuoteSnapshot {
  quoteId: string;
  vndAmount: number;
  usdcAmount: string; // decimal string, e.g. "12.345000"
  exchangeRate: number; // VND per USDC
  fee: string; // USDC
  expiresAt: string; // ISO-8601
  provider: 'gaian' | 'simulated';
  /** True when this quote was obtained from the live Gaian API */
  isLive: boolean;
}

export interface PaymentIntent {
  id: string;
  state: PaymentState;
  payerWalletAddress: string;
  recipientQrHash: string; // SHA-256 of raw QR string — no bank details stored
  recipientBankBin: string;
  recipientAccountNumber: string; // stored server-side only, never on-chain
  quote: QuoteSnapshot;
  escrowTransactionHash?: string;
  escrowLedgerSequence?: number;
  providerOrderId?: string;
  retryCount: number;
  retryHistory: RetryRecord[];
  recoveryDecision?: RecoveryDecision;
  finalTransactionHash?: string; // release or refund tx
  evidenceHash?: string; // SHA-256 of the full evidence bundle
  stellarEvidenceTxHash?: string; // on-chain evidence commitment
  createdAt: string;
  updatedAt: string;
}

export interface RetryRecord {
  attemptNumber: number;
  providerOrderId: string;
  status: string;
  startedAt: string;
  resolvedAt?: string;
  failureReason?: string;
}

export interface TimelineEvent {
  id: string;
  paymentId: string;
  eventType: TimelineEventType;
  source: 'user' | 'backend' | 'provider' | 'contract' | 'system';
  relatedId?: string; // order ID, tx hash, etc.
  evidenceRef?: string;
  verificationStatus: 'verified' | 'unverified' | 'disputed';
  metadata: Record<string, unknown>;
  /** Whether this event is from a simulated scenario */
  simulated: boolean;
  createdAt: string;
}

export const TimelineEventType = {
  PAYMENT_CREATED: 'PAYMENT_CREATED',
  QR_PARSED: 'QR_PARSED',
  QUOTE_RECEIVED: 'QUOTE_RECEIVED',
  QUOTE_ACCEPTED: 'QUOTE_ACCEPTED',
  QUOTE_EXPIRED: 'QUOTE_EXPIRED',
  ESCROW_SUBMITTED: 'ESCROW_SUBMITTED',
  ESCROW_CONFIRMED: 'ESCROW_CONFIRMED',
  PAYOUT_INITIATED: 'PAYOUT_INITIATED',
  PROVIDER_STATUS_UPDATE: 'PROVIDER_STATUS_UPDATE',
  VERIFICATION_ATTEMPT: 'VERIFICATION_ATTEMPT',
  RECOVERY_CLASSIFIED: 'RECOVERY_CLASSIFIED',
  RETRY_INITIATED: 'RETRY_INITIATED',
  RETRY_RESOLVED: 'RETRY_RESOLVED',
  REFUND_REQUESTED: 'REFUND_REQUESTED',
  REFUND_CONFIRMED: 'REFUND_CONFIRMED',
  ESCROW_RELEASED: 'ESCROW_RELEASED',
  REVIEW_FLAGGED: 'REVIEW_FLAGGED',
  EVIDENCE_ANCHORED: 'EVIDENCE_ANCHORED',
} as const;

export type TimelineEventType =
  (typeof TimelineEventType)[keyof typeof TimelineEventType];
