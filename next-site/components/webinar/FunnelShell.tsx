import Image from 'next/image';
import Script from 'next/script';
import FunnelFooter from '@/components/webinar/FunnelFooter';
import WebinarPixel from '@/components/webinar/WebinarPixel';
import { Label } from '@/components/webinar/ui';

/**
 * The card layout the three small funnel pages share — registration, thank you
 * and the waiting room. On GoHighLevel these were three standalone HTML pages
 * that each carried their own copy of the background, the logo and the date
 * box; keeping that shell in one place is what stops them drifting apart.
 *
 * Rebuilt on the funnel system so the four pages read as one product. What went:
 * two layers of radial-gradient wash, a dot grid, a three-stop gradient rule
 * across the card top, and a heavy drop shadow. A visitor arriving here has
 * already clicked a CTA, so the page's whole job is to look like the same
 * company that made the promise and then get out of the way.
 */

/** WebP: 6 KB against the PNG's 20 KB, and it is eager on all three pages. */
const LOGO = '/brand/frenchify-logo.webp';

export function WebinarDateBadge({ date, label = 'Workshop date' }: { date: string; label?: string }) {
  return (
    <div className="my-6 rounded-[10px] border border-fnl-line bg-fnl-surface-alt p-5 text-left">
      <Label>{label}</Label>
      <p className="mt-1 text-[17px] font-bold leading-[1.3] text-fnl-ink">{date}</p>
    </div>
  );
}

export default function FunnelShell({
  children,
  maxWidth = 'max-w-[640px]',
  winter = false,
}: {
  children: React.ReactNode;
  maxWidth?: string;
  winter?: boolean;
}) {
  return (
    <div className={`flex min-h-screen flex-col ${winter ? "bg-[#e8efea] bg-[url('/winter/pine-and-baubles.svg')] bg-[length:clamp(8rem,20vw,20rem)_auto] bg-right-top bg-no-repeat" : 'bg-fnl-surface-alt'}`} data-winter-cursor={winter ? '' : undefined}>
      <WebinarPixel />
      {winter && <Script src="/winter/cursor-trail.js" strategy="afterInteractive" />}
      <main className="flex flex-grow items-center justify-center px-5 py-10 sm:py-14">
        <div
          className={`w-full ${maxWidth} rounded-[14px] border border-fnl-line bg-fnl-surface p-7 text-center sm:p-11`}
        >
          <div className={winter ? 'mb-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-3' : 'mb-6'}>
            <Image
              src={LOGO}
              alt="Frenchify with Vyom"
              width={132}
              height={38}
              className={winter ? 'h-[38px] w-auto' : 'mx-auto h-[38px] w-auto'}
              priority
            />
            {winter && (
              <Image src="/winter/santa-and-reindeer.svg" alt="" width={400} height={138} unoptimized loading="eager" className="h-auto w-[122px] rounded-lg bg-[#153f35] px-2 py-1" />
            )}
          </div>
          {children}
        </div>
      </main>

      <FunnelFooter className="border-t-0 bg-transparent" />
    </div>
  );
}
