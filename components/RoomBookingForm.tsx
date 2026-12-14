// components/RoomBookingForm.tsx
'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import type { ModuleDef } from '@/lib/modules';
import { useSession } from 'next-auth/react';

const VENUES = ['禮堂', '操場', '圖書館', '音樂室', '視藝室', '活動室', '會議室'];
const STUDENT_OPTIONS = ['全體學生', '1A班', '1B班', '2A班', '2B班', '家長義工隊', '校隊成員 / 個別獲選學生'];

interface Entry {
  id: number;
  dates: string[];
  startTime: string;
  endTime: string;
  needSetup: boolean;
  setupTime: string;
  needCleanup: boolean;
  cleanupTime: string;
  venues: string[];
}

function CalendarPicker({ entry, toggleDate }: { entry: Entry, toggleDate: (id: number, date: string) => void }) {
  const [monthOffset, setMonthOffset] = useState(0);
  const d = new Date(); d.setMonth(d.getMonth() + monthOffset);
  const y = d.getFullYear(), m = d.getMonth();
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  const firstDay = new Date(y, m, 1).getDay();

  return (
    <div className="bg-slate-50 rounded-lg p-3 border border-slate-200">
      <div className="flex justify-between items-center mb-2">
        <button type="button" onClick={() => setMonthOffset(o => o - 1)} className="px-2 py-0.5 bg-white border rounded text-xs hover:bg-slate-100">&lt;</button>
        <span className="text-xs font-semibold text-slate-700">{y} 年 {m + 1} 月</span>
        <button type="button" onClick={() => setMonthOffset(o => o + 1)} className="px-2 py-0.5 bg-white border rounded text-xs hover:bg-slate-100">&gt;</button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-[10px] mb-1 text-slate-500">
        <div>日</div><div>一</div><div>二</div><div>三</div><div>四</div><div>五</div><div>六</div>
      </div>
      <div className="grid grid-cols-7 gap-1">
        {Array.from({ length: firstDay }).map((_, i) => <div key={`e-${i}`} />)}
        {Array.from({ length: daysInMonth }).map((_, i) => {
          const day = i + 1;
          const dateStr = `${y}-${String(m + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
          const isSel = entry.dates.includes(dateStr);
          return (
            <button key={day} type="button" onClick={() => toggleDate(entry.id, dateStr)}
              className={`h-6 w-full rounded text-[11px] flex items-center justify-center transition ${isSel ? 'bg-brand-600 text-white font-bold' : 'bg-white hover:bg-brand-100'}`}
            >{day}</button>
          );
        })}
      </div>
    </div>
  );
}

export default function RoomBookingForm({ mod }: { mod: ModuleDef }) {
  const router = useRouter();
  const { data: session } = useSession();
  
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [eventName, setEventName] = useState('');
  
  const [entries, setEntries] = useState<Entry[]>([
    { id: Date.now(), dates: [], startTime: '', endTime: '', needSetup: false, setupTime: '', needCleanup: false, cleanupTime: '', venues: [] }
  ]);
  
  const [attendees, setAttendees] = useState<string[]>([]);
  const [studentMode, setStudentMode] = useState<'same' | 'different'>('same');
  const [sameStudentsGroups, setSameStudentsGroups] = useState<string[]>([]);
  const [differentStudents, setDifferentStudents] = useState<Record<string, string[]>>({});
  
  const [tempSameGroup, setTempSameGroup] = useState('');
  const [tempDiffGroups, setTempDiffGroups] = useState<Record<string, string>>({});

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [conflicts, setConflicts] = useState<any[] | null>(null);

  useEffect(() => {
    if (session?.user?.email) {
      setEmail(session.user.email);
      if (session.user.name) setName(session.user.name);
    }
  }, [session]);

  const addEntry = () => {
    setEntries([...entries, { id: Date.now(), dates: [], startTime: '', endTime: '', needSetup: false, setupTime: '', needCleanup: false, cleanupTime: '', venues: [] }]);
  };

  const updateEntry = (id: number, field: keyof Entry, value: any) => {
    setEntries(entries.map(e => e.id === id ? { ...e, [field]: value } : e));
  };

  const toggleDate = (id: number, dateStr: string) => {
    const entry = entries.find(e => e.id === id);
    if (!entry) return;
    const newDates = entry.dates.includes(dateStr) 
      ? entry.dates.filter(d => d !== dateStr) 
      : [...entry.dates, dateStr].sort();
    updateEntry(id, 'dates', newDates);
  };

  const toggleVenue = (id: number, venue: string) => {
    const entry = entries.find(e => e.id === id);
    if (!entry) return;
    const newVenues = entry.venues.includes(venue) 
      ? entry.venues.filter(v => v !== venue) 
      : [...entry.venues, venue];
    updateEntry(id, 'venues', newVenues);
  };

  const handleAttendeeToggle = (type: string) => {
    setAttendees(prev => prev.includes(type) ? prev.filter(t => t !== type) : [...prev, type]);
  };

  const getAllSlots = () => {
    const slots: { key: string; label: string }[] = [];
    entries.forEach(e => {
      e.dates.forEach(d => {
        if (e.startTime && e.endTime) {
          const key = `${d}_${e.startTime}`;
          slots.push({ key, label: `${d} ${e.startTime} - ${e.endTime}` });
        }
      });
    });
    return slots.sort((a, b) => a.key.localeCompare(b.key));
  };

  const buildRecords = () => {
    const records: any[] = [];
    entries.forEach(e => {
      e.dates.forEach(d => {
        let groups: string[] = [];
        if (attendees.includes('student')) {
          if (studentMode === 'same') {
            groups = sameStudentsGroups;
          } else {
            groups = differentStudents[`${d}_${e.startTime}`] || [];
          }
        }
        records.push({
          entry: {
            date: d,
            startTime: e.startTime,
            endTime: e.endTime,
            needSetup: e.needSetup,
            setupTime: e.setupTime,
            needCleanup: e.needCleanup,
            cleanupTime: e.cleanupTime,
            venues: e.venues
          },
          groups
        });
      });
    });
    return records;
  };

  const doSubmit = async (urgentReason: string) => {
    setLoading(true);
    setMessage(null);
    setConflicts(null);

    const records = buildRecords();

    try {
      const res = await fetch('/api/booking', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          moduleKey: mod.key,
          data: {
            name, email, eventName, urgentReason,
            attendees: attendees.join(', '),
            records
          }
        }),
      });

      if (!res.ok) throw new Error('Submit failed');

      setMessage({ type: 'ok', text: '提交成功 Submission successful' });
      setEventName(''); setEntries([{ id: Date.now(), dates: [], startTime: '', endTime: '', needSetup: false, setupTime: '', needCleanup: false, cleanupTime: '', venues: [] }]);
      setAttendees([]); setSameStudentsGroups([]); setDifferentStudents({}); setTempSameGroup(''); setTempDiffGroups({});
      router.refresh();
    } catch (e) {
      setMessage({ type: 'err', text: '提交失敗 Submission failed' });
    } finally {
      setLoading(false);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (entries.some(e => e.dates.length === 0 || e.venues.length === 0 || !e.startTime || !e.endTime)) {
      setMessage({ type: 'err', text: '請確保每個條目都有選擇日期、時間和場地' }); return;
    }
    
    const today = new Date(); today.setHours(0,0,0,0);
    const fourteenDaysLater = new Date(today); fourteenDaysLater.setDate(today.getDate() + 14);
    let isLate = entries.some(e => e.dates.some(d => new Date(d) < fourteenDaysLater));

    let urgentReason = '';
    if (isLate) {
      const input = window.prompt('⚠️ 注意：部分預約日期不足 14 日通知。\n如確定繼續申請，請輸入原因：');
      if (input === null) return;
      if (!input.trim()) { setMessage({ type: 'err', text: '不足14日通知必須提供原因' }); return; }
      urgentReason = input;
    }

    if (attendees.includes('student')) {
      if (studentMode === 'same' && sameStudentsGroups.length === 0) {
        setMessage({ type: 'err', text: '請選擇至少一個參與學生班別' }); return;
      }
      if (studentMode === 'different') {
        const slots = getAllSlots();
        if (slots.some(s => !differentStudents[s.key] || differentStudents[s.key].length === 0)) {
          setMessage({ type: 'err', text: '請為每個時段選擇至少一個學生班別' }); return;
        }
      }
    }

    setLoading(true);
    const records = buildRecords();

    try {
      const res = await fetch('/api/check-conflict', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newRecords: records })
      });
      
      if (!res.ok) throw new Error(`Server returned ${res.status}`);

      const data = await res.json();
      
      if (data.conflicts && data.conflicts.length > 0) {
        setConflicts(data.conflicts);
        setLoading(false);
        return;
      }
      
      await doSubmit(urgentReason);
    } catch (err: any) {
      console.error('Fetch failed:', err);
      setMessage({ type: 'err', text: `系統檢查衝突時出錯: ${err.message}` });
      setLoading(false);
    }
  };

  const inputClass = 'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:ring-2 focus:ring-brand-100 outline-none';

  return (
    <form onSubmit={submit} className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      
      <div className="space-y-4">
        <h3 className="text-sm font-bold text-brand-800 border-b pb-2">1. 基本資料 Basic Info</h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="text-[13px] font-medium text-slate-700">負責人姓名 *</label>
            <input type="text" required className={inputClass} value={name} onChange={e => setName(e.target.value)} />
          </div>
          <div>
            <label className="text-[13px] font-medium text-slate-700">聯絡電郵 *</label>
            <input type="email" readOnly className={`${inputClass} bg-slate-50 text-slate-500`} value={email} />
          </div>
          <div className="sm:col-span-2">
            <label className="text-[13px] font-medium text-slate-700">活動名稱 *</label>
            <input type="text" required className={inputClass} value={eventName} onChange={e => setEventName(e.target.value)} />
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex justify-between items-center border-b pb-2">
          <h3 className="text-sm font-bold text-brand-800">2. 預約時段與場地 Booking Entries</h3>
          <button type="button" onClick={addEntry} className="rounded bg-brand-50 px-3 py-1 text-xs text-brand-700 hover:bg-brand-100 font-medium">
            + 新增時段 Add Entry
          </button>
        </div>

        {entries.map((entry, index) => (
          <div key={entry.id} className="relative bg-white border border-slate-200 rounded-xl p-4 shadow-sm space-y-4">
            {entries.length > 1 && (
              <button type="button" onClick={() => setEntries(entries.filter(e => e.id !== entry.id))} className="absolute top-3 right-3 text-xs text-rose-500 hover:underline">刪除 Delete</button>
            )}
            <p className="text-xs font-bold text-brand-700">條目 Entry {index + 1}</p>
            
            <div className="flex flex-col lg:flex-row gap-4">
              <div className="flex-1">
                <CalendarPicker entry={entry} toggleDate={toggleDate} />
              </div>
              <div className="flex-1 space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] text-slate-600">開始時間 *</label>
                    <input type="time" required className={`${inputClass} py-1.5`} value={entry.startTime} onChange={e => updateEntry(entry.id, 'startTime', e.target.value)} />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-600">結束時間 *</label>
                    <input type="time" required className={`${inputClass} py-1.5`} value={entry.endTime} onChange={e => updateEntry(entry.id, 'endTime', e.target.value)} />
                  </div>
                </div>

                <div className="flex items-center gap-2 bg-slate-50 p-2 rounded border">
                  <label className="flex items-center gap-2 text-[12px] font-medium w-24">
                    <input type="checkbox" checked={entry.needSetup} onChange={e => updateEntry(entry.id, 'needSetup', e.target.checked)} />
                    提前佈置
                  </label>
                  {entry.needSetup && (
                    <div className="flex gap-1 flex-1">
                      <input type="time" required className={`${inputClass} py-1 text-xs max-w-[120px]`} value={entry.setupTime} onChange={e => updateEntry(entry.id, 'setupTime', e.target.value)} />
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 bg-slate-50 p-2 rounded border">
                  <label className="flex items-center gap-2 text-[12px] font-medium w-24">
                    <input type="checkbox" checked={entry.needCleanup} onChange={e => updateEntry(entry.id, 'needCleanup', e.target.checked)} />
                    延長清場
                  </label>
                  {entry.needCleanup && (
                    <input type="time" required className={`${inputClass} py-1 text-xs max-w-[120px]`} value={entry.cleanupTime} onChange={e => updateEntry(entry.id, 'cleanupTime', e.target.value)} />
                  )}
                </div>

                <div>
                  <label className="text-[11px] text-slate-600 block mb-1">選擇場地 *</label>
                  <div className="flex flex-wrap gap-2">
                    {VENUES.map(v => (
                      <label key={v} className={`flex items-center gap-1 text-[11px] border px-2 py-1 rounded cursor-pointer ${entry.venues.includes(v) ? 'bg-brand-50 border-brand-300 text-brand-700' : 'bg-white hover:bg-slate-50'}`}>
                        <input type="checkbox" className="hidden" checked={entry.venues.includes(v)} onChange={() => toggleVenue(entry.id, v)} />
                        {v}
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="space-y-4">
        <h3 className="text-sm font-bold text-brand-800 border-b pb-2">3. 參加者 Attendees</h3>
        <div className="flex flex-wrap gap-2">
          {[
            { key: 'student', label: '本校學生' },
            { key: 'parent', label: '本校家長' },
            { key: 'volunteer', label: '家長義工' },
            { key: 'external', label: '校外人士' },
            { key: 'staff', label: '本校教職員' },
          ].map(opt => (
            <label key={opt.key} className={`flex items-center gap-1.5 text-[12px] border px-3 py-1.5 rounded-lg cursor-pointer ${attendees.includes(opt.key) ? 'bg-brand-50 border-brand-300 text-brand-700' : 'bg-white hover:bg-slate-50'}`}>
              <input type="checkbox" className="hidden" checked={attendees.includes(opt.key)} onChange={() => handleAttendeeToggle(opt.key)} />
              {opt.label}
            </label>
          ))}
        </div>
        
        {attendees.includes('student') && (
          <div className="bg-brand-50/50 p-4 rounded-xl border border-brand-100 space-y-3">
            <p className="text-[12px] font-semibold text-brand-800">學生安排 Student Arrangement</p>
            <div className="flex gap-4">
              <label className="flex items-center gap-1 text-[12px] cursor-pointer">
                <input type="radio" name="studentMode" checked={studentMode === 'same'} onChange={() => setStudentMode('same')} />
                全部時段同一批學生
              </label>
              <label className="flex items-center gap-1 text-[12px] cursor-pointer">
                <input type="radio" name="studentMode" checked={studentMode === 'different'} onChange={() => setStudentMode('different')} />
                不同時段不同學生
              </label>
            </div>

            {studentMode === 'same' ? (
              <div>
                <label className="text-[11px] text-slate-600 block mb-1">選擇班別 / 群組</label>
                <div className="flex gap-2 mb-2">
                  <select className={`${inputClass} py-1.5`} value={tempSameGroup} onChange={e => setTempSameGroup(e.target.value)}>
                    <option value="">請選擇...</option>
                    {STUDENT_OPTIONS.filter(g => !sameStudentsGroups.includes(g)).map(g => <option key={g} value={g}>{g}</option>)}
                  </select>
                  <button type="button" onClick={() => {
                    if (tempSameGroup && !sameStudentsGroups.includes(tempSameGroup)) {
                      setSameStudentsGroups([...sameStudentsGroups, tempSameGroup]);
                      setTempSameGroup('');
                    }
                  }} className="px-3 py-1 bg-brand-600 text-white rounded text-[12px] whitespace-nowrap">+ 新增</button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {sameStudentsGroups.map(g => (
                    <span key={g} className="inline-flex items-center gap-1 bg-brand-100 text-brand-800 px-2 py-1 rounded text-[12px]">
                      {g}
                      <button type="button" onClick={() => setSameStudentsGroups(prev => prev.filter(x => x !== g))} className="text-brand-500 hover:text-rose-500 font-bold">&times;</button>
                    </span>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-3 max-h-60 overflow-y-auto pr-2">
                <p className="text-[10px] text-slate-500">請為下方的每個「日期 + 時間」時段選擇學生：</p>
                {getAllSlots().map(slot => (
                  <div key={slot.key} className="bg-white p-2 rounded border">
                    <span className="text-[11px] font-medium text-slate-600 block mb-1 truncate">{slot.label}</span>
                    <div className="flex gap-2 mb-2">
                      <select className={`${inputClass} py-1 text-xs`} value={tempDiffGroups[slot.key] || ''} onChange={e => setTempDiffGroups({...tempDiffGroups, [slot.key]: e.target.value})}>
                        <option value="">請選擇...</option>
                        {STUDENT_OPTIONS.filter(g => !(differentStudents[slot.key] || []).includes(g)).map(g => <option key={g} value={g}>{g}</option>)}
                      </select>
                      <button type="button" onClick={() => {
                        const sel = tempDiffGroups[slot.key];
                        if (sel && !(differentStudents[slot.key] || []).includes(sel)) {
                          const cur = differentStudents[slot.key] || [];
                          setDifferentStudents({...differentStudents, [slot.key]: [...cur, sel]});
                          setTempDiffGroups({...tempDiffGroups, [slot.key]: ''});
                        }
                      }} className="px-2 py-1 bg-brand-600 text-white rounded text-[11px] whitespace-nowrap">+</button>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {(differentStudents[slot.key] || []).map(g => (
                        <span key={g} className="inline-flex items-center gap-1 bg-brand-100 text-brand-800 px-1.5 py-0.5 rounded text-[11px]">
                          {g}
                          <button type="button" onClick={() => {
                            const cur = differentStudents[slot.key] || [];
                            setDifferentStudents({...differentStudents, [slot.key]: cur.filter(x => x !== g)});
                          }} className="text-brand-500 hover:text-rose-500 font-bold">&times;</button>
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {message && (
        <div className={`rounded-lg px-3 py-2 text-sm ${message.type === 'ok' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
          {message.text}
        </div>
      )}

      <div className="flex justify-end pt-4 border-t">
        <button type="submit" disabled={loading} className="rounded-lg bg-brand-700 px-8 py-2.5 text-sm font-medium text-white hover:bg-brand-800 disabled:opacity-50">
          {loading ? '檢查與提交中 Checking & Submitting…' : '提交 Submit'}
        </button>
      </div>

      {conflicts && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-xl max-h-[80vh] flex flex-col">
            <h2 className="text-lg font-bold text-rose-600 mb-2">⚠️ 發現預約衝突 Booking Conflicts Detected</h2>
            <p className="text-sm text-slate-600 mb-4">
              您申請的部分時段與場地，與以下活動重疊。您可以選擇取消返回修改，或繼續送出。
            </p>
            <div className="flex-1 overflow-y-auto space-y-2 mb-6 pr-2">
              {conflicts.map((c, i) => (
                <div key={i} className="bg-rose-50 border border-rose-100 p-3 rounded-lg text-sm">
                  <p><strong>日期 Date:</strong> {c.date}</p>
                  <p><strong>衝突類型 Type:</strong> 
                    <span className="ml-1 text-rose-700 font-semibold">
                      {c.type === 'both' ? '場地及學生 Venue & Students' : c.type === 'venue' ? '場地 Venue' : '學生 Students'}
                    </span>
                  </p>
                  {c.venue && <p><strong>場地 Venue:</strong> {c.venue}</p>}
                  {c.group && <p><strong>群組 Group:</strong> {c.group}</p>}
                  <p><strong>現有活動 Existing:</strong> {c.eventName} ({c.exTime})</p>
                  <p className="text-[11px] text-slate-500 mt-1">申請人: {c.applicant} ({c.email})</p>
                </div>
              ))}
            </div>
            <div className="flex justify-end gap-3 pt-4 border-t">
              <button type="button" onClick={() => setConflicts(null)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm hover:bg-slate-50">
                取消 (返回修改)
              </button>
              <button type="button" onClick={() => {
                const today = new Date(); today.setHours(0,0,0,0);
                const fourteenDaysLater = new Date(today); fourteenDaysLater.setDate(today.getDate() + 14);
                let isLate = entries.some(e => e.dates.some(d => new Date(d) < fourteenDaysLater));
                doSubmit(isLate ? '已通過衝突確認，原因未填' : ''); 
              }} className="rounded-lg bg-brand-700 px-4 py-2 text-sm text-white hover:bg-brand-800">
                繼續申請 (Continue)
              </button>
            </div>
          </div>
        </div>
      )}

    </form>
  );
}