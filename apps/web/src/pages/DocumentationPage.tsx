/**
 * Documentation Page
 * 
 * Complete guide for using BOOMERANG platform
 */

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  Book, Wallet, ArrowUpRight, Building2, Shield, Users, 
  CheckCircle2, AlertCircle, Info, ExternalLink, ChevronRight,
  Code, Zap, Lock, Globe, TrendingUp, FileText
} from 'lucide-react';
import { PageHeader } from '@/components/PageHeader';
import { cn } from '@/lib/cn';

type DocSection = 
  | 'overview' 
  | 'getting-started' 
  | 'wallet' 
  | 'payments' 
  | 'treasury' 
  | 'mpc-wallets'
  | 'partners'
  | 'api'
  | 'troubleshooting';

export function DocumentationPage() {
  const [activeSection, setActiveSection] = useState<DocSection>('overview');

  const sections = [
    { id: 'overview' as DocSection, icon: Book, label: 'Overview', color: '#3FB950' },
    { id: 'getting-started' as DocSection, icon: Zap, label: 'Getting Started', color: '#3FB950' },
    { id: 'wallet' as DocSection, icon: Wallet, label: 'Connect Wallet', color: '#3FB950' },
    { id: 'payments' as DocSection, icon: ArrowUpRight, label: 'Payments', color: '#3FB950' },
    { id: 'treasury' as DocSection, icon: Building2, label: 'Treasury', color: '#3FB950' },
    { id: 'mpc-wallets' as DocSection, icon: Shield, label: 'MPC Wallets', color: '#3FB950' },
    { id: 'partners' as DocSection, icon: Users, label: 'Partners & Technology', color: '#3FB950' },
    { id: 'api' as DocSection, icon: Code, label: 'API Reference', color: '#3FB950' },
    { id: 'troubleshooting' as DocSection, icon: AlertCircle, label: 'Troubleshooting', color: '#3FB950' },
  ];

  return (
    <div className="min-h-screen pb-28 lg:pb-10" style={{ background: 'linear-gradient(180deg, #C5E27A 0%, #A9D26A 100%)' }}>
      <div className="max-w-[1280px] mx-auto px-5 md:px-8 py-6 md:py-8">
        
        <PageHeader />

        {/* Page Title */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-4">
            <div 
              className="w-12 h-12 rounded-2xl flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg, #0B1F12 0%, #1F6B3A 100%)' }}
            >
              <Book className="w-6 h-6" style={{ color: '#C6FF00' }} />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: '#7A7F7A' }}>
                LEARN • EXPLORE • BUILD
              </p>
              <h1 className="text-3xl md:text-5xl font-bold" style={{ letterSpacing: '-0.02em', color: '#111' }}>
                Documentation
              </h1>
            </div>
          </div>
          <p className="text-base" style={{ color: '#7A7F7A' }}>
            Complete guide to using BOOMERANG for cross-border payments and institutional treasury management
          </p>
        </div>

        {/* Two Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Sidebar Navigation */}
          <aside className="lg:col-span-3">
            <div 
              className="sticky top-24 rounded-2xl p-4"
              style={{ background: 'white' }}
            >
              <div className="space-y-1">
                {sections.map((section) => (
                  <button
                    key={section.id}
                    onClick={() => setActiveSection(section.id)}
                    className={cn(
                      'w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left transition-all',
                      activeSection === section.id
                        ? 'bg-[#3FB950] text-white'
                        : 'hover:bg-[#F3F5EF] text-gray-700'
                    )}
                  >
                    <section.icon className="w-5 h-5 shrink-0" />
                    <span className="text-sm font-medium">{section.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </aside>

          {/* Main Content */}
          <main className="lg:col-span-9">
            <div 
              className="rounded-2xl p-6 md:p-8"
              style={{ background: 'white' }}
            >
              {activeSection === 'overview' && <OverviewSection />}
              {activeSection === 'getting-started' && <GettingStartedSection />}
              {activeSection === 'wallet' && <WalletSection />}
              {activeSection === 'payments' && <PaymentsSection />}
              {activeSection === 'treasury' && <TreasurySection />}
              {activeSection === 'mpc-wallets' && <MPCWalletsSection />}
              {activeSection === 'partners' && <PartnersSection />}
              {activeSection === 'api' && <APISection />}
              {activeSection === 'troubleshooting' && <TroubleshootingSection />}
            </div>
          </main>

        </div>
      </div>
    </div>
  );
}

// ============================================================================
// Documentation Sections
// ============================================================================

function OverviewSection() {
  return (
    <div className="prose max-w-none">
      <h2 className="text-2xl font-bold mb-4" style={{ color: '#111' }}>Welcome to BOOMERANG</h2>
      
      <p className="text-gray-700 mb-6">
        BOOMERANG is a cross-border payment platform that enables instant VND (Vietnamese Dong) 
        transfers using USDC stablecoin on the Stellar blockchain, with institutional treasury 
        management powered by MPC (Multi-Party Computation) wallets.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
        <InfoCard
          icon={Zap}
          title="Fast Payments"
          description="Send VND in seconds with instant USDC settlement on Stellar"
        />
        <InfoCard
          icon={Lock}
          title="Secure MPC"
          description="Institutional-grade security with Fystack MPC wallets"
        />
        <InfoCard
          icon={Globe}
          title="Cross-Border"
          description="Seamless transfers between crypto and Vietnamese banking"
        />
        <InfoCard
          icon={TrendingUp}
          title="Treasury Management"
          description="Multi-signature approvals and team-based operations"
        />
      </div>

      <h3 className="text-xl font-bold mb-3" style={{ color: '#111' }}>Key Features</h3>
      
      <ul className="space-y-2 mb-6">
        <li className="flex items-start gap-2">
          <CheckCircle2 className="w-5 h-5 text-green-600 shrink-0 mt-0.5" />
          <span>Connect any Stellar wallet (Freighter, Albedo, Lobstr, etc.)</span>
        </li>
        <li className="flex items-start gap-2">
          <CheckCircle2 className="w-5 h-5 text-green-600 shrink-0 mt-0.5" />
          <span>Scan VietQR codes for instant payment initiation</span>
        </li>
        <li className="flex items-start gap-2">
          <CheckCircle2 className="w-5 h-5 text-green-600 shrink-0 mt-0.5" />
          <span>Real-time exchange rates and transparent fee structure</span>
        </li>
        <li className="flex items-start gap-2">
          <CheckCircle2 className="w-5 h-5 text-green-600 shrink-0 mt-0.5" />
          <span>Escrow-based security with refund protection</span>
        </li>
        <li className="flex items-start gap-2">
          <CheckCircle2 className="w-5 h-5 text-green-600 shrink-0 mt-0.5" />
          <span>MPC wallets for institutional teams with approval workflows</span>
        </li>
        <li className="flex items-start gap-2">
          <CheckCircle2 className="w-5 h-5 text-green-600 shrink-0 mt-0.5" />
          <span>Payment history, analytics, and transaction passports</span>
        </li>
      </ul>

      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6">
        <div className="flex gap-3">
          <Info className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-blue-900 mb-1">Network Information</p>
            <p className="text-sm text-blue-800">
              BOOMERANG currently operates on <strong>Stellar Testnet</strong>. All transactions 
              use test USDC and don't involve real money. Use this for testing and familiarization.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function GettingStartedSection() {
  return (
    <div className="prose max-w-none">
      <h2 className="text-2xl font-bold mb-4" style={{ color: '#111' }}>Getting Started</h2>
      
      <p className="text-gray-700 mb-6">
        Follow these steps to start using BOOMERANG for cross-border payments.
      </p>

      <div className="space-y-6">
        <StepCard
          number={1}
          title="Create an Account"
          description="Sign up with your email and create a secure password. You'll receive a verification email."
        />

        <StepCard
          number={2}
          title="Connect Your Wallet"
          description="Click the 'Connect Wallet' button and choose your preferred Stellar wallet (Freighter, Albedo, Lobstr, etc.). Grant permission when prompted."
        />

        <StepCard
          number={3}
          title="Add USDC Trustline"
          description="Before receiving USDC, you need to add a trustline. BOOMERANG will guide you through this process automatically."
        />

        <StepCard
          number={4}
          title="Get Test USDC"
          description="For testnet, use the Stellar Laboratory or Friendbot to get test XLM and USDC. For production, buy USDC from an exchange and send to your wallet."
        />

        <StepCard
          number={5}
          title="Make Your First Payment"
          description="Scan a VietQR code, review the exchange rate, and approve the USDC escrow transaction. Your recipient receives VND in their bank account!"
        />
      </div>

      <div className="bg-green-50 border border-green-200 rounded-xl p-4 mt-6">
        <div className="flex gap-3">
          <CheckCircle2 className="w-5 h-5 text-green-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-green-900 mb-1">Pro Tip</p>
            <p className="text-sm text-green-800">
              Keep at least 2-3 XLM in your wallet for transaction fees. Each USDC transfer 
              requires a small XLM fee (~0.001 XLM).
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function WalletSection() {
  return (
    <div className="prose max-w-none">
      <h2 className="text-2xl font-bold mb-4" style={{ color: '#111' }}>Connect Wallet</h2>
      
      <p className="text-gray-700 mb-6">
        BOOMERANG uses Varial SDK to support multiple Stellar wallets. Connect any compatible 
        wallet to start making payments.
      </p>

      <h3 className="text-xl font-bold mb-3" style={{ color: '#111' }}>Supported Wallets</h3>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <WalletCard name="Freighter" description="Browser extension for Chrome, Firefox, and Edge" recommended />
        <WalletCard name="Albedo" description="Web-based wallet with no installation required" />
        <WalletCard name="Lobstr" description="Mobile and web wallet with built-in exchange" />
        <WalletCard name="xBull" description="Mobile wallet with WalletConnect support" />
        <WalletCard name="Rabet" description="Browser extension with multi-account support" />
        <WalletCard name="WalletConnect" description="Connect any WalletConnect-compatible wallet" />
      </div>

      <h3 className="text-xl font-bold mb-3" style={{ color: '#111' }}>How to Connect</h3>

      <ol className="space-y-3 mb-6">
        <li className="flex gap-3">
          <span className="font-bold text-green-600">1.</span>
          <div>
            <strong>Click "Connect Wallet"</strong> button in the top-right corner
          </div>
        </li>
        <li className="flex gap-3">
          <span className="font-bold text-green-600">2.</span>
          <div>
            <strong>Choose your wallet</strong> from the Varial popup
          </div>
        </li>
        <li className="flex gap-3">
          <span className="font-bold text-green-600">3.</span>
          <div>
            <strong>Grant permission</strong> in your wallet extension/app
          </div>
        </li>
        <li className="flex gap-3">
          <span className="font-bold text-green-600">4.</span>
          <div>
            <strong>You're connected!</strong> Button turns green and shows your address
          </div>
        </li>
      </ol>

      <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4">
        <div className="flex gap-3">
          <AlertCircle className="w-5 h-5 text-yellow-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-yellow-900 mb-1">Security Note</p>
            <p className="text-sm text-yellow-800">
              Always verify you're on the correct BOOMERANG domain before connecting your wallet. 
              Never share your secret key with anyone.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function PaymentsSection() {
  return (
    <div className="prose max-w-none">
      <h2 className="text-2xl font-bold mb-4" style={{ color: '#111' }}>Making Payments</h2>
      
      <p className="text-gray-700 mb-6">
        Send VND to any Vietnamese bank account using USDC on Stellar.
      </p>

      <h3 className="text-xl font-bold mb-3" style={{ color: '#111' }}>Payment Flow</h3>

      <div className="space-y-4 mb-6">
        <FlowStep 
          number={1}
          title="Scan VietQR"
          description="Use your phone camera or upload a QR code image. BOOMERANG reads the recipient's bank details automatically."
        />
        <FlowStep 
          number={2}
          title="Review Quote"
          description="See the VND amount, USDC equivalent, exchange rate, and fees. Rate is locked for 60 seconds."
        />
        <FlowStep 
          number={3}
          title="Approve Escrow"
          description="Your wallet prompts you to approve sending USDC to the escrow account. This keeps funds safe until payout completes."
        />
        <FlowStep 
          number={4}
          title="Processing"
          description="BOOMERANG confirms your escrow deposit and initiates the VND payout to the recipient's bank."
        />
        <FlowStep 
          number={5}
          title="Completed"
          description="Recipient receives VND in their bank account. You receive a transaction passport with proof of payment."
        />
      </div>

      <h3 className="text-xl font-bold mb-3" style={{ color: '#111' }}>Payment States</h3>

      <div className="space-y-2 mb-6">
        <StateCard state="QUOTED" color="bg-gray-100" description="Quote generated, waiting for escrow" />
        <StateCard state="ESCROWED" color="bg-yellow-100" description="USDC locked in escrow, payout processing" />
        <StateCard state="PAYOUT_PROCESSING" color="bg-blue-100" description="VND transfer to recipient bank in progress" />
        <StateCard state="COMPLETED" color="bg-green-100" description="Payment successful, funds delivered" />
        <StateCard state="REFUND_AVAILABLE" color="bg-orange-100" description="Payout failed, refund available" />
        <StateCard state="REFUNDED" color="bg-purple-100" description="USDC refunded to your wallet" />
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
        <div className="flex gap-3">
          <Info className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-blue-900 mb-1">Escrow Protection</p>
            <p className="text-sm text-blue-800">
              Your USDC is held in a secure escrow account until the payout succeeds. If the 
              VND transfer fails, you can claim a full refund.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function TreasurySection() {
  return (
    <div className="prose max-w-none">
      <h2 className="text-2xl font-bold mb-4" style={{ color: '#111' }}>Institutional Treasury</h2>
      
      <p className="text-gray-700 mb-6">
        Manage organizational funds with team-based access control and approval workflows.
      </p>

      <h3 className="text-xl font-bold mb-3" style={{ color: '#111' }}>Organizations</h3>

      <p className="text-gray-700 mb-4">
        Organizations allow teams to collaborate on treasury operations with role-based permissions.
      </p>

      <h4 className="font-semibold mb-2">Roles</h4>
      <ul className="space-y-2 mb-6">
        <li className="flex items-start gap-2">
          <div className="w-16 font-semibold text-purple-600">ADMIN</div>
          <span>Full access: manage wallets, invite members, approve withdrawals</span>
        </li>
        <li className="flex items-start gap-2">
          <div className="w-16 font-semibold text-blue-600">OPERATOR</div>
          <span>Can create withdrawals and view balances, but cannot approve</span>
        </li>
        <li className="flex items-start gap-2">
          <div className="w-16 font-semibold text-green-600">APPROVER</div>
          <span>Can approve withdrawal requests created by operators</span>
        </li>
        <li className="flex items-start gap-2">
          <div className="w-16 font-semibold text-gray-600">VIEWER</div>
          <span>Read-only access to view balances and transaction history</span>
        </li>
      </ul>

      <h3 className="text-xl font-bold mb-3" style={{ color: '#111' }}>MPC Wallets</h3>

      <p className="text-gray-700 mb-4">
        Multi-Party Computation wallets provide institutional-grade security without a single point of failure.
      </p>

      <div className="space-y-3 mb-6">
        <FeatureCard
          title="No Private Keys"
          description="Private key is split across multiple parties using cryptographic techniques"
        />
        <FeatureCard
          title="Approval Policies"
          description="Require multiple team members to approve before executing transactions"
        />
        <FeatureCard
          title="Audit Trail"
          description="Complete history of who created and approved each transaction"
        />
      </div>

      <h3 className="text-xl font-bold mb-3" style={{ color: '#111' }}>Treasury Features</h3>

      <ul className="space-y-2">
        <li className="flex items-start gap-2">
          <CheckCircle2 className="w-5 h-5 text-green-600 shrink-0 mt-0.5" />
          <span>View real-time USDC and XLM balances across all MPC wallets</span>
        </li>
        <li className="flex items-start gap-2">
          <CheckCircle2 className="w-5 h-5 text-green-600 shrink-0 mt-0.5" />
          <span>Create withdrawal requests linked to payment orders</span>
        </li>
        <li className="flex items-start gap-2">
          <CheckCircle2 className="w-5 h-5 text-green-600 shrink-0 mt-0.5" />
          <span>Multi-signature approval workflow via Fystack dashboard</span>
        </li>
        <li className="flex items-start gap-2">
          <CheckCircle2 className="w-5 h-5 text-green-600 shrink-0 mt-0.5" />
          <span>Invite team members with granular role-based permissions</span>
        </li>
        <li className="flex items-start gap-2">
          <CheckCircle2 className="w-5 h-5 text-green-600 shrink-0 mt-0.5" />
          <span>Transaction history and analytics for compliance</span>
        </li>
      </ul>
    </div>
  );
}

function MPCWalletsSection() {
  return (
    <div className="prose max-w-none">
      <h2 className="text-2xl font-bold mb-4" style={{ color: '#111' }}>MPC Wallets</h2>
      
      <p className="text-gray-700 mb-6">
        BOOMERANG uses <strong>Fystack MPC wallets</strong> for institutional treasury management, 
        providing enterprise-grade security and multi-signature workflows for organizations handling 
        large cryptocurrency assets.
      </p>

      <div className="bg-gradient-to-r from-purple-50 to-blue-50 border border-purple-200 rounded-xl p-5 mb-6">
        <div className="flex items-start gap-3">
          <div 
            className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0"
            style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }}
          >
            <Shield className="w-5 h-5 text-white" />
          </div>
          <div>
            <h4 className="font-bold text-purple-900 mb-1">Powered by Fystack</h4>
            <p className="text-sm text-purple-800">
              Fystack is an enterprise MPC wallet infrastructure provider that enables secure, 
              scalable custody solutions for institutions. BOOMERANG integrates with Fystack's 
              API to create and manage Stellar wallets with multi-signature approval workflows.
            </p>
          </div>
        </div>
      </div>

      <h3 className="text-xl font-bold mb-3" style={{ color: '#111' }}>What is MPC?</h3>

      <p className="text-gray-700 mb-4">
        Multi-Party Computation (MPC) is a cryptographic technique that splits a private key into 
        multiple encrypted shares distributed across different parties or servers. No single party 
        ever holds the complete private key.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-green-50 border border-green-200 rounded-xl p-4">
          <Lock className="w-6 h-6 text-green-600 mb-2" />
          <h5 className="font-bold text-green-900 mb-1 text-sm">No Single Point of Failure</h5>
          <p className="text-sm text-green-800">
            Even if one key share is compromised, funds remain secure
          </p>
        </div>
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
          <Users className="w-6 h-6 text-blue-600 mb-2" />
          <h5 className="font-bold text-blue-900 mb-1 text-sm">Multi-Signature Control</h5>
          <p className="text-sm text-blue-800">
            Require multiple approvals before any transaction executes
          </p>
        </div>
        <div className="bg-purple-50 border border-purple-200 rounded-xl p-4">
          <Zap className="w-6 h-6 text-purple-600 mb-2" />
          <h5 className="font-bold text-purple-900 mb-1 text-sm">Fast & Flexible</h5>
          <p className="text-sm text-purple-800">
            Sign transactions programmatically via API or dashboard
          </p>
        </div>
      </div>

      <h3 className="text-xl font-bold mb-3" style={{ color: '#111' }}>Creating MPC Wallets</h3>

      <ol className="space-y-3 mb-6">
        <li>Navigate to <strong>Institutional Treasury</strong> page</li>
        <li>Click <strong>"Create Wallet"</strong> button (Admin only)</li>
        <li>Enter a wallet name (e.g., "Treasury Wallet", "Operations Fund")</li>
        <li>Wallet is created on Fystack infrastructure and synced to BOOMERANG</li>
        <li>Configure approval policies in Fystack dashboard</li>
        <li>Add team members as signers with different permission levels</li>
      </ol>

      <h3 className="text-xl font-bold mb-3" style={{ color: '#111' }}>Approval Workflow</h3>

      <div className="space-y-4 mb-6">
        <WorkflowStep
          step={1}
          title="Create Withdrawal"
          description="Operator or Admin creates a withdrawal request in BOOMERANG"
        />
        <WorkflowStep
          step={2}
          title="Approval Required"
          description="Request appears in Fystack dashboard for designated approvers"
        />
        <WorkflowStep
          step={3}
          title="Approvers Sign"
          description="Required number of approvers review and sign the transaction using their key shares"
        />
        <WorkflowStep
          step={4}
          title="Transaction Executes"
          description="Once threshold met, Fystack combines signatures and submits to Stellar"
        />
        <WorkflowStep
          step={5}
          title="Complete"
          description="Funds transferred, event logged in BOOMERANG audit trail"
        />
      </div>

      <h3 className="text-xl font-bold mb-3" style={{ color: '#111' }}>Fystack Features</h3>

      <ul className="space-y-2 mb-6">
        <li className="flex items-start gap-2">
          <CheckCircle2 className="w-5 h-5 text-green-600 shrink-0 mt-0.5" />
          <span><strong>Policy Engine:</strong> Define custom approval rules (e.g., 2-of-3, 3-of-5)</span>
        </li>
        <li className="flex items-start gap-2">
          <CheckCircle2 className="w-5 h-5 text-green-600 shrink-0 mt-0.5" />
          <span><strong>Role-Based Access:</strong> Assign different permissions to team members</span>
        </li>
        <li className="flex items-start gap-2">
          <CheckCircle2 className="w-5 h-5 text-green-600 shrink-0 mt-0.5" />
          <span><strong>Audit Logs:</strong> Complete transaction history and signer activity</span>
        </li>
        <li className="flex items-start gap-2">
          <CheckCircle2 className="w-5 h-5 text-green-600 shrink-0 mt-0.5" />
          <span><strong>API Integration:</strong> Programmatic wallet management and signing</span>
        </li>
        <li className="flex items-start gap-2">
          <CheckCircle2 className="w-5 h-5 text-green-600 shrink-0 mt-0.5" />
          <span><strong>Multi-Chain Support:</strong> Stellar, Ethereum, Bitcoin, and more</span>
        </li>
      </ul>

      <div className="bg-green-50 border border-green-200 rounded-xl p-4">
        <div className="flex gap-3">
          <Shield className="w-5 h-5 text-green-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-green-900 mb-1">Enterprise Security</p>
            <p className="text-sm text-green-800">
              MPC wallets are ideal for organizations handling large amounts. Even if one party 
              is compromised, funds remain secure. Fystack's infrastructure is SOC 2 compliant 
              and battle-tested by leading institutions.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function PartnersSection() {
  return (
    <div className="prose max-w-none">
      <h2 className="text-2xl font-bold mb-4" style={{ color: '#111' }}>Partners & Technology</h2>
      
      <p className="text-gray-700 mb-6">
        BOOMERANG is built on a foundation of cutting-edge technology partners who enable 
        secure, fast, and compliant cross-border payments.
      </p>

      {/* Gaian Section */}
      <div className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-2xl p-6 mb-8">
        <div className="flex items-start gap-4 mb-4">
          <div 
            className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0"
            style={{ background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)' }}
          >
            <Globe className="w-6 h-6 text-white" />
          </div>
          <div>
            <h3 className="text-2xl font-bold mb-2" style={{ color: '#111' }}>Gaian Solutions</h3>
            <p className="text-sm font-semibold text-green-700 mb-3">Banking Integration & VND Settlement Partner</p>
          </div>
        </div>

        <p className="text-gray-700 mb-4">
          <strong>Gaian Solutions</strong> is BOOMERANG's core banking integration partner, 
          providing the critical bridge between cryptocurrency and the Vietnamese banking system. 
          Gaian enables instant VND transfers to Vietnamese bank accounts while handling all 
          regulatory compliance and settlement operations.
        </p>

        <h4 className="text-lg font-bold mb-3" style={{ color: '#111' }}>What Gaian Does</h4>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div className="bg-white border border-green-200 rounded-xl p-4">
            <div className="flex items-center gap-2 mb-2">
              <ArrowUpRight className="w-5 h-5 text-green-600" />
              <h5 className="font-bold text-green-900 text-sm">VietQR Processing</h5>
            </div>
            <p className="text-sm text-gray-700">
              Scans and validates VietQR payment codes, extracts recipient banking details, 
              and calculates exact VND amounts
            </p>
          </div>
          
          <div className="bg-white border border-green-200 rounded-xl p-4">
            <div className="flex items-center gap-2 mb-2">
              <Building2 className="w-5 h-5 text-green-600" />
              <h5 className="font-bold text-green-900 text-sm">Banking Network</h5>
            </div>
            <p className="text-sm text-gray-700">
              Connects to major Vietnamese banks (Vietcombank, Techcombank, VPBank, etc.) 
              for instant VND transfers
            </p>
          </div>
          
          <div className="bg-white border border-green-200 rounded-xl p-4">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="w-5 h-5 text-green-600" />
              <h5 className="font-bold text-green-900 text-sm">Exchange Rates</h5>
            </div>
            <p className="text-sm text-gray-700">
              Provides real-time USDC/VND exchange rates with transparent spreads, 
              updated every few seconds
            </p>
          </div>
          
          <div className="bg-white border border-green-200 rounded-xl p-4">
            <div className="flex items-center gap-2 mb-2">
              <Shield className="w-5 h-5 text-green-600" />
              <h5 className="font-bold text-green-900 text-sm">Compliance & KYC</h5>
            </div>
            <p className="text-sm text-gray-700">
              Handles all regulatory requirements, AML/KYC checks, and transaction 
              monitoring per Vietnamese law
            </p>
          </div>
        </div>

        <h4 className="text-lg font-bold mb-3" style={{ color: '#111' }}>How It Works</h4>
        
        <ol className="space-y-2 mb-4 text-sm">
          <li><strong>1. User scans VietQR:</strong> Gaian API decodes banking details and amount</li>
          <li><strong>2. Exchange rate quoted:</strong> Real-time USDC/VND rate shown to user</li>
          <li><strong>3. USDC sent to escrow:</strong> User approves Stellar transaction to Gaian's escrow account</li>
          <li><strong>4. Gaian processes payment:</strong> Converts USDC to VND and initiates bank transfer</li>
          <li><strong>5. VND arrives:</strong> Recipient's bank account credited, usually within minutes</li>
          <li><strong>6. Settlement:</strong> Gaian releases USDC from escrow or refunds if transfer fails</li>
        </ol>

        <div className="bg-green-100 border border-green-300 rounded-xl p-4">
          <div className="flex gap-3">
            <CheckCircle2 className="w-5 h-5 text-green-700 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-green-900 mb-1">Licensed & Regulated</p>
              <p className="text-sm text-green-800">
                Gaian operates under Vietnamese financial regulations and maintains partnerships 
                with licensed money transfer operators. All transactions are compliant with SBV 
                (State Bank of Vietnam) requirements.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Fystack Section */}
      <div className="bg-gradient-to-r from-purple-50 to-blue-50 border border-purple-200 rounded-2xl p-6 mb-8">
        <div className="flex items-start gap-4 mb-4">
          <div 
            className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0"
            style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }}
          >
            <Shield className="w-6 h-6 text-white" />
          </div>
          <div>
            <h3 className="text-2xl font-bold mb-2" style={{ color: '#111' }}>Fystack</h3>
            <p className="text-sm font-semibold text-purple-700 mb-3">Enterprise MPC Wallet Infrastructure</p>
          </div>
        </div>

        <p className="text-gray-700 mb-4">
          <strong>Fystack</strong> provides the institutional-grade wallet infrastructure that powers 
          BOOMERANG's treasury management. Using Multi-Party Computation (MPC) technology, Fystack 
          enables organizations to manage cryptocurrency with enterprise security and multi-signature 
          approval workflows.
        </p>

        <h4 className="text-lg font-bold mb-3" style={{ color: '#111' }}>Why Fystack?</h4>
        
        <ul className="space-y-2 mb-4">
          <li className="flex items-start gap-2">
            <CheckCircle2 className="w-5 h-5 text-purple-600 shrink-0 mt-0.5" />
            <span><strong>No Hardware Wallets:</strong> No physical devices to lose or manage</span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle2 className="w-5 h-5 text-purple-600 shrink-0 mt-0.5" />
            <span><strong>No Seed Phrases:</strong> No 12/24-word phrases that can be stolen</span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle2 className="w-5 h-5 text-purple-600 shrink-0 mt-0.5" />
            <span><strong>Distributed Security:</strong> Key shares split across multiple parties</span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle2 className="w-5 h-5 text-purple-600 shrink-0 mt-0.5" />
            <span><strong>Policy-Based Control:</strong> Define custom approval rules (2-of-3, 3-of-5, etc.)</span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle2 className="w-5 h-5 text-purple-600 shrink-0 mt-0.5" />
            <span><strong>API-First:</strong> Programmatic access for automated treasury operations</span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle2 className="w-5 h-5 text-purple-600 shrink-0 mt-0.5" />
            <span><strong>Multi-Chain:</strong> Supports Stellar, Ethereum, Bitcoin, and more</span>
          </li>
        </ul>

        <h4 className="text-lg font-bold mb-3" style={{ color: '#111' }}>Enterprise Features</h4>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div className="bg-white border border-purple-200 rounded-xl p-4">
            <Lock className="w-5 h-5 text-purple-600 mb-2" />
            <h5 className="font-bold text-purple-900 mb-1 text-sm">SOC 2 Compliance</h5>
            <p className="text-sm text-gray-700">
              Audited infrastructure meeting enterprise security standards
            </p>
          </div>
          
          <div className="bg-white border border-purple-200 rounded-xl p-4">
            <Users className="w-5 h-5 text-purple-600 mb-2" />
            <h5 className="font-bold text-purple-900 mb-1 text-sm">Role-Based Access</h5>
            <p className="text-sm text-gray-700">
              Assign different permission levels to team members
            </p>
          </div>
          
          <div className="bg-white border border-purple-200 rounded-xl p-4">
            <FileText className="w-5 h-5 text-purple-600 mb-2" />
            <h5 className="font-bold text-purple-900 mb-1 text-sm">Complete Audit Logs</h5>
            <p className="text-sm text-gray-700">
              Every action tracked with timestamps and user attribution
            </p>
          </div>
          
          <div className="bg-white border border-purple-200 rounded-xl p-4">
            <Code className="w-5 h-5 text-purple-600 mb-2" />
            <h5 className="font-bold text-purple-900 mb-1 text-sm">Developer APIs</h5>
            <p className="text-sm text-gray-700">
              RESTful APIs for wallet creation, signing, and monitoring
            </p>
          </div>
        </div>

        <div className="bg-purple-100 border border-purple-300 rounded-xl p-4">
          <div className="flex gap-3">
            <Info className="w-5 h-5 text-purple-700 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-purple-900 mb-1">Learn More</p>
              <p className="text-sm text-purple-800">
                See the <strong>MPC Wallets</strong> section for detailed instructions on creating 
                and managing Fystack wallets in BOOMERANG.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Stellar Network */}
      <div className="bg-gradient-to-r from-blue-50 to-cyan-50 border border-blue-200 rounded-2xl p-6">
        <div className="flex items-start gap-4 mb-4">
          <div 
            className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0"
            style={{ background: 'linear-gradient(135deg, #3b82f6 0%, #06b6d4 100%)' }}
          >
            <Zap className="w-6 h-6 text-white" />
          </div>
          <div>
            <h3 className="text-2xl font-bold mb-2" style={{ color: '#111' }}>Stellar Network</h3>
            <p className="text-sm font-semibold text-blue-700 mb-3">Fast, Low-Cost Blockchain Infrastructure</p>
          </div>
        </div>

        <p className="text-gray-700 mb-4">
          BOOMERANG uses the <strong>Stellar blockchain</strong> for all cryptocurrency transactions. 
          Stellar is specifically designed for cross-border payments with sub-second finality and 
          minimal transaction fees (fractions of a cent).
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white border border-blue-200 rounded-xl p-4">
            <Zap className="w-5 h-5 text-blue-600 mb-2" />
            <h5 className="font-bold text-blue-900 mb-1 text-sm">3-5 Second Settlement</h5>
            <p className="text-sm text-gray-700">
              Transactions confirm in seconds, not minutes or hours
            </p>
          </div>
          
          <div className="bg-white border border-blue-200 rounded-xl p-4">
            <TrendingUp className="w-5 h-5 text-blue-600 mb-2" />
            <h5 className="font-bold text-blue-900 mb-1 text-sm">Low Fees</h5>
            <p className="text-sm text-gray-700">
              Network fees typically under $0.001 per transaction
            </p>
          </div>
          
          <div className="bg-white border border-blue-200 rounded-xl p-4">
            <Globe className="w-5 h-5 text-blue-600 mb-2" />
            <h5 className="font-bold text-blue-900 mb-1 text-sm">Built for Payments</h5>
            <p className="text-sm text-gray-700">
              Native support for multiple currencies and anchors
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function APISection() {
  return (
    <div className="prose max-w-none">
      <h2 className="text-2xl font-bold mb-4" style={{ color: '#111' }}>API Reference</h2>
      
      <p className="text-gray-700 mb-6">
        BOOMERANG provides a REST API for programmatic access to payments and treasury operations.
      </p>

      <h3 className="text-xl font-bold mb-3" style={{ color: '#111' }}>Base URL</h3>
      <CodeBlock code="https://your-domain.com/api" />

      <h3 className="text-xl font-bold mb-3" style={{ color: '#111' }}>Authentication</h3>
      <p className="text-gray-700 mb-4">
        Include your JWT token in the Authorization header:
      </p>
      <CodeBlock code="Authorization: Bearer YOUR_JWT_TOKEN" />

      <h3 className="text-xl font-bold mb-3" style={{ color: '#111' }}>Key Endpoints</h3>

      <div className="space-y-4">
        <EndpointCard
          method="POST"
          path="/payments/parse-qr"
          description="Parse a VietQR code and extract bank details"
        />
        <EndpointCard
          method="POST"
          path="/payments/quote"
          description="Get exchange rate quote for a payment"
        />
        <EndpointCard
          method="POST"
          path="/payments"
          description="Create a new payment"
        />
        <EndpointCard
          method="GET"
          path="/payments/{id}"
          description="Get payment details and status"
        />
        <EndpointCard
          method="GET"
          path="/mpc-wallets"
          description="List organization's MPC wallets"
        />
        <EndpointCard
          method="POST"
          path="/mpc-wallets"
          description="Create a new MPC wallet"
        />
        <EndpointCard
          method="POST"
          path="/mpc-wallets/{id}/withdrawals"
          description="Create a withdrawal request"
        />
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mt-6">
        <div className="flex gap-3">
          <Code className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-blue-900 mb-1">Full API Documentation</p>
            <p className="text-sm text-blue-800 mb-2">
              Complete API reference with request/response examples available in OpenAPI format.
            </p>
            <a href="#" className="text-sm text-blue-600 hover:underline inline-flex items-center gap-1">
              View API Docs <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

function TroubleshootingSection() {
  return (
    <div className="prose max-w-none">
      <h2 className="text-2xl font-bold mb-4" style={{ color: '#111' }}>Troubleshooting</h2>
      
      <p className="text-gray-700 mb-6">
        Common issues and solutions when using BOOMERANG.
      </p>

      <div className="space-y-6">
        <TroubleshootCard
          title="Wallet won't connect"
          problems={[
            "Make sure your wallet extension is installed and unlocked",
            "Try refreshing the page and connecting again",
            "Check that you're on Stellar testnet (not mainnet)",
            "Clear browser cache and cookies"
          ]}
        />

        <TroubleshootCard
          title="Can't send USDC"
          problems={[
            "Ensure you have added the USDC trustline",
            "Check you have enough XLM for transaction fees (~0.001 XLM)",
            "Verify your wallet is connected to Stellar testnet",
            "Make sure you have sufficient USDC balance"
          ]}
        />

        <TroubleshootCard
          title="Payment stuck in ESCROWED"
          problems={[
            "VND payout may take 1-5 minutes to process",
            "Check payment status in Dashboard",
            "If > 10 minutes, contact support with payment ID",
            "Refund is available if payout fails"
          ]}
        />

        <TroubleshootCard
          title="MPC wallet not showing"
          problems={[
            "Click the 'Sync' button to import existing wallets",
            "Ensure you're logged into the correct organization",
            "Check that wallet was created successfully in Fystack",
            "Refresh the page and check again"
          ]}
        />

        <TroubleshootCard
          title="Can't create organization"
          problems={[
            "Make sure you're logged in",
            "Check that organization name is unique",
            "Clear browser cache if page keeps redirecting",
            "Try logging out and logging back in"
          ]}
        />
      </div>

      <div className="bg-purple-50 border border-purple-200 rounded-xl p-4 mt-6">
        <div className="flex gap-3">
          <FileText className="w-5 h-5 text-purple-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-purple-900 mb-1">Need More Help?</p>
            <p className="text-sm text-purple-800 mb-2">
              If you're still experiencing issues, contact our support team with:
            </p>
            <ul className="text-sm text-purple-800 space-y-1 ml-4 list-disc">
              <li>Your wallet address</li>
              <li>Payment ID or transaction hash</li>
              <li>Screenshot of the error</li>
              <li>Browser console logs (F12 → Console tab)</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// Helper Components
// ============================================================================

function InfoCard({ icon: Icon, title, description }: { icon: any; title: string; description: string }) {
  return (
    <div className="rounded-xl p-4 border border-gray-200">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center shrink-0">
          <Icon className="w-5 h-5 text-green-600" />
        </div>
        <div>
          <h4 className="font-semibold text-gray-900 mb-1">{title}</h4>
          <p className="text-sm text-gray-600">{description}</p>
        </div>
      </div>
    </div>
  );
}

function StepCard({ number, title, description }: { number: number; title: string; description: string }) {
  return (
    <div className="flex gap-4">
      <div className="w-8 h-8 rounded-full bg-green-600 text-white flex items-center justify-center font-bold shrink-0">
        {number}
      </div>
      <div>
        <h4 className="font-semibold text-gray-900 mb-1">{title}</h4>
        <p className="text-sm text-gray-600">{description}</p>
      </div>
    </div>
  );
}

function WalletCard({ name, description, recommended }: { name: string; description: string; recommended?: boolean }) {
  return (
    <div className="rounded-xl p-4 border border-gray-200">
      <div className="flex items-start justify-between mb-2">
        <h4 className="font-semibold text-gray-900">{name}</h4>
        {recommended && (
          <span className="px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-700">
            Recommended
          </span>
        )}
      </div>
      <p className="text-sm text-gray-600">{description}</p>
    </div>
  );
}

function FlowStep({ number, title, description }: { number: number; title: string; description: string }) {
  return (
    <div className="flex gap-4">
      <div className="flex flex-col items-center">
        <div className="w-8 h-8 rounded-full bg-green-600 text-white flex items-center justify-center font-bold shrink-0">
          {number}
        </div>
        <div className="w-0.5 h-full bg-green-200 mt-2" />
      </div>
      <div className="pb-4">
        <h4 className="font-semibold text-gray-900 mb-1">{title}</h4>
        <p className="text-sm text-gray-600">{description}</p>
      </div>
    </div>
  );
}

function StateCard({ state, color, description }: { state: string; color: string; description: string }) {
  return (
    <div className="flex items-center gap-3 p-3 rounded-lg border border-gray-200">
      <span className={`px-2 py-1 rounded text-xs font-semibold ${color}`}>{state}</span>
      <span className="text-sm text-gray-600">{description}</span>
    </div>
  );
}

function FeatureCard({ title, description }: { title: string; description: string }) {
  return (
    <div className="flex items-start gap-3 p-3 rounded-lg border border-gray-200">
      <CheckCircle2 className="w-5 h-5 text-green-600 shrink-0 mt-0.5" />
      <div>
        <h5 className="font-semibold text-gray-900 mb-1">{title}</h5>
        <p className="text-sm text-gray-600">{description}</p>
      </div>
    </div>
  );
}

function WorkflowStep({ step, title, description }: { step: number; title: string; description: string }) {
  return (
    <div className="flex gap-4">
      <div className="flex flex-col items-center">
        <div className="w-8 h-8 rounded-full bg-purple-600 text-white flex items-center justify-center font-bold shrink-0">
          {step}
        </div>
        {step < 5 && <ChevronRight className="w-5 h-5 text-purple-300 rotate-90 mt-1" />}
      </div>
      <div>
        <h4 className="font-semibold text-gray-900 mb-1">{title}</h4>
        <p className="text-sm text-gray-600">{description}</p>
      </div>
    </div>
  );
}

function CodeBlock({ code }: { code: string }) {
  return (
    <div className="bg-gray-900 text-gray-100 rounded-lg p-4 font-mono text-sm mb-4">
      {code}
    </div>
  );
}

function EndpointCard({ method, path, description }: { method: string; path: string; description: string }) {
  const methodColors: Record<string, string> = {
    GET: 'bg-blue-100 text-blue-700',
    POST: 'bg-green-100 text-green-700',
    PUT: 'bg-yellow-100 text-yellow-700',
    DELETE: 'bg-red-100 text-red-700',
  };

  return (
    <div className="rounded-lg border border-gray-200 p-4">
      <div className="flex items-start gap-3 mb-2">
        <span className={`px-2 py-1 rounded text-xs font-bold ${methodColors[method]}`}>
          {method}
        </span>
        <code className="text-sm font-mono text-gray-900">{path}</code>
      </div>
      <p className="text-sm text-gray-600 ml-14">{description}</p>
    </div>
  );
}

function TroubleshootCard({ title, problems }: { title: string; problems: string[] }) {
  return (
    <div className="rounded-xl border border-gray-200 p-4">
      <h4 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
        <AlertCircle className="w-5 h-5 text-orange-600" />
        {title}
      </h4>
      <ul className="space-y-2">
        {problems.map((problem, idx) => (
          <li key={idx} className="flex items-start gap-2 text-sm text-gray-600">
            <ChevronRight className="w-4 h-4 text-gray-400 shrink-0 mt-0.5" />
            {problem}
          </li>
        ))}
      </ul>
    </div>
  );
}
