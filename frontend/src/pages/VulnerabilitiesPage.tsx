import React, { useEffect, useState } from 'react';
import { Search, ShieldAlert } from 'lucide-react';
import { api } from '../services/api';
import { DecryptedText } from '../components/reactbits/DecryptedText';
import { SpotlightCard } from '../components/reactbits/SpotlightCard';

interface CveItem {
  cve_id: string;
  cvss_score: number;
  severity: string;
  description: string;
  affected_software?: string;
  remediation: string;
}

interface CveResponse {
  source: string;
  query: string;
  count: number;
  results: CveItem[];
}

export function VulnerabilitiesPage() {
  const [query, setQuery] = useState('OpenSSH');
  const [data, setData] = useState<CveResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const search = async (qStr: string) => {
    setError('');
    setLoading(true);
    try {
      const res = await api.get<CveResponse>(
        `/vulnerabilities/search?q=${encodeURIComponent(qStr)}&limit=10`
      );
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'CVE lookup failed');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    search('OpenSSH');
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    search(query);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">
          <DecryptedText text="VULNERABILITY INTELLIGENCE" />
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Search CVE records, CVSS severity ratings, affected software, and patch guidance.
        </p>
      </div>

      <SpotlightCard className="p-6">
        <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search CVE ID or software (e.g., CVE-2024-3094, OpenSSH, Log4j)"
            className="flex-1 rounded-lg border border-slate-800 bg-slate-950/80 px-4 py-2.5 font-mono text-sm text-white outline-none focus:border-cyan-500"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-cyan-500 px-6 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:opacity-50"
          >
            <Search className="h-4 w-4" />
            {loading ? 'Searching...' : 'Search CVEs'}
          </button>
        </form>
        {error && (
          <div className="mt-3 rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300">
            {error}
          </div>
        )}
      </SpotlightCard>

      {data && (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs font-mono text-slate-400">
            <span>Results: {data.count}</span>
            <span>Source: {data.source === 'nvd_live' ? 'NVD Live API v2' : 'Local Curated Fallback'}</span>
          </div>
          {data.results.map((cve) => (
            <SpotlightCard key={cve.cve_id} className="p-5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-mono text-base font-semibold text-cyan-300">
                  <ShieldAlert className="h-4 w-4 text-rose-400" />
                  {cve.cve_id}
                </div>
                <span className="rounded-full bg-rose-500/15 px-3 py-0.5 font-mono text-xs uppercase text-rose-300 border border-rose-500/30">
                  CVSS {cve.cvss_score} • {cve.severity}
                </span>
              </div>
              <p className="text-sm text-slate-300">{cve.description}</p>
              <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3 text-xs text-emerald-300">
                <span className="font-mono uppercase text-slate-400">Remediation: </span>
                {cve.remediation}
              </div>
            </SpotlightCard>
          ))}
        </div>
      )}
    </div>
  );
}
