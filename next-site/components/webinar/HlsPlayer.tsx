'use client';

/**
 * On-demand HLS player for the workshop repeat.
 *
 * The recording is served as HLS from the VPS (720p and 480p, 4 second
 * segments), never as one MP4, so there is no single file to save and the
 * player can drop to 480p on a slow connection instead of stalling.
 *
 * hls.js is loaded only on this page, after mount. Where the browser cannot
 * run hls.js (older iPhones), Safari plays the same playlist natively.
 *
 * The buffer settings are tuned for a far server (Mumbai to Canada is about
 * 200 ms): start on the lower rung so play begins fast, then read up to a
 * minute ahead so a slow patch does not reach the viewer.
 */

import { useEffect, useRef, useState } from 'react';

type Props = {
  /**
   * Ticket endpoint on the VPS. It answers only this site, and returns a
   * playlist URL that works for a few hours. The segments are AES-128
   * encrypted, and the key is served only with a valid ticket.
   */
  ticketUrl: string;
  poster?: string;
  title: string;
};

async function fetchSrc(ticketUrl: string): Promise<string> {
  for (let attempt = 0; attempt < 4; attempt += 1) {
    try {
      const res = await fetch(ticketUrl, { cache: 'no-store', credentials: 'omit' });
      if (res.ok) {
        const data = (await res.json()) as { src?: string };
        if (data.src) return data.src;
      }
    } catch {
      // Network blip: try again below.
    }
    await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
  }
  throw new Error('ticket');
}

export default function HlsPlayer({ ticketUrl, poster, title }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !ticketUrl) return;

    let destroyed = false;
    let hls: import('hls.js').default | null = null;

    (async () => {
      const [{ default: Hls }, src] = await Promise.all([import('hls.js'), fetchSrc(ticketUrl)]);
      if (destroyed) return;

      if (Hls.isSupported()) {
        hls = new Hls({
          // Start at about 480p, then step up when the line proves it can.
          abrEwmaDefaultEstimate: 900_000,
          capLevelToPlayerSize: true,
          startFragPrefetch: true,
          maxBufferLength: 60,
          maxMaxBufferLength: 120,
          backBufferLength: 60,
          fragLoadingMaxRetry: 6,
          fragLoadingRetryDelay: 500,
          manifestLoadingMaxRetry: 4,
          levelLoadingMaxRetry: 4,
        });
        let mediaRecoveries = 0;
        hls.on(Hls.Events.ERROR, (_event, data) => {
          if (!data.fatal || !hls) return;
          if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
            hls.startLoad();
          } else if (data.type === Hls.ErrorTypes.MEDIA_ERROR && mediaRecoveries < 3) {
            mediaRecoveries += 1;
            hls.recoverMediaError();
          } else {
            setFailed(true);
            hls.destroy();
            hls = null;
          }
        });
        hls.loadSource(src);
        hls.attachMedia(video);
      } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
        video.src = src;
      } else {
        setFailed(true);
      }
    })().catch(() => setFailed(true));

    return () => {
      destroyed = true;
      hls?.destroy();
    };
  }, [ticketUrl]);

  return (
    <div
      className="relative h-full w-full"
      // No right-click menu, so there is no "Save video as".
      onContextMenu={(e) => e.preventDefault()}
    >
      <video
        ref={videoRef}
        title={title}
        poster={poster}
        controls
        playsInline
        preload="metadata"
        controlsList="nodownload noremoteplayback"
        draggable={false}
        onDragStart={(e) => e.preventDefault()}
        style={{ WebkitTouchCallout: 'none' }}
        disableRemotePlayback
        className="absolute inset-0 h-full w-full bg-black"
      />
      {failed ? (
        <div className="absolute inset-0 flex items-center justify-center bg-fnl-ink-bg/90 p-6">
          <p className="text-[16px] font-semibold leading-[1.5] text-white">
            The video could not load. Please refresh this page.
          </p>
        </div>
      ) : null}
    </div>
  );
}
