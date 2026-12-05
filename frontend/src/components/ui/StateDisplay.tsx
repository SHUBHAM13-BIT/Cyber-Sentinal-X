import { AlertTriangle, Loader2, RefreshCw, Shield } from 'lucide-react';
import { GlassPanel } from './GlassPanel';

export function LoadingState({ message = 'Loading intelligence telemetry...' }: { message?: string }) {
  return (
    <GlassPanel className="flex flex-col items-center justify-center gap-3 p-10 text-center">
      <Loader2 className="h-7 w-7 animate-spin text-[#E08A4A]" />
      <p className="font-mono text-xs uppercase tracking-wider text-[#A6A19D]">{message}</p>
    </GlassPanel>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <GlassPanel className="border-[#EF4444]/40 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 text-sm text-[#F87171]">
          <AlertTriangle className="h-5 w-5 shrink-0" />
          <span>{message}</span>
        </div>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-2 rounded-lg border border-[#EF4444]/40 bg-[#EF4444]/10 px-3 py-1.5 text-xs font-medium text-rose-200 hover:bg-[#EF4444]/20"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Retry
          </button>
        )}
      </div>
    </GlassPanel>
  );
}

export function EmptyState({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <GlassPanel className="flex flex-col items-center justify-center p-10 text-center">
      <Shield className="mb-3 h-8 w-8 text-[#C96A3A]/70" />
      <h3 className="font-display text-sm font-semibold text-[#F5F2EF]">{title}</h3>
      <p className="mt-1 max-w-md text-xs text-[#A6A19D]">{description}</p>
    </GlassPanel>
  );
}
