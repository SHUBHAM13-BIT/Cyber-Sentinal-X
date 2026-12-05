import React, { useState } from 'react';
import { Brain, Cpu, Database, ShieldAlert, Sparkles } from 'lucide-react';
import { api } from '../services/api';
import { DecryptedText } from '../components/reactbits/DecryptedText';
import { GlassPanel } from '../components/ui/GlassPanel';
import { SeverityBadge } from '../components/ui/SeverityBadge';

interface CorrelationResult {
  query: string;
  verified_evidence: {
    matching_scans: Array<{ id: number; type: string; target: string; risk_score: number; severity: string }>;
    matching_investigations: Array<{ id: number; title: string; severity: string; status: string }>;
    open_incidents: number;
  };
  retrieved_knowledge: Array<{ case_id: string; category: string; severity: string; similarity: number; recommended_action: string }>;
  model_predictions: { available: boolean; prediction?: string; threat_probability?: number };
  mitre_mappings: Array<{ technique_id: string; name: string; tactic: string }>;
  ai_hypotheses: { provider: string; is_hypothesis: boolean; requires_human_review: boolean; summary: string };
}

export function CyberBrainPage() {
  const [query, setQuery] = useState('SPF fail Reply-To mismatch phishing and exposed Redis port 6379');
  const [res, setRes] = useState<CorrelationResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleCorrelate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const data = await api.post<CorrelationResult>('/brain/correlate', { query });
      setRes(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Correlation failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">
          <DecryptedText text="CYBER INTELLIGENCE BRAIN" />
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Central correlation engine uniting RAG, ML, MITRE ATT&CK, Knowledge Graph, and AI hypotheses.
        </p>
      </div>

      <GlassPanel className="p-6">
        <form onSubmit={handleCorrelate} className="flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            required
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Enter indicators, CVEs, domains, or incident symptoms..."
            className="flex-1 rounded-lg border border-slate-800 bg-[#0A0A0C] px-4 py-2.5 font-mono text-xs text-white outline-none focus:border-[#E08A4A]"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#E08A4A] px-6 py-2.5 text-xs font-semibold text-[#0A0A0C] hover:bg-[#F0A36B] disabled:opacity-50"
          >
            <Brain className="h-4 w-4" />
            {loading ? 'Correlating...' : 'Correlate Intelligence'}
          </button>
        </form>
        {error && <div className="mt-3 text-xs text-[#EF4444]">{error}</div>}
      </GlassPanel>

      {res && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <GlassPanel className="p-5 space-y-3">
            <div className="flex items-center gap-2 font-display text-base font-semibold text-white">
              <Database className="h-4 w-4 text-[#22C55E]" />
              Verified Platform Evidence
            </div>
            <div className="font-mono text-xs text-slate-300">
              Matching Scans: {res.verified_evidence.matching_scans.length} • Open Incidents: {res.verified_evidence.open_incidents}
            </div>
            <div className="flex items-center gap-2 font-display text-sm font-semibold text-white pt-2">
              <Cpu className="h-4 w-4 text-[#E08A4A]" />
              ML Model Prediction
            </div>
            <div className="rounded bg-[#0A0A0C] p-3 font-mono text-xs text-[#E08A4A]">
              {res.model_predictions.available
                ? `${res.model_predictions.prediction?.toUpperCase()} (p=${res.model_predictions.threat_probability})`
                : 'Model unavailable'}
            </div>
            <div className="flex items-center gap-2 font-display text-sm font-semibold text-white pt-2">
              <ShieldAlert className="h-4 w-4 text-[#F59E0B]" />
              MITRE ATT&CK Mappings
            </div>
            <div className="flex flex-wrap gap-2">
              {res.mitre_mappings.map((m) => (
                <span key={m.technique_id} className="rounded border border-[#F59E0B]/40 bg-[#F59E0B]/10 px-2.5 py-1 font-mono text-xs text-[#F59E0B]">
                  {m.technique_id}: {m.name}
                </span>
              ))}
            </div>
          </GlassPanel>

          <GlassPanel className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 font-display text-base font-semibold text-white">
                <Sparkles className="h-4 w-4 text-[#C96A3A]" />
                AI Hypothesis
              </span>
              <SeverityBadge value="medium" />
            </div>
            <div className="rounded border border-[#F59E0B]/30 bg-[#F59E0B]/10 px-3 py-1.5 font-mono text-[10px] text-[#F59E0B]">
              AI-GENERATED HYPOTHESIS • REQUIRES HUMAN ANALYST REVIEW
            </div>
            <pre className="whitespace-pre-wrap rounded bg-[#0A0A0C] p-3 font-sans text-xs text-slate-300">
              {res.ai_hypotheses.summary}
            </pre>
            <div className="font-mono text-xs text-[#E08A4A]">
              RAG Citations ({res.retrieved_knowledge.length}):{' '}
              {res.retrieved_knowledge.map((c) => c.case_id).join(', ')}
            </div>
          </GlassPanel>
        </div>
      )}
    </div>
  );
}
