// components/BookingForm.tsx
'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { ModuleDef } from '@/lib/modules';

type Value = string | string[];

export default function BookingForm({ mod }: { mod: ModuleDef }) {
  const router = useRouter();
  const [values, setValues] = useState<Record<string, Value>>(() => {
    const init: Record<string, Value> = {};
    mod.fields.forEach((f) => {
      init[f.key] = f.type === 'checkbox' ? [] : '';
    });
    return init;
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  function set(key: string, v: Value) {
    setValues((prev) => ({ ...prev, [key]: v }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    try {
      const res = await fetch('/api/booking', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ moduleKey: mod.key, data: values }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setMessage({
          type: 'err',
          text: err.error ? `提交失敗 Submission failed (${err.error})` : '提交失敗 Submission failed',
        });
        return;
      }

      setMessage({ type: 'ok', text: '提交成功 Submission successful' });
      const reset: Record<string, Value> = {};
      mod.fields.forEach((f) => {
        reset[f.key] = f.type === 'checkbox' ? [] : '';
      });
      setValues(reset);
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 outline-none transition placeholder:text-slate-300 focus:border-brand-500 focus:ring-2 focus:ring-brand-100';

  return (
    <form
      onSubmit={submit}
      className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {mod.fields.map((f) => {
          const wide = f.type === 'textarea' || f.type === 'checkbox';
          return (
            <div key={f.key} className={wide ? 'sm:col-span-2' : ''}>
              <label className="mb-1.5 block">
                <span className="text-[13px] font-medium text-slate-700">
                  {f.labelZh}
                  {f.required && <span className="ml-0.5 text-rose-500">*</span>}
                </span>
                <span className="ml-2 text-[11px] text-slate-400">{f.labelEn}</span>
              </label>

              {f.type === 'textarea' && (
                <textarea
                  rows={3}
                  className={inputClass}
                  value={values[f.key] as string}
                  onChange={(e) => set(f.key, e.target.value)}
                  required={f.required}
                />
              )}

              {f.type === 'select' && (
                <select
                  className={inputClass}
                  value={values[f.key] as string}
                  onChange={(e) => set(f.key, e.target.value)}
                  required={f.required}
                >
                  <option value="">請選擇 Select…</option>
                  {f.options?.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.labelZh} {o.labelEn}
                    </option>
                  ))}
                </select>
              )}

              {f.type === 'checkbox' && (
                <div className="flex flex-wrap gap-x-5 gap-y-2 rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-3">
                  {f.options?.map((o) => (
                    <label key={o.value} className="flex cursor-pointer items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-300"
                        checked={(values[f.key] as string[]).includes(o.value)}
                        onChange={(e) => {
                          const cur = values[f.key] as string[];
                          set(
                            f.key,
                            e.target.checked ? [...cur, o.value] : cur.filter((v) => v !== o.value)
                          );
                        }}
                      />
                      <span className="text-slate-700">{o.labelZh}</span>
                      <span className="text-[11px] text-slate-400">{o.labelEn}</span>
                    </label>
                  ))}
                </div>
              )}

              {['text', 'date', 'time', 'number'].includes(f.type) && (
                <input
                  type={f.type}
                  className={inputClass}
                  value={values[f.key] as string}
                  onChange={(e) => set(f.key, e.target.value)}
                  required={f.required}
                  min={f.type === 'number' ? 0 : undefined}
                  placeholder={
                    f.placeholderZh ? `${f.placeholderZh} ${f.placeholderEn ?? ''}` : undefined
                  }
                />
              )}
            </div>
          );
        })}
      </div>

      {message && (
        <div
          className={`rounded-lg px-3 py-2 text-sm ${
            message.type === 'ok'
              ? 'bg-emerald-50 text-emerald-700'
              : 'bg-rose-50 text-rose-700'
          }`}
        >
          {message.text}
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-brand-700 px-5 py-2 text-sm font-medium text-white transition hover:bg-brand-800 disabled:opacity-50"
        >
          {loading ? '提交中 Submitting…' : '提交 Submit'}
        </button>
      </div>
    </form>
  );
}