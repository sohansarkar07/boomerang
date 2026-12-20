/**
 * Login Page - Creative Agency / Fintech Redesign
 * 
 * Bold, modern design with lime green accents and clean typography
 */

import { useState, FormEvent, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../lib/auth-context';
import { cn } from '../lib/cn';
import { Shield, Eye, EyeOff, ArrowRight, AlertCircle, Zap } from 'lucide-react';
import '../styles/institutional-redesign.css';

export function LoginPageRedesign() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, isLoading, error, clearError } = useAuth();

  // Clear any expired session on mount
  useEffect(() => {
    const authToken = localStorage.getItem('auth_token');
    if (authToken && error?.includes('expired')) {
      console.log('[login] Clearing expired session');
      localStorage.removeItem('auth_token');
      localStorage.removeItem('current_organization_id');
      sessionStorage.clear();
      clearError();
    }
  }, [error, clearError]);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const from = (location.state as any)?.from?.pathname || '/dashboard';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    clearError();

    if (!email || !password) {
      setLocalError('Email and password are required');
      return;
    }

    try {
      await login(email, password);
      navigate(from, { replace: true });
    } catch (err) {
      console.error('[login] Login failed:', err);
    }
  };

  const displayError = localError || error;

  return (
    <div className="institutional-treasury-redesign min-h-screen bg-white relative overflow-hidden">
      {/* Giant background text */}
      <div className="giant-bg-text" style={{ top: '30%', left: '-5%', opacity: 0.08 }}>
        secure
      </div>

      {/* Sunburst graphic */}
      <div className="sunburst" style={{ top: '20%', right: '-10%', opacity: 0.3 }} />

      <div className="min-h-screen flex flex-col lg:flex-row relative" style={{ zIndex: 10 }}>
        
        {/* Left Side - Branding */}
        <div className="lg:w-1/2 bg-black text-white p-12 flex flex-col justify-between relative overflow-hidden">
          {/* Gradient overlay */}
          <div className="absolute inset-0 bg-gradient-to-br from-green-dark via-black to-green-dark-2 opacity-90" />
          
          <div className="relative z-10">
            {/* Logo */}
            <Link to="/" className="flex items-center gap-3 mb-16">
              <img src="/boomerang-logo.jpg" alt="Boomerang" className="h-12 w-auto" />
            </Link>

            {/* Heading */}
            <div className="max-w-lg">
              <h1 className="heading-hero text-white mb-6">
                Institutional
                <br />
                <span style={{ color: 'var(--lime)' }}>Treasury</span>
              </h1>
              <p className="text-lg text-white/70 leading-relaxed mb-8">
                Secure MPC wallet management with multi-party approval workflows.
                Protected by Fystack and powered by Stellar.
              </p>

              {/* Features */}
              <div className="space-y-4">
                {[
                  'Multi-party security',
                  'Role-based access control',
                  'Complete audit trail',
                  'Real-time notifications'
                ].map((feature, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <div className="w-6 h-6 bg-lime/20 border border-lime rounded-lg flex items-center justify-center flex-shrink-0">
                      <Zap className="w-3.5 h-3.5 text-lime" />
                    </div>
                    <span className="text-white/90 text-sm">{feature}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="relative z-10">
            <div className="flex items-center gap-2 text-white/60 text-sm">
              <div className="status-dot active" />
              Running on Stellar Testnet
            </div>
          </div>
        </div>

        {/* Right Side - Form */}
        <div className="lg:w-1/2 flex items-center justify-center p-8 lg:p-12">
          <div className="w-full max-w-md">
            
            {/* Welcome Text */}
            <div className="mb-10">
              <h2 className="heading-lg mb-2">Welcome back</h2>
              <p className="body-text">Sign in to your treasury dashboard</p>
            </div>

            {/* Error Message */}
            {displayError && (
              <div className="mb-6 p-4 rounded-2xl bg-danger/5 border-2 border-danger/20">
                <div className="flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-danger flex-shrink-0 mt-0.5" />
                  <p className="text-sm text-danger font-medium">{displayError}</p>
                </div>
              </div>
            )}

            {/* Login Form */}
            <form onSubmit={handleSubmit} className="space-y-6">
              
              {/* Email Field */}
              <div>
                <label htmlFor="email" className="micro-label block mb-2">
                  EMAIL ADDRESS
                </label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={isLoading}
                  className={cn(
                    'w-full px-4 py-3.5 rounded-2xl border-2 border-line',
                    'focus:border-lime focus:outline-none',
                    'disabled:bg-sheet disabled:cursor-not-allowed',
                    'transition-colors text-base'
                  )}
                  placeholder="you@company.com"
                  autoComplete="email"
                  required
                />
              </div>

              {/* Password Field */}
              <div>
                <label htmlFor="password" className="micro-label block mb-2">
                  PASSWORD
                </label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={isLoading}
                    className={cn(
                      'w-full px-4 py-3.5 pr-12 rounded-2xl border-2 border-line',
                      'focus:border-lime focus:outline-none',
                      'disabled:bg-sheet disabled:cursor-not-allowed',
                      'transition-colors text-base'
                    )}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    disabled={isLoading}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-grey hover:text-black disabled:opacity-50 transition-colors"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? (
                      <EyeOff className="w-5 h-5" />
                    ) : (
                      <Eye className="w-5 h-5" />
                    )}
                  </button>
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isLoading}
                className={cn(
                  'btn-pill w-full text-base py-4 mt-8',
                  isLoading ? 'btn-outline cursor-wait' : 'btn-lime'
                )}
              >
                {isLoading ? (
                  <span className="flex items-center justify-center gap-2">
                    <div className="w-5 h-5 border-2 border-black/20 border-t-black rounded-full animate-spin" />
                    Signing in...
                  </span>
                ) : (
                  <>
                    Sign In
                    <ArrowRight className="w-5 h-5" />
                  </>
                )}
              </button>
            </form>

            {/* Register Link */}
            <div className="mt-8 text-center">
              <p className="text-sm text-grey">
                Don't have an account?{' '}
                <Link
                  to="/register"
                  state={{ from: location.state?.from }}
                  className="font-semibold text-black hover:text-green-primary transition-colors"
                >
                  Create Account
                </Link>
              </p>
            </div>

            {/* Emergency Reset */}
            <div className="mt-8 pt-8 border-t-2 border-line">
              <button
                type="button"
                onClick={() => {
                  if (confirm('This will clear all session data. Continue?')) {
                    localStorage.clear();
                    sessionStorage.clear();
                    window.location.reload();
                  }
                }}
                className="w-full text-xs text-grey hover:text-black transition-colors"
              >
                Having login issues? Clear session data →
              </button>
            </div>

            {/* Back to Home */}
            <div className="mt-8 text-center">
              <Link
                to="/"
                className="text-sm text-grey hover:text-black transition-colors inline-flex items-center gap-2"
              >
                ← Back to Home
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
