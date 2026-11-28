import { lazy, Suspense, useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Cpu,
  FolderKanban,
  RefreshCw,
  Shield,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../services/api';
import type { DashboardOverview } from '../types';
import { DecryptedText } from '../components/reactbits/DecryptedText';
import { GlassPanel } from '../components/ui/GlassPanel';
import { Hero } from '@/components/ui/saa-s-template';
import { SeverityBadge } from '../components/ui/SeverityBadge';
import { ErrorState, LoadingState } from '../components/ui/StateDisplay';

const ThreatGlobe3D = lazy(() =>
  import('../components/three/ThreatGlobe3D').then((m) => ({ default: m.ThreatGlobe3D }))
);

const SEV_COLORS: Record<string, string> = {
  critical: '#EF4444',
  high: '#F59E0B',
  medium: '#8B5CF6',
  low: '#00D4FF',
};

export function DashboardPage() {
  const [data, setData] = useState<DashboardOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get<DashboardOverview>('/dashboard/overview');
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load command center telemetry');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading && !data) return <LoadingState message="Initializing 3D Command Center..." />;
  if (error && !data) return <ErrorState message={error} onRetry={load} />;
  if (!data) return null;

  const severityChartData = Object.entries(data.severity_breakdown).map(([name, value]) => ({
    name: name.toUpperCase(),
    value,
    color: SEV_COLORS[name] || '#00D4FF',
  }));

  const typeChartData = Object.entries(data.scan_type_breakdown).map(([name, value]) => ({
    name: name.toUpperCase(),
    count: value,
  }));

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-800/80 bg-[#070B14]/70">
        <Hero
          compact
          showPreview={false}
          badgeText="Public SOC Command Center"
          badgeLinkText="Jump to 3D Telemetry"
          badgeHref="#telemetry"
          title={
            <>
              Defend smarter with <br />
              3D cyber intelligence
            </>
          }
          subtitle={
            <>
              Centralized threat posture, interactive global telemetry, MITRE ATT&amp;CK mapping,
              and live AI-assisted SOC operations—open for immediate exploration.
            </>
          }
          ctaLabel={loading ? 'Syncing Telemetry...' : 'Sync Live Telemetry'}
          onCtaClick={load}
        />
      </div>

      <div id="telemetry" className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold tracking-tight text-white sm:text-2xl">
            <DecryptedText text="3D CYBER INTELLIGENCE COMMAND CENTER" />
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Centralized threat posture, interactive global telemetry, and live SOC operations.
          </p>
        </div>
        <button
          onClick={load}
          className="inline-flex items-center gap-2 rounded-lg border border-[#00D4FF]/30 bg-[#111C2E] px-3.5 py-2 text-xs font-medium text-[#00D4FF] transition hover:bg-[#00D4FF]/15"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Sync Telemetry
        </button>
      </div>

      {/* Central Hero: 3D Global Threat Globe + Posture HUD */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-4">
        <div className="xl:col-span-3">
          <Suspense fallback={<LoadingState message="Loading 3D Digital Earth..." />}>
            <ThreatGlobe3D arcs={data.globe_arcs} heightClass="h-[420px]" />
          </Suspense>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-1">
          <GlassPanel interactive className="p-4" delay={0.04}>
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                Scans Executed
              </span>
              <Shield className="h-4 w-4 text-[#00D4FF]" />
            </div>
            <div className="mt-1 font-display text-2xl font-bold text-white">
              {data.metrics.total_scans}
            </div>
            <div className="text-[11px] text-slate-400">Phishing, URL & Network</div>
          </GlassPanel>

          <GlassPanel interactive className="p-4" delay={0.08}>
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                Avg Risk Posture
              </span>
              <AlertTriangle className="h-4 w-4 text-[#F59E0B]" />
            </div>
            <div className="mt-1 font-display text-2xl font-bold text-white">
              {data.metrics.average_risk_score}
              <span className="text-sm font-normal text-slate-500">/100</span>
            </div>
            <div className="text-[11px] text-slate-400">Composite threat score</div>
          </GlassPanel>

          <GlassPanel interactive className="p-4" delay={0.12}>
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                Active Cases
              </span>
              <FolderKanban className="h-4 w-4 text-[#EF4444]" />
            </div>
            <div className="mt-1 font-display text-2xl font-bold text-white">
              {data.metrics.open_investigations}
            </div>
            <div className="text-[11px] text-slate-400">
              {data.metrics.total_investigations} total investigations
            </div>
          </GlassPanel>

          <GlassPanel interactive className="p-4" delay={0.16}>
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                Service & Verification
              </span>
              <CheckCircle2 className="h-4 w-4 text-[#22C55E]" />
            </div>
            <div className="mt-2 space-y-1.5 font-mono text-[11px]">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-[#22C55E]">
                  <span className="h-2 w-2 rounded-full bg-[#22C55E]" />
                  Operational
                </span>
                <span className="text-slate-400">{data.system_health.api_status}</span>
              </div>
              <div className="flex items-center justify-between">
                <span
                  className={`flex items-center gap-1.5 ${
                    data.system_health.verification_state === 'verified'
                      ? 'text-[#00D4FF]'
                      : 'text-slate-500'
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      data.system_health.verification_state === 'verified'
                        ? 'bg-[#00D4FF]'
                        : 'bg-slate-600'
                    }`}
                  />
                  Verified
                </span>
                <span className="text-slate-400">
                  {data.system_health.verification_state === 'verified' ? 'Active' : 'Pending'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span
                  className={`flex items-center gap-1.5 ${
                    data.system_health.verification_state === 'attention_required'
                      ? 'text-[#F59E0B]'
                      : 'text-slate-500'
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      data.system_health.verification_state === 'attention_required'
                        ? 'bg-[#F59E0B]'
                        : 'bg-slate-600'
                    }`}
                  />
                  Attention Required
                </span>
                <span className="truncate max-w-[110px] text-slate-400" title={data.system_health.verification_detail}>
                  {data.system_health.verification_detail || 'Run tests'}
                </span>
              </div>
            </div>
            <div className="mt-2 flex items-center gap-1.5 border-t border-slate-800/80 pt-1.5 font-mono text-[10px] text-slate-400">
              <Cpu className="h-3 w-3 text-[#00D4FF]" />
              AI: {data.system_health.ai_provider}
            </div>
          </GlassPanel>
        </div>
      </div>

      {/* Analytics & Recent Events */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <GlassPanel className="p-5">
          <h2 className="font-display text-base font-semibold text-white">
            Risk Distribution
          </h2>
          <p className="mb-3 text-xs text-slate-400">Recorded scan findings by severity</p>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={severityChartData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={45}
                  outerRadius={74}
                  paddingAngle={4}
                >
                  {severityChartData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0D1424',
                    border: '1px solid rgba(0,212,255,0.25)',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 gap-2 font-mono text-[11px]">
            {severityChartData.map((s) => (
              <div key={s.name} className="flex items-center justify-between rounded bg-[#070B14]/70 px-2 py-1">
                <span className="flex items-center gap-1.5 text-slate-300">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: s.color }} />
                  {s.name}
                </span>
                <span className="text-white">{s.value}</span>
              </div>
            ))}
          </div>
        </GlassPanel>

        <GlassPanel className="p-5">
          <h2 className="font-display text-base font-semibold text-white">Module Activity</h2>
          <p className="mb-3 text-xs text-slate-400">Scans executed per security engine</p>
          <div className="h-60">
            {typeChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={typeChartData}>
                  <XAxis dataKey="name" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={11} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0D1424',
                      border: '1px solid rgba(0,212,255,0.25)',
                      borderRadius: '8px',
                    }}
                  />
                  <Bar dataKey="count" fill="#00D4FF" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-slate-500">
                Execute a scan to populate module analytics
              </div>
            )}
          </div>
        </GlassPanel>

        <GlassPanel className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-white">Recent Security Events</h2>
            <Activity className="h-4 w-4 text-[#00D4FF]" />
          </div>
          {data.recent_scans.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-800 p-6 text-center text-xs text-slate-500">
              No scans recorded yet. Run Phishing, URL, or Network analysis to populate events.
            </div>
          ) : (
            <div className="space-y-2.5">
              {data.recent_scans.slice(0, 6).map((scan) => (
                <div
                  key={scan.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-slate-800/80 bg-[#070B14]/70 px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-mono text-[10px] uppercase text-[#00D4FF]">
                      {scan.scan_type} • {scan.risk_score}/100
                    </div>
                    <div className="truncate text-slate-200">{scan.target}</div>
                  </div>
                  <SeverityBadge value={scan.severity} />
                </div>
              ))}
            </div>
          )}
        </GlassPanel>
      </div>
    </div>
  );
}
