import { useEffect, useState } from 'react';
import { Download, FileText } from 'lucide-react';
import { api } from '../services/api';
import { DecryptedText } from '../components/reactbits/DecryptedText';
import { GlassPanel } from '../components/ui/GlassPanel';
import { ErrorState, LoadingState } from '../components/ui/StateDisplay';

interface ReportSummary {
  total_scans: number;
  total_investigations: number;
  scans_by_type: Record<string, number>;
  scans_by_severity: Record<string, number>;
}

export function ReportsPage() {
  const [summary, setSummary] = useState<ReportSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [downloading, setDownloading] = useState(false);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get<ReportSummary>('/reports/summary');
      setSummary(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load reports summary');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleDownloadPdf = async () => {
    setDownloading(true);
    setError('');
    try {
      const blob = await api.get<Blob>('/reports/export/pdf');
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'cyber-sentinel-x-report.pdf';
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'PDF export failed');
    } finally {
      setDownloading(false);
    }
  };

  const handleDownloadJson = () => {
    if (!summary) return;
    const blob = new Blob([JSON.stringify(summary, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'cyber-sentinel-x-analytics.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">
            <DecryptedText text="REPORTS & ANALYTICS" />
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Generate executive PDF assessment reports and export historical security telemetry.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleDownloadPdf}
            disabled={downloading}
            className="inline-flex items-center gap-2 rounded-lg bg-[#E08A4A] px-4 py-2 text-xs font-semibold text-[#0A0A0C] hover:bg-[#F0A36B] disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            {downloading ? 'Generating PDF...' : 'Export PDF Report'}
          </button>
          <button
            onClick={handleDownloadJson}
            disabled={!summary}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-[#111113] px-4 py-2 text-xs font-medium text-slate-200 hover:border-[#E08A4A]/50 disabled:opacity-50"
          >
            <FileText className="h-4 w-4" />
            Export JSON
          </button>
        </div>
      </div>

      {loading && <LoadingState message="Compiling analytics..." />}
      {error && <ErrorState message={error} onRetry={load} />}

      {!loading && summary && (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <GlassPanel className="p-6 space-y-2">
            <div className="font-mono text-xs uppercase text-slate-400">Assessment Volume</div>
            <div className="font-display text-3xl font-bold text-white">{summary.total_scans}</div>
            <div className="text-xs text-slate-400">
              Investigations logged: {summary.total_investigations}
            </div>
          </GlassPanel>
          <GlassPanel className="p-6 space-y-2">
            <div className="font-mono text-xs uppercase text-slate-400">By Module</div>
            <div className="flex flex-wrap gap-2 pt-1">
              {Object.keys(summary.scans_by_type).length === 0 ? (
                <span className="text-xs text-slate-500">No scans recorded yet.</span>
              ) : (
                Object.entries(summary.scans_by_type).map(([k, v]) => (
                  <span
                    key={k}
                    className="rounded-lg border border-slate-800 bg-[#0A0A0C] px-3 py-1 font-mono text-xs text-[#E08A4A]"
                  >
                    {k.toUpperCase()}: {v}
                  </span>
                ))
              )}
            </div>
          </GlassPanel>
        </div>
      )}
    </div>
  );
}
