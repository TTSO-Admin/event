// app/layout.tsx
import type { Metadata } from 'next';
import './globals.css';
import SessionProviderWrapper from '@/components/SessionProviderWrapper';
import Header from '@/components/Header';

export const metadata: Metadata = {
  title: '特別活動安排 Special Event Arrangement | 崇真小學暨幼稚園',
  description:
    'Tsung Tsin Primary School and Kindergarten — Special Event Arrangement System',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-Hant">
      <body className="min-h-screen bg-slate-50 text-slate-800 antialiased">
        <SessionProviderWrapper>
          <Header />
          <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">{children}</main>
          <footer className="border-t border-slate-200 py-6 text-center text-[11px] text-slate-400">
            崇真小學暨幼稚園 Tsung Tsin Primary School and Kindergarten · 特別活動安排 Special
            Event Arrangement
          </footer>
        </SessionProviderWrapper>
      </body>
    </html>
  );
}