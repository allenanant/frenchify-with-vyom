'use client';

// /results-page in Vyom's "Wall of Excellence" design (his 30 Nov 2026 doc).
// The results are the real uploads from /admin (content/wall-results/*.md),
// not the placeholder cards in his HTML. His screenshot and copy blocks
// (right click, Print Screen, Ctrl+P / Ctrl+S, clipboard wipe, blur veil) are
// left out on purpose: they break normal phone use and do not stop a camera.
// A plain watermark stays on each card.

import Link from 'next/link';
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { WALL_LEVELS, type WallLevel } from '@/lib/wall-levels';
import type { WallResultItem } from '@/lib/wall-results';
import { ReviewWidget } from './ResultsGallery';
import s from './WallOfExcellence.module.css';

type Filter = 'all' | WallLevel;

// Tab names from Vyom's design. The admin keeps its own short names.
const LABELS: Record<WallLevel, string> = {
  clb7: 'TEF CLB 7+',
  clb5: 'TEF CLB 5+',
  'tcf-clb7': 'TCF CLB 7+',
  'tcf-clb5': 'TCF CLB 5+',
};

const PAGE_SIZE = 8;
const CONSULT_HREF = '/contact';

const TICKER = [
  'TEF Canada',
  'TCF Canada',
  'CLB 5',
  'CLB 7+',
  'Real students',
  'Real results',
  'Official attestations',
  'Identity protected',
];

const POINTS = ['100% real results', 'Official TEF and TCF attestations', 'Student identity protected'];

const Check = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
);
const Arrow = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);
const ZoomIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <circle cx="11" cy="11" r="6.5" />
    <path d="M16 16l5 5M11 8v6M8 11h6" />
  </svg>
);

function usePrefs() {
  const [prefs, setPrefs] = useState({ reduce: false, fine: false });
  useEffect(() => {
    setPrefs({
      reduce: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
      fine: window.matchMedia('(hover: hover) and (pointer: fine)').matches,
    });
  }, []);
  return prefs;
}

function ResultCard({
  item,
  delay,
  tilt,
  onOpen,
}: {
  item: WallResultItem;
  delay: number;
  tilt: boolean;
  onOpen: () => void;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const tiltRef = useRef<HTMLSpanElement>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!('IntersectionObserver' in window)) {
      setInView(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setInView(true);
          io.disconnect();
        }
      },
      { threshold: 0.12 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const onMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!tilt || !ref.current || !tiltRef.current) return;
    const r = ref.current.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    tiltRef.current.style.transform = `rotateY(${x * 11}deg) rotateX(${-y * 11}deg) translateY(-4px)`;
    ref.current.style.setProperty('--sx', `${(x + 0.5) * 100}%`);
    ref.current.style.setProperty('--sy', `${(y + 0.5) * 100}%`);
  };
  const onLeave = () => {
    if (tiltRef.current) tiltRef.current.style.transform = '';
  };

  return (
    <button
      ref={ref}
      type="button"
      className={`${s.card} ${inView ? s.in : ''}`}
      style={{ '--d': `${delay}ms` } as CSSProperties}
      aria-label={`Open ${LABELS[item.level]} result`}
      onClick={onOpen}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
    >
      <span ref={tiltRef} className={s.tilt}>
        <span className={s.doc}>
          <span className={s.lv}>{LABELS[item.level]}</span>
          {/* Plain img, as on the old page: the results come from several
              hosts (GHL CDN, Google storage, /results). */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={item.src} alt={`Student result, ${LABELS[item.level]}`} loading="lazy" decoding="async" />
          <span className={s.wm} aria-hidden />
        </span>
        <span className={s.shine} aria-hidden />
        <span className={s.zoom} aria-hidden>
          <ZoomIcon />
        </span>
      </span>
    </button>
  );
}

export default function WallOfExcellence({ items }: { items: WallResultItem[] }) {
  const { reduce, fine } = usePrefs();
  const [filter, setFilter] = useState<Filter>('all');
  const [shown, setShown] = useState(PAGE_SIZE);
  const [open, setOpen] = useState<number | null>(null);
  const [fab, setFab] = useState(false);

  // A wall with no images gets no tab, as on the old page.
  const levels = WALL_LEVELS.filter((l) => items.some((i) => i.level === l));
  const list = filter === 'all' ? items : items.filter((i) => i.level === filter);
  const visible = list.slice(0, shown);

  /* sliding gold pill under the active tab */
  const segRef = useRef<HTMLDivElement>(null);
  const [slider, setSlider] = useState<{ x: number; w: number }>({ x: 0, w: 0 });
  const moveSlider = useCallback(() => {
    const btn = segRef.current?.querySelector<HTMLButtonElement>(`button[data-f="${filter}"]`);
    if (btn) setSlider({ x: btn.offsetLeft, w: btn.offsetWidth });
  }, [filter]);
  useLayoutEffect(() => {
    moveSlider();
  }, [moveSlider]);
  useEffect(() => {
    window.addEventListener('resize', moveSlider);
    document.fonts?.ready.then(moveSlider).catch(() => {});
    return () => window.removeEventListener('resize', moveSlider);
  }, [moveSlider]);

  const pick = (f: Filter, el: HTMLButtonElement) => {
    setFilter(f);
    setShown(PAGE_SIZE);
    el.scrollIntoView({ inline: 'center', block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
  };

  /* floating Book Consultation button */
  useEffect(() => {
    const onScroll = () => setFab(window.scrollY > 520);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  /* lightbox: Esc closes, arrows step, Tab stays inside, focus returns */
  const lastFocus = useRef<HTMLElement | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const isOpen = open !== null;
  const close = useCallback(() => setOpen(null), []);
  const step = useCallback(
    (d: number) => setOpen((i) => (i === null || list.length === 0 ? i : (i + d + list.length) % list.length)),
    [list.length]
  );
  const openAt = (i: number) => {
    lastFocus.current = document.activeElement as HTMLElement | null;
    setOpen(i);
  };

  useEffect(() => {
    if (!isOpen) return;
    closeRef.current?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowRight') step(1);
      else if (e.key === 'ArrowLeft') step(-1);
      else if (e.key === 'Tab' && dialogRef.current) {
        const f = Array.from(dialogRef.current.querySelectorAll<HTMLElement>('button'));
        if (!f.length) return;
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
      lastFocus.current?.focus?.();
    };
  }, [isOpen, close, step]);

  const current = open !== null ? list[open] : null;

  return (
    <div className={s.page}>
      <section className={s.hero}>
        <div className={`${s.orb} ${s.o1}`} aria-hidden />
        <div className={`${s.orb} ${s.o2}`} aria-hidden />
        <div className={`${s.orb} ${s.o3}`} aria-hidden />
        <div className={s.wrap}>
          <span className={s.pill}>
            <i aria-hidden />
            Proven Success Record
          </span>
          <h1 className={s.h1}>
            Wall of <span className={s.gold}>Excellence</span>
          </h1>
          <p className={s.sub}>Real results from real Frenchify students.</p>
          <ul className={s.pts}>
            {POINTS.map((p) => (
              <li key={p}>
                <span className={s.ck}>
                  <Check />
                </span>
                {p}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <div className={s.ticker} aria-hidden>
        <div className={s.track}>
          {[...TICKER, ...TICKER].map((w, i) => (
            <span key={i}>{w}</span>
          ))}
        </div>
      </div>

      <div className={s.wrap}>
        <div className={s.fbar}>
          <div className={s.seg} ref={segRef} role="group" aria-label="Filter results by level">
            <span
              className={s.slider}
              style={{ width: slider.w, transform: `translateX(${slider.x}px)` }}
              aria-hidden
            />
            {(['all', ...levels] as Filter[]).map((f) => (
              <button
                key={f}
                type="button"
                data-f={f}
                className={filter === f ? s.on : undefined}
                aria-pressed={filter === f}
                onClick={(e) => pick(f, e.currentTarget)}
              >
                {f === 'all' ? 'All Results' : LABELS[f]}
              </button>
            ))}
          </div>
        </div>

        {list.length === 0 ? (
          <p className={s.empty}>We will add new results here soon.</p>
        ) : (
          <section className={s.grid} aria-label="Student results">
            {visible.map((item, i) => (
              <ResultCard
                // filter in the key: a new tab replays the reveal, as in Vyom's page
                key={`${filter}-${i}-${item.src}`}
                item={item}
                delay={(i % PAGE_SIZE) * 70}
                tilt={fine && !reduce}
                onOpen={() => openAt(i)}
              />
            ))}
          </section>
        )}

        {list.length > shown && (
          <div className={s.more}>
            <button type="button" className={s.btn2} onClick={() => setShown((n) => n + PAGE_SIZE)}>
              Show more results
            </button>
          </div>
        )}

        <div className={s.reviews}>
          <ReviewWidget />
        </div>

        <section className={s.cta} id="cta">
          <div>
            <h2>Ready to join the winners?</h2>
            <p>Book a free consultation and get a clear plan for your level.</p>
          </div>
          <div className={s.ctaBtns}>
            <Link className={s.btn} href={CONSULT_HREF}>
              Book Consultation <Arrow />
            </Link>
            <Link className={s.ghost} href="/courses">
              Explore Programs
            </Link>
          </div>
        </section>
        <div className={s.bottomSpace} />
      </div>

      <Link className={`${s.btn} ${s.fab} ${fab ? s.show : ''}`} href={CONSULT_HREF} tabIndex={fab ? 0 : -1} aria-hidden={!fab}>
        Book Consultation
      </Link>

      {current && open !== null && (
        <div
          className={s.lb}
          role="dialog"
          aria-modal="true"
          aria-label="Result preview"
          onClick={(e) => {
            if (e.target === e.currentTarget) close();
          }}
        >
          <div className={s.lbIn} ref={dialogRef}>
            <button ref={closeRef} type="button" className={`${s.lbBtn} ${s.lbClose}`} aria-label="Close" onClick={close}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden>
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
            <button type="button" className={`${s.lbBtn} ${s.lbPrev}`} aria-label="Previous result" onClick={() => step(-1)}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M15 5l-7 7 7 7" />
              </svg>
            </button>
            <div className={s.lbDoc}>
              <span className={s.lv}>{LABELS[current.level]}</span>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={current.src} alt={`Student result, ${LABELS[current.level]}`} />
              <span className={s.wm} aria-hidden />
            </div>
            <button type="button" className={`${s.lbBtn} ${s.lbNext}`} aria-label="Next result" onClick={() => step(1)}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M9 5l7 7-7 7" />
              </svg>
            </button>
            <p className={s.cap}>
              {LABELS[current.level]} · {open + 1} / {list.length}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
