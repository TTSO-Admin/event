// components/StatusBadge.tsx
import { STATUS_OPTIONS } from '@/lib/modules';

const STYLES: Record<string, string> = {
  pending: 'bg-amber-50 text-amber-700 ring-amber-200',
  approved: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  rejected: 'bg-rose-50 text-rose-700 ring-rose-200',
  completed: 'bg-slate-100 text-slate-600 ring-slate-200',
};

export default function StatusBadge({ status }: { status: string }) {
  const opt = STATUS_OPTIONS.find((s) => s.value === status) ?? STATUS_OPTIONS[0];
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] ring-1 ring-inset ${
        STYLES[status] ?? STYLES.pending
      }`}
    >
      {opt.labelZh}
      <span className="ml-1 opacity-60">{opt.labelEn}</span>
    </span>
  );
}