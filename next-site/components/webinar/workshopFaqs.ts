import { a1Faqs } from '@/app/a1-course/_data';
import { a2Faqs } from '@/app/a2-course/_data';
import { faqs as examPrep } from '@/app/exam-prep-1-tef/faqData';
import { examFaqs, generalFaqs, programsFaqs } from '@/app/faq/faqData';
import { faqs as speaking } from '@/app/one-on-one-speaking/_data';

export type WorkshopFaq = {
  q: string;
  a: string;
  category: 'Learning' | 'Programs' | 'Exams';
  topic?: string;
  link?: { href: string; label: string };
};

// Keep the course descriptions aligned with the individual program pages.
const byTopic = (topic: string, items: readonly { q: string; a: string }[]): WorkshopFaq[] =>
  items.map(item => ({ ...item, category: 'Programs', topic }));

const beginner = { href: '/frenchify-beginner-program/', label: 'Free Beginner Program' };
const guidance = { href: '/contact/', label: 'Find your level' };

export const workshopFaqs: WorkshopFaq[] = [
  {
    category: 'Learning',
    q: 'Can I start French from scratch?',
    a: 'Yes. Start with the free Beginner Program to explore the basics. You can also begin A1 directly, with no prior French or placement test. Start with Unit 0 and practise speaking from the first lesson.',
    link: beginner,
  },
  {
    category: 'Learning',
    q: 'How long does it take to learn French for TEF or TCF?',
    a: 'At 2–3 hours a day, Frenchify suggests about 3 months for A1 and A2 together, then 5–6 months for B1 and B2. Your starting level and practice time affect your pace. These are study estimates, and your exam results depend on your performance.',
  },
  {
    category: 'Programs',
    q: 'What’s the difference between Intensive and Flex?',
    a: 'A1 and A2 Intensive include four live sessions a week, recordings and a student community. Flex covers the same curriculum on your schedule. At Exam Prep 1, Intensive uses small groups and Flex offers individual sessions.',
    link: { href: '/courses/', label: 'Compare programs' },
  },
  {
    category: 'Exams',
    q: 'Should I choose TEF Canada or TCF Canada?',
    a: 'Both test reading, writing, listening and speaking. The tasks, number of questions and time limits differ. You can study the same A1 and A2 foundation for either exam, then choose your track before B1.',
    link: { href: '/contact/', label: 'Get exam guidance' },
  },
  {
    category: 'Learning',
    q: 'How do I know which French level to start at?',
    a: 'If you know basic verbs and can form simple sentences, try the A1 analysis test. If you’ve studied past tenses, conditionals and the future tense, try the A2 test. For exam preparation, book a speaking assessment.',
    link: guidance,
  },
  {
    category: 'Learning',
    q: 'How can I study while working full time?',
    a: 'Split practice into shorter blocks. Listen to a short audio clip on a break, review vocabulary later and practise speaking aloud. Set aside a longer block each week for writing and feedback.',
  },
  {
    category: 'Learning',
    q: 'How can I become more confident speaking French?',
    a: 'Record a short introduction or describe your day. Listen back, practise one phrase you found difficult, then record it again. A study partner can help you practise answering unexpected questions.',
  },
  {
    category: 'Learning',
    q: 'How can I improve my listening and pronunciation?',
    a: 'Listen to a short recording for the main idea, then replay it for details. Check a transcript, repeat one sentence aloud and compare your pronunciation with the speaker’s.',
  },
  {
    category: 'Learning',
    q: 'Where can I find free books and study materials?',
    a: 'The free Beginner Program includes a study outline, books and resources for self-study.',
    link: beginner,
  },
  {
    category: 'Learning',
    q: 'Can I learn on my own or do I need coaching?',
    a: 'You can learn the basics independently. At intermediate levels, feedback on speaking and writing helps you spot mistakes. Frenchify’s A1 and A2 Flex programs let you work at your own pace.',
  },
  {
    category: 'Learning',
    q: 'Can I prepare in six months by studying 12 hours a day?',
    a: 'Frenchify recommends a sustainable routine with regular breaks. A shorter daily study session that includes all four skills is easier to maintain. Your starting level and progress will determine your timeline.',
  },
  ...generalFaqs.filter(item => item.q.includes('motivated') || item.q.includes('bilingual job'))
    .map(item => ({ ...item, category: 'Learning' as const })),
  {
    category: 'Programs',
    q: 'Can I book one-on-one speaking practice?',
    a: 'Active Frenchify students can book optional private speaking sessions from A2 onward. Frenchify recommends starting after completing about 60% of A2 and the related speaking work. These sessions have a separate fee.',
    link: { href: '/one-on-one-speaking/', label: 'Speaking sessions' },
  },
  {
    category: 'Programs',
    q: 'How much do the programs cost?',
    a: 'Fees vary by level and format. Choose your level on the courses page to compare program prices, access periods and what each option includes.',
    link: { href: '/courses/', label: 'View courses' },
  },
  {
    category: 'Programs',
    q: 'What if I need more time to finish my course?',
    a: 'A1 and A2 include three months of access. Check the renewal options for your level if you need extra time to finish your lessons or assignments.',
    link: { href: '/contact/', label: 'Contact Frenchify' },
  },
  {
    category: 'Programs',
    q: 'Do I need to pass a test after each level?',
    a: 'Frenchify uses level-specific assessments to check your readiness for the next course. For example, A1 ends with the A1 Analysis. The official TEF and TCF exams are separate from these course assessments.',
  },
  {
    category: 'Programs',
    q: 'When do I start practising for the exam?',
    a: 'You practise all four skills from A1. Exam-specific mock tests and timed tasks begin at B1, with more intensive final preparation at B2.',
  },
  {
    category: 'Programs',
    q: 'Can I ask instructors questions during class?',
    a: 'A1 and A2 Intensive include four weekly live sessions with instructor guidance. You can ask questions and review the session recordings afterwards.',
  },
  ...byTopic('Frenchify', programsFaqs.filter(item => item.q.includes('TEFAQ') || item.q.includes('speaking module'))),
  ...byTopic('A1', a1Faqs),
  ...byTopic('A2', a2Faqs),
  ...byTopic('B1 · TEF', examPrep),
  {
    category: 'Programs',
    topic: 'B2',
    q: 'What does B2 Final Exam Prep cover?',
    a: 'B2 combines advanced grammar, mock exams and targeted practice across reading, listening, speaking and writing. The Intensive plan is designed for about three months of study.',
    link: { href: '/b2-course/', label: 'Explore B2' },
  },
  {
    category: 'Programs',
    topic: 'B2',
    q: 'How can I check whether I’m ready for B2?',
    a: 'If you’ve completed B1 or have equivalent experience, book a speaking assessment to check your level and identify the skills you need to strengthen.',
    link: guidance,
  },
  ...byTopic('Speaking', speaking),
  {
    category: 'Exams',
    q: 'What French score is needed for the French-language Express Entry category?',
    a: 'The French-language category requires NCLC 7 or higher in each of the four skills. The eligibility rules for individual immigration programs can differ. Check the current government requirements for your situation.',
    link: { href: 'https://www.canada.ca/en/immigration-refugees-citizenship/campaigns/francophone-immigration-outside-quebec/francophone-immigration-express-entry.html', label: 'Canada.ca requirements' },
  },
  {
    category: 'Exams',
    q: 'How long are TEF and TCF results valid?',
    a: 'For Express Entry, your results must be less than two years old when you submit your profile and when you apply for permanent residence.',
    link: { href: 'https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/documents/language-test.html', label: 'Language test rules' },
  },
  {
    category: 'Exams',
    q: 'How often can I retake TEF Canada or TCF Canada?',
    a: 'You can retake either exam. The minimum wait between attempts is 20 days for TEF Canada and 30 days for TCF Canada. Check dates with your test centre.',
  },
  {
    category: 'Exams',
    q: 'Do I have to sit an official exam after every French level?',
    a: 'You can take TEF Canada or TCF Canada when you’re ready. The level checks in your Frenchify courses help you prepare for the official exam.',
  },
  ...examFaqs.filter(item => /IELTS|mock tests|each module individually/.test(item.q))
    .map(item => ({ ...item, category: 'Exams' as const })),
];
