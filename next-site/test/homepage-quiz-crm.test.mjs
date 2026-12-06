import test from 'node:test';
import assert from 'node:assert/strict';
import { validateHomepageQuiz, validateHomepageQuizArchive, syncHomepageQuiz } from '../lib/homepage-quiz-crm.mjs';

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

test('migration stores original choices without backdating new consent',()=>{
  const archive=validateHomepageQuizArchive({email:fixture.email,name:fixture.name,notes:[{id:'a'.repeat(24),body:'Contact Preference: No messages requested'}]});
  assert.match(archive.notes[0].body,/was not in use/);
  assert.match(archive.notes[0].body,/No messages requested/);
});

test('existing email match preserves names, numbers, owner and tags and appends missing notes only',async()=>{
  const lead=validateHomepageQuiz({...fixture,submissionConsent:true});
  const urls=[];
  const result = await syncHomepageQuiz(lead,'token',async(url,params)=>{
    const path=new URL(url).pathname;
    urls.push(path);
    if (path==='/contacts/upsert') {
      assert.deepEqual(JSON.parse(params.body),{locationId,email:fixture.email});
      return Response.json({contact:{id:'abc',locationId,email:fixture.email,firstName:'Existing name',phone:'+10000000000',tags:['student']},new:false});
    }
    if (path.endsWith('/notes')) {
      assert.equal(params.method,'GET');
      return Response.json({notes:[{body:lead.notes[0].body}]});
    }
    assert.deepEqual(JSON.parse(params.body),{tags:['homepage quiz']});
    return Response.json({});
  });
  assert.deepEqual(result,{created:false,appended:0});
  assert.deepEqual(urls,['/contacts/upsert','/contacts/abc/notes','/contacts/abc/tags']);
});
