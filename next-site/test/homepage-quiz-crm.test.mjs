import test from 'node:test';
import assert from 'node:assert/strict';
import { validateHomepageQuiz, syncHomepageQuiz } from '../lib/homepage-quiz-crm.mjs';

const fixture = {
  id:'68baf389-9293-418b-8c2d-b864c330f999', name:'Test Example',
  email:'demo@example.com', phone:'+1 416 555 0100', goal:'French for PR',
  level:'A1', workPermit:'Not asked', learningStyle:'Intensive', exam:'No exam yet',
  recommended:'A1 > A2', offer:'No discount', contactPreference:'No messages requested',
};
const locationId = 'cmjlzerv4DUDyZFj6PYO';

test('follow-up consent is required, with optional program messages recorded separately',()=>{
  assert.equal(validateHomepageQuiz(fixture),null);
  assert.equal(validateHomepageQuiz({...fixture,submissionConsent:'yes'}),null);
  const out=validateHomepageQuiz({...fixture,submissionConsent:true});
  assert.match(out.notes[0].body,/Permission for submission follow-up: Yes/);
  assert.match(out.notes[0].body,/Optional program updates preference: No messages requested/);
  assert.match(out.notes[0].body,/A1 &gt; A2/);
});

test('records only the optional email opt-in as a supported preference',()=>{
  const optedIn=validateHomepageQuiz({...fixture,submissionConsent:true,contactPreference:'Yes, by email'});
  assert.match(optedIn.notes[0].body,/Optional program updates preference: Yes, by email/);
  assert.equal(validateHomepageQuiz({...fixture,submissionConsent:true,contactPreference:'Yes, by SMS'}),null);
});

test('visitors with the old page open keep their results without a new email opt-in',()=>{
  for (const contactPreference of ['Yes, by text or WhatsApp', 'Yes, by email and text or WhatsApp']) {
    const out=validateHomepageQuiz({...fixture,submissionConsent:true,contactPreference});
    assert.match(out.notes[0].body,/Optional program updates preference: No messages requested/);
    assert.ok(out.notes[0].body.includes('Original selection from an older quiz page: ' + contactPreference));
  }
});

test('exact match on a secondary email preserves existing identity, preferences, and notes',async()=>{
  const lead=validateHomepageQuiz({...fixture,submissionConsent:true});
  const urls=[];
  const result = await syncHomepageQuiz(lead,'token',async(url,params)=>{
    const path=new URL(url).pathname;
    urls.push(path);
    if (path==='/contacts/lookup') {
      assert.equal(new URL(url).searchParams.get('email'),fixture.email);
      assert.equal(new URL(url).searchParams.get('locationId'),locationId);
      return Response.json({contacts:[{id:'abc',locationId,email:'other@example.com',additionalEmails:[{email:fixture.email}],firstName:'Existing name',phone:'+10000000000',tags:['student']}]});
    }
    if (path.endsWith('/notes')) {
      assert.equal(params.method,'GET');
      return Response.json({notes:[{body:lead.notes[0].body}]});
    }
    assert.deepEqual(JSON.parse(params.body),{tags:['homepage quiz']});
    return Response.json({});
  });
  assert.deepEqual(result,{created:false,appended:0});
  assert.deepEqual(urls,['/contacts/lookup','/contacts/abc/notes','/contacts/abc/tags']);
});

test('never saves to an ambiguous match',async()=>{
  const lead=validateHomepageQuiz({...fixture,submissionConsent:true});
  const urls=[];
  await assert.rejects(syncHomepageQuiz(lead,'token',async(url)=>{
    urls.push(new URL(url).pathname);
    return Response.json({contacts:[{id:'a'},{id:'b'}]});
  }), /ambiguous email match/);
  assert.deepEqual(urls,['/contacts/lookup']);
});
