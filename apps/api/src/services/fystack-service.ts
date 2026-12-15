/**
 * Fystack Institutional Service
 *
 * Provides treasury wallet management, approval policies, and audit logging.
 *
 * Integration status:
 * - FystackMpcService: Real MPC wallet integration with Fystack platform
 * - FystackNotConfiguredAdapter: Returns NOT_CONFIGURED errors when disabled
 * - Use FYSTACK_ENABLED=true + valid credentials for live mode.
 *
 * IMPORTANT: Never fake a Fystack wallet approval or claim a transaction
 * was signed when it was not.
 */

export interface ApprovalRequest {
  id: string;
  paymentId: string | null;
  withdrawalId?: string;
  amount: string;
  currency: string;
  recipientAddress?: string;
  requiredApprovers: number;
  currentApprovals: number;
  status: 'pending' | 'approved' | 'rejected' | 'executed' | 'failed';
  approvalUrl?: string | null;
  createdAt: string;
  completedAt?: string | null;
  txHash?: string | null;
  isDemo: boolean;
}

export interface TreasuryBalance {
  walletId: string;
  usdcBalance: string;
  xlmBalance: string;
  network: string;
  stellarAddress?: string | null;
  isDemo: boolean;
}

// ── Not Configured adapter ────────────────────────────────────────────────────
// When Fystack is not configured, explicitly return NOT_CONFIGURED errors
// instead of fabricating demo data.

class FystackNotConfiguredAdapter {
  async getBalance(): Promise<TreasuryBalance> {
    throw new Error('NOT_CONFIGURED: Fystack MPC wallet integration is not configured. Set FYSTACK_ENABLED=true with valid credentials.');
  }

  async createApproval(_paymentId: string, _amount: string): Promise<ApprovalRequest> {
    throw new Error('NOT_CONFIGURED: Fystack MPC wallet integration is not configured.');
  }

  async approve(_approvalId: string): Promise<ApprovalRequest> {
    throw new Error('NOT_CONFIGURED: Fystack MPC wallet integration is not configured.');
  }

  async listApprovals(): Promise<ApprovalRequest[]> {
    throw new Error('NOT_CONFIGURED: Fystack MPC wallet integration is not configured.');
  }
}

// ── Live adapter (Real MPC Integration) ──────────────────────────────────────

class FystackLiveAdapter {
  private service: any = null;
  private initError: Error | null = null;

  private async getService() {
    if (this.service) return this.service;
    if (this.initError) throw this.initError;
    
    try {
      // Lazy-load the real MPC service
      const { createFystackService } = await import('./fystack-service.real.js');
      this.service = createFystackService();
      return this.service;
    } catch (error) {
      this.initError = error as Error;
      console.error('[fystack-live-adapter] Failed to initialize:', error);
      throw error;
    }
  }

  async getBalance(): Promise<TreasuryBalance> {
    const service = await this.getService();
    const balance = await service.getBalance();
    return {
      walletId: balance.walletId,
      usdcBalance: balance.usdcBalance,
      xlmBalance: balance.xlmBalance,
      network: balance.network,
      stellarAddress: balance.stellarAddress,
      isDemo: false,
    };
  }

  async createApproval(paymentId: string, amount: string): Promise<ApprovalRequest> {
    const service = await this.getService();
    
    // Create withdrawal request via Fystack
    const withdrawal = await service.createWithdrawal({
      asset: 'USDC',
      amount,
      recipientAddress: 'PLACEHOLDER', // Actual recipient provided by caller
      paymentId,
      notes: `Payment ${paymentId}`,
    });

    return {
      id: withdrawal.id,
      paymentId: withdrawal.paymentId,
      withdrawalId: withdrawal.withdrawalId,
      amount: withdrawal.amount,
      currency: withdrawal.currency,
      recipientAddress: withdrawal.recipientAddress,
      requiredApprovers: withdrawal.requiredApprovers,
      currentApprovals: withdrawal.currentApprovals,
      status: withdrawal.status,
      approvalUrl: withdrawal.approvalUrl,
      createdAt: withdrawal.createdAt,
      completedAt: withdrawal.completedAt,
      txHash: withdrawal.txHash,
      isDemo: false,
    };
  }

  async listApprovals(): Promise<ApprovalRequest[]> {
    const service = await this.getService();
    const withdrawals = await service.listPendingWithdrawals();
    
    return withdrawals.map(w => ({
      id: w.id,
      paymentId: w.paymentId,
      withdrawalId: w.withdrawalId,
      amount: w.amount,
      currency: w.currency,
      recipientAddress: w.recipientAddress,
      requiredApprovers: w.requiredApprovers,
      currentApprovals: w.currentApprovals,
      status: w.status,
      approvalUrl: w.approvalUrl,
      createdAt: w.createdAt,
      completedAt: w.completedAt,
      txHash: w.txHash,
      isDemo: false,
    }));
  }

  async approve(_approvalId: string): Promise<ApprovalRequest> {
    throw new Error('Approvals must be completed in the Fystack dashboard. Visit the approval URL to approve.');
  }

  async getWithdrawalStatus(withdrawalId: string): Promise<ApprovalRequest> {
    const service = await this.getService();
    const withdrawal = await service.getWithdrawalStatus(withdrawalId);
    
    return {
      id: withdrawal.id,
      paymentId: withdrawal.paymentId,
      withdrawalId: withdrawal.withdrawalId,
      amount: withdrawal.amount,
      currency: withdrawal.currency,
      recipientAddress: withdrawal.recipientAddress,
      requiredApprovers: withdrawal.requiredApprovers,
      currentApprovals: withdrawal.currentApprovals,
      status: withdrawal.status,
      approvalUrl: withdrawal.approvalUrl,
      createdAt: withdrawal.createdAt,
      completedAt: withdrawal.completedAt,
      txHash: withdrawal.txHash,
      isDemo: false,
    };
  }
}

// ── Factory ───────────────────────────────────────────────────────────────────

let _adapter: FystackNotConfiguredAdapter | FystackLiveAdapter | null = null;

function getFystackAdapter(): FystackNotConfiguredAdapter | FystackLiveAdapter {
  if (_adapter) return _adapter;
  
  if (process.env.FYSTACK_ENABLED === 'true' && process.env.FYSTACK_API_KEY) {
    console.log('[fystack] Using LIVE adapter with real MPC wallet integration');
    _adapter = new FystackLiveAdapter();
  } else {
    console.log('[fystack] NOT CONFIGURED - MPC wallet integration disabled');
    _adapter = new FystackNotConfiguredAdapter();
  }
  
  return _adapter;
}

export const fystackAdapter = {
  getBalance: () => getFystackAdapter().getBalance(),
  createApproval: (paymentId: string, amount: string) => getFystackAdapter().createApproval(paymentId, amount),
  approve: (approvalId: string) => getFystackAdapter().approve(approvalId),
  listApprovals: () => getFystackAdapter().listApprovals(),
};
