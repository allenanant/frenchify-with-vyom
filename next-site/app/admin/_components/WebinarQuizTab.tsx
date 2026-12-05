'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Loader2,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import { QUIZ_QUESTIONS, type QuizQuestionId } from '@/lib/webinar-quiz';
import {
  adCampaign,
  adId,
  adName,
  adPlatform,
  adSet,
  answerCell,
  answeredCount,
  dailyFunnel,
  excelSerialDay,
  excelSerialIst,
  fmtPct,
  fullName,
  funnelCounts,
  istDateTime,
  istDayKey,
  istDayLabel,
  istTime,
  mergeRepeatClicks,
  pct,
  questionCount,
  QUESTION_TITLES,
  SHORT_ANSWERS,
  testReason,
  topAnswers,
  type AdminQuizRow,
} from '@/lib/webinar-quiz-admin';
import { downloadXlsx, type XlsxCell } from '@/lib/xlsx-lite';

/**
 * Website Admin → Quiz answers. Every answer from /quiz-webinar/ in three
 * views: one row per person, the funnel per day, and the top answers.
 *
 * Admins only (the API checks), because the rows hold leads' contact details.
 * The page reads the database live on every load and checks again every
 * 60 seconds while the tab is open, so new answers from the ads show up on
 * their own. Counting rules live in lib/webinar-quiz-admin.ts.
 */

type View = 'answers' | 'funnel' | 'top';
type YesNo = 'all' | 'yes' | 'no';
type Filters = {
  q: string;
  from: string;
  to: string;
  goal: string;
  level: string;
  finished: YesNo;
  sent: YesNo;
  platform: string;
};
type SortKey = 'time' | 'name' | 'email' | 'phone' | QuizQuestionId | 'finished' | 'sent' | 'platform' | 'campaign' | 'ad' | 'ghl';

type Prepared = AdminQuizRow & {
  test: string | null;
  repeat: boolean;
  visits: number;
  name: string;
  platform: string;
  day: string;
};

const NO_FILTERS: Filters = { q: '', from: '', to: '', goal: 'all', level: 'all', finished: 'all', sent: 'all', platform: 'all' };
const REFRESH_SECONDS = 60;
const PAGE_SIZES = [25, 50, 100];

const selectCls =
  'w-full rounded-xl border border-gray-300 bg-white px-3 py-2.5 text-sm text-brand-ink outline-none transition focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/20';
const btnCls =
  'inline-flex items-center gap-1.5 rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50';
const checkCls =
  'inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs font-semibold text-gray-700';

function ghlLabel(r: AdminQuizRow) {
  if (!r.registered_at) return '';
  if (r.ghl_status === 'synced') return 'On contact';
  if (r.ghl_status === 'failed') return 'Failed';
  return 'Waiting';
}

function sortValue(r: Prepared, k: SortKey): string | number {
  switch (k) {
    case 'time':
      return r.created_at;
    case 'name':
      return r.name.toLowerCase();
    case 'email':
      return (r.email || '').toLowerCase();
    case 'phone':
      return r.phone || '';
    case 'finished':
      return r.quiz_completed_at ? 100 : answeredCount(r);
    case 'sent':
      return r.registered_at ? 1 : 0;
    case 'platform':
      return r.platform.toLowerCase();
    case 'campaign':
      return adCampaign(r).toLowerCase();
    case 'ad':
      return adName(r).toLowerCase();
    case 'ghl':
      return ghlLabel(r);
    default:
      return answerCell(r, k).short.toLowerCase();
  }
}

function todayIst() {
  return istDayKey(new Date().toISOString());
}

export default function WebinarQuizTab({ onError }: { onError: (text: string) => void }) {
  const [rows, setRows] = useState<AdminQuizRow[] | null>(null);
  const [rowLimit, setRowLimit] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadedAt, setLoadedAt] = useState<Date | null>(null);
  const [autoOn, setAutoOn] = useState(true);
  const [autoFailed, setAutoFailed] = useState(false);
  const [newIds, setNewIds] = useState<Set<number>>(() => new Set());
  const [view, setView] = useState<View>('answers');
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [showTest, setShowTest] = useState(false);
  const [showRepeats, setShowRepeats] = useState(false);
  const [sortKey, setSortKey] = useState<SortKey>('time');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZES[0]);

  // The shell makes a new onError on every render. Holding it in a ref stops
  // an error banner from re-running the load in a loop.
  const errorRef = useRef(onError);
  errorRef.current = onError;
  const seenRef = useRef<Set<number> | null>(null);
  const busyRef = useRef(false);
  const loadedAtRef = useRef(0);

  const load = useCallback(async (auto = false) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/webinar-quiz/${auto ? '?auto=1' : ''}`, { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) throw new Error(data.error || 'Could not load the quiz answers.');
      const next = data.rows as AdminQuizRow[];
      const seen = seenRef.current;
      if (seen) {
        const fresh = next.filter((r) => !seen.has(r.id)).map((r) => r.id);
        if (fresh.length) setNewIds((cur) => new Set([...cur, ...fresh]));
      }
      seenRef.current = new Set(next.map((r) => r.id));
      setRows(next);
      setRowLimit(typeof data.limit === 'number' ? data.limit : null);
      loadedAtRef.current = Date.now();
      setLoadedAt(new Date());
      setAutoFailed(false);
    } catch (e) {
      // A failed background check shows a small note, not the red banner.
      if (auto) setAutoFailed(true);
      else errorRef.current(e instanceof Error ? e.message : 'Could not load the quiz answers.');
    } finally {
      busyRef.current = false;
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Auto refresh: every 60 s while the tab is visible, and at once when the
  // admin comes back to a tab that has been in the background.
  useEffect(() => {
    if (!autoOn) return;
    const due = () => Date.now() - loadedAtRef.current >= REFRESH_SECONDS * 1000 - 500;
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible' && due()) load(true);
    }, 5000);
    const onVisible = () => {
      if (document.visibilityState === 'visible' && due()) load(true);
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [autoOn, load]);

  const prepared = useMemo(() => {
    if (!rows) return null;
    const all: Prepared[] = rows.map((r) => ({
      ...r,
      answers: r.answers || {},
      tracking: r.tracking || {},
      test: testReason(r),
      repeat: false,
      visits: 1,
      name: fullName(r),
      platform: adPlatform(r),
      day: istDayKey(r.created_at),
    }));
    const { kept, visitCount } = mergeRepeatClicks(all);
    const keptIds = new Set(kept.map((r) => r.id));
    for (const r of all) {
      r.repeat = !keptIds.has(r.id);
      r.visits = visitCount.get(r.id) ?? 1;
    }
    return all;
  }, [rows]);

  const hiddenTest = useMemo(() => (prepared || []).filter((r) => r.test).length, [prepared]);
  const hiddenRepeats = useMemo(() => (prepared || []).filter((r) => r.repeat && (showTest || !r.test)).length, [prepared, showTest]);

  const base = useMemo(
    () => (prepared || []).filter((r) => (showTest || !r.test) && (showRepeats || !r.repeat)),
    [prepared, showTest, showRepeats]
  );

  const platforms = useMemo(() => {
    const c = new Map<string, number>();
    for (const r of base) c.set(r.platform, (c.get(r.platform) || 0) + 1);
    return [...c.entries()].sort((a, b) => b[1] - a[1]).map(([p]) => p);
  }, [base]);

  const filtered = useMemo(() => {
    const q = filters.q.trim().toLowerCase();
    const digits = q.replace(/\D/g, '');
    return base.filter((r) => {
      if (filters.from && r.day < filters.from) return false;
      if (filters.to && r.day > filters.to) return false;
      if (filters.goal !== 'all' && String(r.answers.goal) !== filters.goal) return false;
      if (filters.level !== 'all' && String(r.answers.level) !== filters.level) return false;
      if (filters.finished === 'yes' && !r.quiz_completed_at) return false;
      if (filters.finished === 'no' && r.quiz_completed_at) return false;
      if (filters.sent === 'yes' && !r.registered_at) return false;
      if (filters.sent === 'no' && r.registered_at) return false;
      if (filters.platform !== 'all' && r.platform !== filters.platform) return false;
      if (q) {
        const hay = [r.name, r.email, r.phone, adCampaign(r), adName(r)].map((v) => (v || '').toLowerCase());
        const phoneHit = digits.length >= 4 && (r.phone || '').replace(/\D/g, '').includes(digits);
        if (!phoneHit && !hay.some((v) => v.includes(q))) return false;
      }
      return true;
    });
  }, [base, filters]);

  const sorted = useMemo(() => {
    const dir = sortDir === 'asc' ? 1 : -1;
    return [...filtered].sort((a, b) => {
      const va = sortValue(a, sortKey);
      const vb = sortValue(b, sortKey);
      // Empty cells go last in both directions.
      if (va === '' && vb !== '') return 1;
      if (vb === '' && va !== '') return -1;
      if (va < vb) return -dir;
      if (va > vb) return dir;
      return a.created_at < b.created_at ? 1 : -1;
    });
  }, [filtered, sortKey, sortDir]);

  const totals = useMemo(() => funnelCounts(filtered), [filtered]);
  const days = useMemo(() => dailyFunnel(filtered), [filtered]);
  const top = useMemo(() => topAnswers(filtered), [filtered]);

  useEffect(() => {
    setPage(1);
  }, [filters, showTest, showRepeats, pageSize, sortKey, sortDir]);

  const pageCount = Math.max(1, Math.ceil(sorted.length / pageSize));
  const safePage = Math.min(page, pageCount);
  const pageRows = sorted.slice((safePage - 1) * pageSize, safePage * pageSize);
  const filtersOn = JSON.stringify(filters) !== JSON.stringify(NO_FILTERS);
  const setFilter = <K extends keyof Filters>(key: K, value: Filters[K]) => setFilters((f) => ({ ...f, [key]: value }));

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortKey(key);
      setSortDir(key === 'time' ? 'desc' : 'asc');
    }
  };

  const th = (key: SortKey, label: string, extra = '') => (
    <th
      key={key}
      scope="col"
      aria-sort={sortKey === key ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'}
      className={`cursor-pointer select-none whitespace-nowrap px-3 py-3 text-left hover:text-brand-ink ${extra}`}
      onClick={() => toggleSort(key)}
    >
      {label}
      {sortKey !== key ? (
        <ArrowUpDown className="ml-1 inline h-3 w-3 opacity-40" />
      ) : sortDir === 'asc' ? (
        <ArrowUp className="ml-1 inline h-3 w-3 text-brand-blue" />
      ) : (
        <ArrowDown className="ml-1 inline h-3 w-3 text-brand-blue" />
      )}
    </th>
  );

  const describeFilters = () => {
    const parts: string[] = [];
    if (filters.from || filters.to) parts.push(`Dates (IST): ${filters.from || 'start'} to ${filters.to || 'today'}`);
    if (filters.goal !== 'all') parts.push(`Goal: ${SHORT_ANSWERS.goal[Number(filters.goal)]}`);
    if (filters.level !== 'all') parts.push(`Level: ${SHORT_ANSWERS.level[Number(filters.level)]}`);
    if (filters.finished !== 'all') parts.push(`Finished: ${filters.finished}`);
    if (filters.sent !== 'all') parts.push(`Sent form: ${filters.sent}`);
    if (filters.platform !== 'all') parts.push(`Platform: ${filters.platform}`);
    if (filters.q.trim()) parts.push(`Search: "${filters.q.trim()}"`);
    return parts.length ? parts.join('; ') : 'None (all rows)';
  };

  const exportExcel = () => {
    const answerSheet: XlsxCell[][] = [
      [
        'Started (IST)',
        'First name',
        'Last name',
        'Email',
        'Phone',
        ...QUIZ_QUESTIONS.map((q) => QUESTION_TITLES[q.id]),
        'Finished quiz',
        'Sent webinar form',
        'Form sent (IST)',
        'Ad platform',
        'Campaign (utm_medium)',
        'Ad set (utm_campaign)',
        'Ad (utm_content)',
        'Ad ID (utm_term)',
        'Answers on GHL contact',
        ...(showTest ? ['Test row'] : []),
      ],
    ];
    for (const r of sorted) {
      answerSheet.push([
        { v: excelSerialIst(r.created_at), s: 'datetime' },
        r.first_name,
        r.last_name,
        r.email,
        r.phone,
        ...QUIZ_QUESTIONS.map((q) => answerCell(r, q.id).full),
        r.quiz_completed_at ? 'Yes' : 'No',
        r.registered_at ? 'Yes' : 'No',
        r.registered_at ? { v: excelSerialIst(r.registered_at), s: 'datetime' } : '',
        r.platform,
        adCampaign(r),
        adSet(r),
        adName(r),
        adId(r),
        ghlLabel(r),
        ...(showTest ? [r.test ?? ''] : []),
      ]);
    }

    const funnelSheet: XlsxCell[][] = [
      ['Day (IST)', 'Started (answered Q1)', 'Finished quiz', 'Sent webinar form', 'Started → finished', 'Finished → form sent', 'Started → form sent'],
      ...[...days].reverse().map((d) => [
        { v: excelSerialDay(d.day), s: 'date' as const },
        d.started,
        d.finished,
        d.sent,
        { v: pct(d.finished, d.started), s: 'pct' as const },
        { v: pct(d.sent, d.finished), s: 'pct' as const },
        { v: pct(d.sent, d.started), s: 'pct' as const },
      ]),
      [
        { v: 'Total', s: 'bold' },
        { v: totals.started, s: 'bold' },
        { v: totals.finished, s: 'bold' },
        { v: totals.sent, s: 'bold' },
        { v: pct(totals.finished, totals.started), s: 'boldPct' },
        { v: pct(totals.sent, totals.finished), s: 'boldPct' },
        { v: pct(totals.sent, totals.started), s: 'boldPct' },
      ],
    ];

    const topSheet: XlsxCell[][] = [['Question', 'Rank', 'Answer', 'People', '% of people who answered', 'People who answered']];
    for (const q of top) {
      q.options.forEach((o, i) => topSheet.push([q.title, i + 1, o.full, o.count, { v: o.share, s: 'pct' }, q.answered]));
    }

    const notes: XlsxCell[][] = [
      ['Source', 'Frenchify website database (table webinar_quiz_responses), read live from Website Admin → Quiz answers.'],
      ['Exported', `${istDateTime(new Date().toISOString(), true)} IST`],
      ['Filters', describeFilters()],
      [
        'Test rows',
        showTest
          ? 'Shown. See the "Test row" column.'
          : `Hidden: ${hiddenTest} rows (database test flag, our quiz-test link, the team test email, and our checks before go-live).`,
      ],
      [
        'One row per person',
        showRepeats
          ? 'Repeat visits are shown.'
          : 'If one person did the quiz twice from the same ad click, only the furthest row is kept.',
      ],
      ['Started', 'The site saves a row after the first answer. Page visits are not in this data.'],
      ['Work permit', 'This question shows only for the work permit goals. "Not asked" = the goal was PR or not sure.'],
      ['Private data', 'This file holds the names, emails and phone numbers of leads. Share it only with Vyom.'],
    ];

    downloadXlsx(`frenchify-quiz-answers-${todayIst()}.xlsx`, [
      { name: 'Quiz answers', rows: answerSheet, widths: [20, 14, 14, 30, 16, 28, 40, 20, 40, 22, 12, 16, 20, 14, 30, 16, 24, 20, 20, ...(showTest ? [30] : [])] },
      { name: 'Daily funnel', rows: funnelSheet, widths: [18, 20, 14, 18, 18, 20, 20] },
      { name: 'Top answers', rows: topSheet, widths: [22, 8, 70, 10, 24, 20] },
      { name: 'Notes', rows: notes, widths: [20, 110], header: false },
    ]);
  };

  // ── Render ───────────────────────────────────────────────────────────────

  if (rows === null) {
    return (
      <div className="flex items-center justify-center gap-2.5 rounded-2xl border border-gray-200 bg-white px-6 py-16 text-sm text-gray-600 shadow-soft">
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
        {loading ? 'One moment. The quiz answers load.' : 'The quiz answers did not load.'}
        {!loading && (
          <button type="button" onClick={() => load()} className={btnCls}>
            <RefreshCw className="h-3.5 w-3.5" /> Try again
          </button>
        )}
      </div>
    );
  }

  const stat = (label: string, value: number, note: string) => (
    <div key={label} className="rounded-2xl border border-gray-200 bg-white p-4 shadow-soft sm:p-5">
      <div className="font-display text-2xl font-bold text-brand-ink sm:text-3xl">{value}</div>
      <div className="mt-0.5 text-sm font-semibold text-gray-700">{label}</div>
      <div className="mt-1 text-xs text-gray-500">{note}</div>
    </div>
  );

  const viewBtn = (id: View, label: string) => (
    <button
      key={id}
      type="button"
      role="tab"
      aria-selected={view === id}
      onClick={() => setView(id)}
      className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
        view === id ? 'bg-white text-brand-ink shadow-sm' : 'text-gray-600 hover:text-brand-ink'
      }`}
    >
      {label}
    </button>
  );

  const maxStarted = Math.max(1, ...days.map((d) => d.started));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gray-200 bg-white px-5 py-4 shadow-soft">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="font-display text-lg font-bold text-brand-ink">Quiz answers</h2>
            {autoOn ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-green-200 bg-green-50 px-2.5 py-0.5 text-xs font-semibold text-green-700">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-green-600" />
                Live: checks every {REFRESH_SECONDS} s
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-gray-50 px-2.5 py-0.5 text-xs font-semibold text-gray-600">
                <span className="h-1.5 w-1.5 rounded-full bg-gray-400" />
                Auto refresh off
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-gray-500">
            From{' '}
            <a className="font-semibold text-brand-blue underline" href="/quiz-webinar/" target="_blank" rel="noopener">
              /quiz-webinar/
            </a>
            . Times are India time (IST).{loadedAt ? ` Updated ${istTime(loadedAt)}.` : ''}
            {autoFailed && <span className="ml-1 font-semibold text-amber-700">The last auto check failed. Click Refresh.</span>}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => load()} disabled={loading} className={btnCls}>
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
          <label className={checkCls}>
            <input type="checkbox" className="h-3.5 w-3.5 accent-brand-blue" checked={autoOn} onChange={(e) => setAutoOn(e.target.checked)} />
            Auto refresh
          </label>
          <button
            type="button"
            onClick={exportExcel}
            disabled={!filtered.length}
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-blue px-3.5 py-2 text-xs font-semibold text-white shadow-soft transition hover:bg-brand-blue-deep disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" /> Download Excel
          </button>
        </div>
      </div>

      {rowLimit !== null && rows.length >= rowLimit && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          This page shows the newest {rowLimit} rows only. Tell Allen to raise the limit.
        </div>
      )}

      {/* Totals */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stat('Started', totals.started, 'People who answered question 1')}
        {stat('Finished quiz', totals.finished, `${fmtPct(pct(totals.finished, totals.started))} of the people who started`)}
        {stat('Sent webinar form', totals.sent, `${fmtPct(pct(totals.sent, totals.finished))} of the people who finished`)}
        {stat('Lost at the form', Math.max(0, totals.finished - totals.sent), 'Finished the quiz, but did not send the form')}
      </div>

      {/* Views */}
      <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-soft">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 px-4 py-3.5 sm:px-5">
          <div className="inline-flex rounded-xl bg-gray-100 p-1" role="tablist" aria-label="Quiz answer views">
            {viewBtn('answers', `Answers (${filtered.length})`)}
            {viewBtn('funnel', 'Daily funnel')}
            {viewBtn('top', 'Top answers')}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className={checkCls} title="Rows from the database test flag, our quiz-test link, the team test email and our checks before go-live">
              <input type="checkbox" className="h-3.5 w-3.5 accent-brand-blue" checked={showTest} onChange={(e) => setShowTest(e.target.checked)} />
              Show test rows ({hiddenTest})
            </label>
            <label className={checkCls} title="The same ad click did the quiz more than once. By default only the row that got furthest counts.">
              <input type="checkbox" className="h-3.5 w-3.5 accent-brand-blue" checked={showRepeats} onChange={(e) => setShowRepeats(e.target.checked)} />
              Show repeat visits ({hiddenRepeats})
            </label>
          </div>
        </div>

        {/* Filters */}
        <div className="grid grid-cols-1 gap-2.5 border-b border-gray-200 bg-gray-50/50 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative sm:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="search"
              aria-label="Search name, email, phone, campaign or ad"
              placeholder="Search name, email, phone, campaign or ad"
              className={`${selectCls} pl-9`}
              value={filters.q}
              onChange={(e) => setFilter('q', e.target.value)}
            />
          </div>
          <label className="flex items-center gap-2 text-xs font-semibold text-gray-600">
            <span className="w-10 shrink-0">From</span>
            <input type="date" aria-label="From date (IST)" className={selectCls} value={filters.from} max={filters.to || undefined} onChange={(e) => setFilter('from', e.target.value)} />
          </label>
          <label className="flex items-center gap-2 text-xs font-semibold text-gray-600">
            <span className="w-10 shrink-0">To</span>
            <input type="date" aria-label="To date (IST)" className={selectCls} value={filters.to} min={filters.from || undefined} onChange={(e) => setFilter('to', e.target.value)} />
          </label>
          <select aria-label="Filter by goal" className={selectCls} value={filters.goal} onChange={(e) => setFilter('goal', e.target.value)}>
            <option value="all">All goals</option>
            {SHORT_ANSWERS.goal.map((o, i) => (
              <option key={o} value={String(i)}>
                {o}
              </option>
            ))}
          </select>
          <select aria-label="Filter by level" className={selectCls} value={filters.level} onChange={(e) => setFilter('level', e.target.value)}>
            <option value="all">All levels</option>
            {SHORT_ANSWERS.level.map((o, i) => (
              <option key={o} value={String(i)}>
                {o}
              </option>
            ))}
          </select>
          <select aria-label="Filter by finished quiz" className={selectCls} value={filters.finished} onChange={(e) => setFilter('finished', e.target.value as YesNo)}>
            <option value="all">Finished: all</option>
            <option value="yes">Finished: yes</option>
            <option value="no">Finished: no</option>
          </select>
          <select aria-label="Filter by sent webinar form" className={selectCls} value={filters.sent} onChange={(e) => setFilter('sent', e.target.value as YesNo)}>
            <option value="all">Sent form: all</option>
            <option value="yes">Sent form: yes</option>
            <option value="no">Sent form: no</option>
          </select>
          <select aria-label="Filter by ad platform" className={selectCls} value={filters.platform} onChange={(e) => setFilter('platform', e.target.value)}>
            <option value="all">All platforms</option>
            {platforms.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
          <div className="flex items-center gap-2 sm:col-span-2 lg:col-span-3">
            <span className="text-xs text-gray-500">
              {filtersOn ? `${filtered.length} of ${base.length} people match the filters.` : `${base.length} people.`}
            </span>
            {filtersOn && (
              <button type="button" onClick={() => setFilters(NO_FILTERS)} className="inline-flex items-center gap-1 text-xs font-semibold text-brand-blue hover:underline">
                <X className="h-3.5 w-3.5" /> Clear filters
              </button>
            )}
          </div>
        </div>

        {view === 'answers' &&
          (pageRows.length === 0 ? (
            <div className="px-6 py-12 text-center text-sm text-gray-600">No answers match the filters.</div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table data-quiz-answers className="w-full min-w-max border-collapse text-[13px]">
                  <thead>
                    <tr className="border-b border-gray-200 bg-gray-50 text-[11px] font-bold uppercase tracking-wider text-gray-500">
                      {th('time', 'Time (IST)', 'sticky left-0 z-10 bg-gray-50 shadow-[1px_0_0_#e5e7eb]')}
                      {th('name', 'Name')}
                      {th('email', 'Email')}
                      {th('phone', 'Phone')}
                      {QUIZ_QUESTIONS.map((q) => th(q.id, QUESTION_TITLES[q.id]))}
                      {th('finished', 'Finished')}
                      {th('sent', 'Sent form')}
                      {th('platform', 'Platform')}
                      {th('campaign', 'Campaign')}
                      {th('ad', 'Ad')}
                      {th('ghl', 'GHL')}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 align-top">
                    {pageRows.map((r) => {
                      // The sticky time cell needs a solid colour, so it takes the row's colour.
                      const rowBg = r.test ? 'bg-amber-50' : newIds.has(r.id) ? 'bg-green-50' : 'bg-white';
                      return (
                      <tr key={r.id} className={rowBg}>
                        <td className={`sticky left-0 z-[1] whitespace-nowrap px-3 py-2.5 text-gray-700 shadow-[1px_0_0_#e5e7eb] ${rowBg}`} title={istDateTime(r.created_at, true)}>
                          {istDateTime(r.created_at)}
                          <div className="mt-0.5 flex flex-wrap gap-1">
                            {newIds.has(r.id) && <span className="rounded bg-green-600 px-1 text-[10px] font-bold text-white">NEW</span>}
                            {r.test && (
                              <span className="rounded bg-amber-200 px-1 text-[10px] font-bold text-amber-900" title={r.test}>
                                TEST
                              </span>
                            )}
                            {r.repeat && (
                              <span className="rounded bg-gray-200 px-1 text-[10px] font-bold text-gray-700" title="The same ad click did the quiz again. This row does not count.">
                                REPEAT
                              </span>
                            )}
                            {!r.repeat && r.visits > 1 && (
                              <span className="rounded bg-gray-100 px-1 text-[10px] font-semibold text-gray-600" title="The same ad click did the quiz more than once. This is the row that got furthest.">
                                {r.visits} visits
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 font-semibold text-brand-ink">{r.name || <span className="font-normal text-gray-400">–</span>}</td>
                        <td className="max-w-[230px] truncate px-3 py-2.5 text-gray-700" title={r.email || ''}>
                          {r.email || <span className="text-gray-400">–</span>}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-gray-700">{r.phone || <span className="text-gray-400">–</span>}</td>
                        {QUIZ_QUESTIONS.map((q) => {
                          const c = answerCell(r, q.id);
                          return (
                            <td key={q.id} className={`whitespace-nowrap px-3 py-2.5 ${c.notAsked ? 'text-gray-400' : 'text-gray-800'}`} title={c.full}>
                              {c.short}
                            </td>
                          );
                        })}
                        <td className="whitespace-nowrap px-3 py-2.5">
                          {r.quiz_completed_at ? (
                            <span className="rounded-full bg-green-50 px-2 py-0.5 text-xs font-semibold text-green-700">Yes</span>
                          ) : (
                            <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-semibold text-gray-600">
                              No: {answeredCount(r)} of {questionCount(r)}
                            </span>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5" title={r.registered_at ? `Sent ${istDateTime(r.registered_at, true)} IST` : ''}>
                          {r.registered_at ? (
                            <span className="rounded-full bg-blue-50 px-2 py-0.5 text-xs font-semibold text-brand-blue">Yes</span>
                          ) : (
                            <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-semibold text-gray-600">No</span>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-gray-700">{r.platform}</td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-xs text-gray-700" title={adCampaign(r)}>
                          {adCampaign(r) || <span className="text-gray-400">–</span>}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-xs text-gray-700" title={[adName(r), adSet(r) && `Ad set: ${adSet(r)}`, adId(r) && `Ad ID: ${adId(r)}`].filter(Boolean).join('\n')}>
                          {adName(r) || <span className="text-gray-400">–</span>}
                          {adSet(r) && <div className="text-[11px] text-gray-400">Ad set: {adSet(r)}</div>}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-xs text-gray-600" title={r.ghl_last_error || ''}>
                          {ghlLabel(r)}
                        </td>
                      </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-200 px-4 py-3 text-xs text-gray-600 sm:px-5">
                <span>
                  Rows {(safePage - 1) * pageSize + 1} to {Math.min(safePage * pageSize, sorted.length)} of {sorted.length}
                </span>
                <div className="flex items-center gap-2">
                  <select aria-label="Rows on each page" className="rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-xs" value={pageSize} onChange={(e) => setPageSize(Number(e.target.value))}>
                    {PAGE_SIZES.map((n) => (
                      <option key={n} value={n}>
                        {n} rows
                      </option>
                    ))}
                  </select>
                  <button type="button" aria-label="Previous page" className={btnCls} disabled={safePage <= 1} onClick={() => setPage(safePage - 1)}>
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                  <span className="whitespace-nowrap font-semibold text-gray-700">
                    Page {safePage} of {pageCount}
                  </span>
                  <button type="button" aria-label="Next page" className={btnCls} disabled={safePage >= pageCount} onClick={() => setPage(safePage + 1)}>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </>
          ))}

        {view === 'funnel' &&
          (days.length === 0 ? (
            <div className="px-6 py-12 text-center text-sm text-gray-600">No answers match the filters.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] border-collapse text-sm">
                <thead>
                  <tr className="border-b border-gray-200 bg-gray-50 text-[11px] font-bold uppercase tracking-wider text-gray-500">
                    <th scope="col" className="whitespace-nowrap px-4 py-3 text-left">Day (IST)</th>
                    <th scope="col" className="whitespace-nowrap px-3 py-3 text-right">Started</th>
                    <th scope="col" className="whitespace-nowrap px-3 py-3 text-right">Finished</th>
                    <th scope="col" className="whitespace-nowrap px-3 py-3 text-right">Sent form</th>
                    <th scope="col" className="whitespace-nowrap px-3 py-3 text-right" title="Finished ÷ started">Start → finish</th>
                    <th scope="col" className="whitespace-nowrap px-3 py-3 text-right" title="Sent form ÷ finished">Finish → form</th>
                    <th scope="col" className="whitespace-nowrap px-3 py-3 text-right" title="Sent form ÷ started">Start → form</th>
                    <th scope="col" className="hidden px-4 py-3 text-left md:table-cell">
                      <span className="sr-only">Bar</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {days.map((d) => (
                    <tr key={d.day} className="hover:bg-gray-50">
                      <td className="whitespace-nowrap px-4 py-2.5 font-semibold text-brand-ink">
                        {istDayLabel(d.day)}
                        {d.day === todayIst() && <span className="ml-1.5 text-xs font-normal text-gray-500">(so far)</span>}
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums">{d.started}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums">{d.finished}</td>
                      <td className="px-3 py-2.5 text-right font-semibold tabular-nums text-brand-blue">{d.sent}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums text-gray-600">{fmtPct(pct(d.finished, d.started))}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums text-gray-600">{fmtPct(pct(d.sent, d.finished))}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums text-gray-600">{fmtPct(pct(d.sent, d.started))}</td>
                      <td className="hidden w-[30%] px-4 py-2.5 md:table-cell">
                        <div className="relative h-3 rounded-full bg-gray-100" title={`${d.started} started, ${d.finished} finished, ${d.sent} sent the form`}>
                          <div className="absolute inset-y-0 left-0 rounded-full bg-blue-200" style={{ width: `${(d.started / maxStarted) * 100}%` }} />
                          <div className="absolute inset-y-0 left-0 rounded-full bg-blue-400" style={{ width: `${(d.finished / maxStarted) * 100}%` }} />
                          <div className="absolute inset-y-0 left-0 rounded-full bg-brand-blue" style={{ width: `${(d.sent / maxStarted) * 100}%` }} />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-gray-200 bg-gray-50 font-bold text-brand-ink">
                    <td className="px-4 py-3">Total</td>
                    <td className="px-3 py-3 text-right tabular-nums">{totals.started}</td>
                    <td className="px-3 py-3 text-right tabular-nums">{totals.finished}</td>
                    <td className="px-3 py-3 text-right tabular-nums text-brand-blue">{totals.sent}</td>
                    <td className="px-3 py-3 text-right tabular-nums">{fmtPct(pct(totals.finished, totals.started))}</td>
                    <td className="px-3 py-3 text-right tabular-nums">{fmtPct(pct(totals.sent, totals.finished))}</td>
                    <td className="px-3 py-3 text-right tabular-nums">{fmtPct(pct(totals.sent, totals.started))}</td>
                    <td className="hidden px-4 py-3 text-xs font-normal text-gray-500 md:table-cell">
                      <span className="mr-3 inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-blue-200" /> Started</span>
                      <span className="mr-3 inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-blue-400" /> Finished</span>
                      <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-brand-blue" /> Sent form</span>
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          ))}

        {view === 'top' &&
          (filtered.length === 0 ? (
            <div className="px-6 py-12 text-center text-sm text-gray-600">No answers match the filters.</div>
          ) : (
            <div className="grid grid-cols-1 gap-4 p-4 sm:p-5 lg:grid-cols-2">
              {top.map((q) => (
                <div key={q.id} className="rounded-2xl border border-gray-200 p-4">
                  <div className="flex items-baseline justify-between gap-3">
                    <h3 className="font-display text-base font-bold text-brand-ink">{q.title}</h3>
                    <span className="shrink-0 text-xs text-gray-500">{q.answered} answered</span>
                  </div>
                  <p className="mt-0.5 text-xs text-gray-500">{q.question}</p>
                  <ol className="mt-3 space-y-2.5">
                    {q.options.map((o, i) => (
                      <li key={o.index} title={o.full}>
                        <div className="flex items-baseline justify-between gap-3 text-sm">
                          <span className={o.count ? 'text-gray-800' : 'text-gray-400'}>
                            <span className="mr-1.5 text-xs text-gray-400">{i + 1}.</span>
                            {o.short}
                          </span>
                          <span className="shrink-0 tabular-nums">
                            <span className="font-semibold text-brand-ink">{o.count}</span>
                            <span className="ml-1.5 text-xs text-gray-500">{fmtPct(o.share)}</span>
                          </span>
                        </div>
                        <div className="mt-1 h-1.5 rounded-full bg-gray-100">
                          <div className="h-1.5 rounded-full bg-brand-blue" style={{ width: `${(o.share ?? 0) * 100}%` }} />
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>
              ))}
            </div>
          ))}
      </section>

      <p className="text-xs text-gray-500">
        Each row is one person. People who send the webinar form also get their answers as a note and tags (wq-…) on their GHL contact; the GHL column shows that.
        Test rows and repeat visits from the same ad click are hidden by default, so the totals match the numbers we report.
      </p>
    </div>
  );
}
