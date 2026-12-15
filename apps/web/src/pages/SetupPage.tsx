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
import { Loader2, CheckCircle2, AlertCircle, ExternalLink } from 'lucide-react';
import toast from 'react-hot-toast';

const USDC_ISSUER = 'GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5';
const HORIZON_TESTNET = 'https://horizon-testnet.stellar.org';

export function SetupPage() {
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
    <div className="max-w-2xl mx-auto px-6 py-12">
      <div className="section-label mb-4 w-fit">
        <span className="w-1.5 h-1.5 rounded-full bg-success" />
        Live transactions on Stellar Testnet
      </div>
      <h1 className="text-3xl font-bold mb-2">Testnet Setup</h1>
      <p className="text-ink-secondary mb-8">
        Set up your wallet for the Stellar testnet and add USDC trustline.
      </p>

      {/* Wallet Status */}
      <div className="card p-6 mb-6">
        <h2 className="text-lg font-semibold mb-4">Wallet Status</h2>
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm text-ink-secondary">Connected</span>
            <div className="flex items-center gap-2">
              {wallet.connected ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-success" />
                  <span className="text-sm font-mono">{wallet.publicKey?.slice(0, 8)}...{wallet.publicKey?.slice(-6)}</span>
                </>
              ) : (
                <>
                  <AlertCircle className="w-4 h-4 text-danger" />
                  <span className="text-sm">Not connected</span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-sm text-ink-secondary">XLM Balance</span>
            <div className="flex items-center gap-2">
              {hasXlm ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-success" />
                  <span className="text-sm font-mono">{parseFloat(xlmBalance!).toFixed(2)} XLM</span>
                </>
              ) : (
                <>
                  <AlertCircle className="w-4 h-4 text-warning" />
                  <span className="text-sm">No XLM</span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-sm text-ink-secondary">USDC Trustline</span>
            <div className="flex items-center gap-2">
              {hasUsdcTrustline ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-success" />
                  <span className="text-sm">Active ({usdcBalance} USDC)</span>
                </>
              ) : (
                <>
                  <AlertCircle className="w-4 h-4 text-danger" />
                  <span className="text-sm">Not added</span>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Setup Steps */}
      <div className="space-y-4">
        {/* Step 1: Fund with XLM */}
        <div className="card p-6">
          <div className="flex items-start gap-4">
            <div className="w-8 h-8 rounded-full bg-ink text-white flex items-center justify-center font-bold text-sm shrink-0">
              1
            </div>
            <div className="flex-1">
              <h3 className="font-semibold mb-2">Fund your account with testnet XLM</h3>
              <p className="text-sm text-ink-secondary mb-3">
                You need XLM to pay for transaction fees on Stellar. Get free testnet XLM from Friendbot.
              </p>
              {hasXlm ? (
                <div className="flex items-center gap-2 text-sm text-success">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Completed — You have {xlmBalance} XLM</span>
                </div>
              ) : (
                <a
                  href="https://laboratory.stellar.org/#account-creator?network=test"
                  target="_blank"
                  rel="noreferrer"
                  className="btn-primary text-sm inline-flex items-center gap-2"
                >
                  Fund with Friendbot
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Step 2: Add USDC Trustline */}
        <div className="card p-6">
          <div className="flex items-start gap-4">
            <div className="w-8 h-8 rounded-full bg-ink text-white flex items-center justify-center font-bold text-sm shrink-0">
              2
            </div>
            <div className="flex-1">
              <h3 className="font-semibold mb-2">Add USDC trustline</h3>
              <p className="text-sm text-ink-secondary mb-3">
                On Stellar, you must explicitly trust an asset before you can hold it. 
                This creates a trustline to the testnet USDC issuer.
              </p>
              <div className="bg-surface-raised p-3 rounded-button mb-4 text-xs font-mono">
                <div className="mb-1"><strong>Asset:</strong> USDC</div>
                <div className="break-all"><strong>Issuer:</strong> {USDC_ISSUER}</div>
              </div>
              {hasUsdcTrustline ? (
                <div className="flex items-center gap-2 text-sm text-success">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Completed — Trustline active</span>
                </div>
              ) : (
                <button
                  onClick={addUsdcTrustline}
                  disabled={loading || !hasXlm}
                  className="btn-primary text-sm inline-flex items-center gap-2 disabled:opacity-50"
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
        <div className="card p-6">
          <div className="flex items-start gap-4">
            <div className="w-8 h-8 rounded-full bg-ink text-white flex items-center justify-center font-bold text-sm shrink-0">
              3
            </div>
            <div className="flex-1">
              <h3 className="font-semibold mb-2">Get testnet USDC</h3>
              <p className="text-sm text-ink-secondary mb-3">
                After adding the trustline, you need to get some testnet USDC. Use the Stellar Laboratory.
              </p>
              {hasUsdcTrustline && parseFloat(usdcBalance || '0') > 0 ? (
                <div className="flex items-center gap-2 text-sm text-success">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Completed — You have {usdcBalance} USDC</span>
                </div>
              ) : (
                <a
                  href="https://laboratory.stellar.org/#account-creator?network=test"
                  target="_blank"
                  rel="noreferrer"
                  className="btn-primary text-sm inline-flex items-center gap-2"
                >
                  Get testnet USDC
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Transaction Hash */}
      {txHash && (
        <div className="mt-6 card p-4">
          <p className="text-xs text-ink-secondary mb-2">Transaction Hash:</p>
          <a
            href={`https://stellar.expert/explorer/testnet/tx/${txHash}`}
            target="_blank"
            rel="noreferrer"
            className="text-xs font-mono text-ink hover:underline break-all flex items-center gap-1"
          >
            {txHash}
            <ExternalLink className="w-3 h-3 shrink-0" />
          </a>
        </div>
      )}

      {/* Help */}
      <div className="mt-8 p-4 bg-info-bg border border-info/20 rounded-button text-sm">
        <p className="mb-2"><strong>Need help?</strong></p>
        <p className="text-ink-secondary">
          If you're stuck, check the browser console for detailed logs. 
          All balance fetching and transaction signing is logged there.
        </p>
      </div>
    </div>
  );
}
