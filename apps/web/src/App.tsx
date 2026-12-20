import { Routes, Route } from 'react-router-dom';
import { Layout } from './components/layout/Layout';
import { LayoutPolished } from './components/layout/Layout.polished';
import { ProtectedRoute } from './components/ProtectedRoute';
import { LandingPage } from './pages/LandingPage';
import { LandingPageRedesign } from './pages/LandingPage.redesign';
import { LoginPage } from './pages/LoginPage';
import { LoginPageRedesign } from './pages/LoginPage.redesign';
import { RegisterPage } from './pages/RegisterPage';
import { RegisterPageRedesign } from './pages/RegisterPage.redesign';
import { OrganizationOnboardingPage } from './pages/OrganizationOnboardingPage';
import { OrganizationOnboardingPageRedesign } from './pages/OrganizationOnboardingPage.redesign';
import { DashboardPage } from './pages/DashboardPage';
import { DashboardPageRedesign } from './pages/DashboardPage.redesign';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { AnalyticsPageRedesign } from './pages/AnalyticsPage.redesign';
import { PayPage } from './pages/PayPage';
import { PayPageRedesign } from './pages/PayPage.redesign';
import { PaymentDetailPage } from './pages/PaymentDetailPage';
import { PaymentDetailPageRedesign } from './pages/PaymentDetailPage.redesign';
import { PassportPage } from './pages/PassportPage';
import { PassportPageRedesign } from './pages/PassportPage.redesign';
import { DemoPage } from './pages/DemoPage';
import { InstitutionalPage } from './pages/InstitutionalPage';
import { InstitutionalPageRedesign } from './pages/InstitutionalPage.redesign';
import { SetupPage } from './pages/SetupPage';
import { SetupPageRedesign } from './pages/SetupPage.redesign';
import { ProfilePage } from './pages/ProfilePage';
import { MembersPage } from './pages/MembersPage';
import { DocumentationPage } from './pages/DocumentationPage';

export default function App() {
  return (
    <Routes>
      {/* Public routes */}
      <Route path="/" element={<LandingPageRedesign />} />
      <Route path="/legacy" element={<LandingPage />} />
      <Route path="/login" element={<LoginPageRedesign />} />
      <Route path="/login/legacy" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPageRedesign />} />
      <Route path="/register/legacy" element={<RegisterPage />} />
      
      {/* Organization onboarding - requires auth but not organization */}
      <Route path="/organization/onboarding" element={
        <ProtectedRoute>
          <OrganizationOnboardingPageRedesign />
        </ProtectedRoute>
      } />
      <Route path="/organization/onboarding/legacy" element={
        <ProtectedRoute>
          <OrganizationOnboardingPage />
        </ProtectedRoute>
      } />

      {/* Protected routes with polished layout */}
      <Route element={<LayoutPolished />}>
        {/* Basic protected routes - no organization required */}
        <Route path="/dashboard" element={
          <ProtectedRoute>
            <DashboardPageRedesign />
          </ProtectedRoute>
        } />
        <Route path="/dashboard/legacy" element={
          <ProtectedRoute>
            <DashboardPage />
          </ProtectedRoute>
        } />
        <Route path="/setup" element={
          <ProtectedRoute>
            <SetupPageRedesign />
          </ProtectedRoute>
        } />
        <Route path="/setup/legacy" element={
          <ProtectedRoute>
            <SetupPage />
          </ProtectedRoute>
        } />
        <Route path="/profile" element={
          <ProtectedRoute>
            <ProfilePage />
          </ProtectedRoute>
        } />
        
        {/* Public payment flow routes - no auth required */}
        <Route path="/pay" element={<PayPageRedesign />} />
        <Route path="/pay/legacy" element={<PayPage />} />
        <Route path="/payments/:id" element={<PaymentDetailPageRedesign />} />
        <Route path="/payments/:id/legacy" element={<PaymentDetailPage />} />
        <Route path="/payments/:id/passport" element={<PassportPageRedesign />} />
        <Route path="/payments/:id/passport/legacy" element={<PassportPage />} />
        <Route path="/analytics" element={<AnalyticsPageRedesign />} />
        <Route path="/analytics/legacy" element={<AnalyticsPage />} />
        <Route path="/documentation" element={<DocumentationPage />} />
        <Route path="/demo" element={<DemoPage />} />
        
        {/* Institutional treasury - requires auth AND organization */}
        <Route path="/institutional" element={
          <ProtectedRoute requireOrganization>
            <InstitutionalPageRedesign />
          </ProtectedRoute>
        } />
        
        {/* Members page - requires auth AND organization AND admin role */}
        <Route path="/institutional/members" element={
          <ProtectedRoute requireOrganization>
            <MembersPage />
          </ProtectedRoute>
        } />
        
        {/* Old institutional page available at /institutional/legacy */}
        <Route path="/institutional/legacy" element={
          <ProtectedRoute requireOrganization>
            <InstitutionalPage />
          </ProtectedRoute>
        } />
      </Route>
    </Routes>
  );
}
