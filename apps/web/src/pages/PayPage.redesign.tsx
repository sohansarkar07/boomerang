/**
 * Pay Page - Polished Fintech Redesign
 * 
 * Multi-step payment flow: Scan QR → Quote → Confirm
 */

import { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  QrCode, ChevronRight, AlertCircle, Clock,
  ArrowRight, Loader2, Info, Shield, Wallet,
  CheckCircle2, ExternalLink, ArrowLeft, Home,
  TrendingUp, Compass, User, Camera, X,
} from 'lucide-react';
import { cn } from '@/lib/cn';
import { useWallet } from '@/lib/wallet-context';
import { signXdr } from '@/lib/wallet';
import { api } from '@/lib/api';
import toast from 'react-hot-toast';
import { Html5Qrcode } from 'html5-qrcode';
import '../styles/institutional-redesign.css';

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

export function PayPageRedesign() {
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
  const [showCamera, setShowCamera] = useState(false);
  const [scanning, setScanning] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const html5QrCodeRef = useRef<Html5Qrcode | null>(null);
  const scannerInitializedRef = useRef(false);

  // Require wallet connection
  if (!wallet.connected || !wallet.publicKey) {
    return (
      <div className="min-h-screen pb-28 lg:pb-10" style={{ background: 'linear-gradient(180deg, #C5E27A 0%, #A9D26A 100%)' }}>
        <div className="max-w-[1280px] mx-auto px-5 md:px-8 py-6 md:py-8">
          <div className="max-w-md mx-auto text-center pt-16">
            <div 
              className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6"
              style={{ background: 'white', boxShadow: '0 10px 40px rgba(0,0,0,0.1)' }}
            >
              <Wallet className="w-10 h-10" style={{ color: '#111' }} />
            </div>
            <h1 className="text-3xl font-bold mb-3" style={{ letterSpacing: '-0.02em', color: '#111' }}>
              Connect Wallet
            </h1>
            <p className="text-sm mb-8" style={{ color: '#7A7F7A' }}>
              Connect your Varial wallet to send payments. Your USDC will be locked in a secure Soroban escrow contract.
            </p>
            <Link 
              to="/dashboard" 
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-[#3FB950] focus:ring-offset-2"
              style={{ background: '#111', color: 'white' }}
            >
              <Wallet className="w-4 h-4" />
              Go to Dashboard
            </Link>
          </div>
        </div>

        {/* Mobile Bottom Navigation */}
        <div 
          className="lg:hidden fixed bottom-0 left-0 right-0 z-50 flex justify-center"
          style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
        >
          <div 
            className="w-full max-w-[480px] h-[72px] rounded-t-[32px] grid grid-cols-4"
            style={{ 
              background: 'white',
              boxShadow: '0 -10px 30px rgba(0,0,0,0.08)'
            }}
          >
            <Link to="/dashboard" className="flex flex-col items-center justify-center" aria-label="Home">
              <Home className="w-5 h-5" style={{ color: '#7A7F7A' }} />
              <span className="text-[10px] mt-1" style={{ color: '#7A7F7A' }}>Home</span>
            </Link>

            <Link to="/analytics" className="flex flex-col items-center justify-center" aria-label="Stats">
              <TrendingUp className="w-5 h-5" style={{ color: '#7A7F7A' }} />
              <span className="text-[10px] mt-1" style={{ color: '#7A7F7A' }}>Stats</span>
            </Link>

            <Link to="/institutional" className="flex flex-col items-center justify-center" aria-label="Explore">
              <Compass className="w-5 h-5" style={{ color: '#7A7F7A' }} />
              <span className="text-[10px] mt-1" style={{ color: '#7A7F7A' }}>Explore</span>
            </Link>

            <Link to="/profile" className="flex flex-col items-center justify-center" aria-label="Profile">
              <User className="w-5 h-5" style={{ color: '#7A7F7A' }} />
              <span className="text-[10px] mt-1" style={{ color: '#7A7F7A' }}>Profile</span>
            </Link>
          </div>
        </div>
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

  // Camera QR scanner functions
  async function startCamera() {
    setShowCamera(true);
    setScanning(true);
    
    try {
      // Wait for DOM to be ready
      await new Promise(resolve => setTimeout(resolve, 100));
      
      if (scannerInitializedRef.current && html5QrCodeRef.current) {
        return; // Already initialized
      }

      const html5QrCode = new Html5Qrcode("qr-reader");
      html5QrCodeRef.current = html5QrCode;
      scannerInitializedRef.current = true;

      await html5QrCode.start(
        { facingMode: "environment" }, // Use back camera
        {
          fps: 10,
          qrbox: { width: 250, height: 250 }
        },
        (decodedText) => {
          // Successfully scanned
          setQrInput(decodedText);
          toast.success('QR code scanned successfully!');
          stopCamera();
        },
        (errorMessage) => {
          // Scan error (usually just "No QR code found")
          // Don't show errors for each frame
        }
      );
    } catch (err) {
      console.error('Camera error:', err);
      toast.error('Could not access camera. Please check permissions.');
      setShowCamera(false);
      setScanning(false);
    }
  }

  async function stopCamera() {
    if (html5QrCodeRef.current && scannerInitializedRef.current) {
      try {
        await html5QrCodeRef.current.stop();
        html5QrCodeRef.current.clear();
      } catch (err) {
        console.error('Error stopping camera:', err);
      }
      html5QrCodeRef.current = null;
      scannerInitializedRef.current = false;
    }
    setShowCamera(false);
    setScanning(false);
  }

  // Cleanup camera on unmount
  useEffect(() => {
    return () => {
      if (html5QrCodeRef.current && scannerInitializedRef.current) {
        html5QrCodeRef.current.stop().catch(() => {});
      }
    };
  }, []);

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
      console.log('[PayPage] Fetching escrow instructions for payment:', pid);
      const instrRes = await api.getEscrowInstructions(pid);
      console.log('[PayPage] Escrow instructions response:', instrRes);
      
      if (!instrRes.success) {
        const errorMsg = (instrRes as { success: false; error: { message: string } }).error?.message ?? 'Failed to build escrow transaction.';
        console.error('[PayPage] Escrow instructions failed:', errorMsg);
        toast.error(errorMsg);
        return;
      }

      const instr = (instrRes as { success: true; data: EscrowInstructions }).data;
      console.log('[PayPage] Escrow instructions:', instr);
      setEscrowInstructions(instr);

      // 3. If contract is deployed, ask user to sign the escrow deposit transaction
      if (instr.isLive && instr.unsignedXdr) {
        toast('Varial will open — sign the escrow deposit transaction.', { duration: 4000 });
        const signedXdr = await signXdr(instr.unsignedXdr, wallet.publicKey);

        // 4. Confirm the signed escrow on the backend
        const confirmRes = await api.confirmEscrow(pid, {
          stellarTxHash: signedXdr,
        });

        if (!confirmRes.success) {
          toast.error((confirmRes as { success: false; error: { message: string } }).error?.message ?? 'Escrow confirmation failed.');
          return;
        }
      } else {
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
    <div className="min-h-screen pb-28 lg:pb-10" style={{ background: 'linear-gradient(180deg, #C5E27A 0%, #A9D26A 100%)' }}>
      
      {/* Main Content */}
      <div className="max-w-[1280px] mx-auto px-5 md:px-8 py-6 md:py-8">
        <div className="max-w-lg mx-auto">
          
          {/* Header */}
          <div className="mb-6 md:mb-8">
            <p className="text-[11px] font-semibold uppercase tracking-wider mb-2" style={{ color: '#7A7F7A' }}>
              SEND PAYMENT
            </p>
            <h1 className="text-3xl md:text-5xl font-bold" style={{ letterSpacing: '-0.02em', color: '#111' }}>
              VietQR Pay
            </h1>
          </div>

          {/* Step breadcrumb */}
          <div className="flex items-center gap-2 text-xs mb-6" style={{ color: '#7A7F7A' }}>
            {(['scan', 'quote', 'escrow'] as Step[]).map((s, i, arr) => (
              <span key={s} className="flex items-center gap-2">
                <span 
                  className={cn(
                    'capitalize font-semibold',
                    step === s ? 'text-[#111]' :
                    (['scan', 'quote', 'escrow'].indexOf(step) > i) ? 'text-[#4A5F4A]' : ''
                  )}
                >
                  {s === 'scan' ? 'Scan QR' : s === 'quote' ? 'Quote' : 'Confirm'}
                </span>
                {i < arr.length - 1 && <ChevronRight className="w-3 h-3" />}
              </span>
            ))}
          </div>

          {/* ── Step 1: Scan QR ── */}
          {step === 'scan' && (
            <div>
              <div 
                className="rounded-[28px] p-6 md:p-8 mb-6"
                style={{ background: 'white' }}
              >
                <label className="text-[11px] font-semibold uppercase tracking-wider mb-3 block" style={{ color: '#7A7F7A' }}>
                  VietQR String
                </label>
                <textarea
                  className="w-full min-h-[120px] resize-none font-mono text-xs p-4 rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#3FB950]"
                  placeholder="Paste VietQR / EMVCo QR string here…"
                  value={qrInput}
                  onChange={(e) => setQrInput(e.target.value)}
                  style={{ background: '#F3F5EF', border: '1px solid rgba(0,0,0,0.06)', color: '#111' }}
                  autoFocus
                />
                <p className="text-[11px] mt-3" style={{ color: '#7A7F7A' }}>
                  The QR string is parsed server-side by the Gaian API. No bank data is stored on-chain.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
                <button
                  className="flex items-center justify-center gap-2 px-6 py-4 rounded-full font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-[#3FB950] focus:ring-offset-2 disabled:opacity-50"
                  onClick={startCamera}
                  disabled={loading || scanning}
                  style={{ background: 'linear-gradient(135deg, #0B1F12 0%, #1F6B3A 100%)', color: 'white' }}
                >
                  <Camera className="w-5 h-5" />
                  Scan with Camera
                </button>

                <button
                  className="flex items-center justify-center gap-2 px-6 py-4 rounded-full font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-[#3FB950] focus:ring-offset-2 disabled:opacity-50"
                  onClick={handleParseQR}
                  disabled={loading || !qrInput.trim()}
                  style={{ background: '#111', color: 'white' }}
                >
                  {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <QrCode className="w-5 h-5" />}
                  Parse QR String
                </button>
              </div>
            </div>
          )}

          {/* ── Step 2: Quote ── */}
          {step === 'quote' && qrData && (
            <div>
              {/* Recipient */}
              <div 
                className="rounded-[28px] p-6 md:p-8 mb-4"
                style={{ background: 'white' }}
              >
                <p className="text-[11px] font-semibold uppercase tracking-wider mb-4" style={{ color: '#7A7F7A' }}>
                  Recipient
                </p>
                <div className="space-y-3">
                  {[
                    { label: 'Bank', value: qrData.bankName ?? `BIN ${qrData.bankBin}` },
                    { label: 'Account', value: qrData.accountNumber },
                    ...(qrData.accountName ? [{ label: 'Name', value: qrData.accountName }] : []),
                  ].map(({ label, value }) => (
                    <div key={label} className="flex items-center justify-between">
                      <span className="text-xs" style={{ color: '#7A7F7A' }}>{label}</span>
                      <span className="text-sm font-semibold font-mono" style={{ color: '#111' }}>{value}</span>
                    </div>
                  ))}
                </div>
                {!qrData.isLive && (
                  <div className="mt-4 pt-4 flex items-center gap-2 text-xs" style={{ borderTop: '1px solid rgba(0,0,0,0.06)', color: '#FF9500' }}>
                    <AlertCircle className="w-4 h-4" />
                    <span>Sandbox mode — not a live Gaian call</span>
                  </div>
                )}
              </div>

              {/* Amount */}
              <div 
                className="rounded-[28px] p-6 md:p-8 mb-6"
                style={{ background: 'white' }}
              >
                <label className="text-[11px] font-semibold uppercase tracking-wider mb-3 block" style={{ color: '#7A7F7A' }}>
                  Amount (VND)
                </label>
                <div className="flex items-center gap-3">
                  <input
                    className="flex-1 text-2xl font-bold tabular-nums p-4 rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#3FB950]"
                    type="number"
                    min="1000"
                    step="1000"
                    value={vndAmount}
                    onChange={(e) => setVndAmount(e.target.value)}
                    placeholder="500000"
                    style={{ background: '#F3F5EF', border: '1px solid rgba(0,0,0,0.06)', color: '#111' }}
                    autoFocus
                  />
                  <span className="text-lg font-semibold shrink-0" style={{ color: '#7A7F7A' }}>VND</span>
                </div>
              </div>

              <div className="flex gap-3">
                <button 
                  className="px-6 py-4 rounded-full font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-[#3FB950] focus:ring-offset-2"
                  onClick={() => setStep('scan')}
                  style={{ background: 'white', color: '#111' }}
                >
                  Back
                </button>
                <button
                  className="flex-1 flex items-center justify-center gap-2 px-6 py-4 rounded-full font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-[#3FB950] focus:ring-offset-2 disabled:opacity-50"
                  onClick={handleGetQuote}
                  disabled={loading || !vndAmount || parseInt(vndAmount) < 1000}
                  style={{ background: '#111', color: 'white' }}
                >
                  {loading && <Loader2 className="w-5 h-5 animate-spin" />}
                  Get Live Quote
                  <ArrowRight className="w-5 h-5" />
                </button>
              </div>
            </div>
          )}

          {/* ── Step 3: Confirm + Sign ── */}
          {step === 'escrow' && quote && qrData && (
            <div>
              {/* Quote expiry timer */}
              <div 
                className={cn(
                  'flex items-center gap-2 p-4 rounded-[20px] mb-4 text-sm font-semibold',
                )}
                style={{ 
                  background: quoteExpired ? '#FEE5E5' : quoteSecondsLeft <= 30 ? '#FFF4E5' : 'white',
                  color: quoteExpired ? '#E5484D' : quoteSecondsLeft <= 30 ? '#FF9500' : '#3FB950'
                }}
              >
                <Clock className="w-5 h-5 shrink-0" />
                {quoteExpired
                  ? 'Quote expired — go back and get a new one'
                  : `Quote expires in ${quoteSecondsLeft}s`}
              </div>

              {/* Summary */}
              <div 
                className="rounded-[28px] p-6 md:p-8 mb-4"
                style={{ background: 'linear-gradient(135deg, #0B1F12 0%, #1F6B3A 100%)', color: 'white' }}
              >
                <div className="flex justify-between items-baseline mb-6">
                  <span className="text-xs uppercase tracking-wider" style={{ color: 'rgba(255,255,255,0.6)' }}>You Send</span>
                  <div className="text-right">
                    <div className="text-3xl md:text-4xl font-bold tabular-nums">{quote.usdcAmount}</div>
                    <div className="text-sm mt-1" style={{ color: 'rgba(255,255,255,0.7)' }}>USDC</div>
                  </div>
                </div>
                <div className="flex justify-between items-center pb-4" style={{ borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                  <span className="text-xs uppercase tracking-wider" style={{ color: 'rgba(255,255,255,0.6)' }}>Recipient Gets</span>
                  <span className="text-lg font-bold tabular-nums">
                    {Number(quote.vndAmount).toLocaleString('vi-VN')} VND
                  </span>
                </div>
                <div className="space-y-2.5 mt-4">
                  {[
                    { label: 'Rate', value: `1 USDC = ${quote.exchangeRate.toLocaleString()} VND` },
                    { label: 'Fee', value: `${quote.fee} USDC` },
                    { label: 'Network', value: 'Stellar Testnet' },
                    { label: 'Your Balance', value: usdcBalance !== null ? `${parseFloat(usdcBalance).toFixed(2)} USDC` : '—' },
                  ].map(({ label, value }) => (
                    <div key={label} className="flex justify-between items-center">
                      <span className="text-xs" style={{ color: 'rgba(255,255,255,0.6)' }}>{label}</span>
                      <span className="text-xs font-mono font-semibold">{value}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Reflector FX comparison */}
              {quote.reflector?.available && !quote.reflector.stale && (
                <div 
                  className={cn('flex items-start gap-2 p-4 rounded-[20px] mb-4 text-xs')}
                  style={{ 
                    background: quote.reflector.spreadWarning ? '#FFF4E5' : '#E6F7EB',
                    color: quote.reflector.spreadWarning ? '#FF9500' : '#3FB950',
                    border: `1px solid ${quote.reflector.spreadWarning ? 'rgba(255,149,0,0.3)' : 'rgba(63,185,80,0.3)'}`
                  }}
                >
                  <Info className="w-4 h-4 mt-0.5 shrink-0" />
                  <span>
                    Reflector oracle reference: {quote.reflector.referenceRate?.toLocaleString()} VND/USDC
                    {' '}({quote.reflector.spreadPct?.toFixed(2)}% spread).
                    {quote.reflector.spreadWarning ? ' Rate is outside normal range.' : ' Rate looks normal.'}
                  </span>
                </div>
              )}

              {/* Insufficient balance warning */}
              {insufficientUsdc && (
                <div className="flex items-start gap-2 p-4 rounded-[20px] mb-4 text-xs" style={{ background: '#FEE5E5', color: '#E5484D', border: '1px solid rgba(229,72,77,0.3)' }}>
                  <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                  <div>
                    Insufficient USDC balance. You need {quote.usdcAmount} USDC but have{' '}
                    {parseFloat(usdcBalance!).toFixed(4)} USDC.
                    <a
                      href="https://laboratory.stellar.org/#account-creator?network=test"
                      target="_blank"
                      rel="noreferrer"
                      className="underline ml-1 inline-flex items-center gap-1 font-semibold"
                    >
                      Get testnet USDC <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              )}

              {/* Escrow protection note */}
              {!escrowInstructions?.isLive && (
                <div className="flex items-start gap-2 p-4 rounded-[20px] mb-4 text-xs" style={{ background: '#FFF4E5', color: '#FF9500', border: '1px solid rgba(255,149,0,0.3)' }}>
                  <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                  <div>
                    <strong>Contract not deployed yet.</strong> USDC will not be locked on-chain until{' '}
                    <code className="font-mono bg-black/10 px-1 rounded">ESCROW_CONTRACT_ID</code> is set
                    in the backend environment. The payout will proceed in prefunded mode.
                  </div>
                </div>
              )}

              {escrowInstructions?.isLive && (
                <div className="flex items-start gap-2 p-4 rounded-[20px] mb-6 text-xs" style={{ background: 'white', color: '#7A7F7A' }}>
                  <Shield className="w-4 h-4 mt-0.5 shrink-0" style={{ color: '#3FB950' }} />
                  Varial will ask you to sign the USDC escrow deposit. Funds are locked in the
                  Soroban contract and only released after verified payout.
                </div>
              )}

              <div className="flex gap-3">
                <button 
                  className="px-6 py-4 rounded-full font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-[#3FB950] focus:ring-offset-2"
                  onClick={() => setStep('quote')}
                  style={{ background: 'white', color: '#111' }}
                >
                  Back
                </button>
                <button
                  className="flex-1 flex items-center justify-center gap-2 px-6 py-4 rounded-full font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-[#3FB950] focus:ring-offset-2 disabled:opacity-50"
                  onClick={handleConfirmAndSign}
                  disabled={loading || quoteExpired || !!insufficientUsdc}
                  style={{ background: '#111', color: 'white' }}
                >
                  {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <CheckCircle2 className="w-5 h-5" />}
                  {escrowInstructions?.isLive ? 'Sign & Lock in Escrow' : 'Confirm Payment'}
                </button>
              </div>
            </div>
          )}

          {/* ── Processing ── */}
          {step === 'processing' && (
            <div className="text-center py-16">
              <div 
                className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6"
                style={{ background: '#111' }}
              >
                <Loader2 className="w-10 h-10 text-white animate-spin" />
              </div>
              <h2 className="text-2xl font-bold mb-2" style={{ color: '#111' }}>Initiating Payout</h2>
              <p className="text-sm" style={{ color: '#7A7F7A' }}>Redirecting to payment tracker…</p>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Bottom Navigation */}
      <div 
        className="lg:hidden fixed bottom-0 left-0 right-0 z-50 flex justify-center"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div 
          className="w-full max-w-[480px] h-[72px] rounded-t-[32px] grid grid-cols-4"
          style={{ 
            background: 'white',
            boxShadow: '0 -10px 30px rgba(0,0,0,0.08)'
          }}
        >
          <Link to="/dashboard" className="flex flex-col items-center justify-center" aria-label="Home">
            <Home className="w-5 h-5" style={{ color: '#7A7F7A' }} />
            <span className="text-[10px] mt-1" style={{ color: '#7A7F7A' }}>Home</span>
          </Link>

          <Link to="/analytics" className="flex flex-col items-center justify-center" aria-label="Stats">
            <TrendingUp className="w-5 h-5" style={{ color: '#7A7F7A' }} />
            <span className="text-[10px] mt-1" style={{ color: '#7A7F7A' }}>Stats</span>
          </Link>

          <Link to="/institutional" className="flex flex-col items-center justify-center" aria-label="Explore">
            <Compass className="w-5 h-5" style={{ color: '#7A7F7A' }} />
            <span className="text-[10px] mt-1" style={{ color: '#7A7F7A' }}>Explore</span>
          </Link>

          <Link to="/profile" className="flex flex-col items-center justify-center" aria-label="Profile">
            <User className="w-5 h-5" style={{ color: '#7A7F7A' }} />
            <span className="text-[10px] mt-1" style={{ color: '#7A7F7A' }}>Profile</span>
          </Link>
        </div>
      </div>

      {/* Camera Scanner Modal */}
      {showCamera && (
        <div 
          className="fixed inset-0 z-[100] flex items-center justify-center p-4"
          style={{ background: 'rgba(0,0,0,0.9)' }}
        >
          <div className="w-full max-w-md">
            {/* Header */}
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-bold text-white mb-1">Scan QR Code</h3>
                <p className="text-sm text-gray-400">Position the QR code within the frame</p>
              </div>
              <button
                onClick={stopCamera}
                className="w-10 h-10 rounded-full flex items-center justify-center transition-all hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-white"
                aria-label="Close"
              >
                <X className="w-6 h-6 text-white" />
              </button>
            </div>

            {/* Scanner Container */}
            <div 
              className="rounded-2xl overflow-hidden"
              style={{ background: '#000' }}
            >
              <div id="qr-reader" style={{ width: '100%' }}></div>
            </div>

            {/* Instructions */}
            <div className="mt-4 p-4 rounded-xl" style={{ background: 'rgba(255,255,255,0.1)' }}>
              <div className="flex items-start gap-3">
                <Info className="w-5 h-5 text-white shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm text-white mb-2">
                    <strong>Tips for better scanning:</strong>
                  </p>
                  <ul className="text-xs text-gray-300 space-y-1">
                    <li>• Hold your device steady</li>
                    <li>• Ensure good lighting</li>
                    <li>• Keep the QR code within the frame</li>
                    <li>• Avoid glare and shadows</li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Manual Entry Button */}
            <button
              onClick={stopCamera}
              className="w-full mt-4 px-6 py-3 rounded-full font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-white"
              style={{ background: 'rgba(255,255,255,0.1)', color: 'white' }}
            >
              Enter Code Manually
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
