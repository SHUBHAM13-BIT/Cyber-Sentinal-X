import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SidebarLayout } from './components/layout/SidebarLayout';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { PhishingPage } from './pages/PhishingPage';
import { UrlScannerPage } from './pages/UrlScannerPage';
import { NetworkIntelPage } from './pages/NetworkIntelPage';
import { VulnerabilitiesPage } from './pages/VulnerabilitiesPage';
import { AIAssistantPage } from './pages/AIAssistantPage';
import { InvestigationsPage } from './pages/InvestigationsPage';
import { ReportsPage } from './pages/ReportsPage';
import { SettingsPage } from './pages/SettingsPage';

function AppRoutes() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#050811] font-mono text-sm text-cyan-400">
        Initializing Cyber Sentinel X...
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  return (
    <Routes>
      <Route element={<SidebarLayout />}>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/phishing" element={<PhishingPage />} />
        <Route path="/url-scanner" element={<UrlScannerPage />} />
        <Route path="/network" element={<NetworkIntelPage />} />
        <Route path="/vulnerabilities" element={<VulnerabilitiesPage />} />
        <Route path="/ai-assistant" element={<AIAssistantPage />} />
        <Route path="/investigations" element={<InvestigationsPage />} />
        <Route path="/reports" element={<ReportsPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}
