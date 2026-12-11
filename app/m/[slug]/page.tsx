// app/m/[slug]/page.tsx
import RoomBookingForm from '@/components/RoomBookingForm';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { getServerSession } from 'next-auth';
import { cookies } from 'next/headers';
import { authOptions } from '@/lib/authOptions';
import { getModuleBySlug } from '@/lib/modules';
import { verifyAdminToken } from '@/lib/adminAuth';
import { listBookings } from '@/lib/bookings';
import BookingForm from '@/components/BookingForm';
import UserBookingList from '@/components/UserBookingList';
import AdminPanel from '@/components/AdminPanel';
import AdminLoginPrompt from '@/components/AdminLoginPrompt';
import ModuleTabs from '@/components/ModuleTabs';

export const dynamic = 'force-dynamic';

export default async function ModulePage({ params }: { params: { slug: string } }) {
  const mod = getModuleBySlug(params.slug);
  if (!mod) notFound();

  const session = await getServerSession(authOptions);
  if (!session?.user?.email) redirect('/login');

  const token = cookies().get(`admin_${mod.key}`)?.value;
  const isAdmin = verifyAdminToken(token, mod.key);

  let records: Awaited<ReturnType<typeof listBookings>> = [];
  let loadError = '';
  try {
    records = await listBookings(mod);
  } catch (e) {
    loadError = '資料讀取失敗 Failed to load data';
  }

  const mine = records.filter(
    (r) => r.email.toLowerCase() === String(session.user!.email).toLowerCase()
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/" className="text-[11px] text-slate-500 transition hover:text-brand-700">
          ← 返回首頁 <span className="text-slate-300">Back to Home</span>
        </Link>
        {isAdmin ? (
          <span className="rounded-full bg-brand-50 px-3 py-1 text-[11px] text-brand-700 ring-1 ring-brand-200">
            管理員模式 <span className="opacity-60">Admin Mode</span>
          </span>
        ) : (
          <AdminLoginPrompt moduleKey={mod.key} />
        )}
      </div>

      <ModuleTabs current={mod.key} />

      <header className="rounded-2xl border border-slate-200 bg-white px-5 py-5 shadow-sm">
        <h1 className="text-base font-semibold text-brand-800">
          {mod.titleZh}
          <span className="ml-2 text-[13px] font-normal text-slate-400">{mod.titleEn}</span>
        </h1>
        <p className="mt-1 text-[12px] text-slate-500">{mod.descZh}</p>
        <p className="text-[11px] text-slate-400">{mod.descEn}</p>
      </header>

      {loadError && (
        <div className="rounded-lg bg-rose-50 px-4 py-3 text-[12px] text-rose-700">{loadError}</div>
      )}

      {isAdmin ? (
        <AdminPanel mod={mod} records={records} />
      ) : (
        <>
          {mod.key === 'room' ? (
            <RoomBookingForm mod={mod} />
          ) : (
            <BookingForm mod={mod} />
          )}
          <UserBookingList mod={mod} records={mine} />
        </>
      )}
    </div>
  );
}