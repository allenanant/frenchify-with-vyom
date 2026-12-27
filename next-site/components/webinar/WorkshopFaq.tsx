'use client';

import { useState } from 'react';
import { ArrowUpRight, BookOpen, ChevronDown, Search, X } from 'lucide-react';
import { workshopFaqs } from './workshopFaqs';

const categories = ['All', 'Learning', 'Programs', 'Exams'] as const;

export default function WorkshopFaq({ onClose }: { onClose: () => void }) {
  const [category, setCategory] = useState<(typeof categories)[number]>('All');
  const [query, setQuery] = useState('');
  const words = query.trim().toLowerCase().split(/\s+/);
  const entries = workshopFaqs.filter(item => {
    if (category !== 'All' && item.category !== category) return false;
    const text = [item.category, item.topic, item.q, item.a].join(' ').toLowerCase();
    return words.every(word => text.includes(word));
  });

  return (
    <aside id="workshop-faq" aria-label="Frenchify FAQs"
      className="flex h-full min-h-0 flex-col overflow-hidden rounded-[20px] bg-white text-slate-900">
      <div className="shrink-0 border-b border-slate-200 px-4 pb-3 pt-4 sm:px-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2.5 text-[17px] font-bold tracking-tight">
            <BookOpen size={21} className="text-[#214773]" aria-hidden /> Frenchify FAQs
          </h2>
          <button type="button" aria-label="Close FAQs" onClick={onClose}
            className="rounded-full p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900">
            <X size={19} aria-hidden />
          </button>
        </div>
        <label className="mt-3 flex items-center gap-2 rounded-xl bg-slate-100 px-3 py-2 text-slate-500 focus-within:ring-2 focus-within:ring-blue-500">
          <Search size={17} aria-hidden />
          <input type="search" aria-label="Search FAQs" placeholder="Search FAQs"
            value={query} onChange={event => setQuery(event.target.value)}
            className="min-w-0 flex-1 bg-transparent text-base text-slate-900 outline-none placeholder:text-slate-500 sm:text-sm" />
        </label>
        <div className="mt-3 flex flex-wrap items-center gap-1" role="group" aria-label="FAQ topics">
          {categories.map(name => (
            <button key={name} type="button" aria-pressed={name === category} onClick={() => setCategory(name)}
              className={`rounded-full px-2.5 py-1.5 text-[12px] font-semibold transition-colors ${
                name === category ? 'bg-[#183958] text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}>
              {name}
            </button>
          ))}
        </div>
      </div>
      <div key={category + query} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 sm:px-5">
        {entries.map(item => (
          <details key={item.topic ? item.topic + item.q : item.q} name="workshop-faq" className="group border-b border-slate-100 last:border-0">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 py-4 text-[14px] font-semibold leading-5 text-slate-800 hover:text-blue-700 [&::-webkit-details-marker]:hidden">
              <span>
                {item.topic && <span className="mb-1 block text-xs font-medium text-slate-500">{item.topic}</span>}
                {item.q}
              </span>
              <ChevronDown size={17} aria-hidden className="shrink-0 text-slate-500 transition-transform group-open:rotate-180" />
            </summary>
            <div className="pb-4 text-[14px] leading-[1.6] text-slate-600">
              <p>{item.a}</p>
              {item.link && (
                <a href={item.link.href} target="_blank" rel="noopener noreferrer"
                  className="mt-2 inline-flex items-center gap-1 font-semibold text-blue-700 hover:underline">
                  {item.link.label}<ArrowUpRight size={15} aria-hidden />
                </a>
              )}
            </div>
          </details>
        ))}
        {entries.length === 0 && (
          <p className="py-6 text-sm text-slate-600" role="status">No matches. Try another search or select All.</p>
        )}
      </div>
    </aside>
  );
}
