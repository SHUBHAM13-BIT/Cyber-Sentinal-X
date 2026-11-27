import { useEffect, useState } from 'react';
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
import { SpotlightCard } from '../components/reactbits/SpotlightCard';
import { ThreatGlobe3D } from '../components/three/ThreatGlobe3D';

const SEV_COLORS: Record<string, string> = {
  critical: '#f43f5e',
  high: '#f97316',
  medium: '#eab308',
  low: '#22d3ee',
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
      setError(err instanceof Error ? err.message : 'Failed to load dashboard telemetry');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading && !data) {
    return (
      <div className="flex h-64 items-center justify-center font-mono text-sm text-cyan-400">
        Initializing SOC Command Center...
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-300">
        {error}
      </div>
    );
  }

  if (!data) return null;

  const severityChartData = Object.entries(data.severity_breakdown).map(([name, value]) => ({
    name: name.toUpperCase(),
    value,
    color: SEV_COLORS[name] || '#38bdf8',
  }));

  const typeChartData = Object.entries(data.scan_type_breakdown).map(([name, value]) => ({
    name: name.toUpperCase(),
    count: value,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
            <DecryptedText text="SOC COMMAND CENTER" />
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Real-time threat intelligence, risk posture, and autonomous incident telemetry.
          </p>
        </div>
        <button
          onClick={load}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900/80 px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:border-cyan-500/50 hover:text-cyan-300"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh Telemetry
        </button>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SpotlightCard className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono uppercase text-slate-400">Total Scans</span>
            <Shield className="h-4 w-4 text-cyan-400" />
          </div>
          <div className="mt-2 font-display text-3xl font-bold text-white">
            {data.metrics.total_scans}
          </div>
          <div className="mt-1 text-xs text-slate-400">Across Phishing, URL & Network</div>
        </SpotlightCard>

        <SpotlightCard className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono uppercase text-slate-400">Avg Risk Score</span>
            <AlertTriangle className="h-4 w-4 text-amber-400" />
          </div>
          <div className="mt-2 font-display text-3xl font-bold text-white">
            {data.metrics.average_risk_score}
            <span className="text-base font-normal text-slate-500">/100</span>
          </div>
          <div className="mt-1 text-xs text-slate-400">Composite threat posture</div>
        </SpotlightCard>

        <SpotlightCard className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono uppercase text-slate-400">Open Incidents</span>
            <FolderKanban className="h-4 w-4 text-rose-400" />
          </div>
          <div className="mt-2 font-display text-3xl font-bold text-white">
            {data.metrics.open_investigations}
          </div>
          <div className="mt-1 text-xs text-slate-400">
            {data.metrics.total_investigations} total investigations
          </div>
        </SpotlightCard>

        <SpotlightCard className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono uppercase text-slate-400">System Health</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="mt-2 flex items-center gap-2 font-display text-xl font-bold text-emerald-300">
            {data.system_health.api_status.toUpperCase()}
          </div>
          <div className="mt-1 flex items-center gap-1.5 text-xs font-mono text-slate-400">
            <Cpu className="h-3.5 w-3.5 text-cyan-400" />
            AI: {data.system_health.ai_provider}
          </div>
        </SpotlightCard>
      </div>

      {/* 3D Global Threat Globe + Severity Chart */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <ThreatGlobe3D arcs={data.globe_arcs} />
        </div>

        <SpotlightCard className="p-5">
          <h2 className="font-display text-base font-semibold text-white">
            Threat Severity Distribution
          </h2>
          <p className="mb-3 text-xs text-slate-400">Findings grouped by risk classification</p>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={severityChartData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={50}
                  outerRadius={80}
                  paddingAngle={4}
                >
                  {severityChartData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    border: '1px solid #1e293b',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs font-mono">
            {severityChartData.map((s) => (
              <div key={s.name} className="flex items-center justify-between rounded bg-slate-900/70 px-2 py-1">
                <span className="flex items-center gap-1.5 text-slate-300">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: s.color }} />
                  {s.name}
                </span>
                <span className="text-white">{s.value}</span>
              </div>
            ))}
          </div>
        </SpotlightCard>
      </div>

      {/* Scan Activity Chart + Recent Scans Table */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <SpotlightCard className="p-5">
          <h2 className="font-display text-base font-semibold text-white">Module Activity</h2>
          <p className="mb-3 text-xs text-slate-400">Scans executed per security module</p>
          <div className="h-56">
            {typeChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={typeChartData}>
                  <XAxis dataKey="name" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={11} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      border: '1px solid #1e293b',
                      borderRadius: '8px',
                    }}
                  />
                  <Bar dataKey="count" fill="#22d3ee" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-slate-500">
                Run a scan to populate module telemetry
              </div>
            )}
          </div>
        </SpotlightCard>

        <SpotlightCard className="p-5 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-white">
              Recent Investigation & Scan History
            </h2>
            <Activity className="h-4 w-4 text-cyan-400" />
          </div>
          {data.recent_scans.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-800 p-6 text-center text-xs text-slate-500">
              No scans recorded yet. Use Phishing Analysis, URL Scanner, or Network Intel to begin.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 font-mono text-slate-400">
                    <th className="pb-2 pr-3">Module</th>
                    <th className="pb-2 pr-3">Target</th>
                    <th className="pb-2 pr-3">Risk</th>
                    <th className="pb-2">Severity</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {data.recent_scans.map((scan) => (
                    <tr key={scan.id} className="hover:bg-slate-900/50">
                      <td className="py-2.5 pr-3 font-mono uppercase text-cyan-300">
                        {scan.scan_type}
                      </td>
                      <td className="max-w-[220px] truncate py-2.5 pr-3 text-slate-200">
                        {scan.target}
                      </td>
                      <td className="py-2.5 pr-3 font-mono text-white">{scan.risk_score}/100</td>
                      <td className="py-2.5">
                        <span
                          className="rounded-full px-2 py-0.5 font-mono text-[10px] uppercase"
                          style={{
                            backgroundColor: `${SEV_COLORS[scan.severity] || '#38bdf8'}20`,
                            color: SEV_COLORS[scan.severity] || '#38bdf8',
                          }}
                        >
                          {scan.severity}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </SpotlightCard>
      </div>
    </div>
  );
}
