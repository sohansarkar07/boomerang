/**
 * Profile Page - Polished Design
 * 
 * User profile with account settings and organization management
 */

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  User, Mail, Shield, Building2, LogOut, Edit2, 
  Key, Bell, Globe, ChevronRight, Camera,
  Home, TrendingUp, Compass
} from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { useOrganization } from '@/lib/organization-context';
import { cn } from '@/lib/cn';
import toast from 'react-hot-toast';
import '../styles/institutional-redesign.css';

export function ProfilePage() {
  const { user, logout } = useAuth();
  const { currentOrganization, organizations } = useOrganization();
  const [activeTab, setActiveTab] = useState<'profile' | 'security' | 'notifications'>('profile');

  const handleLogout = async () => {
    await logout();
    toast.success('Logged out successfully');
  };

  return (
    <div className="min-h-screen pb-28 lg:pb-10" style={{ background: 'linear-gradient(180deg, #C5E27A 0%, #A9D26A 100%)' }}>
      
      {/* Main Content */}
      <div className="max-w-[1280px] mx-auto px-5 md:px-8 py-6 md:py-8">
        
        {/* Header with Avatar */}
        <div className="mb-6 md:mb-8">
          <div 
            className="rounded-[32px] p-6 md:p-8 relative overflow-hidden"
            style={{ 
              background: 'linear-gradient(135deg, #0B1F12 0%, #1F6B3A 100%)',
              boxShadow: '0 20px 40px rgba(0,0,0,0.18)'
            }}
          >
            <div className="relative z-10">
              <div className="flex flex-col md:flex-row items-center md:items-start gap-6">
                {/* Avatar */}
                <div className="relative">
                  <div 
                    className="w-24 h-24 rounded-full flex items-center justify-center text-white font-bold text-3xl"
                    style={{ background: 'linear-gradient(135deg, #3FB950 0%, #1F6B3A 100%)' }}
                  >
                    {user?.name?.[0] || user?.email?.[0] || 'U'}
                  </div>
                  <button 
                    className="absolute bottom-0 right-0 w-8 h-8 rounded-full flex items-center justify-center transition-all hover:scale-110 focus:outline-none focus:ring-2 focus:ring-[#3FB950] focus:ring-offset-2"
                    style={{ background: '#C6FF00' }}
                    aria-label="Change photo"
                  >
                    <Camera className="w-4 h-4" style={{ color: '#111' }} />
                  </button>
                </div>

                {/* User Info */}
                <div className="flex-1 text-center md:text-left">
                  <h1 className="text-2xl md:text-3xl font-bold text-white mb-2" style={{ letterSpacing: '-0.02em' }}>
                    {user?.name || 'User'}
                  </h1>
                  <p className="text-base text-white/80 mb-4">{user?.email}</p>
                  
                  <div className="flex flex-wrap gap-2 justify-center md:justify-start">
                    <div 
                      className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium"
                      style={{ background: '#CFF5CF', color: '#2E7D32' }}
                    >
                      <Shield className="w-3.5 h-3.5" />
                      Admin
                    </div>
                    {currentOrganization && (
                      <div 
                        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium"
                        style={{ background: 'rgba(255,255,255,0.1)', color: 'white' }}
                      >
                        <Building2 className="w-3.5 h-3.5" />
                        {currentOrganization.name}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="mb-6 md:mb-8">
          <div 
            className="inline-flex p-1 rounded-full"
            style={{ background: 'white' }}
          >
            <button
              onClick={() => setActiveTab('profile')}
              className={cn(
                'px-6 py-2 rounded-full text-sm font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-[#3FB950] focus:ring-offset-2',
                activeTab === 'profile' 
                  ? 'bg-black text-white' 
                  : 'text-black hover:bg-[#F3F5EF]'
              )}
            >
              Profile
            </button>
            <button
              onClick={() => setActiveTab('security')}
              className={cn(
                'px-6 py-2 rounded-full text-sm font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-[#3FB950] focus:ring-offset-2',
                activeTab === 'security' 
                  ? 'bg-black text-white' 
                  : 'text-black hover:bg-[#F3F5EF]'
              )}
            >
              Security
            </button>
            <button
              onClick={() => setActiveTab('notifications')}
              className={cn(
                'px-6 py-2 rounded-full text-sm font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-[#3FB950] focus:ring-offset-2',
                activeTab === 'notifications' 
                  ? 'bg-black text-white' 
                  : 'text-black hover:bg-[#F3F5EF]'
              )}
            >
              Notifications
            </button>
          </div>
        </div>

        {/* Profile Tab */}
        {activeTab === 'profile' && (
          <div className="space-y-4">
            {/* Account Information */}
            <div 
              className="rounded-[28px] p-6 md:p-8"
              style={{ background: 'white' }}
            >
              <h2 className="text-lg font-bold mb-6" style={{ letterSpacing: '-0.01em', color: '#111' }}>
                Account Information
              </h2>
              
              <div className="space-y-4">
                {/* Name */}
                <div className="flex items-center justify-between p-4 rounded-2xl hover:bg-[#F3F5EF] transition-colors">
                  <div className="flex items-center gap-3">
                    <div 
                      className="w-10 h-10 rounded-full flex items-center justify-center"
                      style={{ background: '#F3F5EF' }}
                    >
                      <User className="w-5 h-5" style={{ color: '#3FB950' }} />
                    </div>
                    <div>
                      <p className="text-sm font-semibold" style={{ color: '#111' }}>Full Name</p>
                      <p className="text-xs" style={{ color: '#7A7F7A' }}>{user?.name || 'Not set'}</p>
                    </div>
                  </div>
                  <button 
                    className="w-9 h-9 rounded-full flex items-center justify-center transition-all hover:bg-[#F3F5EF] focus:outline-none focus:ring-2 focus:ring-[#3FB950] focus:ring-offset-2"
                    aria-label="Edit name"
                  >
                    <Edit2 className="w-4 h-4" style={{ color: '#7A7F7A' }} />
                  </button>
                </div>

                {/* Email */}
                <div className="flex items-center justify-between p-4 rounded-2xl hover:bg-[#F3F5EF] transition-colors">
                  <div className="flex items-center gap-3">
                    <div 
                      className="w-10 h-10 rounded-full flex items-center justify-center"
                      style={{ background: '#F3F5EF' }}
                    >
                      <Mail className="w-5 h-5" style={{ color: '#3FB950' }} />
                    </div>
                    <div>
                      <p className="text-sm font-semibold" style={{ color: '#111' }}>Email</p>
                      <p className="text-xs" style={{ color: '#7A7F7A' }}>{user?.email}</p>
                    </div>
                  </div>
                  <button 
                    className="w-9 h-9 rounded-full flex items-center justify-center transition-all hover:bg-[#F3F5EF] focus:outline-none focus:ring-2 focus:ring-[#3FB950] focus:ring-offset-2"
                    aria-label="Edit email"
                  >
                    <Edit2 className="w-4 h-4" style={{ color: '#7A7F7A' }} />
                  </button>
                </div>
              </div>
            </div>

            {/* Organizations */}
            {organizations && organizations.length > 0 && (
              <div 
                className="rounded-[28px] p-6 md:p-8"
                style={{ background: 'white' }}
              >
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-lg font-bold" style={{ letterSpacing: '-0.01em', color: '#111' }}>
                    Organizations
                  </h2>
                  <Link 
                    to="/organization/onboarding"
                    className="text-sm font-semibold hover:underline focus:outline-none focus:ring-2 focus:ring-[#3FB950] focus:ring-offset-2 rounded px-2 py-1"
                    style={{ color: '#3FB950' }}
                  >
                    Create New
                  </Link>
                </div>

                <div className="space-y-3">
                  {organizations.map((org) => (
                    <button
                      key={org.id}
                      className={cn(
                        'w-full flex items-center justify-between p-4 rounded-2xl transition-all hover:shadow-md focus:outline-none focus:ring-2 focus:ring-[#3FB950] focus:ring-offset-2',
                        currentOrganization?.id === org.id ? 'ring-2 ring-[#3FB950]' : ''
                      )}
                      style={{ background: '#F3F5EF' }}
                    >
                      <div className="flex items-center gap-3">
                        <div 
                          className="w-10 h-10 rounded-full flex items-center justify-center"
                          style={{ background: 'white' }}
                        >
                          <Building2 className="w-5 h-5" style={{ color: '#3FB950' }} />
                        </div>
                        <div className="text-left">
                          <p className="text-sm font-semibold" style={{ color: '#111' }}>{org.name}</p>
                          <p className="text-xs" style={{ color: '#7A7F7A' }}>{org.role}</p>
                        </div>
                      </div>
                      {currentOrganization?.id === org.id && (
                        <div 
                          className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
                          style={{ background: '#CFF5CF', color: '#2E7D32' }}
                        >
                          ACTIVE
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Preferences */}
            <div 
              className="rounded-[28px] p-6 md:p-8"
              style={{ background: 'white' }}
            >
              <h2 className="text-lg font-bold mb-6" style={{ letterSpacing: '-0.01em', color: '#111' }}>
                Preferences
              </h2>
              
              <div className="space-y-3">
                <button className="w-full flex items-center justify-between p-4 rounded-2xl hover:bg-[#F3F5EF] transition-colors focus:outline-none focus:ring-2 focus:ring-[#3FB950] focus:ring-offset-2">
                  <div className="flex items-center gap-3">
                    <Globe className="w-5 h-5" style={{ color: '#3FB950' }} />
                    <div className="text-left">
                      <p className="text-sm font-semibold" style={{ color: '#111' }}>Language</p>
                      <p className="text-xs" style={{ color: '#7A7F7A' }}>English</p>
                    </div>
                  </div>
                  <ChevronRight className="w-5 h-5" style={{ color: '#7A7F7A' }} />
                </button>
              </div>
            </div>

            {/* Danger Zone */}
            <div 
              className="rounded-[28px] p-6 md:p-8"
              style={{ background: 'white', border: '1px solid rgba(229, 72, 77, 0.2)' }}
            >
              <h2 className="text-lg font-bold mb-6" style={{ letterSpacing: '-0.01em', color: '#E5484D' }}>
                Danger Zone
              </h2>
              
              <button 
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 px-5 py-3 rounded-full font-semibold transition-all hover:scale-[1.02] active:scale-98 focus:outline-none focus:ring-2 focus:ring-[#E5484D] focus:ring-offset-2"
                style={{ background: '#E5484D', color: 'white' }}
              >
                <LogOut className="w-4 h-4" />
                Logout
              </button>
            </div>
          </div>
        )}

        {/* Security Tab */}
        {activeTab === 'security' && (
          <div className="space-y-4">
            <div 
              className="rounded-[28px] p-6 md:p-8"
              style={{ background: 'white' }}
            >
              <h2 className="text-lg font-bold mb-6" style={{ letterSpacing: '-0.01em', color: '#111' }}>
                Security Settings
              </h2>
              
              <div className="space-y-4">
                <button className="w-full flex items-center justify-between p-4 rounded-2xl hover:bg-[#F3F5EF] transition-colors focus:outline-none focus:ring-2 focus:ring-[#3FB950] focus:ring-offset-2">
                  <div className="flex items-center gap-3">
                    <div 
                      className="w-10 h-10 rounded-full flex items-center justify-center"
                      style={{ background: '#F3F5EF' }}
                    >
                      <Key className="w-5 h-5" style={{ color: '#3FB950' }} />
                    </div>
                    <div className="text-left">
                      <p className="text-sm font-semibold" style={{ color: '#111' }}>Change Password</p>
                      <p className="text-xs" style={{ color: '#7A7F7A' }}>Update your password</p>
                    </div>
                  </div>
                  <ChevronRight className="w-5 h-5" style={{ color: '#7A7F7A' }} />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Notifications Tab */}
        {activeTab === 'notifications' && (
          <div className="space-y-4">
            <div 
              className="rounded-[28px] p-6 md:p-8"
              style={{ background: 'white' }}
            >
              <h2 className="text-lg font-bold mb-6" style={{ letterSpacing: '-0.01em', color: '#111' }}>
                Notification Settings
              </h2>
              
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 rounded-2xl hover:bg-[#F3F5EF] transition-colors">
                  <div className="flex items-center gap-3">
                    <div 
                      className="w-10 h-10 rounded-full flex items-center justify-center"
                      style={{ background: '#F3F5EF' }}
                    >
                      <Bell className="w-5 h-5" style={{ color: '#3FB950' }} />
                    </div>
                    <div className="text-left">
                      <p className="text-sm font-semibold" style={{ color: '#111' }}>Email Notifications</p>
                      <p className="text-xs" style={{ color: '#7A7F7A' }}>Receive email updates</p>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" defaultChecked className="sr-only peer" />
                    <div className="w-11 h-6 bg-[#F3F5EF] peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-[#3FB950] rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#3FB950]"></div>
                  </label>
                </div>
              </div>
            </div>
          </div>
        )}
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

          <Link to="/analytics" className="flex flex-col items-center justify-center" aria-label="Stats">
            <TrendingUp className="w-5 h-5" style={{ color: '#7A7F7A' }} />
            <span className="text-[10px] mt-1" style={{ color: '#7A7F7A' }}>Stats</span>
          </Link>

          <Link to="/institutional" className="flex flex-col items-center justify-center" aria-label="Explore">
            <Compass className="w-5 h-5" style={{ color: '#7A7F7A' }} />
            <span className="text-[10px] mt-1" style={{ color: '#7A7F7A' }}>Explore</span>
          </Link>

          <button className="flex flex-col items-center justify-center relative" aria-label="Profile">
            <div 
              className="w-11 h-11 rounded-full flex items-center justify-center"
              style={{ background: '#111' }}
            >
              <User className="w-5 h-5 text-white" />
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}
