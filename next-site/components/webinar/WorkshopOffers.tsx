'use client';

import { useState } from 'react';
import { ArrowUpRight, Check, Copy } from 'lucide-react';

const offers = [
  {
    at: 51 * 60 + 5,
    title: 'A1 Intensive + Pronunciation pack',
    code: 'A1250',
    href: 'https://book.stripe.com/cNicN5gHZ3Rk6MSdmU5sA1B',
  },
  {
    at: 51 * 60 + 10,
    title: 'A2 Intensive + Pronunciation pack',
    code: 'A1250',
    href: 'https://book.stripe.com/3cI6oHezR5Zs1syeqY5sA1D',
  },
  {
    at: 51 * 60 + 15,
    title: 'A1A2 Pronunciation Combo Pack',
    code: 'Frenchify400',
    href: 'https://book.stripe.com/fZu00jajBcnQ9Z41Ec5sA1C',
  },
];

export function availableOfferCount(seconds: number) {
  return offers.filter(offer => seconds >= offer.at).length;
}

function OfferCard({ offer }: { offer: (typeof offers)[number] }) {
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'manual'>('idle');

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(offer.code);
      setCopyState('copied');
    } catch {
      setCopyState('manual');
    }
  }

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm">
      <h3 className="text-[15px] font-bold leading-5 text-[#183958]">{offer.title}</h3>
      <div className="my-2 flex flex-wrap items-center gap-2 text-xs text-slate-600">
        <span>Discount code</span>
        <code className="select-all rounded-md bg-amber-50 px-2 py-1 text-[14px] font-bold text-[#80500a]">{offer.code}</code>
        <button type="button" onClick={copyCode} aria-label={`Copy discount code for ${offer.title}`}
          className="inline-flex items-center gap-1 rounded-md p-1.5 font-semibold text-[#214773] hover:bg-slate-100">
          {copyState === 'copied' ? <><Check size={15} aria-hidden /> Copied</> : <Copy size={15} aria-hidden />}
        </button>
      </div>
      {copyState === 'manual' && <p className="mb-2 text-xs text-slate-600">Select the code above to copy it.</p>}
      <a href={offer.href} target="_blank" rel="noopener noreferrer" aria-label={`Register for ${offer.title}`}
        className="flex min-h-10 items-center justify-center gap-2 rounded-xl bg-[#183958] px-3 text-sm font-semibold text-white hover:bg-[#235685]">
        Register now <ArrowUpRight size={16} aria-hidden />
      </a>
    </article>
  );
}

export default function WorkshopOffers({ count }: { count: number }) {
  return (
    <section aria-label="Boxing Day offers" className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-slate-50 p-3">
      <h2 className="mb-3 text-[16px] font-bold text-[#183958]">Boxing Day special</h2>
      <div className="space-y-3" aria-live="polite">
        {offers.slice(0, count).map(offer => <OfferCard key={offer.at} offer={offer} />)}
      </div>
    </section>
  );
}
