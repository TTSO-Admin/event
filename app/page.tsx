// app/page.tsx
import Link from 'next/link';
import { MODULES } from '@/lib/modules';

export default function HomePage() {
  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-slate-200 bg-white px-6 py-8 text-center shadow-sm">
        <h1 className="text-base font-semibold tracking-wide text-brand-800 sm:text-lg">
          特別活動安排
        </h1>
        <p className="mt-1 text-[12px] text-slate-500">Special Event Arrangement</p>
        <p className="mx-auto mt-4 max-w-lg text-[12px] leading-relaxed text-slate-400">
          請選擇所需服務模組
          <br />
          Please select a service module below
        </p>
      </section>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {MODULES.map((m) => (
          <Link
            key={m.key}
            href={`/m/${m.slug}`}
            className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-md"
          >
            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700 transition group-hover:bg-brand-100">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-5 w-5"
              >
                <path d={m.icon} />
              </svg>
            </div>
            <h2 className="text-sm font-semibold text-slate-800">{m.titleZh}</h2>
            <p className="text-[11px] text-slate-400">{m.titleEn}</p>
            <p className="mt-2 text-[12px] leading-relaxed text-slate-500">{m.descZh}</p>
            <p className="text-[11px] leading-relaxed text-slate-400">{m.descEn}</p>
          </Link>
        ))}
      </section>
    </div>
  );
}