/**
 * Institutional Treasury Page - Creative Agency / Fintech Redesign
 * 
 * Bold, modern design with lime green accents and clean typography
 */

import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { 
  Wallet, ArrowUpRight, Plus, RefreshCw, Users, Eye, EyeOff,
  TrendingUp, Clock, CheckCircle2, AlertTriangle, X, ArrowRight,
  Home, Compass, User
} from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { useOrganization } from '@/lib/organization-context';
import { cn } from '@/lib/cn';
import toast from 'react-hot-toast';
import { PageHeader } from '@/components/PageHeader';
import '../styles/institutional-redesign.css';

// ══════════════════════════════════════════════════════════════════════════════
// Types
// ══════════════════════════════════════════════════════════════════════════════

interface MpcWallet {
  id: string;
  name: string;
  fystackWalletId: string;
  stellarPublicKey: string | null;
  status: 'pending' | 'active' | 'failed';
  network: string;
  createdAt: string;
}

interface Balance {
  walletId: string;
  usdcBalance: string;
  xlmBalance: string;
  network: string;
  stellarAddress?: string | null;
}

export function InstitutionalPageRedesign() {
  const navigate = useNavigate();
  const { token, isAuthenticated } = useAuth();
  const { currentOrganization, isAdmin, isOperator, organizations } = useOrganization();

  // Debug logging
  console.log('[InstitutionalPage] Render - isAdmin:', isAdmin, 'currentOrg:', currentOrganization?.name);

  // State
  const [wallets, setWallets] = useState<MpcWallet[]>([]);
  const [selectedWallet, setSelectedWallet] = useState<MpcWallet | null>(null);
  const [balance, setBalance] = useState<{ usdc: string; xlm: string }>({ usdc: '0.00', xlm: '0' });
  const [hideBalance, setHideBalance] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showWithdrawalModal, setShowWithdrawalModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newWalletName, setNewWalletName] = useState('');
  const [syncing, setSyncing] = useState(false);

  // ════════════════════════════════════════════════════════════════════════════
  // Data Loading
  // ════════════════════════════════════════════════════════════════════════════

  async function loadData() {
    if (!token || !currentOrganization) return;

    try {
      const [walletsRes, balanceRes] = await Promise.all([
        api.listMpcWallets(token, currentOrganization.id),
        api.getInstitutionalBalance(token, currentOrganization.id).catch(() => null),
      ]);

      if (walletsRes.success) {
        const walletList = (walletsRes as { success: true; data: MpcWallet[] }).data;
        setWallets(walletList);
        
        if (!selectedWallet && walletList.length > 0) {
          setSelectedWallet(walletList[0]);
        }
      }

      if (balanceRes && (balanceRes as any).success) {
        const bal = (balanceRes as any).data;
        setBalance({
          usdc: bal.usdcBalance || '0.00',
          xlm: bal.xlmBalance || '0',
        });
      }
    } catch (error) {
      console.error('[treasury] Failed to load data:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    console.log('[InstitutionalPage] Effect triggered - token:', !!token, 'org:', currentOrganization?.name);
    if (token && currentOrganization) {
      console.log('[InstitutionalPage] Loading data for org:', currentOrganization.id);
      loadData();
    } else {
      console.log('[InstitutionalPage] Not loading - missing token or org');
    }
  }, [token, currentOrganization]);

  async function handleRefresh() {
    setRefreshing(true);
    await loadData();
  }

  // ════════════════════════════════════════════════════════════════════════════
  // Create Wallet
  // ════════════════════════════════════════════════════════════════════════════

  async function handleSyncWallets() {
    if (!token || !currentOrganization) {
      toast.error('Missing authentication or organization');
      return;
    }

    console.log('[treasury] Syncing wallets from Fystack');
    setSyncing(true);
    
    try {
      const res = await api.syncMpcWallets(token, currentOrganization.id);
      console.log('[treasury] Sync response:', res);

      if (res.success) {
        const data = (res as any).data;
        const imported = data.imported || 0;
        const skipped = data.skipped || 0;
        
        if (imported > 0) {
          toast.success(`Successfully imported ${imported} wallet${imported === 1 ? '' : 's'} from Fystack!`, { duration: 5000 });
          await loadData();
        } else if (skipped > 0) {
          toast(`All ${skipped} Fystack wallet${skipped === 1 ? ' is' : 's are'} already synced`, { duration: 4000 });
        } else {
          toast('No wallets found in Fystack', { duration: 4000 });
        }
      } else {
        const error = (res as any).error;
        console.error('[treasury] Sync failed:', error);
        toast.error(error?.message || 'Failed to sync wallets', { duration: 5000 });
      }
    } catch (error) {
      console.error('[treasury] Sync exception:', error);
      const errorMsg = error instanceof Error ? error.message : 'An unexpected error occurred';
      toast.error(errorMsg, { duration: 5000 });
    } finally {
      setSyncing(false);
    }
  }

  async function handleCreateWallet(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !currentOrganization) {
      toast.error('Missing authentication or organization');
      return;
    }
    
    if (!newWalletName.trim()) {
      toast.error('Please enter a wallet name');
      return;
    }

    console.log('[treasury] Creating wallet:', {
      name: newWalletName.trim(),
      orgId: currentOrganization.id,
      orgName: currentOrganization.name,
      hasToken: !!token
    });

    setCreating(true);
    try {
      const res = await api.createMpcWallet(newWalletName.trim(), token, currentOrganization.id);
      console.log('[treasury] Create wallet response:', res);

      if (res.success) {
        toast.success('MPC wallet created successfully!');
        setShowCreateModal(false);
        setNewWalletName('');
        await loadData();
      } else {
        const error = (res as any).error;
        console.error('[treasury] Create wallet failed:', error);
        
        // Show specific error messages
        if (error?.code === 'FYSTACK_WALLET_LIMIT' || error?.message?.includes('allows up to') || error?.message?.includes('Upgrade your plan')) {
          toast.error('Fystack Wallet Limit: You have reached the maximum number of wallets for your plan. Delete an existing wallet or upgrade your Fystack plan.', { duration: 8000 });
        } else if (error?.message?.includes('wallet-scoped') || error?.message?.includes('Wallet-scoped')) {
          toast.error('Fystack API key error: Please use a workspace-scoped API key', { duration: 6000 });
        } else if (error?.code === 'UNAUTHORIZED' || error?.code === 'INSUFFICIENT_PERMISSIONS') {
          toast.error('Permission denied: ' + (error?.message || 'You need admin access'), { duration: 5000 });
        } else if (error?.code === 'NETWORK_ERROR') {
          toast.error('Cannot reach API server. Is it running on port 3001?', { duration: 5000 });
        } else {
          toast.error(error?.message || 'Failed to create wallet', { duration: 5000 });
        }
      }
    } catch (error) {
      console.error('[treasury] Create wallet exception:', error);
      const errorMsg = error instanceof Error ? error.message : 'An unexpected error occurred';
      toast.error(errorMsg, { duration: 5000 });
    } finally {
      setCreating(false);
    }
  }

  // ════════════════════════════════════════════════════════════════════════════
  // Render
  // ════════════════════════════════════════════════════════════════════════════

  if (!isAuthenticated || !currentOrganization) {
    return (
      <div className="min-h-screen pb-28 lg:pb-10" style={{ background: 'linear-gradient(180deg, #C5E27A 0%, #A9D26A 100%)' }}>
        <div className="max-w-[1280px] mx-auto px-5 md:px-8 py-6 md:py-8">
          <div className="flex items-center justify-center min-h-[60vh]">
            <div className="text-center max-w-md">
              <div 
                className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6"
                style={{ background: 'white', boxShadow: '0 10px 40px rgba(0,0,0,0.1)' }}
              >
                <Wallet className="w-10 h-10" style={{ color: '#111' }} />
              </div>
              <h1 className="text-2xl md:text-3xl font-bold mb-3" style={{ letterSpacing: '-0.02em', color: '#111' }}>
                Institutional Treasury
              </h1>
              <p className="text-sm mb-6" style={{ color: '#7A7F7A' }}>
                {!isAuthenticated ? 'Please log in to access your treasury' : 'Loading organization...'}
              </p>
              {!isAuthenticated && (
                <button 
                  onClick={() => navigate('/login')} 
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full font-semibold transition-all"
                  style={{ background: '#111', color: 'white' }}
                >
                  Go to Login <ArrowRight className="w-4 h-4" />
                </button>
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

            <button className="flex flex-col items-center justify-center relative" aria-label="Explore">
              <div 
                className="w-11 h-11 rounded-full flex items-center justify-center"
                style={{ background: '#111' }}
              >
                <Compass className="w-5 h-5 text-white" />
              </div>
            </button>

            <Link to="/profile" className="flex flex-col items-center justify-center" aria-label="Profile">
              <User className="w-5 h-5" style={{ color: '#7A7F7A' }} />
              <span className="text-[10px] mt-1" style={{ color: '#7A7F7A' }}>Profile</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen pb-28 lg:pb-10" style={{ background: 'linear-gradient(180deg, #C5E27A 0%, #A9D26A 100%)' }}>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <svg
              className="animate-spin h-8 w-8 mx-auto mb-4"
              style={{ color: '#111' }}
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              />
            </svg>
            <p className="text-sm" style={{ color: '#111' }}>Loading treasury...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-28 lg:pb-10" style={{ background: 'linear-gradient(180deg, #C5E27A 0%, #A9D26A 100%)' }}>
      {/* Giant background text - hidden on mobile */}
      <div className="hidden lg:block giant-bg-text" style={{ top: '10%', left: '-5%' }}>
        treasury
      </div>

      {/* Main content */}
      <div className="max-w-[1280px] mx-auto px-5 md:px-8 py-6 md:py-8">
        
        {/* Page Header with Connect Wallet */}
        <PageHeader />
        
        {/* Header */}
        <div className="mb-6 md:mb-8">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider mb-2" style={{ color: '#7A7F7A' }}>
                MPC WALLET MANAGEMENT • {currentOrganization.role} ROLE
              </p>
              <h1 className="text-3xl md:text-5xl font-bold" style={{ letterSpacing: '-0.02em', color: '#111' }}>
                Institutional
                <br />
                <span style={{ color: '#3FB950' }}>Treasury</span>
              </h1>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                onClick={handleRefresh}
                disabled={refreshing}
                className="w-10 h-10 rounded-full flex items-center justify-center transition-all hover:bg-white focus:outline-none focus:ring-2 focus:ring-[#3FB950] focus:ring-offset-2"
                style={{ background: 'rgba(255,255,255,0.6)', border: '1px solid rgba(0,0,0,0.06)' }}
                aria-label="Refresh"
              >
                <RefreshCw className={cn('w-5 h-5', refreshing && 'animate-spin')} style={{ color: '#111' }} />
              </button>

              {isAdmin && (
                <button 
                  onClick={() => {
                    console.log('[treasury] Navigating to members, isAdmin:', isAdmin);
                    navigate('/institutional/members');
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold transition-all hover:scale-[1.02] active:scale-98 focus:outline-none focus:ring-2 focus:ring-[#3FB950] focus:ring-offset-2"
                  style={{ background: 'white', color: '#111', border: '1px solid rgba(0,0,0,0.06)' }}
                >
                  <Users className="w-4 h-4" />
                  <span className="hidden sm:inline">Members</span>
                </button>
              )}

              {isAdmin && (
                <button 
                  onClick={() => setShowCreateModal(true)} 
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold transition-all hover:scale-[1.02] active:scale-98 focus:outline-none focus:ring-2 focus:ring-[#3FB950] focus:ring-offset-2"
                  style={{ background: '#C6FF00', color: '#111' }}
                >
                  <Plus className="w-4 h-4" />
                  <span className="hidden sm:inline">Create Wallet</span>
                  <span className="sm:hidden">Create</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Balance Card - Full width on mobile, grid on desktop */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 md:gap-6 mb-6 md:mb-8">
          
          {/* Balance Card */}
          <div 
            className="lg:col-span-7 rounded-[28px] p-6 md:p-8 relative overflow-hidden"
            style={{ 
              background: 'linear-gradient(135deg, #0B1F12 0%, #1F6B3A 100%)',
              boxShadow: '0 20px 40px rgba(0,0,0,0.18)'
            }}
          >
            {/* Decorative $ */}
            <div 
              className="absolute right-0 top-1/2 -translate-y-1/2 text-[120px] md:text-[180px] font-bold select-none pointer-events-none"
              style={{ color: 'rgba(255,255,255,0.08)', lineHeight: 1 }}
            >
              $
            </div>

            <div className="relative z-10">
              <div className="flex items-start justify-between mb-6">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider mb-2" style={{ color: 'rgba(255,255,255,0.6)' }}>
                    TOTAL BALANCE
                  </p>
                  {selectedWallet && (
                    <div 
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium"
                      style={{ background: '#CFF5CF', color: '#2E7D32' }}
                    >
                      <div className="w-1.5 h-1.5 rounded-full bg-[#2E7D32]" />
                      {selectedWallet.status.toUpperCase()}
                    </div>
                  )}
                </div>
                <button
                  onClick={() => setHideBalance(!hideBalance)}
                  className="w-10 h-10 rounded-full flex items-center justify-center transition-all hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-[#3FB950] focus:ring-offset-2 focus:ring-offset-transparent"
                  style={{ background: 'rgba(255,255,255,0.1)' }}
                  aria-label={hideBalance ? 'Show balance' : 'Hide balance'}
                >
                  {hideBalance ? <EyeOff className="w-5 h-5 text-white" /> : <Eye className="w-5 h-5 text-white" />}
                </button>
              </div>

              {hideBalance ? (
                <div className="text-4xl md:text-[56px] font-bold text-white mb-4" style={{ letterSpacing: '-0.02em' }}>
                  ••••••
                </div>
              ) : (
                <div className="mb-4">
                  <div className="flex items-baseline gap-3 flex-wrap">
                    <span className="text-4xl md:text-[56px] font-bold text-white tabular-nums" style={{ letterSpacing: '-0.02em' }}>
                      {parseFloat(balance.usdc).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                    <span className="text-xl font-medium" style={{ color: '#9DB3A3' }}>USDC</span>
                  </div>
                  <p className="text-sm mt-2" style={{ color: 'rgba(255,255,255,0.7)' }}>
                    {parseFloat(balance.xlm).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} XLM available
                  </p>
                </div>
              )}

              {selectedWallet?.stellarPublicKey && (
                <div className="flex items-center gap-2 flex-wrap">
                  <div 
                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-mono"
                    style={{ background: 'rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.9)' }}
                  >
                    {selectedWallet.stellarPublicKey.slice(0, 4)}...{selectedWallet.stellarPublicKey.slice(-4)}
                  </div>
                </div>
              )}

              {/* Fund Wallet Button - Show when balance is 0 */}
              {selectedWallet && parseFloat(balance.usdc) === 0 && (
                <div className="mt-6 p-4 rounded-2xl" style={{ background: 'rgba(255,193,7,0.2)', border: '1px solid #FFD700' }}>
                  <div className="flex items-start gap-3 mb-3">
                    <AlertTriangle className="w-5 h-5 text-[#FFD700] mt-0.5 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-white mb-1">⚠️ Wallet Not Funded</p>
                      <p className="text-xs" style={{ color: 'rgba(255,255,255,0.9)' }}>
                        Setup USDC trustline and fund your wallet to start processing payments.
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        const url = selectedWallet.stellarPublicKey 
                          ? `https://laboratory.stellar.org/#account-creator?network=test`
                          : 'https://laboratory.stellar.org/#?network=test';
                        window.open(url, '_blank');
                        toast.success('Opening Stellar Laboratory...');
                      }}
                      className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full text-xs font-semibold transition-all hover:scale-[1.02] active:scale-98 focus:outline-none focus:ring-2 focus:ring-[#FFD700] focus:ring-offset-2 focus:ring-offset-transparent"
                      style={{ background: '#FFD700', color: '#111' }}
                    >
                      <Wallet className="w-4 h-4" />
                      Setup & Fund USDC
                    </button>
                    {selectedWallet.stellarPublicKey && (
                      <button
                        onClick={() => {
                          navigator.clipboard.writeText(selectedWallet.stellarPublicKey);
                          toast.success('Address copied!');
                        }}
                        className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full text-xs font-semibold transition-all hover:scale-[1.02] active:scale-98 focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-transparent"
                        style={{ background: 'rgba(255,255,255,0.2)', color: 'white', border: '1px solid rgba(255,255,255,0.4)' }}
                      >
                        Copy Address
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Quick Actions - Stack on mobile */}
          <div className="lg:col-span-5 grid grid-cols-2 gap-3 md:gap-4">
            <button 
              onClick={() => {
                if (!selectedWallet) {
                  toast.error('Please select a wallet first');
                  return;
                }
                if (parseFloat(balance.usdc) === 0) {
                  toast.error('Wallet balance is 0. Please fund your wallet first.');
                  return;
                }
                setShowWithdrawalModal(true);
              }}
              disabled={!selectedWallet || parseFloat(balance.usdc) === 0}
              className="h-[120px] rounded-[24px] flex flex-col items-center justify-center gap-3 transition-all hover:-translate-y-0.5 hover:shadow-xl active:scale-98 focus:outline-none focus:ring-2 focus:ring-[#3FB950] focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
              style={{ background: 'linear-gradient(135deg, #0B1F12 0%, #1F6B3A 100%)' }}
            >
              <div 
                className="w-12 h-12 rounded-full flex items-center justify-center"
                style={{ background: 'rgba(168,240,160,0.18)' }}
              >
                <ArrowUpRight className="w-5 h-5 text-white" />
              </div>
              <span className="text-sm font-medium text-white" style={{ letterSpacing: '-0.01em' }}>
                Send
              </span>
            </button>

            <button 
              onClick={() => navigate('/dashboard')}
              className="h-[120px] rounded-[24px] flex flex-col items-center justify-center gap-3 transition-all hover:-translate-y-0.5 hover:shadow-xl active:scale-98 focus:outline-none focus:ring-2 focus:ring-[#3FB950] focus:ring-offset-2"
              style={{ background: 'linear-gradient(135deg, #0B1F12 0%, #1F6B3A 100%)' }}
            >
              <div 
                className="w-12 h-12 rounded-full flex items-center justify-center"
                style={{ background: 'rgba(168,240,160,0.18)' }}
              >
                <TrendingUp className="w-5 h-5 text-white" />
              </div>
              <span className="text-sm font-medium text-white" style={{ letterSpacing: '-0.01em' }}>
                Analytics
              </span>
            </button>

            <button 
              onClick={() => navigate('/dashboard')}
              className="h-[120px] rounded-[24px] flex flex-col items-center justify-center gap-3 transition-all hover:-translate-y-0.5 hover:shadow-xl active:scale-98 focus:outline-none focus:ring-2 focus:ring-[#3FB950] focus:ring-offset-2"
              style={{ background: 'white' }}
            >
              <div 
                className="w-12 h-12 rounded-full flex items-center justify-center"
                style={{ background: '#C6FF00' }}
              >
                <Clock className="w-5 h-5" style={{ color: '#111' }} />
              </div>
              <span className="text-sm font-medium" style={{ color: '#111', letterSpacing: '-0.01em' }}>
                History
              </span>
            </button>

            <button 
              onClick={() => navigate('/institutional/members')}
              className="h-[120px] rounded-[24px] flex flex-col items-center justify-center gap-3 transition-all hover:-translate-y-0.5 hover:shadow-xl active:scale-98 focus:outline-none focus:ring-2 focus:ring-[#3FB950] focus:ring-offset-2"
              style={{ background: 'white' }}
            >
              <div 
                className="w-12 h-12 rounded-full flex items-center justify-center"
                style={{ background: '#C6FF00' }}
              >
                <Users className="w-5 h-5" style={{ color: '#111' }} />
              </div>
              <span className="text-sm font-medium" style={{ color: '#111', letterSpacing: '-0.01em' }}>
                Team
              </span>
            </button>
          </div>
        </div>

        {/* Wallets List */}
        <div 
          className="rounded-[28px] p-6 md:p-8"
          style={{ background: 'white' }}
        >
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-bold" style={{ letterSpacing: '-0.01em', color: '#111' }}>
              MPC Wallets
            </h2>
            {isAdmin && (
              <div className="flex items-center gap-3">
                <button 
                  onClick={handleSyncWallets}
                  disabled={syncing}
                  className="text-sm font-semibold hover:underline focus:outline-none focus:ring-2 focus:ring-[#3FB950] focus:ring-offset-2 rounded px-2 py-1 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5"
                  style={{ color: '#3FB950' }}
                >
                  <RefreshCw className={cn('w-3.5 h-3.5', syncing && 'animate-spin')} />
                  {syncing ? 'Syncing...' : 'Sync'}
                </button>
                <button 
                  onClick={() => setShowCreateModal(true)}
                  className="text-sm font-semibold hover:underline focus:outline-none focus:ring-2 focus:ring-[#3FB950] focus:ring-offset-2 rounded px-2 py-1"
                  style={{ color: '#3FB950' }}
                >
                  Add New
                </button>
              </div>
            )}
          </div>

          {wallets.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {wallets.map((wallet) => (
                <button
                  key={wallet.id}
                  onClick={() => setSelectedWallet(wallet)}
                  className={cn(
                    'p-4 md:p-5 rounded-2xl text-left transition-all hover:shadow-md focus:outline-none focus:ring-2 focus:ring-[#3FB950] focus:ring-offset-2',
                    selectedWallet?.id === wallet.id ? 'ring-2 ring-[#3FB950]' : ''
                  )}
                  style={{ background: '#F3F5EF' }}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <Wallet className="w-5 h-5" style={{ color: '#3FB950' }} />
                      <span className="font-semibold text-sm" style={{ color: '#111' }}>
                        {wallet.name}
                      </span>
                    </div>
                    <div 
                      className={cn(
                        'text-[10px] font-semibold px-2 py-0.5 rounded-full',
                        wallet.status === 'active' ? 'bg-[#CFF5CF] text-[#2E7D32]' :
                        wallet.status === 'pending' ? 'bg-[#FFF4CE] text-[#B54708]' :
                        'bg-[#FFE4E6] text-[#E5484D]'
                      )}
                    >
                      {wallet.status.toUpperCase()}
                    </div>
                  </div>
                  
                  {wallet.stellarPublicKey && (
                    <p className="text-xs font-mono truncate" style={{ color: '#7A7F7A' }}>
                      {wallet.stellarPublicKey}
                    </p>
                  )}
                  
                  <p className="text-xs mt-2" style={{ color: '#7A7F7A' }}>
                    {wallet.network} • Created {new Date(wallet.createdAt).toLocaleDateString()}
                  </p>
                </button>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <div 
                className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4"
                style={{ background: '#F3F5EF' }}
              >
                <Wallet className="w-8 h-8" style={{ color: '#7A7F7A' }} />
              </div>
              <p className="text-sm font-semibold mb-1" style={{ color: '#111' }}>
                No MPC wallets yet
              </p>
              <p className="text-sm mb-6" style={{ color: '#7A7F7A' }}>
                Create your first MPC wallet to get started
              </p>
              {isAdmin && (
                <button 
                  onClick={() => setShowCreateModal(true)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full font-semibold text-white transition-all hover:scale-[1.02] active:scale-98 focus:outline-none focus:ring-2 focus:ring-[#3FB950] focus:ring-offset-2"
                  style={{ background: 'linear-gradient(135deg, #0B1F12 0%, #1F6B3A 100%)' }}
                >
                  <Plus className="w-4 h-4" />
                  Create MPC Wallet
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Create Wallet Modal */}
      {showCreateModal && (
        <div 
          className="fixed inset-0 z-[100] flex items-center justify-center p-4"
          style={{ background: 'rgba(0,0,0,0.6)' }}
          onClick={() => setShowCreateModal(false)}
        >
          <div 
            className="max-w-md w-full rounded-[28px] p-6 md:p-8"
            style={{ background: 'white' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold" style={{ letterSpacing: '-0.01em', color: '#111' }}>
                Create MPC Wallet
              </h2>
              <button
                onClick={() => setShowCreateModal(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center transition-all hover:bg-[#F3F5EF] focus:outline-none focus:ring-2 focus:ring-[#3FB950]"
                aria-label="Close"
              >
                <X className="w-5 h-5" style={{ color: '#7A7F7A' }} />
              </button>
            </div>

            <form onSubmit={handleCreateWallet}>
              <div className="mb-6">
                <label className="text-xs font-semibold uppercase tracking-wider mb-2 block" style={{ color: '#7A7F7A' }}>
                  Wallet Name
                </label>
                <input
                  type="text"
                  value={newWalletName}
                  onChange={(e) => setNewWalletName(e.target.value)}
                  className="w-full px-4 py-3 rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#3FB950]"
                  style={{ background: '#F3F5EF', border: '1px solid rgba(0,0,0,0.06)', color: '#111' }}
                  placeholder="e.g., Treasury Main"
                  disabled={creating}
                  autoFocus
                />
                <p className="text-xs mt-2" style={{ color: '#7A7F7A' }}>
                  Choose a descriptive name for this wallet
                </p>
              </div>

              <div className="mb-6 p-4 rounded-2xl" style={{ background: '#E6F7EB', border: '1px solid rgba(63,185,80,0.2)' }}>
                <div className="flex items-start gap-2 text-xs" style={{ color: '#2E7D32' }}>
                  <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
                  <div>
                    <p className="font-semibold mb-1">Secure MPC Technology</p>
                    <p className="text-xs" style={{ color: '#4A7C4E' }}>
                      Your wallet will be created using Fystack's Multi-Party Computation (MPC) technology for enhanced security.
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  disabled={creating}
                  className="flex-1 px-5 py-3 rounded-full font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-[#3FB950] focus:ring-offset-2 disabled:opacity-50"
                  style={{ background: '#F3F5EF', color: '#111' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating || !newWalletName.trim()}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-[#3FB950] focus:ring-offset-2 disabled:opacity-50"
                  style={{ background: '#111', color: 'white' }}
                >
                  {creating ? (
                    <>
                      <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                      </svg>
                      Creating...
                    </>
                  ) : (
                    <>
                      <Plus className="w-4 h-4" />
                      Create Wallet
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Withdrawal Modal */}
      {showWithdrawalModal && selectedWallet && token && currentOrganization && (
        <div 
          className="fixed inset-0 z-[100] flex items-center justify-center p-4"
          style={{ background: 'rgba(0,0,0,0.6)' }}
          onClick={() => setShowWithdrawalModal(false)}
        >
          <div 
            className="max-w-md w-full rounded-[28px] p-6 md:p-8"
            style={{ background: 'white' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold" style={{ letterSpacing: '-0.01em', color: '#111' }}>
                Send Payment
              </h2>
              <button
                onClick={() => setShowWithdrawalModal(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center transition-all hover:bg-[#F3F5EF] focus:outline-none focus:ring-2 focus:ring-[#3FB950]"
                aria-label="Close"
              >
                <X className="w-5 h-5" style={{ color: '#7A7F7A' }} />
              </button>
            </div>

            <div className="mb-6 p-4 rounded-2xl" style={{ background: '#F3F5EF' }}>
              <p className="text-xs font-semibold uppercase tracking-wider mb-1" style={{ color: '#7A7F7A' }}>
                FROM WALLET
              </p>
              <p className="text-sm font-semibold" style={{ color: '#111' }}>
                {selectedWallet.name}
              </p>
              <p className="text-xs font-mono mt-1" style={{ color: '#7A7F7A' }}>
                {selectedWallet.stellarPublicKey?.slice(0, 8)}...{selectedWallet.stellarPublicKey?.slice(-8)}
              </p>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-2xl font-bold tabular-nums" style={{ color: '#111' }}>
                  {parseFloat(balance.usdc).toFixed(2)}
                </span>
                <span className="text-sm font-medium" style={{ color: '#7A7F7A' }}>USDC available</span>
              </div>
            </div>

            <form onSubmit={(e) => {
              e.preventDefault();
              toast.success('Withdrawal feature coming soon! Connect with Fystack MPC for multi-sig approvals.');
              setShowWithdrawalModal(false);
            }}>
              <div className="space-y-4 mb-6">
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider mb-2 block" style={{ color: '#7A7F7A' }}>
                    Recipient Address
                  </label>
                  <input
                    type="text"
                    className="w-full px-4 py-3 rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#3FB950]"
                    style={{ background: '#F3F5EF', border: '1px solid rgba(0,0,0,0.06)', color: '#111' }}
                    placeholder="GXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX"
                    required
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider mb-2 block" style={{ color: '#7A7F7A' }}>
                    Amount (USDC)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max={balance.usdc}
                    className="w-full px-4 py-3 rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#3FB950]"
                    style={{ background: '#F3F5EF', border: '1px solid rgba(0,0,0,0.06)', color: '#111' }}
                    placeholder="0.00"
                    required
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider mb-2 block" style={{ color: '#7A7F7A' }}>
                    Notes (Optional)
                  </label>
                  <textarea
                    rows={3}
                    className="w-full px-4 py-3 rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#3FB950]"
                    style={{ background: '#F3F5EF', border: '1px solid rgba(0,0,0,0.06)', color: '#111' }}
                    placeholder="Payment reference or memo..."
                  />
                </div>
              </div>

              <div className="mb-6 p-4 rounded-2xl" style={{ background: '#FFF4E6', border: '1px solid rgba(255,152,0,0.2)' }}>
                <div className="flex items-start gap-2 text-xs" style={{ color: '#E65100' }}>
                  <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
                  <p>
                    <strong>Multi-signature required:</strong> This transaction will require approval from authorized signers before execution.
                  </p>
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowWithdrawalModal(false)}
                  className="flex-1 px-5 py-3 rounded-full font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-[#3FB950] focus:ring-offset-2"
                  style={{ background: '#F3F5EF', color: '#111' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-[#3FB950] focus:ring-offset-2"
                  style={{ background: '#111', color: 'white' }}
                >
                  <ArrowUpRight className="w-4 h-4" />
                  Send Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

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

          <button className="flex flex-col items-center justify-center relative" aria-label="Explore">
            <div 
              className="w-11 h-11 rounded-full flex items-center justify-center"
              style={{ background: '#111' }}
            >
              <Compass className="w-5 h-5 text-white" />
            </div>
          </button>

          <Link to="/profile" className="flex flex-col items-center justify-center" aria-label="Profile">
            <User className="w-5 h-5" style={{ color: '#7A7F7A' }} />
            <span className="text-[10px] mt-1" style={{ color: '#7A7F7A' }}>Profile</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
