/**
 * Stellar MPC Transaction Signer
 * 
 * Handles Stellar transaction signing using Fystack MPC wallet.
 * Since Fystack SDK doesn't have native Stellar support, we implement
 * custom transaction building and signing integration.
 * 
 * Flow:
 * 1. Build Stellar transaction XDR
 * 2. Create Fystack withdrawal request (or custom signing request)
 * 3. Wait for dashboard approval
 * 4. Retrieve signed transaction
 * 5. Submit to Stellar network
 */

import {
  Account,
  Asset,
  BASE_FEE,
  Keypair,
  Memo,
  Networks,
  Operation,
  TransactionBuilder,
  xdr,
  SorobanRpc,
  Transaction,
  Contract,
} from '@stellar/stellar-sdk';
import { createFystackService } from './fystack-service.real.js';
import {
  createMpcWithdrawal,
  updateMpcWithdrawalByFystackId,
  getMpcWalletByFystackId,
} from './mpc-wallet-service.js';

// ══════════════════════════════════════════════════════════════════════════════
// Types
// ══════════════════════════════════════════════════════════════════════════════

export interface StellarPaymentParams {
  destination: string;
  asset: 'native' | { code: string; issuer: string };
  amount: string;
  memo?: string;
}

export interface EscrowDepositParams {
  contractId: string;
  usdcAmount: string;  // Decimal string e.g. "10.5"
  paymentId: string;
}

export interface EscrowReleaseParams {
  contractId: string;
  paymentId: string;
  evidenceHash: string;
}

export interface SignedTransaction {
  xdr: string;
  txHash: string;
  withdrawalId?: string;
  approvalUrl?: string;
  status: 'pending_approval' | 'signed' | 'submitted' | 'confirmed';
}

// ══════════════════════════════════════════════════════════════════════════════
// Stellar MPC Signer
// ══════════════════════════════════════════════════════════════════════════════

export class StellarMpcSigner {
  private mpcWalletId: string;
  private stellarPublicKey: string;
  private networkPassphrase: string;
  private horizonUrl: string;
  private sorobanRpcUrl: string;

  constructor() {
    this.mpcWalletId = process.env.FYSTACK_TREASURY_WALLET_ID || '';
    this.stellarPublicKey = process.env.FYSTACK_STELLAR_PUBKEY || '';
    this.networkPassphrase = process.env.STELLAR_NETWORK_PASSPHRASE || Networks.TESTNET;
    this.horizonUrl = process.env.STELLAR_HORIZON_URL || 'https://horizon-testnet.stellar.org';
    this.sorobanRpcUrl = process.env.STELLAR_RPC_URL || 'https://soroban-testnet.stellar.org';

    if (!this.mpcWalletId || !this.stellarPublicKey) {
      throw new Error(
        'MPC wallet not configured. Set FYSTACK_TREASURY_WALLET_ID and FYSTACK_STELLAR_PUBKEY'
      );
    }
  }

  // ────────────────────────────────────────────────────────────────────────────
  // Account Management
  // ────────────────────────────────────────────────────────────────────────────

  async loadAccount(): Promise<Account> {
    const response = await fetch(`${this.horizonUrl}/accounts/${this.stellarPublicKey}`);

    if (!response.ok) {
      if (response.status === 404) {
        throw new Error(
          `MPC wallet account not funded. Fund with XLM: ` +
          `curl "https://friendbot.stellar.org?addr=${this.stellarPublicKey}"`
        );
      }
      throw new Error(`Failed to load account: ${response.statusText}`);
    }

    const accountData = await response.json();
    return new Account(this.stellarPublicKey, accountData.sequence);
  }

  // ────────────────────────────────────────────────────────────────────────────
  // Transaction Building
  // ────────────────────────────────────────────────────────────────────────────

  /**
   * Build a simple Stellar payment transaction
   */
  async buildPaymentTransaction(params: StellarPaymentParams): Promise<string> {
    const account = await this.loadAccount();

    const asset = params.asset === 'native'
      ? Asset.native()
      : new Asset(params.asset.code, params.asset.issuer);

    const txBuilder = new TransactionBuilder(account, {
      fee: BASE_FEE,
      networkPassphrase: this.networkPassphrase,
    })
      .addOperation(
        Operation.payment({
          destination: params.destination,
          asset,
          amount: params.amount,
        })
      )
      .setTimeout(180);

    if (params.memo) {
      txBuilder.addMemo(Memo.text(params.memo));
    }

    const transaction = txBuilder.build();
    return transaction.toXDR();
  }

  /**
   * Build escrow deposit transaction (Soroban contract invocation)
   */
  async buildEscrowDepositTransaction(params: EscrowDepositParams): Promise<string> {
    const account = await this.loadAccount();

    // Convert USDC amount to stroops (7 decimals)
    const usdcStroops = BigInt(Math.round(parseFloat(params.usdcAmount) * 10_000_000));

    // Build Soroban transaction using existing escrow client logic
    const { createEscrowClient } = await import('@boomerang/stellar');
    const escrowClient = createEscrowClient();

    if (!escrowClient) {
      throw new Error('Escrow client not configured');
    }

    const xdr = await escrowClient.buildDepositXdr({
      payerPublicKey: this.stellarPublicKey,
      usdcAmount: usdcStroops,
      paymentId: params.paymentId,
    });

    return xdr;
  }

  /**
   * Build escrow release transaction (verifier attestation)
   * Note: This is typically signed by the backend verifier, not MPC wallet
   */
  async buildEscrowReleaseTransaction(params: EscrowReleaseParams): Promise<string> {
    // This would use the verifier keypair, not MPC wallet
    // Keeping for completeness, but typically not MPC-signed
    const { createEscrowClient } = await import('@boomerang/stellar');
    const escrowClient = createEscrowClient();

    if (!escrowClient) {
      throw new Error('Escrow client not configured');
    }

    // This would need MPC wallet to be configured as verifier
    // For standard setup, verifier is a backend-controlled keypair
    throw new Error('Escrow release is typically signed by backend verifier, not MPC wallet');
  }

  // ────────────────────────────────────────────────────────────────────────────
  // Signing via Fystack
  // ────────────────────────────────────────────────────────────────────────────

  /**
   * Sign transaction using Fystack MPC wallet
   * 
   * STRATEGY: Since Fystack doesn't have native Stellar support, we have two options:
   * 
   * Option A: Use withdrawal API with Stellar destination
   *   - Create withdrawal with Stellar address
   *   - Wait for approval
   *   - Extract signed transaction
   * 
   * Option B: Custom signing endpoint (requires Fystack API research)
   *   - Submit raw XDR to signing endpoint
   *   - Poll for signature
   *   - Construct signed transaction
   * 
   * We'll attempt Option A first, with Option B as fallback
   */
  async signTransaction(
    unsignedXdr: string,
    paymentId?: string,
    notes?: string
  ): Promise<SignedTransaction> {
    console.log('[stellar-mpc-signer] Signing transaction with MPC wallet');
    console.log('[stellar-mpc-signer] Unsigned XDR:', unsignedXdr.substring(0, 50) + '...');

    // Parse transaction to extract details
    const transaction = TransactionBuilder.fromXDR(unsignedXdr, this.networkPassphrase);
    
    // Extract destination and amount from operations
    // This is needed for Fystack withdrawal API
    let destination: string | null = null;
    let amount: string | null = null;
    let asset: string = 'XLM';

    for (const op of transaction.operations) {
      if (op.type === 'payment') {
        destination = (op as any).destination;
        amount = (op as any).amount;
        
        const opAsset = (op as any).asset;
        if (opAsset && opAsset.code) {
          asset = opAsset.code;
        }
        break;
      }
    }

    if (!destination || !amount) {
      throw new Error(
        'Cannot sign transaction: unable to extract payment details. ' +
        'Only payment operations are supported via Fystack withdrawal API.'
      );
    }

    // Create Fystack withdrawal request
    // This will create an approval request in the dashboard
    const fystackService = createFystackService();

    try {
      const withdrawal = await fystackService.createWithdrawal({
        asset,
        amount,
        recipientAddress: destination,
        paymentId,
        notes: notes || `Stellar transaction signing: ${paymentId || 'manual'}`,
      });

      console.log('[stellar-mpc-signer] Withdrawal created:', withdrawal.id);
      console.log('[stellar-mpc-signer] Approval URL:', withdrawal.approvalUrl);

      // Store in database
      const dbWallet = await getMpcWalletByFystackId(this.mpcWalletId);
      if (dbWallet) {
        await createMpcWithdrawal({
          fystackWithdrawalId: withdrawal.withdrawalId,
          mpcWalletId: dbWallet.id,
          paymentId: paymentId || undefined,
          amount,
          asset,
          network: 'stellar-testnet',
          recipientAddress: destination,
          status: 'PENDING_APPROVAL',
          approvalUrl: withdrawal.approvalUrl || undefined,
          notes: notes || `Transaction signing for ${paymentId || 'manual'}`,
        });
      }

      return {
        xdr: unsignedXdr,  // Return unsigned for now
        txHash: '',  // Not yet signed
        withdrawalId: withdrawal.withdrawalId,
        approvalUrl: withdrawal.approvalUrl || undefined,
        status: 'pending_approval',
      };
    } catch (error) {
      console.error('[stellar-mpc-signer] Signing failed:', error);

      // If Fystack doesn't support Stellar, we need Option B
      if ((error as Error).message?.includes('stellar') || (error as Error).message?.includes('network')) {
        console.warn('[stellar-mpc-signer] Fystack withdrawal API does not support Stellar');
        console.warn('[stellar-mpc-signer] Custom signing implementation required');
        
        // For now, throw error with guidance
        throw new Error(
          'Stellar transaction signing not supported by Fystack withdrawal API. ' +
          'Custom signing endpoint integration required. ' +
          'Contact Fystack support or implement raw transaction signing via REST API.'
        );
      }

      throw error;
    }
  }

  /**
   * Poll for signed transaction
   * Check if withdrawal has been approved and signed
   */
  async pollSignedTransaction(withdrawalId: string): Promise<SignedTransaction | null> {
    const fystackService = createFystackService();
    const withdrawal = await fystackService.getWithdrawalStatus(withdrawalId);

    console.log('[stellar-mpc-signer] Withdrawal status:', withdrawal.status);

    if (withdrawal.status === 'pending' || withdrawal.status === 'approved') {
      return {
        xdr: '',  // Not available until executed
        txHash: '',
        withdrawalId,
        approvalUrl: withdrawal.approvalUrl || undefined,
        status: 'pending_approval',
      };
    }

    if (withdrawal.status === 'executed') {
      // Transaction was executed by Fystack
      // txHash should be available
      if (!withdrawal.txHash) {
        throw new Error('Transaction executed but txHash not available');
      }

      return {
        xdr: '',  // Fystack may not return XDR
        txHash: withdrawal.txHash,
        withdrawalId,
        status: 'confirmed',
      };
    }

    if (withdrawal.status === 'failed' || withdrawal.status === 'rejected') {
      throw new Error(`Transaction signing failed: ${withdrawal.status}`);
    }

    return null;
  }

  /**
   * Submit signed transaction to Stellar network
   */
  async submitTransaction(signedXdr: string): Promise<string> {
    console.log('[stellar-mpc-signer] Submitting transaction to Stellar');

    const { Horizon } = await import('@stellar/stellar-sdk');
    const server = new Horizon.Server(this.horizonUrl, { allowHttp: false });

    const transaction = TransactionBuilder.fromXDR(signedXdr, this.networkPassphrase);
    const result = await server.submitTransaction(transaction as Transaction);

    console.log('[stellar-mpc-signer] Transaction submitted:', result.hash);

    return result.hash;
  }

  // ────────────────────────────────────────────────────────────────────────────
  // High-Level Workflows
  // ────────────────────────────────────────────────────────────────────────────

  /**
   * Complete workflow: Build → Sign → Wait for approval → Submit
   * Returns immediately with approval URL for dashboard approval
   */
  async createAndSignPayment(params: StellarPaymentParams & { paymentId?: string }): Promise<SignedTransaction> {
    // Build transaction
    const unsignedXdr = await this.buildPaymentTransaction(params);

    // Submit for signing (requires approval)
    const signResult = await this.signTransaction(
      unsignedXdr,
      params.paymentId,
      params.memo || `Payment to ${params.destination}`
    );

    return signResult;
  }

  /**
   * Create escrow deposit with MPC wallet
   * Returns approval URL - user must approve in Fystack dashboard
   */
  async createEscrowDeposit(params: EscrowDepositParams): Promise<SignedTransaction> {
    // Build Soroban transaction
    const unsignedXdr = await this.buildEscrowDepositTransaction(params);

    // Submit for signing
    const signResult = await this.signTransaction(
      unsignedXdr,
      params.paymentId,
      `Escrow deposit for payment ${params.paymentId}`
    );

    return signResult;
  }
}

// ══════════════════════════════════════════════════════════════════════════════
// Factory
// ══════════════════════════════════════════════════════════════════════════════

export function createStellarMpcSigner(): StellarMpcSigner {
  return new StellarMpcSigner();
}
