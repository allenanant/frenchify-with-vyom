import type { Metadata } from 'next';
import ContactExperience from './_components/ContactExperience';

// Render the offer at request time so the website changes price when the booking coupon expires.
export const dynamic = 'force-dynamic';

const riyaOfferEndsAt = Date.parse('2026-12-11T05:00:00Z'); // December 11 at midnight in Toronto

export const metadata: Metadata = {
  title: { absolute: 'Frenchify Guidance & Contact | Frenchify with Vyom' },
  description:
    'Get Frenchify guidance for A1–B2 French, TEF/TCF Canada preparation, level analysis, courses and existing student support.',
  alternates: { canonical: '/contact/' },
};

export default function ContactPage() {
  return <ContactExperience riyaOfferActive={Date.now() < riyaOfferEndsAt} />;
}
