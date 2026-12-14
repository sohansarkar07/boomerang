/**
 * GaianLiveAdapter — wraps the official @gaian-network/sdk.
 *
 * IMPORTANT INTEGRATION NOTES (from API research):
 * - Gaian v2 SDK supports Ethereum/Solana chains, NOT Stellar natively.
 * - We use the PREFUNDED flow exclusively: quotePrefund → placePrefundedOrder → poll.
 *   This flow settles from tenant USDC balance; no on-chain Stellar step in Gaian's system.
 * - Our Soroban escrow handles the Stellar side independently.
 * - Escrow reimbursement arrangement must be confirmed with Gaian before production.
 *
 * This adapter requires GAIAN_API_KEY and GAIAN_API_SECRET environment variables.
 */

import { classifyProviderOutcome } from '@boomerang/recovery-engine';
import type { RecoveryDecision } from '@boomerang/shared';
import type {
  GaianProvider,
  ParsedQR,
  QuoteResult,
  PayoutResult,
  OrderStatus,
} from './provider-interface';

/** Dynamically import the SDK to avoid errors when it is not installed */
async function getClient(): Promise<unknown> {
  try {
    const { GaianClient } = await import('@gaian-network/sdk' as string);
    const apiKey = process.env.GAIAN_API_KEY;
    const secretKey = process.env.GAIAN_API_SECRET;
    if (!apiKey || !secretKey) {
      throw new Error('GAIAN_API_KEY and GAIAN_API_SECRET must be set');
    }
    return new GaianClient({
      apiKey,
      secretKey,
      environment: (process.env.GAIAN_ENVIRONMENT as 'sandbox' | 'production') ?? 'sandbox',
    });
  } catch (err) {
    throw new Error(
      `Failed to create Gaian client: ${err instanceof Error ? err.message : String(err)}`,
    );
  }
}

export class GaianLiveAdapter implements GaianProvider {
  private clientPromise: Promise<unknown>;

  constructor() {
    this.clientPromise = getClient();
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private async client(): Promise<any> {
    return this.clientPromise;
  }

  async parseQR(qrString: string): Promise<ParsedQR> {
    const c = await this.client();
    const resp = await c.parseQr({ qrString, country: 'VN' });
    if (!resp.success || !resp.data) {
      throw new Error(`Gaian parseQr failed: ${JSON.stringify(resp)}`);
    }
    return {
      bankBin: resp.data.bankBin,
      bankName: resp.data.bankName,
      accountNumber: resp.data.accountNumber,
      accountName: resp.data.accountName,
      amount: resp.data.amount,
      description: resp.data.description,
      raw: qrString,
    };
  }

  async quotePrefund(params: {
    qrString: string;
    vndAmount: number;
    userId: string;
  }): Promise<QuoteResult> {
    const c = await this.client();
    const resp = await c.quotePrefund({
      qrString: params.qrString,
      amount: params.vndAmount,
      settlementCurrency: 'USDC',
      userId: params.userId,
    });
    if (!resp.success || !resp.data) {
      throw new Error(`Gaian quotePrefund failed: ${JSON.stringify(resp)}`);
    }
    const d = resp.data;
    return {
      quoteId: d.quoteId,
      vndAmount: d.fiatAmount ?? params.vndAmount,
      usdcAmount: d.cryptoAmount ?? d.settlementAmount,
      exchangeRate: d.exchangeRate ?? 0,
      fee: d.fee ?? '0',
      expiresAt: new Date(d.expiresAt ?? Date.now() + 120_000),
      isLive: true,
    };
  }

  async placePrefundedOrder(params: {
    quoteId: string;
    idempotencyKey: string;
  }): Promise<PayoutResult> {
    const c = await this.client();
    // The SDK does not expose idempotency keys directly — use the quoteId as natural idempotency
    const resp = await c.placePrefundedOrder({ quoteId: params.quoteId });
    if (!resp.success || !resp.data) {
      throw new Error(`Gaian placePrefundedOrder failed: ${JSON.stringify(resp)}`);
    }
    const d = resp.data;
    return {
      orderId: d.orderId,
      status: d.status ?? 'pending',
      statusCode: d.statusCode ?? 0,
      createdAt: new Date(d.createdAt ?? Date.now()),
      encodedTransaction: null, // prefunded flow has no on-chain step
      isLive: true,
    };
  }

  async getOrderStatus(params: { orderId: string }): Promise<OrderStatus> {
    const c = await this.client();
    const resp = await c.getOrderStatus({ orderId: params.orderId });
    if (!resp.success || !resp.data) {
      throw new Error(`Gaian getOrderStatus failed: ${JSON.stringify(resp)}`);
    }
    const d = resp.data;
    const TERMINAL = new Set([10, 20, 21, 22]);
    return {
      orderId: params.orderId,
      statusCode: d.status ?? 99,
      statusLabel: d.statusLabel ?? 'unknown',
      isTerminal: TERMINAL.has(d.status ?? 99),
      reasonCode: d.failureReason ?? d.reason ?? undefined,
      fiatAmount: d.fiatAmount,
      fiatCurrency: d.fiatCurrency,
      rawResponse: d,
      retrievedAt: new Date(),
      isLive: true,
    };
  }

  classifyResponse(status: OrderStatus): RecoveryDecision {
    return classifyProviderOutcome({
      orderStatus: status.statusCode,
      providerReasonCode: status.reasonCode,
      ageMs: Date.now() - status.retrievedAt.getTime(),
      consecutiveTimeouts: 0,
      orderCreationConfirmed: true,
      terminalStatusReceived: status.isTerminal,
    });
  }
}
