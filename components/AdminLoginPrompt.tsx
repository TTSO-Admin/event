// components/AdminLoginPrompt.tsx
'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function AdminLoginPrompt({ moduleKey }: { moduleKey: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');

    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ moduleKey, password }),
    });

    setLoading(false);
    if (!res.ok) {
      setError('密碼不正確 Password incorrect');
      return;
    }
    setPassword('');
    setOpen(false);
    router.refresh();
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="rounded-lg border border-slate-300 px-3 py-1.5 text-[11px] text-slate-600 transition hover:bg-slate-50"
      >
        管理員登入 <span className="text-slate-400">Admin Login</span>
      </button>
    );
  }

  return (
    <form
      onSubmit={submit}
      className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-sm"
    >
      <input
        type="password"
        autoFocus
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder="管理員密碼 Admin password"
        className="w-44 rounded-md border border-slate-300 px-2.5 py-1.5 text-[12px] outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
      />
      <button
        type="submit"
        disabled={loading}
        className="rounded-md bg-brand-700 px-3 py-1.5 text-[11px] text-white transition hover:bg-brand-800 disabled:opacity-50"
      >
        {loading ? '驗證中…' : '確認 Confirm'}
      </button>
      <button
        type="button"
        onClick={() => {
          setOpen(false);
          setError('');
        }}
        className="text-[11px] text-slate-400 hover:text-slate-600"
      >
        取消 Cancel
      </button>
      {error && <span className="text-[11px] text-rose-600">{error}</span>}
    </form>
  );
}