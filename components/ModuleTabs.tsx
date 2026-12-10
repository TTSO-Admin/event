// components/ModuleTabs.tsx
import Link from 'next/link';
import { MODULES } from '@/lib/modules';
import { cn } from '@/lib/cn';

export default function ModuleTabs({ current }: { current: string }) {
  return (
    <nav className="flex flex-wrap gap-2">
      {MODULES.map((m) => (
        <Link
          key={m.key}
          href={`/m/${m.slug}`}
          className={cn(
            'rounded-full px-3 py-1.5 text-[11px] transition',
            m.key === current
              ? 'bg-brand-700 text-white shadow-sm'
              : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'
          )}
        >
          {m.titleZh}{' '}
          <span className={m.key === current ? 'text-white/60' : 'text-slate-400'}>{m.titleEn}</span>
        </Link>
      ))}
    </nav>
  );
}