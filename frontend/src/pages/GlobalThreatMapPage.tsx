import { lazy, Suspense, useEffect, useState } from 'react';
import { api } from '../services/api';
import type { DashboardOverview } from '../types';
import { DecryptedText } from '../components/reactbits/DecryptedText';
import { ErrorState, LoadingState } from '../components/ui/StateDisplay';

const ThreatGlobe3D = lazy(() =>
  import('../components/three/ThreatGlobe3D').then((m) => ({ default: m.ThreatGlobe3D }))
);

export function GlobalThreatMapPage() {
  const [data, setData] = useState<DashboardOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get<DashboardOverview>('/dashboard/overview');
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load global threat map');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">
          <DecryptedText text="GLOBAL THREAT MAP" />
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Full-viewport interactive 3D Earth. Click markers or nodes to inspect vector telemetry.
        </p>
      </div>

      {loading && <LoadingState message="Rendering 3D Global Threat Map..." />}
      {error && <ErrorState message={error} onRetry={load} />}
      {!loading && !error && data && (
        <Suspense fallback={<LoadingState message="Initializing WebGL Globe..." />}>
          <ThreatGlobe3D arcs={data.globe_arcs} heightClass="h-[580px]" />
        </Suspense>
      )}
    </div>
  );
}
