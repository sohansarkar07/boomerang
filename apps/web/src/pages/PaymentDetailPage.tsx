import { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  CheckCircle2, XCircle, AlertTriangle, Clock, Shield,
  RefreshCw, FileText, ArrowRight, Loader2, Info,
  ExternalLink,
} from 'lucide-react';
import { cn } from '@/lib/cn';
import { useWallet } from '@/lib/wallet-context';
import { signXdr } from '@/lib/wallet';
import { api } from '@/lib/api';
import toast from 'react-hot-toast';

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
  borderColor: string;
  description: string;
}> = {
  COMPLETED: {
    label: 'Completed', icon: CheckCircle2, color: 'text-success',
    bg: 'bg-success-bg', borderColor: 'border-success/20',
    description: 'Payout verified and escrow released.',
  },
  REFUNDED: {
    label: 'Refunded', icon: CheckCircle2, color: 'text-info',
    bg: 'bg-info-bg', borderColor: 'border-info/20',
    description: 'USDC returned to your wallet.',
  },
  PAYOUT_PROCESSING: {
    label: 'Processing', icon: Clock, color: 'text-warning',
    bg: 'bg-warning-bg', borderColor: 'border-warning/20',
    description: 'Provider is processing the payout. Funds are protected.',
  },
  PAYOUT_UNKNOWN: {
    label: 'Unknown outcome', icon: AlertTriangle, color: 'text-danger',
    bg: 'bg-danger-bg', borderColor: 'border-danger/20',
    description: 'Provider returned an inconclusive status. Funds are locked for investigation.',
  },
  PAYOUT_FAILED: {
    label: 'Payout failed', icon: XCircle, color: 'text-danger',
    bg: 'bg-danger-bg', borderColor: 'border-danger/20',
    description: 'Payout failed with verified evidence.',
  },
  REFUND_AVAILABLE: {
    label: 'Refund available', icon: ArrowRight, color: 'text-info',
    bg: 'bg-info-bg', borderColor: 'border-info/20',
    description: 'Verified failure — you can reclaim your USDC now.',
  },
  UNDER_REVIEW: {
    label: 'Under review', icon: AlertTriangle, color: 'text-warning',
    bg: 'bg-warning-bg', borderColor: 'border-warning/20',
    description: 'Conflicting evidence. Manual investigation in progress.',
  },
  ESCROWED: {
    label: 'Escrowed', icon: Shield, color: 'text-warning',
    bg: 'bg-warning-bg', borderColor: 'border-warning/20',
    description: 'USDC locked. Initiating payout.',
  },
  RETRY_PENDING: {
    label: 'Retrying', icon: RefreshCw, color: 'text-warning',
    bg: 'bg-warning-bg', borderColor: 'border-warning/20',
    description: 'Retry in progress.',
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

export function PaymentDetailPage() {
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
      // 1. Ask backend to build a refund Soroban transaction
      //    Backend returns unsigned XDR when contract is deployed, or null for prefunded mode
      const instrRes = await api.getEscrowInstructions(id, 'refund');
      if (!instrRes.success) {
        toast.error('Could not build refund transaction.');
        setRefunding(false);
        return;
      }

      const instr = (instrRes as { success: true; data: { unsignedXdr: string; isLive: boolean } }).data;
      let refundTxHash: string;

      if (instr.isLive && instr.unsignedXdr) {
        // 2. Ask user to sign the refund transaction with Varial
        toast('Varial will open — sign the refund transaction.', { duration: 4000 });
        const signedXdr = await signXdr(instr.unsignedXdr, wallet.publicKey);

        // 3. Submit signed XDR to Stellar via backend
        const refundRes = await api.refund(id, signedXdr);
        if (!refundRes.success) {
          toast.error((refundRes as { success: false; error: { message: string } }).error?.message ?? 'Refund failed.');
          setRefunding(false);
          return;
        }
        refundTxHash = (refundRes as { success: true; data: { txHash?: string } }).data?.txHash ?? signedXdr;
      } else {
        // Prefunded mode — no on-chain refund, backend processes directly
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
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-5 h-5 animate-spin text-ink-muted" />
      </div>
    );
  }

  if (!payment) {
    return (
      <div className="max-w-2xl mx-auto px-6 py-8 text-center">
        <p className="text-ink-secondary">Payment not found.</p>
        <Link to="/dashboard" className="btn-secondary mt-4 inline-flex">← Dashboard</Link>
      </div>
    );
  }

  const stateUi = STATE_UI[payment.state] ?? {
    label: payment.state, icon: Shield, color: 'text-ink-secondary',
    bg: 'bg-surface-raised', borderColor: 'border-border', description: '',
  };
  const StateIcon = stateUi.icon;

  const horizonTxUrl = (hash: string) =>
    `https://stellar.expert/explorer/testnet/tx/${hash}`;

  return (
    <div className="max-w-2xl mx-auto px-6 py-8 animate-fade-in">
      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <p className="text-xs text-ink-muted mb-0.5">Payment ID</p>
          <p className="font-mono text-xs text-ink-secondary break-all">{payment.id}</p>
        </div>
        {payment.isSimulated && (
          <span className="simulated-badge shrink-0 ml-3">⚠ Simulated</span>
        )}
      </div>

      {/* Status card */}
      <div className={cn('card p-5 mb-4 border', stateUi.borderColor)}>
        <div className="flex items-center gap-3 mb-3">
          <div className={cn('w-10 h-10 rounded-full flex items-center justify-center shrink-0', stateUi.bg)}>
            <StateIcon className={cn('w-5 h-5', stateUi.color)} />
          </div>
          <div>
            <p className={cn('font-semibold', stateUi.color)}>{stateUi.label}</p>
            <p className="text-xs text-ink-secondary">{stateUi.description}</p>
          </div>
        </div>

        {/* Recovery explanation */}
        {payment.recoveryExplanation && (
          <div className="mt-3 pt-3 border-t border-border flex items-start gap-2 text-xs text-ink-secondary">
            <Info className="w-3.5 h-3.5 mt-0.5 shrink-0" />
            <p>{payment.recoveryExplanation}</p>
          </div>
        )}

        {/* PAYOUT_UNKNOWN — explicit no-action message */}
        {payment.state === 'PAYOUT_UNKNOWN' && (
          <div className="mt-3 pt-3 border-t border-border p-3 bg-danger-bg rounded-button">
            <p className="text-xs font-medium text-danger">
              Funds are locked. No automatic action will be taken.
            </p>
            <p className="text-xs text-ink-secondary mt-0.5">
              The original provider order is being monitored. A retry or refund is not permitted
              until the outcome is confirmed.
            </p>
          </div>
        )}

        {/* Actions */}
        <div className="flex flex-wrap gap-2 mt-4">
          {['PAYOUT_PROCESSING', 'ESCROWED', 'PAYOUT_UNKNOWN'].includes(payment.state) && (
            <button
              className="btn-secondary text-xs"
              onClick={checkStatus}
              disabled={checking}
            >
              {checking ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
              Check status
            </button>
          )}

          {payment.state === 'REFUND_AVAILABLE' && (
            <button
              className="btn-primary text-xs"
              onClick={requestRefund}
              disabled={refunding}
            >
              {refunding ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ArrowRight className="w-3.5 h-3.5" />}
              Claim refund
            </button>
          )}

          <Link
            to={`/payments/${payment.id}/passport`}
            className="btn-ghost text-xs ml-auto"
          >
            <FileText className="w-3.5 h-3.5" />
            Recovery Passport
          </Link>
        </div>
      </div>

      {/* Payment details */}
      <div className="card p-5 mb-4">
        <p className="text-xs font-medium uppercase tracking-wide text-ink-muted mb-3">Payment details</p>
        <div className="space-y-2.5">
          {[
            { label: 'Recipient bank BIN', value: payment.recipientBankBin },
            { label: 'Account (last 4)', value: `···${payment.recipientAccountNumber.slice(-4)}` },
            { label: 'VND amount', value: `${Number(payment.vndAmount).toLocaleString('vi-VN')} VND` },
            { label: 'USDC sent', value: `${payment.usdcAmount} USDC` },
            { label: 'Exchange rate', value: `${Number(payment.exchangeRate).toLocaleString()} VND/USDC` },
            { label: 'Fee', value: `${payment.fee} USDC` },
          ].map(({ label, value }) => (
            <div key={label} className="flex items-center justify-between">
              <span className="text-xs text-ink-secondary">{label}</span>
              <span className="text-xs font-mono font-medium">{value}</span>
            </div>
          ))}

          {payment.providerOrderId && (
            <div className="flex items-center justify-between pt-2 border-t border-border">
              <span className="text-xs text-ink-secondary">Provider order ID</span>
              <span className="text-xs font-mono">{payment.providerOrderId}</span>
            </div>
          )}

          {payment.escrowTransactionHash && (
            <div className="flex items-center justify-between">
              <span className="text-xs text-ink-secondary">Escrow tx</span>
              <a
                href={horizonTxUrl(payment.escrowTransactionHash)}
                target="_blank"
                rel="noreferrer"
                className="text-xs font-mono text-info hover:underline flex items-center gap-1"
              >
                {payment.escrowTransactionHash.slice(0, 12)}…
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          )}

          {payment.finalTransactionHash && !payment.finalTransactionHash.startsWith('prefunded_') && (
            <div className="flex items-center justify-between">
              <span className="text-xs text-ink-secondary">Settlement tx</span>
              <a
                href={horizonTxUrl(payment.finalTransactionHash)}
                target="_blank"
                rel="noreferrer"
                className="text-xs font-mono text-info hover:underline flex items-center gap-1"
              >
                {payment.finalTransactionHash.slice(0, 12)}…
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          )}

          {payment.stellarEvidenceTxHash && (
            <div className="flex items-center justify-between">
              <span className="text-xs text-ink-secondary">Evidence anchor</span>
              <a
                href={horizonTxUrl(payment.stellarEvidenceTxHash)}
                target="_blank"
                rel="noreferrer"
                className="text-xs font-mono text-info hover:underline flex items-center gap-1"
              >
                {payment.stellarEvidenceTxHash.slice(0, 12)}…
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          )}
        </div>
      </div>

      {/* Timeline */}
      <div className="card p-5">
        <div className="flex items-center justify-between mb-4">
          <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">Payment timeline</p>
          {['PAYOUT_PROCESSING', 'PAYOUT_UNKNOWN', 'ESCROWED'].includes(payment.state) && (
            <span className="flex items-center gap-1 text-[11px] text-ink-muted">
              <div className="w-1.5 h-1.5 rounded-full bg-warning animate-pulse" />
              Live — refreshing every 10s
            </span>
          )}
        </div>

        {payment.timeline.length === 0 ? (
          <p className="text-xs text-ink-muted text-center py-4">No events yet.</p>
        ) : (
          <div className="relative">
            <div className="absolute left-3.5 top-0 bottom-0 w-px bg-border" />
            <div className="space-y-5">
              {payment.timeline.map((event) => {
                const isVerified = event.verificationStatus === 'verified';
                const statusCode = (event.metadata as { statusCode?: number }).statusCode;
                const statusLabel = (event.metadata as { statusLabel?: string }).statusLabel;
                const reasonCode = (event.metadata as { reasonCode?: string }).reasonCode;

                return (
                  <div key={event.id} className="flex items-start gap-4 pl-8 relative">
                    <div className={cn(
                      'absolute left-0 top-0.5 w-7 h-7 rounded-full border-2 flex items-center justify-center shrink-0',
                      isVerified
                        ? 'bg-success-bg border-success/30'
                        : 'bg-surface border-border',
                    )}>
                      <div className={cn(
                        'w-2 h-2 rounded-full',
                        isVerified ? 'bg-success' : 'bg-ink-muted',
                      )} />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-medium">
                          {EVENT_LABELS[event.eventType] ?? event.eventType}
                        </p>
                        <div className="flex items-center gap-1 shrink-0">
                          {event.simulated && (
                            <span className="simulated-badge text-[10px] py-0 px-1.5">SIM</span>
                          )}
                          {isVerified && (
                            <span className="text-[10px] text-success font-medium">verified</span>
                          )}
                        </div>
                      </div>

                      <p className="text-[11px] text-ink-muted mt-0.5">
                        {new Date(event.createdAt).toLocaleString()} · {event.source}
                      </p>

                      {/* Provider status detail */}
                      {statusCode !== undefined && (
                        <p className="text-[11px] font-mono text-ink-secondary mt-0.5">
                          Status: {statusCode} ({statusLabel ?? 'unknown'})
                          {reasonCode ? ` · ${reasonCode}` : ''}
                        </p>
                      )}

                      {event.relatedId && !event.relatedId.startsWith('prefunded_') && (
                        <p className="text-[11px] font-mono text-ink-secondary truncate mt-0.5">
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
  );
}
