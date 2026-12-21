/**
 * Enhanced Institutional Treasury Page
 * 
 * Features:
 * - Role-based UI (ADMIN, OPERATOR, APPROVER, VIEWER)
 * - MPC wallet management
 * - Withdrawal creation form
 * - Member management
 * - Treasury balance and approvals
 */

import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Building2, Shield, CheckCircle2, Clock, Loader2, AlertTriangle, 
  ExternalLink, RefreshCw, Plus, Wallet, ArrowUpRight, Users, 
  Settings, ChevronDown, X 
} from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { useOrganization } from '@/lib/organization-context';
import { cn } from '@/lib/cn';
import toast from 'react-hot-toast';

// ══════════════════════════════════════════════════════════════════════════════
// Types
// ══════════════════════════════════════════════════════════════════════════════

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

interface MpcWallet {
  id: string;
  name: string;
  fystackWalletId: string;
  stellarPublicKey: string | null;
  status: 'pending' | 'active' | 'failed';
  network: string;
  createdAt: string;
}

// ══════════════════════════════════════════════════════════════════════════════
// Main Component
// ══════════════════════════════════════════════════════════════════════════════

export function InstitutionalPage() {
  const navigate = useNavigate();
  const { token, isAuthenticated } = useAuth();
  const { currentOrganization, isAdmin, isOperator, isApprover, organizations } = useOrganization();

  // State
  const [balance, setBalance] = useState<Balance | null>(null);
  const [approvals, setApprovals] = useState<Approval[]>([]);
  const [wallets, setWallets] = useState<MpcWallet[]>([]);
  const [selectedWallet, setSelectedWallet] = useState<MpcWallet | null>(null);
  const [loading, setLoading] = useState(true);
  const [notConfigured, setNotConfigured] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [canCreateWallets, setCanCreateWallets] = useState(false);
  const [keyScope, setKeyScope] = useState<'workspace' | 'wallet'>('workspace');

  // Modal state
  const [showCreateWallet, setShowCreateWallet] = useState(false);
  const [showWithdrawal, setShowWithdrawal] = useState(false);
  const [showMembers, setShowMembers] = useState(false);

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!isAuthenticated && !loading) {
      navigate('/login', { replace: true });
    }
  }, [isAuthenticated, loading, navigate]);

  // ════════════════════════════════════════════════════════════════════════════
  // Data Loading
  // ════════════════════════════════════════════════════════════════════════════

  async function loadData() {
    if (!token || !currentOrganization) {
      setLoading(false);
      setNotConfigured(true);
      return;
    }

    // Set a timeout to prevent infinite loading
    const timeoutId = setTimeout(() => {
      console.error('[treasury] Load data timeout');
      setLoading(false);
      setRefreshing(false);
      setNotConfigured(true);
    }, 10000); // 10 second timeout

    try {
      const [balRes, appRes, walletsRes, capRes] = await Promise.all([
        api.getInstitutionalBalance(token, currentOrganization.id).catch(err => {
          console.error('[treasury] Balance fetch error:', err);
          return { success: false, error: { code: 'FETCH_ERROR', message: String(err) } };
        }),
        api.getApprovals(token, currentOrganization.id).catch(err => {
          console.error('[treasury] Approvals fetch error:', err);
          return { success: false, error: { code: 'FETCH_ERROR', message: String(err) } };
        }),
        api.listMpcWallets(token, currentOrganization.id).catch(err => {
          console.error('[treasury] Wallets fetch error:', err);
          return { success: false, error: { code: 'FETCH_ERROR', message: String(err) } };
        }),
        api.checkMpcCapabilities(token, currentOrganization.id).catch(err => {
          console.error('[treasury] Capabilities fetch error:', err);
          return { success: false, error: { code: 'FETCH_ERROR', message: String(err) } };
        }),
      ]);

      clearTimeout(timeoutId);

      // Check capabilities
      if (capRes.success) {
        const capData = (capRes as { success: true; data: any }).data;
        setCanCreateWallets(capData.canCreateWallets);
        setKeyScope(capData.keyScope);
      }

      // Check if NOT_CONFIGURED
      if (!balRes.success && (balRes as any).error?.code === 'NOT_CONFIGURED') {
        setNotConfigured(true);
      } else if (balRes.success) {
        setBalance((balRes as { success: true; data: Balance }).data);
        setNotConfigured(false);
      }

      if (appRes.success) {
        setApprovals((appRes as { success: true; data: Approval[] }).data);
      }

      if (walletsRes.success) {
        const walletList = (walletsRes as { success: true; data: MpcWallet[] }).data;
        setWallets(walletList);
        
        // Auto-select first active wallet
        if (!selectedWallet && walletList.length > 0) {
          const activeWallet = walletList.find(w => w.status === 'active') || walletList[0];
          setSelectedWallet(activeWallet);
        }
      }
    } catch (error) {
      console.error('[treasury] Failed to load data:', error);
      clearTimeout(timeoutId);
      setNotConfigured(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  /**
   * Load organizations when authenticated
   */
  useEffect(() => {
    if (token && currentOrganization) {
      loadData();

      // Auto-refresh every 30 seconds
      const interval = setInterval(loadData, 30000);
      return () => clearInterval(interval);
    } else {
      // No token or organization - stop loading immediately
      setLoading(false);
      if (!currentOrganization) {
        setNotConfigured(true);
      }
    }
  }, [token, currentOrganization]);

  async function handleRefresh() {
    setRefreshing(true);
    await loadData();
  }

  // ════════════════════════════════════════════════════════════════════════════
  // Role-Based Action Handlers
  // ════════════════════════════════════════════════════════════════════════════

  function handleCreateWallet() {
    if (!isAdmin) {
      toast.error('Only administrators can create wallets');
      return;
    }
    setShowCreateWallet(true);
  }

  function handleCreateWithdrawal() {
    if (!isOperator) {
      toast.error('Only operators and administrators can create withdrawals');
      return;
    }
    if (!selectedWallet) {
      toast.error('Please select a wallet first');
      return;
    }
    setShowWithdrawal(true);
  }

  function handleManageMembers() {
    if (!isAdmin) {
      toast.error('Only administrators can manage members');
      return;
    }
    setShowMembers(true);
  }

  // ════════════════════════════════════════════════════════════════════════════
  // Render
  // ════════════════════════════════════════════════════════════════════════════

  return (
    <div className="max-w-6xl mx-auto px-6 py-8 animate-fade-in">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight mb-1">Institutional Treasury</h1>
            <p className="text-sm text-ink-secondary">
              MPC wallet management • {currentOrganization?.role} role
            </p>
          </div>

          <div className="flex items-center gap-2">
            {!notConfigured && (
              <>
                <button
                  onClick={handleRefresh}
                  disabled={refreshing}
                  className="btn-secondary text-sm"
                  title="Refresh data"
                >
                  <RefreshCw className={cn('w-4 h-4', refreshing && 'animate-spin')} />
                  Refresh
                </button>

                {isAdmin && (
                  <button
                    onClick={handleManageMembers}
                    className="btn-secondary text-sm"
                  >
                    <Users className="w-4 h-4" />
                    Members
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Not Configured Warning */}
      {notConfigured && (
        <div className="flex items-start gap-2.5 p-4 bg-warning-bg border border-warning/20 rounded-button mb-6 text-sm">
          <AlertTriangle className="w-4 h-4 text-warning mt-0.5 shrink-0" />
          <div>
            <p className="font-medium text-warning">MPC wallet not connected</p>
            <p className="text-xs text-ink-secondary mt-0.5">
              Configure Fystack MPC integration to manage treasury wallets.
              Set <code className="font-mono text-xs bg-surface-raised px-1 rounded">FYSTACK_ENABLED=true</code> in environment.
            </p>
          </div>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="w-5 h-5 animate-spin text-ink-muted" />
        </div>
      ) : !isAuthenticated ? (
        <div className="max-w-2xl mx-auto">
          <div className="card p-10 text-center">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-8 h-8 text-red-600" />
            </div>
            <h2 className="text-xl font-bold mb-2">Authentication Required</h2>
            <p className="text-sm text-ink-secondary max-w-md mx-auto mb-6">
              Please log in to access institutional treasury features.
            </p>
            <a href="/login" className="btn-primary mx-auto">
              Go to Login
            </a>
          </div>
        </div>
      ) : !currentOrganization && organizations.length === 0 ? (
        <div className="max-w-2xl mx-auto">
          <div className="card p-10 text-center">
            <div className="w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Building2 className="w-8 h-8 text-yellow-600" />
            </div>
            <h2 className="text-xl font-bold mb-2">No Organization</h2>
            <p className="text-sm text-ink-secondary max-w-md mx-auto mb-6">
              You need to create or join an organization to access institutional treasury features.
            </p>
            <a href="/organization/onboarding" className="btn-primary mx-auto">
              Create Organization
            </a>
          </div>
        </div>
      ) : notConfigured ? (
        <div className="max-w-2xl mx-auto">
          <div className="card p-8 text-center">
            <div className="w-16 h-16 bg-gradient-to-br from-blue-100 to-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Wallet className="w-8 h-8 text-blue-600" />
            </div>
            <h2 className="text-xl font-bold mb-2">Connect MPC Wallet</h2>
            <p className="text-sm text-ink-secondary max-w-md mx-auto mb-6">
              Set up institutional treasury with Fystack MPC wallets for secure, multi-party approval workflows.
            </p>

            {isAdmin ? (
              <div className="space-y-4">
                <button
                  onClick={() => setShowCreateWallet(true)}
                  className="btn-primary mx-auto"
                >
                  <Plus className="w-4 h-4" />
                  Create MPC Wallet
                </button>

                <div className="bg-blue-50 rounded-lg p-4 text-left max-w-md mx-auto">
                  <p className="text-xs font-semibold text-blue-900 mb-2">Setup Requirements:</p>
                  <ul className="text-xs text-blue-800 space-y-1.5">
                    <li className="flex items-start gap-2">
                      <span className="text-blue-600 mt-0.5">•</span>
                      <span>Fystack integration configured (<code className="text-xs bg-blue-100 px-1 rounded">FYSTACK_ENABLED=true</code>)</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-blue-600 mt-0.5">•</span>
                      <span>Valid API credentials in environment variables</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-blue-600 mt-0.5">•</span>
                      <span>Organization admin role (you have this ✓)</span>
                    </li>
                  </ul>
                </div>

                <div className="pt-4 border-t border-border max-w-md mx-auto">
                  <p className="text-xs text-ink-muted mb-3">
                    <strong>What is MPC?</strong>
                  </p>
                  <p className="text-xs text-ink-secondary text-left">
                    Multi-Party Computation (MPC) wallets split private keys across multiple parties. 
                    No single person can access funds alone - transactions require approval from 
                    multiple team members based on configurable thresholds.
                  </p>
                </div>

                <a
                  href="https://docs.fystack.com"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-ink-secondary hover:text-ink mt-4"
                >
                  View Fystack Documentation
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            ) : (
              <div className="bg-gray-50 rounded-lg p-4 max-w-md mx-auto">
                <p className="text-sm text-gray-700 mb-2">
                  <strong>Administrator Action Required</strong>
                </p>
                <p className="text-xs text-gray-600">
                  Contact your organization administrator to set up MPC wallet integration. 
                  Your current role (<span className="font-mono">{currentOrganization?.role}</span>) doesn't have permission to configure wallets.
                </p>
              </div>
            )}
          </div>

          {/* Quick Stats / Info Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
            <div className="card p-4">
              <div className="flex items-center gap-3 mb-2">
                <Shield className="w-5 h-5 text-blue-600" />
                <p className="font-semibold text-sm">Multi-Party Security</p>
              </div>
              <p className="text-xs text-ink-secondary">
                Transactions require multiple approvals before execution
              </p>
            </div>

            <div className="card p-4">
              <div className="flex items-center gap-3 mb-2">
                <Users className="w-5 h-5 text-purple-600" />
                <p className="font-semibold text-sm">Role-Based Access</p>
              </div>
              <p className="text-xs text-ink-secondary">
                Assign team members as Admins, Operators, Approvers, or Viewers
              </p>
            </div>

            <div className="card p-4">
              <div className="flex items-center gap-3 mb-2">
                <CheckCircle2 className="w-5 h-5 text-green-600" />
                <p className="font-semibold text-sm">Audit Trail</p>
              </div>
              <p className="text-xs text-ink-secondary">
                Complete history of all treasury operations and approvals
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column: Wallets & Balance */}
          <div className="lg:col-span-2 space-y-6">
            {/* Wallet Selector */}
            <div className="card p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-semibold">MPC Wallets</h2>
                {isAdmin && (
                  <button
                    onClick={handleCreateWallet}
                    className="btn-primary text-xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Create Wallet
                  </button>
                )}
              </div>

              {wallets.length === 0 ? (
                <div className="text-center py-8">
                  <Wallet className="w-8 h-8 text-ink-muted mx-auto mb-2" />
                  <p className="text-sm text-ink-secondary mb-3">No wallets found</p>
                  {isAdmin && (
                    <button
                      onClick={handleCreateWallet}
                      className="btn-secondary text-sm"
                    >
                      <Plus className="w-4 h-4" />
                      Create First Wallet
                    </button>
                  )}
                </div>
              ) : (
                <div className="space-y-2">
                  {wallets.map((wallet) => (
                    <button
                      key={wallet.id}
                      onClick={() => setSelectedWallet(wallet)}
                      className={cn(
                        'w-full text-left p-3 rounded-button border transition-colors',
                        selectedWallet?.id === wallet.id
                          ? 'border-ink bg-surface-raised'
                          : 'border-border hover:bg-surface-raised'
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <div className={cn(
                          'w-2 h-2 rounded-full',
                          wallet.status === 'active' ? 'bg-success' :
                          wallet.status === 'pending' ? 'bg-warning' : 'bg-danger'
                        )} />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium">{wallet.name}</p>
                          <p className="text-xs text-ink-muted font-mono truncate">
                            {wallet.stellarPublicKey || wallet.fystackWalletId}
                          </p>
                        </div>
                        {selectedWallet?.id === wallet.id && (
                          <CheckCircle2 className="w-4 h-4 text-ink" />
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Balance Card */}
            {selectedWallet && balance && (
              <div className="card p-6">
                <div className="flex items-center gap-3 mb-5">
                  <div className="w-9 h-9 bg-ink rounded-lg flex items-center justify-center">
                    <Wallet className="w-4 h-4 text-white" />
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold text-sm">{selectedWallet.name}</p>
                    <p className="text-xs font-mono text-ink-muted truncate">
                      {balance.stellarAddress || balance.walletId}
                    </p>
                  </div>
                  {balance.stellarAddress && (
                    <a
                      href={`https://stellar.expert/explorer/testnet/account/${balance.stellarAddress}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs text-ink-secondary hover:text-ink flex items-center gap-1"
                    >
                      Stellar
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div className="p-4 bg-surface-raised rounded-button">
                    <p className="text-xs text-ink-muted mb-1">USDC Balance</p>
                    <p className="text-2xl font-bold tabular-nums">{parseFloat(balance.usdcBalance).toFixed(2)}</p>
                  </div>
                  <div className="p-4 bg-surface-raised rounded-button">
                    <p className="text-xs text-ink-muted mb-1">XLM Balance</p>
                    <p className="text-2xl font-bold tabular-nums">{parseFloat(balance.xlmBalance).toFixed(4)}</p>
                  </div>
                </div>

                {/* Fund Wallet Button */}
                {parseFloat(balance.usdcBalance) === 0 && balance.stellarAddress && (
                  <div className="mb-4 p-4 bg-yellow-50 border border-yellow-200 rounded-button">
                    <div className="flex items-start gap-3">
                      <AlertTriangle className="w-5 h-5 text-yellow-600 mt-0.5 shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-yellow-900 mb-1">Wallet Not Funded</p>
                        <p className="text-xs text-yellow-800 mb-3">
                          This wallet needs USDC trustline and funding to process payments.
                        </p>
                        <div className="flex gap-2">
                          <button
                            onClick={() => window.open(`https://laboratory.stellar.org/#?network=test`, '_blank')}
                            className="text-xs px-3 py-1.5 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 transition-colors font-medium"
                          >
                            Setup Trustline & Fund
                          </button>
                          <button
                            onClick={() => {
                              if (balance.stellarAddress) {
                                navigator.clipboard.writeText(balance.stellarAddress);
                                toast.success('Address copied to clipboard');
                              }
                            }}
                            className="text-xs px-3 py-1.5 border border-yellow-600 text-yellow-900 rounded-lg hover:bg-yellow-100 transition-colors font-medium"
                          >
                            Copy Address
                          </button>
                        </div>
                        <div className="mt-3 pt-3 border-t border-yellow-200">
                          <p className="text-xs text-yellow-800 font-semibold mb-1.5">Quick Setup Instructions:</p>
                          <ol className="text-xs text-yellow-800 space-y-1 list-decimal list-inside">
                            <li>Click "Setup Trustline & Fund" to open Stellar Laboratory</li>
                            <li>Create trustline to USDC issuer: <code className="bg-yellow-100 px-1 rounded text-[10px]">GBBD47...ZLLFLA5</code></li>
                            <li>Fund wallet with test USDC from friendbot or faucet</li>
                            <li>Refresh this page to see updated balance</li>
                          </ol>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {isOperator ? (
                  <button
                    onClick={handleCreateWithdrawal}
                    className="btn-primary w-full text-sm"
                    disabled={parseFloat(balance.usdcBalance) === 0}
                  >
                    <ArrowUpRight className="w-4 h-4" />
                    Create Withdrawal
                  </button>
                ) : (
                  <div className="p-3 bg-surface-raised rounded-button text-center">
                    <p className="text-xs text-ink-muted">
                      Only Operators and Admins can create withdrawals
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Column: Approvals */}
          <div className="space-y-6">
            <div className="card p-5">
              <div className="flex items-center gap-2 mb-4">
                <Shield className="w-4 h-4 text-ink-secondary" />
                <p className="font-semibold text-sm">Pending Approvals</p>
                {approvals.filter(a => a.status === 'pending').length > 0 && (
                  <span className="badge badge-warning ml-auto text-xs">
                    {approvals.filter(a => a.status === 'pending').length}
                  </span>
                )}
              </div>

              {approvals.length === 0 ? (
                <div className="text-center py-8">
                  <CheckCircle2 className="w-8 h-8 text-ink-muted mx-auto mb-2" />
                  <p className="text-xs text-ink-secondary">No pending approvals</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {approvals.map((approval) => (
                    <div
                      key={approval.id}
                      className={cn(
                        'p-3 rounded-button border text-sm',
                        approval.status === 'pending' ? 'border-warning/20 bg-warning-bg' :
                        approval.status === 'approved' || approval.status === 'executed' ? 'border-success/20 bg-success-bg' :
                        'border-danger/20 bg-danger-bg'
                      )}
                    >
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <p className="font-medium text-sm">
                            {parseFloat(approval.amount).toFixed(2)} {approval.currency}
                          </p>
                          <p className="text-xs text-ink-muted mt-0.5">
                            {approval.currentApprovals}/{approval.requiredApprovers} approved
                          </p>
                        </div>
                        {approval.status === 'pending' ? (
                          <Clock className="w-4 h-4 text-warning" />
                        ) : (
                          <CheckCircle2 className="w-4 h-4 text-success" />
                        )}
                      </div>

                      {approval.approvalUrl && approval.status === 'pending' && (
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

                      {approval.txHash && (
                        <a
                          href={`https://stellar.expert/explorer/testnet/tx/${approval.txHash}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs text-ink-secondary hover:text-ink flex items-center gap-1 mt-1"
                        >
                          View Transaction
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Role Info */}
            <div className="card p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-ink-muted mb-2">
                Your Role
              </p>
              <div className={cn(
                'inline-flex items-center px-2 py-1 rounded-md text-xs font-medium',
                currentOrganization?.role === 'ADMIN' ? 'bg-purple-100 text-purple-800' :
                currentOrganization?.role === 'OPERATOR' ? 'bg-blue-100 text-blue-800' :
                currentOrganization?.role === 'APPROVER' ? 'bg-green-100 text-green-800' :
                'bg-gray-100 text-gray-800'
              )}>
                {currentOrganization?.role}
              </div>
              <div className="mt-3 text-xs text-ink-secondary space-y-1">
                {isAdmin && <p>✓ Manage wallets and members</p>}
                {isOperator && <p>✓ Create withdrawals</p>}
                {isApprover && <p>✓ Approve transactions</p>}
                <p>✓ View treasury data</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      {showCreateWallet && (
        <CreateWalletModal
          onClose={() => setShowCreateWallet(false)}
          onSuccess={() => {
            setShowCreateWallet(false);
            loadData();
          }}
          token={token!}
          organizationId={currentOrganization!.id}
        />
      )}

      {showWithdrawal && selectedWallet && (
        <WithdrawalModal
          wallet={selectedWallet}
          onClose={() => setShowWithdrawal(false)}
          onSuccess={() => {
            setShowWithdrawal(false);
            loadData();
          }}
          token={token!}
          organizationId={currentOrganization!.id}
        />
      )}

      {showMembers && (
        <MembersModal
          onClose={() => setShowMembers(false)}
          organizationId={currentOrganization!.id}
          token={token!}
        />
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// Create Wallet Modal
// ══════════════════════════════════════════════════════════════════════════════

interface CreateWalletModalProps {
  onClose: () => void;
  onSuccess: () => void;
  token: string;
  organizationId: string;
}

function CreateWalletModal({ onClose, onSuccess, token, organizationId }: CreateWalletModalProps) {
  const [name, setName] = useState('');
  const [creating, setCreating] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;

    setCreating(true);
    try {
      // Increase timeout to 30 seconds for MPC wallet creation
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Wallet creation is taking longer than expected. Please check Fystack dashboard.')), 30000)
      );
      
      const apiPromise = api.createMpcWallet(name.trim(), token, organizationId);
      
      const result = await Promise.race([apiPromise, timeoutPromise]) as any;
      
      if (result.success) {
        toast.success('Wallet creation initiated. Check Fystack dashboard for approval.');
        onSuccess();
      } else {
        const errorMsg = result.error?.message || result.message || 'Failed to create wallet';
        toast.error(errorMsg);
        console.error('[create-wallet] Error:', result);
      }
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Failed to create wallet';
      toast.error(errorMsg);
      console.error('[create-wallet] Exception:', error);
      setCreating(false); // Don't close modal on error
    } finally {
      if (!creating) return; // Already handled above
      setCreating(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold">Create MPC Wallet</h3>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Wallet Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Treasury Wallet"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
              disabled={creating}
            />
          </div>

          <div className="p-3 bg-blue-50 rounded-lg text-sm text-blue-800">
            <p>MPC wallet creation requires multi-party approval in Fystack dashboard.</p>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={creating}
              className="flex-1 btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creating || !name.trim()}
              className="flex-1 btn-primary"
            >
              {creating ? 'Creating...' : 'Create Wallet'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// Withdrawal Modal
// ══════════════════════════════════════════════════════════════════════════════

interface WithdrawalModalProps {
  wallet: MpcWallet;
  onClose: () => void;
  onSuccess: () => void;
  token: string;
  organizationId: string;
}

function WithdrawalModal({ wallet, onClose, onSuccess, token, organizationId }: WithdrawalModalProps) {
  const [asset, setAsset] = useState('USDC');
  const [amount, setAmount] = useState('');
  const [recipientAddress, setRecipientAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [creating, setCreating] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!amount || !recipientAddress) return;

    setCreating(true);
    try {
      const result = await api.createWithdrawal(
        wallet.id,
        {
          asset,
          amount,
          recipientAddress,
          notes: notes || undefined,
        },
        token,
        organizationId
      );

      if (result.success) {
        toast.success('Withdrawal created - awaiting approval');
        onSuccess();
      } else {
        toast.error(result.error?.message || 'Failed to create withdrawal');
      }
    } catch (error) {
      toast.error('Failed to create withdrawal');
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold">Create Withdrawal</h3>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Asset
            </label>
            <select
              value={asset}
              onChange={(e) => setAsset(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              disabled={creating}
            >
              <option value="USDC">USDC</option>
              <option value="XLM">XLM</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Amount
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="100.00"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              required
              disabled={creating}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Recipient Address
            </label>
            <input
              type="text"
              value={recipientAddress}
              onChange={(e) => setRecipientAddress(e.target.value)}
              placeholder="GXXX..."
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono text-sm"
              required
              disabled={creating}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Notes (optional)
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Purpose of withdrawal..."
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 resize-none"
              rows={3}
              disabled={creating}
            />
          </div>

          <div className="p-3 bg-yellow-50 rounded-lg text-sm text-yellow-800">
            <p>Withdrawal requires approval based on amount thresholds.</p>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={creating}
              className="flex-1 btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creating || !amount || !recipientAddress}
              className="flex-1 btn-primary"
            >
              {creating ? 'Creating...' : 'Create Withdrawal'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// Members Modal (Placeholder)
// ══════════════════════════════════════════════════════════════════════════════

interface MembersModalProps {
  onClose: () => void;
  organizationId: string;
  token: string;
}

function MembersModal({ onClose }: MembersModalProps) {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl shadow-xl max-w-2xl w-full p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold">Organization Members</h3>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="text-center py-12">
          <Users className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <p className="text-sm text-gray-600 mb-4">
            Member management UI coming in Phase 2D
          </p>
          <button onClick={onClose} className="btn-secondary">
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
