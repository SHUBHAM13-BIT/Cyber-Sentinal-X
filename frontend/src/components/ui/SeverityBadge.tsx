interface SeverityBadgeProps {
  value: string;
}

const STYLES: Record<string, string> = {
  critical: 'bg-[#EF4444]/15 text-[#EF4444] border-[#EF4444]/40',
  high: 'bg-[#F59E0B]/15 text-[#F59E0B] border-[#F59E0B]/40',
  medium: 'bg-[#8B5CF6]/15 text-[#A78BFA] border-[#8B5CF6]/40',
  low: 'bg-[#00D4FF]/15 text-[#00D4FF] border-[#00D4FF]/40',
  open: 'bg-[#EF4444]/15 text-[#EF4444] border-[#EF4444]/40',
  in_progress: 'bg-[#4263EB]/20 text-[#60A5FA] border-[#4263EB]/40',
  contained: 'bg-[#F59E0B]/15 text-[#F59E0B] border-[#F59E0B]/40',
  closed: 'bg-[#22C55E]/15 text-[#22C55E] border-[#22C55E]/40',
  resolved: 'bg-[#22C55E]/15 text-[#22C55E] border-[#22C55E]/40',
};

export function SeverityBadge({ value }: SeverityBadgeProps) {
  const key = (value || 'low').toLowerCase();
  const cls = STYLES[key] || 'bg-slate-800 text-slate-300 border-slate-700';

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider ${cls}`}
    >
      {value.replace('_', ' ')}
    </span>
  );
}
