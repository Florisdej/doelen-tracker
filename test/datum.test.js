import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as datum from '../public/js/datum.js';

test('week loopt van maandag tot en met zondag', () => {
  assert.equal(datum.weekBegin('2026-12-07'), '2026-12-07'); // maandag
  assert.equal(datum.weekBegin('2026-12-13'), '2026-12-07'); // zondag
  assert.equal(datum.weekBegin('2026-12-14'), '2026-12-14'); // volgende maandag
  assert.ok(datum.zelfdeWeek('2026-12-08', '2026-12-12'));
  assert.ok(!datum.zelfdeWeek('2026-12-13', '2026-12-14'));
});

test('weeknummers kloppen, ook rond de jaarwisseling', () => {
  assert.equal(datum.weekNummer('2026-12-10'), 50);
  assert.equal(datum.weekNummer('2027-01-01'), 53);
  assert.equal(datum.weekNummer('2027-01-04'), 1);
});

test('datums netjes in het Nederlands', () => {
  assert.equal(datum.kort('2026-12-12'), 'za 12 dec 2026');
  assert.equal(datum.lang('2026-03-01'), '1 maart 2026');
  assert.ok(datum.isGeldigeDatum('2028-02-29'));
  assert.ok(!datum.isGeldigeDatum('2027-02-29'));
});
