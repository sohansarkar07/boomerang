/**
 * Setup Page - Polished Redesign
 * 
 * Testnet wallet setup with USDC trustline
 */

import { useState } from 'react';
import { useWallet } from '@/lib/wallet-context';
import { signXdr } from '@/lib/wallet';
import { 
  TransactionBuilder, 
  Asset, 
  Operation, 
  Networks,
  BASE_FEE 
} from '@stellar/stellar-sdk';
import { Loader2, CheckCircle2, AlertCircle, ExternalLink, Shield, Wallet, DollarSign } from 'lucide-react';
import toast from 'react-hot-toast';
import '../styles/institutional-redesign.css';

const USDC_ISSUER = 'GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5';
const HORIZON_TESTNET = 'https://horizon-testnet.stellar.org';

export function SetupPageRedesign() {
  const { wallet, usdcBalance, xlmBalance, refreshBalance } = useWallet();
  const [loading, setLoading] = useState(false);
  const [txHash, setTxHash] = useState<string | null>(null);

  async function addUsdcTrustline() {
    if (!wallet.publicKey) {
      toast.error('Wallet not connected');
      return;
    }

    setLoading(true);
    setTxHash(null);

    try {
      // 1. Load account from Horizon
      const response = await fetch(`${HORIZON_TESTNET}/accounts/${wallet.publicKey}`);
      const accountData = await response.json();

      // 2. Build trustline transaction
      const account = {
        accountId: () => wallet.publicKey!,
        sequenceNumber: () => accountData.sequence,
        incrementSequenceNumber: () => {},
      };

      const usdcAsset = new Asset('USDC', USDC_ISSUER);
      
      const transaction = new TransactionBuilder(account as any, {
        fee: BASE_FEE,
        networkPassphrase: Networks.TESTNET,
      })
        .addOperation(
          Operation.changeTrust({
            asset: usdcAsset,
          })
        )
        .setTimeout(180)
        .build();

      const xdr = transaction.toXDR();

      // 3. Sign with Varial
      toast('Opening Varial to sign trustline transaction...', { duration: 3000 });
      const signedXdr = await signXdr(xdr, wallet.publicKey);

      // 4. Submit to Horizon
      const submitResponse = await fetch(`${HORIZON_TESTNET}/transactions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `tx=${encodeURIComponent(signedXdr)}`,
      });

      const result = await submitResponse.json();

      if (submitResponse.ok) {
        setTxHash(result.hash);
        toast.success('USDC trustline added successfully!');
        
        // Refresh balance after 2 seconds
        setTimeout(() => {
          refreshBalance();
        }, 2000);
      } else {
        throw new Error(result.extras?.result_codes?.operations?.[0] || result.title || 'Transaction failed');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('rejected') || msg.includes('denied')) {
        toast.error('Transaction signing was cancelled.');
      } else {
        toast.error(`Failed: ${msg}`);
      }
    } finally {
      setLoading(false);
    }
  }

  const hasUsdcTrustline = usdcBalance !== null;
  const hasXlm = xlmBalance !== null && parseFloat(xlmBalance) > 0;

  return (
    <div className="min-h-screen pb-28 lg:pb-10" style={{ background: 'linear-gradient(180deg, #C5E27A 0%, #A9D26A 100%)' }}>
      
      {/* Main Content */}
      <div className="max-w-[1280px] mx-auto px-5 md:px-8 py-6 md:py-8">
        
        {/* Header */}
        <div className="mb-6 md:mb-8">
          <div 
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full mb-4"
            style={{ background: '#CFF5CF' }}
          >
            <div className="w-1.5 h-1.5 rounded-full bg-[#2E7D32]" />
            <span className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: '#2E7D32' }}>
              Live transactions on Stellar Testnet
            </span>
          </div>
          <h1 className="text-3xl md:text-5xl font-bold mb-2" style={{ letterSpacing: '-0.02em', color: '#111' }}>
            Testnet Setup
          </h1>
          <p className="text-base" style={{ color: '#7A7F7A' }}>
            Set up your wallet for the Stellar testnet and add USDC trustline.
          </p>
        </div>

        {/* Wallet Status Card */}
        <div 
          className="rounded-[28px] p-6 md:p-8 mb-6 md:mb-8"
          style={{ background: 'white' }}
        >
          <h2 className="text-lg font-bold mb-6" style={{ letterSpacing: '-0.01em', color: '#111' }}>
            Wallet Status
          </h2>
          
          <div className="space-y-4">
            {/* Connected Status */}
            <div className="flex items-center justify-between p-4 rounded-2xl" style={{ background: '#F3F5EF' }}>
              <div className="flex items-center gap-3">
                <div 
                  className="w-10 h-10 rounded-full flex items-center justify-center"
                  style={{ background: wallet.connected ? '#CFF5CF' : '#FFE4E6' }}
                >
                  {wallet.connected ? (
                    <CheckCircle2 className="w-5 h-5" style={{ color: '#2E7D32' }} />
                  ) : (
                    <AlertCircle className="w-5 h-5" style={{ color: '#E5484D' }} />
                  )}
                </div>
                <div>
                  <p className="text-sm font-semibold" style={{ color: '#111' }}>Connected</p>
                  <p className="text-xs" style={{ color: '#7A7F7A' }}>Wallet connection status</p>
                </div>
              </div>
              {wallet.connected && (
                <span className="text-xs font-mono px-3 py-1.5 rounded-full" style={{ background: 'white', color: '#111' }}>
                  {wallet.publicKey?.slice(0, 8)}...{wallet.publicKey?.slice(-6)}
                </span>
              )}
            </div>

            {/* XLM Balance */}
            <div className="flex items-center justify-between p-4 rounded-2xl" style={{ background: '#F3F5EF' }}>
              <div className="flex items-center gap-3">
                <div 
                  className="w-10 h-10 rounded-full flex items-center justify-center"
                  style={{ background: hasXlm ? '#CFF5CF' : '#FFF4CE' }}
                >
                  {hasXlm ? (
                    <CheckCircle2 className="w-5 h-5" style={{ color: '#2E7D32' }} />
                  ) : (
                    <AlertCircle className="w-5 h-5" style={{ color: '#B54708' }} />
                  )}
                </div>
                <div>
                  <p className="text-sm font-semibold" style={{ color: '#111' }}>XLM Balance</p>
                  <p className="text-xs" style={{ color: '#7A7F7A' }}>Required for transaction fees</p>
                </div>
              </div>
              {hasXlm && (
                <span className="text-sm font-bold" style={{ color: '#111' }}>
                  {parseFloat(xlmBalance!).toFixed(2)} XLM
                </span>
              )}
            </div>

            {/* USDC Trustline */}
            <div className="flex items-center justify-between p-4 rounded-2xl" style={{ background: '#F3F5EF' }}>
              <div className="flex items-center gap-3">
                <div 
                  className="w-10 h-10 rounded-full flex items-center justify-center"
                  style={{ background: hasUsdcTrustline ? '#CFF5CF' : '#FFE4E6' }}
                >
                  {hasUsdcTrustline ? (
                    <CheckCircle2 className="w-5 h-5" style={{ color: '#2E7D32' }} />
                  ) : (
                    <AlertCircle className="w-5 h-5" style={{ color: '#E5484D' }} />
                  )}
                </div>
                <div>
                  <p className="text-sm font-semibold" style={{ color: '#111' }}>USDC Trustline</p>
                  <p className="text-xs" style={{ color: '#7A7F7A' }}>Ability to hold USDC</p>
                </div>
              </div>
              {hasUsdcTrustline && (
                <span className="text-sm font-bold" style={{ color: '#111' }}>
                  {usdcBalance} USDC
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Setup Steps */}
        <div className="space-y-4 md:space-y-6">
          
          {/* Step 1: Fund with XLM */}
          <div 
            className="rounded-[28px] p-6 md:p-8"
            style={{ background: 'white' }}
          >
            <div className="flex items-start gap-4 md:gap-6">
              <div 
                className="w-12 h-12 rounded-full flex items-center justify-center shrink-0 font-bold text-lg"
                style={{ background: 'linear-gradient(135deg, #0B1F12 0%, #1F6B3A 100%)', color: 'white' }}
              >
                1
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-bold mb-2" style={{ letterSpacing: '-0.01em', color: '#111' }}>
                  Fund your account with testnet XLM
                </h3>
                <p className="text-sm mb-4" style={{ color: '#7A7F7A' }}>
                  You need XLM to pay for transaction fees on Stellar. Get free testnet XLM from Friendbot.
                </p>
                {hasXlm ? (
                  <div 
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-full"
                    style={{ background: '#CFF5CF' }}
                  >
                    <CheckCircle2 className="w-4 h-4" style={{ color: '#2E7D32' }} />
                    <span className="text-sm font-semibold" style={{ color: '#2E7D32' }}>
                      Completed — You have {xlmBalance} XLM
                    </span>
                  </div>
                ) : (
                  <a
                    href="https://laboratory.stellar.org/#account-creator?network=test"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full font-semibold text-white transition-all hover:scale-[1.02] active:scale-98 focus:outline-none focus:ring-2 focus:ring-[#3FB950] focus:ring-offset-2"
                    style={{ background: 'linear-gradient(135deg, #0B1F12 0%, #1F6B3A 100%)' }}
                  >
                    Fund with Friendbot
                    <ExternalLink className="w-4 h-4" />
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* Step 2: Add USDC Trustline */}
          <div 
            className="rounded-[28px] p-6 md:p-8"
            style={{ background: 'white' }}
          >
            <div className="flex items-start gap-4 md:gap-6">
              <div 
                className="w-12 h-12 rounded-full flex items-center justify-center shrink-0 font-bold text-lg"
                style={{ background: 'linear-gradient(135deg, #0B1F12 0%, #1F6B3A 100%)', color: 'white' }}
              >
                2
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-bold mb-2" style={{ letterSpacing: '-0.01em', color: '#111' }}>
                  Add USDC trustline
                </h3>
                <p className="text-sm mb-4" style={{ color: '#7A7F7A' }}>
                  On Stellar, you must explicitly trust an asset before you can hold it. 
                  This creates a trustline to the testnet USDC issuer.
                </p>
                <div 
                  className="p-4 rounded-2xl mb-4 text-xs font-mono"
                  style={{ background: '#F3F5EF', color: '#111' }}
                >
                  <div className="mb-2"><strong>Asset:</strong> USDC</div>
                  <div className="break-all"><strong>Issuer:</strong> {USDC_ISSUER}</div>
                </div>
                {hasUsdcTrustline ? (
                  <div 
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-full"
                    style={{ background: '#CFF5CF' }}
                  >
                    <CheckCircle2 className="w-4 h-4" style={{ color: '#2E7D32' }} />
                    <span className="text-sm font-semibold" style={{ color: '#2E7D32' }}>
                      Completed — Trustline active
                    </span>
                  </div>
                ) : (
                  <button
                    onClick={addUsdcTrustline}
                    disabled={loading || !hasXlm}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full font-semibold text-white transition-all hover:scale-[1.02] active:scale-98 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-[#3FB950] focus:ring-offset-2"
                    style={{ background: 'linear-gradient(135deg, #0B1F12 0%, #1F6B3A 100%)' }}
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Adding trustline...
                      </>
                    ) : (
                      <>Add USDC Trustline</>
                    )}
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Step 3: Get USDC */}
          <div 
            className="rounded-[28px] p-6 md:p-8"
            style={{ background: 'white' }}
          >
            <div className="flex items-start gap-4 md:gap-6">
              <div 
                className="w-12 h-12 rounded-full flex items-center justify-center shrink-0 font-bold text-lg"
                style={{ background: 'linear-gradient(135deg, #0B1F12 0%, #1F6B3A 100%)', color: 'white' }}
              >
                3
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-bold mb-2" style={{ letterSpacing: '-0.01em', color: '#111' }}>
                  Get testnet USDC
                </h3>
                <p className="text-sm mb-4" style={{ color: '#7A7F7A' }}>
                  After adding the trustline, you need to get some testnet USDC. Use the Stellar Laboratory.
                </p>
                {hasUsdcTrustline && parseFloat(usdcBalance || '0') > 0 ? (
                  <div 
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-full"
                    style={{ background: '#CFF5CF' }}
                  >
                    <CheckCircle2 className="w-4 h-4" style={{ color: '#2E7D32' }} />
                    <span className="text-sm font-semibold" style={{ color: '#2E7D32' }}>
                      Completed — You have {usdcBalance} USDC
                    </span>
                  </div>
                ) : (
                  <a
                    href="https://laboratory.stellar.org/#account-creator?network=test"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full font-semibold text-white transition-all hover:scale-[1.02] active:scale-98 focus:outline-none focus:ring-2 focus:ring-[#3FB950] focus:ring-offset-2"
                    style={{ background: 'linear-gradient(135deg, #0B1F12 0%, #1F6B3A 100%)' }}
                  >
                    Get testnet USDC
                    <ExternalLink className="w-4 h-4" />
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Transaction Hash */}
        {txHash && (
          <div 
            className="mt-6 md:mt-8 rounded-[28px] p-6"
            style={{ background: 'white' }}
          >
            <p className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: '#7A7F7A' }}>
              Transaction Hash:
            </p>
            <a
              href={`https://stellar.expert/explorer/testnet/tx/${txHash}`}
              target="_blank"
              rel="noreferrer"
              className="text-sm font-mono break-all inline-flex items-center gap-2 hover:underline focus:outline-none focus:ring-2 focus:ring-[#3FB950] focus:ring-offset-2 rounded px-2 py-1"
              style={{ color: '#3FB950' }}
            >
              {txHash}
              <ExternalLink className="w-4 h-4 shrink-0" />
            </a>
          </div>
        )}

        {/* Help Card */}
        <div 
          className="mt-6 md:mt-8 rounded-[28px] p-6"
          style={{ background: 'rgba(59, 130, 246, 0.1)', border: '1px solid rgba(59, 130, 246, 0.2)' }}
        >
          <p className="text-sm font-semibold mb-2" style={{ color: '#111' }}>
            Need help?
          </p>
          <p className="text-sm" style={{ color: '#7A7F7A' }}>
            If you're stuck, check the browser console for detailed logs. 
            All balance fetching and transaction signing is logged there.
          </p>
        </div>
      </div>
    </div>
  );
}
