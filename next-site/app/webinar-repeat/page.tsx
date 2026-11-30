/**
 * The repeat session as a plain on-demand video (Allen, 29 Nov 2026).
 *
 * The waiting room sends registrants here when the repeat countdown hits zero
 * (schedule.json -> encore.joinUrl). It is not a simulated live room: viewers
 * can play, pause, seek and watch it again.
 *
 * The video is not in this repo. It was cut into HLS (720p + 480p, 4 second
 * pieces) on Allen's PC, and every piece is AES-128 encrypted. Caddy on the VPS
 * serves the pieces (/etc/caddy/frenchify-replay.caddy). A small service on
 * the VPS (/opt/frenchify-replay-key) gives this site a ticket that lasts four
 * hours, and only a valid ticket gets the playlists and the key. There is no
 * MP4 to save and no download button. No web video can be made fully
 * download-proof, and screen recording always works; this removes the easy ways.
 *
 * The ticket URL lives in content/webinar/replay.json.
 */

import type { Metadata } from 'next';
import FunnelShell from '@/components/webinar/FunnelShell';
import HlsPlayer from '@/components/webinar/HlsPlayer';
import replay from '@/content/webinar/replay.json';

export const metadata: Metadata = {
  title: 'Workshop Repeat',
  description: 'Watch the French for Canada PR workshop.',
  robots: { index: false, follow: false, nocache: true },
};

const OFFER_URL = 'https://sites.leadconnectorhq.com/preview/8wfOQcnyo0JKeYOR6L9c?notrack=true';

export default function WebinarRepeatPage() {
  const ticketUrl = (replay.ticketUrl || '').trim();

  return (
    <FunnelShell maxWidth="max-w-[980px]">
      {/* Opens the TLS connection to the video host while the page renders. */}
      {ticketUrl ? <link rel="preconnect" href={new URL(ticketUrl).origin} crossOrigin="anonymous" /> : null}

      <h1 className="font-display text-[26px] font-extrabold leading-[1.1] tracking-[-0.015em] text-fnl-ink sm:text-[34px]">
        Welcome to the workshop
      </h1>
      <p className="mx-auto mt-3 max-w-[640px] text-[17px] leading-[1.55] text-fnl-body">
        Press play to start. You can pause, go back and watch any part again.
      </p>

      <div className="relative mt-6 aspect-video w-full overflow-hidden rounded-[14px] border border-fnl-line bg-fnl-ink-bg">
        {ticketUrl ? (
          <HlsPlayer ticketUrl={ticketUrl} poster={replay.posterUrl || undefined} title={replay.title} />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center p-6">
            <p className="text-[16px] font-semibold leading-[1.5] text-white">
              The video is being prepared. Please refresh this page in a few minutes.
            </p>
          </div>
        )}
      </div>

      <div className="mt-8 rounded-[10px] border border-fnl-line bg-fnl-surface-alt p-5 sm:p-6">
        <p className="text-[17px] font-bold leading-[1.35] text-fnl-ink">Ready to start your French for PR?</p>
        <p className="mt-1 text-[15px] leading-[1.5] text-fnl-body">
          See the workshop offer. It opens in a new tab, so the video keeps playing.
        </p>
        <a
          href={OFFER_URL}
          target="_blank"
          rel="noopener"
          className="mt-4 inline-flex w-full items-center justify-center rounded-[10px] bg-fnl-primary px-7 py-4 text-[16px] font-semibold leading-none text-white transition-colors duration-[120ms] hover:bg-fnl-primary-press focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fnl-primary focus-visible:ring-offset-2 sm:w-auto"
        >
          See the workshop offer
        </a>
      </div>
    </FunnelShell>
  );
}
