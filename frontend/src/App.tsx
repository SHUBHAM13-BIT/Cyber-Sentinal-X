import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SidebarLayout } from './components/layout/SidebarLayout';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { ThreatIntelPage } from './pages/ThreatIntelPage';
import { GlobalThreatMapPage } from './pages/GlobalThreatMapPage';
import { PhishingPage } from './pages/PhishingPage';
import { UrlScannerPage } from './pages/UrlScannerPage';
import { NetworkIntelPage } from './pages/NetworkIntelPage';
import { VulnerabilitiesPage } from './pages/VulnerabilitiesPage';
import { AIAssistantPage } from './pages/AIAssistantPage';
import { TrainingEnginePage } from './pages/TrainingEnginePage';
import { InvestigationsPage } from './pages/InvestigationsPage';
import { IncidentsPage } from './pages/IncidentsPage';
import { ReportsPage } from './pages/ReportsPage';
import { TestingCenterPage } from './pages/TestingCenterPage';
import { AgentOpsPage } from './pages/AgentOpsPage';
import { SettingsPage } from './pages/SettingsPage';

function AppRoutes() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#070B14] font-mono text-sm text-[#00D4FF]">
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
        <Route path="/threat-intel" element={<ThreatIntelPage />} />
        <Route path="/threat-map" element={<GlobalThreatMapPage />} />
        <Route path="/phishing" element={<PhishingPage />} />
        <Route path="/url-scanner" element={<UrlScannerPage />} />
        <Route path="/network" element={<NetworkIntelPage />} />
        <Route path="/vulnerabilities" element={<VulnerabilitiesPage />} />
        <Route path="/ai-assistant" element={<AIAssistantPage />} />
        <Route path="/training-engine" element={<TrainingEnginePage />} />
        <Route path="/investigations" element={<InvestigationsPage />} />
        <Route path="/incidents" element={<IncidentsPage />} />
        <Route path="/reports" element={<ReportsPage />} />
        <Route path="/testing-center" element={<TestingCenterPage />} />
        <Route path="/agent-ops" element={<AgentOpsPage />} />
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
