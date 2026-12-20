/**
 * Connect Wallet Button Component
 * 
 * Reusable button for connecting/disconnecting Varial wallet
 * Can be used across all pages
 */

import { Wallet } from 'lucide-react';
import { useWallet } from '@/lib/wallet-context';

interface ConnectWalletButtonProps {
  className?: string;
  variant?: 'default' | 'light' | 'green';
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
}

export function ConnectWalletButton({ 
  className = '', 
  variant = 'default',
  size = 'md',
  showText = true 
}: ConnectWalletButtonProps) {
  const { wallet, connect, disconnect, connecting, displayKey } = useWallet();

  // Size classes
  const sizeClasses = {
    sm: 'px-3 py-1.5 text-xs',
    md: 'px-4 py-2.5 text-sm',
    lg: 'px-5 py-3 text-base',
  };

  // Variant styles
  const variantStyles = {
    default: {
      background: wallet.connected ? '#3FB950' : '#111',
      color: 'white',
    },
    light: {
      background: wallet.connected ? '#3FB950' : 'white',
      color: wallet.connected ? 'white' : '#111',
      border: wallet.connected ? 'none' : '1px solid rgba(0,0,0,0.1)',
    },
    green: {
      background: '#3FB950',
      color: 'white',
    },
  };

  return (
    <button
      onClick={wallet.connected ? disconnect : connect}
      disabled={connecting}
      className={`inline-flex items-center gap-2 rounded-full font-semibold transition-all hover:scale-[1.02] active:scale-98 focus:outline-none focus:ring-2 focus:ring-[#3FB950] focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed ${sizeClasses[size]} ${className}`}
      style={variantStyles[variant]}
    >
      <Wallet className="w-4 h-4" />
      {showText && (
        <>
          {connecting ? (
            <span>Connecting...</span>
          ) : wallet.connected ? (
            <>
              <span className="hidden sm:inline">{displayKey}</span>
              <span className="sm:hidden">Connected</span>
            </>
          ) : (
            <>
              <span className="hidden sm:inline">Connect Wallet</span>
              <span className="sm:hidden">Connect</span>
            </>
          )}
        </>
      )}
    </button>
  );
}
