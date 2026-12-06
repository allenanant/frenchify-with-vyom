import { createPublicKey, verify } from 'node:crypto';
import { NextResponse } from 'next/server';
import { syncHomepageQuiz, validateHomepageQuizArchive } from '@/lib/homepage-quiz-crm.mjs';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

// One-off Dec 5 cutover. Only the possession of the local signing key
// authorizes a request; the public key and the signature are not credentials.
const end = Date.parse('2026-12-06T08:00:00Z');
const publicKey = createPublicKey({
  key: Buffer.from('MCowBQYDK2VwAyEA5WDE8oMbrHIM7CanSgXaHyVQqPtu7gV2qC80XIkDfko=', 'base64'),
  format: 'der',
  type: 'spki',
});

export async function POST(req: Request) {
  const now = Date.now();
  const timestamp = req.headers.get('x-migration-time') || '';
  const signature = req.headers.get('x-migration-signature') || '';
  const unauthorized = () => NextResponse.json({error:'Not found'}, {status:404});
  if (now >= end || !/^\d{13}$/.test(timestamp) || Math.abs(now-Number(timestamp))>120_000 ||
      !/^[\w-]{86}$/.test(signature)) return unauthorized();
  const raw = await req.text();
  if (Buffer.byteLength(raw)>24_000) return unauthorized();
  const message = Buffer.from('frenchify-homepage-migration-v1\n'+timestamp+'\n'+raw);
  if (!verify(null,message,publicKey,Buffer.from(signature,'base64url'))) return unauthorized();
  const body = (()=>{try{return JSON.parse(raw);}catch{return null;}})();
  const lead = validateHomepageQuizArchive(body);
  if (!lead) return NextResponse.json({error:'Invalid archive contact'}, {status:400});
  try {
    const result = await syncHomepageQuiz(lead,process.env.GHL_FRENCHIFY_API_KEY);
    return NextResponse.json({ok:true,...result,notes:lead.notes.length}, {headers:{'cache-control':'no-store'}});
  } catch (error) {
    const message = error instanceof Error ? error.message : '';
    const safe = /^(?:(?:contact resolution|contact details|contact name|read contact notes|write contact note|append homepage quiz tag) \((?:\d{3}|network)\)|unexpected contact match|unexpected contact notes response|note write not acknowledged|CRM integration unavailable)$/.test(message);
    return NextResponse.json({error:safe?message:'CRM operation failed'}, {status:503});
  }
}
