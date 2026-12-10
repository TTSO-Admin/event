// components/AdminPanel.tsx
'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { ModuleDef } from '@/lib/modules';
import { STATUS_OPTIONS } from '@/lib/modules';
import type { BookingRecord } from '@/lib/bookings';
import StatusBadge from './StatusBadge';

export default function AdminPanel({
  mod,
  records,
}: {
  mod: ModuleDef;
  records: BookingRecord[];
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<number | null>(null);
  const [filter, setFilter] = useState<string>('all');

  const shown = filter === 'all' ? records : records.filter((r) => r.status === filter);

  async function updateStatus(rowNumber: number, status: string) {
    setBusy(rowNumber);
    try {
      await fetch('/api/booking', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ moduleKey: mod.key, rowNumber, status }),
      });
      router.refresh();
    } finally {
      setBusy(null);
    }
  }

  async function exitAdmin() {
    await fetch(`/api/admin/login?moduleKey=${mod.key}`, { method: 'DELETE' });
    router.refresh();
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {[{ value: 'all', labelZh: '全部', labelEn: 'All' }, ...STATUS_OPTIONS].map((s) => (
            <button
              key={s.value}
              onClick={() => setFilter(s.value)}
              className={`rounded-full px-3 py-1.5 text-[11px] transition ${
                filter === s.value
                  ? 'bg-brand-700 text-white'
                  : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'
              }`}
            >
              {s.labelZh} <span className="opacity-60">{s.labelEn}</span>
            </button>
          ))}
        </div>
        <button
          onClick={exitAdmin}
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-[11px] text-slate-600 transition hover:bg-slate-50"
        >
          退出管理員 Exit Admin
        </button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="text-[13px] font-semibold text-slate-700">
            管理員檢視 <span className="ml-1 font-normal text-slate-400">Administrator View</span>
          </h2>
          <p className="mt-0.5 text-[11px] text-slate-400">
            共 {shown.length} 項紀錄 · {shown.length} record(s)
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/60 text-left text-[11px] uppercase tracking-wide text-slate-400">
                <th className="px-4 py-2.5 font-medium">提交時間 Submitted</th>
                <th className="px-4 py-2.5 font-medium">提交人 Submitted By</th>
                {mod.fields.map((f) => (
                  <th key={f.key} className="whitespace-nowrap px-4 py-2.5 font-medium">
                    {f.labelZh} <span className="normal-case text-slate-300">{f.labelEn}</span>
                  </th>
                ))}
                <th className="px-4 py-2.5 font-medium">狀態 Status</th>
                <th className="px-4 py-2.5 font-medium">操作 Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {shown.length === 0 && (
                <tr>
                  <td colSpan={mod.fields.length + 4} className="px-5 py-10 text-center text-slate-400">
                    暫無紀錄 <span className="text-[11px]">No records</span>
                  </td>
                </tr>
              )}
              {shown.map((r) => (
                <tr key={r.rowNumber} className="align-top hover:bg-slate-50/60">
                  <td className="whitespace-nowrap px-4 py-3 text-[12px] text-slate-500">
                    {r.createdAt ? new Date(r.createdAt).toLocaleString('zh-HK') : '—'}
                  </td>
                  <td className="px-4 py-3 text-[12px] text-slate-600">
                    <div>{r.name || '—'}</div>
                    <div className="text-[11px] text-slate-400">{r.email}</div>
                  </td>
                  {mod.fields.map((f) => (
                    <td key={f.key} className="px-4 py-3 text-slate-700">
                      {r.data[f.key] || '—'}
                    </td>
                  ))}
                  <td className="px-4 py-3">
                    <StatusBadge status={r.status} />
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1.5">
                      {STATUS_OPTIONS.filter((s) => s.value !== r.status).map((s) => (
                        <button
                          key={s.value}
                          disabled={busy === r.rowNumber}
                          onClick={() => updateStatus(r.rowNumber, s.value)}
                          className="rounded-md border border-slate-200 px-2 py-1 text-[11px] text-slate-600 transition hover:bg-slate-100 disabled:opacity-40"
                        >
                          {s.labelZh} <span className="text-slate-400">{s.labelEn}</span>
                        </button>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}