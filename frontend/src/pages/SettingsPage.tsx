import { useEffect, useState } from 'react';
import { CheckCircle2, Settings as SettingsIcon } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { DecryptedText } from '../components/reactbits/DecryptedText';
import { GlassPanel } from '../components/ui/GlassPanel';
import { ErrorState, LoadingState } from '../components/ui/StateDisplay';

interface IntegrationStatus {
  app_name: string;
  environment: string;
  database_engine: string;
  ai: {
    configured_mode: string;
    active_provider: string;
  };
  threat_intel: Record<string, boolean>;
}

interface AuditEntry {
  id: number;
  actor: string;
  action: string;
  resource_type: string;
  details: string;
  created_at: string;
}

export function SettingsPage() {
  const { user } = useAuth();
  const [status, setStatus] = useState<IntegrationStatus | null>(null);
  const [logs, setLogs] = useState<AuditEntry[]>([]);
  const [auditNotice, setAuditNotice] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    setAuditNotice('');
    try {
      const s = await api.get<IntegrationStatus>('/settings/status');
      setStatus(s);
      if (user?.role === 'admin') {
        try {
          const l = await api.get<AuditEntry[]>('/settings/audit-logs?limit=25');
          setLogs(l);
        } catch (auditErr) {
          setLogs([]);
          setAuditNotice(
            auditErr instanceof Error ? auditErr.message : 'Unable to load security audit logs'
          );
        }
      } else {
        setLogs([]);
        setAuditNotice('Administrator privileges required to view full audit logs.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load platform settings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [user?.role]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">
          <DecryptedText text="PLATFORM SETTINGS & AUDIT" />
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Environment-driven AI providers, threat intelligence integrations, and immutable audit trail.
        </p>
      </div>

      {loading && <LoadingState message="Loading configuration & audit trail..." />}
      {error && <ErrorState message={error} onRetry={load} />}

      {!loading && !error && status && (
        <>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <GlassPanel className="p-6 space-y-3">
              <div className="flex items-center gap-2 font-display text-base font-semibold text-white">
                <SettingsIcon className="h-4 w-4 text-[#00D4FF]" />
                Core & AI Configuration
              </div>
              <div className="space-y-1.5 font-mono text-xs text-slate-300">
                <div>Environment: <span className="text-[#00D4FF]">{status.environment}</span></div>
                <div>Database Engine: <span className="text-[#00D4FF]">{status.database_engine}</span></div>
                <div>AI Mode: <span className="text-[#00D4FF]">{status.ai.configured_mode}</span></div>
                <div>Active AI Provider: <span className="text-[#22C55E]">{status.ai.active_provider}</span></div>
              </div>
            </GlassPanel>

            <GlassPanel className="p-6 space-y-3">
              <div className="font-display text-base font-semibold text-white">
                Threat Intelligence Modules
              </div>
              <div className="space-y-2 font-mono text-xs">
                {Object.entries(status.threat_intel).map(([key, enabled]) => (
                  <div key={key} className="flex items-center justify-between">
                    <span className="text-slate-300">{key}</span>
                    <span className={enabled ? 'flex items-center gap-1 text-[#22C55E]' : 'text-slate-500'}>
                      {enabled && <CheckCircle2 className="h-3.5 w-3.5" />}
                      {enabled ? 'ACTIVE' : 'OPTIONAL / UNSET'}
                    </span>
                  </div>
                ))}
              </div>
            </GlassPanel>
          </div>

          <GlassPanel className="p-6">
            <h2 className="mb-3 font-display text-base font-semibold text-white">
              Security Audit Log
            </h2>
            {auditNotice ? (
              <p className="font-mono text-xs text-slate-400">{auditNotice}</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-800 font-mono text-slate-400">
                      <th className="pb-2 pr-3">Actor</th>
                      <th className="pb-2 pr-3">Action</th>
                      <th className="pb-2 pr-3">Resource</th>
                      <th className="pb-2">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 font-mono">
                    {logs.map((l) => (
                      <tr key={l.id}>
                        <td className="py-2 pr-3 text-[#00D4FF]">{l.actor}</td>
                        <td className="py-2 pr-3 text-slate-200">{l.action}</td>
                        <td className="py-2 pr-3 text-slate-400">{l.resource_type}</td>
                        <td className="py-2 text-slate-400">{l.details}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </GlassPanel>
        </>
      )}
    </div>
  );
}
