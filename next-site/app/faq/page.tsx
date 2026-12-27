import Link from 'next/link';
import Reveal from '@/components/motion/Reveal';
import Magnetic from '@/components/motion/Magnetic';
import FaqAccordion from '@/components/FaqAccordion';
import { programsFaqs, examFaqs, generalFaqs } from './faqData';

export const metadata = {
  title: 'Frequently Asked Questions - Frenchify',
  description:
    'Find answers to common questions about our programs, the TEF exam, and more.',
};

export default function FaqPage() {
  return (
    <main>
      {/* Hero Section */}
      <section className="py-16 md:py-20 !pt-[124px] md:!pt-[140px] bg-white full-bleed-section-ghl">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <Reveal>
            <h1 className="font-display text-4xl md:text-5xl font-bold text-gray-900 mb-4 tracking-tight">
              Frequently Asked Questions
            </h1>
            <p className="text-lg text-gray-600 max-w-3xl mx-auto">
              Find answers to common questions about our programs, the TEF exam, and more.
            </p>
          </Reveal>
        </div>
      </section>

      {/* Category Navigation */}
      <section className="bg-white border-b border-gray-200 sticky top-0 z-40 full-bleed-section-ghl">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav className="flex justify-center space-x-4 md:space-x-8">
            <a
              href="#programs"
              className="py-4 px-1 text-gray-600 font-medium hover:text-blue-600 border-b-2 border-transparent hover:border-blue-600 transition-colors duration-200"
            >
              Frenchify Programs
            </a>
            <a
              href="#exam"
              className="py-4 px-1 text-gray-600 font-medium hover:text-blue-600 border-b-2 border-transparent hover:border-blue-600 transition-colors duration-200"
            >
              TEF/TCF Exam
            </a>
            <a
              href="#general"
              className="py-4 px-1 text-gray-600 font-medium hover:text-blue-600 border-b-2 border-transparent hover:border-blue-600 transition-colors duration-200"
            >
              General
            </a>
          </nav>
        </div>
      </section>

      {/* FAQ Content Section */}
      <section className="py-16 md:py-20 full-bleed-section-ghl">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
          <div id="programs">
            <Reveal>
              <h2 className="font-display text-2xl md:text-3xl font-bold text-gray-800 mb-8 border-b border-gray-200 pb-4 tracking-tight">
                Frenchify Programs
              </h2>
            </Reveal>
            <Reveal delay={0.1}>
              <FaqAccordion items={programsFaqs} />
            </Reveal>
          </div>

          <div id="exam">
            <Reveal>
              <h2 className="font-display text-2xl md:text-3xl font-bold text-gray-800 mb-8 border-b border-gray-200 pb-4 tracking-tight">
                TEF/TCF Exam
              </h2>
            </Reveal>
            <Reveal delay={0.1}>
              <FaqAccordion items={examFaqs} />
            </Reveal>
          </div>

          <div id="general">
            <Reveal>
              <h2 className="font-display text-2xl md:text-3xl font-bold text-gray-800 mb-8 border-b border-gray-200 pb-4 tracking-tight">
                General
              </h2>
            </Reveal>
            <Reveal delay={0.1}>
              <FaqAccordion items={generalFaqs} />
            </Reveal>
          </div>
        </div>
      </section>

      {/* Final CTA Section */}
      <section className="py-16 md:py-20 bg-gray-800 text-white full-bleed-section-ghl">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <Reveal>
            <h2 className="font-display text-3xl font-bold mb-4 tracking-tight">Still Have Questions?</h2>
            <p className="text-lg text-gray-300 mb-8">
              Our team is here to help. Book a consultation to get personalized advice for your French learning journey.
            </p>
            <Magnetic>
              <Link
                href="/contact"
                className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-8 py-3 rounded-lg shadow-lg hover:shadow-xl transform hover:-translate-y-1 transition-all duration-300 inline-block"
              >
                Book a Consultation
              </Link>
            </Magnetic>
          </Reveal>
        </div>
      </section>
    </main>
  );
}
