'use client';

// The session clock keeps late arrivals and returning viewers at the same point.
// Browsers can require a tap before playing sound.
import { useCallback, useEffect, useRef, useState } from 'react';
import { BookOpen, Gift, Maximize, Minimize, Volume2, VolumeX } from 'lucide-react';
import WorkshopPanel from './WorkshopPanel';
import { availableOfferCount } from './WorkshopOffers';
import WorkshopAttendance from './WorkshopAttendance';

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
  const [clock, setClock] = useState(serverNowMs);
  const [panelOpen, setPanelOpen] = useState(true);
  const [offerCount, setOfferCount] = useState(0);
  const offersAvailable = offerCount > 0;
  useEffect(() => {
    if (offersAvailable) setPanelOpen(true);
  }, [offersAvailable]);
  const [expanded, setExpanded] = useState(false);
  const msToStart = startsAtMs - clock;
  const elapsed = Math.max(0, Math.min(durationSec, (clock - startsAtMs) / 1000));
  // The Boxing Day announcement applies only on December 27 in Montreal.
  const showOffer = clock >= Date.parse('2026-12-27T00:00:00-05:00')
    && clock < Date.parse('2026-12-28T00:00:00-05:00');
  const [muted, setMuted] = useState(false);
  const [soundPrompt, setSoundPrompt] = useState(false);
  const [stopped, setStopped] = useState(false);
  const [playbackStarted, setPlaybackStarted] = useState(false);
  const [failed, setFailed] = useState(false);

  const now = useCallback(() => Date.now() + skewRef.current, []);
  const liveOffset = useCallback(
    () => Math.min(Math.max(0, (now() - startsAtMs) / 1000), durationSec),
    [now, startsAtMs, durationSec]
  );

  // A badly set device clock must not put a viewer in the wrong place.
  useEffect(() => {
    const syncFullScreen = () => setExpanded(document.fullscreenElement === boxRef.current);
    document.addEventListener('fullscreenchange', syncFullScreen);
    const skew = serverNowMs - Date.now();
    skewRef.current = Math.abs(skew) > MAX_TRUSTED_SKEW_MS ? skew : 0;
    return () => document.removeEventListener('fullscreenchange', syncFullScreen);
  }, [serverNowMs]);

  // One clock for the whole page: countdown, start and end.
  useEffect(() => {
    const tick = () => {
      const t = now();
      setClock(t);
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
          setSoundPrompt(false);
          setStopped(false);
          return;
        } catch {
          // Sound blocked until the viewer taps. Fall through to muted.
        }
      }
      video.muted = true;
      setMuted(true);
      setSoundPrompt(withSound);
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
      setSoundPrompt(false);
    }
  };

  const fullScreen = async () => {
    const box = boxRef.current;
    if (!box) return;
    if (document.fullscreenElement) {
      await document.exitFullscreen();
    } else if (expanded) {
      setExpanded(false);
    } else {
      // Use the browser viewport when native fullscreen is unavailable on mobile.
      setExpanded(true);
      if (document.fullscreenEnabled) {
        await box.requestFullscreen().catch(() => {});
      }
    }
  };

  const control = 'flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.07] text-white transition-colors hover:bg-white/15 disabled:opacity-40';

  return (
    <div className="flex h-full flex-col overflow-y-auto bg-[#0c1524] px-3 pb-3 text-white sm:px-5 sm:pb-5 lg:px-6 lg:pb-6">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-2 py-3 sm:py-4 lg:py-5">
        <div className="flex items-center gap-2.5">
          <img src="/brand/icon-32.png" width={32} height={32} alt="" className="rounded-md" />
          <span className="font-display text-[19px] font-bold tracking-tight">Frenchify</span>
        </div>
        <div className="order-last flex w-full items-center gap-3 sm:order-none sm:w-auto sm:flex-1 sm:border-l sm:border-white/15 sm:pl-5">
          <h1 className="text-[15px] font-semibold tracking-tight sm:text-[17px]">French for PR Masterclass</h1>
        </div>
        {phase !== 'ended' && <WorkshopAttendance startsAtMs={startsAtMs} playbackStarted={playbackStarted} />}
        {showOffer && (
          <div className="order-last flex w-full items-center justify-center gap-2 rounded-xl border border-[#f5ce7b]/25 bg-[#f5ce7b]/10 px-2 py-2 text-[#ffe0a1] sm:w-auto sm:px-3">
            <Gift size={19} className="shrink-0" aria-hidden />
            <div className="text-center text-[12px] font-semibold leading-[1.35] lg:text-[13px]">
              Boxing Day offers available today
              <span className="text-[12px] font-medium text-white lg:text-[13px]"> · Huge discounts</span>
            </div>
          </div>
        )}
      </header>
      <div className={`grid flex-1 gap-4 lg:min-h-0 lg:gap-5 ${panelOpen ? 'lg:grid-cols-[minmax(0,1fr)_clamp(320px,26vw,400px)]' : 'grid-cols-1'}`}>
        <div className="flex min-h-0 min-w-0 flex-col gap-3 lg:gap-4">
          <div
            ref={boxRef}
            className={`select-none overflow-hidden bg-black ${expanded
              ? 'fixed inset-0 z-10'
              : 'relative aspect-video w-full rounded-[18px] ring-1 ring-white/10 lg:aspect-auto lg:min-h-0 lg:flex-1'}`}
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
              onTimeUpdate={event => {
                if (showOffer && phase === 'live') {
                  const count = availableOfferCount(event.currentTarget.currentTime);
                  if (count > offerCount) setOfferCount(count);
                }
              }}
              onPause={onPause}
              onPlaying={() => {
                setPlaybackStarted(true);
                setStopped(false);
                setMuted(videoRef.current?.muted ?? false);
              }}
              onEnded={() => setPhase('ended')}
              className={`absolute inset-0 h-full w-full bg-black object-contain ${phase === 'live' ? '' : 'opacity-30'}`}
            />

            {phase === 'before' ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[radial-gradient(ellipse_at_top_left,#23496a,#11253d_48%,#0c1626)] p-4 text-center text-white sm:gap-3 sm:p-6">
                <img src="/brand/vyom-portrait-380.webp" width={88} height={88} alt=""
                  className="mb-3 hidden h-[88px] w-[88px] rounded-full object-cover object-top ring-4 ring-white/15 sm:block" />
                {msToStart <= 24 * 3600_000 ? (
                  <>
                    <p className="text-[15px] font-medium text-slate-100 sm:text-[18px]">The session starts in</p>
                    <p className="font-display text-[38px] font-bold leading-none tabular-nums sm:text-[68px]">
                      {formatCountdown(msToStart)}
                    </p>
                  </>
                ) : (
                  <p className="text-[15px] font-semibold sm:text-[18px]">The next session starts on</p>
                )}
                <p className="max-w-[650px] text-balance text-[12px] leading-[1.5] text-white/80 sm:text-[15px]">{startsLabel}</p>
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

            {phase === 'live' && !failed && !stopped && soundPrompt ? (
              <button
                type="button"
                onClick={() => void joinLive(true)}
                className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full bg-white px-5 py-3 text-[15px] font-bold text-black shadow-lg sm:px-7 sm:py-4 sm:text-[17px]"
              >
                🔊 Tap to turn on the sound
              </button>
            ) : null}

            {failed ? (
              <div className="absolute inset-0 flex items-center justify-center bg-black/90 p-6 text-center">
                <p className="text-[16px] font-semibold leading-[1.5] text-white">
                  The video could not load. Refresh this page.
                </p>
              </div>
            ) : null}
            {expanded && (
              <div className="absolute bottom-4 right-4 flex gap-2">
                {offersAvailable && (
                  <button type="button" onClick={fullScreen}
                    className="flex h-11 items-center gap-2 rounded-full bg-[#ffda89] px-4 text-sm font-semibold text-[#183958]">
                    <Gift size={17} aria-hidden /> View offers
                  </button>
                )}
                <button type="button" className={control} disabled={phase !== 'live' || failed} onClick={toggleSound} aria-label={muted ? 'Turn on sound' : 'Mute sound'}>
                  {muted ? <VolumeX size={19} /> : <Volume2 size={19} />}
                </button>
                <button type="button" className={control} onClick={fullScreen} aria-label="Exit full screen">
                  <Minimize size={19} />
                </button>
              </div>
            )}
          </div>
          <div className="flex shrink-0 items-center justify-between gap-2 px-1 pb-1">
            <div className="flex min-w-0 items-center gap-3">
              <img src="/brand/vyom-portrait-380.webp" alt="" width={42} height={42}
                className="h-10 w-10 rounded-full object-cover object-top ring-1 ring-white/20 sm:h-11 sm:w-11" />
              <div className="min-w-0">
                <p className="text-[14px] font-semibold sm:text-[15px]">Vyom Sharma</p>
                <p className="text-xs text-slate-400">Host</p>
              </div>
            </div>
            <div className="hidden items-center gap-2 text-[13px] font-medium tabular-nums text-slate-300 sm:flex">
              {formatCountdown(elapsed * 1000)} <span className="text-slate-500">/</span> {formatCountdown(durationSec * 1000)}
            </div>
            <div className="flex items-center gap-2">
              <button type="button" className={control} onClick={toggleSound} disabled={phase !== 'live' || failed}
                title={muted ? 'Turn on sound' : 'Mute sound'} aria-label={muted ? 'Turn on sound' : 'Mute sound'}>
                {muted ? <VolumeX size={19} /> : <Volume2 size={19} />}
              </button>
              <button type="button" className={control} onClick={fullScreen} title="Full screen" aria-label="Full screen">
                <Maximize size={18} />
              </button>
              <button type="button" aria-expanded={panelOpen} aria-controls="workshop-panel"
                aria-label={panelOpen ? 'Hide workshop panel' : 'Show workshop panel'}
                title={panelOpen ? 'Hide workshop panel' : 'Show workshop panel'}
                className={`flex h-11 items-center justify-center gap-2 rounded-full px-3.5 text-[13px] font-semibold transition-colors ${panelOpen ? 'bg-[#d6e6fb] text-[#183958] hover:bg-white' : 'bg-white/10 text-white hover:bg-white/20'}`}
                onClick={() => setPanelOpen(open => !open)}>
                {offersAvailable ? <Gift size={18} aria-hidden /> : <BookOpen size={18} aria-hidden />}
                <span className="hidden sm:inline">{offersAvailable ? 'Workshop offers' : 'FAQs & questions'}</span>
              </button>
            </div>
          </div>
        </div>
        <div className={`min-h-0 ${panelOpen ? 'h-[max(320px,calc(100dvh-56vw-234px))] lg:h-auto' : 'hidden'}`}>
          <WorkshopPanel elapsed={formatCountdown(elapsed * 1000)} offerCount={offerCount} onClose={() => setPanelOpen(false)} />
        </div>
      </div>
    </div>
  );
}
