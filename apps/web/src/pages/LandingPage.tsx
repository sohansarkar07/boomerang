import { Link } from 'react-router-dom';
import { Shield, ArrowRight, CheckCircle2, AlertTriangle, Lock, RefreshCw, FileCheck } from 'lucide-react';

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

export function LandingPage() {
  return (
    <div className="min-h-screen bg-canvas">
      {/* Nav */}
      <header className="border-b border-border bg-surface/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 bg-ink rounded-lg flex items-center justify-center">
              <Shield className="w-4 h-4 text-white" strokeWidth={2.5} />
            </div>
            <span className="font-semibold text-sm tracking-tight">Boomerang</span>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/demo" className="btn-ghost text-xs">
              Demo
            </Link>
            <Link to="/dashboard" className="btn-primary text-xs">
              Open app
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="max-w-5xl mx-auto px-6 pt-20 pb-16 text-center">
        <div className="section-label mb-8 mx-auto w-fit">
          <span className="w-1.5 h-1.5 rounded-full bg-success" />
          India → Vietnam · Stellar Testnet
        </div>

        <h1 className="text-[3.25rem] leading-[1.08] font-bold tracking-tight text-ink text-balance mb-5">
          Pay globally.{' '}
          <span className="text-ink-secondary font-normal">Recover</span>
          {' '}intelligently.
          <br />
          <span className="text-ink-secondary font-normal">Prove</span> every outcome.
        </h1>

        <p className="text-lg text-ink-secondary max-w-xl mx-auto leading-relaxed mb-10 font-light">
          USDC on Stellar, Soroban conditional escrow, and intelligent recovery —
          so a failed payout never leaves you guessing.
        </p>

        <div className="flex items-center gap-3 justify-center">
          <Link to="/pay" className="btn-primary">
            Send a payment
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link to="/demo" className="btn-secondary">
            Watch demo
          </Link>
        </div>
      </section>

      {/* Partners row (from reference design style) */}
      <section className="border-y border-border bg-surface">
        <div className="max-w-5xl mx-auto px-6 py-6 flex items-center justify-center gap-10 flex-wrap">
          {['Stellar', 'Soroban', 'USDC', 'Gaian', 'Reflector', 'Fystack'].map((name) => (
            <span key={name} className="text-sm font-medium text-ink-muted tracking-wide">
              {name}
            </span>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="max-w-5xl mx-auto px-6 py-20">
        <div className="text-center mb-14">
          <div className="section-label mb-4 mx-auto w-fit">How it works</div>
          <h2 className="text-3xl font-bold tracking-tight text-balance">
            From QR scan to verified payout
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {STEPS.map((step) => (
            <div key={step.n} className="card p-6">
              <span className="font-mono text-xs text-ink-muted mb-4 block">{step.n}</span>
              <h3 className="font-semibold text-sm mb-2">{step.title}</h3>
              <p className="text-xs text-ink-secondary leading-relaxed">{step.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="bg-surface border-y border-border">
        <div className="max-w-5xl mx-auto px-6 py-20">
          <div className="text-center mb-14">
            <div className="section-label mb-4 mx-auto w-fit">Protection engines</div>
            <h2 className="text-3xl font-bold tracking-tight text-balance">
              Built for when things go wrong
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {FEATURES.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="p-6">
                <div className="w-9 h-9 bg-surface-raised border border-border rounded-lg flex items-center justify-center mb-4">
                  <Icon className="w-4 h-4 text-ink-secondary" />
                </div>
                <h3 className="font-semibold text-sm mb-2">{title}</h3>
                <p className="text-xs text-ink-secondary leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-5xl mx-auto px-6 py-20 text-center">
        <div className="card-raised p-14">
          <div className="w-11 h-11 bg-ink rounded-xl flex items-center justify-center mx-auto mb-6">
            <Shield className="w-5 h-5 text-white" />
          </div>
          <h2 className="text-3xl font-bold tracking-tight text-balance mb-3">
            Ready to send your first protected payment?
          </h2>
          <p className="text-ink-secondary mb-8 font-light">
            Running on Stellar testnet with a simulated Gaian sandbox.
          </p>
          <div className="flex items-center gap-3 justify-center">
            <Link to="/dashboard" className="btn-primary">
              Get started
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link to="/demo" className="btn-secondary">
              See all scenarios
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border">
        <div className="max-w-5xl mx-auto px-6 py-6 flex items-center justify-between">
          <p className="text-xs text-ink-muted">© 2026 Boomerang. Build Your Bridge Hackathon.</p>
          <div className="flex items-center gap-1 text-xs text-ink-muted">
            <CheckCircle2 className="w-3 h-3" />
            Stellar Testnet
          </div>
        </div>
      </footer>
    </div>
  );
}
