// app/login/page.tsx
'use client';
import { useEffect } from 'react';
import { signIn, useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
  const { status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === 'authenticated') router.replace('/');
  }, [status, router]);

  return (
    <div className="mx-auto max-w-md">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <h1 className="text-sm font-semibold text-brand-800">特別活動安排</h1>
        <p className="text-[11px] text-slate-400">Special Event Arrangement</p>

        <p className="mt-6 text-[13px] leading-relaxed text-slate-600">
          請使用學校 Google 帳戶登入
          <br />
          <span className="text-[11px] text-slate-400">
            Please sign in with your school Google account
          </span>
        </p>

        <button
          onClick={() => signIn('google', { callbackUrl: '/' })}
          className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-brand-700 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-brand-800"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor">
            <path d="M21.35 11.1H12v2.9h5.35c-.25 1.4-1.75 4.1-5.35 4.1-3.2 0-5.8-2.65-5.8-5.9s2.6-5.9 5.8-5.9c1.85 0 3.05.8 3.75 1.45l2.55-2.45C16.65 3.75 14.55 3 12 3 6.95 3 2.85 7.1 2.85 12S6.95 21 12 21c5.3 0 8.8-3.7 8.8-8.9 0-.6-.05-1-.15-1.4z" />
          </svg>
          使用 Google 登入 Sign in with Google
        </button>

        <p className="mt-5 text-[11px] leading-relaxed text-slate-400">
          只限指定機構網域帳戶
          <br />
          Restricted to authorised organisation domain accounts
        </p>
      </div>
    </div>
  );
}