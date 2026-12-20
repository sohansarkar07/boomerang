/**
 * Shared API request / response shapes used by both frontend and backend.
 */

export interface ApiResponse<T> {
  success: true;
  data: T;
  requestId: string;
}

export interface ApiError {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
  requestId: string;
}

// POST /api/payments/parse-qr
export interface ParseQrRequest {
  qrString: string;
}

export interface ParseQrResponse {
  bankBin: string;
  bankName?: string;
  accountNumber: string;
  accountName?: string;
  amount?: number;
  description?: string;
  recipientQrHash: string;
  /** True when parsed by live Gaian API */
  isLive: boolean;
}

// POST /api/payments/quote
export interface QuoteRequest {
  qrString: string;
  vndAmount: number;
  userId?: string;
}

export interface QuoteResponse {
  quoteId: string;
  vndAmount: number;
  usdcAmount: string;
  exchangeRate: number;
  fee: string;
  expiresAt: string;
  isLive: boolean;
  /** Present when Reflector is enabled and feed is fresh */
  referenceRate?: number;
  spreadPct?: number;
  spreadWarning?: boolean;
}

// POST /api/payments
export interface CreatePaymentRequest {
  quoteId: string;
  payerWalletAddress: string;
  qrString: string;
}

export interface CreatePaymentResponse {
  paymentId: string;
  state: string;
  usdcAmount: string;
  escrowInstructions: EscrowInstructions;
}

export interface EscrowInstructions {
  contractId: string;
  paymentIntentId: string;
  usdcAmount: string;
  /** Pre-built XDR transaction for the wallet to sign */
  unsignedXdr: string;
}

// POST /api/payments/:id/confirm
export interface ConfirmEscrowRequest {
  signedXdr: string;
  stellarTxHash: string;
}

// POST /api/payments/:id/retry
export interface RetryRequest {
  correctedAccountNumber?: string;
  correctedBankBin?: string;
}

// POST /api/payments/:id/refund
export interface RefundRequest {
  paymentId: string;
}
