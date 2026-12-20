import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight, Shield, CheckCircle2,
  AlertTriangle, Clock, Plus, ChevronRight,
  Wallet, ExternalLink, Loader2,
} from 'lucide-react';
import { cn } from '@/lib/cn';
import { useWallet } from '@/lib/wallet-context';
import { api } from '@/lib/api';

interface DashboardStats {
  total: number;
  active: number;
  completed: number;
  refunded: number;
  underReview: number;
}

type Payment = {
  id: string;
  state: string;
  recipientBankBin: string;
  recipientAccountNumber: string;
  vndAmount: string;
  usdcAmount: string;
  createdAt: string;
};

const STATE_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  COMPLETED:         { label: 'Completed',   color: 'text-success',       bg: 'bg-success-bg' },
  REFUNDED:          { label: 'Refunded',    color: 'text-info',          bg: 'bg-info-bg' },
  PAYOUT_PROCESSING: { label: 'Processing',  color: 'text-warning',       bg: 'bg-warning-bg' },
  PAYOUT_UNKNOWN:    { label: 'Unknown',     color: 'text-danger',        bg: 'bg-danger-bg' },
  PAYOUT_FAILED:     { label: 'Failed',      color: 'text-danger',        bg: 'bg-danger-bg' },
  ESCROWED:          { label: 'Escrowed',    color: 'text-warning',       bg: 'bg-warning-bg' },
  UNDER_REVIEW:      { label: 'Review',      color: 'text-danger',        bg: 'bg-danger-bg' },
  REFUND_AVAILABLE:  { label: 'Refund due',  color: 'text-info',          bg: 'bg-info-bg' },
  RETRY_PENDING:     { label: 'Retrying',    color: 'text-warning',       bg: 'bg-warning-bg' },
  CREATED:           { label: 'Created',     color: 'text-ink-muted',     bg: 'bg-accent-soft' },
  QUOTED:            { label: 'Quoted',      color: 'text-ink-muted',     bg: 'bg-accent-soft' },
};

function StatCard({ label, value, icon: Icon, iconColor }: {
  label: string; value: number | string; icon: typeof Shield; iconColor: string;
}) {
  return (
    <div className="card p-5">
      <div className="mb-3">
        <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center bg-surface-raised', iconColor)}>
          <Icon className="w-4 h-4" />
        </div>
      </div>
      <p className="text-2xl font-bold tabular-nums">{value}</p>
      <p className="text-xs text-ink-secondary mt-0.5">{label}</p>
    </div>
  );
}

export function DashboardPage() {
  const { wallet, usdcBalance, xlmBalance, balanceLoading, connect, connecting } = useWallet();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  useEffect(() => {
    if (!wallet.connected || !wallet.publicKey) return;

    setLoading(true);
    setApiError(null);

    // Add timeout
    const timeoutId = setTimeout(() => {
      setLoading(false);
      setApiError('Request timeout - API server may be slow or unavailable');
    }, 10000);

    Promise.all([
      api.getDashboard(wallet.publicKey).catch(err => {
        console.error('[dashboard] Stats error:', err);
        return { success: false };
      }),
      api.listPayments(wallet.publicKey).catch(err => {
        console.error('[dashboard] Payments error:', err);
        return { success: false };
      }),
    ])
      .then(([statsRes, paymentsRes]) => {
        clearTimeout(timeoutId);
        if (statsRes.success) setStats((statsRes as { success: true; data: DashboardStats }).data);
        if (paymentsRes.success) setPayments((paymentsRes as { success: true; data: Payment[] }).data ?? []);
        
        // Set error if both failed
        if (!statsRes.success && !paymentsRes.success) {
          setApiError('Could not load data from API server');
        }
      })
      .catch((err) => {
        clearTimeout(timeoutId);
        console.error('[dashboard] Load error:', err);
        setApiError('Could not reach the API server.');
      })
      .finally(() => setLoading(false));
  }, [wallet.connected, wallet.publicKey]);

  // Not connected — show connect prompt
  if (!wallet.connected) {
    return (
      <div className="max-w-md mx-auto px-6 py-20 text-center animate-fade-in">
        <div className="w-14 h-14 bg-surface-raised border border-border rounded-2xl flex items-center justify-center mx-auto mb-5">
          <Wallet className="w-6 h-6 text-ink-muted" />
        </div>
        <h1 className="text-xl font-bold mb-2">Connect your wallet</h1>
        <p className="text-sm text-ink-secondary mb-6 leading-relaxed">
          Connect your Varial wallet to view your payment history and make
          cross-border payments protected by Soroban escrow.
        </p>
        <button onClick={connect} disabled={connecting} className="btn-primary disabled:opacity-60">
          {connecting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wallet className="w-4 h-4" />}
          {connecting ? 'Opening Varial…' : 'Connect Varial'}
        </button>
        <p className="text-xs text-ink-muted mt-4">
          Don't have Varial?{' '}
          <a
            href="https://varialwallet.com"
            target="_blank"
            rel="noreferrer"
            className="underline inline-flex items-center gap-0.5"
          >
            Download it here <ExternalLink className="w-3 h-3" />
          </a>
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-6 py-8 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <div className="section-label mb-2 w-fit">
            <span className="w-1.5 h-1.5 rounded-full bg-success" />
            Live data from PostgreSQL & Stellar
          </div>
          <p className="text-xs text-ink-muted mb-0.5 font-mono">
            {wallet.publicKey}
          </p>
          <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
        </div>
        <Link to="/pay" className="btn-primary">
          <Plus className="w-4 h-4" />
          New payment
        </Link>
      </div>

      {/* API error */}
      {apiError && (
        <div className="flex items-center gap-2 p-3 bg-warning-bg border border-warning/20 rounded-button mb-6 text-xs text-warning">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          {apiError} — Start the API server with <code className="font-mono bg-warning/10 px-1 rounded">pnpm dev</code> in <code className="font-mono bg-warning/10 px-1 rounded">apps/api</code>
        </div>
      )}

      {/* Wallet balance card */}
      <div className="card p-6 mb-6">
        <div className="flex items-center justify-between mb-4">
          <p className="text-xs text-ink-muted font-medium uppercase tracking-wide">
            Wallet balance · Testnet
          </p>
        </div>

        {balanceLoading ? (
          <div className="h-10 w-32 bg-surface-raised rounded animate-pulse" />
        ) : usdcBalance !== null ? (
          <div>
            <p className="text-4xl font-bold tabular-nums tracking-tight">
              {parseFloat(usdcBalance).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              <span className="text-xl font-normal text-ink-secondary ml-1.5">USDC</span>
            </p>
            {xlmBalance && (
              <p className="text-xs text-ink-muted mt-1">
                {parseFloat(xlmBalance).toFixed(4)} XLM available for fees
              </p>
            )}
          </div>
        ) : (
          <div>
            <p className="text-sm text-ink-secondary mb-1">No USDC balance found.</p>
            <p className="text-xs text-ink-muted mb-3">
              You need to add a USDC trustline to your Stellar account before you can hold USDC.
            </p>
            <div className="flex flex-col gap-2">
              <Link
                to="/setup"
                className="inline-flex items-center gap-2 px-4 py-2 bg-ink text-white rounded-pill text-sm font-medium hover:bg-ink/90 transition-colors"
              >
                <Plus className="w-4 h-4" />
                Setup Wallet
              </Link>
              <a
                href={`https://laboratory.stellar.org/#account-creator?network=test&accountID=${wallet.publicKey}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs text-ink-secondary underline"
              >
                Or use Stellar Laboratory <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        )}

        <div className="flex gap-2 mt-5">
          <Link to="/pay" className="btn-primary text-xs">
            <ArrowUpRight className="w-3.5 h-3.5" />
            Send payment
          </Link>
        </div>
      </div>

      {/* Stats — only shown when API is reachable */}
      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-8">
          <StatCard label="Total payments"  value={stats.total}      icon={Shield}       iconColor="text-ink-secondary" />
          <StatCard label="Active"          value={stats.active}     icon={Clock}        iconColor="text-warning" />
          <StatCard label="Completed"       value={stats.completed}  icon={CheckCircle2} iconColor="text-success" />
          <StatCard label="Needs attention" value={stats.underReview} icon={AlertTriangle} iconColor="text-danger" />
        </div>
      )}

      {/* Payment history */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold text-sm">Payment history</h2>
        </div>

        {loading ? (
          <div className="space-y-2">
            {[1, 2, 3].map((i) => (
              <div key={i} className="card p-4 animate-pulse">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-surface-raised" />
                  <div className="flex-1 space-y-1.5">
                    <div className="h-3 w-28 bg-surface-raised rounded" />
                    <div className="h-2.5 w-20 bg-surface-raised rounded" />
                  </div>
                  <div className="h-4 w-20 bg-surface-raised rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : payments.length === 0 ? (
          <div className="card p-10 text-center">
            <div className="w-10 h-10 bg-surface-raised rounded-full flex items-center justify-center mx-auto mb-3">
              <Shield className="w-5 h-5 text-ink-muted" />
            </div>
            <p className="text-sm font-medium mb-1">No payments yet</p>
            <p className="text-xs text-ink-secondary mb-4">
              Your protected payments will appear here once you make your first payment.
            </p>
            <Link to="/pay" className="btn-primary text-xs">
              Make your first payment
            </Link>
          </div>
        ) : (
          <div className="space-y-2">
            {payments.map((p) => {
              const cfg = STATE_CONFIG[p.state] ?? STATE_CONFIG['CREATED']!;
              return (
                <Link
                  key={p.id}
                  to={`/payments/${p.id}`}
                  className="card p-4 flex items-center gap-3 hover:shadow-card-raised transition-shadow duration-150 group"
                >
                  <div className="w-9 h-9 rounded-full bg-surface-raised border border-border flex items-center justify-center shrink-0">
                    <ArrowUpRight className="w-4 h-4 text-ink-secondary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">
                      Bank {p.recipientBankBin} · ···{p.recipientAccountNumber.slice(-4)}
                    </p>
                    <p className="text-xs text-ink-secondary">
                      {new Date(p.createdAt).toLocaleDateString('en-GB', {
                        day: '2-digit', month: 'short', year: 'numeric',
                      })}{' '}
                      · {Number(p.vndAmount).toLocaleString('vi-VN')} VND
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className={cn('badge text-xs', cfg.bg, cfg.color)}>
                      {cfg.label}
                    </span>
                    <ChevronRight className="w-3.5 h-3.5 text-ink-muted group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
