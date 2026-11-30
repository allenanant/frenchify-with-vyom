'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { ClipboardCheck, Target, BookOpen, ArrowRight } from 'lucide-react';
import Magnetic from '@/components/motion/Magnetic';
import Reveal from '@/components/motion/Reveal';
import { FRENCH_PR_QUIZ_CTA, FRENCH_PR_QUIZ_PATH } from '@/lib/french-pr-quiz';

const benefits = [
  {
    Icon: Target,
    title: 'A starting point for your level',
    copy: 'Tell us what you can do in French and get a suggested first step.',
  },
  {
    Icon: BookOpen,
    title: 'Program recommendation',
    copy: 'Discover which Frenchify program fits your timeline and your TEF target score.',
  },
];

export default function HomeV2MegaCta() {
  return (
    <section className="relative bg-[#f7f8f4] pt-12 pb-24 md:pb-32">
      <div className="mx-auto max-w-[1280px] px-5 md:px-10">
        <div className="relative overflow-hidden rounded-[32px] bg-gradient-to-br from-[#12372f] via-[#204c3e] to-[#153a31] p-8 md:p-14 lg:p-20 shadow-[0_40px_80px_-30px_rgba(15,23,42,0.5)]">
          {/* animated background blobs */}
          <motion.div
            aria-hidden
            animate={{ x: [0, 60, 0], y: [0, 40, 0] }}
            transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
            className="pointer-events-none absolute -top-40 -left-20 h-[480px] w-[480px] rounded-full bg-[#5d8c79] opacity-30 blur-[160px]"
          />
          <motion.div
            aria-hidden
            animate={{ x: [0, -60, 0], y: [0, -40, 0] }}
            transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
            className="pointer-events-none absolute -bottom-40 -right-20 h-[520px] w-[520px] rounded-full bg-[#b76f7d] opacity-25 blur-[160px]"
          />
          {/* dot grid */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                'radial-gradient(rgba(255,255,255,0.4) 1px, transparent 1px)',
              backgroundSize: '24px 24px',
            }}
          />

          <div aria-hidden="true" className="pointer-events-none absolute right-0 top-0 h-[92px] w-[145px] bg-[url('/winter/pine-and-baubles.svg')] bg-contain bg-right-top bg-no-repeat opacity-55 md:h-32 md:w-56" />

          <div className="relative grid lg:grid-cols-12 gap-12 lg:gap-16 items-center">
            <div className="lg:col-span-7">
              <Reveal direction="up">
                <span className="inline-flex items-center gap-2 rounded-full bg-white/5 border border-white/15 px-3 py-1.5 text-[11px] font-extrabold tracking-[0.2em] uppercase text-[#f2d5a6]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#f2d5a6]" />
                  Ready when you are
                </span>
              </Reveal>

              <Reveal direction="up" delay={0.1}>
                <h2 className="mt-6 font-display text-[42px] md:text-[64px] lg:text-[80px] font-bold text-white tracking-[-0.04em] leading-[0.96]">
                  Build your <br />
                  <span className="bg-gradient-to-r from-[#fff8eb] via-[#f1d9b1] to-[#e4a5b1] bg-clip-text text-transparent">
                    French plan
                  </span>{' '}
                  today.
                </h2>
              </Reveal>

              <Reveal direction="up" delay={0.2}>
                <p className="mt-6 max-w-[520px] text-[16px] md:text-[18px] leading-[1.6] text-white/75">
                  Tell us about your current French, your goal, and how you prefer to learn. Get your personalized study recommendation for free.
                </p>
              </Reveal>

              <Reveal direction="up" delay={0.3}>
                <div className="mt-9 flex flex-wrap items-center gap-4">
                  <Magnetic className="w-full sm:w-auto">
                    <a
                      href={FRENCH_PR_QUIZ_PATH}
                      className="group inline-flex w-full items-center justify-center gap-3 rounded-full bg-[#efd8b0] px-7 py-4 text-[15px] font-bold text-[#0A1426] shadow-[0_20px_40px_-15px_rgba(245,158,11,0.45)] hover:bg-[#fff0d6] transition-colors duration-300 sm:w-auto"
                    >
                      <ClipboardCheck className="h-4 w-4" />
                      {FRENCH_PR_QUIZ_CTA}
                      <span className="grid h-7 w-7 place-items-center rounded-full bg-[#0A1426]/10 group-hover:bg-white/20 transition-colors">
                        <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </a>
                  </Magnetic>
                  <Magnetic className="w-full sm:w-auto">
                    <Link
                      href="/courses"
                      className="inline-flex w-full items-center justify-center gap-3 rounded-full border border-white/20 px-6 py-4 text-[15px] font-semibold text-white hover:bg-white/5 transition-colors duration-300 sm:w-auto"
                    >
                      See all programs
                    </Link>
                  </Magnetic>
                </div>
              </Reveal>
            </div>

            <Reveal direction="right" delay={0.25} className="lg:col-span-5">
              <div className="space-y-4">
                {benefits.map((b) => (
                  <div
                    key={b.title}
                    className="rounded-2xl bg-white/[0.04] border border-white/10 p-5 md:p-6 backdrop-blur-sm"
                  >
                    <div className="flex items-start gap-4">
                      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[#386857] to-[#638678] text-white shadow-[0_10px_24px_-10px_rgba(37,99,235,0.7)]">
                        <b.Icon className="h-5 w-5" />
                      </span>
                      <div>
                        <h3 className="font-display text-[18px] font-extrabold text-white tracking-[-0.01em]">
                          {b.title}
                        </h3>
                        <p className="mt-1 text-[13.5px] leading-[1.55] text-white/70">
                          {b.copy}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
                <div className="rounded-2xl border border-dashed border-white/15 p-5 md:p-6">
                  <div className="text-[11px] font-extrabold tracking-[0.2em] uppercase text-[#f2d5a6]">
                    Your result
                  </div>
                  <div className="mt-2 font-display text-[28px] md:text-[32px] font-extrabold text-white tracking-[-0.02em]">
                    Know what to study first
                  </div>
                  <div className="text-[13px] text-white/65">
                    See your recommended study path as soon as you submit.
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}
