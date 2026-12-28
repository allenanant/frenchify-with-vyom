import type { Metadata } from 'next';
import { requireStaff } from '@/lib/tickets/auth';
import { attendanceReport } from '@/lib/webinar-attendance';
import { formatWebinarDate } from '@/lib/webinar';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Workshop attendance',
  robots: { index: false, follow: false },
};

export default async function WorkshopAttendancePage() {
  const { user } = await requireStaff({ admin: true });
  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-5 py-20 text-slate-900">
        <h1 className="text-2xl font-bold">Workshop attendance</h1>
        <p className="mt-4">Sign in to <a className="font-semibold text-blue-700 underline" href="/admin/">Website Admin</a> as an administrator, then reopen this report.</p>
      </div>
    );
  }

  const rows = await attendanceReport().catch(() => null);
  return (
    <div className="mx-auto max-w-3xl px-5 py-14 text-slate-900">
      <h1 className="text-2xl font-bold">Workshop attendance</h1>
      <p className="mt-3 text-sm leading-6 text-slate-600">
        Each browser counts once per workshop when the video starts playing. Refresh to see the latest total.
      </p>
      {rows === null ? (
        <p className="mt-6">The attendance report is unavailable. Please try again shortly.</p>
      ) : rows.length === 0 ? (
        <p className="mt-6">No viewers have started playback yet.</p>
      ) : (
        <table className="mt-6 w-full text-left text-sm">
          <thead><tr className="border-b border-slate-200">
            <th className="py-3">Workshop</th><th className="py-3 text-right">Unique viewers</th>
          </tr></thead>
          <tbody>{rows.map(row => (
            <tr key={String(row.session_start)} className="border-b border-slate-100">
              <td className="py-4 pr-3">{formatWebinarDate(new Date(row.session_start))}</td>
              <td className="py-4 text-right text-lg font-semibold tabular-nums">{row.total}</td>
            </tr>
          ))}</tbody>
        </table>
      )}
    </div>
  );
}
