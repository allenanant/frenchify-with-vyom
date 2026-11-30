'use client';

import Image from 'next/image';
import Link from 'next/link';
import { motion, useScroll, useTransform } from 'framer-motion';
import { useRef } from 'react';
import { ArrowRight, Sparkles, BadgeCheck, ClipboardCheck, Globe2 } from 'lucide-react';
import { FRENCH_PR_QUIZ_CTA, FRENCH_PR_QUIZ_PATH } from '@/lib/french-pr-quiz';
import './home-hero-winter.css';

const HERO_IMAGE_SRC = '/vyom-hero-classroom-aug24-2026.webp';

export default function HomeV2Hero() {
  const sectionRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  });

  const bgY = useTransform(scrollYProgress, [0, 1], [0, 120]);
  const bgScale = useTransform(scrollYProgress, [0, 1], [1, 1.06]);
  const titleY = useTransform(scrollYProgress, [0, 1], [0, -60]);

  return (
    <section
      ref={sectionRef}
      id="home-v2-hero"
      className="home-hero-winter relative overflow-hidden bg-[#f5f7f2] md:min-h-[88vh] lg:min-h-[92vh]"
    >
      {/* Background photo — desktop & tablet only. */}
      <motion.div
        aria-hidden
        style={{ y: bgY, scale: bgScale }}
        className="pointer-events-none absolute inset-0 hidden md:block"
      >
        <Image
          src={HERO_IMAGE_SRC}
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover object-[78%_center] md:object-[75%_center] lg:object-[center_center]"
        />
        {/* Only tint the left side; keep the portrait clear on the right. */}
        <div className="winter-photo-wash absolute inset-0" />
      </motion.div>

      {/* The frost texture sits on the copy side, not over the portrait. */}
      <div aria-hidden className="pointer-events-none absolute inset-0 hidden md:block">
        <div className="absolute -top-40 -left-32 h-[480px] w-[480px] rounded-full bg-[#408574] opacity-[0.14] blur-[160px]" />
      </div>

      <div className="relative mx-auto w-full max-w-[1440px] px-5 md:px-10 lg:px-14 pt-12 pb-0 md:pt-20 md:pb-28 lg:pt-24 lg:pb-32">
        <div className="grid lg:grid-cols-12 gap-12 lg:gap-10 items-center">
          {/* LEFT: Headline + CTA (kept on left so it doesn't overlap Vyom) */}
          <motion.div style={{ y: titleY }} className="lg:col-span-7 relative z-10">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#d6e3d8] bg-[#fcfbf5] px-3.5 py-1.5 shadow-[0_8px_24px_-12px_rgba(25,80,60,0.25)]">
              <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-[#36745d]" />
              <span className="text-[12px] font-extrabold uppercase tracking-[0.18em] text-[#285a47]">Vyom, a Pioneer in French for Canadian PR</span>
            </div>

            <h1 className="font-display font-bold text-[#111827] tracking-[-0.04em] leading-[0.96] text-[40px] sm:text-[54px] md:text-[46px] lg:text-[72px]">
              <span className="block">Clearing TEF &amp; TCF</span>{' '}
              <span className="block"><span className="inline-block shimmer-text">with Frenchify.</span></span>
            </h1>

            <section aria-labelledby="homepage-quiz-heading" className="mt-7 max-w-[570px]">
              <div className="flex items-start gap-3 sm:gap-4">
                <span className="grid h-[54px] w-[54px] shrink-0 place-items-center rounded-2xl border border-[#ead2aa] bg-[#f5e4c4] text-[#234638] shadow-[0_10px_25px_-10px_#ae8154] sm:h-16 sm:w-16">
                  <ClipboardCheck className="h-8 w-8 sm:h-9 sm:w-9" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#6f3140] sm:text-xs">Start here · Free quiz</p>
                  <h2 id="homepage-quiz-heading" className="mt-1.5 font-display text-[24px] font-bold leading-[1.14] tracking-[-0.025em] text-[#111827] sm:text-[31px]">
                    Short on Time for French? <span className="text-[#2b6652]">Find Out What to Prioritize Now.</span>
                  </h2>
                </div>
              </div>
              <p className="mt-3 text-[15px] leading-relaxed text-[#374151] md:text-[16px]">Get a free, personalized French study plan for Canadian PR. No account or payment needed.</p>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <a
                  href={FRENCH_PR_QUIZ_PATH}
                  className="group inline-flex min-h-[60px] w-full items-center justify-center gap-3 rounded-full bg-[#863b4d] px-6 py-3 text-center text-[16px] font-extrabold leading-tight text-[#fffaf4] shadow-[0_15px_32px_-9px_rgba(113,47,62,0.45)] transition-colors hover:bg-[#6d2d3c] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#6d2d3c] sm:w-auto sm:px-7 sm:text-[17px]"
                >
                  {FRENCH_PR_QUIZ_CTA}
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white/15 text-white">
                    <ArrowRight className="h-[17px] w-[17px] transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                  </span>
                </a>
                <Link
                  href="/courses/"
                  className="group inline-flex min-h-[60px] w-full items-center justify-center gap-3 rounded-full border-2 border-[#98b8a8] bg-[#fffefa] px-6 py-3 text-center text-[16px] font-bold leading-tight text-[#244c3c] shadow-sm transition-colors hover:border-[#417862] hover:bg-[#eef5ed] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#417862] sm:w-auto sm:text-[17px]"
                >
                  Explore Programs
                  <ArrowRight className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </Link>
              </div>
            </section>

            <div className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-3 text-[13px] text-[#4b5563]">
              <span className="inline-flex items-center gap-1.5">
                <BadgeCheck className="h-4 w-4 text-[#16a34a]" />
                <span className="font-medium">Verified TEF/TCF Results</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Globe2 className="h-4 w-4 text-[#2563eb]" />
                <span className="font-medium">TEF • TCF • TEFAQ</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 text-[#f59e0b]" />
                <span className="font-medium">Flexible Live + Self-Paced Options</span>
              </span>
            </div>

            {/* Mobile-only full-width hero image (below the content) */}
            <div className="md:hidden -mx-5 mt-8">
              <Image
                src="/hero-classroom-aug24-2026-mobile.jpg"
                alt="Vyom mentoring a live French class"
                width={770}
                height={726}
                priority
                className="block w-full h-auto"
              />
            </div>
          </motion.div>

        </div>
      </div>
    </section>
  );
}
