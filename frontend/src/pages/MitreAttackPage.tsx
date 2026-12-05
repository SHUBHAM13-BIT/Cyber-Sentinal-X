import { useEffect, useState } from 'react';
import { Shield } from 'lucide-react';
import { api } from '../services/api';
import { DecryptedText } from '../components/reactbits/DecryptedText';
import { GlassPanel } from '../components/ui/GlassPanel';
import { ErrorState, LoadingState } from '../components/ui/StateDisplay';

interface MitreTechnique {
  technique_id: string;
  name: string;
  tactic: string;
  description: string;
  detection: string;
  mitigation: string;
  verified_cases: number;
  live_scans: number;
  coverage_status: 'covered' | 'gap';
}

interface MitreResponse {
  total_techniques: number;
  covered_techniques: number;
  coverage_percentage: number;
  techniques: MitreTechnique[];
}

export function MitreAttackPage() {
  const [data, setData] = useState<MitreResponse | null>(null);
  const [selected, setSelected] = useState<MitreTechnique | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get<MitreResponse>('/brain/mitre');
      setData(res);
      setSelected(res.techniques[0] || null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load MITRE ATT&CK matrix');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading && !data) return <LoadingState message="Loading MITRE ATT&CK Matrix..." />;
  if (error && !data) return <ErrorState message={error} onRetry={load} />;
  if (!data) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">
            <DecryptedText text="MITRE ATT&CK NAVIGATOR" />
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Detection coverage backed by verified knowledge cases and passing automated tests.
          </p>
        </div>
        <div className="rounded-lg border border-[#22C55E]/40 bg-[#22C55E]/10 px-4 py-2 font-mono text-xs text-[#22C55E]">
          Verified Coverage: {data.covered_techniques}/{data.total_techniques} ({data.coverage_percentage}%)
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {data.techniques.map((t) => (
          <GlassPanel
            key={t.technique_id}
            interactive
            className={`cursor-pointer p-4 ${selected?.technique_id === t.technique_id ? 'border-[#E08A4A]' : ''}`}
          >
            <div onClick={() => setSelected(t)} className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-[#E08A4A]">{t.technique_id}</span>
                <span
                  className={`rounded-full px-2 py-0.5 font-mono text-[10px] uppercase ${
                    t.coverage_status === 'covered'
                      ? 'bg-[#22C55E]/15 text-[#22C55E]'
                      : 'bg-[#F59E0B]/15 text-[#F59E0B]'
                  }`}
                >
                  {t.coverage_status}
                </span>
              </div>
              <div className="font-display text-sm font-semibold text-white">{t.name}</div>
              <div className="font-mono text-[11px] text-slate-400">
                Tactic: {t.tactic} • Cases: {t.verified_cases}
              </div>
            </div>
          </GlassPanel>
        ))}
      </div>

      {selected && (
        <GlassPanel className="p-6 space-y-2">
          <div className="flex items-center gap-2 font-display text-lg font-semibold text-white">
            <Shield className="h-4 w-4 text-[#E08A4A]" />
            {selected.technique_id}: {selected.name} ({selected.tactic})
          </div>
          <p className="text-xs text-slate-300">{selected.description}</p>
          <div className="text-xs text-[#E08A4A]">Detection: {selected.detection}</div>
          <div className="text-xs text-[#22C55E]">Mitigation: {selected.mitigation}</div>
        </GlassPanel>
      )}
    </div>
  );
}
