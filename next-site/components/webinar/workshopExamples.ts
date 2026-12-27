// Shared replay time in seconds. Late arrivals see the same examples in the
// same order, and each answer appears shortly after its question.
export const workshopExamples = [
  {
    at: 0, initials: 'AM',
    question: 'I’m starting from zero. Can I still follow this workshop?',
    answer: 'Absolutely. Vyom will walk you through the path from your first French lesson to exam preparation.',
  },
  {
    at: 35, initials: 'SK',
    question: 'Do I need to pick TEF or TCF before I start?',
    answer: 'You can start with the same A1 and A2 foundation for either exam. The two tracks split at B1.',
  },
  {
    at: 107, initials: 'JL',
    question: 'What’s a good first step after the workshop?',
    answer: 'Try the free Beginner Program if you’re new to French. If you’ve studied before, start with a level assessment.',
  },
  {
    at: 231, initials: 'NP',
    question: 'I work shifts. How can I practise on a busy day?',
    answer: 'Try a short listening clip on your break. Later, record yourself summarizing it in a few sentences.',
  },
  {
    at: 365, initials: 'RB',
    question: 'Which skills should I practise for the exam?',
    answer: 'Build a routine around listening, speaking, reading and writing. Rotate which skill gets the most attention each day.',
  },
  {
    at: 489, initials: 'KM',
    question: 'Are the classes in person or online?',
    answer: 'Frenchify teaches online. You can join from anywhere and check the class schedule for your time zone.',
  },
  {
    at: 636, initials: 'AT',
    question: 'Is it okay to learn pronunciation before grammar?',
    answer: 'Yes. Practise saying short phrases aloud as you learn how the sentences work. Start with a greeting and an introduction.',
  },
  {
    at: 821, initials: 'MG',
    question: 'How can I tell whether I’m ready for A2?',
    answer: 'If you know common verbs and can make simple sentences, try the A1 analysis test to check your foundation.',
  },
  {
    at: 990, initials: 'PK',
    question: 'I understand written French but find conversations hard.',
    answer: 'Listen to a short conversation twice. First, identify the topic. Then listen for specific words and repeat a few lines aloud.',
  },
  {
    at: 1148, initials: 'LN',
    question: 'Can I practise speaking by myself?',
    answer: 'Record a one-minute voice note about your day. Listen back and try the same story again with one new phrase.',
  },
  {
    at: 1320, initials: 'SR',
    question: 'What should I do if I’ve forgotten my school French?',
    answer: 'Check what you can still do with a level test. That gives you a starting point for reviewing the gaps.',
  },
  {
    at: 1482, initials: 'JT',
    question: 'Do the Intensive courses include recordings?',
    answer: 'Yes. The A1 and A2 Intensive programs include live classes and recordings for review.',
  },
  {
    at: 1657, initials: 'MM',
    question: 'What’s a useful way to review vocabulary?',
    answer: 'Learn a phrase in context. For example, practise “je voudrais” with several different requests you could make at a café.',
  },
  {
    at: 1878, initials: 'NA',
    question: 'How do I choose a realistic study schedule?',
    answer: 'Start with the hours you can protect each week. Leave time for review and speaking practice as well as lessons.',
  },
  {
    at: 2045, initials: 'DH',
    question: 'Can I switch exam tracks after A2?',
    answer: 'The A1 and A2 foundation is shared. Discuss your exam choice with an advisor before choosing a B1 program.',
  },
  {
    at: 2191, initials: 'AC',
    question: 'I’m nervous about speaking in front of people.',
    answer: 'Practise a short introduction privately first. Then try it with a partner and ask them to follow up with one question.',
  },
  {
    at: 2393, initials: 'MK',
    question: 'How can I make progress with listening?',
    answer: 'Use short clips with transcripts. Compare what you heard with the text, then listen once more without reading.',
  },
  {
    at: 2552, initials: 'RL',
    question: 'When should I look at exam-style tasks?',
    answer: 'You can explore the format early. Once you have a foundation, add short timed tasks and review the mistakes afterwards.',
  },
  {
    at: 2737, initials: 'SJ',
    question: 'What’s the difference between a consultation and a level test?',
    answer: 'A consultation helps you plan around your goals and schedule. A level test checks the French you already know.',
  },
  {
    at: 2925, initials: 'ED',
    question: 'Can I get individual feedback on my speaking?',
    answer: 'Frenchify offers speaking assessments and one-on-one sessions. Check the contact page for the options at your level.',
  },
  {
    at: 3120, initials: 'NK',
    question: 'How do I fit writing into my routine?',
    answer: 'Write a short message about something familiar. Read it back and check your verbs, agreement and connecting words.',
  },
  {
    at: 3265, initials: 'CM',
    question: 'Could I start with self-paced study?',
    answer: 'Yes. A1 and A2 have self-paced options. Check the course outline and set a weekly study routine before starting.',
  },
  {
    at: 3462, initials: 'KP',
    question: 'Where do I find the current program prices?',
    answer: 'Open the courses page and choose the level you’re interested in. You’ll see the available formats and fees.',
  },
  {
    at: 3611, initials: 'JS',
    question: 'What should I have ready for a guidance call?',
    answer: 'Bring your current level, your exam goal, a target date if you have one, and a realistic estimate of your weekly study time.',
  },
  {
    at: 3820, initials: 'PR',
    question: 'How do I know which program to choose?',
    answer: 'Compare your current level, preferred class format and available time. If you’re unsure, the team can help you plan a starting point.',
  },
  {
    at: 4054, initials: 'LK',
    question: 'Where can I reach the team after the workshop?',
    answer: 'Use the Frenchify contact page to find the right person for course guidance, a level assessment or student support.',
  },
  {
    at: 4286, initials: 'AD',
    question: 'What’s one thing I can do tomorrow to get started?',
    answer: 'Choose a first lesson and put a short study session on your calendar. Give yourself a concrete task, like introducing yourself in French.',
  },
];

export function simulatedAudience(elapsed: number, duration: number) {
  const minutes = elapsed / 60;
  const remaining = (duration - elapsed) / 60;
  const variation = Math.sin(minutes * 1.8) * 2 + Math.sin(minutes * 0.6);
  if (minutes < 38) return Math.max(80, Math.round(80 + (30 * minutes) / 38 + variation));
  if (minutes < 45) return Math.round(110 - (10 * (minutes - 38)) / 7 + variation);
  if (remaining > 6) return Math.round(100 + variation);
  return Math.round(78 + (22 * remaining) / 6);
}
