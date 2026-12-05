import { useEffect, useState } from 'react';
import { FlaskConical } from 'lucide-react';
import { api } from '../services/api';
import { DecryptedText } from '../components/reactbits/DecryptedText';
import { GlassPanel } from '../components/ui/GlassPanel';

interface ModelLabData {
  models: Array<{
    version_tag: string;
    algorithm: string;
    dataset_version: string;
    accuracy: number;
    precision: number;
    recall: number;
    f1_score: number;
    fpr: number;
    fnr: number;
    is_active: boolean;
  }>;
  evaluations: Array<{
    run_uid: string;
    dataset_version: string;
    total_evaluated: number;
    correct: number;
    incorrect: number;
    accuracy: number;
    f1_score: number;
    rag_hit_rate: number;
  }>;
}

export function ModelLabPage() {
  const [data, setData] = useState<ModelLabData | null>(null);

  useEffect(() => {
    api.get<ModelLabData>('/brain/model-lab').then(setData).catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">
          <DecryptedText text="MODEL PERFORMANCE LABORATORY" />
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Model version comparison, held-out evaluation metrics, and RAG retrieval precision tracking.
        </p>
      </div>

      {data && (
        <div className="space-y-6">
          <GlassPanel className="p-5">
            <div className="mb-3 flex items-center gap-2 font-display text-base font-semibold text-white">
              <FlaskConical className="h-4 w-4 text-[#C96A3A]" />
              Registered ML Models ({data.models.length})
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="pb-2 pr-3">Version</th>
                    <th className="pb-2 pr-3">Algorithm</th>
                    <th className="pb-2 pr-3">Accuracy</th>
                    <th className="pb-2 pr-3">F1</th>
                    <th className="pb-2 pr-3">FPR / FNR</th>
                    <th className="pb-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {data.models.map((m) => (
                    <tr key={m.version_tag}>
                      <td className="py-2 pr-3 text-[#E08A4A]">{m.version_tag}</td>
                      <td className="py-2 pr-3 text-white">{m.algorithm}</td>
                      <td className="py-2 pr-3 text-slate-200">{(m.accuracy * 100).toFixed(1)}%</td>
                      <td className="py-2 pr-3 text-[#22C55E]">{(m.f1_score * 100).toFixed(1)}%</td>
                      <td className="py-2 pr-3 text-slate-400">
                        {(m.fpr * 100).toFixed(1)}% / {(m.fnr * 100).toFixed(1)}%
                      </td>
                      <td className="py-2">
                        <span className={m.is_active ? 'text-[#22C55E]' : 'text-slate-500'}>
                          {m.is_active ? 'ACTIVE' : 'ARCHIVED'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </GlassPanel>

          <GlassPanel className="p-5">
            <h2 className="mb-3 font-display text-base font-semibold text-white">
              Dataset & RAG Evaluation Runs ({data.evaluations.length})
            </h2>
            <div className="space-y-2 font-mono text-xs">
              {data.evaluations.map((ev) => (
                <div key={ev.run_uid} className="flex flex-wrap justify-between rounded border border-slate-800 bg-[#0A0A0C] p-3">
                  <span className="text-[#E08A4A]">{ev.run_uid} ({ev.dataset_version})</span>
                  <span className="text-slate-200">
                    {ev.correct}/{ev.total_evaluated} Correct • F1 {(ev.f1_score * 100).toFixed(1)}% • RAG {(ev.rag_hit_rate * 100).toFixed(1)}%
                  </span>
                </div>
              ))}
            </div>
          </GlassPanel>
        </div>
      )}
    </div>
  );
}
