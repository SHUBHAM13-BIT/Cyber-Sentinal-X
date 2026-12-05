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

interface CaseEvalRun {
  run_uid: string;
  model_version: string;
  dataset_version: string;
  total_evaluated: number;
  correct_predictions: number;
  incorrect_predictions: number;
  failed_executions: number;
  accuracy: number;
  precision: number;
  recall: number;
  f1_score: number;
  rag_hit_rate: number;
  category_metrics: Record<string, { total: number; correct: number; incorrect: number; failed: number; rag_hits: number }>;
}

interface CaseEvalResultRow {
  case_id: string;
  category: string;
  expected_label: string;
  predicted_label: string;
  is_correct: boolean;
  execution_error: string;
  confidence: number;
  rag_top_match_id: string;
  rag_hit: boolean;
}

export function TestingCenterPage() {
  const [data, setData] = useState<TestingDashboard | null>(null);
  const [evalRun, setEvalRun] = useState<CaseEvalRun | null>(null);
  const [evalResults, setEvalResults] = useState<CaseEvalResultRow[]>([]);
  const [evaluatingCases, setEvaluatingCases] = useState(false);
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
      const [res, evRes] = await Promise.all([
        api.get<TestingDashboard>('/testing/dashboard'),
        api.get<{ latest_run: CaseEvalRun | null; results: CaseEvalResultRow[] }>('/knowledge/evaluations?limit=50'),
      ]);
      setData(res);
      setEvalRun(evRes.latest_run);
      setEvalResults(evRes.results);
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

  const handleRun1000Eval = async () => {
    setEvaluatingCases(true);
    setError('');
    try {
      await api.post('/knowledge/evaluate', {});
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : '1,000+ case evaluation failed');
    } finally {
      setEvaluatingCases(false);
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
        <div className="flex flex-wrap gap-2">
          <button
            onClick={handleRunSuites}
            disabled={running}
            className="inline-flex items-center gap-2 rounded-lg bg-[#E08A4A] px-4 py-2 text-xs font-semibold text-[#0A0A0C] hover:bg-[#F0A36B] disabled:opacity-50"
          >
            <Play className="h-3.5 w-3.5" />
            {running ? 'Executing Real Suites...' : 'Run All Automated Tests'}
          </button>
          <button
            onClick={handleRun1000Eval}
            disabled={evaluatingCases}
            className="inline-flex items-center gap-2 rounded-lg bg-[#C96A3A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#3B5BDB] disabled:opacity-50"
          >
            <Play className="h-3.5 w-3.5" />
            {evaluatingCases ? 'Evaluating 1,050+ Cases...' : 'Run 1,050-Case Evaluation'}
          </button>
          <button
            onClick={handleExportEvidence}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-[#111113] px-4 py-2 text-xs font-medium text-slate-200 hover:border-[#E08A4A]/50"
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
                    backgroundColor: '#111113',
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
            <ShieldCheck className="h-4 w-4 text-[#E08A4A]" />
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
            <div key={cat.name} className="rounded-lg border border-slate-800 bg-[#0A0A0C] p-2.5 text-xs">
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
            <Activity className="h-4 w-4 text-[#E08A4A]" />
            Individual Test Execution Records ({filteredResults.length})
          </div>
          <div className="flex flex-wrap gap-2">
            <select
              value={moduleFilter}
              onChange={(e) => setModuleFilter(e.target.value)}
              className="rounded-lg border border-slate-800 bg-[#0A0A0C] px-2.5 py-1 text-xs text-slate-300"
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
              className="rounded-lg border border-slate-800 bg-[#0A0A0C] px-2.5 py-1 text-xs text-slate-300"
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
                  <td className="py-2 pr-3 text-[#E08A4A]">{res.test_id}</td>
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
          <div className="rounded-lg border border-[#E08A4A]/30 bg-[#0A0A0C] p-4 text-xs space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[#E08A4A]">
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

      {/* 1,000+ Case Evaluation Results Section */}
      <GlassPanel className="p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-semibold text-white">
              1,000+ Case ML & RAG Evaluation Pipeline
            </h2>
            <p className="text-xs text-slate-400">
              Actual per-case execution metrics across all verified knowledge cases.
            </p>
          </div>
          {evalRun && (
            <span className="font-mono text-xs text-[#E08A4A]">
              {evalRun.run_uid} • {evalRun.model_version}
            </span>
          )}
        </div>

        {!evalRun ? (
          <div className="rounded-lg border border-dashed border-slate-800 p-6 text-center text-xs text-slate-400">
            No 1,000+ case evaluation run recorded yet. Click "Run 1,050-Case Evaluation" above.
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-6 font-mono text-xs">
              <div className="rounded bg-[#0A0A0C] p-3">
                <div className="text-slate-400">Tested Cases</div>
                <div className="mt-1 text-lg font-bold text-white">{evalRun.total_evaluated}</div>
              </div>
              <div className="rounded bg-[#0A0A0C] p-3">
                <div className="text-slate-400">Correct</div>
                <div className="mt-1 text-lg font-bold text-[#22C55E]">{evalRun.correct_predictions}</div>
              </div>
              <div className="rounded bg-[#0A0A0C] p-3">
                <div className="text-slate-400">Incorrect / Failed</div>
                <div className="mt-1 text-lg font-bold text-[#EF4444]">
                  {evalRun.incorrect_predictions} / {evalRun.failed_executions}
                </div>
              </div>
              <div className="rounded bg-[#0A0A0C] p-3">
                <div className="text-slate-400">Accuracy / F1</div>
                <div className="mt-1 text-lg font-bold text-[#E08A4A]">
                  {(evalRun.accuracy * 100).toFixed(1)}% / {(evalRun.f1_score * 100).toFixed(1)}%
                </div>
              </div>
              <div className="rounded bg-[#0A0A0C] p-3">
                <div className="text-slate-400">Prec / Recall</div>
                <div className="mt-1 text-sm font-bold text-white">
                  {(evalRun.precision * 100).toFixed(1)}% / {(evalRun.recall * 100).toFixed(1)}%
                </div>
              </div>
              <div className="rounded bg-[#0A0A0C] p-3">
                <div className="text-slate-400">RAG Hit Rate</div>
                <div className="mt-1 text-lg font-bold text-[#C96A3A]">
                  {(evalRun.rag_hit_rate * 100).toFixed(1)}%
                </div>
              </div>
            </div>

            <div className="overflow-x-auto max-h-60">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 font-mono text-slate-400">
                    <th className="pb-2 pr-3">Case ID</th>
                    <th className="pb-2 pr-3">Category</th>
                    <th className="pb-2 pr-3">Expected</th>
                    <th className="pb-2 pr-3">Predicted</th>
                    <th className="pb-2 pr-3">RAG Match</th>
                    <th className="pb-2">Result</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-mono">
                  {evalResults.map((er) => (
                    <tr key={er.case_id}>
                      <td className="py-1.5 pr-3 text-[#E08A4A]">{er.case_id}</td>
                      <td className="py-1.5 pr-3 text-slate-300">{er.category}</td>
                      <td className="py-1.5 pr-3 text-slate-400">{er.expected_label}</td>
                      <td className="py-1.5 pr-3 text-slate-200">{er.predicted_label}</td>
                      <td className="py-1.5 pr-3 text-slate-400">{er.rag_top_match_id}</td>
                      <td className="py-1.5">
                        <span className={er.is_correct ? 'text-[#22C55E]' : 'text-[#EF4444]'}>
                          {er.is_correct ? 'CORRECT' : 'INCORRECT'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </GlassPanel>
    </div>
  );
}
