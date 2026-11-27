import { useEffect, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Download,
  Play,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { api } from '../services/api';
import { DecryptedText } from '../components/reactbits/DecryptedText';
import { GlassPanel } from '../components/ui/GlassPanel';
import { ErrorState, LoadingState } from '../components/ui/StateDisplay';

interface TestResultItem {
  id: number;
  test_id: string;
  test_name: string;
  module: string;
  category: string;
  status: 'PASSED' | 'FAILED' | 'SKIPPED';
  duration_ms: number;
  expected_result: string;
  actual_result: string;
  error_details: string;
  logs: string;
  environment: string;
  executed_at: string | null;
}

interface TestingDashboard {
  overall: {
    total_tests: number;
    passed: number;
    failed: number;
    skipped: number;
    running: number;
    pass_percentage: number;
    last_execution: string | null;
    system_health: string;
    framework: string;
    environment: string;
  };
  categories: Array<{ name: string; total: number; passed: number; failed: number; skipped: number }>;
  modules: Array<{ module: string; status: string; passed: number; failed: number; skipped: number }>;
  runs: Array<{
    id: number;
    run_uid: string;
    framework: string;
    status: string;
    total_tests: number;
    passed: number;
    failed: number;
    duration_ms: number;
    started_at: string | null;
  }>;
  latest_results: TestResultItem[];
}

export function TestingCenterPage() {
  const [data, setData] = useState<TestingDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [running, setRunning] = useState(false);
  const [moduleFilter, setModuleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedTest, setSelectedTest] = useState<TestResultItem | null>(null);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get<TestingDashboard>('/testing/dashboard');
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load testing dashboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleRunSuites = async () => {
    setRunning(true);
    setError('');
    try {
      await api.post('/testing/run', {});
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Test execution failed');
    } finally {
      setRunning(false);
    }
  };

  const handleExportEvidence = () => {
    if (!data) return;
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'cyber-sentinel-x-test-evidence.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading && !data) return <LoadingState message="Loading System Health & Testing Center..." />;
  if (error && !data) return <ErrorState message={error} onRetry={load} />;
  if (!data) return null;

  const pieData = [
    { name: 'Passed', value: data.overall.passed, color: '#22C55E' },
    { name: 'Failed', value: data.overall.failed, color: '#EF4444' },
    { name: 'Skipped', value: data.overall.skipped, color: '#F59E0B' },
  ];

  const filteredResults = data.latest_results.filter((r) => {
    if (moduleFilter && r.module !== moduleFilter) return false;
    if (statusFilter && r.status !== statusFilter) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">
            <DecryptedText text="SYSTEM HEALTH & TESTING CENTER" />
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Live verifiable evidence from real Pytest & Vitest executions stored persistently.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleRunSuites}
            disabled={running}
            className="inline-flex items-center gap-2 rounded-lg bg-[#00D4FF] px-4 py-2 text-xs font-semibold text-[#070B14] hover:bg-[#38BDF8] disabled:opacity-50"
          >
            <Play className="h-3.5 w-3.5" />
            {running ? 'Executing Real Suites...' : 'Run All Automated Tests'}
          </button>
          <button
            onClick={handleExportEvidence}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-[#0D1424] px-4 py-2 text-xs font-medium text-slate-200 hover:border-[#00D4FF]/50"
          >
            <Download className="h-3.5 w-3.5" />
            Export Evidence
          </button>
        </div>
      </div>

      {error && <ErrorState message={error} onRetry={load} />}

      {/* Overall Testing KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <GlassPanel className="p-4">
          <div className="font-mono text-[10px] uppercase text-slate-400">System Health</div>
          <div
            className={`mt-1 font-display text-xl font-bold ${
              data.overall.system_health === 'HEALTHY'
                ? 'text-[#22C55E]'
                : data.overall.system_health === 'DEGRADED'
                  ? 'text-[#EF4444]'
                  : 'text-[#F59E0B]'
            }`}
          >
            {data.overall.system_health}
          </div>
          <div className="font-mono text-[10px] text-slate-400">{data.overall.framework}</div>
        </GlassPanel>

        <GlassPanel className="p-4">
          <div className="font-mono text-[10px] uppercase text-slate-400">Total Executed</div>
          <div className="mt-1 font-display text-2xl font-bold text-white">
            {data.overall.total_tests}
          </div>
          <div className="text-[11px] text-slate-400">Pass rate: {data.overall.pass_percentage}%</div>
        </GlassPanel>

        <GlassPanel className="p-4">
          <div className="font-mono text-[10px] uppercase text-[#22C55E]">Passed</div>
          <div className="mt-1 font-display text-2xl font-bold text-[#22C55E]">
            {data.overall.passed}
          </div>
        </GlassPanel>

        <GlassPanel className="p-4">
          <div className="font-mono text-[10px] uppercase text-[#EF4444]">Failed</div>
          <div className="mt-1 font-display text-2xl font-bold text-[#EF4444]">
            {data.overall.failed}
          </div>
        </GlassPanel>

        <GlassPanel className="p-4">
          <div className="font-mono text-[10px] uppercase text-[#F59E0B]">Skipped</div>
          <div className="mt-1 font-display text-2xl font-bold text-[#F59E0B]">
            {data.overall.skipped}
          </div>
        </GlassPanel>
      </div>

      {/* Pass/Fail Chart + Module-wise Health Matrix */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <GlassPanel className="p-5">
          <h2 className="font-display text-base font-semibold text-white">Pass / Fail Distribution</h2>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={45} outerRadius={75}>
                  {pieData.map((p) => (
                    <Cell key={p.name} fill={p.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0D1424',
                    border: '1px solid rgba(0,212,255,0.25)',
                    borderRadius: '8px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="font-mono text-[11px] text-slate-400">
            Env: {data.overall.environment}
          </div>
        </GlassPanel>

        <GlassPanel className="p-5 lg:col-span-2">
          <div className="mb-3 flex items-center gap-2 font-display text-base font-semibold text-white">
            <ShieldCheck className="h-4 w-4 text-[#00D4FF]" />
            Module-Wise Verification Matrix (Real Execution Counts)
          </div>
          <div className="overflow-x-auto max-h-64">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 font-mono text-slate-400">
                  <th className="pb-2 pr-3">Module</th>
                  <th className="pb-2 pr-3">Status</th>
                  <th className="pb-2 pr-3">Passed</th>
                  <th className="pb-2">Failed</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-mono">
                {data.modules.map((m) => (
                  <tr key={m.module}>
                    <td className="py-2 pr-3 text-slate-200">{m.module}</td>
                    <td className="py-2 pr-3">
                      <span
                        className={
                          m.status === 'Verified'
                            ? 'text-[#22C55E]'
                            : m.status === 'Failed'
                              ? 'text-[#EF4444]'
                              : 'text-[#F59E0B]'
                        }
                      >
                        {m.status}
                      </span>
                    </td>
                    <td className="py-2 pr-3 text-[#22C55E]">{m.passed}</td>
                    <td className="py-2 text-[#EF4444]">{m.failed}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GlassPanel>
      </div>

      {/* 15 Testing Categories */}
      <GlassPanel className="p-5">
        <h2 className="mb-3 font-display text-base font-semibold text-white">
          Testing Categories Coverage (15 Categories)
        </h2>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 lg:grid-cols-5">
          {data.categories.map((cat) => (
            <div key={cat.name} className="rounded-lg border border-slate-800 bg-[#070B14] p-2.5 text-xs">
              <div className="truncate font-medium text-slate-200" title={cat.name}>
                {cat.name}
              </div>
              <div className="mt-1 flex gap-2 font-mono text-[10px]">
                <span className="text-[#22C55E]">P:{cat.passed}</span>
                <span className="text-[#EF4444]">F:{cat.failed}</span>
                <span className="text-[#F59E0B]">S:{cat.skipped}</span>
              </div>
            </div>
          ))}
        </div>
      </GlassPanel>

      {/* Individual Test Results + Filters */}
      <GlassPanel className="p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 font-display text-base font-semibold text-white">
            <Activity className="h-4 w-4 text-[#00D4FF]" />
            Individual Test Execution Records ({filteredResults.length})
          </div>
          <div className="flex flex-wrap gap-2">
            <select
              value={moduleFilter}
              onChange={(e) => setModuleFilter(e.target.value)}
              className="rounded-lg border border-slate-800 bg-[#070B14] px-2.5 py-1 text-xs text-slate-300"
            >
              <option value="">All Modules</option>
              {data.modules.map((m) => (
                <option key={m.module} value={m.module}>
                  {m.module}
                </option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-slate-800 bg-[#070B14] px-2.5 py-1 text-xs text-slate-300"
            >
              <option value="">All Statuses</option>
              <option value="PASSED">PASSED</option>
              <option value="FAILED">FAILED</option>
              <option value="SKIPPED">SKIPPED</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto max-h-80">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 font-mono text-slate-400">
                <th className="pb-2 pr-3">ID</th>
                <th className="pb-2 pr-3">Test Name</th>
                <th className="pb-2 pr-3">Module</th>
                <th className="pb-2 pr-3">Duration</th>
                <th className="pb-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono">
              {filteredResults.map((res) => (
                <tr
                  key={res.id}
                  onClick={() => setSelectedTest(res)}
                  className="cursor-pointer hover:bg-slate-900/60"
                >
                  <td className="py-2 pr-3 text-[#00D4FF]">{res.test_id}</td>
                  <td className="max-w-[280px] truncate py-2 pr-3 text-slate-200">
                    {res.test_name}
                  </td>
                  <td className="py-2 pr-3 text-slate-400">{res.module}</td>
                  <td className="py-2 pr-3 text-slate-400">{res.duration_ms}ms</td>
                  <td className="py-2">
                    <span
                      className={`inline-flex items-center gap-1 ${
                        res.status === 'PASSED'
                          ? 'text-[#22C55E]'
                          : res.status === 'FAILED'
                            ? 'text-[#EF4444]'
                            : 'text-[#F59E0B]'
                      }`}
                    >
                      {res.status === 'PASSED' ? (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      ) : (
                        <XCircle className="h-3.5 w-3.5" />
                      )}
                      {res.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {selectedTest && (
          <div className="rounded-lg border border-[#00D4FF]/30 bg-[#070B14] p-4 text-xs space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[#00D4FF]">
                {selectedTest.test_id} • {selectedTest.test_name}
              </span>
              <button
                type="button"
                onClick={() => setSelectedTest(null)}
                className="text-slate-400 hover:text-white"
              >
                Close
              </button>
            </div>
            <div className="text-slate-300">
              Expected: {selectedTest.expected_result} | Actual: {selectedTest.actual_result}
            </div>
            <div className="font-mono text-slate-400">{selectedTest.logs}</div>
            {selectedTest.error_details && (
              <pre className="whitespace-pre-wrap rounded bg-[#EF4444]/10 p-2 text-[#EF4444]">
                {selectedTest.error_details}
              </pre>
            )}
          </div>
        )}
      </GlassPanel>
    </div>
  );
}
