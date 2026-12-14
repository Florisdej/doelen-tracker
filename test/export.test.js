import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { maakWordBestand } from '../lib/export.js';
import { tijdelijkeMap, maakPng, pakZipUit } from './hulp.js';

function voorbeeldDoel() {
  return {
    id: 'd_1', titel: 'Zelf om feedback vragen', omschrijving: 'Vaker zelf vragen', gehaaldAls: 'ik elke week twee keer vroeg',
    belang: 'hoog', leeruitkomst: 'LO4', status: 'actief', aangemaakt: '2026-11-01',
    checkins: [
      { id: 'c_2', datum: '2026-12-08', watDeedIk: 'Tweede keer gevraagd', watLeerdeIk: 'Concreter vragen', cijfer: 4, screenshots: ['shot-b.png'] },
      { id: 'c_1', datum: '2026-12-01', watDeedIk: 'Eerste keer gevraagd', watLeerdeIk: 'Spannend', cijfer: 2, screenshots: ['shot-a.png', 'weg.png'] },
    ],
  };
}

test('export maakt een geldig Word-bestand met doel, check-ins en screenshots', async (t) => {
  const map = tijdelijkeMap(t);
  fs.writeFileSync(path.join(map, 'shot-a.png'), maakPng(1200, 600));
  fs.writeFileSync(path.join(map, 'shot-b.png'), maakPng(40, 30));

  const buffer = await maakWordBestand({ titel: 'Bewijs: LO4', doelen: [voorbeeldDoel()], screenshotMap: map });
  assert.equal(buffer.subarray(0, 2).toString(), 'PK', 'een .docx is een zip-bestand');

  const bestanden = pakZipUit(buffer);
  assert.ok(bestanden['[Content_Types].xml']);
  const xml = bestanden['word/document.xml'].toString('utf8');
  for (const tekst of ['Bewijs: LO4', 'Zelf om feedback vragen', 'LO4', 'ik elke week twee keer vroeg',
    'Eerste keer gevraagd', 'Concreter vragen', '1 december 2026', '8 december 2026', 'cijfer 4 van 5']) {
    assert.ok(xml.includes(tekst), `"${tekst}" staat in het document`);
  }
  // oudste check-in eerst
  assert.ok(xml.indexOf('1 december 2026') < xml.indexOf('8 december 2026'));

  // twee echte plaatjes erin, het ontbrekende als melding
  const media = Object.keys(bestanden).filter((n) => n.startsWith('word/media/'));
  assert.equal(media.length, 2);
  assert.ok(xml.includes('weg.png niet gevonden'));

  // het grote plaatje is verkleind tot paginabreedte (600 px = 5715000 EMU), verhouding blijft gelijk
  assert.ok(xml.includes('cx="5715000"'));
  assert.ok(xml.includes('cy="2857500"'));
});

test('export van een lege selectie geeft toch een net bestand', async (t) => {
  const buffer = await maakWordBestand({ titel: 'Bewijs: LO1', doelen: [], screenshotMap: tijdelijkeMap(t) });
  const xml = pakZipUit(buffer)['word/document.xml'].toString('utf8');
  assert.ok(xml.includes('geen doelen in deze selectie'));
});

test('doel zonder check-ins', async (t) => {
  const doel = { ...voorbeeldDoel(), checkins: [] };
  const buffer = await maakWordBestand({ titel: 'Bewijs', doelen: [doel], screenshotMap: tijdelijkeMap(t) });
  assert.ok(pakZipUit(buffer)['word/document.xml'].toString('utf8').includes('Nog geen check-ins'));
});
