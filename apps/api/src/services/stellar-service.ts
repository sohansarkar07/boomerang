/**
 * StellarService — builds escrow deposit XDR and handles post-signing confirmations.
 *
 * When ESCROW_CONTRACT_ID is not set, returns stub data clearly labelled as such.
 * This lets the app run end-to-end in demo mode without a deployed contract.
 */

import { createHash } from 'crypto';

let escrowClientInstance: import('@boomerang/stellar').EscrowClient | null | undefined =
  undefined;

async function getEscrowClient() {
  // Don't cache null - allow retry on next call
  if (escrowClientInstance !== undefined && escrowClientInstance !== null) {
    process.stdout.write('[stellar-service] getEscrowClient() - using cached instance\n');
    return escrowClientInstance;
  }
  
  process.stdout.write('[stellar-service] getEscrowClient() - creating NEW instance\n');
  process.stdout.write(`[stellar-service] ESCROW_CONTRACT_ID: ${process.env.ESCROW_CONTRACT_ID ? 'SET (' + process.env.ESCROW_CONTRACT_ID + ')' : 'NOT SET'}\n`);
  process.stdout.write(`[stellar-service] VERIFIER_SECRET_KEY: ${process.env.VERIFIER_SECRET_KEY ? 'SET (length: ' + process.env.VERIFIER_SECRET_KEY.length + ')' : 'NOT SET'}\n`);
  
  const { createEscrowClient } = await import('@boomerang/stellar');
  
  process.stdout.write('[stellar-service] About to call createEscrowClient()...\n');
  escrowClientInstance = createEscrowClient();
  process.stdout.write(`[stellar-service] createEscrowClient() returned: ${escrowClientInstance ? 'SUCCESS' : 'NULL'}\n`);
  
  // If still null, reset to undefined so it retries next time
  if (escrowClientInstance === null) {
    process.stdout.write('[stellar-service] WARNING: createEscrowClient returned NULL - will retry next time\n');
    escrowClientInstance = undefined;
  }
  
  return escrowClientInstance;
}

export { getEscrowClient };

export interface DepositInstructions {
  contractId: string;
  paymentIntentId: string;
  usdcAmount: string;
  /** Pre-built XDR the wallet should sign. Empty string if contract not configured. */
  unsignedXdr: string;
  /** True when this is a real XDR, false when stub */
  isLive: boolean;
}

export async function buildDepositInstructions(params: {
  payerPublicKey: string;
  usdcAmountUsdc: string; // decimal string e.g. "12.345000"
  paymentId: string;
}): Promise<DepositInstructions> {
  // Force immediate console output
  process.stdout.write('[stellar-service] ===== buildDepositInstructions CALLED =====\n');
  process.stdout.write(`[stellar-service] Payment ID: ${params.paymentId}\n`);
  process.stdout.write(`[stellar-service] Payer: ${params.payerPublicKey}\n`);
  
  const contractId = process.env.ESCROW_CONTRACT_ID ?? '';
  process.stdout.write(`[stellar-service] Contract ID from env: ${contractId || 'NOT SET'}\n`);

  // If explicitly set to 'skip', use prefunded mode (treat as live for UI purposes)
  if (contractId === 'skip') {
    process.stdout.write('[stellar-service] Contract ID is "skip", using prefunded mode\n');
    return {
      contractId: 'PREFUNDED_MODE',
      paymentIntentId: params.paymentId,
      usdcAmount: params.usdcAmountUsdc,
      unsignedXdr: '',
      isLive: true, // Mark as live to suppress warning
    };
  }

  if (!contractId) {
    // Stub — no contract deployed yet
    process.stdout.write('[stellar-service] NO CONTRACT ID - returning NOT_DEPLOYED stub\n');
    return {
      contractId: 'NOT_DEPLOYED',
      paymentIntentId: params.paymentId,
      usdcAmount: params.usdcAmountUsdc,
      unsignedXdr: '',
      isLive: false,
    };
  }

  process.stdout.write(`[stellar-service] Contract ID is set: ${contractId}\n`);
  process.stdout.write('[stellar-service] About to call getEscrowClient()...\n');
  
  const client = await getEscrowClient();
  
  process.stdout.write(`[stellar-service] getEscrowClient() returned: ${client ? 'SUCCESS (not null)' : 'NULL (failed)'}\n`);
  
  if (!client) {
    process.stdout.write('[stellar-service] ERROR: Escrow client is null, returning stub\n');
    return {
      contractId,
      paymentIntentId: params.paymentId,
      usdcAmount: params.usdcAmountUsdc,
      unsignedXdr: '',
      isLive: false,
    };
  }

  // Convert decimal USDC to Stellar stroop units (7 decimal places)
  const usdcStroops = BigInt(
    Math.round(parseFloat(params.usdcAmountUsdc) * 10_000_000),
  );

  process.stdout.write(`[stellar-service] Converted USDC: ${params.usdcAmountUsdc} -> ${usdcStroops.toString()} stroops\n`);
  process.stdout.write('[stellar-service] About to call client.buildDepositXdr()...\n');

  try {
    const xdr = await client.buildDepositXdr({
      payerPublicKey: params.payerPublicKey,
      usdcAmount: usdcStroops,
      paymentId: params.paymentId,
    });

    process.stdout.write(`[stellar-service] buildDepositXdr SUCCESS! XDR length: ${xdr.length}\n`);
    process.stdout.write('[stellar-service] ===== buildDepositInstructions COMPLETE =====\n');

    return {
      contractId,
      paymentIntentId: params.paymentId,
      usdcAmount: params.usdcAmountUsdc,
      unsignedXdr: xdr,
      isLive: true,
    };
  } catch (error) {
    process.stdout.write('[stellar-service] !!!!! buildDepositXdr FAILED !!!!!\n');
    process.stdout.write(`[stellar-service] Error type: ${error instanceof Error ? error.constructor.name : typeof error}\n`);
    process.stdout.write(`[stellar-service] Error message: ${error instanceof Error ? error.message : String(error)}\n`);
    if (error instanceof Error && error.stack) {
      process.stdout.write(`[stellar-service] Error stack:\n${error.stack}\n`);
    }
    
    // Return stub instead of crashing
    return {
      contractId,
      paymentIntentId: params.paymentId,
      usdcAmount: params.usdcAmountUsdc,
      unsignedXdr: '',
      isLive: false,
      error: error instanceof Error ? error.message : String(error),
    } as any;
  }
}

export async function buildRefundInstructions(params: {
  payerPublicKey: string;
  paymentId: string;
  evidenceHash: string;
}): Promise<DepositInstructions> {
  const contractId = process.env.ESCROW_CONTRACT_ID ?? '';
  if (!contractId) {
    return {
      contractId: 'NOT_DEPLOYED',
      paymentIntentId: params.paymentId,
      usdcAmount: '0',
      unsignedXdr: '',
      isLive: false,
    };
  }
  const client = await getEscrowClient();
  if (!client) {
    return { contractId, paymentIntentId: params.paymentId, usdcAmount: '0', unsignedXdr: '', isLive: false };
  }
  const xdr = await client.buildRefundXdr({
    payerPublicKey: params.payerPublicKey,
    paymentId: params.paymentId,
    evidenceHash: params.evidenceHash,
  });
  return { contractId, paymentIntentId: params.paymentId, usdcAmount: '0', unsignedXdr: xdr, isLive: true };
}

/**
 * Submit a wallet-signed escrow deposit transaction to the Stellar network.
 * The frontend signs the XDR with Varial and sends the signed XDR here.
 * We submit it to Horizon and return the transaction hash.
 */
export async function submitSignedEscrowTx(signedXdr: string): Promise<string> {
  const { TransactionBuilder, Networks, Horizon } = await import('@stellar/stellar-sdk');
  const server = new Horizon.Server(
    process.env.STELLAR_HORIZON_URL ?? 'https://horizon-testnet.stellar.org',
    { allowHttp: false },
  );
  
  try {
    const tx = TransactionBuilder.fromXDR(signedXdr, Networks.TESTNET);
    console.log('[stellar-service] Submitting signed transaction to Horizon...');
    const result = await server.submitTransaction(tx);
    console.log('[stellar-service] Transaction submitted successfully:', result.hash);
    return result.hash;
  } catch (err: any) {
    console.error('[stellar-service] Transaction submission failed:', err);
    console.error('[stellar-service] Error details:', JSON.stringify(err?.response?.data || err, null, 2));
    throw new Error(`Horizon rejected transaction: ${err?.response?.data?.extras?.result_codes?.transaction || err.message}`);
  }
}

export async function submitSuccessAttestation(params: {
  paymentId: string;
  evidenceHash: string;
}): Promise<string | null> {
  const client = await getEscrowClient();
  if (!client) return null;
  return client.settleSuccess(params);
}

export async function submitRefundAttestation(params: {
  paymentId: string;
  evidenceHash: string;
}): Promise<string | null> {
  const client = await getEscrowClient();
  if (!client) return null;
  return client.settleRefund(params);
}

export async function anchorEvidenceOnStellar(evidenceHash: string): Promise<string | null> {
  const client = await getEscrowClient();
  if (!client) return null;
  return client.anchorEvidence(evidenceHash);
}

/** Generate evidence hash from payment data */
export function generateEvidenceHash(bundle: unknown): string {
  return createHash('sha256')
    .update(JSON.stringify(bundle))
    .digest('hex');
}
