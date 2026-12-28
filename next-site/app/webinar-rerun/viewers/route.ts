import { neon, type NeonQueryFunction } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { readSchedule, resolveEncore } from '@/lib/webinar';
import replay from '@/content/webinar/replay.json';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

let ready: Promise<void> | undefined;

function prepare(sql: NeonQueryFunction<false, false>) {
  ready ??= sql`
    CREATE TABLE IF NOT EXISTS webinar_viewers (
      viewer_id uuid PRIMARY KEY,
      session_start timestamptz NOT NULL,
      seen_at timestamptz NOT NULL
    )
  `.then(() => undefined).catch(error => {
    ready = undefined;
    throw error;
  });
  return ready;
}

export async function POST(request: Request) {
  const site = request.headers.get('sec-fetch-site');
  if (site && site !== 'same-origin') {
    return new Response(null, { status: 403 });
  }
  const body = await request.json().catch(() => null);
  const viewerId = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
  if (typeof body?.viewer !== 'string' || !viewerId.test(body.viewer)) {
    return new Response(null, { status: 400 });
  }
  const now = new Date();
  const session = resolveEncore(readSchedule(), now);
  if (!session || now.getTime() < session.startsAtMs - 2 * 3600_000
    || now.getTime() >= session.startsAtMs + replay.durationSec * 1000) {
    return new Response(null, { status: 204 });
  }

  const url = process.env.DATABASE_URL;
  if (!url) return new Response(null, { status: 503 });
  try {
    const sql = neon(url);
    await prepare(sql);
    const [, , rows] = await sql.transaction([
      sql`DELETE FROM webinar_viewers WHERE seen_at < now() - interval '1 minute'`,
      sql`INSERT INTO webinar_viewers (viewer_id, session_start, seen_at)
          VALUES (${body.viewer}, ${session.startsAt}, now())
          ON CONFLICT (viewer_id) DO UPDATE
          SET seen_at = EXCLUDED.seen_at, session_start = EXCLUDED.session_start`,
      sql`SELECT count(*)::int AS attendees FROM webinar_viewers
          WHERE session_start = ${session.startsAt} AND seen_at >= now() - interval '1 minute'`,
    ]);
    return NextResponse.json({ attendees: rows[0].attendees }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return new Response(null, { status: 503 });
  }
}
