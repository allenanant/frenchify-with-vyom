import { NextResponse } from 'next/server';
import { createHash } from 'node:crypto';
import { reserveIpAttempt } from '@/lib/roadmap/db';
import { syncHomepageQuiz, validateHomepageQuiz } from '@/lib/homepage-quiz-crm.mjs';

export const dynamic = 'force-dynamic';
export const maxDuration = 45;

export async function POST(req: Request) {
  const site = new URL(req.url);
  const origin = req.headers.get('origin');
  if (!origin || !new Set(['https://www.frenchifywithvyom.com','https://frenchifywithvyom.com',site.origin]).has(origin) ||
      !req.headers.get('content-type')?.startsWith('application/json')) {
    return NextResponse.json({error:'Submission not accepted.'}, {status:403});
  }
  const raw = await req.text();
  if (Buffer.byteLength(raw) > 6000) return NextResponse.json({error:'Submission is too large.'}, {status:413});
  const body = (()=>{try { return JSON.parse(raw); } catch { return null; }})();
  const lead = validateHomepageQuiz(body);
  if (!lead) return NextResponse.json({error:'Check your details and try again.'}, {status:400});

  try {
    const ip = req.headers.get('x-vercel-forwarded-for')?.split(',')[0]?.trim() ||
      req.headers.get('x-real-ip') || 'unknown';
    const digest = (value: string)=>createHash('sha256')
      .update((process.env.SUPPORT_IP_SALT || 'homepage-quiz')+'|'+value).digest('hex');
    if (!(await reserveIpAttempt('homepage-quiz-ip|'+digest(ip), 32)) ||
        !(await reserveIpAttempt('homepage-quiz-email|'+digest(lead.email), 10))) {
      return NextResponse.json({error:'Too many attempts. Please wait a few minutes and try again.'}, {status:429});
    }
    await syncHomepageQuiz(lead,process.env.GHL_FRENCHIFY_API_KEY);
    return NextResponse.json({ok:true});
  } catch (error) {
    // The integration reports only stage and status, never a response with PII.
    console.error('[homepage-quiz] CRM save failed:', error instanceof Error ? error.message : 'unknown');
    return NextResponse.json({error:'We couldn’t save your plan just now. Please try again.'}, {status:503});
  }
}
