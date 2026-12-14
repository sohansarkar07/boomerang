/**
 * GaianSandboxAdapter — deterministic simulator for development and demo.
 *
 * IMPORTANT: This adapter produces SIMULATED results.
 * Every response from this adapter is clearly marked isLive: false.
 * Never present simulator results as real provider transactions.
 *
 * Scenario control: set the scenario via constructor to get deterministic
 * outcomes for each demo path.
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

export type SandboxScenario =
  | 'success'
  | 'bank_rejected'
  | 'invalid_account'
  | 'provider_timeout'
  | 'unknown_outcome'
  | 'compliance_review'
  | 'delayed_success'; // success but only after several polls

interface SandboxOptions {
  scenario?: SandboxScenario;
  delayMs?: number;
}

const MOCK_EXCHANGE_RATE = 25_200; // 1 USDC = 25,200 VND (illustrative)
const FEE_PCT = 0.015; // 1.5%

/** Map scenario → sequence of status codes returned on successive polls */
const STATUS_SEQUENCE: Record<SandboxScenario, number[]> = {
  success: [4, 10],
  bank_rejected: [4, 20],
  invalid_account: [4, 20],
  provider_timeout: [4, 4, 4, 99],
  unknown_outcome: [4, 99],
  compliance_review: [4, 20],
  delayed_success: [0, 1, 3, 4, 4, 10],
};

const REASON_CODE_FOR_SCENARIO: Partial<Record<SandboxScenario, string>> = {
  bank_rejected: 'bank_rejected',
  invalid_account: 'invalid_account_number',
  compliance_review: 'compliance_hold',
};

export class GaianSandboxAdapter implements GaianProvider {
  private scenario: SandboxScenario;
  private delayMs: number;
  private pollCounts: Map<string, number> = new Map();

  constructor({ scenario = 'success', delayMs = 0 }: SandboxOptions = {}) {
    this.scenario = scenario;
    this.delayMs = delayMs;
  }

  private async delay(): Promise<void> {
    if (this.delayMs > 0) {
      await new Promise((r) => setTimeout(r, this.delayMs));
    }
  }

  async parseQR(qrString: string): Promise<ParsedQR> {
    await this.delay();
    // Parse simple VietQR format: bankBin|accountNumber|amount|description
    // Real VietQR is EMVCo encoded — the live adapter handles that.
    const parts = qrString.split('|');
    if (parts.length >= 2) {
      return {
        bankBin: parts[0] ?? '970436',
        accountNumber: parts[1] ?? '1234567890',
        amount: parts[2] ? parseInt(parts[2], 10) : undefined,
        description: parts[3],
        bankName: 'Vietcombank (Simulated)',
        accountName: 'NGUYEN VAN A (Simulated)',
        raw: qrString,
      };
    }
    // Fallback for arbitrary test strings
    return {
      bankBin: '970436',
      bankName: 'Vietcombank (Simulated)',
      accountNumber: '1234567890',
      accountName: 'NGUYEN VAN A (Simulated)',
      amount: 500_000,
      description: 'Test payment',
      raw: qrString,
    };
  }

  async quotePrefund(params: {
    qrString: string;
    vndAmount: number;
    userId: string;
  }): Promise<QuoteResult> {
    await this.delay();
    const usdcRaw = params.vndAmount / MOCK_EXCHANGE_RATE;
    const fee = usdcRaw * FEE_PCT;
    const total = usdcRaw + fee;

    return {
      quoteId: `sim_quote_${Date.now()}`,
      vndAmount: params.vndAmount,
      usdcAmount: total.toFixed(6),
      exchangeRate: MOCK_EXCHANGE_RATE,
      fee: fee.toFixed(6),
      expiresAt: new Date(Date.now() + 120_000), // 120s TTL
      isLive: false,
    };
  }

  async placePrefundedOrder(params: {
    quoteId: string;
    idempotencyKey: string;
  }): Promise<PayoutResult> {
    await this.delay();
    const orderId = `sim_order_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    this.pollCounts.set(orderId, 0);
    return {
      orderId,
      status: 'pending',
      statusCode: 0,
      createdAt: new Date(),
      encodedTransaction: null,
      isLive: false,
    };
  }

  async getOrderStatus(params: { orderId: string }): Promise<OrderStatus> {
    await this.delay();
    const count = this.pollCounts.get(params.orderId) ?? 0;
    this.pollCounts.set(params.orderId, count + 1);

    const sequence = STATUS_SEQUENCE[this.scenario];
    const statusCode = sequence[Math.min(count, sequence.length - 1)] ?? 99;
    const reasonCode = count >= sequence.length - 1
      ? REASON_CODE_FOR_SCENARIO[this.scenario]
      : undefined;

    const TERMINAL = new Set([10, 20, 21, 22]);
    const LABELS: Record<number, string> = {
      0: 'pending', 1: 'awaiting_deposit', 2: 'payment_received',
      3: 'queued', 4: 'processing', 10: 'completed',
      20: 'failed', 21: 'cancelled', 22: 'expired', 99: 'unknown',
    };

    return {
      orderId: params.orderId,
      statusCode,
      statusLabel: LABELS[statusCode] ?? 'unknown',
      isTerminal: TERMINAL.has(statusCode),
      reasonCode,
      rawResponse: {
        orderId: params.orderId,
        status: statusCode,
        statusLabel: LABELS[statusCode],
        reasonCode,
        _simulated: true,
        _scenario: this.scenario,
        _pollCount: count,
      },
      retrievedAt: new Date(),
      isLive: false,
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
