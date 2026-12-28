'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { BookOpen, Gift, MessageSquareText, Trash2, X } from 'lucide-react';
import WorkshopFaq from './WorkshopFaq';
import WorkshopOffers from './WorkshopOffers';

type Question = { id: number; text: string; time: string };

export default function WorkshopPanel({ elapsed, offerCount, onClose }: {
  elapsed: string;
  offerCount: number;
  onClose: () => void;
}) {
  const [active, setActive] = useState<'faqs' | 'questions' | 'offers'>('faqs');
  const showQuestions = active === 'questions';

  const offersAvailable = offerCount > 0;
  useEffect(() => {
    if (offersAvailable) setActive('offers');
  }, [offersAvailable]);
  const [draft, setDraft] = useState('');
  const [questions, setQuestions] = useState<Question[]>([]);
  const nextId = useRef(0);
  const history = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (showQuestions && history.current) history.current.scrollTop = history.current.scrollHeight;
  }, [showQuestions, questions.length]);

  function addQuestion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = draft.trim();
    if (!text) return;
    const question = { id: nextId.current++, text, time: elapsed };
    setQuestions(previous => [...previous, question]);
    setDraft('');
  }

  const tab = 'flex min-h-10 items-center justify-center gap-2 rounded-xl px-2 text-[13px] font-semibold transition-colors';
  const selected = 'bg-[#183958] text-white';
  const inactive = 'text-slate-600 hover:bg-slate-100';

  return (
    <aside id="workshop-panel" aria-label="Workshop resources"
      className="flex h-full min-h-0 flex-col overflow-hidden rounded-[20px] bg-white text-slate-900">
      <div className="flex shrink-0 items-center gap-1.5 border-b border-slate-200 px-3 py-3">
        <div className={`grid flex-1 gap-1 ${offerCount ? 'grid-cols-3' : 'grid-cols-2'}`} role="group" aria-label="Workshop resources">
          <button type="button" aria-pressed={active === 'faqs'} onClick={() => setActive('faqs')}
            className={`${tab} ${active === 'faqs' ? selected : inactive}`}>
            <BookOpen size={17} aria-hidden /> FAQs
          </button>
          <button type="button" aria-pressed={showQuestions} onClick={() => setActive('questions')}
            className={`${tab} ${showQuestions ? selected : inactive}`}>
            <MessageSquareText size={17} aria-hidden /> Q&A
          </button>
          {offerCount > 0 && (
            <button type="button" aria-pressed={active === 'offers'} onClick={() => setActive('offers')}
              className={`${tab} ${active === 'offers' ? selected : inactive}`}>
              <Gift size={17} aria-hidden /> Offers
            </button>
          )}
        </div>
        <button type="button" aria-label="Close workshop panel" onClick={onClose}
          className="rounded-full p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900">
          <X size={19} aria-hidden />
        </button>
      </div>

      {active === 'offers' && <WorkshopOffers count={offerCount} />}
      <div className={active === 'faqs' ? 'flex min-h-0 flex-1 flex-col' : 'hidden'}>
        <WorkshopFaq />
      </div>

      <div className={showQuestions ? 'flex min-h-0 flex-1 flex-col' : 'hidden'}>
        <div ref={history} role="log" aria-label="Q&A notes"
          className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 py-4">
          {questions.length === 0 && (
            <div className="flex h-full flex-col items-center justify-center gap-3 text-center text-slate-500">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#eef4fb] text-[#214773]">
                <MessageSquareText size={24} aria-hidden />
              </span>
              <p className="max-w-[230px] text-sm leading-5">Write down questions as you watch the workshop.</p>
            </div>
          )}
          {questions.map(question => (
            <div key={question.id} className="ml-auto flex max-w-[90%] flex-col items-end gap-1">
              <p className="whitespace-pre-wrap rounded-2xl rounded-br-sm bg-[#e5effc] px-4 py-3 text-[14px] leading-[1.55] text-[#183958] [overflow-wrap:anywhere]">
                {question.text}
              </p>
              <div className="flex items-center gap-2 text-[12px] text-slate-500">
                <span className="tabular-nums">You · {question.time}</span>
                <button type="button" aria-label="Delete question"
                  onClick={() => setQuestions(previous => previous.filter(item => item.id !== question.id))}
                  className="rounded-md p-1.5 hover:bg-slate-100 hover:text-slate-900">
                  <Trash2 size={14} aria-hidden />
                </button>
              </div>
            </div>
          ))}
        </div>
        <form onSubmit={addQuestion} className="shrink-0 border-t border-slate-200 px-4 py-3">
          <div className="flex items-end gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-2 focus-within:border-blue-500">
            <textarea aria-label="Write a private question" placeholder="Write a question…" rows={2} maxLength={1000}
              value={draft} onChange={event => setDraft(event.target.value)}
              onKeyDown={event => {
                if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  event.currentTarget.form?.requestSubmit();
                }
              }}
              className="min-w-0 flex-1 resize-none bg-transparent px-2 py-1 text-base leading-5 text-slate-900 outline-none placeholder:text-slate-500 sm:text-sm" />
            <button type="submit" disabled={!draft.trim()}
              className="h-9 shrink-0 rounded-xl bg-[#183958] px-3 text-[13px] font-semibold text-white hover:bg-[#235685] disabled:bg-slate-200 disabled:text-slate-500">
              Save note
            </button>
          </div>
        </form>
      </div>
    </aside>
  );
}
