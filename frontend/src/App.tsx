import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { SidebarLayout } from './components/layout/SidebarLayout';
import { LandingPage } from './pages/LandingPage';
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
import { CyberBrainPage } from './pages/CyberBrainPage';
import { ThreatHunterPage } from './pages/ThreatHunterPage';
import { MitreAttackPage } from './pages/MitreAttackPage';
import { KnowledgeGraphPage } from './pages/KnowledgeGraphPage';
import { ModelLabPage } from './pages/ModelLabPage';
import { ContinuousImprovementPage } from './pages/ContinuousImprovementPage';
import { SettingsPage } from './pages/SettingsPage';

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-[#0A0A0C] px-6 text-center text-[#F5F2EF]">
          <h1 className="text-xl font-semibold">Cyber Sentinel X encountered a rendering error</h1>
          <p className="mt-2 text-sm text-[#A6A19D]">
            Reload the page to restore the workspace safely.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-5 rounded-full bg-[#F5F2EF] px-5 py-2 text-xs font-semibold text-[#0A0A0C]"
          >
            Reload Workspace
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route element={<SidebarLayout />}>
        <Route path="/dashboard" element={<DashboardPage />} />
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
        <Route path="/brain" element={<CyberBrainPage />} />
        <Route path="/threat-hunter" element={<ThreatHunterPage />} />
        <Route path="/mitre-attack" element={<MitreAttackPage />} />
        <Route path="/knowledge-graph" element={<KnowledgeGraphPage />} />
        <Route path="/model-lab" element={<ModelLabPage />} />
        <Route path="/improvements" element={<ContinuousImprovementPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <AppErrorBoundary>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AppErrorBoundary>
  );
}
