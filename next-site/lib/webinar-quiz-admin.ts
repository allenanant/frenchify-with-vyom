/**
 * Website Admin → Quiz answers: the rules behind the numbers.
 *
 * Pure functions, safe for the browser. The admin API sends every row and the
 * page does the counting here, so the tables, the funnel, the top answers and
 * the Excel download always agree with each other.
 *
 * The rules match the hand-made export Allen shared on 5 Dec 2026
 * (124 started / 113 finished / 75 sent form):
 *  - Test rows are hidden: the database flag, our quiz-test link, the known
 *    team test address, and our own checks before the page went live.
 *  - One row per person: when the same ad click (fbclid) did the quiz twice,
 *    only the row that got furthest counts.
 */

import { QUIZ_QUESTIONS, quizSequence, type QuizAnswerIndexes, type QuizQuestionId } from './webinar-quiz';

export type AdminQuizRow = {
  id: number;
  answers: QuizAnswerIndexes;
  goal: string | null;
  level: string | null;
  permit: string | null;
  learning: string | null;
  exam: string | null;
  quiz_completed_at: string | null;
  registered_at: string | null;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  phone: string | null;
  ghl_status: string;
  ghl_last_error: string | null;
  tracking: Record<string, string>;
  is_test: boolean;
  created_at: string;
};

/** /quiz-webinar/ went live at about 16:20 IST on 27 Nov 2026. Earlier rows are our own checks. */
export const QUIZ_LIVE_SINCE = '2026-11-27T10:50:00Z';

/** Team members who tested the live page with a throwaway address. */
export const TEAM_TEST_EMAILS = ['hh@yopmail.com'];

/** The utm_source our own test links use. */
export const TEST_UTM_SOURCES = ['quiz-test'];

export function testReason(r: AdminQuizRow): string | null {
  if (r.is_test) return 'Marked as a test in the database';
  if (TEST_UTM_SOURCES.includes((r.tracking?.utm_source || '').trim().toLowerCase())) return 'Our test link (utm_source=quiz-test)';
  if (r.email && TEAM_TEST_EMAILS.includes(r.email.trim().toLowerCase())) return 'Team test email';
  if (Date.parse(r.created_at) < Date.parse(QUIZ_LIVE_SINCE)) return 'Our check before go-live';
  return null;
}

/** 0 = answered at least one question, 1 = finished the quiz, 2 = sent the webinar form. */
export function stage(r: AdminQuizRow): 0 | 1 | 2 {
  if (r.registered_at) return 2;
  if (r.quiz_completed_at) return 1;
  return 0;
}

export const answeredCount = (r: AdminQuizRow) => Object.keys(r.answers || {}).length;
export const questionCount = (r: AdminQuizRow) => quizSequence(r.answers || {}).length;
export const fullName = (r: AdminQuizRow) => [r.first_name, r.last_name].filter(Boolean).join(' ');

/**
 * One row per ad click. Rows that share an fbclid are the same person on the
 * same click (a reload, or the quiz again). The row that got furthest wins;
 * on a tie, the newest. Returns the kept rows and, for each kept row, how many
 * visits it stands for.
 */
export function mergeRepeatClicks<T extends AdminQuizRow>(rows: T[]) {
  const best = new Map<string, T>();
  const visits = new Map<string, number>();
  const score = (r: T) => stage(r) * 100 + answeredCount(r);
  for (const r of rows) {
    const click = (r.tracking?.fbclid || '').trim();
    if (!click) continue;
    visits.set(click, (visits.get(click) || 0) + 1);
    const cur = best.get(click);
    if (!cur || score(r) > score(cur) || (score(r) === score(cur) && r.created_at > cur.created_at)) best.set(click, r);
  }
  const kept: T[] = [];
  const visitCount = new Map<number, number>();
  for (const r of rows) {
    const click = (r.tracking?.fbclid || '').trim();
    if (!click) {
      kept.push(r);
      continue;
    }
    if (best.get(click) === r) {
      kept.push(r);
      visitCount.set(r.id, visits.get(click) || 1);
    }
  }
  return { kept, visitCount, hidden: rows.length - kept.length };
}

// ── Ad source ──────────────────────────────────────────────────────────────
// Vyom's Meta ads fill the URL like this (checked on the live rows, 5 Dec):
// utm_source = placement site (ig / fb), utm_medium = campaign name,
// utm_campaign = ad set name, utm_content = ad name, utm_term = ad id.

const PLATFORM_NAMES: Record<string, string> = {
  ig: 'Instagram',
  instagram: 'Instagram',
  fb: 'Facebook',
  facebook: 'Facebook',
  an: 'Audience Network',
  msg: 'Messenger',
  messenger: 'Messenger',
  th: 'Threads',
  threads: 'Threads',
};

export const NO_AD_LINK = 'No ad link';

export function adPlatform(r: AdminQuizRow): string {
  const s = (r.tracking?.utm_source || '').trim();
  if (!s) return r.tracking?.fbclid ? 'Meta (no source)' : NO_AD_LINK;
  return PLATFORM_NAMES[s.toLowerCase()] ?? s;
}

export const adCampaign = (r: AdminQuizRow) => r.tracking?.utm_medium || '';
export const adSet = (r: AdminQuizRow) => r.tracking?.utm_campaign || '';
export const adName = (r: AdminQuizRow) => r.tracking?.utm_content || '';
export const adId = (r: AdminQuizRow) => r.tracking?.utm_term || '';

// ── India time ─────────────────────────────────────────────────────────────

const IST = 'Asia/Kolkata';
const IST_OFFSET_MS = 330 * 60 * 1000;

const dayKeyFmt = new Intl.DateTimeFormat('en-CA', { timeZone: IST, year: 'numeric', month: '2-digit', day: '2-digit' });

/** YYYY-MM-DD in India time. */
export const istDayKey = (iso: string) => dayKeyFmt.format(new Date(iso));

export function istDateTime(iso: string | null, withYear = false) {
  if (!iso) return '';
  return new Date(iso).toLocaleString('en-IN', {
    timeZone: IST,
    day: 'numeric',
    month: 'short',
    ...(withYear ? { year: 'numeric' } : {}),
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

export function istTime(d: Date) {
  return d.toLocaleTimeString('en-IN', { timeZone: IST, hour: 'numeric', minute: '2-digit', second: '2-digit', hour12: true });
}

/** "Fri, 5 Dec 2026" for a YYYY-MM-DD key. */
export function istDayLabel(key: string) {
  const [y, m, d] = key.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d, 12));
  const part = (o: Intl.DateTimeFormatOptions) => date.toLocaleDateString('en-GB', { timeZone: 'UTC', ...o });
  return `${part({ weekday: 'short' })}, ${d} ${part({ month: 'short' })} ${y}`;
}

/** Excel date number for the India wall-clock time of `iso`. */
export function excelSerialIst(iso: string) {
  return (Date.parse(iso) + IST_OFFSET_MS) / 86_400_000 + 25_569;
}

/** Excel date number for midnight of a YYYY-MM-DD key. */
export function excelSerialDay(key: string) {
  const [y, m, d] = key.split('-').map(Number);
  return Date.UTC(y, m - 1, d) / 86_400_000 + 25_569;
}

// ── Answers ────────────────────────────────────────────────────────────────

/** Short answer labels for the tables. The full text stays in the Excel file and the tooltip. */
export const SHORT_ANSWERS: Record<QuizQuestionId, readonly string[]> = {
  goal: ['Work permit (CLB 5)', 'PR (CLB 7+)', 'Both: CLB 5, then CLB 7', 'Not sure yet'],
  level: [
    'Complete beginner',
    'Finished A1',
    'Finished A2, speaking is weak',
    'Finished A2, speaking is good',
    'B1, wants to start B2',
    'Not sure',
  ],
  permit: ['Less than 3 months', '3 to 6 months', '6 to 12 months', 'More than 12 months', 'Permit expired', 'Visitor visa', 'Not sure'],
  learning: ['Course only', 'Course + one-on-one', 'Course + weekly live', 'Open to everything', 'Not sure, advise me'],
  exam: ['Not yet', 'TEF Canada taken', 'TCF Canada taken', 'Exam booked'],
};

export const QUESTION_TITLES: Record<QuizQuestionId, string> = {
  goal: 'Goal',
  level: 'Current level',
  permit: 'Work permit time left',
  learning: 'How to learn',
  exam: 'Exam taken',
};

/** Short label, full text, or "Not asked" (work permit only shows for the work-permit goals). */
export function answerCell(r: AdminQuizRow, id: QuizQuestionId): { short: string; full: string; notAsked?: boolean } {
  const i = r.answers?.[id];
  const q = QUIZ_QUESTIONS.find((x) => x.id === id)!;
  if (typeof i === 'number' && q.options[i] !== undefined) return { short: SHORT_ANSWERS[id][i] ?? q.options[i], full: q.options[i] };
  const stored = r[id];
  if (stored) return { short: stored, full: stored };
  if (id === 'permit' && r.answers?.goal !== undefined && !quizSequence(r.answers).some((x) => x.id === 'permit')) {
    return { short: 'Not asked', full: 'Not asked', notAsked: true };
  }
  return { short: '', full: '' };
}

// ── Funnel and top answers ─────────────────────────────────────────────────

export type FunnelCounts = { started: number; finished: number; sent: number };
export type FunnelDay = FunnelCounts & { day: string };

export function funnelCounts(rows: AdminQuizRow[]): FunnelCounts {
  let finished = 0;
  let sent = 0;
  for (const r of rows) {
    if (r.quiz_completed_at) finished++;
    if (r.registered_at) sent++;
  }
  return { started: rows.length, finished, sent };
}

/** Per India day, newest first. */
export function dailyFunnel(rows: AdminQuizRow[]): FunnelDay[] {
  const days = new Map<string, FunnelDay>();
  for (const r of rows) {
    const day = istDayKey(r.created_at);
    const d = days.get(day) ?? { day, started: 0, finished: 0, sent: 0 };
    d.started++;
    if (r.quiz_completed_at) d.finished++;
    if (r.registered_at) d.sent++;
    days.set(day, d);
  }
  return [...days.values()].sort((a, b) => (a.day < b.day ? 1 : -1));
}

export const pct = (part: number, whole: number) => (whole ? part / whole : null);

export function fmtPct(v: number | null) {
  return v === null ? '–' : `${Math.round(v * 100)}%`;
}

export type TopAnswer = { index: number; short: string; full: string; count: number; share: number | null };
export type TopQuestion = { id: QuizQuestionId; title: string; question: string; answered: number; options: TopAnswer[] };

/** Every option of every question with its count, most picked first. */
export function topAnswers(rows: AdminQuizRow[]): TopQuestion[] {
  return QUIZ_QUESTIONS.map((q) => {
    const counts = q.options.map(() => 0);
    let answered = 0;
    for (const r of rows) {
      const i = r.answers?.[q.id];
      if (typeof i === 'number' && i >= 0 && i < counts.length) {
        counts[i]++;
        answered++;
      }
    }
    const options = q.options
      .map((full, index) => ({ index, full, short: SHORT_ANSWERS[q.id][index] ?? full, count: counts[index], share: pct(counts[index], answered) }))
      .sort((a, b) => b.count - a.count || a.index - b.index);
    return { id: q.id, title: QUESTION_TITLES[q.id], question: q.q, answered, options };
  });
}
