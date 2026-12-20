/**
 * Dashboard Page - Polished Fintech Redesign
 * 
 * Lime-green + dark-forest-green theme with proper responsive behavior
 */

import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  Home, TrendingUp, Compass, User, Eye, EyeOff, 
  ArrowUpRight, Plus, Wallet, ExternalLink,
  Calendar, Bell, Search, ChevronRight, Loader2, Copy, Check, AlertTriangle
} from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { useWallet } from '@/lib/wallet-context';
import { api } from '@/lib/api';
import { cn } from '@/lib/cn';
import toast from 'react-hot-toast';
import { PageHeader } from '@/components/PageHeader';
import '../styles/institutional-redesign.css';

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

export function DashboardPageRedesign() {
  const { user } = useAuth();
  const { wallet, usdcBalance, xlmBalance, balanceLoading, connect, connecting } = useWallet();
  const [hideBalance, setHideBalance] = useState(false);
  const [activeTab, setActiveTab] = useState<'home' | 'stats' | 'explore' | 'profile'>('home');
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!wallet.connected || !wallet.publicKey) return;

    setLoading(true);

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
        if (statsRes.success) setStats((statsRes as { success: true; data: DashboardStats }).data);
        if (paymentsRes.success) setPayments((paymentsRes as { success: true; data: Payment[] }).data ?? []);
      })
      .catch((err) => {
        console.error('[dashboard] Load error:', err);
      })
      .finally(() => setLoading(false));
  }, [wallet.connected, wallet.publicKey]);

  const handleCopyAddress = () => {
    if (wallet.publicKey) {
      navigator.clipboard.writeText(wallet.publicKey);
      setCopied(true);
      toast.success('Address copied!');
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const quickActions = [
    { icon: ArrowUpRight, label: 'Send', color: 'green', to: '/pay' },
    { icon: Plus, label: 'Add Funds', color: 'green', to: '/setup' },
    { icon: Wallet, label: 'Wallets', color: 'green', to: '/institutional' },
    { icon: ExternalLink, label: 'More', color: 'white', to: '/demo' },
  ];

  // Not connected — show connect prompt
  if (!wallet.connected) {
    return (
      <div className="min-h-screen flex items-center justify-center px-6" style={{ background: 'linear-gradient(180deg, #C5E27A 0%, #A9D26A 100%)' }}>
        <div className="text-center max-w-md">
          <div className="w-20 h-20 rounded-2xl flex items-center justify-center mx-auto mb-6" style={{ background: 'linear-gradient(135deg, #0B1F12 0%, #1F6B3A 100%)' }}>
            <Wallet className="w-10 h-10" style={{ color: '#C6FF00' }} />
          </div>
          <h1 className="text-2xl font-bold mb-3" style={{ letterSpacing: '-0.01em' }}>Connect your wallet</h1>
          <p className="text-sm mb-6" style={{ color: '#7A7F7A' }}>
            Connect your Varial wallet to view your payment history and make
            cross-border payments.
          </p>
          <button 
            onClick={connect} 
            disabled={connecting}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full font-semibold text-white transition-all hover:scale-[1.02] active:scale-98 disabled:opacity-60"
            style={{ background: 'linear-gradient(135deg, #0B1F12 0%, #1F6B3A 100%)' }}
          >
            {connecting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Wallet className="w-5 h-5" />}
            {connecting ? 'Opening Varial…' : 'Connect Varial'}
          </button>
          <p className="text-xs mt-4" style={{ color: '#7A7F7A' }}>
            Don't have Varial?{' '}
            <a
              href="https://varialwallet.com"
              target="_blank"
              rel="noreferrer"
              className="underline hover:no-underline"
              style={{ color: '#3FB950' }}
            >
              Download it here
            </a>
          </p>
        </div>
      </div>
    );
  }

  const hasUsdcTrustline = usdcBalance !== null;
  const hasXlm = xlmBalance !== null && parseFloat(xlmBalance) > 1; // Need at least 1 XLM

  return (
    <div className="min-h-screen pb-28 lg:pb-10" style={{ background: 'linear-gradient(180deg, #C5E27A 0%, #A9D26A 100%)' }}>
      {/* Main Content */}
      <div className="max-w-[1280px] mx-auto px-5 md:px-8 py-6 md:py-8">
        
        {/* Page Header with Connect Wallet */}
        <PageHeader />
        
        {/* Greeting Row */}
        <div className="flex items-center justify-between mb-6 md:mb-8">
          {/* Left: Avatar & Greeting */}
          <div className="flex items-center gap-3 md:gap-4">
            <div 
              className="w-14 h-14 rounded-full flex items-center justify-center text-white font-bold text-xl"
              style={{ background: 'linear-gradient(135deg, #3FB950 0%, #1F6B3A 100%)' }}
            >
              {user?.name?.[0] || user?.email?.[0] || wallet.publicKey?.[0] || 'U'}
            </div>
            <div>
              <p className="text-[13px] font-medium" style={{ color: '#7A7F7A' }}>Good Morning</p>
              <p className="text-lg font-bold" style={{ letterSpacing: '-0.01em', color: '#111' }}>
                {user?.name || 'User'}
              </p>
            </div>
          </div>

          {/* Right: Icon Buttons */}
          <div className="hidden md:flex items-center gap-2">
            <button 
              className="w-11 h-11 rounded-full flex items-center justify-center transition-all hover:bg-white"
              style={{ background: 'rgba(255,255,255,0.6)', border: '1px solid rgba(0,0,0,0.06)' }}
              aria-label="Search"
            >
              <Search className="w-5 h-5" style={{ color: '#111' }} />
            </button>
            <button 
              className="w-11 h-11 rounded-full flex items-center justify-center transition-all hover:bg-white"
              style={{ background: 'rgba(255,255,255,0.6)', border: '1px solid rgba(0,0,0,0.06)' }}
              aria-label="Calendar"
            >
              <Calendar className="w-5 h-5" style={{ color: '#111' }} />
            </button>
            <button 
              className="w-11 h-11 rounded-full flex items-center justify-center transition-all hover:bg-white"
              style={{ background: 'rgba(255,255,255,0.6)', border: '1px solid rgba(0,0,0,0.06)' }}
              aria-label="Notifications"
            >
              <Bell className="w-5 h-5" style={{ color: '#111' }} />
            </button>
          </div>
        </div>

        {/* Setup Required Warning - Show if missing XLM or USDC trustline */}
        {(!hasXlm || !hasUsdcTrustline) && (
          <div 
            className="rounded-[28px] p-6 md:p-8 mb-6 md:mb-8"
            style={{ background: 'rgba(255, 165, 0, 0.1)', border: '2px solid rgba(255, 165, 0, 0.3)' }}
          >
            <div className="flex items-start gap-4">
              <div 
                className="w-12 h-12 rounded-full flex items-center justify-center shrink-0"
                style={{ background: 'rgba(255, 165, 0, 0.2)' }}
              >
                <AlertTriangle className="w-6 h-6" style={{ color: '#ff8c00' }} />
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-bold mb-2" style={{ letterSpacing: '-0.01em', color: '#111' }}>
                  Wallet Setup Required
                </h3>
                <p className="text-sm mb-4" style={{ color: '#7A7F7A' }}>
                  Your wallet needs to be set up before you can make payments.
                </p>
                
                <div className="space-y-3">
                  {!hasXlm && (
                    <div className="flex items-center justify-between p-4 rounded-2xl" style={{ background: 'white' }}>
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: '#FFF4CE' }}>
                          <span className="text-lg">⭐</span>
                        </div>
                        <div>
                          <p className="text-sm font-semibold" style={{ color: '#111' }}>Fund with XLM</p>
                          <p className="text-xs" style={{ color: '#7A7F7A' }}>Required for transaction fees</p>
                        </div>
                      </div>
                      <a
                        href={`https://laboratory.stellar.org/#account-creator?network=test`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold transition-all hover:scale-[1.02] active:scale-98 focus:outline-none focus:ring-2 focus:ring-[#3FB950] focus:ring-offset-2"
                        style={{ background: 'linear-gradient(135deg, #0B1F12 0%, #1F6B3A 100%)', color: 'white' }}
                      >
                        Fund Now
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    </div>
                  )}
                  
                  {!hasUsdcTrustline && (
                    <div className="flex items-center justify-between p-4 rounded-2xl" style={{ background: 'white' }}>
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: '#FFF4CE' }}>
                          <span className="text-lg">💰</span>
                        </div>
                        <div>
                          <p className="text-sm font-semibold" style={{ color: '#111' }}>Add USDC Trustline</p>
                          <p className="text-xs" style={{ color: '#7A7F7A' }}>Required to hold USDC</p>
                        </div>
                      </div>
                      <Link
                        to="/setup"
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold transition-all hover:scale-[1.02] active:scale-98 focus:outline-none focus:ring-2 focus:ring-[#3FB950] focus:ring-offset-2"
                        style={{ background: 'linear-gradient(135deg, #0B1F12 0%, #1F6B3A 100%)', color: 'white' }}
                      >
                        Setup
                        <ChevronRight className="w-4 h-4" />
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Balance Card */}
        <div 
          className="rounded-[32px] p-6 md:p-8 mb-6 md:mb-8 relative overflow-hidden"
          style={{ 
            background: 'linear-gradient(135deg, #0B1F12 0%, #1F6B3A 100%)',
            boxShadow: '0 20px 40px rgba(0,0,0,0.18), inset 0 1px 0 rgba(255,255,255,0.1)'
          }}
        >
          {/* Decorative Element */}
          <div 
            className="absolute right-0 top-1/2 -translate-y-1/2 text-[180px] font-bold select-none pointer-events-none hidden md:block"
            style={{ color: 'rgba(255,255,255,0.08)', lineHeight: 1 }}
          >
            $
          </div>

          <div className="relative z-10">
            {/* Top Row: Label & Eye Button */}
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <p className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'rgba(255,255,255,0.6)' }}>
                  Wallet Balance · Testnet
                </p>
                <div 
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium"
                  style={{ background: '#CFF5CF', color: '#2E7D32' }}
                >
                  <div className="w-1.5 h-1.5 rounded-full bg-[#2E7D32]" />
                  ACTIVE
                </div>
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

            {/* Balance Display */}
            <div className="mb-6">
              {balanceLoading ? (
                <div className="text-4xl md:text-[56px] font-bold text-white" style={{ letterSpacing: '-0.02em' }}>
                  Loading...
                </div>
              ) : hideBalance ? (
                <div className="text-4xl md:text-[56px] font-bold text-white" style={{ letterSpacing: '-0.02em' }}>
                  ••••••
                </div>
              ) : usdcBalance !== null ? (
                <div className="flex items-baseline gap-3">
                  <span className="text-4xl md:text-[56px] font-bold text-white tabular-nums" style={{ letterSpacing: '-0.02em' }}>
                    {parseFloat(usdcBalance).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                  <span className="text-xl font-medium" style={{ color: '#9DB3A3' }}>USDC</span>
                </div>
              ) : (
                <div>
                  <div className="text-4xl md:text-[56px] font-bold text-white mb-2" style={{ letterSpacing: '-0.02em' }}>
                    No USDC
                  </div>
                  <p className="text-sm" style={{ color: 'rgba(255,255,255,0.7)' }}>
                    Add a USDC trustline to your wallet
                  </p>
                </div>
              )}
              
              {xlmBalance && !hideBalance && (
                <p className="text-sm mt-2" style={{ color: 'rgba(255,255,255,0.7)' }}>
                  {parseFloat(xlmBalance).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} XLM available for fees
                </p>
              )}
            </div>

            {/* Wallet Address */}
            {wallet.publicKey && (
              <div className="flex items-center gap-2">
                <div 
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-mono"
                  style={{ background: 'rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.9)' }}
                >
                  {wallet.publicKey.slice(0, 4)}...{wallet.publicKey.slice(-4)}
                </div>
                <button
                  onClick={handleCopyAddress}
                  className="w-8 h-8 rounded-full flex items-center justify-center transition-all hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-[#3FB950] focus:ring-offset-2 focus:ring-offset-transparent"
                  style={{ background: 'rgba(255,255,255,0.1)' }}
                  aria-label="Copy address"
                >
                  {copied ? <Check className="w-4 h-4 text-[#C6FF00]" /> : <Copy className="w-4 h-4 text-white" />}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6 md:mb-8">
          {quickActions.map((action, i) => (
            <Link
              key={i}
              to={action.to}
              className="h-[120px] rounded-[24px] flex flex-col items-center justify-center gap-3 transition-all hover:-translate-y-0.5 hover:shadow-xl active:scale-98 focus:outline-none focus:ring-2 focus:ring-[#3FB950] focus:ring-offset-2"
              style={action.color === 'green' ? {
                background: 'linear-gradient(135deg, #0B1F12 0%, #1F6B3A 100%)'
              } : {
                background: 'white'
              }}
            >
              <div 
                className="w-12 h-12 rounded-full flex items-center justify-center"
                style={action.color === 'green' ? {
                  background: 'rgba(168,240,160,0.18)'
                } : {
                  background: '#C6FF00'
                }}
              >
                <action.icon 
                  className="w-5 h-5" 
                  style={{ color: action.color === 'green' ? 'white' : '#111' }} 
                />
              </div>
              <span 
                className="text-sm font-medium"
                style={{ 
                  color: action.color === 'green' ? 'white' : '#111',
                  letterSpacing: '-0.01em'
                }}
              >
                {action.label}
              </span>
            </Link>
          ))}
        </div>

        {/* Payment History Card */}
        <div 
          className="rounded-[28px] p-6 md:p-8"
          style={{ background: 'white' }}
        >
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-bold" style={{ letterSpacing: '-0.01em', color: '#111' }}>
              Payment History
            </h2>
            <Link 
              to="/analytics" 
              className="text-sm font-semibold hover:underline focus:outline-none focus:ring-2 focus:ring-[#3FB950] focus:ring-offset-2 rounded px-2 py-1"
              style={{ color: '#3FB950' }}
            >
              See All
            </Link>
          </div>
          
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="animate-pulse flex items-center gap-3 py-2">
                  <div className="w-11 h-11 rounded-full" style={{ background: '#F3F5EF' }} />
                  <div className="flex-1 space-y-2">
                    <div className="h-3 rounded w-32" style={{ background: '#F3F5EF' }} />
                    <div className="h-2.5 rounded w-20" style={{ background: '#F3F5EF' }} />
                  </div>
                  <div className="h-3 rounded w-20" style={{ background: '#F3F5EF' }} />
                </div>
              ))}
            </div>
          ) : payments.length > 0 ? (
            <div className="space-y-1">
              {payments.slice(0, 5).map((p) => {
                const cfg = STATE_CONFIG[p.state] ?? STATE_CONFIG['CREATED']!;
                return (
                  <Link
                    key={p.id}
                    to={`/payments/${p.id}`}
                    className="flex items-center gap-3 p-3 rounded-2xl transition-all hover:bg-[#F3F5EF] focus:outline-none focus:ring-2 focus:ring-[#3FB950] focus:ring-offset-2"
                  >
                    <div 
                      className="w-11 h-11 rounded-full flex items-center justify-center shrink-0"
                      style={{ background: '#F3F5EF' }}
                    >
                      <ArrowUpRight className="w-5 h-5" style={{ color: '#3FB950' }} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold truncate" style={{ color: '#111' }}>
                        Bank {p.recipientBankBin} · ···{p.recipientAccountNumber.slice(-4)}
                      </p>
                      <p className="text-xs" style={{ color: '#7A7F7A' }}>
                        {new Date(p.createdAt).toLocaleDateString('en-GB', {
                          day: '2-digit', month: 'short', year: 'numeric',
                        })}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-bold tabular-nums" style={{ color: '#111' }}>
                        {Number(p.usdcAmount).toFixed(2)}
                      </p>
                      <p className={cn('text-xs font-medium', cfg.color)}>
                        {cfg.label}
                      </p>
                    </div>
                  </Link>
                );
              })}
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
                No transactions yet
              </p>
              <p className="text-sm mb-6" style={{ color: '#7A7F7A' }}>
                Your payment history will appear here
              </p>
              <Link 
                to="/pay" 
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full font-semibold text-white transition-all hover:scale-[1.02] active:scale-98 focus:outline-none focus:ring-2 focus:ring-[#3FB950] focus:ring-offset-2"
                style={{ background: 'linear-gradient(135deg, #0B1F12 0%, #1F6B3A 100%)' }}
              >
                <Plus className="w-4 h-4" />
                Make first payment
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Navigation - Mobile Only */}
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
          <Link
            to="/dashboard"
            className="flex flex-col items-center justify-center relative focus:outline-none focus:ring-2 focus:ring-[#3FB950] focus:ring-inset"
            aria-label="Home"
          >
            {activeTab === 'home' ? (
              <div 
                className="w-11 h-11 rounded-full flex items-center justify-center"
                style={{ background: '#111' }}
              >
                <Home className="w-5 h-5 text-white" />
              </div>
            ) : (
              <>
                <Home className="w-5 h-5" style={{ color: '#7A7F7A' }} />
                <span className="text-[10px] mt-1" style={{ color: '#7A7F7A' }}>Home</span>
              </>
            )}
          </Link>

          <Link
            to="/analytics"
            onClick={() => setActiveTab('stats')}
            className="flex flex-col items-center justify-center relative focus:outline-none focus:ring-2 focus:ring-[#3FB950] focus:ring-inset"
            aria-label="Stats"
          >
            <TrendingUp className="w-5 h-5" style={{ color: '#7A7F7A' }} />
            <span className="text-[10px] mt-1" style={{ color: '#7A7F7A' }}>Stats</span>
          </Link>

          <Link
            to="/institutional"
            onClick={() => setActiveTab('explore')}
            className="flex flex-col items-center justify-center relative focus:outline-none focus:ring-2 focus:ring-[#3FB950] focus:ring-inset"
            aria-label="Explore"
          >
            <Compass className="w-5 h-5" style={{ color: '#7A7F7A' }} />
            <span className="text-[10px] mt-1" style={{ color: '#7A7F7A' }}>Explore</span>
          </Link>

          <button
            onClick={() => setActiveTab('profile')}
            className="flex flex-col items-center justify-center relative focus:outline-none focus:ring-2 focus:ring-[#3FB950] focus:ring-inset"
            aria-label="Profile"
          >
            <Link to="/profile">
              <User className="w-5 h-5" style={{ color: '#7A7F7A' }} />
              <span className="text-[10px] mt-1" style={{ color: '#7A7F7A' }}>Profile</span>
            </Link>
          </button>
        </div>
      </div>
    </div>
  );
}
