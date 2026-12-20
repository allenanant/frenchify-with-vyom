import type { Metadata } from 'next';
import HlsPlayer from '@/components/webinar/HlsPlayer';
import replay from '@/content/webinar/replay.json';

export const metadata: Metadata = {
  title: 'Workshop Repeat',
  description: 'Watch the French for Canada PR workshop.',
  robots: { index: false, follow: false, nocache: true },
};

// The waiting room owns the countdown. Direct visits always get a fresh stream from the beginning.
export default function WebinarRepeatPage() {
  const ticketUrl = (replay.ticketUrl || '').trim();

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
        ) : (
          <HlsPlayer ticketUrl={ticketUrl} poster={replay.posterUrl || undefined} title={replay.title} />
        )}
      </div>
    </div>
  );
}
