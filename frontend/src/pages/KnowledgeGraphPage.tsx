import React, { useEffect, useState } from 'react';
import { Network, Search } from 'lucide-react';
import { api } from '../services/api';
import { DecryptedText } from '../components/reactbits/DecryptedText';
import { GlassPanel } from '../components/ui/GlassPanel';
import { SeverityBadge } from '../components/ui/SeverityBadge';

interface GraphData {
  total_nodes: number;
  total_edges: number;
  nodes: Array<{ id: string; label: string; type: string; severity: string; meta: string }>;
  edges: Array<{ source: string; target: string; relation: string }>;
}

export function KnowledgeGraphPage() {
  const [search, setSearch] = useState('');
  const [data, setData] = useState<GraphData | null>(null);

  const load = async (q = '') => {
    const param = q ? `?search=${encodeURIComponent(q)}` : '';
    const res = await api.get<GraphData>(`/brain/graph${param}`);
    setData(res);
  };

  useEffect(() => {
    load();
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    load(search);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">
          <DecryptedText text="SECURITY KNOWLEDGE GRAPH" />
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Entity-relationship explorer linking Scans, Incidents, Investigations, Cases, and MITRE ATT&CK.
        </p>
      </div>

      <GlassPanel className="p-5">
        <form onSubmit={handleSearch} className="flex gap-3">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter graph entities (e.g., T1566, phishing, Redis)..."
            className="flex-1 rounded-lg border border-slate-800 bg-[#070B14] px-4 py-2 font-mono text-xs text-white outline-none focus:border-[#00D4FF]"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-lg bg-[#00D4FF] px-5 py-2 text-xs font-semibold text-[#070B14]"
          >
            <Search className="h-3.5 w-3.5" />
            Filter Graph
          </button>
        </form>
      </GlassPanel>

      {data && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <GlassPanel className="p-5 space-y-3">
            <div className="flex items-center gap-2 font-display text-base font-semibold text-white">
              <Network className="h-4 w-4 text-[#00D4FF]" />
              Entities ({data.total_nodes})
            </div>
            <div className="max-h-80 space-y-2 overflow-y-auto">
              {data.nodes.map((n) => (
                <div key={n.id} className="flex items-center justify-between rounded border border-slate-800 bg-[#070B14] p-2.5 text-xs">
                  <div>
                    <div className="font-mono text-[#00D4FF]">[{n.type.toUpperCase()}] {n.label}</div>
                    <div className="text-[11px] text-slate-400">{n.meta}</div>
                  </div>
                  <SeverityBadge value={n.severity} />
                </div>
              ))}
            </div>
          </GlassPanel>

          <GlassPanel className="p-5 space-y-3">
            <div className="font-display text-base font-semibold text-white">
              Relationships ({data.total_edges})
            </div>
            <div className="max-h-80 space-y-2 overflow-y-auto font-mono text-xs">
              {data.edges.map((e, i) => (
                <div key={i} className="rounded border border-slate-800 bg-[#070B14] p-2.5 text-slate-300">
                  {e.source} <span className="text-[#8B5CF6]">—[{e.relation}]→</span> {e.target}
                </div>
              ))}
            </div>
          </GlassPanel>
        </div>
      )}
    </div>
  );
}
