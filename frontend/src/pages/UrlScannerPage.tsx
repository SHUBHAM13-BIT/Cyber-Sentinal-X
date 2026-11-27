import React, { useState } from 'react';
import { Globe, Lock, ShieldCheck } from 'lucide-react';
import { api } from '../services/api';
import { DecryptedText } from '../components/reactbits/DecryptedText';
import { SpotlightCard } from '../components/reactbits/SpotlightCard';

interface UrlScanResult {
  scan_id: number;
  target: string;
  hostname: string;
  risk_score: number;
  severity: string;
  http_status: number | null;
  dns: Record<string, string[]>;
  ssl: {
    valid: boolean;
    tls_version?: string;
    subject_cn?: string;
    issuer_o?: string;
    days_remaining?: number;
    error?: string;
  };
  redirect_chain: Array<{ url: string; status_code: number }>;
  security_headers: {
    present: Record<string, string>;
    missing: string[];
  };
  findings: string[];
  ai_analysis: string;
}

export function UrlScannerPage() {
  const [url, setUrl] = useState('https://example.com');
  const [authorized, setAuthorized] = useState(true);
  const [result, setResult] = useState<UrlScanResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleScan = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post<UrlScanResult>('/url/scan', { url, authorized });
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'URL scan failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">
          <DecryptedText text="URL & WEBSITE SECURITY SCANNER" />
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Non-destructive DNS, SSL/TLS certificate, redirect chain, and HTTP security header inspection.
        </p>
      </div>

      <SpotlightCard className="p-6">
        <form onSubmit={handleScan} className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              type="text"
              required
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://example.com"
              className="flex-1 rounded-lg border border-slate-800 bg-slate-950/80 px-4 py-2.5 font-mono text-sm text-white outline-none focus:border-cyan-500"
            />
            <button
              type="submit"
              disabled={loading || !authorized}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-cyan-500 px-6 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:opacity-50"
            >
              <Globe className="h-4 w-4" />
              {loading ? 'Scanning...' : 'Scan Target'}
            </button>
          </div>
          <label className="flex items-center gap-2 text-xs text-slate-400">
            <input
              type="checkbox"
              checked={authorized}
              onChange={(e) => setAuthorized(e.target.checked)}
              className="rounded border-slate-700 bg-slate-900"
            />
            I confirm this target is authorized for non-destructive passive/HTTP inspection.
          </label>
          {error && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300">
              {error}
            </div>
          )}
        </form>
      </SpotlightCard>

      {result && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <SpotlightCard className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-white">{result.hostname}</h2>
              <span className="rounded-full bg-cyan-500/15 px-3 py-1 font-mono text-xs uppercase text-cyan-300 border border-cyan-500/30">
                Risk {result.risk_score}/100 • {result.severity}
              </span>
            </div>

            <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-4 space-y-2 text-xs">
              <div className="flex items-center gap-2 font-mono text-cyan-300">
                <Lock className="h-4 w-4" />
                SSL / TLS Certificate
              </div>
              {result.ssl.valid ? (
                <div className="grid grid-cols-2 gap-2 text-slate-300">
                  <div>Version: <span className="text-white">{result.ssl.tls_version}</span></div>
                  <div>Expires in: <span className="text-white">{result.ssl.days_remaining} days</span></div>
                  <div>Subject: <span className="text-white">{result.ssl.subject_cn}</span></div>
                  <div>Issuer: <span className="text-white">{result.ssl.issuer_o}</span></div>
                </div>
              ) : (
                <div className="text-rose-300">{result.ssl.error || 'TLS unavailable'}</div>
              )}
            </div>

            <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-4 space-y-2 text-xs">
              <div className="font-mono text-cyan-300">DNS Records</div>
              <div className="space-y-1 font-mono text-slate-300">
                <div>A: {result.dns.A?.join(', ') || 'None'}</div>
                <div>NS: {result.dns.NS?.slice(0, 2).join(', ') || 'None'}</div>
                <div>MX: {result.dns.MX?.slice(0, 2).join(', ') || 'None'}</div>
              </div>
            </div>
          </SpotlightCard>

          <SpotlightCard className="p-6 space-y-4">
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-white">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              Security Headers & Findings
            </h2>
            <div className="space-y-2 text-xs">
              <div className="font-mono text-emerald-300">
                Present ({Object.keys(result.security_headers.present).length})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {Object.keys(result.security_headers.present).map((h) => (
                  <span key={h} className="rounded bg-emerald-500/15 px-2 py-0.5 font-mono text-emerald-300">
                    {h}
                  </span>
                ))}
              </div>
              <div className="pt-2 font-mono text-amber-300">
                Missing ({result.security_headers.missing.length})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {result.security_headers.missing.map((h) => (
                  <span key={h} className="rounded bg-amber-500/15 px-2 py-0.5 font-mono text-amber-300">
                    {h}
                  </span>
                ))}
              </div>
            </div>

            {result.findings.length > 0 && (
              <ul className="space-y-1.5 text-xs text-slate-300">
                {result.findings.map((f, i) => (
                  <li key={i} className="rounded border border-slate-800 bg-slate-900/60 p-2">
                    • {f}
                  </li>
                ))}
              </ul>
            )}
          </SpotlightCard>
        </div>
      )}
    </div>
  );
}
