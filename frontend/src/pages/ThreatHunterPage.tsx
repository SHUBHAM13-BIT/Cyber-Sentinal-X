import { useState } from 'react';
import { Crosshair, Play } from 'lucide-react';
import { api } from '../services/api';
import { DecryptedText } from '../components/reactbits/DecryptedText';
import { GlassPanel } from '../components/ui/GlassPanel';
import { SeverityBadge } from '../components/ui/SeverityBadge';

interface HuntResponse {
  hunts_generated: number;
  graph_summary: { nodes: number; edges: number };
  hunts: Array<{
    scan_id: number;
    target: string;
    risk_score: number;
    severity: string;
    mitre_mappings: Array<{ technique_id: string; name: string }>;
    rag_citations: string[];
    hypothesis: string;
    requires_human_review: boolean;
  }>;
}

export function ThreatHunterPage() {
  const [data, setData] = useState<HuntResponse | null>(null);
  const [loading, setLoading] = useState(false);

  const runHunt = async () => {
    setLoading(true);
    try {
      const res = await api.post<HuntResponse>('/brain/hunt', {});
      setData(res);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">
            <DecryptedText text="AUTONOMOUS THREAT HUNTER" />
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Correlates authorized high-risk telemetry with RAG, ML, and MITRE ATT&CK.
          </p>
        </div>
        <button
          onClick={runHunt}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg bg-[#E08A4A] px-4 py-2 text-xs font-semibold text-[#0A0A0C] hover:bg-[#F0A36B] disabled:opacity-50"
        >
          <Play className="h-3.5 w-3.5" />
          {loading ? 'Hunting Telemetry...' : 'Launch Threat Hunt'}
        </button>
      </div>

      {data && (
        <div className="space-y-4">
          <div className="font-mono text-xs text-slate-400">
            Hunts Generated: {data.hunts_generated} • Graph Correlated: {data.graph_summary.nodes} nodes / {data.graph_summary.edges} edges
          </div>
          {data.hunts.length === 0 ? (
            <GlassPanel className="p-6 text-xs text-slate-400">
              No high-risk scans (risk &gt;= 50) found yet. Run Phishing, URL, or Network scans first.
            </GlassPanel>
          ) : (
            data.hunts.map((h) => (
              <GlassPanel key={h.scan_id} className="p-5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 font-mono text-sm text-white">
                    <Crosshair className="h-4 w-4 text-[#E08A4A]" />
                    Scan #{h.scan_id}: {h.target} (Risk {h.risk_score}/100)
                  </span>
                  <SeverityBadge value={h.severity} />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {h.mitre_mappings.map((m) => (
                    <span key={m.technique_id} className="rounded bg-[#C96A3A]/20 px-2 py-0.5 font-mono text-[10px] text-[#60A5FA]">
                      {m.technique_id} {m.name}
                    </span>
                  ))}
                </div>
                <pre className="whitespace-pre-wrap rounded bg-[#0A0A0C] p-3 text-xs text-slate-300">
                  {h.hypothesis}
                </pre>
              </GlassPanel>
            ))
          )}
        </div>
      )}
    </div>
  );
}
