'use client';

/**
 * The workshop repeat, played like a live webinar (Allen, 13 Dec 2026).
 *
 * Everyone watches the same moment: a viewer who joins 20 minutes after the
 * start lands 20 minutes into the recording. There is no seek bar, no pause
 * button and no download menu, only sound and full screen. If the video stops
 * (a background tab, a phone lock), a tap joins again at the current point.
 *
 * Browsers block sound on a page the viewer has not tapped yet, so the video
 * starts muted when it must and shows one large "turn on the sound" button.
 *
 * The stream is the same AES-128 HLS as HlsPlayer (tickets from the VPS, see
 * app/webinar-repeat/page.tsx). This file only changes how it plays.
 */

import { useCallback, useEffect, useRef, useState } from 'react';

type Props = {
  ticketUrl: string;
  poster?: string;
  title: string;
  /** Session start, ms since epoch, from the encore slot in schedule.json. */
  startsAtMs: number;
  /** Length of the recording in seconds (replay.json). */
  durationSec: number;
  /** "Sunday 13th December 2026 | 8:00 PM (Montreal Time, ...)" */
  startsLabel: string;
  /** Server clock at render. Used only when the device clock is clearly wrong. */
  serverNowMs: number;
};

type Phase = 'before' | 'live' | 'ended';

/** If the device clock is off by more than this, trust the server instead. */
const MAX_TRUSTED_SKEW_MS = 60_000;
/** How far a viewer may drift from the live point before we pull them back. */
const MAX_DRIFT_SEC = 30;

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

function phaseFor(nowMs: number, startsAtMs: number, durationSec: number): Phase {
  const offset = (nowMs - startsAtMs) / 1000;
  if (offset < 0) return 'before';
  if (offset >= durationSec - 1) return 'ended';
  return 'live';
}

function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

export default function LiveReplayPlayer({
  ticketUrl,
  poster,
  title,
  startsAtMs,
  durationSec,
  startsLabel,
  serverNowMs,
}: Props) {
  const boxRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const skewRef = useRef(0);

  const [phase, setPhase] = useState<Phase>(() => phaseFor(serverNowMs, startsAtMs, durationSec));
  const [msToStart, setMsToStart] = useState(() => startsAtMs - serverNowMs);
  const [muted, setMuted] = useState(false);
  const [stopped, setStopped] = useState(false);
  const [failed, setFailed] = useState(false);

  const now = useCallback(() => Date.now() + skewRef.current, []);
  const liveOffset = useCallback(
    () => Math.min(Math.max(0, (now() - startsAtMs) / 1000), durationSec),
    [now, startsAtMs, durationSec]
  );

  // A badly set device clock must not put a viewer in the wrong place.
  useEffect(() => {
    const skew = serverNowMs - Date.now();
    skewRef.current = Math.abs(skew) > MAX_TRUSTED_SKEW_MS ? skew : 0;
  }, [serverNowMs]);

  // One clock for the whole page: countdown, start and end.
  useEffect(() => {
    const tick = () => {
      const t = now();
      setMsToStart(startsAtMs - t);
      setPhase((prev) => {
        const next = phaseFor(t, startsAtMs, durationSec);
        // Never go back from "ended" to "live" on a clock wobble.
        return prev === 'ended' ? 'ended' : next;
      });
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [now, startsAtMs, durationSec]);

  /** Jump to the live point and play, with sound if the browser allows it. */
  const joinLive = useCallback(
    async (withSound: boolean) => {
      const video = videoRef.current;
      if (!video) return;
      const target = liveOffset();
      if (Math.abs(video.currentTime - target) > 3) {
        try {
          video.currentTime = target;
        } catch {
          // Not seekable yet; the drift check fixes it once it is.
        }
      }
      if (withSound) {
        video.muted = false;
        try {
          await video.play();
          setMuted(false);
          setStopped(false);
          return;
        } catch {
          // Sound blocked until the viewer taps. Fall through to muted.
        }
      }
      video.muted = true;
      setMuted(true);
      try {
        await video.play();
        setStopped(false);
      } catch {
        setStopped(true);
      }
    },
    [liveOffset]
  );

  // Load the stream only while the session is live.
  useEffect(() => {
    if (phase !== 'live' || !ticketUrl) return;
    const video = videoRef.current;
    if (!video) return;

    let destroyed = false;
    let hls: import('hls.js').default | null = null;

    (async () => {
      const [{ default: Hls }, src] = await Promise.all([import('hls.js'), fetchSrc(ticketUrl)]);
      if (destroyed) return;

      if (Hls.isSupported()) {
        hls = new Hls({
          startPosition: liveOffset(),
          abrEwmaDefaultEstimate: 900_000,
          capLevelToPlayerSize: true,
          startFragPrefetch: true,
          maxBufferLength: 60,
          maxMaxBufferLength: 120,
          backBufferLength: 30,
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
        hls.on(Hls.Events.MANIFEST_PARSED, () => {
          if (!destroyed) void joinLive(true);
        });
        hls.loadSource(src);
        hls.attachMedia(video);
      } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
        // Safari on iPhone plays HLS itself.
        video.addEventListener(
          'loadedmetadata',
          () => {
            if (!destroyed) void joinLive(true);
          },
          { once: true }
        );
        video.src = src;
      } else {
        setFailed(true);
      }
    })().catch(() => setFailed(true));

    return () => {
      destroyed = true;
      hls?.destroy();
      video.removeAttribute('src');
      video.load();
    };
  }, [phase, ticketUrl, liveOffset, joinLive]);

  // Keep everyone on the live point. A short stall is fine; a long one is pulled back.
  useEffect(() => {
    if (phase !== 'live') return;
    const id = window.setInterval(() => {
      const video = videoRef.current;
      if (!video || video.paused || video.seeking || video.readyState < 2) return;
      const target = liveOffset();
      if (Math.abs(video.currentTime - target) > MAX_DRIFT_SEC) video.currentTime = target;
    }, 5000);
    return () => window.clearInterval(id);
  }, [phase, liveOffset]);

  const onPause = () => {
    const video = videoRef.current;
    if (phase === 'live' && video && !video.ended) setStopped(true);
  };

  const toggleSound = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.muted) {
      void joinLive(true);
    } else {
      video.muted = true;
      setMuted(true);
    }
  };

  const fullScreen = () => {
    const box = boxRef.current;
    const video = videoRef.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
    if (document.fullscreenElement) {
      void document.exitFullscreen();
    } else if (box?.requestFullscreen) {
      void box.requestFullscreen().catch(() => video?.webkitEnterFullscreen?.());
    } else {
      video?.webkitEnterFullscreen?.();
    }
  };

  return (
    <div
      ref={boxRef}
      className="relative h-full w-full select-none bg-black"
      // No right-click menu, so there is no "Save video as".
      onContextMenu={(e) => e.preventDefault()}
    >
      <video
        ref={videoRef}
        title={title}
        poster={poster}
        playsInline
        preload="none"
        controlsList="nodownload noremoteplayback noplaybackrate"
        disablePictureInPicture
        disableRemotePlayback
        onPause={onPause}
        onPlaying={() => setStopped(false)}
        onEnded={() => setPhase('ended')}
        className={`absolute inset-0 h-full w-full bg-black object-contain ${phase === 'live' ? '' : 'opacity-40'}`}
      />

      {phase === 'before' ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center text-white">
          {msToStart <= 24 * 3600_000 ? (
            <>
              <p className="text-[18px] font-semibold">The session starts in</p>
              <p className="font-display text-[56px] font-extrabold leading-none tabular-nums sm:text-[72px]">
                {formatCountdown(msToStart)}
              </p>
            </>
          ) : (
            <p className="text-[18px] font-semibold">The next session starts on</p>
          )}
          <p className="max-w-[560px] text-[15px] leading-[1.5] text-white/80">{startsLabel}</p>
        </div>
      ) : null}

      {phase === 'ended' ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-6 text-center text-white">
          <p className="text-[22px] font-bold">The session has ended.</p>
          <p className="text-[16px] text-white/80">Thank you for watching.</p>
        </div>
      ) : null}

      {phase === 'live' && !failed && stopped ? (
        <button
          type="button"
          onClick={() => void joinLive(true)}
          className="absolute inset-0 flex items-center justify-center bg-black/50"
        >
          <span className="whitespace-nowrap rounded-full bg-white px-5 py-3 text-[15px] font-bold text-black shadow-lg sm:px-7 sm:py-4 sm:text-[17px]">
            ▶ Tap to join the session
          </span>
        </button>
      ) : null}

      {phase === 'live' && !failed && !stopped && muted ? (
        <button
          type="button"
          onClick={() => void joinLive(true)}
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full bg-white px-5 py-3 text-[15px] font-bold text-black shadow-lg sm:px-7 sm:py-4 sm:text-[17px]"
        >
          🔊 Tap to turn on the sound
        </button>
      ) : null}

      {phase === 'live' && !failed ? (
        <div className="absolute bottom-2 right-2 flex gap-1.5 sm:bottom-3 sm:right-3 sm:gap-2">
          <button
            type="button"
            onClick={toggleSound}
            aria-label={muted ? 'Turn on the sound' : 'Turn off the sound'}
            className="rounded-full bg-black/70 px-3 py-1 text-[12px] font-semibold text-white hover:bg-black/90 sm:px-4 sm:py-2 sm:text-[14px]"
          >
            {muted ? 'Sound off' : 'Sound on'}
          </button>
          <button
            type="button"
            onClick={fullScreen}
            aria-label="Full screen"
            className="rounded-full bg-black/70 px-3 py-1 text-[12px] font-semibold text-white hover:bg-black/90 sm:px-4 sm:py-2 sm:text-[14px]"
          >
            Full screen
          </button>
        </div>
      ) : null}

      {failed ? (
        <div className="absolute inset-0 flex items-center justify-center bg-black/90 p-6 text-center">
          <p className="text-[16px] font-semibold leading-[1.5] text-white">
            The video could not load. Refresh this page.
          </p>
        </div>
      ) : null}
    </div>
  );
}
