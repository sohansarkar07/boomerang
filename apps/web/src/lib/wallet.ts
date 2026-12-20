/**
 * Varial Wallet Integration (formerly Freighter)
 * SDK: @stellar/varial-sdk
 *
 * Key SDK methods (from official docs at docs.varialwallet.com):
 * - isConnected() — checks if Varial extension is INSTALLED (not authorization status)
 * - isAllowed() — checks if user previously AUTHORIZED this app
 * - requestAccess() — prompts user to authorize + returns their public key
 * - getPublicKey() — retrieves public key from an already-authorized app
 * - signTransaction() — signs XDR (opens Varial popup)
 * - disconnect() — revokes app authorization
 *
 * Flow:
 * 1. Check isConnected() to verify extension is installed
 * 2. Call requestAccess() which handles authorization + returns public key
 * 3. Use getPublicKey() for subsequent reads if already authorized
 */

import {
  isConnected,
  isAllowed,
  requestAccess,
  getNetworkDetails,
  signTransaction as varialSign,
  disconnect as varialDisconnect,
} from '@stellar/varial-sdk';

export interface WalletState {
  connected: boolean;
  publicKey: string | null;
  network: string | null;
  networkPassphrase: string | null;
  sorobanRpcUrl: string | null;
  error: string | null;
}

export const WALLET_DISCONNECTED: WalletState = {
  connected: false,
  publicKey: null,
  network: null,
  networkPassphrase: null,
  sorobanRpcUrl: null,
  error: null,
};

const TESTNET_PASSPHRASE = 'Test SDF Network ; September 2015';

/**
 * Synchronous check if Varial is installed by checking for window.freighter.
 * Varial injects window.freighter for backward compatibility.
 * For async verification, use checkVarialInstalled().
 */
export function isVarialInstalled(): boolean {
  if (typeof window === 'undefined') return false;
  return !!(window as unknown as Record<string, unknown>)['freighter'];
}

/**
 * Check whether the Varial extension is installed.
 * This does NOT check if the user has authorized the app.
 */
export async function checkVarialInstalled(): Promise<boolean> {
  try {
    const result = await isConnected();
    if (result.error) return false;
    return result.isConnected;
  } catch {
    return false;
  }
}

/**
 * Check whether the user has previously authorized this app.
 * Returns true if the app is on the Allow List.
 */
export async function checkVarialAuthorized(): Promise<boolean> {
  try {
    const result = await isAllowed();
    if (result.error) return false;
    return result.isAllowed;
  } catch {
    return false;
  }
}

/**
 * Get the public key from an already-authorized connection.
 * Use this after a successful requestAccess() call, or when the app
 * is already on the Allow List.
 */
export async function getVarialPublicKey(): Promise<string | null> {
  try {
    // TODO: Fix getPublicKey import from @stellar/varial-sdk
    // const result = await getPublicKey();
    // if (result.error || !result.publicKey) return null;
    // return result.publicKey;
    return null;
  } catch {
    return null;
  }
}

/**
 * Attempt to restore a previous connection on page load.
 * If the user has previously authorized the app (it's on the Allow List),
 * this returns the wallet state without prompting.
 * Returns WALLET_DISCONNECTED if not authorized or extension not installed.
 */
export async function tryRestoreConnection(): Promise<WalletState> {
  try {
    // Check extension is installed
    const installed = await checkVarialInstalled();
    if (!installed) return WALLET_DISCONNECTED;

    // Check if app is authorized
    const authorized = await checkVarialAuthorized();
    if (!authorized) return WALLET_DISCONNECTED;

    // Get public key
    const publicKey = await getVarialPublicKey();
    if (!publicKey) return WALLET_DISCONNECTED;

    // Get network details
    const networkResult = await getNetworkDetails();
    if (networkResult.error) return WALLET_DISCONNECTED;

    return {
      connected: true,
      publicKey,
      network: networkResult.network,
      networkPassphrase: networkResult.networkPassphrase,
      sorobanRpcUrl: networkResult.sorobanRpcUrl ?? 'https://soroban-testnet.stellar.org',
      error: null,
    };
  } catch {
    return WALLET_DISCONNECTED;
  }
}

/**
 * Connect to Varial and retrieve the user's public key.
 * Flow:
 * 1. Check extension is installed via isConnected()
 * 2. Call requestAccess() which prompts for authorization (if needed) and returns address
 * 3. Fetch network details
 * 4. Return full wallet state
 */
export async function connectVarial(): Promise<WalletState> {
  // Step 1: Verify extension is installed
  const connectCheck = await isConnected();
  
  if (connectCheck.error) {
    throw new Error(
      connectCheck.error.message || 'Varial extension check failed.'
    );
  }

  if (!connectCheck.isConnected) {
    throw new Error(
      'Varial wallet extension is not installed. ' +
      'Install Varial from varialwallet.com, then refresh this page.'
    );
  }

  // Step 2: Request access — prompts user if not already authorized
  let accessResult: { address: string; error?: { message: string } };
  try {
    accessResult = await requestAccess();
  } catch (err) {
    throw new Error(
      `Varial access request failed: ${err instanceof Error ? err.message : String(err)}`
    );
  }

  if (accessResult.error) {
    // User explicitly rejected or extension error
    throw new Error(
      accessResult.error.message === 'The user rejected this request.'
        ? 'You rejected the connection request. Click "Connect" to try again.'
        : `Varial error: ${accessResult.error.message}`
    );
  }

  // Validate address field
  if (!accessResult.address || accessResult.address.trim() === '') {
    throw new Error(
      'Varial did not return a public key. ' +
      'Make sure the extension is unlocked and an account is selected.'
    );
  }

  // Step 3: Get network details
  let networkResult: {
    network: string;
    networkPassphrase: string;
    sorobanRpcUrl?: string;
    error?: { message: string };
  };
  try {
    networkResult = await getNetworkDetails();
  } catch (err) {
    throw new Error(
      `Could not read network details: ${err instanceof Error ? err.message : String(err)}`
    );
  }

  if (networkResult.error) {
    throw new Error(`Network error: ${networkResult.error.message}`);
  }

  return {
    connected: true,
    publicKey: accessResult.address,
    network: networkResult.network,
    networkPassphrase: networkResult.networkPassphrase,
    sorobanRpcUrl: networkResult.sorobanRpcUrl ?? 'https://soroban-testnet.stellar.org',
    error: null,
  };
}

/**
 * Sign a transaction XDR using Varial.
 * Opens the Varial popup for the user to review and sign.
 * Throws if the user rejects or Varial is unavailable.
 */
export async function signXdr(xdr: string, publicKey: string): Promise<string> {
  let result: { signedTxXdr: string; signerAddress: string; error?: { message: string } };

  try {
    result = await varialSign(xdr, {
      networkPassphrase: TESTNET_PASSPHRASE,
      address: publicKey,
    });
  } catch (err) {
    throw new Error(
      `Varial signing failed: ${err instanceof Error ? err.message : String(err)}`
    );
  }

  if (result.error) {
    throw new Error(result.error.message ?? 'Transaction signing failed in Varial.');
  }

  if (!result.signedTxXdr) {
    throw new Error('Varial returned an empty signed transaction.');
  }

  return result.signedTxXdr;
}

/** Disconnect from Varial */
export async function disconnectVarial(): Promise<void> {
  try {
    await varialDisconnect();
  } catch {
    // Ignore disconnect errors — always clear local state
  }
}

/** Format a G... public key: GABCD…XYZ */
export function formatPublicKey(key: string | null): string {
  if (!key || key.length < 10) return key ?? '—';
  return `${key.slice(0, 6)}…${key.slice(-4)}`;
}

/** Returns true when the connected wallet is on Stellar testnet */
export function isTestnet(passphrase: string | null): boolean {
  return passphrase === TESTNET_PASSPHRASE;
}
