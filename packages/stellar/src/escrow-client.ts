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
    
    process.stdout.write('[EscrowClient constructor] ===== CONSTRUCTOR CALLED =====\n');
    process.stdout.write(`[EscrowClient constructor] ESCROW_CONTRACT_ID: ${contractId || 'MISSING'}\n`);
    process.stdout.write(`[EscrowClient constructor] VERIFIER_SECRET_KEY: ${verifierSecret ? 'SET' : 'MISSING'}\n`);
    
    if (!contractId) {
      throw new Error('ESCROW_CONTRACT_ID is not set');
    }
    if (!verifierSecret) {
      throw new Error('VERIFIER_SECRET_KEY is not set');
    }
    
    process.stdout.write('[EscrowClient constructor] Creating Soroban server...\n');
    
    this.server = new SorobanRpc.Server(TESTNET_CONFIG.rpcUrl, { allowHttp: false });
    
    process.stdout.write('[EscrowClient constructor] Server created, now creating contract...\n');
    
    // Convert C-format contract ID to hex format for SDK compatibility
    let contractIdHex: string;
    try {
      if (contractId.startsWith('C')) {
        // Decode C-format (StrKey contract format) to raw bytes, then hex
        process.stdout.write('[EscrowClient constructor] Converting C-format contract ID to hex...\n');
        const decoded = StrKey.decodeContract(contractId);
        contractIdHex = Buffer.from(decoded).toString('hex');
        process.stdout.write(`[EscrowClient constructor] Converted: ${contractIdHex}\n`);
      } else if (contractId.startsWith('0x')) {
        // Already in hex format
        contractIdHex = contractId;
        process.stdout.write('[EscrowClient constructor] Using hex format as-is\n');
      } else {
        // Try as-is
        contractIdHex = contractId;
        process.stdout.write('[EscrowClient constructor] Using contract ID as-is\n');
      }
      
      process.stdout.write(`[EscrowClient constructor] Creating Contract with hex: ${contractIdHex}\n`);
      this.contract = new Contract(contractIdHex);
      process.stdout.write('[EscrowClient constructor] Contract created successfully\n');
    } catch (error) {
      process.stdout.write('[EscrowClient constructor] !!!!! CONTRACT CREATION FAILED !!!!!\n');
      process.stdout.write(`[EscrowClient constructor] Error: ${error instanceof Error ? error.message : String(error)}\n`);
      throw new Error(`Failed to initialize contract with ID ${contractId}: ${error}`);
    }
    
    process.stdout.write('[EscrowClient constructor] Creating keypair from secret...\n');
    this.verifierKeypair = Keypair.fromSecret(verifierSecret);
    process.stdout.write('[EscrowClient constructor] ===== CONSTRUCTOR COMPLETE =====\n');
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
    process.stdout.write('[escrow-client] ===== buildDepositXdr CALLED =====\n');
    process.stdout.write(`[escrow-client] Payer: ${params.payerPublicKey}\n`);
    process.stdout.write(`[escrow-client] Amount: ${params.usdcAmount.toString()} stroops\n`);
    process.stdout.write(`[escrow-client] Payment ID: ${params.paymentId}\n`);
    
    try {
      process.stdout.write('[escrow-client] Fetching account from Stellar network...\n');
      const account = await this.server.getAccount(params.payerPublicKey);
      process.stdout.write(`[escrow-client] Account fetched! Sequence: ${account.sequenceNumber()}\n`);
      
      const intentHashBuf = EscrowClient.intentHash(params.paymentId);
      process.stdout.write(`[escrow-client] Intent hash created: ${intentHashBuf.toString('hex')}\n`);

      process.stdout.write('[escrow-client] Building transaction...\n');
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

      process.stdout.write('[escrow-client] Transaction built, converting to XDR...\n');
      const xdrString = tx.toXDR();
      process.stdout.write(`[escrow-client] XDR created! Length: ${xdrString.length}\n`);
      process.stdout.write('[escrow-client] ===== buildDepositXdr SUCCESS =====\n');
      return xdrString;
    } catch (error) {
      process.stdout.write('[escrow-client] !!!!! buildDepositXdr FAILED !!!!!\n');
      process.stdout.write(`[escrow-client] Error type: ${error instanceof Error ? error.constructor.name : typeof error}\n`);
      process.stdout.write(`[escrow-client] Error message: ${error instanceof Error ? error.message : String(error)}\n`);
      if (error instanceof Error && error.stack) {
        process.stdout.write(`[escrow-client] Stack trace:\n${error.stack}\n`);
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
  process.stdout.write('[createEscrowClient] ===== FUNCTION CALLED =====\n');
  process.stdout.write(`[createEscrowClient] ESCROW_CONTRACT_ID: ${process.env.ESCROW_CONTRACT_ID ? 'SET' : 'MISSING'}\n`);
  process.stdout.write(`[createEscrowClient] VERIFIER_SECRET_KEY: ${process.env.VERIFIER_SECRET_KEY ? 'SET' : 'MISSING'}\n`);
  
  if (!process.env.ESCROW_CONTRACT_ID || !process.env.VERIFIER_SECRET_KEY) {
    process.stdout.write('[createEscrowClient] !!!!! MISSING REQUIRED ENV VARS - returning NULL !!!!!\n');
    return null;
  }
  
  try {
    process.stdout.write('[createEscrowClient] Calling new EscrowClient()...\n');
    const client = new EscrowClient();
    process.stdout.write('[createEscrowClient] EscrowClient created successfully\n');
    process.stdout.write('[createEscrowClient] ===== FUNCTION COMPLETE =====\n');
    return client;
  } catch (error) {
    process.stdout.write('[createEscrowClient] !!!!! FAILED TO CREATE CLIENT !!!!!\n');
    process.stdout.write(`[createEscrowClient] Error: ${error instanceof Error ? error.message : String(error)}\n`);
    if (error instanceof Error && error.stack) {
      process.stdout.write(`[createEscrowClient] Stack:\n${error.stack}\n`);
    }
    return null;
  }
}
