import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { maakOpslag, MAX_BACKUPS } from '../lib/opslag.js';
import { HUIDIGE_VERSIE } from '../lib/migratie.js';
import { tijdelijkeMap } from './hulp.js';

test('eerste start: de 8 startdoelen worden ingeladen en opgeslagen', (t) => {
  const opslag = maakOpslag(tijdelijkeMap(t));
  const data = opslag.laad();
  assert.equal(data.versie, HUIDIGE_VERSIE);
  assert.equal(data.doelen.length, 8);
  assert.equal(data.doelen[0].titel, 'Op tijd komen');
  assert.equal(data.doelen[0].belang, 'hoog');
  assert.equal(data.doelen[0].leeruitkomst, 'LO4');
  assert.equal(data.doelen[2].leeruitkomst, 'geen');
  assert.ok(data.doelen.every((d) => d.status === 'actief' && d.checkins.length === 0));
  assert.ok(fs.existsSync(opslag.bestand));
  assert.ok(fs.existsSync(opslag.screenshotMap));
});

test('tweede start: startdoelen worden niet opnieuw toegevoegd', (t) => {
  const opslag = maakOpslag(tijdelijkeMap(t));
  const eerste = opslag.laad();
  eerste.doelen.pop();
  opslag.bewaar(eerste);
  assert.equal(opslag.laad().doelen.length, 7);
});

test('opslaan en weer laden geeft precies dezelfde gegevens', (t) => {
  const opslag = maakOpslag(tijdelijkeMap(t));
  const data = opslag.laad();
  data.doelen[0].checkins.push({ id: 'c_1', datum: '2026-12-10', watDeedIk: 'Op tijd', watLeerdeIk: 'Wekker eerder', cijfer: 4, screenshots: ['a.png'] });
  opslag.bewaar(data);
  assert.deepEqual(maakOpslag(path.dirname(opslag.bestand)).laad(), data);
});

test('vóór elke opslag komt er een kopie van het vorige bestand in backups/', (t) => {
  const opslag = maakOpslag(tijdelijkeMap(t));
  const data = opslag.laad();
  const voorheen = fs.readFileSync(opslag.bestand, 'utf8');
  data.doelen[0].titel = 'Gewijzigd';
  opslag.bewaar(data);
  const lijst = opslag.backups();
  assert.equal(lijst.length, 1);
  assert.equal(fs.readFileSync(path.join(opslag.backupMap, lijst[0]), 'utf8'), voorheen);
});

test(`er blijven maximaal ${MAX_BACKUPS} kopieën bewaard, de nieuwste`, (t) => {
  const opslag = maakOpslag(tijdelijkeMap(t));
  const data = opslag.laad();
  for (let i = 1; i <= 15; i++) {
    data.doelen[0].titel = `Versie ${i}`;
    opslag.bewaar(data);
  }
  const lijst = opslag.backups();
  assert.equal(lijst.length, MAX_BACKUPS);
  const nieuwste = JSON.parse(fs.readFileSync(path.join(opslag.backupMap, lijst.at(-1)), 'utf8'));
  assert.equal(nieuwste.doelen[0].titel, 'Versie 14');
});

test('een beschadigd bestand wordt nooit overschreven', (t) => {
  const opslag = maakOpslag(tijdelijkeMap(t));
  opslag.laad();
  fs.writeFileSync(opslag.bestand, '{ dit is kapot');
  assert.throws(() => opslag.laad(), /beschadigd/);
  assert.equal(fs.readFileSync(opslag.bestand, 'utf8'), '{ dit is kapot');
});

test('geen tijdelijk bestand achtergelaten na opslaan', (t) => {
  const opslag = maakOpslag(tijdelijkeMap(t));
  opslag.laad();
  assert.ok(!fs.existsSync(opslag.bestand + '.tmp'));
});

test('migratie: oud bestand zonder versie wordt omgezet, niets gaat verloren', (t) => {
  const map = tijdelijkeMap(t);
  const oud = {
    doelen: [{
      id: 'd_oud', titel: 'Oud doel', belang: 'hoog', leeruitkomst: 'LO2', extraVeld: 'blijft staan',
      checkins: [{ id: 'c_oud', datum: '2026-11-01', notitie: 'Mijn oude notitie', cijfer: 3 }],
    }],
  };
  fs.writeFileSync(path.join(map, 'doelen.json'), JSON.stringify(oud));
  const opslag = maakOpslag(map);
  const data = opslag.laad();
  assert.equal(data.versie, HUIDIGE_VERSIE);
  const doel = data.doelen[0];
  assert.equal(doel.titel, 'Oud doel');
  assert.equal(doel.status, 'actief');
  assert.equal(doel.extraVeld, 'blijft staan');
  assert.equal(doel.checkins[0].watDeedIk, 'Mijn oude notitie');
  assert.deepEqual(doel.checkins[0].screenshots, []);
  // het originele bestand staat nog als kopie in backups/
  const backup = fs.readFileSync(path.join(opslag.backupMap, opslag.backups()[0]), 'utf8');
  assert.deepEqual(JSON.parse(backup), oud);
});

test('migratie: bestand van een nieuwere app-versie wordt niet aangeraakt', (t) => {
  const map = tijdelijkeMap(t);
  const tekst = JSON.stringify({ versie: 99, doelen: [] });
  fs.writeFileSync(path.join(map, 'doelen.json'), tekst);
  assert.throws(() => maakOpslag(map).laad(), /nieuwere versie/);
  assert.equal(fs.readFileSync(path.join(map, 'doelen.json'), 'utf8'), tekst);
});
