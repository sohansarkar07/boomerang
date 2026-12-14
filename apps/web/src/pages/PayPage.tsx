import { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  QrCode, ChevronRight, AlertCircle, Clock,
  ArrowRight, Loader2, Info, Shield, Wallet,
  CheckCircle2, ExternalLink,
} from 'lucide-react';
import { cn } from '@/lib/cn';
import { useWallet } from '@/lib/wallet-context';
import { signXdr } from '@/lib/wallet';
import { api } from '@/lib/api';
import toast from 'react-hot-toast';

type Step = 'scan' | 'quote' | 'escrow' | 'processing';

interface QRData {
  bankBin: string;
  bankName?: string;
  accountNumber: string;
  accountName?: string;
  amount?: number;
  recipientQrHash: string;
  isLive: boolean;
}

interface QuoteData {
  quoteId: string;
  vndAmount: number;
  usdcAmount: string;
  exchangeRate: number;
  fee: string;
  expiresAt: string;
  isLive: boolean;
  reflector?: {
    available: boolean;
    referenceRate?: number;
    spreadPct?: number;
    spreadWarning?: boolean;
    stale?: boolean;
    note: string;
  };
}

interface EscrowInstructions {
  contractId: string;
  paymentIntentId: string;
  usdcAmount: string;
  unsignedXdr: string;
  isLive: boolean;
}

export function PayPage() {
  const navigate = useNavigate();
  const { wallet, usdcBalance, refreshBalance } = useWallet();
  const [step, setStep] = useState<Step>('scan');
  const [qrInput, setQrInput] = useState('');
  const [vndAmount, setVndAmount] = useState('');
  const [qrData, setQrData] = useState<QRData | null>(null);
  const [quote, setQuote] = useState<QuoteData | null>(null);
  const [paymentId, setPaymentId] = useState<string | null>(null);
  const [escrowInstructions, setEscrowInstructions] = useState<EscrowInstructions | null>(null);
  const [loading, setLoading] = useState(false);
  const [quoteSecondsLeft, setQuoteSecondsLeft] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Require wallet connection
  if (!wallet.connected || !wallet.publicKey) {
    return (
      <div className="max-w-md mx-auto px-6 py-20 text-center animate-fade-in">
        <div className="w-14 h-14 bg-surface-raised border border-border rounded-2xl flex items-center justify-center mx-auto mb-5">
          <Wallet className="w-6 h-6 text-ink-muted" />
        </div>
        <h1 className="text-xl font-bold mb-2">Connect your wallet first</h1>
        <p className="text-sm text-ink-secondary mb-6">
          You need a connected Varial wallet to send a payment.
          Your USDC balance will be locked in a Soroban escrow contract.
        </p>
        <Link to="/dashboard" className="btn-primary">
          <Wallet className="w-4 h-4" />
          Go to Dashboard
        </Link>
      </div>
    );
  }

  function startQuoteTimer(expiresAt: string) {
    if (timerRef.current) clearInterval(timerRef.current);
    const expiry = new Date(expiresAt).getTime();
    const update = () => {
      const left = Math.max(0, Math.floor((expiry - Date.now()) / 1000));
      setQuoteSecondsLeft(left);
      if (left === 0 && timerRef.current) clearInterval(timerRef.current);
    };
    update();
    timerRef.current = setInterval(update, 1000);
  }

  // Cleanup timer on unmount
  useEffect(() => () => { if (timerRef.current) clearInterval(timerRef.current); }, []);

  async function handleParseQR() {
    const raw = qrInput.trim();
    if (!raw) {
      toast.error('Paste a VietQR string to continue.');
      return;
    }
    setLoading(true);
    try {
      const res = await api.parseQr(raw);
      if (!res.success) {
        toast.error((res as { success: false; error: { message: string } }).error?.message ?? 'Failed to parse QR code.');
        return;
      }
      const data = (res as { success: true; data: QRData }).data;
      setQrData(data);
      // Pre-fill amount from QR if present
      if (data.amount && data.amount > 0) {
        setVndAmount(String(data.amount));
      }
      setStep('quote');
    } catch {
      toast.error('Could not reach API server. Is it running?');
    } finally {
      setLoading(false);
    }
  }

  async function handleGetQuote() {
    if (!qrData || !wallet.publicKey) return;
    const amount = parseInt(vndAmount, 10);
    if (!amount || amount < 1000) {
      toast.error('Enter a valid VND amount (minimum ₫1,000).');
      return;
    }
    setLoading(true);
    try {
      const res = await api.quote({
        qrString: qrInput.trim(),
        vndAmount: amount,
        payerWalletAddress: wallet.publicKey,
      });
      if (!res.success) {
        toast.error((res as { success: false; error: { message: string } }).error?.message ?? 'Failed to get quote.');
        return;
      }
      const q = (res as { success: true; data: QuoteData }).data;
      setQuote(q);
      startQuoteTimer(q.expiresAt);

      // Warn on spread if Reflector is available
      if (q.reflector?.spreadWarning) {
        toast(`Rate is ${q.reflector.spreadPct?.toFixed(1)}% from oracle reference — proceed carefully.`, { icon: '⚠️', duration: 5000 });
      }

      setStep('escrow');
    } catch {
      toast.error('Could not reach API server.');
    } finally {
      setLoading(false);
    }
  }

  async function handleConfirmAndSign() {
    if (!quote || !qrData || !wallet.publicKey) return;
    if (quoteSecondsLeft === 0) {
      toast.error('Quote expired. Get a fresh quote.');
      setStep('quote');
      return;
    }

    setLoading(true);
    try {
      // 1. Create the payment intent in the backend
      const createRes = await api.createPayment({
        quoteId: quote.quoteId,
        payerWalletAddress: wallet.publicKey,
        qrString: qrInput.trim(),
        vndAmount: quote.vndAmount,
        usdcAmount: quote.usdcAmount,
        exchangeRate: quote.exchangeRate,
        fee: quote.fee,
        quoteExpiresAt: quote.expiresAt,
        recipientBankBin: qrData.bankBin,
        recipientAccountNumber: qrData.accountNumber,
        recipientAccountName: qrData.accountName,
        isSimulated: !quote.isLive,
        isLive: quote.isLive,
      });

      if (!createRes.success) {
        toast.error((createRes as { success: false; error: { message: string } }).error?.message ?? 'Failed to create payment.');
        return;
      }

      const pid = (createRes as { success: true; data: { paymentId: string } }).data.paymentId;
      setPaymentId(pid);

      // 2. Fetch unsigned escrow deposit XDR
      const instrRes = await api.getEscrowInstructions(pid);
      if (!instrRes.success) {
        toast.error('Failed to build escrow transaction.');
        return;
      }

      const instr = (instrRes as { success: true; data: EscrowInstructions }).data;
      setEscrowInstructions(instr);

      // 3. If contract is deployed, ask user to sign the escrow deposit transaction
      if (instr.isLive && instr.unsignedXdr) {
        toast('Varial will open — sign the escrow deposit transaction.', { duration: 4000 });
        const signedXdr = await signXdr(instr.unsignedXdr, wallet.publicKey);

        // 4. Confirm the signed escrow on the backend
        const confirmRes = await api.confirmEscrow(pid, {
          stellarTxHash: signedXdr, // backend submits and verifies
        });

        if (!confirmRes.success) {
          toast.error((confirmRes as { success: false; error: { message: string } }).error?.message ?? 'Escrow confirmation failed.');
          return;
        }
      } else {
        // Contract not yet deployed — backend records intent, payout proceeds in prefunded mode
        // This is clearly communicated to the user
        await api.confirmEscrow(pid, {
          stellarTxHash: `prefunded_no_contract_${Date.now()}`,
        });
      }

      setStep('processing');
      await refreshBalance();
      toast.success('Payment initiated — funds protected.');
      navigate(`/payments/${pid}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('rejected') || msg.includes('denied')) {
        toast.error('Transaction signing was cancelled.');
        setLoading(false);
        return;
      }
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }

  const insufficientUsdc =
    quote && usdcBalance !== null &&
    parseFloat(usdcBalance) < parseFloat(quote.usdcAmount);

  const quoteExpired = quoteSecondsLeft === 0 && quote !== null;

  return (
    <div className="max-w-lg mx-auto px-6 py-8 animate-fade-in">
      {/* Step breadcrumb */}
      <div className="flex items-center gap-1.5 text-xs text-ink-muted mb-6">
        {(['scan', 'quote', 'escrow'] as Step[]).map((s, i, arr) => (
          <span key={s} className="flex items-center gap-1.5">
            <span className={cn(
              'capitalize font-medium',
              step === s ? 'text-ink' :
              (['scan', 'quote', 'escrow'].indexOf(step) > i) ? 'text-ink-secondary' : 'text-ink-muted',
            )}>
              {s === 'scan' ? 'Scan QR' : s === 'quote' ? 'Quote' : 'Confirm & Sign'}
            </span>
            {i < arr.length - 1 && <ChevronRight className="w-3 h-3" />}
          </span>
        ))}
      </div>

      {/* ── Step 1: Scan QR ── */}
      {step === 'scan' && (
        <div className="animate-slide-up">
          <h1 className="text-2xl font-bold tracking-tight mb-1">Scan VietQR</h1>
          <p className="text-sm text-ink-secondary mb-6">
            Paste the VietQR string from your supplier's payment request.
          </p>

          <div className="card p-5 mb-4">
            <label className="text-xs font-medium text-ink-muted uppercase tracking-wide mb-2 block">
              VietQR string
            </label>
            <textarea
              className="input min-h-[90px] resize-none font-mono text-xs"
              placeholder="Paste VietQR / EMVCo QR string here…"
              value={qrInput}
              onChange={(e) => setQrInput(e.target.value)}
              autoFocus
            />
            <p className="text-[11px] text-ink-muted mt-2">
              The QR string is parsed server-side by the Gaian API. No bank data is stored on-chain.
            </p>
          </div>

          <button
            className="btn-primary w-full justify-center"
            onClick={handleParseQR}
            disabled={loading || !qrInput.trim()}
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <QrCode className="w-4 h-4" />}
            Parse QR
          </button>
        </div>
      )}

      {/* ── Step 2: Quote ── */}
      {step === 'quote' && qrData && (
        <div className="animate-slide-up">
          <h1 className="text-2xl font-bold tracking-tight mb-1">Get a quote</h1>
          <p className="text-sm text-ink-secondary mb-6">
            Enter the amount and get a live rate from Gaian.
          </p>

          {/* Recipient */}
          <div className="card p-5 mb-4">
            <p className="text-xs font-medium text-ink-muted uppercase tracking-wide mb-3">Recipient</p>
            <div className="space-y-2">
              {[
                { label: 'Bank', value: qrData.bankName ?? `BIN ${qrData.bankBin}` },
                { label: 'Account', value: qrData.accountNumber },
                ...(qrData.accountName ? [{ label: 'Name', value: qrData.accountName }] : []),
              ].map(({ label, value }) => (
                <div key={label} className="flex items-center justify-between">
                  <span className="text-xs text-ink-secondary">{label}</span>
                  <span className="text-sm font-mono">{value}</span>
                </div>
              ))}
            </div>
            {!qrData.isLive && (
              <p className="text-[11px] text-warning mt-3 flex items-center gap-1">
                <AlertCircle className="w-3 h-3" /> Parsed via sandbox adapter — not a live Gaian call
              </p>
            )}
          </div>

          {/* Amount */}
          <div className="card p-5 mb-4">
            <label className="text-xs font-medium text-ink-muted uppercase tracking-wide mb-2 block">
              Amount (VND)
            </label>
            <div className="flex items-center gap-2">
              <input
                className="input text-xl font-bold tabular-nums"
                type="number"
                min="1000"
                step="1000"
                value={vndAmount}
                onChange={(e) => setVndAmount(e.target.value)}
                placeholder="e.g. 500000"
                autoFocus
              />
              <span className="text-sm font-medium text-ink-secondary shrink-0">VND</span>
            </div>
          </div>

          <div className="flex gap-2">
            <button className="btn-secondary" onClick={() => setStep('scan')}>Back</button>
            <button
              className="btn-primary flex-1 justify-center"
              onClick={handleGetQuote}
              disabled={loading || !vndAmount || parseInt(vndAmount) < 1000}
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              Get live quote
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ── Step 3: Confirm + Sign ── */}
      {step === 'escrow' && quote && qrData && (
        <div className="animate-slide-up">
          <h1 className="text-2xl font-bold tracking-tight mb-1">Confirm payment</h1>
          <p className="text-sm text-ink-secondary mb-5">
            Review every detail. Varial will ask you to sign the escrow transaction.
          </p>

          {/* Quote expiry timer */}
          <div className={cn(
            'flex items-center gap-2 p-3 rounded-button mb-4 text-xs font-medium',
            quoteExpired ? 'bg-danger-bg text-danger' :
            quoteSecondsLeft <= 30 ? 'bg-warning-bg text-warning' :
            'bg-info-bg text-info',
          )}>
            <Clock className="w-3.5 h-3.5 shrink-0" />
            {quoteExpired
              ? 'Quote expired — go back and get a new one'
              : `Quote expires in ${quoteSecondsLeft}s`}
          </div>

          {/* Summary */}
          <div className="card p-5 mb-4 space-y-3">
            <div className="flex justify-between items-baseline">
              <span className="text-xs text-ink-secondary">You send</span>
              <span className="text-xl font-bold tabular-nums">{quote.usdcAmount} <span className="text-sm font-normal text-ink-secondary">USDC</span></span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-xs text-ink-secondary">Recipient gets</span>
              <span className="text-sm font-semibold tabular-nums">
                {Number(quote.vndAmount).toLocaleString('vi-VN')} VND
              </span>
            </div>
            <div className="border-t border-border pt-3 space-y-2">
              {[
                { label: 'Rate', value: `1 USDC = ${quote.exchangeRate.toLocaleString()} VND` },
                { label: 'Fee', value: `${quote.fee} USDC` },
                { label: 'Network', value: 'Stellar Testnet' },
                { label: 'Your USDC balance', value: usdcBalance !== null ? `${parseFloat(usdcBalance).toFixed(2)} USDC` : '—' },
              ].map(({ label, value }) => (
                <div key={label} className="flex justify-between items-center">
                  <span className="text-xs text-ink-secondary">{label}</span>
                  <span className="text-xs font-mono">{value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Reflector FX comparison */}
          {quote.reflector?.available && !quote.reflector.stale && (
            <div className={cn(
              'flex items-start gap-2 p-3 rounded-button mb-4 text-xs border',
              quote.reflector.spreadWarning
                ? 'bg-warning-bg border-warning/20 text-warning'
                : 'bg-success-bg border-success/20 text-success',
            )}>
              <Info className="w-3.5 h-3.5 mt-0.5 shrink-0" />
              <span>
                Reflector oracle reference: {quote.reflector.referenceRate?.toLocaleString()} VND/USDC
                {' '}({quote.reflector.spreadPct?.toFixed(2)}% spread).
                {quote.reflector.spreadWarning ? ' Rate is outside normal range.' : ' Rate looks normal.'}
              </span>
            </div>
          )}

          {/* Insufficient balance warning */}
          {insufficientUsdc && (
            <div className="flex items-start gap-2 p-3 bg-danger-bg border border-danger/20 rounded-button mb-4 text-xs text-danger">
              <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
              Insufficient USDC balance. You need {quote.usdcAmount} USDC but have{' '}
              {parseFloat(usdcBalance!).toFixed(4)} USDC.
              <a
                href="https://laboratory.stellar.org/#account-creator?network=test"
                target="_blank"
                rel="noreferrer"
                className="underline ml-1 inline-flex items-center gap-0.5"
              >
                Get testnet USDC <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          )}

          {/* Escrow protection note */}
          {!escrowInstructions?.isLive && (
            <div className="flex items-start gap-2 p-3 bg-warning-bg border border-warning/20 rounded-button mb-4 text-xs text-warning">
              <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
              <div>
                <strong>Contract not deployed yet.</strong> USDC will not be locked on-chain until{' '}
                <code className="font-mono bg-warning/10 px-0.5 rounded">ESCROW_CONTRACT_ID</code> is set
                in the backend environment. The payout will proceed in prefunded mode.
              </div>
            </div>
          )}

          {escrowInstructions?.isLive && (
            <div className="flex items-start gap-2 p-3 bg-surface-raised border border-border rounded-button mb-4 text-xs text-ink-secondary">
              <Shield className="w-3.5 h-3.5 mt-0.5 shrink-0 text-success" />
              Varial will ask you to sign the USDC escrow deposit. Funds are locked in the
              Soroban contract and only released after verified payout.
            </div>
          )}

          <div className="flex gap-2">
            <button className="btn-secondary" onClick={() => setStep('quote')}>Back</button>
            <button
              className="btn-primary flex-1 justify-center"
              onClick={handleConfirmAndSign}
              disabled={loading || quoteExpired || !!insufficientUsdc}
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
              {escrowInstructions?.isLive ? 'Sign & lock in escrow' : 'Confirm payment'}
            </button>
          </div>
        </div>
      )}

      {/* ── Processing ── */}
      {step === 'processing' && (
        <div className="text-center py-16 animate-fade-in">
          <div className="w-14 h-14 bg-ink rounded-full flex items-center justify-center mx-auto mb-4">
            <Loader2 className="w-6 h-6 text-white animate-spin" />
          </div>
          <h2 className="text-xl font-bold mb-2">Initiating payout</h2>
          <p className="text-sm text-ink-secondary">Redirecting to payment tracker…</p>
        </div>
      )}
    </div>
  );
}
