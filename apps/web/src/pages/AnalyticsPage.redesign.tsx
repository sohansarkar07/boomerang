/**
 * Analytics Page - Polished Fintech Redesign
 * 
 * Report view with income/expense toggle and bar chart
 */

import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  Search, Calendar, Home, 
  TrendingUp, Compass, User, TrendingDown
} from 'lucide-react';
import { cn } from '@/lib/cn';
import { PageHeader } from '@/components/PageHeader';
import { useAuth } from '@/lib/auth-context';
import { useWallet } from '@/lib/wallet-context';
import '../styles/institutional-redesign.css';

const BASE = import.meta.env.VITE_API_URL || 'http://localhost:3001';

interface Payment {
  id: string;
  state: string;
  vndAmount: number;
  usdcAmount: number;
  createdAt: string;
  recipientAccountName?: string;
}

interface AnalyticsData {
  total: number;
  active: number;
  completed: number;
  refunded: number;
  underReview: number;
}

export function AnalyticsPageRedesign() {
  const [viewType, setViewType] = useState<'income' | 'expense'>('income');
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const { wallet } = useWallet();

  useEffect(() => {
    fetchAnalytics();
  }, [wallet.publicKey]);

  async function fetchAnalytics() {
    try {
      setLoading(true);
      
      // Fetch analytics data
      const analyticsRes = await fetch(
        `${BASE}/api/analytics/dashboard${wallet.publicKey ? `?walletAddress=${wallet.publicKey}` : ''}`,
        { credentials: 'include' }
      );
      const analyticsData = await analyticsRes.json();
      if (analyticsData.success) {
        setAnalytics(analyticsData.data);
      }

      // Fetch payment history if user has wallet
      if (wallet.publicKey) {
        const paymentsRes = await fetch(
          `${BASE}/api/payments?walletAddress=${wallet.publicKey}`,
          { credentials: 'include' }
        );
        const paymentsData = await paymentsRes.json();
        if (paymentsData.success) {
          setPayments(paymentsData.data || []);
        }
      }
    } catch (err) {
      console.error('Failed to fetch analytics:', err);
    } finally {
      setLoading(false);
    }
  }

  // Calculate monthly data from payments
  const monthlyData = (() => {
    if (!payments.length) return [];
    
    const monthlyMap = new Map<string, { income: number; expense: number }>();
    const now = new Date();
    
    // Initialize last 6 months
    for (let i = 5; i >= 0; i--) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = date.toLocaleString('en-US', { month: 'short' });
      monthlyMap.set(key, { income: 0, expense: 0 });
    }
    
    // Aggregate payments by month
    payments.forEach(payment => {
      const date = new Date(payment.createdAt);
      const monthKey = date.toLocaleString('en-US', { month: 'short' });
      
      if (monthlyMap.has(monthKey)) {
        const data = monthlyMap.get(monthKey)!;
        if (payment.state === 'COMPLETED') {
          data.income += parseFloat(payment.usdcAmount.toString());
        } else if (payment.state === 'REFUNDED' || payment.state === 'PAYOUT_FAILED') {
          data.expense += parseFloat(payment.usdcAmount.toString());
        }
      }
    });
    
    return Array.from(monthlyMap.entries()).map(([month, data]) => ({
      month,
      ...data
    }));
  })();

  const maxValue = Math.max(...monthlyData.map(d => Math.max(d.income, d.expense)), 100);
  const totalIncome = payments
    .filter(p => p.state === 'COMPLETED')
    .reduce((sum, p) => sum + parseFloat(p.usdcAmount.toString()), 0);
  const totalExpense = payments
    .filter(p => p.state === 'REFUNDED' || p.state === 'PAYOUT_FAILED')
    .reduce((sum, p) => sum + parseFloat(p.usdcAmount.toString()), 0);
  
  const displayTotal = viewType === 'income' ? totalIncome : totalExpense;
  const highlightedAmount = monthlyData.length > 0 
    ? (viewType === 'income' ? monthlyData[monthlyData.length - 1].income : monthlyData[monthlyData.length - 1].expense)
    : 0;

  // Recent transactions (last 10)
  const recentTransactions = payments
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 10)
    .map(payment => ({
      id: payment.id,
      name: payment.recipientAccountName || 'Payment',
      date: new Date(payment.createdAt).toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric',
        year: 'numeric'
      }),
      amount: payment.state === 'COMPLETED' 
        ? parseFloat(payment.usdcAmount.toString())
        : -parseFloat(payment.usdcAmount.toString())
    }));

  return (
    <div className="min-h-screen pb-28 lg:pb-10" style={{ background: 'linear-gradient(180deg, #C5E27A 0%, #A9D26A 100%)' }}>
      
      {/* Main Content */}
      <div className="max-w-[1280px] mx-auto px-5 md:px-8 py-6 md:py-8">
        
        {/* Page Header with Connect Wallet */}
        <PageHeader />
        
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6 md:mb-8">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider mb-2" style={{ color: '#7A7F7A' }}>
              FINANCIAL OVERVIEW
            </p>
            <h1 className="text-3xl md:text-5xl font-bold" style={{ letterSpacing: '-0.02em', color: '#111' }}>
              Analytics
            </h1>
            {analytics && (
              <p className="text-sm mt-2" style={{ color: '#7A7F7A' }}>
                {analytics.total} total • {analytics.completed} completed • {analytics.active} active
              </p>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2">
            <button 
              onClick={fetchAnalytics}
              className="w-10 h-10 rounded-full flex items-center justify-center transition-all hover:bg-white focus:outline-none focus:ring-2 focus:ring-[#3FB950] focus:ring-offset-2"
              style={{ background: 'rgba(255,255,255,0.6)', border: '1px solid rgba(0,0,0,0.06)' }}
              aria-label="Refresh"
              title="Refresh data"
            >
              <Search className="w-5 h-5" style={{ color: '#111' }} />
            </button>
            <button 
              className="w-10 h-10 rounded-full flex items-center justify-center transition-all hover:bg-white focus:outline-none focus:ring-2 focus:ring-[#3FB950] focus:ring-offset-2"
              style={{ background: 'rgba(255,255,255,0.6)', border: '1px solid rgba(0,0,0,0.06)' }}
              aria-label="Calendar"
            >
              <Calendar className="w-5 h-5" style={{ color: '#111' }} />
            </button>
          </div>
        </div>

        {/* Income/Expense Toggle */}
        <div className="mb-6 md:mb-8">
          <div 
            className="inline-flex p-1 rounded-full"
            style={{ background: '#111' }}
          >
            <button
              onClick={() => setViewType('income')}
              className={cn(
                'px-6 py-2 rounded-full text-sm font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-[#3FB950] focus:ring-offset-2 focus:ring-offset-transparent',
                viewType === 'income' ? 'bg-white text-black' : 'text-white'
              )}
            >
              Income
            </button>
            <button
              onClick={() => setViewType('expense')}
              className={cn(
                'px-6 py-2 rounded-full text-sm font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-[#3FB950] focus:ring-offset-2 focus:ring-offset-transparent',
                viewType === 'expense' ? 'bg-white text-black' : 'text-white'
              )}
            >
              Expense
            </button>
          </div>
        </div>

        {/* Total Amount Card */}
        <div 
          className="rounded-[32px] p-6 md:p-8 mb-6 md:mb-8 relative overflow-hidden"
          style={{ 
            background: 'linear-gradient(135deg, #0B1F12 0%, #1F6B3A 100%)',
            boxShadow: '0 20px 40px rgba(0,0,0,0.18)'
          }}
        >
          <div className="relative z-10">
            <div className="flex items-start justify-between mb-4">
              <div className="flex-1">
                <p className="text-[11px] font-semibold uppercase tracking-wider mb-2" style={{ color: 'rgba(255,255,255,0.6)' }}>
                  TOTAL {viewType.toUpperCase()}
                </p>
                <div className="flex items-baseline gap-3 flex-wrap">
                  <span className="text-4xl md:text-[56px] font-bold text-white tabular-nums" style={{ letterSpacing: '-0.02em' }}>
                    {loading ? '...' : displayTotal.toFixed(2)}
                  </span>
                  <span className="text-xl font-medium" style={{ color: '#9DB3A3' }}>USDC</span>
                </div>
              </div>
              
              {/* Trend Indicator */}
              {analytics && analytics.total > 0 && (
                <div 
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-full"
                  style={{ background: 'rgba(255,255,255,0.1)' }}
                >
                  <TrendingUp className="w-4 h-4 text-[#C6FF00]" />
                  <span className="text-sm font-semibold text-white">
                    {((analytics.completed / analytics.total) * 100).toFixed(0)}%
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Bar Chart */}
        <div 
          className="rounded-[28px] p-6 md:p-8 mb-6 md:mb-8"
          style={{ background: 'white' }}
        >
          <h2 className="text-lg font-bold mb-6" style={{ letterSpacing: '-0.01em', color: '#111' }}>
            Monthly Overview
          </h2>
          
          {monthlyData.length > 0 ? (
            <div className="flex items-end justify-between gap-2 h-64 relative">
              {monthlyData.map((data, i) => {
                const value = viewType === 'income' ? data.income : data.expense;
                const heightPercent = (value / maxValue) * 100;
                const isHighlighted = i === monthlyData.length - 1;

                return (
                  <div key={data.month} className="flex-1 flex flex-col items-center gap-2 relative">
                    {/* Tooltip for highlighted bar */}
                    {isHighlighted && highlightedAmount > 0 && (
                      <div 
                        className="absolute -top-12 left-1/2 -translate-x-1/2 px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap"
                        style={{ background: '#111', color: 'white' }}
                      >
                        ${highlightedAmount.toFixed(2)}
                        <div 
                          className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 rotate-45"
                          style={{ background: '#111' }}
                        />
                      </div>
                    )}

                    {/* Bar */}
                    <div
                      className={cn(
                        'w-full rounded-t-lg relative overflow-hidden transition-all hover:scale-105 cursor-pointer'
                      )}
                      style={{ 
                        height: `${heightPercent}%`, 
                        minHeight: '20%',
                        background: isHighlighted ? '#111' : '#3FB950'
                      }}
                    >
                      {/* Diagonal stripe pattern for non-highlighted bars */}
                      {!isHighlighted && (
                        <div
                          className="absolute inset-0"
                          style={{
                            backgroundImage: `repeating-linear-gradient(
                              45deg,
                              transparent,
                              transparent 4px,
                              rgba(255,255,255,0.3) 4px,
                              rgba(255,255,255,0.3) 8px
                            )`
                          }}
                        />
                      )}
                    </div>

                    {/* Month Label */}
                    <span className="text-xs font-medium" style={{ color: '#7A7F7A' }}>
                      {data.month}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex items-center justify-center h-64">
              <div className="text-center">
                <div 
                  className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4"
                  style={{ background: '#F3F5EF' }}
                >
                  <TrendingUp className="w-8 h-8" style={{ color: '#7A7F7A' }} />
                </div>
                <p className="text-sm font-semibold mb-1" style={{ color: '#111' }}>
                  {loading ? 'Loading analytics...' : 'No analytics data available'}
                </p>
                <p className="text-sm mb-4" style={{ color: '#7A7F7A' }}>
                  {loading ? 'Please wait' : 'Start making transactions to see your financial overview'}
                </p>
                {!loading && (
                  <Link 
                    to="/pay"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-sm font-semibold transition-all hover:scale-105 focus:outline-none focus:ring-2 focus:ring-[#3FB950] focus:ring-offset-2"
                    style={{ background: '#111', color: 'white' }}
                  >
                    Make Your First Payment
                  </Link>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Recent Transactions */}
        <div 
          className="rounded-[28px] p-6 md:p-8"
          style={{ background: 'white' }}
        >
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-bold" style={{ letterSpacing: '-0.01em', color: '#111' }}>
              Recent Transactions
            </h2>
          </div>
          
          {recentTransactions.length > 0 ? (
            <div className="space-y-1">
              {recentTransactions.map((tx) => (
                <Link 
                  key={tx.id} 
                  to={`/payments/${tx.id}`}
                  className="w-full flex items-center gap-3 p-3 rounded-2xl transition-all hover:bg-[#F3F5EF] focus:outline-none focus:ring-2 focus:ring-[#3FB950] focus:ring-offset-2"
                >
                  <div 
                    className="w-11 h-11 rounded-full flex items-center justify-center shrink-0"
                    style={{ background: '#F3F5EF' }}
                  >
                    {tx.amount > 0 ? (
                      <TrendingUp className="w-5 h-5" style={{ color: '#3FB950' }} />
                    ) : (
                      <TrendingDown className="w-5 h-5" style={{ color: '#E5484D' }} />
                    )}
                  </div>
                  <div className="flex-1 text-left min-w-0">
                    <p className="text-sm font-semibold truncate" style={{ color: '#111' }}>
                      {tx.name}
                    </p>
                    <p className="text-xs" style={{ color: '#7A7F7A' }}>
                      {tx.date}
                    </p>
                  </div>
                  <div className="text-right">
                    <p 
                      className="text-sm font-bold tabular-nums"
                      style={{ color: tx.amount > 0 ? '#3FB950' : '#E5484D' }}
                    >
                      {tx.amount > 0 ? '+' : ''}{tx.amount.toFixed(2)} USDC
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <div 
                className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4"
                style={{ background: '#F3F5EF' }}
              >
                <TrendingUp className="w-8 h-8" style={{ color: '#7A7F7A' }} />
              </div>
              <p className="text-sm font-semibold mb-1" style={{ color: '#111' }}>
                {loading ? 'Loading transactions...' : 'No transactions yet'}
              </p>
              <p className="text-sm mb-4" style={{ color: '#7A7F7A' }}>
                {loading ? 'Please wait' : 'Your transaction history will appear here'}
              </p>
              {!loading && (
                <Link 
                  to="/pay"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-sm font-semibold transition-all hover:scale-105 focus:outline-none focus:ring-2 focus:ring-[#3FB950] focus:ring-offset-2"
                  style={{ background: '#111', color: 'white' }}
                >
                  Make Your First Payment
                </Link>
              )}
            </div>
          )}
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

          <button
            className="flex flex-col items-center justify-center relative"
            aria-label="Stats"
          >
            <div 
              className="w-11 h-11 rounded-full flex items-center justify-center"
              style={{ background: '#111' }}
            >
              <TrendingUp className="w-5 h-5 text-white" />
            </div>
          </button>

          <Link to="/institutional" className="flex flex-col items-center justify-center" aria-label="Explore">
            <Compass className="w-5 h-5" style={{ color: '#7A7F7A' }} />
            <span className="text-[10px] mt-1" style={{ color: '#7A7F7A' }}>Explore</span>
          </Link>

          <Link to="/profile" className="flex flex-col items-center justify-center" aria-label="Profile">
            <User className="w-5 h-5" style={{ color: '#7A7F7A' }} />
            <span className="text-[10px] mt-1" style={{ color: '#7A7F7A' }}>Profile</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
