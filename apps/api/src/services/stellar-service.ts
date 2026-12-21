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
    console.log('[stellar-service] getEscrowClient() returning cached instance');
    return escrowClientInstance;
  }
  
  console.log('[stellar-service] getEscrowClient() creating new instance...');
  console.log('[stellar-service] ESCROW_CONTRACT_ID:', process.env.ESCROW_CONTRACT_ID ? 'SET' : 'NOT SET');
  console.log('[stellar-service] VERIFIER_SECRET_KEY:', process.env.VERIFIER_SECRET_KEY ? 'SET' : 'NOT SET');
  
  const { createEscrowClient } = await import('@boomerang/stellar');
  escrowClientInstance = createEscrowClient();
  
  console.log('[stellar-service] getEscrowClient() result:', escrowClientInstance ? 'SUCCESS' : 'NULL');
  
  // If still null, reset to undefined so it retries next time
  if (escrowClientInstance === null) {
    console.error('[stellar-service] createEscrowClient returned null, will retry on next call');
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
  const contractId = process.env.ESCROW_CONTRACT_ID ?? '';

  // If explicitly set to 'skip', use prefunded mode (treat as live for UI purposes)
  if (contractId === 'skip') {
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
    console.log('[stellar-service] No ESCROW_CONTRACT_ID set, returning stub');
    return {
      contractId: 'NOT_DEPLOYED',
      paymentIntentId: params.paymentId,
      usdcAmount: params.usdcAmountUsdc,
      unsignedXdr: '',
      isLive: false,
    };
  }

  console.log('[stellar-service] ESCROW_CONTRACT_ID is set:', contractId);
  console.log('[stellar-service] Calling getEscrowClient()...');
  
  const client = await getEscrowClient();
  
  console.log('[stellar-service] getEscrowClient() returned:', client ? 'SUCCESS' : 'NULL');
  
  if (!client) {
    console.error('[stellar-service] Escrow client is null, returning stub with isLive=false');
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

  console.log('[stellar-service] Calling buildDepositXdr with:', {
    payerPublicKey: params.payerPublicKey,
    usdcStroops: usdcStroops.toString(),
    paymentId: params.paymentId
  });

  try {
    const xdr = await client.buildDepositXdr({
      payerPublicKey: params.payerPublicKey,
      usdcAmount: usdcStroops,
      paymentId: params.paymentId,
    });

    console.log('[stellar-service] buildDepositXdr succeeded, XDR length:', xdr.length);

    return {
      contractId,
      paymentIntentId: params.paymentId,
      usdcAmount: params.usdcAmountUsdc,
      unsignedXdr: xdr,
      isLive: true,
    };
  } catch (error) {
    console.error('[stellar-service] buildDepositXdr failed:', error);
    console.error('[stellar-service] Error stack:', error instanceof Error ? error.stack : 'No stack trace');
    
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
