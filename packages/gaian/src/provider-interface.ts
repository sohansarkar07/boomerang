/**
 * GaianProvider — the interface that both the live adapter and the
 * deterministic sandbox simulator must satisfy.
 *
 * The core payment logic depends only on this interface.
 * Swapping from simulator to live API requires no changes to business logic.
 */

import type { RecoveryDecision } from '@boomerang/shared';

export interface ParsedQR {
  bankBin: string;
  bankName?: string;
  accountNumber: string;
  accountName?: string;
  amount?: number;
  description?: string;
  raw: string;
}

export interface QuoteResult {
  quoteId: string;
  vndAmount: number;
  usdcAmount: string;
  exchangeRate: number;
  fee: string;
  expiresAt: Date;
  /** True when obtained from the live provider, false for simulated */
  isLive: boolean;
}

export interface PayoutResult {
  orderId: string;
  status: string;
  statusCode: number;
  createdAt: Date;
  /** Pre-built encoded transaction for standard (on-chain) flow — null for prefunded */
  encodedTransaction: string | null;
  isLive: boolean;
}

export interface OrderStatus {
  orderId: string;
  statusCode: number;
  statusLabel: string;
  isTerminal: boolean;
  reasonCode?: string;
  fiatAmount?: number;
  fiatCurrency?: string;
  /** Raw provider response body — preserved verbatim for audit */
  rawResponse: unknown;
  retrievedAt: Date;
  isLive: boolean;
}

export interface GaianProvider {
  /** Parse a VietQR string to extract recipient information */
  parseQR(qrString: string): Promise<ParsedQR>;

  /** Create a prefunded quote (no on-chain signing required) */
  quotePrefund(params: {
    qrString: string;
    vndAmount: number;
    userId: string;
  }): Promise<QuoteResult>;

  /** Place a prefunded order against an existing quote */
  placePrefundedOrder(params: {
    quoteId: string;
    idempotencyKey: string;
  }): Promise<PayoutResult>;

  /** Get the current status of an order */
  getOrderStatus(params: { orderId: string }): Promise<OrderStatus>;

  /**
   * Classify a provider response into a RecoveryDecision.
   * The provider adapter knows the most about the shape of its own responses.
   */
  classifyResponse(status: OrderStatus): RecoveryDecision;
}
