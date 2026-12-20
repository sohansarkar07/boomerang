/**
 * Members Page - Organization Team Management
 * 
 * View and manage organization members, roles, and invitations
 */

import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { 
  Users, Plus, Mail, Shield, Eye, X, ArrowLeft,
  Home, TrendingUp, Compass, User, MoreVertical, Trash2
} from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { useOrganization } from '@/lib/organization-context';
import { cn } from '@/lib/cn';
import toast from 'react-hot-toast';
import '../styles/institutional-redesign.css';

interface Member {
  id: string;
  userId: string;
  role: 'ADMIN' | 'OPERATOR' | 'APPROVER' | 'VIEWER';
  status: 'ACTIVE' | 'INVITED' | 'SUSPENDED';
  joinedAt: string;
  user: {
    email: string;
    name: string | null;
  };
}

const ROLE_COLORS: Record<string, { bg: string; text: string }> = {
  ADMIN: { bg: '#E6F7EB', text: '#2E7D32' },
  OPERATOR: { bg: '#E0F4FF', text: '#0969DA' },
  APPROVER: { bg: '#FFF4CE', text: '#B54708' },
  VIEWER: { bg: '#F3F5EF', text: '#7A7F7A' },
};

const ROLE_DESCRIPTIONS: Record<string, string> = {
  ADMIN: 'Full access - Can manage everything',
  OPERATOR: 'Can create wallets and transactions',
  APPROVER: 'Can approve transactions',
  VIEWER: 'Read-only access to treasury',
};

export function MembersPage() {
  const navigate = useNavigate();
  const { token } = useAuth();
  const { currentOrganization, isAdmin } = useOrganization();

  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviting, setInviting] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<'OPERATOR' | 'APPROVER' | 'VIEWER'>('VIEWER');

  useEffect(() => {
    loadMembers();
  }, [currentOrganization]);

  async function loadMembers() {
    if (!token || !currentOrganization) return;

    try {
      const res = await fetch(`/api/organizations/${currentOrganization.id}/members`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (res.ok) {
        const data = await res.json();
        setMembers(data.data || []);
      }
    } catch (error) {
      console.error('[members] Failed to load:', error);
    } finally {
      setLoading(false);
    }
  }

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !currentOrganization) return;

    if (!inviteEmail.trim()) {
      toast.error('Please enter an email address');
      return;
    }

    setInviting(true);
    try {
      const res = await fetch(`/api/organizations/${currentOrganization.id}/members/invite`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: inviteEmail.trim(),
          role: inviteRole,
        }),
      });

      if (res.ok) {
        toast.success('Invitation sent successfully!');
        setShowInviteModal(false);
        setInviteEmail('');
        setInviteRole('VIEWER');
        await loadMembers();
      } else {
        const data = await res.json();
        toast.error(data.error?.message || 'Failed to send invitation');
      }
    } catch (error) {
      console.error('[members] Failed to invite:', error);
      toast.error('Failed to send invitation');
    } finally {
      setInviting(false);
    }
  }

  if (!currentOrganization) {
    return (
      <div className="min-h-screen pb-28 lg:pb-10" style={{ background: 'linear-gradient(180deg, #C5E27A 0%, #A9D26A 100%)' }}>
        <div className="flex items-center justify-center min-h-[60vh]">
          <p className="text-sm" style={{ color: '#7A7F7A' }}>Loading organization...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-28 lg:pb-10" style={{ background: 'linear-gradient(180deg, #C5E27A 0%, #A9D26A 100%)' }}>
      
      {/* Main content */}
      <div className="max-w-[1280px] mx-auto px-5 md:px-8 py-6 md:py-8">
        
        {/* Header */}
        <div className="mb-6 md:mb-8">
          <button
            onClick={() => navigate('/institutional')}
            className="inline-flex items-center gap-2 text-sm font-medium mb-4 hover:underline focus:outline-none focus:ring-2 focus:ring-[#3FB950] rounded px-2 py-1"
            style={{ color: '#7A7F7A' }}
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Treasury
          </button>

          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider mb-2" style={{ color: '#7A7F7A' }}>
                ORGANIZATION MANAGEMENT
              </p>
              <h1 className="text-3xl md:text-5xl font-bold" style={{ letterSpacing: '-0.02em', color: '#111' }}>
                Team Members
              </h1>
            </div>

            {isAdmin && (
              <button 
                onClick={() => setShowInviteModal(true)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold transition-all hover:scale-[1.02] active:scale-98 focus:outline-none focus:ring-2 focus:ring-[#3FB950] focus:ring-offset-2"
                style={{ background: '#C6FF00', color: '#111' }}
              >
                <Plus className="w-4 h-4" />
                Invite Member
              </button>
            )}
          </div>
        </div>

        {/* Members List */}
        <div 
          className="rounded-[28px] p-6 md:p-8"
          style={{ background: 'white' }}
        >
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-lg font-bold mb-1" style={{ letterSpacing: '-0.01em', color: '#111' }}>
                Active Members
              </h2>
              <p className="text-sm" style={{ color: '#7A7F7A' }}>
                {members.length} member{members.length !== 1 ? 's' : ''} in {currentOrganization.name}
              </p>
            </div>
          </div>

          {loading ? (
            <div className="text-center py-12">
              <svg
                className="animate-spin h-8 w-8 mx-auto mb-4"
                style={{ color: '#7A7F7A' }}
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                />
              </svg>
              <p className="text-sm" style={{ color: '#7A7F7A' }}>Loading members...</p>
            </div>
          ) : members.length > 0 ? (
            <div className="space-y-3">
              {members.map((member) => {
                const roleColor = ROLE_COLORS[member.role];
                return (
                  <div
                    key={member.id}
                    className="p-4 md:p-5 rounded-2xl transition-all hover:shadow-sm"
                    style={{ background: '#F3F5EF' }}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-3 flex-1 min-w-0">
                        <div 
                          className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
                          style={{ background: roleColor.bg }}
                        >
                          <User className="w-5 h-5" style={{ color: roleColor.text }} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-sm truncate" style={{ color: '#111' }}>
                            {member.user.name || member.user.email}
                          </p>
                          {member.user.name && (
                            <p className="text-xs truncate" style={{ color: '#7A7F7A' }}>
                              {member.user.email}
                            </p>
                          )}
                          <div className="flex items-center gap-2 mt-2 flex-wrap">
                            <span 
                              className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
                              style={{ background: roleColor.bg, color: roleColor.text }}
                            >
                              {member.role}
                            </span>
                            {member.status === 'INVITED' && (
                              <span 
                                className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
                                style={{ background: '#FFF4CE', color: '#B54708' }}
                              >
                                PENDING
                              </span>
                            )}
                          </div>
                          <p className="text-xs mt-1" style={{ color: '#7A7F7A' }}>
                            Joined {new Date(member.joinedAt).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      {isAdmin && member.role !== 'ADMIN' && (
                        <button
                          className="w-8 h-8 rounded-full flex items-center justify-center transition-all hover:bg-white focus:outline-none focus:ring-2 focus:ring-[#3FB950]"
                          aria-label="More options"
                        >
                          <MoreVertical className="w-4 h-4" style={{ color: '#7A7F7A' }} />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-12">
              <div 
                className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4"
                style={{ background: '#F3F5EF' }}
              >
                <Users className="w-8 h-8" style={{ color: '#7A7F7A' }} />
              </div>
              <p className="text-sm font-semibold mb-1" style={{ color: '#111' }}>
                No members yet
              </p>
              <p className="text-sm mb-6" style={{ color: '#7A7F7A' }}>
                Invite team members to collaborate
              </p>
              {isAdmin && (
                <button 
                  onClick={() => setShowInviteModal(true)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full font-semibold transition-all hover:scale-[1.02] active:scale-98 focus:outline-none focus:ring-2 focus:ring-[#3FB950] focus:ring-offset-2"
                  style={{ background: 'linear-gradient(135deg, #0B1F12 0%, #1F6B3A 100%)', color: 'white' }}
                >
                  <Plus className="w-4 h-4" />
                  Invite First Member
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Invite Modal */}
      {showInviteModal && (
        <div 
          className="fixed inset-0 z-[100] flex items-center justify-center p-4"
          style={{ background: 'rgba(0,0,0,0.6)' }}
          onClick={() => setShowInviteModal(false)}
        >
          <div 
            className="max-w-md w-full rounded-[28px] p-6 md:p-8"
            style={{ background: 'white' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold" style={{ letterSpacing: '-0.01em', color: '#111' }}>
                Invite Team Member
              </h2>
              <button
                onClick={() => setShowInviteModal(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center transition-all hover:bg-[#F3F5EF] focus:outline-none focus:ring-2 focus:ring-[#3FB950]"
                aria-label="Close"
              >
                <X className="w-5 h-5" style={{ color: '#7A7F7A' }} />
              </button>
            </div>

            <form onSubmit={handleInvite}>
              <div className="mb-6">
                <label className="text-xs font-semibold uppercase tracking-wider mb-2 block" style={{ color: '#7A7F7A' }}>
                  Email Address
                </label>
                <input
                  type="email"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  className="w-full px-4 py-3 rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#3FB950]"
                  style={{ background: '#F3F5EF', border: '1px solid rgba(0,0,0,0.06)', color: '#111' }}
                  placeholder="teammate@example.com"
                  disabled={inviting}
                  autoFocus
                />
              </div>

              <div className="mb-6">
                <label className="text-xs font-semibold uppercase tracking-wider mb-2 block" style={{ color: '#7A7F7A' }}>
                  Role
                </label>
                <select
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value as any)}
                  className="w-full px-4 py-3 rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#3FB950]"
                  style={{ background: '#F3F5EF', border: '1px solid rgba(0,0,0,0.06)', color: '#111' }}
                  disabled={inviting}
                >
                  <option value="VIEWER">Viewer - Read-only access</option>
                  <option value="APPROVER">Approver - Can approve transactions</option>
                  <option value="OPERATOR">Operator - Can create wallets & transactions</option>
                </select>
                <p className="text-xs mt-2" style={{ color: '#7A7F7A' }}>
                  {ROLE_DESCRIPTIONS[inviteRole]}
                </p>
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowInviteModal(false)}
                  disabled={inviting}
                  className="flex-1 px-5 py-3 rounded-full font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-[#3FB950] focus:ring-offset-2 disabled:opacity-50"
                  style={{ background: '#F3F5EF', color: '#111' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={inviting || !inviteEmail.trim()}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-[#3FB950] focus:ring-offset-2 disabled:opacity-50"
                  style={{ background: '#111', color: 'white' }}
                >
                  {inviting ? (
                    <>
                      <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                      </svg>
                      Sending...
                    </>
                  ) : (
                    <>
                      <Mail className="w-4 h-4" />
                      Send Invite
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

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

          <Link to="/analytics" className="flex flex-col items-center justify-center" aria-label="Stats">
            <TrendingUp className="w-5 h-5" style={{ color: '#7A7F7A' }} />
            <span className="text-[10px] mt-1" style={{ color: '#7A7F7A' }}>Stats</span>
          </Link>

          <Link to="/institutional" className="flex flex-col items-center justify-center relative" aria-label="Explore">
            <div 
              className="w-11 h-11 rounded-full flex items-center justify-center"
              style={{ background: '#111' }}
            >
              <Compass className="w-5 h-5 text-white" />
            </div>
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
