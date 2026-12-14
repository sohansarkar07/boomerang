/**
 * Reflector FX Protection Service
 *
 * Fetches a reference USDC/VND price from the Reflector Pulse oracle.
 * Used to warn users (and optionally block payments) when a provider quote
 * is significantly worse than the reference rate.
 *
 * IMPORTANT notes:
 * - A Reflector price is a REFERENCE rate, not an executable rate.
 * - Never block payments based on a stale oracle feed.
 * - Never claim Reflector proves the provider rate is wrong — it's a sanity check.
 * - If the USDC/VND feed is unavailable, fail open (allow payment, log warning).
 */

const REFLECTOR_CONTRACT_TESTNET =
  process.env.REFLECTOR_CONTRACT_ID ??
  'CCYOZJCOPG34LLQQ7N24YXBM7LL62R7ONMZ3G6WZAAYPB5OYKOMJRN63';

const STALENESS_MAX_SECS = parseInt(
  process.env.REFLECTOR_STALENESS_MAX_SECS ?? '600',
);

const MAX_SPREAD_PCT = parseFloat(
  process.env.REFLECTOR_MAX_SPREAD_PCT ?? '2.0',
);

export interface ReflectorResult {
  available: boolean;
  referenceRate?: number; // VND per USDC
  timestamp?: number;
  ageSeconds?: number;
  stale?: boolean;
  providerRate?: number;
  spreadPct?: number;
  spreadWarning?: boolean;
  blocked?: boolean;
  note: string;
}

export async function checkFxSpread(params: {
  providerRateVndPerUsdc: number;
}): Promise<ReflectorResult> {
  if (process.env.REFLECTOR_ENABLED !== 'true') {
    return {
      available: false,
      note: 'Reflector FX protection disabled (REFLECTOR_ENABLED=false).',
    };
  }

  try {
    // Dynamic import — avoids bundling the oracle SDK into the main bundle
    const { PulseClient } = await import('@reflector/contract-client' as string);

    const client = new PulseClient({
      publicKey: process.env.REFLECTOR_PUBLIC_KEY ?? 'GDUMMY_PUBLIC_KEY',
      rpcUrl: process.env.STELLAR_RPC_URL ?? 'https://soroban-testnet.stellar.org',
      contractId: REFLECTOR_CONTRACT_TESTNET,
      networkPassphrase: process.env.STELLAR_NETWORK_PASSPHRASE ?? 'Test SDF Network ; September 2015',
    });

    // Try to get USDC price in VND.
    // The oracle prices assets in its base currency (USD by default).
    // VND/USDC = 1 / (USD/VND_reference_rate) is an approximation.
    // Actual VND feed availability must be verified at runtime.
    const result = await client.lastPrice('USDC');

    if (!result) {
      return {
        available: false,
        note: 'Reflector: USDC/VND feed not available on testnet. Proceeding without FX protection.',
      };
    }

    const decimals = await client.decimals();
    const referenceRate = Number(result.price) / Math.pow(10, decimals);
    const now = Math.floor(Date.now() / 1000);
    const ageSeconds = now - Number(result.timestamp);
    const stale = ageSeconds > STALENESS_MAX_SECS;

    if (stale) {
      return {
        available: true,
        referenceRate,
        timestamp: Number(result.timestamp),
        ageSeconds,
        stale: true,
        note: `Reflector feed is stale (${ageSeconds}s old). FX protection gate not applied.`,
      };
    }

    const spreadPct =
      Math.abs(params.providerRateVndPerUsdc - referenceRate) / referenceRate * 100;
    const spreadWarning = spreadPct > MAX_SPREAD_PCT;

    return {
      available: true,
      referenceRate,
      timestamp: Number(result.timestamp),
      ageSeconds,
      stale: false,
      providerRate: params.providerRateVndPerUsdc,
      spreadPct,
      spreadWarning,
      blocked: false, // We warn but don't block — rate difference alone isn't evidence of fraud
      note: spreadWarning
        ? `Provider rate is ${spreadPct.toFixed(2)}% from oracle reference — warning issued.`
        : `Provider rate is within ${spreadPct.toFixed(2)}% of oracle reference.`,
    };
  } catch (err) {
    // Oracle unavailable — fail open
    console.warn('[reflector] Oracle check failed:', err);
    return {
      available: false,
      note: `Reflector oracle check failed: ${err instanceof Error ? err.message : String(err)}. Proceeding.`,
    };
  }
}
