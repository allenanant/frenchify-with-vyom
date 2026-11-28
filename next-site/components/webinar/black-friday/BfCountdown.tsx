'use client';

import { Fragment, useEffect, useRef, useState } from 'react';

/**
 * The live clocks and expiry redirect on the Black Friday page: the short
 * "Starts in 3 days, 13 hours" line under the hero, the big digits in the
 * final section, and (on /black-friday-webinar/ only) the live-now banner that
 * auto-redirects to the webinar room once the start time arrives.
 *
 * All clocks start from `renderedAt`, the server's clock when it rendered the
 * page, so the first client render matches the server HTML exactly (no
 * hydration mismatch). The real clock takes over on mount.
 */

function split(ms: number) {
  const t = Math.max(0, Math.floor(ms / 1000));
  return {
    d: Math.floor(t / 86400),
    h: Math.floor((t % 86400) / 3600),
    m: Math.floor((t % 3600) / 60),
    s: t % 60,
  };
}

const pad = (n: number) => String(n).padStart(2, '0');
const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;

function useNow(renderedAt: number, everyMs: number) {
  const [now, setNow] = useState(renderedAt);
  useEffect(() => {
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), everyMs);
    return () => window.clearInterval(id);
  }, [everyMs]);
  return now;
}

/**
 * Black Friday page only: once the workshop starts, show an above-the-fold
 * fallback "Join the workshop now" link and redirect automatically after
 * `redirectDelaySeconds` (default 3s). Guarded by a single ref so it fires at
 * most once and still completes cleanly under React StrictMode.
 */
export function BfLiveRedirect({
  targetIso,
  renderedAt,
  joinUrl,
  redirectOnExpiry = true,
  redirectDelaySeconds = 3,
}: {
  targetIso: string;
  renderedAt: number;
  joinUrl: string;
  redirectOnExpiry?: boolean;
  redirectDelaySeconds?: number;
}) {
  const now = useNow(renderedAt, 1000);
  const targetMs = Date.parse(targetIso);
  const expired = !Number.isNaN(targetMs) && now >= targetMs;
  const redirected = useRef(false);

  useEffect(() => {
    if (!expired || !redirectOnExpiry || !joinUrl || redirected.current) return;
    const id = window.setTimeout(() => {
      if (redirected.current) return;
      redirected.current = true;
      window.location.href = joinUrl;
    }, Math.max(0, redirectDelaySeconds) * 1000);
    return () => window.clearTimeout(id);
  }, [expired, redirectOnExpiry, joinUrl, redirectDelaySeconds]);

  if (!expired || !joinUrl) return null;

  return (
    <div className="wrap bfp-live-wrap" role="status" aria-live="polite">
      <div className="bfp-live-banner">
        <div className="bfp-live-copy">
          <p className="bfp-live-kicker">
            <span className="bfp-live-dot" aria-hidden="true" />
            We&apos;re live now
          </p>
          <p className="bfp-live-text">
            Taking you to the live workshop automatically. If nothing happens, tap below to join now.
          </p>
        </div>
        <a href={joinUrl} className="cta bfp-live-cta">
          <span>Join the workshop now</span>
          <span className="cta-arrow" aria-hidden="true">
            <svg width={18} height={18} aria-hidden="true">
              <use href="#bfp-i-arrow" />
            </svg>
          </span>
        </a>
      </div>
    </div>
  );
}

/** "Starts in 3 days, 13 hours" or, once the session starts, "Live now". */
export function BfStartsIn({ targetIso, renderedAt }: { targetIso: string; renderedAt: number }) {
  const now = useNow(renderedAt, 30_000);
  const ms = Date.parse(targetIso) - now;
  if (ms <= 0) return <>Live now</>;
  const { d, h, m } = split(ms);
  const phrase = d > 0 ? `${plural(d, 'day')}, ${plural(h, 'hour')}` : `${plural(h, 'hour')}, ${plural(m, 'minute')}`;
  return <>Starts in {phrase}</>;
}

/** The big gold digits. A digit that changes drops in (see .bfp-tick). */
export function BfCountdownDigits({
  targetIso,
  renderedAt,
  joinUrl = '',
}: {
  targetIso: string;
  renderedAt: number;
  joinUrl?: string;
}) {
  const now = useNow(renderedAt, 1000);
  const targetMs = Date.parse(targetIso);
  const ms = targetMs - now;
  const expired = !Number.isNaN(targetMs) && now >= targetMs;
  const { d, h, m, s } = split(ms);
  const units: [string, number][] = [
    ['days', d],
    ['hours', h],
    ['minutes', m],
    ['seconds', s],
  ];

  return (
    <>
      <p className="eyebrow">{ms > 0 ? 'Workshop starts in' : 'The workshop is live now'}</p>
      <div className="cd" role="timer" aria-live="off">
        {units.map(([label, value], i) => (
          <Fragment key={label}>
            {i > 0 && (
              <span className="cd-colon" aria-hidden="true">
                :
              </span>
            )}
            <div className="cd-unit">
              {/* The key makes React swap the span when the value changes,
                  which replays the drop-in animation. */}
              <span key={value} className="cd-num bfp-tick">
                {pad(value)}
              </span>
              <span className="cd-label">{label}</span>
            </div>
          </Fragment>
        ))}
      </div>
      {expired && joinUrl && (
        <div className="bfp-live-fallback">
          <p className="bfp-live-note">Taking you in automatically, or join directly:</p>
          <a href={joinUrl} className="cta">
            <span>Join the workshop now</span>
            <span className="cta-arrow" aria-hidden="true">
              <svg width={18} height={18} aria-hidden="true">
                <use href="#bfp-i-arrow" />
              </svg>
            </span>
          </a>
        </div>
      )}
    </>
  );
}
