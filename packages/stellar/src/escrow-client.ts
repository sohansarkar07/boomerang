/**
 * Soroban Escrow Contract Client
 *
 * Builds and submits Stellar transactions for escrow interactions.
 * All sensitive operations use the backend verifier keypair.
 */

import * as StellarSdk from '@stellar/stellar-sdk';

const {
  Contract,
  Keypair,
  Networks,
  TransactionBuilder,
  xdr,
  nativeToScVal,
  Address,
  hash,
  StrKey,
} = StellarSdk;

// Import SorobanRpc from the correct location
const SorobanRpc = StellarSdk.SorobanRpc || (StellarSdk as any).rpc;

export const TESTNET_CONFIG = {
  rpcUrl: process.env.STELLAR_RPC_URL ?? 'https://soroban-testnet.stellar.org',
  networkPassphrase: Networks.TESTNET,
  usdcIssuer: process.env.STELLAR_USDC_ISSUER ?? 'GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5',
  contractId: process.env.ESCROW_CONTRACT_ID ?? '',
};

export type EscrowState = 'Active' | 'Released' | 'Refunded';

export interface EscrowInfo {
  payer: string;
  amount: bigint;
  state: EscrowState;
  intentHash: string;
  createdAt: bigint;
  evidenceHash?: string;
}

export class EscrowClient {
  private server: SorobanRpc.Server;
  private contract: Contract;
  private verifierKeypair: Keypair;

  constructor() {
    // Read env vars at construction time, not module load time
    const contractId = process.env.ESCROW_CONTRACT_ID;
    const verifierSecret = process.env.VERIFIER_SECRET_KEY;
    
    console.log('[EscrowClient constructor] ESCROW_CONTRACT_ID:', contractId ? 'SET' : 'MISSING');
    console.log('[EscrowClient constructor] VERIFIER_SECRET_KEY:', verifierSecret ? 'SET' : 'MISSING');
    
    if (!contractId) {
      throw new Error('ESCROW_CONTRACT_ID is not set');
    }
    if (!verifierSecret) {
      throw new Error('VERIFIER_SECRET_KEY is not set');
    }
    
    console.log('[EscrowClient constructor] Creating server and contract');
    
    this.server = new SorobanRpc.Server(TESTNET_CONFIG.rpcUrl, { allowHttp: false });
    
    // Convert C-format contract ID to hex format for SDK compatibility
    let contractIdHex: string;
    try {
      if (contractId.startsWith('C')) {
        // Decode C-format (StrKey contract format) to raw bytes, then hex
        const decoded = StrKey.decodeContract(contractId);
        contractIdHex = Buffer.from(decoded).toString('hex');
        console.log('[EscrowClient constructor] Converted C-format to hex:', contractIdHex);
      } else if (contractId.startsWith('0x')) {
        // Already in hex format
        contractIdHex = contractId;
      } else {
        // Try as-is
        contractIdHex = contractId;
      }
      
      this.contract = new Contract(contractIdHex);
    } catch (error) {
      console.error('[EscrowClient constructor] Failed to initialize contract:', error);
      throw new Error(`Failed to initialize contract with ID ${contractId}: ${error}`);
    }
    
    this.verifierKeypair = Keypair.fromSecret(verifierSecret);
    console.log('[EscrowClient constructor] Successfully initialized');
  }

  /** SHA-256 of the payment intent ID as a 32-byte Buffer */
  static intentHash(paymentId: string): Buffer {
    return Buffer.from(hash(Buffer.from(paymentId, 'utf-8')));
  }

  /** Build an unsigned refund transaction XDR for the payer to sign */
  async buildRefundXdr(params: {
    payerPublicKey: string;
    paymentId: string;
    evidenceHash: string;
  }): Promise<string> {
    const account = await this.server.getAccount(this.verifierKeypair.publicKey());
    const intentHashBuf = EscrowClient.intentHash(params.paymentId);
    const evidenceBuf = Buffer.from(params.evidenceHash, 'hex');

    // The verifier signs the refund attestation — not the payer
    const tx = new TransactionBuilder(account, {
      fee: '100000',
      networkPassphrase: TESTNET_CONFIG.networkPassphrase,
    })
      .addOperation(
        this.contract.call(
          'settle_refund',
          nativeToScVal(this.verifierKeypair.publicKey(), { type: 'address' }),
          xdr.ScVal.scvBytes(intentHashBuf),
          xdr.ScVal.scvBytes(evidenceBuf),
        ),
      )
      .setTimeout(300)
      .build();

    const prepared = await this.server.prepareTransaction(tx);
    return prepared.toXDR();
  }


  async buildDepositXdr(params: {
    payerPublicKey: string;
    usdcAmount: bigint; // in stroops (7 decimal places)
    paymentId: string;
  }): Promise<string> {
    console.log('[escrow-client] buildDepositXdr params:', {
      payerPublicKey: params.payerPublicKey,
      usdcAmount: params.usdcAmount.toString(),
      paymentId: params.paymentId
    });
    
    try {
      console.log('[escrow-client] Fetching account from Stellar network...');
      const account = await this.server.getAccount(params.payerPublicKey);
      console.log('[escrow-client] Account fetched successfully, sequence:', account.sequenceNumber());
      
      const intentHashBuf = EscrowClient.intentHash(params.paymentId);

      const tx = new TransactionBuilder(account, {
        fee: '100000',
        networkPassphrase: TESTNET_CONFIG.networkPassphrase,
      })
        .addOperation(
          this.contract.call(
            'create_escrow',
            nativeToScVal(params.payerPublicKey, { type: 'address' }),
            nativeToScVal(params.usdcAmount, { type: 'i128' }),
            xdr.ScVal.scvBytes(intentHashBuf),
          ),
        )
        .setTimeout(300)
        .build();

      // Skip prepareTransaction simulation for now - just return the unsigned XDR
      // The real wallet (Freighter/Fystack) will simulate when signing
      console.log('[escrow-client] Transaction built successfully, returning XDR');
      return tx.toXDR();
    } catch (error) {
      console.error('[escrow-client] buildDepositXdr failed:', error);
      if (error instanceof Error) {
        console.error('[escrow-client] Error name:', error.name);
        console.error('[escrow-client] Error message:', error.message);
        console.error('[escrow-client] Error stack:', error.stack);
      }
      throw error;
    }
  }

  /** Submit a settlement attestation (success) — signed by the backend verifier */
  async settleSuccess(params: {
    paymentId: string;
    evidenceHash: string;
  }): Promise<string> {
    const account = await this.server.getAccount(this.verifierKeypair.publicKey());
    const intentHashBuf = EscrowClient.intentHash(params.paymentId);
    const evidenceBuf = Buffer.from(params.evidenceHash, 'hex');

    const tx = new TransactionBuilder(account, {
      fee: '100000',
      networkPassphrase: TESTNET_CONFIG.networkPassphrase,
    })
      .addOperation(
        this.contract.call(
          'settle_success',
          nativeToScVal(this.verifierKeypair.publicKey(), { type: 'address' }),
          xdr.ScVal.scvBytes(intentHashBuf),
          xdr.ScVal.scvBytes(evidenceBuf),
        ),
      )
      .setTimeout(300)
      .build();

    tx.sign(this.verifierKeypair);
    const result = await this.server.sendTransaction(tx);

    if (result.status === 'ERROR') {
      throw new Error(`settle_success failed: ${JSON.stringify(result.errorResult)}`);
    }

    // Poll for confirmation
    return await this.waitForTransaction(result.hash);
  }

  /** Submit a refund attestation — signed by the backend verifier */
  async settleRefund(params: {
    paymentId: string;
    evidenceHash: string;
  }): Promise<string> {
    const account = await this.server.getAccount(this.verifierKeypair.publicKey());
    const intentHashBuf = EscrowClient.intentHash(params.paymentId);
    const evidenceBuf = Buffer.from(params.evidenceHash, 'hex');

    const tx = new TransactionBuilder(account, {
      fee: '100000',
      networkPassphrase: TESTNET_CONFIG.networkPassphrase,
    })
      .addOperation(
        this.contract.call(
          'settle_refund',
          nativeToScVal(this.verifierKeypair.publicKey(), { type: 'address' }),
          xdr.ScVal.scvBytes(intentHashBuf),
          xdr.ScVal.scvBytes(evidenceBuf),
        ),
      )
      .setTimeout(300)
      .build();

    tx.sign(this.verifierKeypair);
    const result = await this.server.sendTransaction(tx);

    if (result.status === 'ERROR') {
      throw new Error(`settle_refund failed: ${JSON.stringify(result.errorResult)}`);
    }

    return await this.waitForTransaction(result.hash);
  }

  /** Anchor evidence hash on Stellar via a memo on a minimal payment */
  async anchorEvidence(evidenceHash: string): Promise<string> {
    const account = await this.server.getAccount(this.verifierKeypair.publicKey());

    const tx = new TransactionBuilder(account, {
      fee: '100',
      networkPassphrase: TESTNET_CONFIG.networkPassphrase,
    })
      .addMemo({ type: 'hash', value: Buffer.from(evidenceHash, 'hex').subarray(0, 32) } as Parameters<typeof TransactionBuilder.prototype.addMemo>[0])
      .addOperation(
        // Self-payment to carry the memo
        (await import('@stellar/stellar-sdk')).Operation.payment({
          destination: this.verifierKeypair.publicKey(),
          asset: (await import('@stellar/stellar-sdk')).Asset.native(),
          amount: '0.0000001',
        }),
      )
      .setTimeout(300)
      .build();

    tx.sign(this.verifierKeypair);
    const result = await this.server.sendTransaction(tx);

    if (result.status === 'ERROR') {
      throw new Error(`anchorEvidence failed: ${JSON.stringify(result.errorResult)}`);
    }

    return await this.waitForTransaction(result.hash);
  }

  private async waitForTransaction(txHash: string, maxAttempts = 20): Promise<string> {
    for (let i = 0; i < maxAttempts; i++) {
      await new Promise((r) => setTimeout(r, 3000));
      const status = await this.server.getTransaction(txHash);
      if (status.status === SorobanRpc.Api.GetTransactionStatus.SUCCESS) {
        return txHash;
      }
      if (status.status === SorobanRpc.Api.GetTransactionStatus.FAILED) {
        throw new Error(`Transaction ${txHash} failed`);
      }
    }
    throw new Error(`Transaction ${txHash} did not confirm within timeout`);
  }
}

/** Returns null when ESCROW_CONTRACT_ID is not configured — prevents crashes in dev */
export function createEscrowClient(): EscrowClient | null {
  console.log('[createEscrowClient] Checking environment variables...');
  console.log('[createEscrowClient] ESCROW_CONTRACT_ID present:', !!process.env.ESCROW_CONTRACT_ID);
  console.log('[createEscrowClient] VERIFIER_SECRET_KEY present:', !!process.env.VERIFIER_SECRET_KEY);
  
  if (!process.env.ESCROW_CONTRACT_ID || !process.env.VERIFIER_SECRET_KEY) {
    console.error('[createEscrowClient] Missing required environment variables!');
    console.error('[createEscrowClient] ESCROW_CONTRACT_ID:', process.env.ESCROW_CONTRACT_ID ? 'SET' : 'MISSING');
    console.error('[createEscrowClient] VERIFIER_SECRET_KEY:', process.env.VERIFIER_SECRET_KEY ? 'SET' : 'MISSING');
    return null;
  }
  
  try {
    console.log('[createEscrowClient] Initializing EscrowClient...');
    const client = new EscrowClient();
    console.log('[createEscrowClient] EscrowClient initialized successfully');
    return client;
  } catch (error) {
    console.error('[createEscrowClient] Failed to initialize EscrowClient:', error);
    return null;
  }
}
