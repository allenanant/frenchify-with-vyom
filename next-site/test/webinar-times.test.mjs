import assert from 'node:assert/strict';
import test from 'node:test';
import { getWorkshopTimes } from '../lib/webinar-times.ts';

function lines(utc) {
  return getWorkshopTimes(Date.parse(utc), 'America/Toronto')
    .map(({ short, time, zone }) => `${short}, ${time} ${zone}`);
}

test('winter workshop shows Pacific and Eastern on Saturday and IST on Sunday', () => {
  assert.deepEqual(lines('2026-12-06T01:00:00Z'), [
    'Sat 5 Dec, 6:00 PM PCT (B.C.)',
    'Sat 5 Dec, 8:00 PM EST',
    'Sun 6 Dec, 6:30 AM IST',
  ]);
});

test('Eastern switches to daylight time in summer while B.C. keeps its year-round offset', () => {
  assert.deepEqual(lines('2027-07-11T00:00:00Z'), [
    'Sat 10 Jul, 5:00 PM PCT (B.C.)',
    'Sat 10 Jul, 8:00 PM EDT',
    'Sun 11 Jul, 5:30 AM IST',
  ]);
});
