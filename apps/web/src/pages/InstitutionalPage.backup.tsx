import { useEffect, useState } from 'react';
import { Building2, Shield, CheckCircle2, Clock, Loader2, AlertTriangle, ExternalLink, RefreshCw } from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { useOrganization } from '@/lib/organization-context';
import { cn } from '@/lib/cn';

interface Balance {
  walletId: string;
  usdcBalance: string;
  xlmBalance: string;
  network: string;
  stellarAddress?: string | null;
  isDemo: boolean;
}

interface Approval {
  id: string;
  paymentId: string | null;
  withdrawalId?: string;
  amount: string;
  currency: string;
  recipientAddress?: string;
  requiredApprovers: number;
  currentApprovals: number;
  status: 'pending' | 'approved' | 'rejected' | 'executed' | 'failed';
  approvalUrl?: string | null;
  createdAt: string;
  completedAt?: string | null;
  txHash?: string | null;
  isDemo: boolean;
}

export function InstitutionalPage() {
  const { token } = useAuth();
  const { currentOrganization } = useOrganization();
  const [balance, setBalance] = useState<Balance | null>(null);
  const [approvals, setApprovals] = useState<Approval[]>([]);
  const [loading, setLoading] = useState(true);
  const [notConfigured, setNotConfigured] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  async function loadData() {
    if (!token || !currentOrganization) {
      setLoading(false);
      return;
    }

    try {
      const [balRes, appRes] = await Promise.all([
        api.getInstitutionalBalance(token, currentOrganization.id),
        api.getApprovals(token, currentOrganization.id),
      ]);
      
      // Check if NOT_CONFIGURED
      if (!balRes.success && (balRes as any).error === 'NOT_CONFIGURED') {
        setNotConfigured(true);
      } else if (balRes.success) {
        setBalance((balRes as { success: true; data: Balance }).data);
        setNotConfigured(false);
      }
      
      if (appRes.success) {
        setApprovals((appRes as { success: true; data: Approval[] }).data);
      }
    } catch {
      // Backend offline
      setNotConfigured(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    if (token && currentOrganization) {
      loadData();
      
      // Auto-refresh every 30 seconds
      const interval = setInterval(loadData, 30000);
      return () => clearInterval(interval);
    }
  }, [token, currentOrganization]);

  async function handleRefresh() {
    setRefreshing(true);
    await loadData();
  }

  return (
    <div className="max-w-4xl mx-auto px-6 py-8 animate-fade-in">
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight mb-1">Institutional Treasury</h1>
            <p className="text-sm text-ink-secondary">
              MPC wallet management and multi-party approval workflows.
            </p>
          </div>
          
          {!notConfigured && (
            <button
              onClick={handleRefresh}
              disabled={refreshing}
              className="btn-secondary text-sm"
            >
              <RefreshCw className={cn('w-4 h-4', refreshing && 'animate-spin')} />
              Refresh
            </button>
          )}
        </div>
      </div>

      {/* Fystack NOT CONFIGURED notice */}
      {notConfigured && (
        <div className="flex items-start gap-2.5 p-4 bg-warning-bg border border-warning/20 rounded-button mb-6 text-sm">
          <AlertTriangle className="w-4 h-4 text-warning mt-0.5 shrink-0" />
          <div>
            <p className="font-medium text-warning">MPC wallet not connected</p>
            <p className="text-xs text-ink-secondary mt-0.5">
              Connect a supported institutional wallet provider to view treasury balances and approval workflows.
              Set <code className="font-mono text-xs bg-surface-raised px-1 rounded">FYSTACK_ENABLED=true</code> with
              valid <code className="font-mono text-xs bg-surface-raised px-1 rounded">FYSTACK_API_KEY</code> and{' '}
              <code className="font-mono text-xs bg-surface-raised px-1 rounded">FYSTACK_API_SECRET</code> to enable{' '}
              <a href="https://enterprise-sandbox.fystack.io" target="_blank" rel="noreferrer" className="underline">
                Fystack
              </a>{' '}
              MPC wallet integration with real 2-of-3 threshold signatures.
            </p>
          </div>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="w-5 h-5 animate-spin text-ink-muted" />
        </div>
      ) : notConfigured ? (
        <div className="card p-10 text-center">
          <div className="w-12 h-12 bg-surface-raised rounded-full flex items-center justify-center mx-auto mb-4">
            <Building2 className="w-6 h-6 text-ink-muted" />
          </div>
          <p className="text-sm font-medium mb-2">MPC Wallet Not Connected</p>
          <p className="text-xs text-ink-secondary max-w-md mx-auto">
            Configure an institutional wallet provider (Fystack, Fireblocks, or similar) to view
            treasury balances, manage multi-party approvals, and execute threshold-signed transactions.
          </p>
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
                  <p className="text-xs font-mono text-ink-muted">
                    {balance.stellarAddress || balance.walletId}
                  </p>
                </div>
                <div className="ml-auto flex items-center gap-2">
                  <span className="badge badge-success text-xs">
                    ● Live
                  </span>
                  {balance.stellarAddress && (
                    <a
                      href={`https://stellar.expert/explorer/testnet/account/${balance.stellarAddress}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs text-ink-secondary hover:text-ink flex items-center gap-1"
                    >
                      View on Stellar
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-surface-raised rounded-button">
                  <p className="text-xs text-ink-muted mb-1">USDC Balance</p>
                  <p className="text-xl font-bold tabular-nums">{parseFloat(balance.usdcBalance).toFixed(2)}</p>
                  <p className="text-xs text-ink-muted">USDC</p>
                </div>
                <div className="p-4 bg-surface-raised rounded-button">
                  <p className="text-xs text-ink-muted mb-1">XLM Balance</p>
                  <p className="text-xl font-bold tabular-nums">{parseFloat(balance.xlmBalance).toFixed(4)}</p>
                  <p className="text-xs text-ink-muted">XLM</p>
                </div>
              </div>

              <p className="text-xs text-ink-muted mt-3">
                Network: {balance.network} • Auto-refreshes every 30s
              </p>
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
                      approval.status === 'approved' || approval.status === 'executed' ? 'border-success/20 bg-success-bg' :
                      'border-danger/20 bg-danger-bg',
                    )}
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium">
                        {parseFloat(approval.amount).toFixed(2)} {approval.currency}
                      </p>
                      <p className="text-xs text-ink-muted truncate">
                        {approval.recipientAddress && `To ${approval.recipientAddress.slice(0, 10)}...`}
                        {approval.paymentId && ` • Payment ${approval.paymentId.slice(0, 8)}...`}
                        {' • '}
                        {approval.currentApprovals}/{approval.requiredApprovers} approvals
                      </p>
                      {approval.txHash && (
                        <a
                          href={`https://stellar.expert/explorer/testnet/tx/${approval.txHash}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs text-ink-secondary hover:text-ink flex items-center gap-1 mt-1"
                        >
                          View transaction
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                    <div className="flex flex-col items-end gap-2 shrink-0">
                      {approval.status === 'pending' && (
                        <>
                          <Clock className="w-4 h-4 text-warning" />
                          {approval.approvalUrl && (
                            <a
                              href={approval.approvalUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="text-xs text-warning hover:underline flex items-center gap-1"
                            >
                              Approve in Dashboard
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </>
                      )}
                      {(approval.status === 'approved' || approval.status === 'executed') && (
                        <CheckCircle2 className="w-4 h-4 text-success" />
                      )}
                      <span className={cn(
                        'text-xs font-medium capitalize',
                        approval.status === 'pending' ? 'text-warning' :
                        approval.status === 'approved' || approval.status === 'executed' ? 'text-success' : 'text-danger',
                      )}>
                        {approval.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Thresholds info */}
          <div className="card p-5">
            <p className="text-xs font-medium uppercase tracking-wide text-ink-muted mb-3">
              Approval thresholds (configured in Fystack)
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
            <p className="text-xs text-ink-muted mt-3">
              Note: Thresholds are enforced by the MPC provider dashboard, not by frontend buttons.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
