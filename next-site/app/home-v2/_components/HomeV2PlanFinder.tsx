'use client';

import { ArrowRight, BookOpen, Flag, GraduationCap, TimerReset } from 'lucide-react';
import Reveal from '@/components/motion/Reveal';
import { FRENCH_PR_QUIZ_CTA, FRENCH_PR_QUIZ_PATH } from '@/lib/french-pr-quiz';

const signals = [
  { Icon: GraduationCap, title: 'Your current French level', copy: 'Start at the right foundation.' },
  { Icon: Flag, title: 'Your CLB goal', copy: 'Plan for CLB 5 or CLB 7+.' },
  { Icon: TimerReset, title: 'Your timeline', copy: 'Know what to prioritize if your work permit timeline is tight.' },
  { Icon: BookOpen, title: 'How you like to study', copy: 'Find a study format that fits your schedule.' },
];

export default function HomeV2PlanFinder() {
  return (
    <section className="relative overflow-hidden border-y border-[#dce5db] bg-[#edf3ee] py-20 md:py-24">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -left-28 top-0 h-72 w-72 rounded-full bg-[#4f816d]/15 blur-[110px]" />
        <div className="absolute -right-24 bottom-0 h-72 w-72 rounded-full bg-[#b16a76]/10 blur-[110px]" />
      </div>

      <div className="relative mx-auto max-w-[1280px] px-5 md:px-10">
        <Reveal>
          <div className="mx-auto max-w-3xl text-center">
            <span className="text-[11px] font-extrabold uppercase tracking-[0.22em] text-[#366754]">
              Your best next step
            </span>
            <h2 className="mt-3 font-display text-[36px] font-bold leading-[1.05] tracking-[-0.03em] text-[#111827] md:text-[50px]">
              Not sure where to start?
            </h2>
            <p className="mx-auto mt-5 max-w-2xl text-[16px] leading-[1.7] text-[#5f6b7a] md:text-[18px]">
              Take the free quiz to see what to study first and get a personalized path for your TEF or TCF Canada goal.
            </p>
          </div>
        </Reveal>

        <div className="mt-11 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {signals.map((signal, index) => (
            <Reveal key={signal.title} delay={index * 0.08}>
              <article className="h-full rounded-3xl border border-[#dce5db] bg-white p-6 shadow-[0_14px_36px_-24px_rgba(15,23,42,0.3)] transition-all duration-300 hover:-translate-y-1 hover:border-[#a9c3b2] hover:shadow-[0_22px_44px_-24px_rgba(37,99,235,0.35)]">
                <span className="grid h-11 w-11 place-items-center rounded-2xl bg-[#e9f2ea] text-[#366754]">
                  <signal.Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-5 font-display text-[17px] font-bold tracking-[-0.02em] text-[#111827]">
                  {signal.title}
                </h3>
                <p className="mt-2 text-[13px] leading-[1.6] text-[#6b7280]">{signal.copy}</p>
              </article>
            </Reveal>
          ))}
        </div>

        <Reveal delay={0.32}>
          <div className="mt-10 text-center">
            <a
              href={FRENCH_PR_QUIZ_PATH}
              className="group inline-flex min-h-14 w-full max-w-[440px] items-center justify-center gap-3 rounded-full bg-[#315e4c] px-6 py-4 text-center text-[14px] font-bold leading-snug text-white shadow-[0_18px_38px_-14px_rgba(49,94,76,0.5)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#234a3a] sm:w-auto sm:px-7 sm:text-[15px]"
            >
              {FRENCH_PR_QUIZ_CTA}
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </a>
            <p className="mt-4 text-[12px] font-medium text-[#6b7280]">
              Completely free · No account or payment needed
            </p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
