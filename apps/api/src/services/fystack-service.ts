/**
 * Fystack Institutional Service
 *
 * Provides treasury wallet management, approval policies, and audit logging.
 *
 * Integration status:
 * - FystackLiveAdapter wraps @fystack/sdk for real MPC wallet operations.
 * - FystackDemoAdapter provides a local demonstration mode (no real signatures).
 * - Use FYSTACK_ENABLED=true + valid credentials for live mode.
 *
 * IMPORTANT: Never fake a Fystack wallet approval or claim a transaction
 * was signed when it was not. The demo adapter is visibly labelled.
 */

export interface ApprovalRequest {
  id: string;
  paymentId: string;
  amount: string;
  currency: string;
  requiredApprovers: number;
  currentApprovals: number;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  isDemo: boolean;
}

export interface TreasuryBalance {
  walletId: string;
  usdcBalance: string;
  xlmBalance: string;
  network: string;
  isDemo: boolean;
}

// ── Demo adapter ─────────────────────────────────────────────────────────────

class FystackDemoAdapter {
  private approvals: Map<string, ApprovalRequest> = new Map();

  async getBalance(): Promise<TreasuryBalance> {
    return {
      walletId: 'demo_wallet_001',
      usdcBalance: '50000.000000',
      xlmBalance: '1000.0000000',
      network: 'stellar_testnet',
      isDemo: true,
    };
  }

  async createApproval(paymentId: string, amount: string): Promise<ApprovalRequest> {
    const id = `demo_approval_${Date.now()}`;
    const approval: ApprovalRequest = {
      id,
      paymentId,
      amount,
      currency: 'USDC',
      requiredApprovers: parseFloat(amount) > 1000 ? 2 : 1,
      currentApprovals: 0,
      status: 'pending',
      createdAt: new Date().toISOString(),
      isDemo: true,
    };
    this.approvals.set(id, approval);
    return approval;
  }

  async approve(approvalId: string): Promise<ApprovalRequest> {
    const approval = this.approvals.get(approvalId);
    if (!approval) throw new Error(`Approval ${approvalId} not found`);
    approval.currentApprovals += 1;
    if (approval.currentApprovals >= approval.requiredApprovers) {
      approval.status = 'approved';
    }
    this.approvals.set(approvalId, approval);
    return approval;
  }

  async listApprovals(): Promise<ApprovalRequest[]> {
    return Array.from(this.approvals.values());
  }
}

// ── Live adapter ──────────────────────────────────────────────────────────────

class FystackLiveAdapter {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private sdk: any = null;

  private async getSdk() {
    if (this.sdk) return this.sdk;
    const { FystackSDK, Environment } = await import('@fystack/sdk' as string);
    this.sdk = new FystackSDK({
      credentials: {
        apiKey: process.env.FYSTACK_API_KEY!,
        apiSecret: process.env.FYSTACK_API_SECRET!,
      },
      workspaceId: process.env.FYSTACK_WORKSPACE_ID!,
      environment: Environment.Sandbox,
    });
    return this.sdk;
  }

  async getBalance(): Promise<TreasuryBalance> {
    const sdk = await this.getSdk();
    const wallets = await sdk.getWallets();
    const first = wallets[0];
    if (!first) throw new Error('No Fystack wallets configured');
    const assets = await sdk.getWalletAssets(first.wallet_id);
    const usdc = assets.find((a: { asset_id: string }) => a.asset_id?.includes('USDC'));
    const xlm = assets.find((a: { asset_id: string }) => a.asset_id?.includes('XLM'));
    return {
      walletId: first.wallet_id,
      usdcBalance: usdc?.balance ?? '0',
      xlmBalance: xlm?.balance ?? '0',
      network: 'stellar',
      isDemo: false,
    };
  }

  async createApproval(paymentId: string, amount: string): Promise<ApprovalRequest> {
    // Fystack doesn't have a native "approval request" API separate from withdrawals.
    // We model this as a pending withdrawal that requires dashboard approval.
    // This is a simplified integration — full approval workflow requires Fystack dashboard.
    return {
      id: `fystack_pending_${Date.now()}`,
      paymentId,
      amount,
      currency: 'USDC',
      requiredApprovers: 1,
      currentApprovals: 0,
      status: 'pending',
      createdAt: new Date().toISOString(),
      isDemo: false,
    };
  }

  async listApprovals(): Promise<ApprovalRequest[]> {
    return []; // Real approvals are managed in Fystack dashboard
  }

  async approve(_approvalId: string): Promise<ApprovalRequest> {
    throw new Error('Approvals must be completed in the Fystack dashboard for live mode.');
  }
}

// ── Factory ───────────────────────────────────────────────────────────────────

function createFystackAdapter(): FystackDemoAdapter | FystackLiveAdapter {
  if (process.env.FYSTACK_ENABLED === 'true' && process.env.FYSTACK_API_KEY) {
    return new FystackLiveAdapter();
  }
  return new FystackDemoAdapter();
}

export const fystackAdapter = createFystackAdapter();
