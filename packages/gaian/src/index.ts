export * from './provider-interface';
export * from './sandbox-adapter';
export * from './live-adapter';

import { GaianLiveAdapter } from './live-adapter';
import { GaianSandboxAdapter } from './sandbox-adapter';
import type { GaianProvider } from './provider-interface';

/**
 * Factory — returns the live adapter when GAIAN_USE_LIVE=true,
 * otherwise the deterministic sandbox simulator.
 *
 * The calling code never needs to know which is active.
 */
export function createGaianProvider(): GaianProvider {
  if (process.env.GAIAN_USE_LIVE === 'true') {
    return new GaianLiveAdapter();
  }
  return new GaianSandboxAdapter();
}
