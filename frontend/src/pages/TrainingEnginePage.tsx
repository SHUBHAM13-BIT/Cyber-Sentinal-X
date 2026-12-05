import React, { useEffect, useState } from 'react';
import { Brain, Database, Play, Search, Sparkles } from 'lucide-react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api } from '../services/api';
import { DecryptedText } from '../components/reactbits/DecryptedText';
import { GlassPanel } from '../components/ui/GlassPanel';
import { SeverityBadge } from '../components/ui/SeverityBadge';
import { ErrorState, LoadingState } from '../components/ui/StateDisplay';

interface TrainingDashboard {
  cases: {
    total: number;
    verified: number;
    pending: number;
    by_category: Record<string, number>;
    sources: string[];
  };
  vector_db: {
    engine: string;
    indexed_cases: number;
    embedding_progress_pct: number;
  };
  dataset_versions: Array<{
    version: string;
    total_cases: number;
    verified_cases: number;
    notes: string;
  }>;
  active_model: {
    version_tag: string;
    algorithm: string;
    accuracy: number;
    precision: number;
    recall: number;
    f1_score: number;
    false_positive_rate: number;
    false_negative_rate: number;
    confusion_matrix: number[][];
    train_count: number;
    val_count: number;
    test_count: number;
  } | null;
  model_history: Array<{
    version_tag: string;
    algorithm: string;
    dataset_version: string;
    accuracy: number;
    f1_score: number;
    is_active: boolean;
  }>;
}

interface RagResult {
  case_id: string;
  category: string;
  severity: string;
  input_indicators: string;
  recommended_action: string;
  source_reference: string;
  similarity: number;
}

export function TrainingEnginePage() {
  const [data, setData] = useState<TrainingDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [training, setTraining] = useState(false);
  const [query, setQuery] = useState('SPF fail Reply-To mismatch credential');
  const [ragResults, setRagResults] = useState<RagResult[]>([]);
  const [searching, setSearching] = useState(false);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get<TrainingDashboard>('/knowledge/dashboard');
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load training intelligence');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleTrain = async () => {
    setTraining(true);
    setError('');
    try {
      await api.post('/knowledge/train', {});
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ML training pipeline failed');
    } finally {
      setTraining(false);
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setSearching(true);
    setError('');
    try {
      const res = await api.post<{ results: RagResult[] }>('/knowledge/search', {
        query,
        top_k: 4,
      });
      setRagResults(res.results);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Semantic search failed');
    } finally {
      setSearching(false);
    }
  };

  if (loading && !data) return <LoadingState message="Loading AI Training & RAG Engine..." />;
  if (error && !data) return <ErrorState message={error} onRetry={load} />;
  if (!data) return null;

  const categoryChart = Object.entries(data.cases.by_category).map(([name, count]) => ({
    name: name.replace(/_/g, ' ').slice(0, 16),
    count,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">
            <DecryptedText text="AI TRAINING & KNOWLEDGE ENGINE" />
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Scalable 1,000+ case RAG vector index, dataset provenance, and evaluated ML classifiers.
          </p>
        </div>
        <button
          onClick={handleTrain}
          disabled={training}
          className="inline-flex items-center gap-2 rounded-lg bg-[#E08A4A] px-4 py-2 text-xs font-semibold text-[#0A0A0C] hover:bg-[#F0A36B] disabled:opacity-50"
        >
          <Play className="h-3.5 w-3.5" />
          {training ? 'Training & Evaluating...' : 'Run ML Training Pipeline'}
        </button>
      </div>

      {error && <ErrorState message={error} onRetry={load} />}

      {/* Top KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <GlassPanel className="p-4">
          <div className="font-mono text-[10px] uppercase text-slate-400">Total Knowledge Cases</div>
          <div className="mt-1 font-display text-2xl font-bold text-white">{data.cases.total}</div>
          <div className="text-[11px] text-[#22C55E]">
            {data.cases.verified} verified • {data.cases.pending} pending
          </div>
        </GlassPanel>

        <GlassPanel className="p-4">
          <div className="font-mono text-[10px] uppercase text-slate-400">Vector DB Index</div>
          <div className="mt-1 font-display text-2xl font-bold text-[#E08A4A]">
            {data.vector_db.embedding_progress_pct}%
          </div>
          <div className="text-[11px] text-slate-400">
            {data.vector_db.indexed_cases} embeddings indexed
          </div>
        </GlassPanel>

        <GlassPanel className="p-4">
          <div className="font-mono text-[10px] uppercase text-slate-400">Active ML Model</div>
          <div className="mt-1 font-display text-xl font-bold text-white">
            {data.active_model?.algorithm || 'Pending'}
          </div>
          <div className="font-mono text-[11px] text-[#E08A4A]">
            {data.active_model?.version_tag || '—'}
          </div>
        </GlassPanel>

        <GlassPanel className="p-4">
          <div className="font-mono text-[10px] uppercase text-slate-400">Test F1 / Accuracy</div>
          <div className="mt-1 font-display text-2xl font-bold text-[#22C55E]">
            {data.active_model ? `${(data.active_model.f1_score * 100).toFixed(1)}%` : '—'}
          </div>
          <div className="text-[11px] text-slate-400">
            Acc: {data.active_model ? `${(data.active_model.accuracy * 100).toFixed(1)}%` : '—'} • FPR:{' '}
            {data.active_model ? `${(data.active_model.false_positive_rate * 100).toFixed(1)}%` : '—'}
          </div>
        </GlassPanel>
      </div>

      {/* Category Distribution + Model Evaluation Metrics */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <GlassPanel className="p-5">
          <div className="mb-3 flex items-center gap-2 font-display text-base font-semibold text-white">
            <Database className="h-4 w-4 text-[#E08A4A]" />
            Dataset Cases by Category
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryChart}>
                <XAxis dataKey="name" stroke="#64748b" fontSize={10} />
                <YAxis stroke="#64748b" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#111113',
                    border: '1px solid rgba(0,212,255,0.25)',
                    borderRadius: '8px',
                  }}
                />
                <Bar dataKey="count" fill="#C96A3A" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </GlassPanel>

        <GlassPanel className="p-5 space-y-4">
          <div className="flex items-center gap-2 font-display text-base font-semibold text-white">
            <Brain className="h-4 w-4 text-[#C96A3A]" />
            Held-Out Test Evaluation & Confusion Matrix
          </div>
          {data.active_model && (
            <>
              <div className="grid grid-cols-3 gap-2 font-mono text-xs">
                <div className="rounded bg-[#0A0A0C] p-2.5">
                  <div className="text-slate-400">Precision</div>
                  <div className="mt-0.5 text-white">{(data.active_model.precision * 100).toFixed(1)}%</div>
                </div>
                <div className="rounded bg-[#0A0A0C] p-2.5">
                  <div className="text-slate-400">Recall</div>
                  <div className="mt-0.5 text-white">{(data.active_model.recall * 100).toFixed(1)}%</div>
                </div>
                <div className="rounded bg-[#0A0A0C] p-2.5">
                  <div className="text-slate-400">FNR</div>
                  <div className="mt-0.5 text-white">{(data.active_model.false_negative_rate * 100).toFixed(1)}%</div>
                </div>
              </div>

              <div className="text-xs font-mono text-slate-400">
                Split: Train {data.active_model.train_count} / Val {data.active_model.val_count} / Test {data.active_model.test_count}
              </div>

              <div className="grid grid-cols-2 gap-2 text-center font-mono text-xs">
                <div className="rounded border border-[#22C55E]/30 bg-[#22C55E]/10 p-2">
                  TN: {data.active_model.confusion_matrix?.[0]?.[0] ?? 0}
                </div>
                <div className="rounded border border-[#F59E0B]/30 bg-[#F59E0B]/10 p-2">
                  FP: {data.active_model.confusion_matrix?.[0]?.[1] ?? 0}
                </div>
                <div className="rounded border border-[#EF4444]/30 bg-[#EF4444]/10 p-2">
                  FN: {data.active_model.confusion_matrix?.[1]?.[0] ?? 0}
                </div>
                <div className="rounded border border-[#E08A4A]/30 bg-[#E08A4A]/10 p-2">
                  TP: {data.active_model.confusion_matrix?.[1]?.[1] ?? 0}
                </div>
              </div>
            </>
          )}
        </GlassPanel>
      </div>

      {/* RAG Semantic Search Tester */}
      <GlassPanel className="p-6 space-y-4">
        <div className="flex items-center gap-2 font-display text-base font-semibold text-white">
          <Sparkles className="h-4 w-4 text-[#E08A4A]" />
          RAG Semantic Knowledge Retrieval
        </div>
        <form onSubmit={handleSearch} className="flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Query verified security knowledge base..."
            className="flex-1 rounded-lg border border-slate-800 bg-[#0A0A0C] px-4 py-2 font-mono text-xs text-white outline-none focus:border-[#E08A4A]"
          />
          <button
            type="submit"
            disabled={searching}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#C96A3A] px-5 py-2 text-xs font-semibold text-white hover:bg-[#3B5BDB]"
          >
            <Search className="h-3.5 w-3.5" />
            {searching ? 'Retrieving...' : 'Semantic Search'}
          </button>
        </form>

        {ragResults.length > 0 && (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {ragResults.map((r) => (
              <div key={r.case_id} className="rounded-lg border border-slate-800 bg-[#0A0A0C] p-3 text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[#E08A4A]">
                    {r.case_id} • sim={r.similarity}
                  </span>
                  <SeverityBadge value={r.severity} />
                </div>
                <div className="text-slate-200">{r.input_indicators}</div>
                <div className="text-[#22C55E]">Action: {r.recommended_action}</div>
              </div>
            ))}
          </div>
        )}
      </GlassPanel>
    </div>
  );
}
