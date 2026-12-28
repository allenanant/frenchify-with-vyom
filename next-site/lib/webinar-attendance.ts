import 'server-only';
import { neon, type NeonQueryFunction } from '@neondatabase/serverless';

let ready: Promise<void> | undefined;

export function prepareAttendance(sql: NeonQueryFunction<false, false>) {
  ready ??= sql`
    CREATE TABLE IF NOT EXISTS webinar_viewers (
      viewer_id uuid PRIMARY KEY,
      session_start timestamptz NOT NULL,
      seen_at timestamptz NOT NULL
    )
  `.then(async () => {
    await sql`
      CREATE TABLE IF NOT EXISTS webinar_playback_starts (
        session_start timestamptz NOT NULL,
        viewer_id uuid NOT NULL,
        PRIMARY KEY (session_start, viewer_id)
      )
    `;
  }).catch(error => {
    ready = undefined;
    throw error;
  });
  return ready;
}

// The report reads only aggregate counts. It never returns browser IDs.
export async function attendanceReport() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('Attendance database unavailable');
  const sql = neon(url);
  await prepareAttendance(sql);
  return sql`
    SELECT session_start, count(*)::int AS total
    FROM webinar_playback_starts
    GROUP BY session_start
    ORDER BY session_start DESC
    LIMIT 12
  `;
}
