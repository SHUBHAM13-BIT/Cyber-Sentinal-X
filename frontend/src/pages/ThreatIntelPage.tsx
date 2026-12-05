import { useEffect, useState } from 'react';
import { Radar } from 'lucide-react';
import { api } from '../services/api';
import { DecryptedText } from '../components/reactbits/DecryptedText';
import { GlassPanel } from '../components/ui/GlassPanel';
import { SeverityBadge } from '../components/ui/SeverityBadge';
import { EmptyState, ErrorState, LoadingState } from '../components/ui/StateDisplay';

interface ThreatFeedResponse {
  real_findings: Array<{
    id: number;
    scan_type: string;
    target: string;
    risk_score: number;
    severity: string;
    summary: string;
    created_at: string | null;
    is_demo: boolean;
  }>;
  demo_global_vectors: Array<{
    id: string;
    source: string;
    target: string;
    severity: string;
    category: string;
    is_demo: boolean;
  }>;
}

export function ThreatIntelPage() {
  const [severity, setSeverity] = useState<string>('');
  const [data, setData] = useState<ThreatFeedResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async (sev: string) => {
    setLoading(true);
    setError('');
    try {
      const q = sev ? `?severity=${sev}` : '';
      const res = await api.get<ThreatFeedResponse>(`/threat-intel/feed${q}`);
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load threat intelligence feed');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(severity);
  }, [severity]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">
            <DecryptedText text="THREAT INTELLIGENCE FEED" />
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Correlated findings from your platform scans alongside clearly labeled simulated global vectors.
          </p>
        </div>

        <div className="flex gap-1.5">
          {['', 'critical', 'high', 'medium', 'low'].map((s) => (
            <button
              key={s || 'all'}
              type="button"
              onClick={() => setSeverity(s)}
              className={`rounded-lg border px-3 py-1.5 font-mono text-xs uppercase transition ${
                severity === s
                  ? 'border-[#E08A4A] bg-[#E08A4A]/15 text-[#E08A4A]'
                  : 'border-slate-800 bg-[#111113] text-slate-400 hover:text-slate-200'
              }`}
            >
              {s || 'All'}
            </button>
          ))}
        </div>
      </div>

      {loading && <LoadingState message="Fetching threat intelligence..." />}
      {error && <ErrorState message={error} onRetry={() => load(severity)} />}

      {!loading && !error && data && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="space-y-3">
            <div className="flex items-center gap-2 font-mono text-xs uppercase text-[#E08A4A]">
              <Radar className="h-4 w-4" />
              Platform Recorded Intelligence ({data.real_findings.length})
            </div>
            {data.real_findings.length === 0 ? (
              <EmptyState
                title="No Matching Recorded Findings"
                description="Run Phishing, URL, or Network scans to generate verified threat intelligence records."
              />
            ) : (
              data.real_findings.map((item) => (
                <GlassPanel key={item.id} className="p-4 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs uppercase text-[#E08A4A]">
                      {item.scan_type} • Risk {item.risk_score}/100
                    </span>
                    <SeverityBadge value={item.severity} />
                  </div>
                  <div className="font-medium text-sm text-white truncate">{item.target}</div>
                  <p className="text-xs text-slate-400">{item.summary}</p>
                </GlassPanel>
              ))
            )}
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between font-mono text-xs uppercase text-[#F59E0B]">
              <span>Simulated Global Vectors ({data.demo_global_vectors.length})</span>
              <span className="rounded border border-[#F59E0B]/40 bg-[#F59E0B]/10 px-2 py-0.5 text-[10px]">
                Demo Data
              </span>
            </div>
            {data.demo_global_vectors.map((vec) => (
              <GlassPanel key={vec.id} className="p-4 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-display text-sm font-semibold text-white">
                    {vec.category}
                  </span>
                  <SeverityBadge value={vec.severity} />
                </div>
                <div className="font-mono text-xs text-slate-300">
                  {vec.source} → {vec.target}
                </div>
              </GlassPanel>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
