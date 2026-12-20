/**
 * Layout - Modern Redesign
 * 
 * Mobile-first layout with bottom navigation on mobile, minimal sidebar on desktop
 */

import { Outlet, NavLink, useLocation } from 'react-router-dom';
import {
  Home, TrendingUp, Compass, User, Building2, 
  ArrowUpRight, Zap, Menu, X, Shield, Wallet,
  LogOut, AlertTriangle, RefreshCw, ExternalLink, Loader2,
} from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/cn';
import { useWallet } from '@/lib/wallet-context';
import { useAuth } from '@/lib/auth-context';
import { formatPublicKey, isVarialInstalled } from '@/lib/wallet';
import { UserMenu } from '@/components/UserMenu';
import { OrganizationSelector } from '@/components/OrganizationSelector';
import toast from 'react-hot-toast';
import '../../styles/institutional-redesign.css';

const BOTTOM_NAV_ITEMS = [
  { to: '/dashboard', icon: Home, label: 'Home' },
  { to: '/analytics', icon: TrendingUp, label: 'Stats' },
  { to: '/institutional', icon: Compass, label: 'Explore' },
  { to: '/profile', icon: User, label: 'Profile' },
];

const SIDEBAR_NAV_ITEMS = [
  { to: '/dashboard', icon: Home, label: 'Dashboard' },
  { to: '/pay', icon: ArrowUpRight, label: 'Pay' },
  { to: '/analytics', icon: TrendingUp, label: 'Analytics' },
  { to: '/institutional', icon: Building2, label: 'Institutional' },
  { to: '/demo', icon: Zap, label: 'Demo' },
];

export function LayoutRedesign() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const { wallet, usdcBalance, balanceLoading, connect, disconnect, refreshBalance, onTestnet, connecting } = useWallet();
  const { isAuthenticated } = useAuth();

  async function handleConnect() {
    try {
      await connect();
      toast.success('Wallet connected');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Connection failed';
      toast.error(msg, { duration: 6000 });
    }
  }

  async function handleDisconnect() {
    await disconnect();
    toast('Wallet disconnected', { icon: '👋' });
  }

  // Check if current page should use mobile bottom nav layout
  const useMobileLayout = ['/dashboard', '/analytics', '/institutional'].includes(location.pathname);

  const DesktopSidebar = (
    <aside className="w-64 bg-black text-white flex flex-col h-full">
      {/* Logo */}
      <div className="h-16 flex items-center px-6 border-b border-white/10 shrink-0">
        <img src="/boomerang-logo.jpg" alt="Boomerang" className="h-12 w-auto" />
      </div>

      {/* Nav */}
      <nav className="flex-1 px-4 py-6 space-y-1 overflow-y-auto">
        {SIDEBAR_NAV_ITEMS.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium',
                'transition-all duration-200',
                isActive
                  ? 'bg-lime text-black'
                  : 'text-white/70 hover:bg-white/10 hover:text-white',
              )
            }
          >
            <Icon className="w-5 h-5 shrink-0" />
            {label}
          </NavLink>
        ))}
      </nav>

      {/* Wallet section */}
      <div className="p-4 border-t border-white/10 shrink-0 space-y-3">
        {/* Auth section */}
        {isAuthenticated && (
          <div className="pb-3 border-b border-white/10">
            <OrganizationSelector />
          </div>
        )}

        {/* Wallet connection */}
        {wallet.connected ? (
          <div className="space-y-2">
            {/* Network warning */}
            {!onTestnet && (
              <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-warning/20 border border-warning/30">
                <AlertTriangle className="w-4 h-4 text-warning shrink-0" />
                <p className="text-xs text-warning font-medium">Switch to Testnet</p>
              </div>
            )}

            {/* Connected wallet card */}
            <div className="px-3 py-3 rounded-xl bg-white/10">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div className={cn(
                    'w-2 h-2 rounded-full shrink-0',
                    onTestnet ? 'bg-lime' : 'bg-warning',
                  )} />
                  <span className="text-xs font-mono text-white/90 truncate">
                    {formatPublicKey(wallet.publicKey)}
                  </span>
                </div>
                <div className="flex items-center gap-1 ml-1">
                  <button
                    onClick={refreshBalance}
                    disabled={balanceLoading}
                    className="p-1 text-white/60 hover:text-white transition-colors rounded"
                    title="Refresh"
                  >
                    <RefreshCw className={cn('w-4 h-4', balanceLoading && 'animate-spin')} />
                  </button>
                  <button
                    onClick={handleDisconnect}
                    className="p-1 text-white/60 hover:text-danger transition-colors rounded"
                    title="Disconnect"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Balance */}
              {usdcBalance !== null ? (
                <div className="flex items-center justify-between">
                  <span className="text-xs text-white/60">USDC</span>
                  <span className="text-sm font-mono font-bold text-white">
                    {parseFloat(usdcBalance).toFixed(2)}
                  </span>
                </div>
              ) : balanceLoading ? (
                <p className="text-xs text-white/60">Loading…</p>
              ) : (
                <p className="text-xs text-white/60">No USDC</p>
              )}
            </div>

            {/* Network status */}
            <div className="flex items-center gap-2 px-3 py-1">
              <div className={cn(
                'w-2 h-2 rounded-full',
                onTestnet ? 'bg-lime animate-pulse' : 'bg-warning',
              )} />
              <p className="text-xs text-white/70">
                {onTestnet ? 'Stellar Testnet' : (wallet.network ?? 'Unknown')}
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            {!isVarialInstalled() && (
              <a
                href="https://varialwallet.com"
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-white/70 hover:text-white hover:bg-white/10 transition-colors"
              >
                <ExternalLink className="w-4 h-4" />
                Install Varial
              </a>
            )}
            <button
              onClick={handleConnect}
              disabled={connecting}
              className="btn-pill w-full bg-lime text-black hover:shadow-glow disabled:opacity-60"
            >
              {connecting
                ? <Loader2 className="w-5 h-5 animate-spin" />
                : <Wallet className="w-5 h-5" />
              }
              {connecting ? 'Opening…' : 'Connect Wallet'}
            </button>
          </div>
        )}
      </div>
    </aside>
  );

  return (
    <div className="min-h-screen bg-white flex">
      {/* Desktop sidebar - hidden on mobile */}
      <div className="hidden lg:flex lg:flex-shrink-0">
        {DesktopSidebar}
      </div>

      {/* Mobile sidebar drawer */}
      {mobileOpen && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/50 lg:hidden"
            onClick={() => setMobileOpen(false)}
          />
          <div className="fixed inset-y-0 left-0 z-50 lg:hidden flex">
            {DesktopSidebar}
          </div>
        </>
      )}

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile header - only show on pages WITHOUT bottom nav */}
        {!useMobileLayout && (
          <header className="lg:hidden h-16 flex items-center px-6 border-b border-line bg-white shrink-0">
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="btn-icon"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <div className="ml-4">
              <img src="/boomerang-logo.jpg" alt="Boomerang" className="h-10 w-auto" />
            </div>
            
            {isAuthenticated && (
              <div className="ml-auto">
                <UserMenu />
              </div>
            )}
          </header>
        )}

        {/* Desktop header */}
        <header className="hidden lg:flex h-14 items-center justify-end px-6 border-b border-line bg-white shrink-0">
          {isAuthenticated && <UserMenu />}
        </header>

        <main className="flex-1 overflow-y-auto">
          <Outlet />
        </main>

        {/* Mobile Bottom Navigation - only on specific pages */}
        {useMobileLayout && (
          <div className="lg:hidden fixed bottom-0 left-0 right-0 bg-white rounded-t-[32px] shadow-float px-6 py-4 z-50">
            <div className="flex items-center justify-around max-w-md mx-auto">
              {BOTTOM_NAV_ITEMS.map(({ to, icon: Icon, label }) => {
                const isActive = location.pathname === to;
                return (
                  <NavLink
                    key={to}
                    to={to}
                    className="flex flex-col items-center gap-1 transition-all relative"
                  >
                    {isActive ? (
                      <div className="absolute -top-2 w-14 h-14 bg-black rounded-full flex items-center justify-center">
                        <Icon className="w-6 h-6 text-white" />
                      </div>
                    ) : (
                      <>
                        <Icon className="w-6 h-6 text-grey" />
                        <span className="text-xs text-grey">{label}</span>
                      </>
                    )}
                  </NavLink>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
