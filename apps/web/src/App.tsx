import { Routes, Route } from 'react-router-dom';
import { Layout } from './components/layout/Layout';
import { LandingPage } from './pages/LandingPage';
import { DashboardPage } from './pages/DashboardPage';
import { PayPage } from './pages/PayPage';
import { PaymentDetailPage } from './pages/PaymentDetailPage';
import { PassportPage } from './pages/PassportPage';
import { DemoPage } from './pages/DemoPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { InstitutionalPage } from './pages/InstitutionalPage';
import { SetupPage } from './pages/SetupPage';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route element={<Layout />}>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/setup" element={<SetupPage />} />
        <Route path="/pay" element={<PayPage />} />
        <Route path="/payments/:id" element={<PaymentDetailPage />} />
        <Route path="/payments/:id/passport" element={<PassportPage />} />
        <Route path="/analytics" element={<AnalyticsPage />} />
        <Route path="/demo" element={<DemoPage />} />
        <Route path="/institutional" element={<InstitutionalPage />} />
      </Route>
    </Routes>
  );
}
