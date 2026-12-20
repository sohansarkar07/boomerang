/**
 * Landing Page - Creative Agency / Fintech Redesign
 * 
 * Bold, modern design with lime green accents and clean typography
 */

import { Link } from 'react-router-dom';
import { 
  Shield, ArrowRight, Lock, RefreshCw, FileCheck, AlertTriangle,
  CheckCircle2, TrendingUp, Zap, Globe, Users
} from 'lucide-react';
import '../styles/institutional-redesign.css';

const FEATURES = [
  {
    icon: Lock,
    title: 'Conditional Escrow',
    desc: 'USDC locked in a Soroban contract until the payout is independently verified.',
  },
  {
    icon: AlertTriangle,
    title: 'Recovery Intelligence',
    desc: 'Every failure classified by evidence — not guessed. Unknown outcomes stay protected.',
  },
  {
    icon: RefreshCw,
    title: 'Safe Retry',
    desc: 'Correct recipient details and retry from the same escrow. No duplicate payouts.',
  },
  {
    icon: FileCheck,
    title: 'Recovery Passport',
    desc: 'A cryptographically hashed evidence record anchored on Stellar.',
  },
];

const STEPS = [
  { n: '01', title: 'Scan VietQR', desc: "Upload or scan the recipient's Vietnamese QR code." },
  { n: '02', title: 'Confirm quote', desc: 'Get a real USDC/VND rate. Confirm in 120 seconds.' },
  { n: '03', title: 'Lock in escrow', desc: 'USDC deposited into the Soroban contract — protected.' },
  { n: '04', title: 'Verified payout', desc: 'Provider outcome independently verified before release.' },
];

const PARTNERS = ['Stellar', 'Soroban', 'USDC', 'Gaian', 'Reflector', 'Fystack'];

export function LandingPageRedesign() {
  return (
    <div className="institutional-treasury-redesign min-h-screen bg-white relative overflow-x-hidden">
      
      {/* Navigation */}
      <nav className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-line">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-3 transition-opacity hover:opacity-80">
            <div className="w-10 h-10 bg-black rounded-full flex items-center justify-center">
              <Shield className="w-5 h-5 text-white" strokeWidth={2.5} />
            </div>
            <span className="text-xl font-bold tracking-tight">Boomerang</span>
          </Link>

          {/* Desktop Nav Links */}
          <div className="hidden md:flex items-center gap-8">
            <Link to="/demo" className="text-sm font-medium text-grey hover:text-black transition-colors">
              Demo
            </Link>
            <Link to="/analytics" className="text-sm font-medium text-grey hover:text-black transition-colors">
              Analytics
            </Link>
            <Link to="/institutional" className="text-sm font-medium text-grey hover:text-black transition-colors">
              Institutional
            </Link>
          </div>

          {/* CTA Button */}
          <div className="flex items-center gap-3">
            <Link to="/login" className="btn-pill btn-outline hidden sm:inline-flex">
              Sign In
            </Link>
            <Link to="/dashboard" className="btn-pill btn-primary">
              Open App
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-24 pb-32 px-6">
        {/* Giant background text */}
        <div className="giant-bg-text" style={{ top: '5%', left: '-10%', opacity: 0.15, zIndex: 1 }}>
          payment
        </div>
        
        {/* Sunburst graphic */}
        <div className="sunburst" style={{ top: '10%', right: '10%', zIndex: 1 }} />

        <div className="max-w-7xl mx-auto relative" style={{ zIndex: 10 }}>
          {/* Badge */}
          <div className="flex justify-center mb-8">
            <div className="badge badge-lime">
              <div className="status-dot active" />
              INDIA → VIETNAM · STELLAR TESTNET
            </div>
          </div>

          {/* Hero Text */}
          <div className="text-center max-w-5xl mx-auto mb-12">
            <h1 className="heading-hero mb-6">
              Pay globally.
              <br />
              <span style={{ color: 'var(--lime)' }}>Recover</span> intelligently.
              <br />
              <span style={{ color: 'var(--grey)' }}>Prove</span> every outcome.
            </h1>

            <p className="text-xl text-grey leading-relaxed max-w-3xl mx-auto mb-10">
              USDC on Stellar, Soroban conditional escrow, and intelligent recovery —
              <br className="hidden sm:block" />
              so a failed payout never leaves you guessing.
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link to="/pay" className="btn-pill btn-lime text-base px-8 py-4">
                <Zap className="w-5 h-5" />
                Send Payment
              </Link>
              <Link to="/demo" className="btn-pill btn-outline text-base px-8 py-4">
                Watch Demo
              </Link>
            </div>
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto">
            {[
              { label: 'Cross-Border', value: 'Payments' },
              { label: 'Conditional', value: 'Escrow' },
              { label: 'Intelligent', value: 'Recovery' },
              { label: 'On-Chain', value: 'Proof' },
            ].map((stat, i) => (
              <div key={i} className="card-glass text-center p-6">
                <div className="micro-label mb-2">{stat.label}</div>
                <div className="heading-md">{stat.value}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Partners Strip - Animated */}
      <section className="border-y-2 border-line bg-gradient-to-br from-white via-lime/5 to-white overflow-hidden">
        <div className="max-w-7xl mx-auto px-6 py-12">
          <div className="micro-label text-center mb-8">POWERED BY</div>
          
          {/* Infinite scroll animation */}
          <div className="relative">
            <div className="flex animate-scroll-left">
              {/* First set of logos */}
              <div className="flex items-center gap-16 px-8">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-black flex items-center justify-center">
                    <span className="text-white font-bold text-sm">S</span>
                  </div>
                  <span className="text-2xl font-bold opacity-60 hover:opacity-100 transition-opacity">Stellar</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-600 to-blue-600 flex items-center justify-center">
                    <span className="text-white font-bold text-sm">S</span>
                  </div>
                  <span className="text-2xl font-bold opacity-60 hover:opacity-100 transition-opacity">Soroban</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center">
                    <span className="text-white font-bold text-xs">$</span>
                  </div>
                  <span className="text-2xl font-bold opacity-60 hover:opacity-100 transition-opacity">USDC</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-green-600 flex items-center justify-center">
                    <span className="text-white font-bold text-sm">G</span>
                  </div>
                  <span className="text-2xl font-bold opacity-60 hover:opacity-100 transition-opacity">Gaian</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-orange-600 flex items-center justify-center">
                    <span className="text-white font-bold text-sm">R</span>
                  </div>
                  <span className="text-2xl font-bold opacity-60 hover:opacity-100 transition-opacity">Reflector</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center">
                    <span className="text-white font-bold text-sm">F</span>
                  </div>
                  <span className="text-2xl font-bold opacity-60 hover:opacity-100 transition-opacity">Fystack</span>
                </div>
              </div>
              
              {/* Duplicate set for seamless loop */}
              <div className="flex items-center gap-16 px-8">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-black flex items-center justify-center">
                    <span className="text-white font-bold text-sm">S</span>
                  </div>
                  <span className="text-2xl font-bold opacity-60 hover:opacity-100 transition-opacity">Stellar</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-600 to-blue-600 flex items-center justify-center">
                    <span className="text-white font-bold text-sm">S</span>
                  </div>
                  <span className="text-2xl font-bold opacity-60 hover:opacity-100 transition-opacity">Soroban</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center">
                    <span className="text-white font-bold text-xs">$</span>
                  </div>
                  <span className="text-2xl font-bold opacity-60 hover:opacity-100 transition-opacity">USDC</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-green-600 flex items-center justify-center">
                    <span className="text-white font-bold text-sm">G</span>
                  </div>
                  <span className="text-2xl font-bold opacity-60 hover:opacity-100 transition-opacity">Gaian</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-orange-600 flex items-center justify-center">
                    <span className="text-white font-bold text-sm">R</span>
                  </div>
                  <span className="text-2xl font-bold opacity-60 hover:opacity-100 transition-opacity">Reflector</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center">
                    <span className="text-white font-bold text-sm">F</span>
                  </div>
                  <span className="text-2xl font-bold opacity-60 hover:opacity-100 transition-opacity">Fystack</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-24 px-6 relative">
        {/* Giant background text */}
        <div className="giant-bg-text" style={{ top: '20%', right: '-15%', opacity: 0.08, zIndex: 1 }}>
          flow
        </div>

        <div className="max-w-7xl mx-auto relative" style={{ zIndex: 10 }}>
          <div className="text-center mb-16">
            <div className="micro-label mb-4">HOW IT WORKS</div>
            <h2 className="heading-xl mb-4">
              From QR scan to
              <br />
              <span style={{ color: 'var(--lime)' }}>verified payout</span>
            </h2>
            <p className="text-lg text-grey max-w-2xl mx-auto">
              A simple 4-step process that protects your funds every step of the way
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {STEPS.map((step, i) => (
              <div key={step.n} className="relative">
                <div className="card-glass p-8 hover:shadow-glow transition-shadow">
                  <div className="text-6xl font-bold" style={{ color: 'var(--faded)' }}>
                    {step.n}
                  </div>
                  <h3 className="heading-md mt-4 mb-3">{step.title}</h3>
                  <p className="body-text">{step.desc}</p>
                </div>
                {i < STEPS.length - 1 && (
                  <div className="hidden lg:block absolute top-1/2 -right-3 w-6 h-0.5 bg-lime" />
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="bg-black text-white py-24 px-6 relative overflow-hidden">
        {/* Gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-br from-green-dark via-black to-green-dark-2 opacity-90" />
        
        <div className="max-w-7xl mx-auto relative z-10">
          <div className="text-center mb-16">
            <div className="micro-label text-lime mb-4">PROTECTION ENGINES</div>
            <h2 className="heading-xl text-white mb-4">
              Built for when
              <br />
              things go <span style={{ color: 'var(--lime)' }}>wrong</span>
            </h2>
            <p className="text-lg text-white/70 max-w-2xl mx-auto">
              Every failure is an opportunity to prove, recover, and learn
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {FEATURES.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="relative group">
                <div className="card-gradient-dark p-8 h-full hover:scale-105 transition-transform">
                  <div className="w-14 h-14 bg-lime/10 border-2 border-lime rounded-2xl flex items-center justify-center mb-6">
                    <Icon className="w-7 h-7 text-lime" strokeWidth={2} />
                  </div>
                  <h3 className="heading-md text-white mb-3">{title}</h3>
                  <p className="text-sm text-white/70 leading-relaxed">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-24 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="card-lime p-16 text-center">
            <div className="micro-label mb-6">TRUSTED & SECURE</div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
              <div>
                <div className="balance-number mb-2">$0</div>
                <p className="text-sm font-semibold uppercase tracking-wide">Lost Funds</p>
              </div>
              <div>
                <div className="balance-number mb-2">100%</div>
                <p className="text-sm font-semibold uppercase tracking-wide">Recovery Rate</p>
              </div>
              <div>
                <div className="balance-number mb-2">∞</div>
                <p className="text-sm font-semibold uppercase tracking-wide">On-Chain Proof</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 px-6 bg-sheet">
        <div className="max-w-4xl mx-auto text-center">
          <div className="mb-8">
            <div className="w-20 h-20 bg-lime rounded-full flex items-center justify-center mx-auto mb-6">
              <Shield className="w-10 h-10 text-black" strokeWidth={2.5} />
            </div>
            <h2 className="heading-xl mb-6">
              Ready to send your first
              <br />
              <span style={{ color: 'var(--lime)' }}>protected payment</span>?
            </h2>
            <p className="text-lg text-grey mb-10 max-w-2xl mx-auto">
              Running on Stellar testnet with simulated Gaian sandbox.
              <br />
              No real money required to explore all features.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-8">
            <Link to="/dashboard" className="btn-pill btn-primary text-base px-8 py-4">
              Get Started Free
              <ArrowRight className="w-5 h-5" />
            </Link>
            <Link to="/demo" className="btn-pill btn-outline text-base px-8 py-4">
              See All Scenarios
            </Link>
          </div>

          <div className="flex items-center justify-center gap-6 text-sm text-grey">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-lime" />
              No credit card
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-lime" />
              Testnet only
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-lime" />
              Full demo access
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t-2 border-line bg-white">
        <div className="max-w-7xl mx-auto px-6 py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-12 mb-12">
            {/* Brand */}
            <div className="md:col-span-2">
              <Link to="/" className="flex items-center gap-3 mb-4 transition-opacity hover:opacity-80 w-fit">
                <div className="w-10 h-10 bg-black rounded-full flex items-center justify-center">
                  <Shield className="w-5 h-5 text-white" strokeWidth={2.5} />
                </div>
                <span className="text-xl font-bold">Boomerang</span>
              </Link>
              <p className="text-sm text-grey leading-relaxed max-w-sm">
                Intelligent cross-border payments with conditional escrow and on-chain recovery proof.
              </p>
            </div>

            {/* Links */}
            <div>
              <div className="micro-label mb-4">PRODUCT</div>
              <div className="space-y-3">
                {['Dashboard', 'Demo', 'Analytics', 'Institutional'].map((item) => (
                  <div key={item}>
                    <Link to={`/${item.toLowerCase()}`} className="text-sm text-grey hover:text-black transition-colors">
                      {item}
                    </Link>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <div className="micro-label mb-4">RESOURCES</div>
              <div className="space-y-3">
                {['Documentation', 'API Reference', 'GitHub', 'Support'].map((item) => (
                  <div key={item}>
                    <a href="#" className="text-sm text-grey hover:text-black transition-colors">
                      {item}
                    </a>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="pt-8 border-t border-line flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-xs text-grey">
              © 2026 Boomerang. Build Your Bridge Hackathon.
            </p>
            <div className="flex items-center gap-2 text-xs">
              <div className="status-dot active" />
              <span className="text-grey">Running on Stellar Testnet</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
