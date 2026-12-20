/**
 * Fystack MPC Wallet Integration - REAL IMPLEMENTATION
 *
 * Provides MPC wallet management, withdrawal creation, and approval tracking for
 * institutional treasury operations on Stellar.
 *
 * This service integrates with Fystack's hosted MPC platform to:
 * 1. Create and manage MPC wallets
 * 2. Query wallet balances (USDC, XLM) on Stellar
 * 3. Create withdrawal requests that require dashboard approval
 * 4. Poll withdrawal status and handle completion
 * 5. Build Stellar-specific transactions (escrow deposits, refunds, transfers)
 *
 * IMPORTANT: Fystack SDK does not have native Stellar support. We use their
 * withdrawal API and construct Stellar transactions ourselves.
 */

import { FystackSDK, Environment, WalletType, WalletPurpose, WithdrawalStatus, LocalPrivateKeySigner } from '@fystack/sdk';
import { Account, Asset, BASE_FEE, Keypair, Networks, Operation, TransactionBuilder } from '@stellar/stellar-sdk';

// ══════════════════════════════════════════════════════════════════════════════
// Types
// ══════════════════════════════════════════════════════════════════════════════

export interface MpcWalletInfo {
  walletId: string;
  name: string;
  stellarPublicKey: string | null;
  status: 'pending' | 'success' | 'error' | 'active';
  createdAt: string;
}

export interface TreasuryBalance {
  walletId: string;
  usdcBalance: string;
  xlmBalance: string;
  network: string;
  stellarAddress: string | null;
  isDemo: false;
}

export interface ApprovalRequest {
  id: string;
  withdrawalId: string;
  paymentId: string | null;
  amount: string;
  currency: string;
  recipientAddress: string;
  requiredApprovers: number;
  currentApprovals: number;
  status: 'pending' | 'approved' | 'rejected' | 'executed' | 'failed';
  approvalUrl: string | null;
  createdAt: string;
  completedAt: string | null;
  txHash: string | null;
  isDemo: false;
}

export interface WithdrawalRequest {
  asset: string;  // 'USDC' | 'XLM'
  amount: string;  // Decimal string e.g. "10.5"
  recipientAddress: string;  // Stellar G... address
  paymentId?: string;  // Optional link to payment record
  notes?: string;
}

export interface StellarTransactionRequest {
  operations: Array<{
    type: 'payment' | 'invoke_contract';
    destination?: string;
    asset?: { code: string; issuer: string } | 'native';
    amount?: string;
    contractId?: string;
    function?: string;
    args?: any[];
  }>;
  memo?: string;
  paymentId?: string;
}

// ══════════════════════════════════════════════════════════════════════════════
// Fystack MPC Service - REAL IMPLEMENTATION
// ══════════════════════════════════════════════════════════════════════════════

export class FystackMpcService {
  private sdk: FystackSDK;
  private workspaceId: string;
  private treasuryWalletId: string | null = null;
  private stellarPublicKey: string | null = null;

  constructor() {
    const apiKey = process.env.FYSTACK_API_KEY;
    const apiSecret = process.env.FYSTACK_API_SECRET;
    const workspaceId = process.env.FYSTACK_WORKSPACE_ID;
    const environment = process.env.FYSTACK_ENVIRONMENT || 'sandbox';

    if (!apiKey || !apiSecret || !workspaceId) {
      throw new Error('Fystack credentials not configured');
    }

    this.workspaceId = workspaceId;
    this.treasuryWalletId = process.env.FYSTACK_TREASURY_WALLET_ID || null;
    this.stellarPublicKey = process.env.FYSTACK_STELLAR_PUBKEY || null;

    // Check if apiSecret is a PEM-formatted Ed25519 key or a plain HMAC secret
    const isEd25519Key = apiSecret.includes('BEGIN PRIVATE KEY');

    this.sdk = new FystackSDK({
      credentials: isEd25519Key ? {
        apiKey,
        signer: new LocalPrivateKeySigner(apiSecret),
      } : {
        apiKey,
        apiSecret,
      },
      workspaceId,
      environment: environment === 'production' ? Environment.Production : Environment.Sandbox,
      debug: process.env.NODE_ENV === 'development',
    });

    console.log('[fystack-mpc] Initialized with environment:', environment);
    console.log('[fystack-mpc] Authentication method:', isEd25519Key ? 'Ed25519' : 'HMAC');
  }

  // ────────────────────────────────────────────────────────────────────────────
  // Wallet Management
  // ────────────────────────────────────────────────────────────────────────────

  /**
   * Create a new MPC wallet for treasury use.
   * This is an async operation - wallet provisioning takes 30-60 seconds.
   * Returns wallet_id immediately; poll getWalletCreationStatus() until success.
   */
  async createMpcWallet(name: string): Promise<MpcWalletInfo> {
    console.log('[fystack-mpc] Creating MPC wallet:', name);

    const { wallet_id } = await this.sdk.createWallet(
      {
        name,
        walletType: WalletType.MPC,
        walletPurpose: WalletPurpose.General,
      },
      false // Don't wait for completion - we'll poll ourselves
    );

    console.log('[fystack-mpc] MPC wallet creation initiated:', wallet_id);

    return {
      walletId: wallet_id,
      name,
      stellarPublicKey: null,  // Will be derived after provisioning
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
  }

  /**
   * Poll wallet creation status.
   * Call this every 2-3 seconds until status is 'success' or 'error'.
   */
  async getWalletCreationStatus(walletId: string): Promise<{ status: 'pending' | 'success' | 'error' }> {
    const result = await this.sdk.getWalletCreationStatus(walletId);
    console.log('[fystack-mpc] Wallet creation status:', walletId, result.status);
    return result;
  }

  /**
   * Get all wallets in the workspace.
   */
  async listWallets(): Promise<Array<{ wallet_id: string; name: string; wallet_type: string }>> {
    const wallets = await this.sdk.getWallets();
    return wallets;
  }

  /**
   * Derive Stellar public key from MPC wallet.
   * 
   * NOTE: Fystack MPC wallets use Ed25519 keypairs. Stellar uses the same
   * Ed25519 public keys with a G... encoding.
   * 
   * If Fystack provides the raw Ed25519 public key, we can convert it.
   * Otherwise, we need to query their API for the Stellar address.
   */
  async deriveStellarAddress(walletId: string): Promise<string | null> {
    // TODO: This requires Fystack API support or manual key derivation
    // For now, return null and require manual configuration
    console.log('[fystack-mpc] Stellar address derivation not yet implemented for wallet:', walletId);
    console.log('[fystack-mpc] Please configure FYSTACK_STELLAR_PUBKEY manually');
    return null;
  }

  // ────────────────────────────────────────────────────────────────────────────
  // Balance Queries
  // ────────────────────────────────────────────────────────────────────────────

  /**
   * Get treasury wallet balance from Stellar Horizon API.
   * 
   * NOTE: Fystack's getWalletAssets() may not support Stellar natively.
   * We query Horizon directly using the Stellar public key.
   */
  async getBalance(): Promise<TreasuryBalance> {
    if (!this.treasuryWalletId) {
      throw new Error('Treasury wallet not configured. Set FYSTACK_TREASURY_WALLET_ID');
    }

    if (!this.stellarPublicKey) {
      throw new Error('Stellar public key not configured. Set FYSTACK_STELLAR_PUBKEY');
    }

    // Query Stellar Horizon for real balances
    const horizonUrl = process.env.STELLAR_HORIZON_URL || 'https://horizon-testnet.stellar.org';
    const response = await fetch(`${horizonUrl}/accounts/${this.stellarPublicKey}`);

    if (!response.ok) {
      if (response.status === 404) {
        // Account not funded yet
        return {
          walletId: this.treasuryWalletId,
          usdcBalance: '0.000000',
          xlmBalance: '0.0000000',
          network: 'stellar-testnet',
          stellarAddress: this.stellarPublicKey,
          isDemo: false,
        };
      }
      throw new Error(`Failed to fetch Stellar account: ${response.statusText}`);
    }

    const account = await response.json();
    const balances = account.balances;

    // Find USDC balance
    const usdcIssuer = process.env.STELLAR_USDC_ISSUER || 'GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5';
    const usdcBalance = balances.find(
      (b: any) => b.asset_type !== 'native' && b.asset_code === 'USDC' && b.asset_issuer === usdcIssuer
    );

    // Find XLM balance (native)
    const xlmBalance = balances.find((b: any) => b.asset_type === 'native');

    return {
      walletId: this.treasuryWalletId,
      usdcBalance: usdcBalance?.balance || '0.000000',
      xlmBalance: xlmBalance?.balance || '0.0000000',
      network: 'stellar-testnet',
      stellarAddress: this.stellarPublicKey,
      isDemo: false,
    };
  }

  // ────────────────────────────────────────────────────────────────────────────
  // Withdrawal / Signing Operations
  // ────────────────────────────────────────────────────────────────────────────

  /**
   * Create a withdrawal request for Stellar USDC or XLM.
   * This creates a pending approval in the Fystack dashboard.
   * 
   * IMPORTANT: Fystack SDK withdrawal API is designed for multi-chain support
   * but may not have Stellar network option. We'll attempt to use it, but
   * may need to fall back to building raw Stellar transactions.
   */
  async createWithdrawal(request: WithdrawalRequest): Promise<ApprovalRequest> {
    if (!this.treasuryWalletId) {
      throw new Error('Treasury wallet not configured');
    }

    console.log('[fystack-mpc] Creating withdrawal:', {
      wallet: this.treasuryWalletId,
      asset: request.asset,
      amount: request.amount,
      recipient: request.recipientAddress,
    });

    try {
      // Attempt to use Fystack withdrawal API
      // Note: This may fail if Stellar is not supported
      const { auto_approved, approval_bypassed_by_policy, withdrawal } = await this.sdk.requestWithdrawal(
        this.treasuryWalletId,
        {
          asset: request.asset,
          network: 'stellar-testnet',  // May not be supported
          amount: request.amount,
          recipientAddress: request.recipientAddress,
          notes: request.notes || `Payment ${request.paymentId || 'manual'}`,
        }
      );

      console.log('[fystack-mpc] Withdrawal created:', {
        id: withdrawal.id,
        status: withdrawal.status,
        auto_approved,
        approval_bypassed_by_policy,
      });

      // Determine approval requirements
      const amountNum = parseFloat(request.amount);
      const requiredApprovers = amountNum > 1000 ? 2 : 1;

      return {
        id: withdrawal.id,
        withdrawalId: withdrawal.id,
        paymentId: request.paymentId || null,
        amount: request.amount,
        currency: request.asset,
        recipientAddress: request.recipientAddress,
        requiredApprovers,
        currentApprovals: auto_approved ? requiredApprovers : 0,
        status: this.mapWithdrawalStatus(withdrawal.status),
        approvalUrl: this.getApprovalUrl(withdrawal.id),
        createdAt: new Date().toISOString(),
        completedAt: null,
        txHash: null,
        isDemo: false,
      };
    } catch (error) {
      console.error('[fystack-mpc] Withdrawal creation failed:', error);

      // If Stellar network not supported, we need to build raw transaction
      if ((error as Error).message?.includes('network') || (error as Error).message?.includes('stellar')) {
        console.warn('[fystack-mpc] Stellar network not supported by withdrawal API');
        console.warn('[fystack-mpc] Need to implement custom Stellar transaction signing');
        throw new Error(
          'Stellar transactions not yet supported. ' +
          'Fystack withdrawal API does not recognize stellar-testnet network. ' +
          'Custom Stellar transaction signing implementation required.'
        );
      }

      throw error;
    }
  }

  /**
   * Get withdrawal status.
   * Poll this to track approval progress and transaction completion.
   */
  async getWithdrawalStatus(withdrawalId: string): Promise<ApprovalRequest> {
    if (!this.treasuryWalletId) {
      throw new Error('Treasury wallet not configured');
    }

    const withdrawal = await this.sdk.getWithdrawalStatus(this.treasuryWalletId, withdrawalId);

    console.log('[fystack-mpc] Withdrawal status:', {
      id: withdrawalId,
      status: withdrawal.status,
      tx: withdrawal.transaction?.tx_hash,
    });

    // Extract approval count from withdrawal_approvals array
    const approvalCount = withdrawal.withdrawal_approvals?.length || 0;
    const amountNum = parseFloat(withdrawal.amount?.toString() || '0');
    const requiredApprovers = amountNum > 1000 ? 2 : 1;

    return {
      id: withdrawalId,
      withdrawalId,
      paymentId: null,  // Need to look up from database
      amount: withdrawal.amount?.toString() || '0',
      currency: withdrawal.asset_id || 'USDC',
      recipientAddress: withdrawal.recipient_address || '',
      requiredApprovers,
      currentApprovals: approvalCount,
      status: this.mapWithdrawalStatus(withdrawal.status),
      approvalUrl: this.getApprovalUrl(withdrawalId),
      createdAt: withdrawal.created_at || new Date().toISOString(),
      completedAt: withdrawal.completed_at || null,
      txHash: withdrawal.transaction?.tx_hash || null,
      isDemo: false,
    };
  }

  /**
   * List all pending withdrawals for the treasury wallet.
   */
  async listPendingWithdrawals(): Promise<ApprovalRequest[]> {
    // Note: Fystack SDK doesn't have a listWithdrawals method
    // We need to track withdrawals in our database
    console.log('[fystack-mpc] List withdrawals not implemented in SDK');
    console.log('[fystack-mpc] Query MpcWithdrawal table from database instead');
    return [];
  }

  // ────────────────────────────────────────────────────────────────────────────
  // Stellar Transaction Construction (Custom Implementation)
  // ────────────────────────────────────────────────────────────────────────────

  /**
   * Build a Stellar transaction XDR for the MPC wallet to sign.
   * 
   * This is our custom implementation since Fystack SDK doesn't have
   * native Stellar support.
   * 
   * Flow:
   * 1. Build unsigned Stellar transaction XDR
   * 2. Submit to Fystack for signing (via withdrawal API or custom endpoint)
   * 3. Poll for signature completion
   * 4. Submit signed XDR to Horizon
   */
  async buildStellarTransaction(request: StellarTransactionRequest): Promise<string> {
    if (!this.stellarPublicKey) {
      throw new Error('Stellar public key not configured');
    }

    // Query account details from Horizon
    const horizonUrl = process.env.STELLAR_HORIZON_URL || 'https://horizon-testnet.stellar.org';
    const accountResponse = await fetch(`${horizonUrl}/accounts/${this.stellarPublicKey}`);

    if (!accountResponse.ok) {
      throw new Error(`Failed to load account: ${accountResponse.statusText}`);
    }

    const accountData = await accountResponse.json();

    // Create Stellar account object
    const account = new Account(this.stellarPublicKey, accountData.sequence);

    // Build transaction
    const networkPassphrase = process.env.STELLAR_NETWORK_PASSPHRASE || Networks.TESTNET;
    const txBuilder = new TransactionBuilder(account, {
      fee: BASE_FEE,
      networkPassphrase,
    });

    // Add operations
    for (const op of request.operations) {
      if (op.type === 'payment') {
        if (!op.destination || !op.amount) {
          throw new Error('Payment operation requires destination and amount');
        }

        const asset = op.asset === 'native' 
          ? Asset.native()
          : new Asset(op.asset!.code, op.asset!.issuer);

        txBuilder.addOperation(
          Operation.payment({
            destination: op.destination,
            asset,
            amount: op.amount,
          })
        );
      } else if (op.type === 'invoke_contract') {
        // Soroban contract invocation
        // TODO: Implement Soroban operation building
        throw new Error('Soroban contract invocation not yet implemented');
      }
    }

    // Add memo if provided
    if (request.memo) {
      txBuilder.addMemo(new (await import('@stellar/stellar-sdk')).Memo('text', request.memo));
    }

    // Set timeout
    txBuilder.setTimeout(180);

    // Build transaction
    const transaction = txBuilder.build();

    // Return unsigned XDR
    return transaction.toXDR();
  }

  // ────────────────────────────────────────────────────────────────────────────
  // Helper Methods
  // ────────────────────────────────────────────────────────────────────────────

  private mapWithdrawalStatus(status: string): 'pending' | 'approved' | 'rejected' | 'executed' | 'failed' {
    const statusUpper = status.toUpperCase();

    if (statusUpper === 'PENDING_APPROVAL') return 'pending';
    if (statusUpper === 'PENDING') return 'approved';
    if (statusUpper === 'EXECUTED' || statusUpper === 'SUCCESS') return 'executed';
    if (statusUpper === 'FAILED') return 'failed';
    if (statusUpper === 'CANCELLED' || statusUpper === 'DENIED_BY_POLICY') return 'rejected';

    return 'pending';
  }

  private getApprovalUrl(withdrawalId: string): string {
    const env = process.env.FYSTACK_ENVIRONMENT || 'sandbox';
    const baseUrl = env === 'production' 
      ? 'https://app.fystack.io'
      : 'https://app.enterprise-sandbox.fystack.io';

    return `${baseUrl}/workspace/${this.workspaceId}/withdrawals/${withdrawalId}`;
  }
}

// ══════════════════════════════════════════════════════════════════════════════
// Factory
// ══════════════════════════════════════════════════════════════════════════════

export function createFystackService(): FystackMpcService {
  if (process.env.FYSTACK_ENABLED !== 'true') {
    throw new Error('Fystack not enabled. Set FYSTACK_ENABLED=true');
  }

  return new FystackMpcService();
}
