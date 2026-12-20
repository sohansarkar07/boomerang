import { Outlet, NavLink } from 'react-router-dom';
import {
  Home, ArrowUpRight, BarChart2, Zap,
  Shield, Menu, X, Building2, Wallet,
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

const NAV_ITEMS = [
  { to: '/dashboard', icon: Home, label: 'Dashboard' },
  { to: '/pay', icon: ArrowUpRight, label: 'Pay' },
  { to: '/analytics', icon: BarChart2, label: 'Analytics' },
  { to: '/institutional', icon: Building2, label: 'Institutional' },
  { to: '/demo', icon: Zap, label: 'Demo' },
];

export function Layout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { wallet, usdcBalance, balanceLoading, connect, disconnect, refreshBalance, onTestnet, connecting } = useWallet();
  const { isAuthenticated } = useAuth();

  async function handleConnect() {
    try {
      await connect();
      toast.success('Wallet connected');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Connection failed';
      // Show full error — no silent swallowing
      toast.error(msg, { duration: 6000 });
    }
  }

  async function handleDisconnect() {
    await disconnect();
    toast('Wallet disconnected', { icon: '👋' });
  }

  const Sidebar = (
    <aside className="w-60 bg-surface border-r border-border flex flex-col h-full">
      {/* Logo */}
      <div className="h-16 flex items-center px-6 border-b border-border shrink-0">
        <img src="/boomerang-logo.jpg" alt="Boomerang" className="h-11 w-auto" />
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {NAV_ITEMS.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-button text-sm font-medium',
                'transition-colors duration-150',
                isActive
                  ? 'bg-ink text-white'
                  : 'text-ink-secondary hover:bg-surface-raised hover:text-ink',
              )
            }
          >
            <Icon className="w-4 h-4 shrink-0" />
            {label}
          </NavLink>
        ))}
      </nav>

      {/* Wallet section */}
      <div className="p-3 border-t border-border shrink-0 space-y-3">
        {/* Auth section - shown first if authenticated */}
        {isAuthenticated && (
          <div className="pb-3 border-b border-border">
            <div className="mb-2">
              <OrganizationSelector />
            </div>
          </div>
        )}

        {/* Wallet connection */}
        {wallet.connected ? (
          <div className="space-y-1">
            {/* Network warning if not on testnet */}
            {!onTestnet && (
              <div className="flex items-center gap-1.5 px-3 py-2 rounded-button bg-warning-bg border border-warning/20 mb-2">
                <AlertTriangle className="w-3 h-3 text-warning shrink-0" />
                <p className="text-xs text-warning font-medium">Switch to Testnet in Varial</p>
              </div>
            )}

            {/* Connected wallet card */}
            <div className="px-3 py-2.5 rounded-button bg-surface-raised">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 min-w-0">
                  <div className={cn(
                    'w-2 h-2 rounded-full shrink-0',
                    onTestnet ? 'bg-success' : 'bg-warning',
                  )} />
                  <span className="text-xs font-mono text-ink truncate">
                    {formatPublicKey(wallet.publicKey)}
                  </span>
                </div>
                <div className="flex items-center gap-1 ml-1">
                  <button
                    onClick={refreshBalance}
                    disabled={balanceLoading}
                    className="p-1 text-ink-muted hover:text-ink transition-colors rounded"
                    title="Refresh balance"
                  >
                    <RefreshCw className={cn('w-3 h-3', balanceLoading && 'animate-spin')} />
                  </button>
                  <button
                    onClick={handleDisconnect}
                    className="p-1 text-ink-muted hover:text-danger transition-colors rounded"
                    title="Disconnect"
                  >
                    <LogOut className="w-3 h-3" />
                  </button>
                </div>
              </div>

              {/* Balances */}
              {usdcBalance !== null ? (
                <div className="mt-2 space-y-0.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-ink-muted">USDC</span>
                    <span className="text-xs font-mono font-medium tabular-nums">
                      {parseFloat(usdcBalance).toFixed(2)}
                    </span>
                  </div>
                </div>
              ) : balanceLoading ? (
                <p className="text-[11px] text-ink-muted mt-1.5">Loading balance…</p>
              ) : (
                <p className="text-[11px] text-ink-muted mt-1.5">No USDC trustline found</p>
              )}
            </div>

            {/* Network status */}
            <div className="flex items-center gap-1.5 px-3 py-1.5">
              <div className={cn(
                'w-1.5 h-1.5 rounded-full',
                onTestnet ? 'bg-success animate-pulse' : 'bg-warning',
              )} />
              <p className="text-[11px] text-ink-muted">
                {onTestnet ? 'Stellar Testnet' : (wallet.network ?? 'Unknown network')}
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
                className="flex items-center gap-2 px-3 py-2 rounded-button text-xs text-ink-muted hover:text-ink hover:bg-surface-raised transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Install Varial wallet
              </a>
            )}
            <button
              onClick={handleConnect}
              disabled={connecting}
              className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-button
                         bg-ink text-white text-sm font-medium hover:bg-ink/90
                         transition-colors duration-150 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {connecting
                ? <Loader2 className="w-4 h-4 animate-spin" />
                : <Wallet className="w-4 h-4" />
              }
              {connecting ? 'Opening Varial…' : 'Connect Varial'}
            </button>
            <p className="text-[11px] text-ink-muted text-center px-2">
              Requires the Varial browser extension
            </p>
          </div>
        )}
      </div>
    </aside>
  );

  return (
    <div className="min-h-screen bg-canvas flex">
      {/* Desktop sidebar */}
      <div className="hidden lg:flex lg:flex-shrink-0">
        {Sidebar}
      </div>

      {/* Mobile sidebar drawer */}
      {mobileOpen && (
        <>
          <div
            className="fixed inset-0 z-20 bg-black/20 lg:hidden"
            onClick={() => setMobileOpen(false)}
          />
          <div className="fixed inset-y-0 left-0 z-30 lg:hidden flex">
            {Sidebar}
          </div>
        </>
      )}

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile header */}
        <header className="lg:hidden h-14 flex items-center px-4 border-b border-border bg-surface shrink-0">
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="p-1.5 rounded-button hover:bg-surface-raised transition-colors"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <div className="ml-3">
            <img src="/boomerang-logo.jpg" alt="Boomerang" className="h-9 w-auto" />
          </div>
          
          {/* Mobile header right side */}
          <div className="ml-auto flex items-center gap-2">
            {isAuthenticated ? (
              <UserMenu />
            ) : !wallet.connected ? (
              <button
                onClick={handleConnect}
                disabled={connecting}
                className="btn-primary text-xs py-1.5 disabled:opacity-60"
              >
                {connecting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wallet className="w-3.5 h-3.5" />}
                {connecting ? 'Opening…' : 'Connect'}
              </button>
            ) : null}
          </div>
        </header>

        {/* Desktop header - add user menu */}
        <header className="hidden lg:flex h-14 items-center justify-end px-6 border-b border-border bg-surface shrink-0">
          {isAuthenticated && <UserMenu />}
        </header>

        <main className="flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
