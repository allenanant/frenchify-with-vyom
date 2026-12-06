const BASE = 'https://services.leadconnectorhq.com';
const LOCATION = 'cmjlzerv4DUDyZFj6PYO';
export const HOMEPAGE_QUIZ_TAG = 'homepage quiz';
export const FOLLOWUP_CONSENT = 'I agree that Frenchify with Vyom may contact me by email or phone about this submission and my French learning request.';

const contactPreferences = new Set([
  'No messages requested',
  'Yes, by email',
  'Yes, by text or WhatsApp',
  'Yes, by email and text or WhatsApp',
]);

const text = (value, max) => typeof value === 'string' && value.length <= max && !/[\x00-\x08\x0B\x0C\x0E-\x1F]/.test(value) ? value.trim() : '';
const escape = value => value.replace(/[&<>]/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;'})[char]);
const emailPattern = /^[^\s<>"@]+@[^\s<>"@]+\.[^\s<>"@]{2,}$/;

export function phoneForContact(value) {
  const digits = value.replace(/\D/g, '');
  if (value.startsWith('+') && /^[1-9]\d{7,14}$/.test(digits)) return '+' + digits;
  if (/^[2-9]\d{9}$/.test(digits)) return '+1' + digits;
  if (/^1[2-9]\d{9}$/.test(digits)) return '+' + digits;
  return '';
}

export function validateHomepageQuiz(body) {
  if (!body || typeof body !== 'object' || body.website || body.submissionConsent !== true) return null;
  const name = text(body.name, 160).replace(/\s+/g, ' ');
  const email = text(body.email, 254).toLowerCase();
  const phone = text(body.phone, 65);
  const id = text(body.id, 36);
  const contactPreference = text(body.contactPreference, 100);
  if (name.length < 3 || !emailPattern.test(email) || phone.replace(/\D/g,'').length < 7 ||
      !/^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i.test(id) ||
      !contactPreferences.has(contactPreference)) return null;
  const fields = [
    ['Goal', text(body.goal, 180)], ['French level', text(body.level, 240)],
    ['Work permit time left', text(body.workPermit, 180) || 'Not asked'],
    ['Learning style', text(body.learningStyle, 240)], ['Exam taken', text(body.exam, 120)],
    ['Recommended path', text(body.recommended, 300)], ['Offer shown', text(body.offer, 1100)],
  ];
  if (fields.some(([,value])=>!value)) return null;
  const marker = 'Homepage quiz submission: ' + id.toLowerCase();
  return {
    email, name, phone: phoneForContact(phone),
    notes: [{
      marker,
      body: [
        marker, 'Source: Frenchify website', 'Received (UTC): ' + new Date().toISOString(),
        'Name provided: ' + name, 'Email provided: ' + email, 'Phone provided: ' + phone,
        ...fields.map(([label,value])=>label+': '+value),
        'Permission for submission follow-up: Yes (homepage quiz, 2026-12-05-v1). ' + FOLLOWUP_CONSENT,
        'Optional program updates preference: ' + contactPreference,
        'This tag identifies the quiz source only. Use the recorded preference and existing communication settings before contacting.',
      ].map(escape).join('<br>'),
    }],
  };
}

/** Signed archival inputs retain the original wording, timestamps, and preferences. */
export function validateHomepageQuizArchive(body) {
  if (!body || typeof body !== 'object') return null;
  const email = text(body.email, 254).toLowerCase();
  const name = text(body.name, 160).replace(/\s+/g, ' ');
  const phone = phoneForContact(text(body.phone, 65));
  if (!emailPattern.test(email) || !name || !Array.isArray(body.notes) || !body.notes.length || body.notes.length > 30) return null;
  const ids = new Set();
  const notes = [];
  for (const item of body.notes) {
    const id = text(item?.id, 32);
    const content = text(item?.body, 3600);
    if (!/^[a-f0-9]{24}$/.test(id) || !content || ids.has(id)) return null;
    ids.add(id);
    const marker = 'Homepage quiz Jotform reference: ' + id;
    notes.push({ marker, body: [marker, 'Source: Original Jotform export', 'The newer required follow-up checkbox was not in use. Retain the original preference below.', ...content.split(/\r?\n/)].map(escape).join('<br>') });
  }
  return { email, name, phone, notes };
}

/**
 * Resolve by email alone, never by phone (which may be shared). Only fill
 * empty identity fields; leave existing source, owner, DND, and tags intact.
 * Append notes and the source tag without enrolling contacts in a workflow.
 */
export async function syncHomepageQuiz(lead, token, fetchImpl = fetch) {
  if (!token) throw new Error('CRM integration unavailable');
  async function request(path, operation, { method = 'GET', body, version = '2021-07-28' } = {}) {
    let response;
    try {
      response = await fetchImpl(BASE + path, {
        method, redirect: 'error', cache: 'no-store',
        headers: { authorization: 'Bearer ' + token, version, 'content-type': 'application/json' },
        ...(body ? { body: JSON.stringify(body) } : {}),
        signal: AbortSignal.timeout(6500),
      });
    } catch {
      throw new Error(operation + ' (network)');
    }
    if (!response.ok) throw new Error(operation + ' (' + response.status + ')');
    return response.json().catch(()=>({}));
  }
  const hasEmail = value => typeof value === 'string' && value.trim().toLowerCase() === lead.email;
  const isExactMatch = contact => contact?.id && contact.locationId === LOCATION &&
    (hasEmail(contact.email) || contact.additionalEmails?.some(item => hasEmail(item.email)));
  const lookup = await request('/contacts/lookup?' + new URLSearchParams({locationId: LOCATION, email: lead.email, limit: '2'}), 'email lookup', {version:'v3'});
  if (!Array.isArray(lookup.contacts) || lookup.contacts.length > 1 || lookup.nextCursor) {
    throw new Error('ambiguous email match');
  }
  const found = lookup.contacts.length ? {contact:lookup.contacts[0], new:false} :
    await request('/contacts/upsert', 'contact resolution', {
      method:'POST', body:{locationId:LOCATION, email:lead.email},
    });
  const contact = found.contact;
  if (!isExactMatch(contact)) {
    throw new Error('unexpected contact match');
  }

  const contactPath = '/contacts/' + encodeURIComponent(contact.id);
  const patch = {};
  if (!(contact.name || contact.firstName || contact.lastName)) {
    const [firstName, ...last] = lead.name.split(' ');
    patch.firstName = firstName;
    if (last.length) patch.lastName = last.join(' ');
  }
  if (!contact.phone && lead.phone) patch.phone = lead.phone;
  if (Object.keys(patch).length) {
    try {
      await request(contactPath, 'contact details', { method: 'PUT', body: patch });
    } catch (error) {
      // Don't let an invalid or duplicate CRM phone drop a submission.
      // The original number is retained in the note regardless.
      if (!patch.phone || !/\((400|409|422)\)$/.test(error.message)) throw error;
      delete patch.phone;
      if (Object.keys(patch).length) await request(contactPath, 'contact name', { method: 'PUT', body: patch });
    }
  }
  const notesPath = contactPath + '/notes';
  const previous = await request(notesPath, 'read contact notes', { version: 'v3' });
  if (!Array.isArray(previous.notes)) throw new Error('unexpected contact notes response');
  let appended = 0;
  for (const item of lead.notes) {
    if (previous.notes.some(note => String(note.body ?? note.bodyText ?? '').includes(item.marker))) continue;
    const saved = await request(notesPath, 'write contact note', { method: 'POST', version: 'v3', body: { body: item.body } });
    if (!saved.note?.id) throw new Error('note write not acknowledged');
    appended++;
  }
  if (!Array.isArray(contact.tags) || !contact.tags.some(t => t.toLowerCase() === HOMEPAGE_QUIZ_TAG)) {
    await request(contactPath + '/tags', 'append homepage quiz tag', { method: 'POST', body: { tags: [HOMEPAGE_QUIZ_TAG] } });
  }
  return { created: found.new === true, appended };
}
