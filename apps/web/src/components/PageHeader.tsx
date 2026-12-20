/**
 * Page Header Component
 * 
 * Reusable header with connect wallet button
 * Can be used across all pages
 */

import { ConnectWalletButton } from './ConnectWalletButton';

interface PageHeaderProps {
  className?: string;
}

export function PageHeader({ className = '' }: PageHeaderProps) {
  return (
    <div className={`flex justify-end mb-6 ${className}`}>
      <ConnectWalletButton />
    </div>
  );
}
