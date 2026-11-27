import React, { useEffect, useState } from 'react';
import { FolderKanban, Plus } from 'lucide-react';
import { api } from '../services/api';
import type { Investigation, Severity } from '../types';
import { DecryptedText } from '../components/reactbits/DecryptedText';
import { SpotlightCard } from '../components/reactbits/SpotlightCard';

export function InvestigationsPage() {
  const [items, setItems] = useState<Investigation[]>([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [severity, setSeverity] = useState<Severity>('high');
  const [noteById, setNoteById] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get<Investigation[]>('/investigations');
      setItems(res);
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
    await api.post('/investigations', { title, description, severity });
    setTitle('');
    setDescription('');
    await load();
  };

  const handleStatusChange = async (id: number, status: Investigation['status']) => {
    await api.patch(`/investigations/${id}`, { status });
    await load();
  };

  const handleAddNote = async (id: number) => {
    const text = (noteById[id] || '').trim();
    if (!text) return;
    await api.post(`/investigations/${id}/events`, {
      event_type: 'finding',
      description: text,
    });
    setNoteById((prev) => ({ ...prev, [id]: '' }));
    await load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">
          <DecryptedText text="INVESTIGATIONS & INCIDENTS" />
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Track security incidents, assign severity, log evidence timelines, and manage containment.
        </p>
      </div>

      <SpotlightCard className="p-6">
        <form onSubmit={handleCreate} className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Incident title (e.g., Suspicious Phishing Campaign)"
            className="sm:col-span-2 rounded-lg border border-slate-800 bg-slate-950/80 px-3 py-2 text-sm text-white outline-none focus:border-cyan-500"
          />
          <select
            value={severity}
            onChange={(e) => setSeverity(e.target.value as Severity)}
            className="rounded-lg border border-slate-800 bg-slate-950/80 px-3 py-2 text-sm text-white outline-none"
          >
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="critical">Critical</option>
          </select>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-cyan-400"
          >
            <Plus className="h-4 w-4" />
            Create Case
          </button>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Initial incident summary or scope..."
            className="sm:col-span-4 rounded-lg border border-slate-800 bg-slate-950/80 px-3 py-2 text-xs text-slate-200 outline-none focus:border-cyan-500"
          />
        </form>
      </SpotlightCard>

      {loading ? (
        <div className="font-mono text-xs text-cyan-400">Loading investigations...</div>
      ) : items.length === 0 ? (
        <SpotlightCard className="p-8 text-center text-sm text-slate-500">
          No investigations yet. Create one above to track an incident.
        </SpotlightCard>
      ) : (
        <div className="space-y-4">
          {items.map((inv) => (
            <SpotlightCard key={inv.id} className="p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <FolderKanban className="h-4 w-4 text-cyan-400" />
                  <h2 className="font-display text-lg font-semibold text-white">
                    #{inv.id} {inv.title}
                  </h2>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-rose-500/15 px-2.5 py-0.5 font-mono text-xs uppercase text-rose-300">
                    {inv.severity}
                  </span>
                  <select
                    value={inv.status}
                    onChange={(e) =>
                      handleStatusChange(inv.id, e.target.value as Investigation['status'])
                    }
                    className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 font-mono text-xs text-cyan-300"
                  >
                    <option value="open">OPEN</option>
                    <option value="in_progress">IN PROGRESS</option>
                    <option value="contained">CONTAINED</option>
                    <option value="closed">CLOSED</option>
                  </select>
                </div>
              </div>

              {inv.description && <p className="text-xs text-slate-300">{inv.description}</p>}

              <div className="space-y-1.5 border-l border-slate-800 pl-3">
                {inv.events.map((ev) => (
                  <div key={ev.id} className="text-xs">
                    <span className="font-mono uppercase text-cyan-400">[{ev.event_type}] </span>
                    <span className="text-slate-300">{ev.description}</span>
                    <span className="ml-2 font-mono text-[10px] text-slate-500">by {ev.actor}</span>
                  </div>
                ))}
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={noteById[inv.id] || ''}
                  onChange={(e) => setNoteById((p) => ({ ...p, [inv.id]: e.target.value }))}
                  placeholder="Append timeline finding or evidence note..."
                  className="flex-1 rounded-lg border border-slate-800 bg-slate-950/80 px-3 py-1.5 text-xs text-white outline-none focus:border-cyan-500"
                />
                <button
                  type="button"
                  onClick={() => handleAddNote(inv.id)}
                  className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-cyan-300 hover:border-cyan-500/50"
                >
                  Add Event
                </button>
              </div>
            </SpotlightCard>
          ))}
        </div>
      )}
    </div>
  );
}
