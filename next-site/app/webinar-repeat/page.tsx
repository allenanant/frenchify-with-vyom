import type { Metadata } from 'next';
import HlsPlayer from '@/components/webinar/HlsPlayer';
import LiveReplayPlayer from '@/components/webinar/LiveReplayPlayer';
import { readSchedule, resolveEncore } from '@/lib/webinar';
import replay from '@/content/webinar/replay.json';

export const metadata: Metadata = {
  title: 'Workshop Repeat',
  description: 'Watch the French for Canada PR workshop.',
  robots: { index: false, follow: false, nocache: true },
};

// Render a fresh clock for every visitor. The waiting room and the replay use the same slot.
export const dynamic = 'force-dynamic';

export default function WebinarRepeatPage() {
  const serverNow = new Date();
  const session = resolveEncore(readSchedule(), serverNow);
  const videoUrl = replay.videoUrl.trim();
  const ticketUrl = replay.ticketUrl.trim();
  const host = videoUrl || ticketUrl;

  return (
    <div className="fixed inset-0 z-[1000] bg-[#0c1524]">
      {/* Opens the TLS connection to the video host while the page renders. */}
      {host.startsWith('https://') ? <link rel="preconnect" href={new URL(host).origin} crossOrigin="anonymous" /> : null}

      {videoUrl && session ? (
        <LiveReplayPlayer
          videoUrl={videoUrl}
          poster={replay.posterUrl || undefined}
          title={replay.title}
          startsAtMs={session.startsAtMs}
          startsLabel={session.displayDate}
          durationSec={replay.durationSec}
          serverNowMs={serverNow.getTime()}
        />
      ) : !videoUrl && ticketUrl ? (
        <div className="flex h-full items-center justify-center bg-black">
          <div className="relative aspect-video max-h-full w-full max-w-[calc(100vh*16/9)]">
            <HlsPlayer ticketUrl={ticketUrl} poster={replay.posterUrl || undefined} title={replay.title} />
          </div>
        </div>
      ) : (
        <div className="absolute inset-0 flex items-center justify-center p-6 text-center">
          <p className="text-[16px] font-semibold leading-[1.5] text-white">
            The video is not ready. Refresh this page in a few minutes.
          </p>
        </div>
      )}
    </div>
  );
}
