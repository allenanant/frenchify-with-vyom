'use client';

// The session clock keeps late arrivals and returning viewers at the same point.
// Browsers can require a tap before playing sound.
import { useCallback, useEffect, useRef, useState } from 'react';

type Props = {
  videoUrl: string;
  poster?: string;
  title: string;
  /** Session start, ms since epoch, from the encore slot in schedule.json. */
  startsAtMs: number;
  /** Length of the recording in seconds (replay.json). */
  durationSec: number;
  startsLabel: string;
  /** Server clock at render. Used only when the device clock is clearly wrong. */
  serverNowMs: number;
};

type Phase = 'before' | 'live' | 'ended';

/** If the device clock is off by more than this, trust the server instead. */
const MAX_TRUSTED_SKEW_MS = 60_000;
/** How far a viewer may drift from the live point before we pull them back. */
const MAX_DRIFT_SEC = 3;

function phaseFor(nowMs: number, startsAtMs: number, durationSec: number): Phase {
  const offset = (nowMs - startsAtMs) / 1000;
  if (offset < 0) return 'before';
  if (offset >= durationSec) return 'ended';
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
  videoUrl,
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
  const [canFullScreen, setCanFullScreen] = useState(false);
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
    setCanFullScreen(document.fullscreenEnabled);
    const skew = serverNowMs - Date.now();
    skewRef.current = Math.abs(skew) > MAX_TRUSTED_SKEW_MS ? skew : 0;
  }, [serverNowMs]);

  // One clock for the whole page: countdown, start and end.
  useEffect(() => {
    const tick = () => {
      const t = now();
      setMsToStart(Math.max(0, startsAtMs - t));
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
      if (target >= durationSec) return;
      if (video.readyState >= 1 && Math.abs(video.currentTime - target) > 1) {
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
    [liveOffset, durationSec]
  );

  // Preload the opening while the direct replay page counts down. On mobile,
  // play() also starts loading when the browser ignores the preload hint.
  useEffect(() => {
    if (phase !== 'live') return;
    void joinLive(true);
  }, [phase, joinLive]);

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
    if (phase !== 'live' || !video || video.ended || video.error) return;
    if (document.hidden) {
      setStopped(true);
    } else {
      void joinLive(!video.muted);
    }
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
    if (document.fullscreenElement) {
      void document.exitFullscreen();
    } else if (box?.requestFullscreen) {
      // Native video fullscreen on iOS exposes pause and seek controls.
      void box.requestFullscreen().catch(() => setCanFullScreen(false));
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
        src={phase === 'ended' ? undefined : videoUrl}
        preload={phase === 'live' || msToStart < 60_000 ? 'auto' : 'none'}
        onLoadedMetadata={() => {
          const video = videoRef.current;
          if (phase === 'live' && video && liveOffset() > 1) video.currentTime = liveOffset();
        }}
        onError={() => setFailed(true)}
        controlsList="nodownload noremoteplayback noplaybackrate"
        disablePictureInPicture
        disableRemotePlayback
        onPause={onPause}
        onPlaying={() => {
          setStopped(false);
          setMuted(videoRef.current?.muted ?? false);
        }}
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
          {canFullScreen ? (
            <button
              type="button"
              onClick={fullScreen}
              aria-label="Full screen"
              className="rounded-full bg-black/70 px-3 py-1 text-[12px] font-semibold text-white hover:bg-black/90 sm:px-4 sm:py-2 sm:text-[14px]"
            >
              Full screen
            </button>
          ) : null}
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
