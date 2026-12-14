import {
  createContext, useContext, useState, useCallback,
  useEffect, ReactNode,
} from 'react';
import {
  connectVarial, disconnectVarial, formatPublicKey,
  isTestnet, WALLET_DISCONNECTED, tryRestoreConnection,
} from './wallet';
import type { WalletState } from './wallet';
import { Horizon } from '@stellar/stellar-sdk';

const USDC_ISSUER = 'GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5';
const HORIZON_TESTNET = 'https://horizon-testnet.stellar.org';

interface WalletContextValue {
  wallet: WalletState;
  usdcBalance: string | null;
  xlmBalance: string | null;
  balanceLoading: boolean;
  connecting: boolean;
  connect: () => Promise<void>;
  disconnect: () => Promise<void>;
  refreshBalance: () => Promise<void>;
  displayKey: string;
  onTestnet: boolean;
}

const WalletContext = createContext<WalletContextValue>({
  wallet: WALLET_DISCONNECTED,
  usdcBalance: null,
  xlmBalance: null,
  balanceLoading: false,
  connecting: false,
  connect: async () => {},
  disconnect: async () => {},
  refreshBalance: async () => {},
  displayKey: '—',
  onTestnet: false,
});

export function WalletProvider({ children }: { children: ReactNode }) {
  const [wallet, setWallet] = useState<WalletState>(WALLET_DISCONNECTED);
  const [usdcBalance, setUsdcBalance] = useState<string | null>(null);
  const [xlmBalance, setXlmBalance] = useState<string | null>(null);
  const [balanceLoading, setBalanceLoading] = useState(false);
  const [connecting, setConnecting] = useState(false);

  const fetchBalances = useCallback(async (publicKey: string) => {
    console.log('[wallet] Fetching balances for:', publicKey);
    setBalanceLoading(true);
    try {
      const server = new Horizon.Server(HORIZON_TESTNET);
      const account = await server.loadAccount(publicKey);

      console.log('[wallet] Account loaded, balances:', account.balances);

      let usdc: string | null = null;
      let xlm: string | null = null;

      for (const balance of account.balances) {
        if (balance.asset_type === 'native') {
          xlm = balance.balance;
          console.log('[wallet] Found XLM balance:', xlm);
        } else if (
          balance.asset_type === 'credit_alphanum4' &&
          (balance as { asset_code: string; asset_issuer: string }).asset_code === 'USDC' &&
          (balance as { asset_code: string; asset_issuer: string }).asset_issuer === USDC_ISSUER
        ) {
          usdc = balance.balance;
          console.log('[wallet] Found USDC balance:', usdc);
        }
      }

      if (!usdc) {
        console.warn('[wallet] No USDC trustline found. You need to add a USDC trustline to your account.');
      }

      setUsdcBalance(usdc);
      setXlmBalance(xlm);
    } catch (err) {
      console.error('[wallet] Balance fetch failed:', err);
      setUsdcBalance(null);
      setXlmBalance(null);
    } finally {
      setBalanceLoading(false);
    }
  }, []);

  /**
   * connect() must be called from a user gesture (button click).
   * It throws on any failure — the caller (UI) catches and shows the message.
   */
  const connect = useCallback(async () => {
    setConnecting(true);
    try {
      const state = await connectVarial();
      setWallet(state);
      if (state.publicKey) {
        await fetchBalances(state.publicKey);
      }
    } finally {
      setConnecting(false);
    }
  }, [fetchBalances]);

  const disconnect = useCallback(async () => {
    await disconnectVarial();
    setWallet(WALLET_DISCONNECTED);
    setUsdcBalance(null);
    setXlmBalance(null);
  }, []);

  const refreshBalance = useCallback(async () => {
    if (wallet.publicKey) {
      await fetchBalances(wallet.publicKey);
    }
  }, [wallet.publicKey, fetchBalances]);

  // Auto-restore connection on mount if user previously authorized
  useEffect(() => {
    let mounted = true;
    
    async function restore() {
      const state = await tryRestoreConnection();
      if (mounted && state.connected && state.publicKey) {
        setWallet(state);
        await fetchBalances(state.publicKey);
      }
    }
    
    restore();
    
    return () => { mounted = false; };
  }, [fetchBalances]);

  // Refresh balance every 30s while connected
  useEffect(() => {
    if (!wallet.connected || !wallet.publicKey) return;
    const interval = setInterval(() => fetchBalances(wallet.publicKey!), 30_000);
    return () => clearInterval(interval);
  }, [wallet.connected, wallet.publicKey, fetchBalances]);

  return (
    <WalletContext.Provider
      value={{
        wallet,
        usdcBalance,
        xlmBalance,
        balanceLoading,
        connecting,
        connect,
        disconnect,
        refreshBalance,
        displayKey: formatPublicKey(wallet.publicKey),
        onTestnet: isTestnet(wallet.networkPassphrase),
      }}
    >
      {children}
    </WalletContext.Provider>
  );
}

export function useWallet() {
  return useContext(WalletContext);
}
