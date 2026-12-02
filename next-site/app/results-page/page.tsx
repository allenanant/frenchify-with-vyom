import WallOfExcellence from '@/components/sections/results-page/WallOfExcellence';
import { getWallResultItems } from '@/lib/wall-results';

export const revalidate = 21600;

export const metadata = {
  title: 'TEF Success Results | Frenchify with Vyom',
  description:
    'Wall of Excellence — Witness the continuous flow of successful results. Our students consistently achieve their Canadian dreams with exceptional TEF & TCF scores.',
};

// Vyom's "Wall of Excellence" design (30 Nov 2026). The results are the real
// uploads from the /admin Results tab, newest batch first.
export default function ResultsPage() {
  return <WallOfExcellence items={getWallResultItems()} />;
}
