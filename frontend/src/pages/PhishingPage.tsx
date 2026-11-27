import React, { useState } from 'react';
import { MailWarning, ShieldAlert, Sparkles } from 'lucide-react';
import { api } from '../services/api';
import { DecryptedText } from '../components/reactbits/DecryptedText';
import { SpotlightCard } from '../components/reactbits/SpotlightCard';

const SAMPLE_EMAIL = `From: Security Team <alert@micros0ft-support.example>
Reply-To: verify-urgent@attacker-relay.example
Return-Path: <bounce@attacker-relay.example>
Subject: URGENT ACTION: Verify your account within 24 hours
Authentication-Results: spf=fail; dkim=none; dmarc=fail

Dear user,
We detected an unauthorized login. Verify your account immediately at:
http://198.51.100.42/login/verify or https://bit.ly/reset-sec
`;

interface PhishingResult {
  scan_id: number;
  target: string;
  risk_score: number;
  severity: string;
  summary: string;
  headers: Record<string, string>;
  authentication: {
    spf_header: string;
    dkim_header: string;
    dmarc_header: string;
    dns_spf_records: string[];
    dns_dmarc_records: string[];
  };
  suspicious_urls: Array<{ url: string; host: string; reasons: string }>;
  indicators: Array<{ type: string; detail: string; severity: string }>;
  ai_analysis: string;
  ai_provider: string;
}

export function PhishingPage() {
  const [rawEmail, setRawEmail] = useState('');
  const [result, setResult] = useState<PhishingResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post<PhishingResult>('/phishing/analyze', { raw_email: rawEmail });
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Phishing analysis failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">
            <DecryptedText text="PHISHING & EMAIL ANALYSIS" />
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Inspect email headers, SPF/DKIM/DMARC alignment, suspicious URLs, and social engineering lures.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setRawEmail(SAMPLE_EMAIL)}
          className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-mono text-cyan-300 hover:border-cyan-500/50"
        >
          Load Sample Phishing Email
        </button>
      </div>

      <SpotlightCard className="p-6">
        <form onSubmit={handleAnalyze} className="space-y-4">
          <label className="block text-xs font-mono uppercase text-slate-400">
            Raw Email (Headers + Body)
          </label>
          <textarea
            rows={8}
            required
            value={rawEmail}
            onChange={(e) => setRawEmail(e.target.value)}
            placeholder="Paste raw email headers and body here..."
            className="w-full rounded-lg border border-slate-800 bg-slate-950/80 p-3 font-mono text-xs text-slate-200 outline-none focus:border-cyan-500"
          />
          {error && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300">
              {error}
            </div>
          )}
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:opacity-50"
          >
            <MailWarning className="h-4 w-4" />
            {loading ? 'Analyzing Email...' : 'Analyze Email'}
          </button>
        </form>
      </SpotlightCard>

      {result && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <SpotlightCard className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-white">Threat Verdict</h2>
              <span className="rounded-full bg-rose-500/15 px-3 py-1 font-mono text-xs uppercase text-rose-300 border border-rose-500/30">
                Risk {result.risk_score}/100 • {result.severity}
              </span>
            </div>
            <p className="text-sm text-slate-300">{result.summary}</p>

            <div className="grid grid-cols-3 gap-2 text-center font-mono text-xs">
              <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5">
                <div className="text-slate-400">SPF</div>
                <div className="mt-1 uppercase text-cyan-300">{result.authentication.spf_header}</div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5">
                <div className="text-slate-400">DKIM</div>
                <div className="mt-1 uppercase text-cyan-300">{result.authentication.dkim_header}</div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5">
                <div className="text-slate-400">DMARC</div>
                <div className="mt-1 uppercase text-cyan-300">{result.authentication.dmarc_header}</div>
              </div>
            </div>

            <div>
              <h3 className="mb-2 flex items-center gap-1.5 text-xs font-mono uppercase text-slate-400">
                <ShieldAlert className="h-3.5 w-3.5 text-amber-400" />
                Detected Indicators ({result.indicators.length})
              </h3>
              <ul className="space-y-2">
                {result.indicators.map((ind, idx) => (
                  <li key={idx} className="rounded-lg border border-slate-800 bg-slate-900/60 p-2.5 text-xs">
                    <span className="font-semibold text-amber-300">{ind.type}: </span>
                    <span className="text-slate-300">{ind.detail}</span>
                  </li>
                ))}
              </ul>
            </div>
          </SpotlightCard>

          <SpotlightCard className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-white">
                <Sparkles className="h-4 w-4 text-cyan-400" />
                AI Investigation Report
              </h2>
              <span className="font-mono text-[11px] uppercase text-cyan-400">
                Provider: {result.ai_provider}
              </span>
            </div>
            <pre className="whitespace-pre-wrap rounded-lg border border-slate-800 bg-slate-950/80 p-4 font-mono text-xs text-slate-300">
              {result.ai_analysis}
            </pre>
            {result.suspicious_urls.length > 0 && (
              <div>
                <h3 className="mb-2 text-xs font-mono uppercase text-rose-300">Suspicious URLs</h3>
                <div className="space-y-2">
                  {result.suspicious_urls.map((u, i) => (
                    <div key={i} className="rounded border border-rose-500/30 bg-rose-500/5 p-2 text-xs font-mono">
                      <div className="truncate text-rose-200">{u.url}</div>
                      <div className="text-slate-400">{u.reasons}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </SpotlightCard>
        </div>
      )}
    </div>
  );
}
