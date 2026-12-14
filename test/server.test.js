// Test de hele server: zoals de browser hem gebruikt.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { maakServer } from '../server.js';
import { tijdelijkeMap, maakPng, pakZipUit } from './hulp.js';

async function start(t) {
  const dataMap = tijdelijkeMap(t);
  const server = maakServer({ dataMap });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  t.after(() => server.close());
  const basis = `http://127.0.0.1:${server.address().port}`;
  const vraag = async (methode, pad, body, headers = {}) => {
    const isJson = body !== undefined && !Buffer.isBuffer(body);
    const res = await fetch(basis + pad, {
      method: methode,
      headers: isJson ? { 'Content-Type': 'application/json' } : headers,
      body: isJson ? JSON.stringify(body) : body,
    });
    const soort = res.headers.get('content-type') || '';
    return { status: res.status, headers: res.headers, body: soort.includes('json') ? await res.json() : Buffer.from(await res.arrayBuffer()) };
  };
  return { dataMap, vraag };
}

test('de hele weg: doel, screenshot, check-in, opslaan, laden en export', async (t) => {
  const { dataMap, vraag } = await start(t);

  const start1 = await vraag('GET', '/api/data');
  assert.equal(start1.body.doelen.length, 8);

  const doel = await vraag('POST', '/api/doelen', { titel: 'Testdoel', gehaaldAls: 'het werkt', belang: 'laag', leeruitkomst: 'LO2' });
  assert.equal(doel.status, 201);

  const shot = await vraag('POST', '/api/screenshots', maakPng(20, 10), { 'Content-Type': 'image/png' });
  assert.equal(shot.status, 201);
  assert.match(shot.body.bestand, /\.png$/);
  assert.ok(fs.existsSync(path.join(dataMap, 'screenshots', shot.body.bestand)));

  const checkin = await vraag('POST', `/api/doelen/${doel.body.id}/checkins`, {
    datum: '2026-12-10', watDeedIk: 'Server getest', watLeerdeIk: 'Het werkt', cijfer: 5, screenshots: [shot.body.bestand],
  });
  assert.equal(checkin.status, 201);

  // de JSON bevat alleen de bestandsnaam, geen plaatje als tekst
  const json = fs.readFileSync(path.join(dataMap, 'doelen.json'), 'utf8');
  assert.ok(json.includes(shot.body.bestand));
  assert.ok(json.length < 10000);

  const data = (await vraag('GET', '/api/data')).body;
  const opgeslagen = data.doelen.find((d) => d.id === doel.body.id);
  assert.equal(opgeslagen.checkins[0].watDeedIk, 'Server getest');

  const plaatje = await vraag('GET', `/screenshots/${shot.body.bestand}`);
  assert.equal(plaatje.status, 200);
  assert.equal(plaatje.headers.get('content-type'), 'image/png');

  const perDoel = await vraag('GET', `/api/export?doel=${doel.body.id}`);
  assert.equal(perDoel.status, 200);
  assert.match(perDoel.headers.get('content-disposition'), /Bewijs%20-%20Testdoel\.docx/);
  const xml = pakZipUit(perDoel.body)['word/document.xml'].toString('utf8');
  assert.ok(xml.includes('Server getest'));

  const perLo = await vraag('GET', '/api/export?lo=LO2');
  const loXml = pakZipUit(perLo.body)['word/document.xml'].toString('utf8');
  assert.ok(loXml.includes('Testdoel'));
  assert.ok(loXml.includes('Code begrijpen die ik maak'));
  assert.ok(!loXml.includes('Op tijd komen'));
});

test('foute invoer geeft een nette melding en verandert niets', async (t) => {
  const { dataMap, vraag } = await start(t);
  const voor = fs.readFileSync(path.join(dataMap, 'doelen.json'), 'utf8');
  const fout = await vraag('POST', '/api/doelen', { titel: '', belang: 'hoog', leeruitkomst: 'LO1' });
  assert.equal(fout.status, 400);
  assert.match(fout.body.fout, /titel/);
  const geenPlaatje = await vraag('POST', '/api/screenshots', Buffer.from('geen plaatje'), { 'Content-Type': 'image/png' });
  assert.equal(geenPlaatje.status, 400);
  assert.equal(fs.readFileSync(path.join(dataMap, 'doelen.json'), 'utf8'), voor);
});

test('verwijderen van een doel', async (t) => {
  const { vraag } = await start(t);
  const id = (await vraag('GET', '/api/data')).body.doelen[0].id;
  assert.equal((await vraag('DELETE', `/api/doelen/${id}`)).status, 200);
  assert.equal((await vraag('GET', '/api/data')).body.doelen.length, 7);
  assert.equal((await vraag('DELETE', `/api/doelen/${id}`)).status, 400);
});

test('bestanden buiten de app-map zijn niet op te vragen', async (t) => {
  const { vraag } = await start(t);
  assert.equal((await vraag('GET', '/../package.json')).status, 404);
  assert.equal((await vraag('GET', '/%2e%2e/package.json')).status, 404);
  assert.equal((await vraag('GET', '/screenshots/..%2fdoelen.json')).status, 404);
});
