import { NextRequest, NextResponse } from 'next/server';
import { requireStaff } from '@/lib/tickets/auth';
import { ADMIN_QUIZ_ROW_LIMIT, listQuizRows, quizRowsAwaitingGhl } from '@/lib/webinar-quiz-db';
import { syncQuizRow } from '@/lib/webinar-quiz-crm';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;

const PRIVATE = { 'Cache-Control': 'private, no-store, max-age=0', 'X-Robots-Tag': 'noindex, nofollow' };

/**
 * Website Admin → Quiz answers. Admins only, because the rows hold names,
 * emails and phone numbers. Read live from the database on every request and
 * never cached, so new quiz answers show without a deploy.
 *
 * A normal load also gives up to five rows that still owe GHL their note one
 * more try (unchanged). The page's 60-second auto refresh sends `?auto=1`,
 * which only reads, so an open admin tab does not add GHL calls.
 */
export async function GET(request: NextRequest) {
  const { user, error } = await requireStaff({ admin: true });
  if (!user) {
    const status = error === 'Admins only.' ? 403 : 401;
    return NextResponse.json({ ok: false, error }, { status, headers: PRIVATE });
  }

  try {
    if (request.nextUrl.searchParams.get('auto') !== '1') {
      for (const id of await quizRowsAwaitingGhl(5)) {
        await syncQuizRow(id).catch(() => undefined);
      }
    }
    const rows = await listQuizRows();
    return NextResponse.json(
      { ok: true, rows, limit: ADMIN_QUIZ_ROW_LIMIT, loadedAt: new Date().toISOString() },
      { headers: PRIVATE }
    );
  } catch (err) {
    console.error('[webinar-quiz] admin list', err instanceof Error ? err.message : err);
    return NextResponse.json({ ok: false, error: 'Could not load the quiz answers.' }, { status: 500, headers: PRIVATE });
  }
}
