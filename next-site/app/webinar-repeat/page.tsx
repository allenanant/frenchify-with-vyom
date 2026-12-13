/**
 * The repeat session (Allen, 13 Dec 2026: "the page should not have anything
 * else on the page, it should be just this video").
 *
 * The waiting room sends registrants here when the repeat countdown hits zero
 * (schedule.json -> encore.joinUrl). The page is only the video, on a black
 * screen, and it plays like a live webinar: everyone sees the same moment of
 * the recording, counted from the encore slot in schedule.json. Before the
 * start it shows a countdown, after the end a short "ended" note. See
 * components/webinar/LiveReplayPlayer.tsx.
 *
 * If the encore slot is switched off, the page falls back to the plain
 * on-demand player (HlsPlayer: play, pause, seek).
 *
 * The video is not in this repo. It is cut into HLS pieces, and every piece is
 * AES-128 encrypted. Caddy on the VPS serves the pieces
 * (/etc/caddy/frenchify-replay.caddy). A small service on the VPS
 * (/opt/frenchify-replay-key) gives this site a ticket that lasts four hours,
 * and only a valid ticket gets the playlists and the key. There is no MP4 to
 * save and no download button. No web video can be made fully download-proof,
 * and screen recording always works; this removes the easy ways.
 *
 * The ticket URL, poster and recording length live in content/webinar/replay.json.
 */

import type { Metadata } from 'next';
import HlsPlayer from '@/components/webinar/HlsPlayer';
import LiveReplayPlayer from '@/components/webinar/LiveReplayPlayer';
import replay from '@/content/webinar/replay.json';
import { formatWebinarDate, nextEncoreInstant, readSchedule } from '@/lib/webinar';

export const metadata: Metadata = {
  title: 'Workshop Repeat',
  description: 'Watch the French for Canada PR workshop.',
  robots: { index: false, follow: false, nocache: true },
};

// The live point is worked out per request, so this page is never cached.
export const dynamic = 'force-dynamic';

export default function WebinarRepeatPage() {
  const ticketUrl = (replay.ticketUrl || '').trim();
  const durationSec = Number(replay.durationSec) > 0 ? Number(replay.durationSec) : 105 * 60;
  const now = new Date();
  const start = nextEncoreInstant(readSchedule().encore, now);

  return (
    // Covers the whole screen, above anything the site layout adds.
    <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black">
      {/* Opens the TLS connection to the video host while the page renders. */}
      {ticketUrl ? <link rel="preconnect" href={new URL(ticketUrl).origin} crossOrigin="anonymous" /> : null}

      <div className="relative aspect-video max-h-full w-full max-w-[calc(100vh*16/9)]">
        {!ticketUrl ? (
          <div className="absolute inset-0 flex items-center justify-center p-6 text-center">
            <p className="text-[16px] font-semibold leading-[1.5] text-white">
              The video is not ready. Refresh this page in a few minutes.
            </p>
          </div>
        ) : start ? (
          <LiveReplayPlayer
            ticketUrl={ticketUrl}
            poster={replay.posterUrl || undefined}
            title={replay.title}
            startsAtMs={start.getTime()}
            durationSec={durationSec}
            startsLabel={formatWebinarDate(start)}
            serverNowMs={now.getTime()}
          />
        ) : (
          <HlsPlayer ticketUrl={ticketUrl} poster={replay.posterUrl || undefined} title={replay.title} />
        )}
      </div>
    </div>
  );
}
