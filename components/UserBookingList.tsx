// components/UserBookingList.tsx
'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { ModuleDef } from '@/lib/modules';
import type { BookingRecord } from '@/lib/bookings';
import StatusBadge from './StatusBadge';

const VENUES = ['禮堂', '操場', '圖書館', '音樂室', '視藝室', '活動室', '會議室'];
const STUDENT_OPTIONS = ['全體學生', '1A班', '1B班', '2A班', '2B班', '家長義工隊', '校隊成員 / 個別獲選學生'];

export default function UserBookingList({
  mod,
  records,
}: {
  mod: ModuleDef;
  records: BookingRecord[];
}) {
  const router = useRouter();
  const [editing, setEditing] = useState<{
    record: BookingRecord;
    entry: any;
    groups: string[];
    tempGroup: string;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [editConflicts, setEditConflicts] = useState<any[] | null>(null);

  // 直接將 records 轉換為列，因為每一筆 record 就是一個時隙
  const rows = records.map(record => {
    let entry: any = {};
    try { entry = JSON.parse(record.data.entries); } catch {}
    
    let groups: string[] = [];
    try {
      const p = JSON.parse(record.data.studentGroups);
      if (Array.isArray(p)) groups = p;
    } catch { if (record.data.studentGroups) groups = [record.data.studentGroups]; }
    
    let displayAttendees = record.data.attendees || '-';
    if (displayAttendees.includes('student') && groups.length > 0) {
      displayAttendees = displayAttendees.replace('student', `學生(${groups.join(', ')})`);
    }

    return {
      record,
      dateStr: entry.date || record.data.date || '-',
      timeStr: entry.startTime ? `${entry.startTime} - ${entry.endTime}` : '-',
      venues: entry.venues?.join(', ') || record.data.venue || '-',
      eventName: record.data.eventName || '-',
      attendees: displayAttendees,
      status: record.status,
      remarks: record.data.remarks || '-',
      entry,
      groups
    };
  });

  rows.sort((a, b) => new Date(a.dateStr).getTime() - new Date(b.dateStr).getTime());

  const handleDelete = async (row: any) => {
    if (!confirm(`確定要刪除此時段 (${row.dateStr}) 的預約嗎？\n刪除後需要管理員重新批核。`)) return;
    setLoading(true);
    try {
      // 因為現在一行就是一個時隙，所以刪除就是改為 rejected，或者你可以請後端寫一個 DELETE API
      // 這裡我們用 PUT 把它的日期清空或傳一個特殊標記，最乾淨是直接刪掉那一行。
      // 為了不寫新的 DELETE API，我們直接把這行的 status 改成 rejected 並加上取消字眼
      const res = await fetch('/api/booking', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          moduleKey: mod.key, 
          rowNumber: row.record.rowNumber, 
          entry: { ...row.entry, date: 'DELETED' }, // 標記為刪除
          groups: [] 
        })
      });
      if (!res.ok) throw new Error();
      router.refresh();
    } catch { alert('刪除失敗 Delete failed'); } finally { setLoading(false); }
  };

  const openEdit = (row: any) => {
    setEditing({
      record: row.record,
      entry: JSON.parse(JSON.stringify(row.entry)),
      groups: [...row.groups],
      tempGroup: ''
    });
  };

  const doSaveEdit = async () => {
    if (!editing) return;
    setLoading(true);
    try {
      const res = await fetch('/api/booking', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          moduleKey: mod.key,
          rowNumber: editing.record.rowNumber,
          entry: editing.entry,
          groups: editing.groups
        })
      });

      if (!res.ok) throw new Error();
      setEditing(null);
      setEditConflicts(null); // 清除衝突狀態
      router.refresh();
    } catch { alert('更新失敗 Update failed'); } finally { setLoading(false); }
  };

  const handleSaveEdit = async () => {
    if (!editing) return;
    setLoading(true);
    try {
      // 先檢查衝突
      const res = await fetch('/api/check-conflict', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          newRecords: [{ entry: editing.entry, groups: editing.groups }],
          excludeRowNumber: editing.record.rowNumber // 告訴後端排除自己
        })
      });

      if (!res.ok) throw new Error();
      const data = await res.json();

      if (data.conflicts && data.conflicts.length > 0) {
        setEditConflicts(data.conflicts);
        setLoading(false);
        return; // 有衝突，先停下來不儲存
      }

      // 沒有衝突，直接儲存
      await doSaveEdit();
    } catch {
      alert('檢查衝突時出錯');
      setLoading(false);
    }
  };

  const toggleVenue = (v: string) => {
    if (!editing) return;
    const current = editing.entry.venues || [];
    const newVenues = current.includes(v) ? current.filter((x: string) => x !== v) : [...current, v];
    setEditing({ ...editing, entry: { ...editing.entry, venues: newVenues } });
  };

  const validRows = rows.filter(r => r.entry.date !== 'DELETED');

  return (
    <section className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
      <div className="border-b border-slate-100 px-5 py-4">
        <h2 className="text-[13px] font-semibold text-slate-700">我的申請 <span className="ml-1 font-normal text-slate-400">My Requests</span></h2>
      </div>

      {validRows.length === 0 ? (
        <p className="px-5 py-10 text-center text-sm text-slate-400">暫無紀錄 <span className="text-[11px]">No records yet</span></p>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/50 text-left text-[11px] uppercase tracking-wide text-slate-400">
                <th className="px-4 py-3 font-medium">提交時間</th>
                <th className="px-4 py-3 font-medium">活動名稱</th>
                <th className="px-4 py-3 font-medium">預約時段</th>
                <th className="px-4 py-3 font-medium">場地</th>
                <th className="px-4 py-3 font-medium">參加者</th>
                <th className="px-4 py-3 font-medium">狀態</th>
                <th className="px-4 py-3 font-medium">備註</th>
                <th className="px-4 py-3 text-right font-medium">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {validRows.map((row, idx) => (
                <tr key={idx} className="hover:bg-slate-50/60">
                  <td className="whitespace-nowrap px-4 py-3 text-[12px] text-slate-500">
                    {(() => {
                      const d = new Date(row.record.createdAt);
                      if (isNaN(d.getTime())) return '-';
                      const pad = (n: number) => String(n).padStart(2, '0');
                      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
                    })()}
                  </td>
                  <td className="px-4 py-3 text-slate-700 font-medium">{row.eventName}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-700"><span className="font-semibold text-brand-700">{row.dateStr}</span><br/><span className="text-[12px] text-slate-500">{row.timeStr}</span></td>
                  <td className="px-4 py-3 text-slate-600 text-[13px]">{row.venues}</td>
                  <td className="px-4 py-3 text-slate-600 text-[13px]">{row.attendees}</td>
                  <td className="px-4 py-3"><StatusBadge status={row.status} /></td>
                  <td className="px-4 py-3 text-slate-500 text-[12px] max-w-[150px] truncate" title={row.remarks}>{row.remarks}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-2 text-[12px]">
                      <button onClick={() => openEdit(row)} className="text-brand-600 hover:underline">編輯</button>
                      <button onClick={() => handleDelete(row)} className="text-rose-500 hover:underline">刪除</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* 編輯彈窗 */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <h2 className="text-lg font-bold text-slate-800 mb-2">編輯預約時段 Edit Booking</h2>
            <p className="text-sm text-rose-600 mb-4 bg-rose-50 p-2 rounded">⚠️ 修改後狀態將重設為「待處理」。</p>
            
            <div className="space-y-4">
              <div>
                <label className="text-[13px] font-medium text-slate-700 block mb-1">日期 Date</label>
                <input type="date" value={editing.entry.date} onChange={e => setEditing({...editing, entry: {...editing.entry, date: e.target.value}})} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              </div>
              
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[13px] font-medium text-slate-700 block mb-1">開始時間</label>
                  <input type="time" value={editing.entry.startTime} onChange={e => setEditing({...editing, entry: {...editing.entry, startTime: e.target.value}})} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="text-[13px] font-medium text-slate-700 block mb-1">結束時間</label>
                  <input type="time" value={editing.entry.endTime} onChange={e => setEditing({...editing, entry: {...editing.entry, endTime: e.target.value}})} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                </div>
              </div>

              <div className="flex items-center gap-2 bg-slate-50 p-2 rounded border">
                <label className="flex items-center gap-2 text-[12px] font-medium w-24">
                  <input type="checkbox" checked={editing.entry.needSetup} onChange={e => setEditing({...editing, entry: {...editing.entry, needSetup: e.target.checked}})} />
                  提前佈置
                </label>
                {editing.entry.needSetup && (
                  <input type="time" value={editing.entry.setupTime || ''} onChange={e => setEditing({...editing, entry: {...editing.entry, setupTime: e.target.value}})} className="rounded-lg border border-slate-300 px-3 py-1 text-sm flex-1" />
                )}
              </div>

              <div className="flex items-center gap-2 bg-slate-50 p-2 rounded border">
                <label className="flex items-center gap-2 text-[12px] font-medium w-24">
                  <input type="checkbox" checked={editing.entry.needCleanup} onChange={e => setEditing({...editing, entry: {...editing.entry, needCleanup: e.target.checked}})} />
                  延長清場
                </label>
                {editing.entry.needCleanup && (
                  <input type="time" value={editing.entry.cleanupTime || ''} onChange={e => setEditing({...editing, entry: {...editing.entry, cleanupTime: e.target.value}})} className="rounded-lg border border-slate-300 px-3 py-1 text-sm flex-1" />
                )}
              </div>

              <div>
                <label className="text-[13px] font-medium text-slate-700 block mb-1">場地 Venues</label>
                <div className="flex flex-wrap gap-2">
                  {VENUES.map(v => (
                    <label key={v} className={`text-[12px] border px-2 py-1 rounded cursor-pointer ${editing.entry.venues?.includes(v) ? 'bg-brand-50 border-brand-300 text-brand-700' : 'bg-white'}`}>
                      <input type="checkbox" className="hidden" checked={editing.entry.venues?.includes(v) || false} onChange={() => toggleVenue(v)} />
                      {v}
                    </label>
                  ))}
                </div>
              </div>

              {editing.record.data.attendees?.includes('student') && (
                <div className="border-t pt-3 mt-3">
                  <label className="text-[13px] font-medium text-slate-700 block mb-1">參與學生群組 Student Groups</label>
                  <div className="flex gap-2 mb-2">
                    <select className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm" value={editing.tempGroup} onChange={e => setEditing({...editing, tempGroup: e.target.value})}>
                      <option value="">請選擇...</option>
                      {STUDENT_OPTIONS.filter(g => !editing.groups.includes(g)).map(g => <option key={g} value={g}>{g}</option>)}
                    </select>
                    <button type="button" onClick={() => {
                      if (editing.tempGroup && !editing.groups.includes(editing.tempGroup)) {
                        setEditing({...editing, groups: [...editing.groups, editing.tempGroup], tempGroup: ''});
                      }
                    }} className="px-3 py-1 bg-brand-600 text-white rounded text-[12px] whitespace-nowrap">+ 新增</button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {editing.groups.map(g => (
                      <span key={g} className="inline-flex items-center gap-1 bg-brand-100 text-brand-800 px-2 py-1 rounded text-[12px]">
                        {g}
                        <button type="button" onClick={() => setEditing({...editing, groups: editing.groups.filter(x => x !== g)})} className="text-brand-500 hover:text-rose-500 font-bold">&times;</button>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* 新增這段：編輯衝突提示 */}
            {editConflicts && (
              <div className="mt-4 bg-rose-50 border border-rose-200 rounded-lg p-3 space-y-2">
                <p className="text-sm font-bold text-rose-700">⚠️ 發現衝突 Conflicts Detected</p>
                {editConflicts.map((c, i) => (
                  <div key={i} className="text-[12px] text-slate-700 bg-white p-2 rounded">
                    <p><strong>日期:</strong> {c.date}</p>
                    <p><strong>類型:</strong> {c.type === 'both' ? '場地及學生' : c.type === 'venue' ? '場地' : '學生'}</p>
                    {c.venue && <p><strong>場地:</strong> {c.venue}</p>}
                    {c.group && <p><strong>群組:</strong> {c.group}</p>}
                    <p><strong>現有活動:</strong> {c.eventName} ({c.exTime})</p>
                  </div>
                ))}
              </div>
            )}

            <div className="flex justify-end gap-3 mt-6 pt-4 border-t">
              <button onClick={() => { setEditing(null); setEditConflicts(null); }} className="px-4 py-2 text-sm border rounded-lg hover:bg-slate-50">
                {editConflicts ? '取消 (返回修改)' : '取消'}
              </button>
              
              {editConflicts ? (
                <button onClick={doSaveEdit} disabled={loading} className="px-4 py-2 text-sm bg-rose-600 text-white rounded-lg hover:bg-rose-700 disabled:opacity-50">
                  {loading ? '儲存中...' : '繼續儲存 (Confirm)'}
                </button>
              ) : (
                <button onClick={handleSaveEdit} disabled={loading} className="px-4 py-2 text-sm bg-brand-700 text-white rounded-lg hover:bg-brand-800 disabled:opacity-50">
                  {loading ? '檢查中...' : '儲存修改'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}