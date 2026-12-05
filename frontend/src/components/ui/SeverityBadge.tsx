interface SeverityBadgeProps {
  value: string;
}

const STYLES: Record<string, string> = {
  critical: 'bg-[#EF4444]/15 text-[#F87171] border-[#EF4444]/40',
  high: 'bg-[#C96A3A]/20 text-[#F0A36B] border-[#C96A3A]/45',
  medium: 'bg-[#E08A4A]/15 text-[#E08A4A] border-[#E08A4A]/35',
  low: 'bg-white/[0.06] text-[#A6A19D] border-white/[0.12]',
  open: 'bg-[#EF4444]/15 text-[#F87171] border-[#EF4444]/40',
  in_progress: 'bg-[#C96A3A]/20 text-[#F0A36B] border-[#C96A3A]/45',
  contained: 'bg-[#E08A4A]/15 text-[#E08A4A] border-[#E08A4A]/40',
  closed: 'bg-[#22C55E]/15 text-[#4ADE80] border-[#22C55E]/35',
  resolved: 'bg-[#22C55E]/15 text-[#4ADE80] border-[#22C55E]/35',
};

export function SeverityBadge({ value }: SeverityBadgeProps) {
  const key = (value || 'low').toLowerCase();
  const cls = STYLES[key] || 'bg-[#1B1B1E] text-[#A6A19D] border-white/[0.08]';

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider ${cls}`}
    >
      {value.replace('_', ' ')}
    </span>
  );
}
