/**
 * Payment Detail Page - Polished Fintech Redesign
 * 
 * Individual payment tracking with timeline and recovery actions
 */

import { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  CheckCircle2, XCircle, AlertTriangle, Clock, Shield,
  RefreshCw, FileText, ArrowRight, Loader2, Info,
  ExternalLink, Home, TrendingUp, Compass, User,
} from 'lucide-react';
import { cn } from '@/lib/cn';
import { useWallet } from '@/lib/wallet-context';
import { signXdr } from '@/lib/wallet';
import { api } from '@/lib/api';
import toast from 'react-hot-toast';
import '../styles/institutional-redesign.css';

interface Payment {
  id: string;
  state: string;
  payerWalletAddress: string;
  recipientBankBin: string;
  recipientAccountNumber: string;
  vndAmount: string;
  usdcAmount: string;
  exchangeRate: string;
  fee: string;
  providerOrderId?: string;
  escrowTransactionHash?: string;
  finalTransactionHash?: string;
  stellarEvidenceTxHash?: string;
  recoveryCategory?: string;
  recoveryFailureReason?: string;
  recoveryExplanation?: string;
  recoveryRetryPermitted?: boolean;
  recoveryRefundPermitted?: boolean;
  isSimulated: boolean;
  createdAt: string;
  updatedAt: string;
  timeline: TimelineEvent[];
}

interface TimelineEvent {
  id: string;
  eventType: string;
  source: string;
  relatedId?: string;
  verificationStatus: string;
  metadata: Record<string, unknown>;
  simulated: boolean;
  createdAt: string;
}

const STATE_UI: Record<string, {
  label: string;
  icon: typeof Shield;
  color: string;
  bg: string;
  description: string;
}> = {
  COMPLETED: {
    label: 'Completed', icon: CheckCircle2, color: '#3FB950',
    bg: '#E6F7EB', description: 'Payout verified and escrow released.',
  },
  REFUNDED: {
    label: 'Refunded', icon: CheckCircle2, color: '#3FB950',
    bg: '#E6F7EB', description: 'USDC returned to your wallet.',
  },
  PAYOUT_PROCESSING: {
    label: 'Processing', icon: Clock, color: '#FF9500',
    bg: '#FFF4E5', description: 'Provider is processing the payout. Funds are protected.',
  },
  PAYOUT_UNKNOWN: {
    label: 'Unknown outcome', icon: AlertTriangle, color: '#E5484D',
    bg: '#FEE5E5', description: 'Provider returned an inconclusive status. Funds are locked for investigation.',
  },
  PAYOUT_FAILED: {
    label: 'Payout failed', icon: XCircle, color: '#E5484D',
    bg: '#FEE5E5', description: 'Payout failed with verified evidence.',
  },
  REFUND_AVAILABLE: {
    label: 'Refund available', icon: ArrowRight, color: '#3FB950',
    bg: '#E6F7EB', description: 'Verified failure — you can reclaim your USDC now.',
  },
  UNDER_REVIEW: {
    label: 'Under review', icon: AlertTriangle, color: '#FF9500',
    bg: '#FFF4E5', description: 'Conflicting evidence. Manual investigation in progress.',
  },
  ESCROWED: {
    label: 'Escrowed', icon: Shield, color: '#FF9500',
    bg: '#FFF4E5', description: 'USDC locked. Initiating payout.',
  },
  RETRY_PENDING: {
    label: 'Retrying', icon: RefreshCw, color: '#FF9500',
    bg: '#FFF4E5', description: 'Retry in progress.',
  },
};

const EVENT_LABELS: Record<string, string> = {
  PAYMENT_CREATED: 'Payment created',
  QR_PARSED: 'QR parsed',
  QUOTE_RECEIVED: 'Quote received',
  QUOTE_ACCEPTED: 'Quote accepted',
  QUOTE_EXPIRED: 'Quote expired',
  ESCROW_SUBMITTED: 'Escrow submitted',
  ESCROW_CONFIRMED: 'Escrow confirmed on Stellar',
  PAYOUT_INITIATED: 'Payout initiated',
  PROVIDER_STATUS_UPDATE: 'Provider status update',
  VERIFICATION_ATTEMPT: 'Verification attempt',
  RECOVERY_CLASSIFIED: 'Recovery classified',
  RETRY_INITIATED: 'Retry initiated',
  RETRY_RESOLVED: 'Retry resolved',
  REFUND_REQUESTED: 'Refund requested',
  REFUND_CONFIRMED: 'Refund confirmed on Stellar',
  ESCROW_RELEASED: 'Escrow released',
  REVIEW_FLAGGED: 'Flagged for manual review',
  EVIDENCE_ANCHORED: 'Evidence anchored on Stellar',
};

export function PaymentDetailPageRedesign() {
  const { id } = useParams<{ id: string }>();
  const { wallet } = useWallet();
  const [payment, setPayment] = useState<Payment | null>(null);
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);
  const [refunding, setRefunding] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    try {
      const res = await api.getPayment(id);
      if (res.success) setPayment((res as { success: true; data: Payment }).data);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  // Auto-refresh while payout is in-flight
  useEffect(() => {
    if (!payment) return;
    const inFlight = ['ESCROWED', 'PAYOUT_PROCESSING', 'PAYOUT_UNKNOWN'].includes(payment.state);
    if (!inFlight) return;
    const interval = setInterval(load, 10_000);
    return () => clearInterval(interval);
  }, [payment?.state, load]);

  async function checkStatus() {
    if (!id) return;
    setChecking(true);
    try {
      const res = await api.checkStatus(id);
      if (res.success) {
        const d = (res as { success: true; data: { statusLabel: string; newState: string } }).data;
        toast.success(`Provider status: ${d.statusLabel}`);
        await load();
      } else {
        toast.error((res as { success: false; error: { message: string } }).error?.message ?? 'Check failed.');
      }
    } catch {
      toast.error('Could not reach backend.');
    } finally {
      setChecking(false);
    }
  }

  async function requestRefund() {
    if (!id || !payment || !wallet.publicKey) return;
    setRefunding(true);

    try {
      const instrRes = await api.getEscrowInstructions(id, 'refund');
      if (!instrRes.success) {
        toast.error('Could not build refund transaction.');
        setRefunding(false);
        return;
      }

      const instr = (instrRes as { success: true; data: { unsignedXdr: string; isLive: boolean } }).data;
      let refundTxHash: string;

      if (instr.isLive && instr.unsignedXdr) {
        toast('Varial will open — sign the refund transaction.', { duration: 4000 });
        const signedXdr = await signXdr(instr.unsignedXdr, wallet.publicKey);

        const refundRes = await api.refund(id, signedXdr);
        if (!refundRes.success) {
          toast.error((refundRes as { success: false; error: { message: string } }).error?.message ?? 'Refund failed.');
          setRefunding(false);
          return;
        }
        refundTxHash = (refundRes as { success: true; data: { txHash?: string } }).data?.txHash ?? signedXdr;
      } else {
        const refundRes = await api.refund(id, `prefunded_refund_${Date.now()}`);
        if (!refundRes.success) {
          toast.error((refundRes as { success: false; error: { message: string } }).error?.message ?? 'Refund failed.');
          setRefunding(false);
          return;
        }
        refundTxHash = 'prefunded_mode';
        toast.success('Refund processed. Funds will be returned via prefunded flow.');
      }

      await load();
      if (refundTxHash && refundTxHash !== 'prefunded_mode') {
        toast.success('Refund confirmed on Stellar.');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('rejected') || msg.includes('denied')) {
        toast.error('Refund signing cancelled.');
      } else {
        toast.error(msg);
      }
    } finally {
      setRefunding(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen pb-28 lg:pb-10" style={{ background: 'linear-gradient(180deg, #C5E27A 0%, #A9D26A 100%)' }}>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-8 h-8 animate-spin" style={{ color: '#111' }} />
        </div>
      </div>
    );
  }

  if (!payment) {
    return (
      <div className="min-h-screen pb-28 lg:pb-10" style={{ background: 'linear-gradient(180deg, #C5E27A 0%, #A9D26A 100%)' }}>
        <div className="max-w-2xl mx-auto px-6 py-8 text-center">
          <p className="text-sm mb-4" style={{ color: '#7A7F7A' }}>Payment not found.</p>
          <Link 
            to="/dashboard" 
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full font-semibold transition-all"
            style={{ background: 'white', color: '#111' }}
          >
            ← Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const stateUi = STATE_UI[payment.state] ?? {
    label: payment.state, icon: Shield, color: '#7A7F7A',
    bg: 'white', description: '',
  };
  const StateIcon = stateUi.icon;

  const horizonTxUrl = (hash: string) =>
    `https://stellar.expert/explorer/testnet/tx/${hash}`;

  return (
    <div className="min-h-screen pb-28 lg:pb-10" style={{ background: 'linear-gradient(180deg, #C5E27A 0%, #A9D26A 100%)' }}>
      
      {/* Main Content */}
      <div className="max-w-[1280px] mx-auto px-5 md:px-8 py-6 md:py-8">
        <div className="max-w-2xl mx-auto">
          
          {/* Header */}
          <div className="mb-6 md:mb-8">
            <p className="text-[11px] font-semibold uppercase tracking-wider mb-2" style={{ color: '#7A7F7A' }}>
              PAYMENT DETAILS
            </p>
            <h1 className="text-3xl md:text-5xl font-bold mb-2" style={{ letterSpacing: '-0.02em', color: '#111' }}>
              Payment Tracker
            </h1>
            <p className="text-xs font-mono break-all" style={{ color: '#4A5F4A' }}>{payment.id}</p>
            {payment.isSimulated && (
              <div className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[10px] font-semibold mt-2" style={{ background: '#FFF4E5', color: '#FF9500' }}>
                ⚠ Simulated
              </div>
            )}
          </div>

          {/* Status card */}
          <div 
            className="rounded-[28px] p-6 md:p-8 mb-4"
            style={{ background: stateUi.bg, border: `2px solid ${stateUi.color}20` }}
          >
            <div className="flex items-center gap-4 mb-4">
              <div 
                className="w-14 h-14 rounded-full flex items-center justify-center shrink-0"
                style={{ background: 'white' }}
              >
                <StateIcon className="w-7 h-7" style={{ color: stateUi.color }} />
              </div>
              <div>
                <p className="text-xl font-bold" style={{ color: stateUi.color }}>{stateUi.label}</p>
                <p className="text-sm mt-1" style={{ color: '#7A7F7A' }}>{stateUi.description}</p>
              </div>
            </div>

            {/* Recovery explanation */}
            {payment.recoveryExplanation && (
              <div className="mt-4 pt-4 flex items-start gap-2 text-sm" style={{ borderTop: '1px solid rgba(0,0,0,0.1)', color: '#7A7F7A' }}>
                <Info className="w-4 h-4 mt-0.5 shrink-0" />
                <p>{payment.recoveryExplanation}</p>
              </div>
            )}

            {/* PAYOUT_UNKNOWN — explicit no-action message */}
            {payment.state === 'PAYOUT_UNKNOWN' && (
              <div className="mt-4 p-4 rounded-[20px]" style={{ background: '#FEE5E5' }}>
                <p className="text-sm font-semibold mb-1" style={{ color: '#E5484D' }}>
                  Funds are locked. No automatic action will be taken.
                </p>
                <p className="text-xs" style={{ color: '#7A7F7A' }}>
                  The original provider order is being monitored. A retry or refund is not permitted
                  until the outcome is confirmed.
                </p>
              </div>
            )}

            {/* Actions */}
            <div className="flex flex-wrap gap-3 mt-6">
              {['PAYOUT_PROCESSING', 'ESCROWED', 'PAYOUT_UNKNOWN'].includes(payment.state) && (
                <button
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-[#3FB950] focus:ring-offset-2"
                  onClick={checkStatus}
                  disabled={checking}
                  style={{ background: 'white', color: '#111' }}
                >
                  {checking ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                  Check Status
                </button>
              )}

              {payment.state === 'REFUND_AVAILABLE' && (
                <button
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-[#3FB950] focus:ring-offset-2"
                  onClick={requestRefund}
                  disabled={refunding}
                  style={{ background: '#111', color: 'white' }}
                >
                  {refunding ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowRight className="w-4 h-4" />}
                  Claim Refund
                </button>
              )}

              <Link
                to={`/payments/${payment.id}/passport`}
                className="ml-auto inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-[#3FB950] focus:ring-offset-2"
                style={{ background: 'white', color: '#111' }}
              >
                <FileText className="w-4 h-4" />
                Recovery Passport
              </Link>
            </div>
          </div>

          {/* Payment details */}
          <div 
            className="rounded-[28px] p-6 md:p-8 mb-4"
            style={{ background: 'white' }}
          >
            <p className="text-[11px] font-semibold uppercase tracking-wider mb-4" style={{ color: '#7A7F7A' }}>
              Payment Details
            </p>
            <div className="space-y-3">
              {[
                { label: 'Recipient bank BIN', value: payment.recipientBankBin },
                { label: 'Account (last 4)', value: `···${payment.recipientAccountNumber.slice(-4)}` },
                { label: 'VND amount', value: `${Number(payment.vndAmount).toLocaleString('vi-VN')} VND` },
                { label: 'USDC sent', value: `${payment.usdcAmount} USDC` },
                { label: 'Exchange rate', value: `${Number(payment.exchangeRate).toLocaleString()} VND/USDC` },
                { label: 'Fee', value: `${payment.fee} USDC` },
              ].map(({ label, value }) => (
                <div key={label} className="flex items-center justify-between">
                  <span className="text-sm" style={{ color: '#7A7F7A' }}>{label}</span>
                  <span className="text-sm font-mono font-semibold" style={{ color: '#111' }}>{value}</span>
                </div>
              ))}

              {payment.providerOrderId && (
                <div className="flex items-center justify-between pt-3" style={{ borderTop: '1px solid rgba(0,0,0,0.06)' }}>
                  <span className="text-sm" style={{ color: '#7A7F7A' }}>Provider order ID</span>
                  <span className="text-xs font-mono" style={{ color: '#111' }}>{payment.providerOrderId}</span>
                </div>
              )}

              {payment.escrowTransactionHash && (
                <div className="flex items-center justify-between">
                  <span className="text-sm" style={{ color: '#7A7F7A' }}>Escrow tx</span>
                  <a
                    href={horizonTxUrl(payment.escrowTransactionHash)}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-mono inline-flex items-center gap-1 hover:underline"
                    style={{ color: '#3FB950' }}
                  >
                    {payment.escrowTransactionHash.slice(0, 12)}…
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              )}

              {payment.finalTransactionHash && !payment.finalTransactionHash.startsWith('prefunded_') && (
                <div className="flex items-center justify-between">
                  <span className="text-sm" style={{ color: '#7A7F7A' }}>Settlement tx</span>
                  <a
                    href={horizonTxUrl(payment.finalTransactionHash)}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-mono inline-flex items-center gap-1 hover:underline"
                    style={{ color: '#3FB950' }}
                  >
                    {payment.finalTransactionHash.slice(0, 12)}…
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              )}

              {payment.stellarEvidenceTxHash && (
                <div className="flex items-center justify-between">
                  <span className="text-sm" style={{ color: '#7A7F7A' }}>Evidence anchor</span>
                  <a
                    href={horizonTxUrl(payment.stellarEvidenceTxHash)}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-mono inline-flex items-center gap-1 hover:underline"
                    style={{ color: '#3FB950' }}
                  >
                    {payment.stellarEvidenceTxHash.slice(0, 12)}…
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              )}
            </div>
          </div>

          {/* Timeline */}
          <div 
            className="rounded-[28px] p-6 md:p-8"
            style={{ background: 'white' }}
          >
            <div className="flex items-center justify-between mb-6">
              <p className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: '#7A7F7A' }}>
                Payment Timeline
              </p>
              {['PAYOUT_PROCESSING', 'PAYOUT_UNKNOWN', 'ESCROWED'].includes(payment.state) && (
                <span className="flex items-center gap-1.5 text-[11px]" style={{ color: '#FF9500' }}>
                  <div className="w-2 h-2 rounded-full animate-pulse" style={{ background: '#FF9500' }} />
                  Live — refreshing every 10s
                </span>
              )}
            </div>

            {payment.timeline.length === 0 ? (
              <p className="text-sm text-center py-8" style={{ color: '#7A7F7A' }}>No events yet.</p>
            ) : (
              <div className="relative">
                <div className="absolute left-4 top-0 bottom-0 w-0.5" style={{ background: 'rgba(0,0,0,0.06)' }} />
                <div className="space-y-6">
                  {payment.timeline.map((event) => {
                    const isVerified = event.verificationStatus === 'verified';
                    const statusCode = (event.metadata as { statusCode?: number }).statusCode;
                    const statusLabel = (event.metadata as { statusLabel?: string }).statusLabel;
                    const reasonCode = (event.metadata as { reasonCode?: string }).reasonCode;

                    return (
                      <div key={event.id} className="flex items-start gap-4 pl-10 relative">
                        <div
                          className={cn(
                            'absolute left-0 top-0.5 w-8 h-8 rounded-full border-2 flex items-center justify-center shrink-0',
                          )}
                          style={{ 
                            background: isVerified ? '#E6F7EB' : 'white',
                            borderColor: isVerified ? '#3FB950' : 'rgba(0,0,0,0.1)'
                          }}
                        >
                          <div
                            className="w-2.5 h-2.5 rounded-full"
                            style={{ background: isVerified ? '#3FB950' : '#7A7F7A' }}
                          />
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-sm font-semibold" style={{ color: '#111' }}>
                              {EVENT_LABELS[event.eventType] ?? event.eventType}
                            </p>
                            <div className="flex items-center gap-2 shrink-0">
                              {event.simulated && (
                                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full" style={{ background: '#FFF4E5', color: '#FF9500' }}>
                                  SIM
                                </span>
                              )}
                              {isVerified && (
                                <span className="text-[10px] font-semibold" style={{ color: '#3FB950' }}>verified</span>
                              )}
                            </div>
                          </div>

                          <p className="text-xs mt-1" style={{ color: '#7A7F7A' }}>
                            {new Date(event.createdAt).toLocaleString()} · {event.source}
                          </p>

                          {/* Provider status detail */}
                          {statusCode !== undefined && (
                            <p className="text-xs font-mono mt-1" style={{ color: '#4A5F4A' }}>
                              Status: {statusCode} ({statusLabel ?? 'unknown'})
                              {reasonCode ? ` · ${reasonCode}` : ''}
                            </p>
                          )}

                          {event.relatedId && !event.relatedId.startsWith('prefunded_') && (
                            <p className="text-xs font-mono truncate mt-1" style={{ color: '#7A7F7A' }}>
                              {event.relatedId.length > 60
                                ? `${event.relatedId.slice(0, 60)}…`
                                : event.relatedId}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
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
