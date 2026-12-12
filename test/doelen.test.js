import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as regels from '../lib/doelen.js';

const geldigDoel = { titel: 'Test', omschrijving: '', gehaaldAls: 'het lukt', belang: 'hoog', leeruitkomst: 'LO1', status: 'actief' };

test('doel toevoegen, bewerken en verwijderen', () => {
  const data = { versie: 1, doelen: [] };
  const doel = regels.voegDoelToe(data, geldigDoel);
  assert.equal(data.doelen.length, 1);
  regels.werkDoelBij(data, doel.id, { ...geldigDoel, titel: 'Nieuw', status: 'gehaald' });
  assert.equal(data.doelen[0].titel, 'Nieuw');
  assert.equal(data.doelen[0].status, 'gehaald');
  regels.verwijderDoel(data, doel.id);
  assert.equal(data.doelen.length, 0);
});

test('foute invoer voor een doel wordt geweigerd', () => {
  const data = { versie: 1, doelen: [] };
  assert.throws(() => regels.voegDoelToe(data, { ...geldigDoel, titel: '  ' }), regels.InvoerFout);
  assert.throws(() => regels.voegDoelToe(data, { ...geldigDoel, belang: 'super' }), regels.InvoerFout);
  assert.throws(() => regels.voegDoelToe(data, { ...geldigDoel, leeruitkomst: 'LO9' }), regels.InvoerFout);
  assert.equal(data.doelen.length, 0);
});

test('check-in toevoegen, bewerken en verwijderen', () => {
  const data = { versie: 1, doelen: [] };
  const doel = regels.voegDoelToe(data, geldigDoel);
  const c = regels.voegCheckinToe(data, doel.id, { datum: '2026-12-10', watDeedIk: 'iets', watLeerdeIk: '', cijfer: '3', screenshots: ['abc-1.png'] });
  assert.equal(c.cijfer, 3);
  regels.werkCheckinBij(data, doel.id, c.id, { ...c, cijfer: 5 });
  assert.equal(doel.checkins[0].cijfer, 5);
  regels.verwijderCheckin(data, doel.id, c.id);
  assert.equal(doel.checkins.length, 0);
});

test('foute check-ins worden geweigerd', () => {
  const data = { versie: 1, doelen: [] };
  const doel = regels.voegDoelToe(data, geldigDoel);
  const goed = { datum: '2026-12-10', cijfer: 3 };
  assert.throws(() => regels.voegCheckinToe(data, doel.id, { ...goed, cijfer: 6 }), /1 tot en met 5/);
  assert.throws(() => regels.voegCheckinToe(data, doel.id, { ...goed, datum: '2026-02-30' }), /datum/);
  assert.throws(() => regels.voegCheckinToe(data, doel.id, { ...goed, screenshots: ['../geheim.png'] }), /screenshot/);
  assert.throws(() => regels.voegCheckinToe(data, 'bestaat-niet', goed), /bestaat niet/);
});
