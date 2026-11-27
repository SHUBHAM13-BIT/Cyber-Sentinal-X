import React, { useEffect, useState } from 'react';
import { AlertOctagon, Plus } from 'lucide-react';
import { api } from '../services/api';
import type { Severity } from '../types';
import { DecryptedText } from '../components/reactbits/DecryptedText';
import { GlassPanel } from '../components/ui/GlassPanel';
import { SeverityBadge } from '../components/ui/SeverityBadge';
import { EmptyState, ErrorState, LoadingState } from '../components/ui/StateDisplay';

interface Incident {
  id: number;
  title: string;
  category: string;
  severity: Severity;
  status: 'open' | 'in_progress' | 'contained' | 'resolved';
  affected_asset: string;
  containment_notes: string;
  assigned_to: string;
  created_by: string;
  updated_at: string;
}

export function IncidentsPage() {
  const [items, setItems] = useState<Incident[]>([]);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('phishing');
  const [severity, setSeverity] = useState<Severity>('high');
  const [affectedAsset, setAffectedAsset] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get<Incident[]>('/incidents');
      setItems(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load incidents');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await api.post('/incidents', {
      title,
      category,
      severity,
      affected_asset: affectedAsset,
    });
    setTitle('');
    setAffectedAsset('');
    await load();
  };

  const handleStatusChange = async (id: number, status: Incident['status']) => {
    await api.patch(`/incidents/${id}`, { status });
    await load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">
          <DecryptedText text="INCIDENT MANAGEMENT" />
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Coordinate active security incidents, affected assets, and containment workflows.
        </p>
      </div>

      <GlassPanel className="p-6">
        <form onSubmit={handleCreate} className="grid grid-cols-1 gap-3 sm:grid-cols-5">
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Incident title (e.g., Compromised Mail Relay)"
            className="sm:col-span-2 rounded-lg border border-slate-800 bg-[#070B14] px-3 py-2 text-sm text-white outline-none focus:border-[#00D4FF]"
          />
          <input
            type="text"
            value={affectedAsset}
            onChange={(e) => setAffectedAsset(e.target.value)}
            placeholder="Affected asset (e.g., mail-gw-01)"
            className="rounded-lg border border-slate-800 bg-[#070B14] px-3 py-2 text-sm text-white outline-none focus:border-[#00D4FF]"
          />
          <select
            value={severity}
            onChange={(e) => setSeverity(e.target.value as Severity)}
            className="rounded-lg border border-slate-800 bg-[#070B14] px-3 py-2 text-sm text-white outline-none"
          >
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="critical">Critical</option>
          </select>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#00D4FF] px-4 py-2 text-sm font-semibold text-[#070B14] hover:bg-[#38BDF8]"
          >
            <Plus className="h-4 w-4" />
            Log Incident
          </button>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-lg border border-slate-800 bg-[#070B14] px-3 py-1.5 text-xs text-slate-300 outline-none"
          >
            <option value="phishing">Category: Phishing</option>
            <option value="intrusion">Category: Intrusion</option>
            <option value="malware">Category: Malware</option>
            <option value="vulnerability">Category: Vulnerability</option>
          </select>
        </form>
      </GlassPanel>

      {loading && <LoadingState message="Loading incident queue..." />}
      {error && <ErrorState message={error} onRetry={load} />}
      {!loading && !error && items.length === 0 && (
        <EmptyState
          title="No Active Incidents"
          description="No security incidents have been logged yet. Use the form above to declare an incident."
        />
      )}

      {!loading && !error && items.length > 0 && (
        <div className="space-y-3">
          {items.map((inc) => (
            <GlassPanel key={inc.id} className="p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <AlertOctagon className="h-4 w-4 text-[#EF4444]" />
                  <div>
                    <div className="font-display text-base font-semibold text-white">
                      INC-{inc.id}: {inc.title}
                    </div>
                    <div className="font-mono text-[11px] text-slate-400">
                      Category: {inc.category} • Asset: {inc.affected_asset || 'Unspecified'}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <SeverityBadge value={inc.severity} />
                  <select
                    value={inc.status}
                    onChange={(e) =>
                      handleStatusChange(inc.id, e.target.value as Incident['status'])
                    }
                    className="rounded-lg border border-slate-700 bg-[#070B14] px-2.5 py-1 font-mono text-xs text-[#00D4FF]"
                  >
                    <option value="open">OPEN</option>
                    <option value="in_progress">IN PROGRESS</option>
                    <option value="contained">CONTAINED</option>
                    <option value="resolved">RESOLVED</option>
                  </select>
                </div>
              </div>
            </GlassPanel>
          ))}
        </div>
      )}
    </div>
  );
}
