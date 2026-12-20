/**
 * Organization Onboarding Page - Redesign
 * 
 * Mobile-first onboarding for creating organization
 */

import { useState, FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useOrganization } from '../lib/organization-context';
import { cn } from '../lib/cn';
import { Shield, Building2, Users, FileCheck, ArrowRight } from 'lucide-react';
import '../styles/institutional-redesign.css';

export function OrganizationOnboardingPageRedesign() {
  const navigate = useNavigate();
  const { createOrganization, isLoading, error } = useOrganization();

  const [organizationName, setOrganizationName] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSkipForNow = () => {
    navigate('/dashboard', { replace: true });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    if (!organizationName.trim()) {
      setLocalError('Organization name is required');
      return;
    }

    try {
      const newOrg = await createOrganization(organizationName.trim());
      console.log('[onboarding] Organization created:', newOrg);
      setSuccess(true);
      
      // Wait a bit longer to ensure organization is set in context
      setTimeout(() => {
        console.log('[onboarding] Navigating to dashboard');
        navigate('/dashboard', { replace: true });
      }, 2000);
    } catch (err) {
      console.error('[onboarding] Failed to create organization:', err);
      setLocalError(err instanceof Error ? err.message : 'Failed to create organization');
    }
  };

  const displayError = localError || error;

  if (success) {
    return (
      <div className="institutional-treasury-redesign min-h-screen flex items-center justify-center bg-gradient-to-br from-green-bright to-lime px-6">
        <div className="text-center">
          <div className="mb-6 inline-flex items-center justify-center w-20 h-20 rounded-full bg-black">
            <svg className="w-10 h-10 text-lime" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h2 className="heading-lg mb-2">Organization Created!</h2>
          <p className="body text-grey">Redirecting to dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="institutional-treasury-redesign min-h-screen bg-white">
      {/* Header */}
      <div className="px-6 pt-12 pb-8 text-center border-b border-line">
        <div className="mb-6 inline-flex items-center justify-center w-16 h-16 bg-black rounded-2xl">
          <Building2 className="w-8 h-8 text-lime" strokeWidth={2} />
        </div>
        <h1 className="heading-lg mb-2">Set up your organization</h1>
        <p className="body text-grey max-w-md mx-auto">
          Enable Institutional Treasury features for team-based operations
        </p>
      </div>

      <div className="max-w-2xl mx-auto px-6 py-8">
        {/* Onboarding Form */}
        <div className="card-glass p-6 lg:p-8 mb-8">
          <h2 className="heading-md mb-6">Create Organization</h2>

          {displayError && (
            <div className="mb-6 p-4 rounded-xl bg-danger-bg border border-danger/20">
              <p className="text-sm text-danger font-medium">{displayError}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label htmlFor="orgName" className="label mb-2">
                Organization Name
              </label>
              <input
                id="orgName"
                type="text"
                value={organizationName}
                onChange={(e) => setOrganizationName(e.target.value)}
                disabled={isLoading}
                className="input"
                placeholder="Your organization name"
                autoFocus
                required
              />
              <p className="micro-label text-grey mt-2">
                Choose a name for your institutional treasury organization
              </p>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="btn-pill w-full bg-black text-white hover:shadow-float disabled:opacity-50"
            >
              {isLoading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Creating...
                </span>
              ) : (
                <span className="flex items-center justify-center gap-2">
                  Create Organization
                  <ArrowRight className="w-5 h-5" />
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={handleSkipForNow}
              disabled={isLoading}
              className="btn-pill w-full bg-white border-2 border-line text-black hover:bg-sheet disabled:opacity-50"
            >
              I'll do this later
            </button>
          </form>
        </div>

        {/* Features Grid */}
        <div className="grid md:grid-cols-3 gap-4">
          <div className="card-glass p-5 text-center">
            <div className="w-12 h-12 bg-black rounded-xl flex items-center justify-center mx-auto mb-3">
              <Shield className="w-6 h-6 text-lime" />
            </div>
            <h3 className="font-semibold mb-2 text-sm">Admin Access</h3>
            <p className="micro-label text-grey">
              Full control to manage your organization
            </p>
          </div>

          <div className="card-glass p-5 text-center">
            <div className="w-12 h-12 bg-black rounded-xl flex items-center justify-center mx-auto mb-3">
              <Users className="w-6 h-6 text-lime" />
            </div>
            <h3 className="font-semibold mb-2 text-sm">Team Roles</h3>
            <p className="micro-label text-grey">
              Invite members with different permissions
            </p>
          </div>

          <div className="card-glass p-5 text-center">
            <div className="w-12 h-12 bg-black rounded-xl flex items-center justify-center mx-auto mb-3">
              <FileCheck className="w-6 h-6 text-lime" />
            </div>
            <h3 className="font-semibold mb-2 text-sm">Audit Trail</h3>
            <p className="micro-label text-grey">
              Complete history of treasury operations
            </p>
          </div>
        </div>

        {/* Info Card */}
        <div className="card-gradient-bright p-6 mt-8">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center shrink-0">
              <Building2 className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="font-semibold text-white mb-1">Next Steps</h3>
              <p className="text-sm text-white/90">
                After creating your organization, you'll be able to set up MPC wallets, invite team members, and configure treasury policies.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
