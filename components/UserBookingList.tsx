// components/UserBookingList.tsx
import type { ModuleDef } from '@/lib/modules';
import type { BookingRecord } from '@/lib/bookings';
import StatusBadge from './StatusBadge';

export default function UserBookingList({
  mod,
  records,
}: {
  mod: ModuleDef;
  records: BookingRecord[];
}) {
  const cols = mod.fields.slice(0, 4);

  return (
    <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-100 px-5 py-4">
        <h2 className="text-[13px] font-semibold text-slate-700">
          我的申請 <span className="ml-1 font-normal text-slate-400">My Requests</span>
        </h2>
        <p className="mt-0.5 text-[11px] text-slate-400">
          共 {records.length} 項紀錄 · {records.length} record(s)
        </p>
      </div>

      {records.length === 0 ? (
        <p className="px-5 py-10 text-center text-sm text-slate-400">
          暫無紀錄 <span className="text-[11px]">No records yet</span>
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-left text-[11px] uppercase tracking-wide text-slate-400">
                <th className="px-5 py-2.5 font-medium">提交時間 Submitted</th>
                {cols.map((f) => (
                  <th key={f.key} className="px-5 py-2.5 font-medium">
                    {f.labelZh} <span className="normal-case text-slate-300">{f.labelEn}</span>
                  </th>
                ))}
                <th className="px-5 py-2.5 font-medium">狀態 Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {records.map((r) => (
                <tr key={r.rowNumber} className="hover:bg-slate-50/60">
                  <td className="whitespace-nowrap px-5 py-3 text-[12px] text-slate-500">
                    {r.createdAt ? new Date(r.createdAt).toLocaleString('zh-HK') : '—'}
                  </td>
                  {cols.map((f) => (
                    <td key={f.key} className="px-5 py-3 text-slate-700">
                      {r.data[f.key] || '—'}
                    </td>
                  ))}
                  <td className="px-5 py-3">
                    <StatusBadge status={r.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}