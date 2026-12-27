'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowDown, LockKeyhole, MessagesSquare, X } from 'lucide-react';
import { workshopExamples } from './workshopExamples';

function timestamp(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

export default function WorkshopChat({ elapsed, beforeStart, onClose }: { elapsed: number; beforeStart: boolean; onClose: () => void }) {
  const listRef = useRef<HTMLDivElement>(null);
  const atBottom = useRef(true);
  const [unread, setUnread] = useState(false);
  const examples = beforeStart ? workshopExamples.slice(0, 2) : workshopExamples.filter(item => item.at <= elapsed);
  const answered = beforeStart || elapsed >= examples[examples.length - 1].at + 8;

  function scrollToLatest() {
    const list = listRef.current;
    if (!list) return;
    list.scrollTop = list.scrollHeight;
    atBottom.current = true;
    setUnread(false);
  }

  useEffect(() => {
    if (atBottom.current) scrollToLatest();
    else setUnread(true);
  }, [examples.length, answered]);

  return (
    <aside id="workshop-chat" aria-label="Workshop Q&A"
      className="flex h-full min-h-0 flex-col overflow-hidden rounded-[20px] bg-white text-slate-900">
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-200 px-5 py-4">
        <div className="flex items-center gap-2.5">
          <MessagesSquare size={21} className="text-[#214773]" aria-hidden />
          <h2 className="text-[16px] font-bold tracking-tight">Workshop Q&A</h2>
        </div>
        <button type="button" aria-label="Close Q&A" onClick={onClose}
          className="rounded-full p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900">
          <X size={19} aria-hidden />
        </button>
      </div>
      <div className="relative min-h-0 flex-1">
        <div ref={listRef} role="log" aria-label="Sample questions and answers"
          onScroll={() => {
            const list = listRef.current;
            if (!list) return;
            atBottom.current = list.scrollHeight - list.clientHeight - list.scrollTop < 48;
            if (atBottom.current) setUnread(false);
          }}
          className="absolute inset-0 overflow-y-auto overscroll-contain px-5 py-5">
          <p className="mb-5 text-[13px] leading-5 text-slate-500">
            Sample questions and answers for this replay.
          </p>
          {examples.map((item, index) => (
            <article key={item.at} className="space-y-4 border-b border-slate-100 py-5 first-of-type:pt-0 last:border-0">
              <div className="flex items-start gap-3">
                <span aria-hidden className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                  index % 2 ? 'bg-[#f9e9c6] text-[#74530d]' : 'bg-[#e3edf9] text-[#274d76]'
                }`}>{item.initials}</span>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[13px] font-semibold">Sample question</span>
                    <span className="text-[11px] tabular-nums text-slate-500">{beforeStart ? null : timestamp(item.at)}</span>
                  </div>
                  <p className="mt-1 text-[14px] leading-[1.5] text-slate-700">{item.question}</p>
                </div>
              </div>
              {(index < examples.length - 1 || answered) && (
                <div className="flex items-start gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#f0f4f9]">
                    <img src="/brand/icon-32.png" alt="" width={20} height={20} />
                  </span>
                  <div>
                    <span className="text-[13px] font-bold text-[#163a61]">Frenchify</span>
                    <p className="mt-1 text-[14px] leading-[1.5] text-slate-700">{item.answer}</p>
                  </div>
                </div>
              )}
            </article>
          ))}
        </div>
        {unread && (
          <button type="button" onClick={scrollToLatest}
            className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full bg-[#163a61] px-3 py-2 text-xs font-semibold text-white shadow-md">
            <ArrowDown size={15} aria-hidden /> New examples
          </button>
        )}
      </div>
      <div className="shrink-0 border-t border-slate-200 p-4">
        <div className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-slate-100 px-2 text-center text-[13px] font-medium text-slate-600">
          <LockKeyhole size={15} aria-hidden /> Live Q&A is disabled for this replay
        </div>
      </div>
    </aside>
  );
}
