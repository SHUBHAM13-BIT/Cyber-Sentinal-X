import { useEffect, useState } from 'react';
import { Bot, CheckCircle2, Cpu, Layers, RefreshCw } from 'lucide-react';
import { api } from '../services/api';
import { DecryptedText } from '../components/reactbits/DecryptedText';
import { GlassPanel } from '../components/ui/GlassPanel';
import { ErrorState, LoadingState } from '../components/ui/StateDisplay';

interface AgentOperationsData {
  summary: {
    total_registered_agents: number;
    available_agents: number;
    active_agents: number;
    idle_agents: number;
    blocked_agents: number;
    completed_tasks: number;
    tasks_in_progress: number;
    failed_tasks: number;
    avg_execution_duration_ms: number;
  };
  agents: Array<{
    name: string;
    role: string;
    workstream: string;
    state: 'active' | 'idle' | 'blocked';
    task_count: number;
    completed_count: number;
  }>;
  tasks: Array<{
    id: number;
    task_uid: string;
    agent_name: string;
    workstream: string;
    priority: string;
    title: string;
    status: string;
    files_modified: string;
    tests_executed: number;
    tests_passed: number;
    tests_failed: number;
    duration_ms: number;
  }>;
}

export function AgentOpsPage() {
  const [data, setData] = useState<AgentOperationsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get<AgentOperationsData>('/agents/operations');
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load agent operations');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading && !data) return <LoadingState message="Loading Agent Operations Center..." />;
  if (error && !data) return <ErrorState message={error} onRetry={load} />;
  if (!data) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">
            <DecryptedText text="AGENT OPERATIONS CENTER" />
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Multi-agent orchestration telemetry, parallel workstreams, and task verification records.
          </p>
        </div>
        <button
          onClick={load}
          className="inline-flex items-center gap-2 rounded-lg border border-[#00D4FF]/30 bg-[#111C2E] px-3.5 py-2 text-xs font-medium text-[#00D4FF] hover:bg-[#00D4FF]/15"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh Telemetry
        </button>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <GlassPanel className="p-4">
          <div className="font-mono text-[10px] uppercase text-slate-400">Registered Agents</div>
          <div className="mt-1 font-display text-2xl font-bold text-white">
            {data.summary.total_registered_agents}
          </div>
          <div className="text-[11px] text-[#22C55E]">
            {data.summary.active_agents} active • {data.summary.idle_agents} idle
          </div>
        </GlassPanel>

        <GlassPanel className="p-4">
          <div className="font-mono text-[10px] uppercase text-slate-400">Completed Tasks</div>
          <div className="mt-1 font-display text-2xl font-bold text-[#22C55E]">
            {data.summary.completed_tasks}
          </div>
          <div className="text-[11px] text-slate-400">
            {data.summary.tasks_in_progress} in progress
          </div>
        </GlassPanel>

        <GlassPanel className="p-4">
          <div className="font-mono text-[10px] uppercase text-slate-400">Blocked / Failed</div>
          <div className="mt-1 font-display text-2xl font-bold text-[#00D4FF]">
            {data.summary.blocked_agents + data.summary.failed_tasks}
          </div>
          <div className="text-[11px] text-slate-400">0 conflicts</div>
        </GlassPanel>

        <GlassPanel className="p-4">
          <div className="font-mono text-[10px] uppercase text-slate-400">Avg Duration</div>
          <div className="mt-1 font-display text-2xl font-bold text-white">
            {(data.summary.avg_execution_duration_ms / 1000).toFixed(1)}s
          </div>
          <div className="text-[11px] text-slate-400">Per completed task</div>
        </GlassPanel>

        <GlassPanel className="p-4">
          <div className="font-mono text-[10px] uppercase text-slate-400">Orchestrator</div>
          <div className="mt-1 font-display text-lg font-bold text-[#00D4FF]">AUTONOMOUS</div>
          <div className="flex items-center gap-1 text-[11px] text-slate-400">
            <Cpu className="h-3 w-3 text-[#22C55E]" />
            Parallel P0–P7
          </div>
        </GlassPanel>
      </div>

      {/* Agent Roster */}
      <GlassPanel className="p-5">
        <div className="mb-3 flex items-center gap-2 font-display text-base font-semibold text-white">
          <Bot className="h-4 w-4 text-[#00D4FF]" />
          Ecosystem Agent Roster & Workload
        </div>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {data.agents.map((ag) => (
            <div
              key={ag.name}
              className="flex items-center justify-between rounded-lg border border-slate-800 bg-[#070B14] px-3 py-2.5 text-xs"
            >
              <div>
                <div className="font-mono font-semibold text-white">{ag.name}</div>
                <div className="text-[11px] text-slate-400">
                  {ag.role} • {ag.workstream}
                </div>
              </div>
              <span
                className={`rounded-full px-2 py-0.5 font-mono text-[10px] uppercase ${
                  ag.state === 'active'
                    ? 'bg-[#00D4FF]/15 text-[#00D4FF]'
                    : ag.state === 'blocked'
                      ? 'bg-[#EF4444]/15 text-[#EF4444]'
                      : 'bg-slate-800 text-slate-400'
                }`}
              >
                {ag.state}
              </span>
            </div>
          ))}
        </div>
      </GlassPanel>

      {/* Task Board */}
      <GlassPanel className="p-5">
        <div className="mb-3 flex items-center gap-2 font-display text-base font-semibold text-white">
          <Layers className="h-4 w-4 text-[#8B5CF6]" />
          Task Execution & Verification History
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 font-mono text-slate-400">
                <th className="pb-2 pr-3">ID</th>
                <th className="pb-2 pr-3">Priority</th>
                <th className="pb-2 pr-3">Agent</th>
                <th className="pb-2 pr-3">Deliverable</th>
                <th className="pb-2 pr-3">Tests</th>
                <th className="pb-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono">
              {data.tasks.map((t) => (
                <tr key={t.id}>
                  <td className="py-2 pr-3 text-[#00D4FF]">{t.task_uid}</td>
                  <td className="py-2 pr-3 text-slate-400">{t.priority}</td>
                  <td className="py-2 pr-3 text-slate-200">{t.agent_name}</td>
                  <td className="py-2 pr-3 font-sans text-slate-300">{t.title}</td>
                  <td className="py-2 pr-3 text-slate-400">
                    {t.tests_passed}/{t.tests_executed}
                  </td>
                  <td className="py-2">
                    <span
                      className={`inline-flex items-center gap-1 ${
                        t.status === 'completed' ? 'text-[#22C55E]' : 'text-[#00D4FF]'
                      }`}
                    >
                      {t.status === 'completed' && <CheckCircle2 className="h-3.5 w-3.5" />}
                      {t.status.toUpperCase()}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </GlassPanel>
    </div>
  );
}
