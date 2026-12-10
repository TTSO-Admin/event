// components/Header.tsx
'use client';
import Link from 'next/link';
import { signOut, useSession } from 'next-auth/react';

export default function Header() {
  const { data: session } = useSession();

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/85 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <Link href="/" className="flex flex-col leading-tight">
          <span className="text-[13px] font-semibold tracking-wide text-brand-800">
            崇真小學暨幼稚園
          </span>
          <span className="text-[11px] text-slate-500">
            Tsung Tsin Primary School and Kindergarten
          </span>
          <span className="mt-1 text-[11px] font-medium text-brand-600">
            特別活動安排 <span className="font-normal text-slate-400">Special Event Arrangement</span>
          </span>
        </Link>

        {session?.user && (
          <div className="flex items-center gap-3">
            <span className="hidden text-[11px] text-slate-400 sm:block">{session.user.email}</span>
            <button
              onClick={() => signOut({ callbackUrl: '/login' })}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-[11px] text-slate-600 transition hover:bg-slate-50"
            >
              登出 <span className="text-slate-400">Sign out</span>
            </button>
          </div>
        )}
      </div>
    </header>
  );
}