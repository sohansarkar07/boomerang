/**
 * Stellar package — testnet USDC, escrow interaction, and transaction building.
 * Full implementation in Phases 4–6.
 */

export * from './escrow-client';

export const STELLAR_TESTNET = {
  network: 'testnet',
  rpcUrl: 'https://soroban-testnet.stellar.org',
  horizonUrl: 'https://horizon-testnet.stellar.org',
  networkPassphrase: 'Test SDF Network ; September 2015',
  usdcIssuer: 'GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5',
} as const;

export function getUsdcAssetId(): string {
  return `USDC:${STELLAR_TESTNET.usdcIssuer}`;
}
