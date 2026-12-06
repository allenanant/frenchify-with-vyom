import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

const html = readFileSync(new URL('../public/french-pr-plan.html', import.meta.url), 'utf8');
const workshop = html.match(/<template id="workshop-template">([\s\S]*?)<\/template>/)?.[1];
const resultsCode = html.slice(html.indexOf('function finish(p){'), html.indexOf('async function save(p,info)'));
const offerCode = html.slice(html.indexOf('var OFFER_END ='), html.indexOf('function finish(p){'));

test('November coupons expire at midnight Eastern, not the quiz or the recommended courses', () => {
  const context = {OFFERS:{begin:{codes:true,nx:['a1c','a2c'],saves:[]}}, PL:{}, p:{key:'begin',method:0,goal:1}};
  function at(instant) {
    const scope = {...context, Date:class extends Date { static now() { return Date.parse(instant); } }};
    return runInNewContext(offerCode+'\n({parts:offerParts(p),summary:offerText(p)})',scope);
  }
  assert.match(at('2026-12-01T04:59:59Z').summary,/BLACK80/);
  const after = at('2026-12-01T05:00:00Z');
  assert.equal(after.summary, 'No discount');
  assert.equal(after.parts.expired, true);
  assert.equal(after.parts.sv.length, 0);
  assert.deepEqual(Array.from(after.parts.nx), ['a1c','a2c']);
});

test('the workshop callout is an inert template until the quiz renders results', () => {
  assert.ok(workshop);
  assert.match(workshop, /href="\/webinar-form\/"[^>]*>Register for the Free Workshop/);
  assert.match(workshop, /Build Your 10-Month TEF\/TCF Roadmap/);
  assert.doesNotMatch(html.replace(workshop, ''), /Register for the Free Workshop/);
  assert.match(html, /<div id="result" aria-live="polite"><\/div>/);
});

for (const [codes,expired] of [[false,false],[true,false],[true,true],[false,true]]) {
  test(`results include the workshop link (checkout codes: ${codes}, offer expired: ${expired})`, () => {
    const result = { innerHTML: '', querySelectorAll: () => [], scrollIntoView() {} };
    const change = {};
    const quiz = { style: {} };
    const gate = { style: {} };
    const scriptScope = {
      res: result,
      qwrap: quiz,
      gate,
      esc: (value) => String(value),
      offerParts: () => ({ o: { codes, test: true }, nx: [], sv: [], expired }),
      STEPS: () => ['existing checkout instructions'],
      STEPS_CODE: () => ['existing checkout instructions'],
      PAY: 'test@example.com',
      document: { getElementById: (id) => ({ 'workshop-template': { innerHTML: workshop }, chg: change })[id] },
      render() {},
      toTop() {},
      cur: 1,
    };
    runInNewContext(`${resultsCode}\nfinish({path:['A1','A2'], rows:[['Level','Beginner']]});`, scriptScope);
    assert.equal((result.innerHTML.match(/href="\/webinar-form\/"/g) || []).length, 1);
    assert.ok(result.innerHTML.indexOf('YOUR ANSWERS') < result.innerHTML.indexOf('FREE LIVE WORKSHOP WITH VYOM'));
    if (expired) {
      assert.doesNotMatch(result.innerHTML, /existing checkout instructions|E-TRANSFER|Offer ends Nov 30/);
      assert.match(result.innerHTML, /EXPLORE THE COURSES|YOUR NEXT STEPS/);
    } else {
      assert.match(result.innerHTML, /existing checkout instructions/);
    }
    assert.equal(quiz.style.display, 'none');
    assert.equal(gate.style.display, 'none');
    change.onclick();
    assert.equal(result.innerHTML, '');
    assert.equal(quiz.style.display, '');
  });
}
