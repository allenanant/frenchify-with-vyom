'use client';

import Image from 'next/image';
import type { ReactNode } from 'react';
import { useState } from 'react';
import {
  ArrowRight,
  BadgeCheck,
  Check,
  ChevronDown,
  ExternalLink,
  Mail,
  ShieldCheck,
  Sparkles,
  UserRoundCheck,
  Video,
} from 'lucide-react';
import Reveal from '@/components/motion/Reveal';
import { cn } from '@/lib/cn';
import { FRENCH_PR_QUIZ_PATH } from '@/lib/french-pr-quiz';

const focusRing =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2';

const links = {
  khushi: 'https://api.leadconnectorhq.com/widget/bookings/khushi-patel',
  ashish:
    'https://api.leadconnectorhq.com/widget/bookings/ashish-kohli-30-mins-one-on-onf25esfyjd43idglfps8uq446',
  harleen:
    'https://api.leadconnectorhq.com/widget/bookings/harleen-kaur-30-mins-one-on-onf25esfyjd43id7imab6s2fmxiihif9',
  a1Analysis: 'https://learn.frenchifywithvyom.com/l/4ad717fb2a',
  a2Analysis: 'https://learn.frenchifywithvyom.com/l/0cbde9620f',
  masterclass: 'https://www.frenchifywithvyom.com/sunday-webinar/',
  beginner: 'https://frenchifywithvyom.com/frenchify-beginner-program/',
  courses: '/courses/',
  email: 'mailto:admin@frenchifywithvyom.com',
  portal: 'https://learn.frenchifywithvyom.com/',
} as const;

const approvedPortraits = {
  khushi: '/team/khushi-patel.jpg',
  harleen: '/team/harleen-kaur.jpg',
  // Same photo as his card on /one-on-one-speaking (Vyom: "His photo is provided earlier").
  ashish:
    'https://assets.cdn.filesafe.space/cmjlzerv4DUDyZFj6PYO/media/6a32671a5408771d1634c5df.png',
} as const;

type Advisor = {
  name: string;
  initials: string;
  badge: string;
  meta: string;
  description: string;
  originalPrice?: string;
  price: string;
  button: string;
  href: string;
  imageSrc?: string;
  imagePosition?: string;
  recommended?: boolean;
};

const consultationAdvisor: Advisor = {
  name: 'Khushi Patel',
  initials: 'KP',
  badge: 'Co-creator and founder',
  meta: 'Frenchify founder · 20 min phone call',
  description:
    'Khushi built the Frenchify course with Vyom. Ask her about your goals, timeline and program options, and get help deciding where to start.',
  originalPrice: '$10',
  price: 'CAD $4.99',
  button: 'Book with Khushi',
  href: links.khushi,
  imageSrc: approvedPortraits.khushi,
  imagePosition: 'object-[50%_35%]',
};

type LevelAction = { label: string; href: string; external?: boolean };
type LevelChoice = {
  id: string;
  label: string;
  nextStep: string;
  explanation: string;
  followUp?: ReactNode;
  actions: readonly LevelAction[];
};

const analysisPrices = { a1: 'CAD $20', a2: 'CAD $25' } as const;
const followUpLink = cn('font-semibold text-brand-blue underline underline-offset-4 hover:text-brand-blue-deep', focusRing);

const levelChoices: readonly LevelChoice[] = [
  {
    id: 'beginner',
    label: 'I’m a complete beginner',
    nextStep: 'Plan your first steps with Khushi',
    explanation:
      'In a 20-minute call, Khushi will explain how Frenchify’s programs work, help you choose a format that fits your schedule, and map out what to study first based on your French goals for Canadian PR.',
    followUp: 'Want to try a lesson first? You can sign up for the free Beginner Program preview separately.',
    actions: [
      { label: 'Book with Khushi · ' + consultationAdvisor.price, href: links.khushi, external: true },
      { label: 'Get the free Beginner Program', href: '/frenchify-beginner-program/' },
    ],
  },
  {
    id: 'basics',
    label: 'I’ve studied the basics and want to know where to start',
    nextStep: 'Check your foundation with the A1 analysis test',
    explanation:
      'If you know common verbs and can put simple sentences together but aren’t sure where to start, the A1 analysis test shows whether to review A1 or move into A2.',
    followUp: (
      <>
        Once you have your score, email us at{' '}
        <a href={links.email} className={followUpLink}>admin@frenchifywithvyom.com</a>{' '}
        or <a href="#calls" className={followUpLink}>book a consultation</a>. We’ll help you plan what to study next based on your results.
      </>
    ),
    actions: [{ label: 'Take the A1 analysis test · ' + analysisPrices.a1, href: links.a1Analysis, external: true }],
  },
  {
    id: 'a2-speaking',
    label: 'I’ve studied more grammar, but speaking is still hard',
    nextStep: 'Find your starting level with the A2 analysis test',
    explanation:
      'If you’ve worked on past tenses, conditionals and the future tense, and you’ve practised reading and listening but still find speaking hard, take the A2 analysis test. You don’t have to be sure you’re at A2. The test helps identify what you already know and what to work on next.',
    followUp: (
      <>
        After the test, <a href={links.email} className={followUpLink}>email us your results</a> so we can recommend where to start.
      </>
    ),
    actions: [{ label: 'Take the A2 analysis test · ' + analysisPrices.a2, href: links.a2Analysis, external: true }],
  },
  {
    id: 'exam-prep',
    label: 'I’m ready to start TEF/TCF exam prep',
    nextStep: 'Get a speaking assessment from Ashish or Harleen',
    explanation:
      'If you’ve covered core grammar and practised reading, listening, writing and speaking, book a live speaking assessment with Ashish or Harleen. They’ll listen to how you use French and recommend the exam-prep level that fits.',
    followUp: (
      <>
        If you’re still unsure about your A2 foundation, <a href="#a2-analysis-test" className={followUpLink}>take the A2 analysis test first</a>.
      </>
    ),
    actions: [{ label: 'See Ashish and Harleen’s assessments', href: '#speaking-analysis' }],
  },
  {
    id: 'unsure',
    label: 'I’m not sure of my level',
    nextStep: 'Take the free quiz or compare the courses',
    explanation:
      'Take the free French plan quiz for a starting recommendation, or browse the course outlines to see what each level covers. If you’re between two levels, we generally recommend starting with the lower one so you can get comfortable with the basics before moving on.',
    actions: [
      { label: 'Take the free French plan quiz', href: FRENCH_PR_QUIZ_PATH },
      { label: 'Browse the courses', href: links.courses },
    ],
  },
];

const chips = [
  'A1 to B2 courses',
  'Flex and Intensive options',
  'TEF & TCF Canada prep',
  'CLB 5 & CLB 7 training',
  'Level analysis & live speaking evaluation',
  'One-on-one or group sessions',
];

const faqs = [
  {
    question: "I'm a complete beginner. Which call should I book?",
    answer:
      'Book a consultation with Khushi for help choosing a program and planning how to get started.',
  },
  {
    question: "I've studied French before. How do I know my level?",
    answer:
      'Take the A1 analysis test if you’ve studied basic grammar and verbs. Take the A2 analysis test if you’ve worked on past tenses, conditionals and the future tense but still find speaking hard. If you’ve practised all four skills and are ready for TEF or TCF exam prep, book a live speaking assessment with Ashish or Harleen.',
  },
  {
    question: 'What is the difference between a guidance call and an analysis?',
    answer:
      'A guidance call is a conversation about your goals, timeline and program. An analysis assesses your current French so we can place you at the right level.',
  },
  {
    question: 'Is video mandatory?',
    answer:
      'Khushi’s consultation is by phone. The B1 and B2 speaking assessments with Ashish and Harleen take place over video.',
  },
  {
    question: 'What if I miss my call?',
    answer:
      'You will need to rebook. If your call was paid, you will need to pay again.',
  },
  {
    question: 'What should I prepare before the call?',
    answer:
      'Your exam goal, your target date, your current level, and any questions about pricing, schedules or instalments.',
  },
];

function Eyebrow({ children, light = false }: { children: ReactNode; light?: boolean }) {
  return (
    <p
      className={cn(
        'mb-3 text-xs font-extrabold uppercase tracking-[0.18em] sm:text-sm',
        light ? 'text-amber-300' : 'text-brand-blue'
      )}
    >
      {children}
    </p>
  );
}

function ExternalCta({
  href,
  children,
  amber = false,
  className,
}: {
  href: string;
  children: ReactNode;
  amber?: boolean;
  className?: string;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        'inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-center text-sm font-bold transition duration-200 hover:-translate-y-0.5 motion-reduce:transform-none motion-reduce:transition-none sm:w-auto',
        amber
          ? 'bg-brand-amber text-[#172033] shadow-[0_10px_25px_-12px_rgba(245,158,11,0.75)] hover:bg-amber-400'
          : 'bg-brand-blue text-white shadow-[0_10px_25px_-12px_rgba(37,99,235,0.7)] hover:bg-brand-blue-deep',
        focusRing,
        className
      )}
    >
      <span>{children}</span>
      <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}

function ProfilePortrait({ advisor }: { advisor: Advisor }) {
  return (
    <div
      className={cn(
        'relative h-32 w-32 shrink-0 overflow-hidden rounded-2xl border-4 bg-white shadow-sm',
        advisor.recommended ? 'border-amber-100' : 'border-blue-50'
      )}
    >
      {advisor.imageSrc ? (
        <Image
          src={advisor.imageSrc}
          alt={`${advisor.name}, ${advisor.meta}`}
          fill
          sizes="128px"
          className={cn('object-cover', advisor.imagePosition)}
        />
      ) : (
        <div
          className="flex h-full w-full items-center justify-center bg-[linear-gradient(145deg,#1d4ed8,#16235f)] text-2xl font-extrabold tracking-wide text-white"
          aria-hidden="true"
        >
          {advisor.initials}
        </div>
      )}
    </div>
  );
}

function AdvisorCard({ advisor }: { advisor: Advisor }) {
  return (
    <article
      className={cn(
        'relative flex h-full flex-col rounded-3xl border bg-white p-5 shadow-[0_18px_50px_-35px_rgba(22,35,95,0.45)] sm:p-6',
        advisor.recommended
          ? 'border-amber-300 ring-2 ring-amber-100'
          : 'border-[#e4e7f2]'
      )}
    >
      <Eyebrow>Program guidance</Eyebrow>
      <h2 id="calls-title" className="font-display text-2xl font-bold text-[#121a31] sm:text-3xl">
        Consultation call
      </h2>
      {advisor.recommended && (
        <div className="absolute -top-3 left-5 rounded-full bg-brand-amber px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-[#172033] shadow-sm">
          Recommended
        </div>
      )}

      <div className="mt-5 flex items-start gap-4">
        <ProfilePortrait advisor={advisor} />
        <div className="min-w-0 pt-1">
          <span
            className={cn(
              'inline-flex max-w-full items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold leading-tight',
              advisor.recommended
                ? 'bg-amber-100 text-amber-900'
                : 'bg-blue-50 text-blue-800'
            )}
          >
            <BadgeCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {advisor.badge}
          </span>
          <h3 className="mt-3 font-display text-2xl font-bold text-[#121a31]">{advisor.name}</h3>
        </div>
      </div>

      <p className="mt-5 text-sm font-semibold leading-6 text-[#4f5872]">{advisor.meta}</p>
      <p className="mt-3 flex-1 text-[15px] leading-7 text-[#5d6380]">{advisor.description}</p>

      <div className="mt-6 flex items-baseline gap-2">
        {advisor.originalPrice && (
          <del className="text-sm text-gray-500 decoration-2">
            <span className="sr-only">Regular price </span>
            {advisor.originalPrice}
          </del>
        )}
        <span className="font-display text-2xl font-extrabold text-[#121a31]">{advisor.price}</span>
      </div>
      <ExternalCta
        href={advisor.href}
        amber={advisor.recommended}
        className="mt-4 w-full sm:w-full"
      >
        {advisor.button}
      </ExternalCta>
    </article>
  );
}

function AnalysisTestCard() {
  return (
    <article className="flex h-full flex-col rounded-3xl border border-blue-200 bg-[#f9faff] p-5 shadow-[0_18px_50px_-35px_rgba(22,35,95,0.45)] sm:p-6">
      <Eyebrow>Find your French level</Eyebrow>
      <h2 id="analysis-title" className="font-display text-2xl font-bold text-[#121a31] sm:text-3xl">
        A1 and A2 Analysis Test
      </h2>
      <p className="mt-3 text-[15px] leading-7 text-[#5d6380]">
        Already studied French? Take the A1 test to see if you’re ready for A2, or the A2 test to see if you’re ready for Exam Prep 1. The A2 test includes a live speaking check by Harleen.
      </p>
      <p className="mt-3 text-sm leading-6 text-[#4f5872]">
        You have 3 days to take the test. When you have your results,{' '}
        <a href={links.email} className={followUpLink}>email us</a> to discuss where to start.
      </p>
      <p className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium leading-6 text-amber-950">
        The test fee is credited to your course fee if you start the same day or the next day after the test.
      </p>
      <div className="mt-auto grid gap-3 pt-5 sm:grid-cols-2">
        <div id="a1-analysis-test" tabIndex={-1} className="scroll-mt-[180px] rounded-xl border border-transparent p-2 target:border-blue-300 target:bg-white">
          <p className="mb-2 text-sm font-semibold text-[#4f5872]">{analysisPrices.a1}</p>
          <ExternalCta href={links.a1Analysis} className="w-full sm:w-full">Take the A1 test</ExternalCta>
        </div>
        <div id="a2-analysis-test" tabIndex={-1} className="scroll-mt-[180px] rounded-xl border border-transparent p-2 target:border-blue-300 target:bg-white">
          <p className="mb-2 text-sm font-semibold text-[#4f5872]">{analysisPrices.a2}</p>
          <ExternalCta href={links.a2Analysis} className="w-full sm:w-full">Take the A2 test</ExternalCta>
        </div>
      </div>
      <a href="#speaking-analysis" className={cn('mt-4 self-start text-sm font-bold text-brand-blue underline underline-offset-4', focusRing)}>
        Looking for a B1/B2 speaking assessment?
      </a>
    </article>
  );
}

function LevelChooser() {
  return (
    <div>
      <header className="mx-auto max-w-4xl text-center">
        <Eyebrow>Frenchify student guidance</Eyebrow>
        <h1 id="french-level-title" className="text-balance font-display text-[2rem] font-extrabold leading-[1.12] tracking-tight text-[#11182d] sm:text-5xl">
          What is your current French level?
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-base leading-7 text-[#5d6380] sm:text-lg">
          Open the option that fits you best to see what to do next and why.
        </p>
      </header>
      <section aria-label="French level options" className="mx-auto mt-7 grid max-w-[960px] items-start gap-2.5 sm:gap-3 md:grid-cols-2">
        {levelChoices.map(({ id, label, nextStep, explanation, followUp, actions }) => (
          <details
            key={id}
            id={'french-level-' + id}
            name="contact-french-level"
            className="group rounded-2xl border border-[#dde4f2] bg-white shadow-sm transition-colors open:border-blue-300 open:shadow-md last:md:col-span-2"
          >
            <summary
              className={cn(
                'flex min-h-[76px] cursor-pointer list-none items-center justify-between gap-4 rounded-2xl px-4 py-3 text-left hover:bg-blue-50/60 group-open:rounded-b-none group-open:bg-blue-50/60 sm:px-5 [&::-webkit-details-marker]:hidden',
                focusRing
              )}
            >
              <span className="min-w-0">
                <span className="block font-bold leading-snug text-[#18213d]">{label}</span>
                <span className="mt-1 block text-sm font-medium leading-snug text-[#4f5872]">{nextStep}</span>
              </span>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-50 text-brand-blue group-open:bg-white">
                <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden="true" />
              </span>
            </summary>
            <div className="border-t border-blue-100 px-4 pb-5 pt-4 text-[15px] leading-6 text-[#4f5872] sm:px-5">
              <p>{explanation}</p>
              {followUp && <p className="mt-3 break-words">{followUp}</p>}
              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                {actions.map(({ label: actionLabel, href, external }, index) =>
                  external ? (
                    <ExternalCta key={href} href={href}>{actionLabel}</ExternalCta>
                  ) : (
                    <a
                      key={href}
                      href={href}
                      className={cn(
                        'inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-center text-sm font-bold sm:w-auto',
                        index === 0
                          ? 'bg-brand-blue text-white hover:bg-brand-blue-deep'
                          : 'border border-blue-200 text-brand-blue hover:bg-blue-50',
                        focusRing
                      )}
                    >
                      {actionLabel}
                      <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                    </a>
                  )
                )}
              </div>
            </div>
          </details>
        ))}
      </section>
      <a
        href="#students"
        className={cn('mx-auto mt-4 flex min-h-11 w-fit items-center gap-2 rounded-md px-2 text-center text-sm font-semibold text-brand-blue hover:underline', focusRing)}
      >
        <UserRoundCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
        Already a student? Get support
      </a>
    </div>
  );
}

function FaqAccordion() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className="mt-10 divide-y divide-[#e4e7f2] overflow-hidden rounded-3xl border border-[#e4e7f2] bg-white shadow-[0_18px_50px_-40px_rgba(22,35,95,0.45)]">
      {faqs.map((faq, index) => {
        const open = openIndex === index;
        const buttonId = `faq-button-${index}`;
        const panelId = `faq-panel-${index}`;

        return (
          <div key={faq.question}>
            <h3>
              <button
                id={buttonId}
                type="button"
                aria-expanded={open}
                aria-controls={panelId}
                onClick={() => setOpenIndex(open ? null : index)}
                className={cn(
                  'flex min-h-16 w-full items-center justify-between gap-5 px-5 py-5 text-left text-base font-bold text-[#18213d] transition hover:bg-[#f8f9fd] sm:px-7 sm:text-lg',
                  focusRing
                )}
              >
                <span>{faq.question}</span>
                <ChevronDown
                  className={cn(
                    'h-5 w-5 shrink-0 text-brand-blue transition-transform duration-200 motion-reduce:transition-none',
                    open && 'rotate-180'
                  )}
                  aria-hidden="true"
                />
              </button>
            </h3>
            <div
              id={panelId}
              role="region"
              aria-labelledby={buttonId}
              hidden={!open}
              className="px-5 pb-5 text-[15px] leading-7 text-[#5d6380] sm:px-7 sm:pb-6 sm:text-base"
            >
              {faq.answer}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default function ContactExperience() {
  return (
    <div className="overflow-x-clip bg-white text-[#1b1f3b]">
      <section className="relative overflow-hidden bg-white pb-12 pt-8 sm:pb-16 sm:pt-12">
        <div className="pointer-events-none absolute -left-24 top-16 h-72 w-72 rounded-full bg-blue-100/60 blur-3xl" />
        <div className="pointer-events-none absolute -right-28 top-4 h-72 w-72 rounded-full bg-amber-100/60 blur-3xl" />

        <div className="relative mx-auto max-w-[1100px] px-4 sm:px-6 lg:px-8">
          <LevelChooser />

          <div className="mt-9 grid items-stretch gap-5 md:grid-cols-2">
            <section id="calls" aria-labelledby="calls-title" tabIndex={-1} className="scroll-mt-[180px]">
              <Reveal className="h-full">
                <AdvisorCard advisor={consultationAdvisor} />
              </Reveal>
            </section>
            <section id="analysis" aria-labelledby="analysis-title" className="scroll-mt-[180px]">
              <Reveal className="h-full" delay={0.06}>
                <AnalysisTestCard />
              </Reveal>
            </section>
          </div>

          <Reveal className="mt-8 flex flex-wrap justify-center gap-2.5" delay={0.12}>
            {chips.map((chip) => (
              <span
                key={chip}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#e4e7f2] bg-white px-3.5 py-2 text-xs font-semibold text-[#4f5872] shadow-sm sm:text-sm"
              >
                <Check className="h-3.5 w-3.5 text-brand-blue" aria-hidden="true" />
                {chip}
              </span>
            ))}
          </Reveal>

          <Reveal className="mx-auto mt-10 max-w-3xl" delay={0.16}>
            <section
              id="reach-us"
              aria-labelledby="reach-us-title"
              className="scroll-mt-[180px] rounded-3xl border-2 border-amber-300 bg-amber-50/70 p-6 text-left shadow-[0_20px_55px_-40px_rgba(245,158,11,0.7)] sm:p-8"
            >
              <div className="flex items-start gap-4">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white text-amber-700 shadow-sm">
                  <Mail className="h-6 w-6" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <h2
                    id="reach-us-title"
                    className="font-display text-2xl font-bold text-[#121a31] sm:text-3xl"
                  >
                    How to reach us
                  </h2>
                  <p className="mt-3 text-[15px] leading-7 text-[#3f4762] sm:text-base">
                    Have a question or need help choosing your next step? Email us at{' '}
                    <a
                      href="mailto:admin@frenchifywithvyom.com"
                      className={cn(
                        'break-words font-bold text-brand-blue underline decoration-blue-200 decoration-2 underline-offset-4 hover:text-brand-blue-deep',
                        focusRing
                      )}
                    >
                      admin@frenchifywithvyom.com
                    </a>
                  </p>
                  <p className="mt-3 text-[15px] leading-7 text-[#3f4762] sm:text-base">
                    If you don&apos;t hear back, please follow up within 24 hours and we will do our
                    best to reply as soon as possible.
                  </p>
                  <p className="mt-3 text-[15px] leading-7 text-[#3f4762] sm:text-base">
                    If you would like to speak over a call, let us know in your email and we will
                    arrange one based on your requirements.
                  </p>
                  <p className="mt-4 text-[15px] font-semibold leading-7 text-[#121a31] sm:text-base">
                    Thank you,
                    <br />
                    Vyom
                  </p>
                </div>
              </div>
            </section>
          </Reveal>
        </div>
      </section>

      <section id="speaking-analysis" aria-labelledby="speaking-analysis-title" tabIndex={-1} className="scroll-mt-[180px] bg-[#f6f7fc] py-16 sm:py-20 lg:py-24">
        <div className="mx-auto max-w-[1100px] px-4 sm:px-6 lg:px-8">
          <Reveal className="max-w-3xl">
            <Eyebrow>Not sure of your level?</Eyebrow>
            <h2 id="speaking-analysis-title" className="font-display text-3xl font-extrabold tracking-tight text-[#11182d] sm:text-4xl lg:text-5xl">
              B1 and B2 speaking analysis
            </h2>
            <p className="mt-4 text-base leading-7 text-[#5d6380] sm:text-lg">
              If you’re ready for TEF or TCF exam prep, book a live speaking assessment to find the right starting level.
            </p>
          </Reveal>

          <div className="mt-10 grid gap-6 lg:grid-cols-2">
            {/* Vyom's doc, tab "30 Nov": Ashish goes before Harleen. Price and text from his GHL calendar (1 Dec 2026). */}
            <Reveal className="h-full">
              <article className="flex h-full flex-col rounded-3xl border border-[#e4e7f2] bg-white p-5 shadow-[0_18px_50px_-35px_rgba(22,35,95,0.45)] sm:p-7">
                <div className="flex items-start gap-4">
                  <div className="relative h-32 w-32 shrink-0 overflow-hidden rounded-2xl border-4 border-blue-50 bg-white shadow-sm">
                    <Image
                      src={approvedPortraits.ashish}
                      alt="Ashish Kohli, Frenchify analysis advisor"
                      fill
                      sizes="128px"
                      className="object-cover object-center"
                    />
                  </div>
                  <div className="min-w-0 pt-1">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-blue-800">
                      <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      TEF Canada CLB 10 · 8 · 7 · 7
                    </span>
                    <h3 className="mt-3 font-display text-2xl font-bold text-[#121a31]">Ashish Kohli</h3>
                  </div>
                </div>
                <p className="mt-5 text-sm font-semibold leading-6 text-[#4f5872]">
                  Speaking Level Check · 30 min video call
                </p>
                <p className="mt-3 flex-1 text-[15px] leading-7 text-[#5d6380]">
                  A live speaking test for B1 or B2, TEF or TCF, so you begin at the correct Frenchify level and course.
                </p>
                <div className="mt-6 flex items-baseline gap-2">
                  <span className="text-sm text-gray-400 line-through decoration-2">$30</span>
                  <span className="font-display text-2xl font-extrabold text-[#121a31]">CAD $15</span>
                </div>
                <ExternalCta href={links.ashish} className="mt-4 w-full sm:w-full">
                  Book with Ashish
                </ExternalCta>
              </article>
            </Reveal>

            <Reveal className="h-full" delay={0.06}>
              <article className="flex h-full flex-col rounded-3xl border border-[#e4e7f2] bg-white p-5 shadow-[0_18px_50px_-35px_rgba(22,35,95,0.45)] sm:p-7">
                <div className="flex items-start gap-4">
                  <div className="relative h-32 w-32 shrink-0 overflow-hidden rounded-2xl border-4 border-blue-50 bg-white shadow-sm">
                    <Image
                      src={approvedPortraits.harleen}
                      alt="Harleen Kaur, Frenchify analysis advisor"
                      fill
                      sizes="128px"
                      className="object-cover object-center"
                    />
                  </div>
                  <div className="min-w-0 pt-1">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-blue-800">
                      <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      3+ years of experience
                    </span>
                    <h3 className="mt-3 font-display text-2xl font-bold text-[#121a31]">Harleen Kaur</h3>
                  </div>
                </div>
                <p className="mt-5 text-sm font-semibold leading-6 text-[#4f5872]">
                  B1 / B2 Analysis Call · speaking analysis
                </p>
                <p className="mt-3 flex-1 text-[15px] leading-7 text-[#5d6380]">
                  A live speaking analysis to see if you are ready to begin B1 or B2, with a clear level recommendation.
                </p>
                <div className="mt-6 flex items-baseline gap-2">
                  <span className="text-sm text-gray-400 line-through decoration-2">$30</span>
                  <span className="font-display text-2xl font-extrabold text-[#121a31]">CAD $15</span>
                </div>
                <ExternalCta href={links.harleen} className="mt-4 w-full sm:w-full">
                  Book with Harleen
                </ExternalCta>
              </article>
            </Reveal>

          </div>
        </div>
      </section>

      <section id="learn" className="scroll-mt-[180px] bg-[#f6f7fc] py-16 sm:py-20 lg:py-24">
        <div className="mx-auto max-w-[1000px] px-4 sm:px-6 lg:px-8">
          <Reveal className="text-center">
            <Eyebrow>Want to know more first?</Eyebrow>
            <h2 className="font-display text-3xl font-extrabold tracking-tight text-[#11182d] sm:text-4xl lg:text-5xl">
              Try Frenchify before you decide
            </h2>
          </Reveal>

          <div className="mt-10 grid gap-6 md:grid-cols-2">
            <Reveal className="h-full">
              <article className="flex h-full flex-col rounded-3xl border border-[#e4e7f2] bg-white p-6 shadow-[0_18px_50px_-38px_rgba(22,35,95,0.45)] sm:p-7">
                <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-[11px] font-bold text-blue-800">
                  <Video className="h-3.5 w-3.5" aria-hidden="true" />
                  Free live session with Vyom
                </span>
                <h3 className="mt-5 font-display text-2xl font-bold text-[#121a31] sm:text-3xl">
                  Saturday Masterclass
                </h3>
                <p className="mt-3 flex-1 text-[15px] leading-7 text-[#5d6380]">
                  Join Vyom live to understand how Frenchify works and ask your questions.
                </p>
                <ExternalCta href={links.masterclass} className="mt-6 w-full sm:w-full">
                  Join the masterclass
                </ExternalCta>
              </article>
            </Reveal>

            <Reveal className="h-full" delay={0.06}>
              <article className="flex h-full flex-col rounded-3xl border border-[#e4e7f2] bg-white p-6 shadow-[0_18px_50px_-38px_rgba(22,35,95,0.45)] sm:p-7">
                <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-[11px] font-bold text-amber-900">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Free, worth $150
                </span>
                <h3 className="mt-5 font-display text-2xl font-bold text-[#121a31] sm:text-3xl">
                  Beginner Program Demo
                </h3>
                <p className="mt-3 flex-1 text-[15px] leading-7 text-[#5d6380]">
                  See the student portal, how the lectures are structured and how Vyom teaches. Also explains our course types, with some offers.
                </p>
                <ExternalCta href={links.beginner} amber className="mt-6 w-full sm:w-full">
                  Start the free demo
                </ExternalCta>
              </article>
            </Reveal>
          </div>
        </div>
      </section>

      <section id="students" aria-labelledby="student-support-title" tabIndex={-1} className="scroll-mt-[180px] bg-white py-16 sm:py-20 lg:py-24">
        <div className="mx-auto max-w-[1100px] px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="relative overflow-hidden rounded-[2rem] bg-[#0a1426] px-5 py-10 text-white shadow-[0_25px_65px_-35px_rgba(10,20,38,0.8)] sm:px-10 sm:py-12 lg:px-14">
              <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-blue-500/20 blur-3xl" />
              <div className="relative max-w-3xl">
                <Eyebrow light>Existing Frenchify students</Eyebrow>
                <h2 id="student-support-title" className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-5xl">
                  Already a Frenchify student?
                </h2>
                <p className="mt-5 text-base leading-8 text-slate-200 sm:text-lg">
                  Message us on the student portal and our team will reply or call you if needed. Even if your course access has ended, you can still use the portal to message us and connect with us.
                </p>
                <div className="mt-6 flex items-start gap-3 rounded-2xl border border-white/15 bg-white/10 p-4 text-sm leading-6 text-slate-100 sm:text-base">
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" aria-hidden="true" />
                  <p>
                    You don&apos;t need to book a paid guidance call above simply to receive regular student support.
                  </p>
                </div>
                <ExternalCta href={links.portal} amber className="mt-7 w-full sm:w-auto">
                  Message us on the student portal
                </ExternalCta>
                <p className="mt-6 text-sm leading-6 text-slate-300 sm:text-base">
                  Prefer not to use the portal? Email us at{' '}
                  <a
                    href="mailto:admin@frenchifywithvyom.com"
                    className={cn(
                      'break-words font-bold text-white underline decoration-amber-300 decoration-2 underline-offset-4 hover:text-amber-200',
                      focusRing
                    )}
                  >
                    admin@frenchifywithvyom.com
                  </a>
                </p>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="bg-[#f6f7fc] py-16 sm:py-20 lg:py-24">
        <div className="mx-auto max-w-[900px] px-4 sm:px-6 lg:px-8">
          <Reveal className="text-center">
            <Eyebrow>Questions before you choose?</Eyebrow>
            <h2 className="font-display text-3xl font-extrabold tracking-tight text-[#11182d] sm:text-4xl lg:text-5xl">
              Frequently asked questions
            </h2>
          </Reveal>
          <Reveal delay={0.06}>
            <FaqAccordion />
          </Reveal>
        </div>
      </section>

      <section className="border-t border-[#e4e7f2] bg-white py-12 sm:py-14">
        <div className="mx-auto flex max-w-[900px] flex-col items-center px-4 text-center sm:px-6">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-blue-50 text-brand-blue">
            <Mail className="h-[18px] w-[18px]" aria-hidden="true" />
          </div>
          <p className="mt-4 text-base font-semibold leading-7 text-[#4f5872] sm:text-lg">
            Prefer not to book a call? Email us at{' '}
            <a
              href="mailto:admin@frenchifywithvyom.com"
              className={cn(
                'break-words font-bold text-brand-blue underline decoration-blue-200 decoration-2 underline-offset-4 hover:text-brand-blue-deep',
                focusRing
              )}
            >
              admin@frenchifywithvyom.com
            </a>
          </p>
        </div>
      </section>
    </div>
  );
}
