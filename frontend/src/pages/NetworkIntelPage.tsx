import React, { lazy, Suspense, useState } from 'react';
import { Network } from 'lucide-react';
import { api } from '../services/api';
import { DecryptedText } from '../components/reactbits/DecryptedText';
import { GlassPanel } from '../components/ui/GlassPanel';
import { LoadingState } from '../components/ui/StateDisplay';
import type { TopologyNode } from '../components/three/NetworkTopology3D';

const NetworkTopology3D = lazy(() =>
  import('../components/three/NetworkTopology3D').then((m) => ({ default: m.NetworkTopology3D }))
);

interface NetworkResult {
  scan_id: number;
  target: string;
  resolved_ip: string;
  ip_scope: string;
  risk_score: number;
  severity: string;
  open_ports: Array<{ port: number; service: string; risk: string; state: string }>;
  recommendations: string[];
  topology_nodes: TopologyNode[];
  summary: string;
}

const DEFAULT_TOPOLOGY: TopologyNode[] = [
  { id: 'core', label: 'SOC Perimeter Gateway', role: 'core' },
  { id: 'n1', label: 'HTTPS :443', role: 'service', port: 443 },
  { id: 'n2', label: 'DNS :53', role: 'service', port: 53 },
  { id: 'n3', label: 'SSH :22', role: 'risk', port: 22 },
];

export function NetworkIntelPage() {
  const [target, setTarget] = useState('scanme.nmap.org');
  const [authorized, setAuthorized] = useState(false);
  const [result, setResult] = useState<NetworkResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post<NetworkResult>('/network/analyze', {
        target,
        authorized,
      });
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network analysis failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">
          <DecryptedText text="NETWORK SECURITY INTELLIGENCE" />
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Authorized IP intelligence, port exposure checks, and rotating 3D network topology visualization.
        </p>
      </div>

      <Suspense fallback={<LoadingState message="Rendering 3D Network Topology..." />}>
        <NetworkTopology3D nodes={result?.topology_nodes || DEFAULT_TOPOLOGY} />
      </Suspense>

      <GlassPanel className="p-6">
        <form onSubmit={handleAnalyze} className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              type="text"
              required
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              placeholder="Hostname or IPv4 (e.g., scanme.nmap.org)"
              className="flex-1 rounded-lg border border-slate-800 bg-slate-950/80 px-4 py-2.5 font-mono text-sm text-white outline-none focus:border-cyan-500"
            />
            <button
              type="submit"
              disabled={loading || !authorized}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-cyan-500 px-6 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:opacity-50"
            >
              <Network className="h-4 w-4" />
              {loading ? 'Analyzing...' : 'Run Authorized Check'}
            </button>
          </div>
          <label className="flex items-center gap-2 text-xs text-amber-300">
            <input
              type="checkbox"
              checked={authorized}
              onChange={(e) => setAuthorized(e.target.checked)}
              className="rounded border-slate-700 bg-slate-900"
            />
            I confirm I have explicit authorization to assess port exposure on this target.
          </label>
          {error && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300">
              {error}
            </div>
          )}
        </form>
      </GlassPanel>

      {result && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <GlassPanel className="p-6 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-white">
                {result.target} ({result.resolved_ip})
              </h2>
              <span className="rounded-full bg-cyan-500/15 px-3 py-1 font-mono text-xs uppercase text-cyan-300">
                Risk {result.risk_score}/100 • {result.severity}
              </span>
            </div>
            <div className="text-xs font-mono text-slate-400">
              Scope: {result.ip_scope.toUpperCase()} • Open Ports: {result.open_ports.length}
            </div>
            <div className="space-y-2">
              {result.open_ports.length === 0 ? (
                <div className="text-xs text-slate-400">No checked ports were open.</div>
              ) : (
                result.open_ports.map((p) => (
                  <div
                    key={p.port}
                    className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-2 text-xs font-mono"
                  >
                    <span className="text-white">
                      Port {p.port} ({p.service})
                    </span>
                    <span className="uppercase text-amber-300">{p.risk}</span>
                  </div>
                ))
              )}
            </div>
          </GlassPanel>

          <GlassPanel className="p-6 space-y-3">
            <h2 className="font-display text-lg font-semibold text-white">
              Hardening Recommendations
            </h2>
            <ul className="space-y-2 text-xs text-slate-300">
              {result.recommendations.map((r, i) => (
                <li key={i} className="rounded-lg border border-slate-800 bg-slate-900/60 p-3">
                  • {r}
                </li>
              ))}
            </ul>
          </GlassPanel>
        </div>
      )}
    </div>
  );
}
