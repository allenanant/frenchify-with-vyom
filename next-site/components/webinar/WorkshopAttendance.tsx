'use client';

import { useEffect, useState } from 'react';
import { Users } from 'lucide-react';

function viewerId(session: number) {
  const id = crypto.randomUUID();
  try {
    // Share a random ID between tabs, and rotate it for the next workshop.
    const key = 'frenchify-workshop-viewer';
    const saved = localStorage.getItem(key);
    if (saved?.startsWith(`${session}:`)) return saved.slice(String(session).length + 1);
    localStorage.setItem(key, `${session}:${id}`);
  } catch {
    // Private browsing may disable storage. Keep the ID in memory instead.
  }
  return id;
}

export default function WorkshopAttendance({ startsAtMs }: { startsAtMs: number }) {
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    const viewer = viewerId(startsAtMs);
    let request: AbortController | undefined;

    async function refresh() {
      request?.abort();
      if (document.hidden) return;
      const current = new AbortController();
      request = current;
      const timeout = window.setTimeout(() => current.abort(), 8000);
      try {
        const response = await fetch('/webinar-rerun/viewers/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ viewer }),
          signal: current.signal,
          cache: 'no-store',
        });
        const data = response.status === 200 ? await response.json() : null;
        if (request === current) setCount(Number.isInteger(data?.attendees) ? data.attendees : null);
      } catch {
        if (request === current) setCount(null);
      } finally {
        window.clearTimeout(timeout);
      }
    }

    void refresh();
    const timer = window.setInterval(refresh, 20000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      request?.abort();
      request = undefined;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [startsAtMs]);

  if (count === null) return null;
  return (
    <span className="ml-auto flex shrink-0 items-center gap-1.5 text-[13px] font-medium text-slate-200 sm:ml-0">
      <Users size={17} aria-hidden />
      <span className="tabular-nums">{count}</span> {count === 1 ? 'attendee' : 'attendees'}
    </span>
  );
}
