import { useEffect, useState } from 'react';
import { Building2, Shield, CheckCircle2, Clock, Loader2, AlertTriangle } from 'lucide-react';
import { api } from '@/lib/api';
import { cn } from '@/lib/cn';

interface Balance {
  walletId: string;
  usdcBalance: string;
  xlmBalance: string;
  network: string;
  isDemo: boolean;
}

interface Approval {
  id: string;
  paymentId: string;
  amount: string;
  currency: string;
  requiredApprovers: number;
  currentApprovals: number;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  isDemo: boolean;
}

export function InstitutionalPage() {
  const [balance, setBalance] = useState<Balance | null>(null);
  const [approvals, setApprovals] = useState<Approval[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const [balRes, appRes] = await Promise.all([
          api.getInstitutionalBalance(),
          api.getApprovals(),
        ]);
        if (balRes.success) setBalance((balRes as { success: true; data: Balance }).data);
        if (appRes.success) setApprovals((appRes as { success: true; data: Approval[] }).data);
      } catch {
        // offline
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  return (
    <div className="max-w-4xl mx-auto px-6 py-8 animate-fade-in">
      <div className="mb-8">
        <h1 className="text-2xl font-bold tracking-tight mb-1">Institutional Treasury</h1>
        <p className="text-sm text-ink-secondary">
          MPC wallet management and multi-party approval workflows.
        </p>
      </div>

      {/* Fystack notice */}
      <div className="flex items-start gap-2.5 p-4 bg-warning-bg border border-warning/20 rounded-button mb-6 text-sm">
        <AlertTriangle className="w-4 h-4 text-warning mt-0.5 shrink-0" />
        <div>
          <p className="font-medium text-warning">Demo mode active</p>
          <p className="text-xs text-ink-secondary mt-0.5">
            Set <code className="font-mono text-xs bg-surface-raised px-1 rounded">FYSTACK_ENABLED=true</code> with
            valid credentials to enable live MPC wallet integration.
            Live Fystack integration uses the{' '}
            <a href="https://fystack.io" target="_blank" rel="noreferrer" className="underline">
              Fystack SDK
            </a>{' '}
            with real 2-of-3 threshold signatures.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="w-5 h-5 animate-spin text-ink-muted" />
        </div>
      ) : (
        <div className="space-y-4">
          {/* Treasury balance */}
          {balance && (
            <div className="card p-6">
              <div className="flex items-center gap-3 mb-5">
                <div className="w-9 h-9 bg-ink rounded-lg flex items-center justify-center">
                  <Building2 className="w-4 h-4 text-white" />
                </div>
                <div>
                  <p className="font-semibold text-sm">Treasury Wallet</p>
                  <p className="text-xs font-mono text-ink-muted">{balance.walletId}</p>
                </div>
                {balance.isDemo && <span className="simulated-badge ml-auto">⚠ Demo</span>}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-surface-raised rounded-button">
                  <p className="text-xs text-ink-muted mb-1">USDC Balance</p>
                  <p className="text-xl font-bold tabular-nums">{balance.usdcBalance}</p>
                  <p className="text-xs text-ink-muted">USDC</p>
                </div>
                <div className="p-4 bg-surface-raised rounded-button">
                  <p className="text-xs text-ink-muted mb-1">XLM Balance</p>
                  <p className="text-xl font-bold tabular-nums">{balance.xlmBalance}</p>
                  <p className="text-xs text-ink-muted">XLM</p>
                </div>
              </div>

              <p className="text-xs text-ink-muted mt-3">Network: {balance.network}</p>
            </div>
          )}

          {/* Approval queue */}
          <div className="card p-5">
            <div className="flex items-center gap-2 mb-4">
              <Shield className="w-4 h-4 text-ink-secondary" />
              <p className="font-semibold text-sm">Pending approvals</p>
              {approvals.filter(a => a.status === 'pending').length > 0 && (
                <span className="badge badge-warning ml-auto">
                  {approvals.filter(a => a.status === 'pending').length}
                </span>
              )}
            </div>

            {approvals.length === 0 ? (
              <div className="text-center py-8">
                <CheckCircle2 className="w-8 h-8 text-ink-muted mx-auto mb-2" />
                <p className="text-sm text-ink-secondary">No pending approvals</p>
              </div>
            ) : (
              <div className="space-y-3">
                {approvals.map((approval) => (
                  <div
                    key={approval.id}
                    className={cn(
                      'flex items-center gap-4 p-4 rounded-button border',
                      approval.status === 'pending' ? 'border-warning/20 bg-warning-bg' :
                      approval.status === 'approved' ? 'border-success/20 bg-success-bg' :
                      'border-danger/20 bg-danger-bg',
                    )}
                  >
                    <div className="flex-1">
                      <p className="text-sm font-medium">
                        {parseFloat(approval.amount).toFixed(2)} {approval.currency}
                      </p>
                      <p className="text-xs text-ink-muted">
                        Payment {approval.paymentId.slice(0, 8)}… ·{' '}
                        {approval.currentApprovals}/{approval.requiredApprovers} approvals
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {approval.status === 'pending' && (
                        <Clock className="w-4 h-4 text-warning" />
                      )}
                      {approval.status === 'approved' && (
                        <CheckCircle2 className="w-4 h-4 text-success" />
                      )}
                      <span className={cn(
                        'text-xs font-medium capitalize',
                        approval.status === 'pending' ? 'text-warning' :
                        approval.status === 'approved' ? 'text-success' : 'text-danger',
                      )}>
                        {approval.status}
                      </span>
                      {approval.isDemo && <span className="simulated-badge text-[10px] py-0">SIM</span>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Thresholds info */}
          <div className="card p-5">
            <p className="text-xs font-medium uppercase tracking-wide text-ink-muted mb-3">
              Approval thresholds
            </p>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-ink-secondary">≤ 1,000 USDC</span>
                <span className="font-medium">1 approver</span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-secondary">&gt; 1,000 USDC</span>
                <span className="font-medium">2 approvers required</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
