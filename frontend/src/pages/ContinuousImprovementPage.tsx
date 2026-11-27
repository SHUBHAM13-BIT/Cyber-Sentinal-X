import { useEffect, useState } from 'react';
import { Wrench } from 'lucide-react';
import { api } from '../services/api';
import { DecryptedText } from '../components/reactbits/DecryptedText';
import { GlassPanel } from '../components/ui/GlassPanel';

interface ImprovementEntry {
  id: string;
  severity: string;
  agent: string;
  issue: string;
  root_cause: string;
  fix: string;
  status: string;
}

export function ContinuousImprovementPage() {
  const [entries, setEntries] = useState<ImprovementEntry[]>([]);

  useEffect(() => {
    api
      .get<{ entries: ImprovementEntry[] }>('/brain/improvements')
      .then((res) => setEntries(res.entries))
      .catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">
          <DecryptedText text="CONTINUOUS IMPROVEMENT ENGINE" />
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Autonomous error detection, root-cause analysis, and verified remediation log.
        </p>
      </div>

      <div className="space-y-3">
        {entries.map((e) => (
          <GlassPanel key={e.id} className="p-4 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-2 font-mono text-xs text-[#00D4FF]">
                <Wrench className="h-3.5 w-3.5" />
                {e.id} • {e.severity} • {e.agent}
              </span>
              <span className="font-mono text-[11px] text-[#22C55E]">{e.status}</span>
            </div>
            <div className="text-sm font-medium text-white">{e.issue}</div>
            <div className="text-xs text-slate-400">Root Cause: {e.root_cause}</div>
            <div className="text-xs text-[#22C55E]">Fix: {e.fix}</div>
          </GlassPanel>
        ))}
      </div>
    </div>
  );
}
