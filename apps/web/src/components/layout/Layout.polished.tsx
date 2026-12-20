/**
 * Layout - Polished Design
 * 
 * Proper header + sidebar on desktop, bottom nav on mobile
 */

import { Outlet, NavLink, useLocation } from 'react-router-dom';
import {
  Home, ArrowUpRight, TrendingUp, Building2, Zap, Shield, ChevronDown, FileText, User
} from 'lucide-react';
import { cn } from '@/lib/cn';
import { useAuth } from '@/lib/auth-context';
import { UserMenu } from '@/components/UserMenu';
import '../../styles/institutional-redesign.css';

const SIDEBAR_NAV_ITEMS = [
  { to: '/dashboard', icon: Home, label: 'Home' },
  { to: '/pay', icon: ArrowUpRight, label: 'Pay' },
  { to: '/analytics', icon: TrendingUp, label: 'Analytics' },
  { to: '/institutional', icon: Building2, label: 'Institutional' },
  { to: '/documentation', icon: FileText, label: 'Documentation' },
  { to: '/demo', icon: Zap, label: 'Demo' },
];

export function LayoutPolished() {
  const location = useLocation();
  const { user, isAuthenticated } = useAuth();

  const DesktopSidebar = (
    <aside 
      className="hidden lg:flex w-[260px] flex-col h-screen fixed left-0 top-0"
      style={{ background: 'linear-gradient(180deg, #07140C 0%, #0E2616 100%)' }}
    >
      {/* Logo Block - 72px tall */}
      <div className="h-[72px] flex items-center px-6 shrink-0">
        <NavLink to="/" className="flex items-center gap-2 transition-opacity hover:opacity-80">
          <div className="w-2 h-2 rounded-full" style={{ background: '#C6FF00' }} />
          <span className="text-base font-bold tracking-tight" style={{ color: 'white', letterSpacing: '-0.01em' }}>
            BOOMERANG
          </span>
        </NavLink>
      </div>

      {/* Nav Items */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {SIDEBAR_NAV_ITEMS.map(({ to, icon: Icon, label }) => {
          const isActive = location.pathname === to;
          return (
            <NavLink
              key={to}
              to={to}
              className={cn(
                'relative flex items-center gap-3 h-12 px-5 rounded-xl text-sm font-medium transition-all',
                isActive
                  ? 'text-white'
                  : 'hover:bg-white/[0.06]'
              )}
              style={isActive ? {
                background: 'rgba(198, 255, 0, 0.12)',
                color: 'white'
              } : {
                color: '#9DB3A3'
              }}
            >
              {isActive && (
                <div 
                  className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-6 rounded-r"
                  style={{ background: '#C6FF00' }}
                />
              )}
              <Icon className="w-5 h-5 shrink-0" />
              <span style={{ letterSpacing: '-0.01em' }}>{label}</span>
            </NavLink>
          );
        })}
      </nav>
    </aside>
  );

  return (
    <div className="min-h-screen flex" style={{ background: 'white' }}>
      {/* Desktop Sidebar */}
      {DesktopSidebar}

      {/* Main Area */}
      <div className="flex-1 flex flex-col lg:ml-[260px]">
        {/* Fixed Header - Desktop only */}
        <header 
          className="hidden lg:flex sticky top-0 z-40 h-[72px] items-center justify-between px-8"
          style={{ 
            background: 'white',
            borderBottom: '1px solid #E8EBE4'
          }}
        >
          <div>
            {/* Page title will be set by each page component */}
          </div>
          
          {/* User Menu */}
          {isAuthenticated && user && (
            <UserMenu />
          )}
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto pb-20 lg:pb-0">
          <Outlet />
        </main>

        {/* Mobile Bottom Navigation */}
        <div 
          className="lg:hidden fixed bottom-0 left-0 right-0 z-50 flex justify-center"
          style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
        >
          <div 
            className="w-full max-w-[480px] h-[72px] rounded-t-[32px] grid grid-cols-5"
            style={{ 
              background: 'white',
              boxShadow: '0 -10px 30px rgba(0,0,0,0.08)'
            }}
          >
            <NavLink 
              to="/dashboard" 
              className={({ isActive }) => cn(
                "flex flex-col items-center justify-center transition-colors",
                isActive ? "text-[#111]" : "text-[#7A7F7A]"
              )}
              aria-label="Home"
            >
              {({ isActive }) => (
                <>
                  <Home className="w-5 h-5" style={{ color: isActive ? '#111' : '#7A7F7A' }} />
                  <span className="text-[10px] mt-1" style={{ color: isActive ? '#111' : '#7A7F7A', fontWeight: isActive ? 600 : 400 }}>Home</span>
                </>
              )}
            </NavLink>

            <NavLink 
              to="/analytics" 
              className={({ isActive }) => cn(
                "flex flex-col items-center justify-center transition-colors",
                isActive ? "text-[#111]" : "text-[#7A7F7A]"
              )}
              aria-label="Analytics"
            >
              {({ isActive }) => (
                <>
                  <TrendingUp className="w-5 h-5" style={{ color: isActive ? '#111' : '#7A7F7A' }} />
                  <span className="text-[10px] mt-1" style={{ color: isActive ? '#111' : '#7A7F7A', fontWeight: isActive ? 600 : 400 }}>Stats</span>
                </>
              )}
            </NavLink>

            <NavLink 
              to="/institutional" 
              className={({ isActive }) => cn(
                "flex flex-col items-center justify-center transition-colors",
                isActive ? "text-[#111]" : "text-[#7A7F7A]"
              )}
              aria-label="Institutional"
            >
              {({ isActive }) => (
                <>
                  <Building2 className="w-5 h-5" style={{ color: isActive ? '#111' : '#7A7F7A' }} />
                  <span className="text-[10px] mt-1" style={{ color: isActive ? '#111' : '#7A7F7A', fontWeight: isActive ? 600 : 400 }}>Treasury</span>
                </>
              )}
            </NavLink>

            <NavLink 
              to="/documentation" 
              className={({ isActive }) => cn(
                "flex flex-col items-center justify-center transition-colors",
                isActive ? "text-[#111]" : "text-[#7A7F7A]"
              )}
              aria-label="Documentation"
            >
              {({ isActive }) => (
                <>
                  <FileText className="w-5 h-5" style={{ color: isActive ? '#111' : '#7A7F7A' }} />
                  <span className="text-[10px] mt-1" style={{ color: isActive ? '#111' : '#7A7F7A', fontWeight: isActive ? 600 : 400 }}>Docs</span>
                </>
              )}
            </NavLink>

            <NavLink 
              to="/profile" 
              className={({ isActive }) => cn(
                "flex flex-col items-center justify-center transition-colors",
                isActive ? "text-[#111]" : "text-[#7A7F7A]"
              )}
              aria-label="Profile"
            >
              {({ isActive }) => (
                <>
                  <User className="w-5 h-5" style={{ color: isActive ? '#111' : '#7A7F7A' }} />
                  <span className="text-[10px] mt-1" style={{ color: isActive ? '#111' : '#7A7F7A', fontWeight: isActive ? 600 : 400 }}>Profile</span>
                </>
              )}
            </NavLink>
          </div>
        </div>
      </div>
    </div>
  );
}
