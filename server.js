// De server: geeft de pagina's aan je browser en bewaart je gegevens.
// Draait alleen op je eigen computer (localhost), niemand anders kan erbij.

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { maakOpslag } from './lib/opslag.js';
import * as regels from './lib/doelen.js';
import { soortVan } from './lib/afbeelding.js';
import { maakWordBestand, loTekst } from './lib/export.js';

const MAP = path.dirname(fileURLToPath(import.meta.url));
const PUBLIEK = path.join(MAP, 'public');
const MAX_SCREENSHOT = 25 * 1024 * 1024; // 25 MB

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
};

function stuurJson(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
}

function stuurBestand(res, bestand) {
  fs.readFile(bestand, (fout, inhoud) => {
    if (fout) return stuurJson(res, 404, { fout: 'Niet gevonden.' });
    res.writeHead(200, { 'Content-Type': MIME[path.extname(bestand).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(inhoud);
  });
}

function leesBody(req, max) {
  return new Promise((resolve, reject) => {
    const stukken = [];
    let grootte = 0;
    req.on('data', (stuk) => {
      grootte += stuk.length;
      if (grootte <= max) stukken.push(stuk);
    });
    req.on('end', () => {
      if (grootte > max) reject(new regels.InvoerFout('Dit bestand is te groot (max 25 MB).'));
      else resolve(Buffer.concat(stukken));
    });
    req.on('error', reject);
  });
}

async function leesJson(req) {
  try {
    return JSON.parse((await leesBody(req, 2 * 1024 * 1024)).toString('utf8') || '{}');
  } catch (e) {
    if (e instanceof regels.InvoerFout) throw e;
    throw new regels.InvoerFout('Ongeldige gegevens ontvangen.');
  }
}

function bestandsnaam(tekst) {
  return tekst.replace(/[\\/:*?"<>|]/g, '-').trim();
}

export function maakServer({ dataMap }) {
  const opslag = maakOpslag(dataMap);
  opslag.laad(); // meteen controleren of het databestand in orde is

  // Laad, pas aan, sla op. Lukt het aanpassen niet, dan wordt er niets opgeslagen.
  function wijzig(fn) {
    const data = opslag.laad();
    const resultaat = fn(data);
    opslag.bewaar(data);
    return resultaat;
  }

  async function api(req, res, url) {
    const delen = url.pathname.split('/').filter(Boolean).slice(1); // zonder "api"
    const m = req.method;

    if (m === 'GET' && delen[0] === 'status') return stuurJson(res, 200, { app: 'doelen-tracker' });
    if (m === 'GET' && delen[0] === 'data' && delen.length === 1) return stuurJson(res, 200, opslag.laad());

    if (delen[0] === 'doelen') {
      const [, doelId, sub, checkinId] = delen;
      if (m === 'POST' && delen.length === 1) {
        const invoer = await leesJson(req);
        return stuurJson(res, 201, wijzig((d) => regels.voegDoelToe(d, invoer)));
      }
      if (m === 'PUT' && delen.length === 2) {
        const invoer = await leesJson(req);
        return stuurJson(res, 200, wijzig((d) => regels.werkDoelBij(d, doelId, invoer)));
      }
      if (m === 'DELETE' && delen.length === 2) {
        wijzig((d) => regels.verwijderDoel(d, doelId));
        return stuurJson(res, 200, { ok: true });
      }
      if (sub === 'checkins' && m === 'POST' && delen.length === 3) {
        const invoer = await leesJson(req);
        return stuurJson(res, 201, wijzig((d) => regels.voegCheckinToe(d, doelId, invoer)));
      }
      if (sub === 'checkins' && m === 'PUT' && delen.length === 4) {
        const invoer = await leesJson(req);
        return stuurJson(res, 200, wijzig((d) => regels.werkCheckinBij(d, doelId, checkinId, invoer)));
      }
      if (sub === 'checkins' && m === 'DELETE' && delen.length === 4) {
        wijzig((d) => regels.verwijderCheckin(d, doelId, checkinId));
        return stuurJson(res, 200, { ok: true });
      }
    }

    if (m === 'POST' && delen[0] === 'screenshots' && delen.length === 1) {
      const inhoud = await leesBody(req, MAX_SCREENSHOT);
      const soort = soortVan(inhoud);
      if (!soort) throw new regels.InvoerFout('Alleen PNG-, JPG- of GIF-plaatjes kunnen worden bewaard.');
      const stempel = new Date().toISOString().slice(0, 19).replace(/[-:]/g, '').replace('T', '-');
      const naam = `${stempel}-${randomUUID().slice(0, 8)}.${soort}`;
      fs.writeFileSync(path.join(opslag.screenshotMap, naam), inhoud);
      return stuurJson(res, 201, { bestand: naam });
    }

    if (m === 'GET' && delen[0] === 'export' && delen.length === 1) {
      const data = opslag.laad();
      const doelId = url.searchParams.get('doel');
      const lo = url.searchParams.get('lo');
      let doelen;
      let titel;
      if (doelId) {
        const doel = regels.vindDoel(data, doelId);
        doelen = [doel];
        titel = `Bewijs: ${doel.titel}`;
      } else if (regels.LEERUITKOMSTEN.includes(lo)) {
        const volgorde = { hoog: 0, middel: 1, laag: 2 };
        doelen = data.doelen.filter((d) => d.leeruitkomst === lo).sort((a, b) => volgorde[a.belang] - volgorde[b.belang]);
        titel = `Bewijs: ${loTekst(lo)}`;
      } else {
        throw new regels.InvoerFout('Kies een doel of een leeruitkomst om te exporteren.');
      }
      const buffer = await maakWordBestand({ titel, doelen, screenshotMap: opslag.screenshotMap });
      const naam = bestandsnaam(`${titel.replace('Bewijs: ', 'Bewijs - ')}.docx`);
      res.writeHead(200, {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'Content-Disposition': `attachment; filename="bewijs.docx"; filename*=UTF-8''${encodeURIComponent(naam)}`,
      });
      return res.end(buffer);
    }

    return stuurJson(res, 404, { fout: 'Onbekende vraag aan de server.' });
  }

  return http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    try {
      if (url.pathname.startsWith('/api/')) return await api(req, res, url);

      if (url.pathname.startsWith('/screenshots/')) {
        const naam = decodeURIComponent(url.pathname.slice('/screenshots/'.length));
        if (!regels.SCREENSHOT_NAAM.test(naam)) return stuurJson(res, 404, { fout: 'Niet gevonden.' });
        return stuurBestand(res, path.join(opslag.screenshotMap, naam));
      }

      // Pagina's uit public/ (nooit daarbuiten)
      const pad = url.pathname === '/' ? '/index.html' : decodeURIComponent(url.pathname);
      const bestand = path.join(PUBLIEK, path.normalize(pad));
      if (!bestand.startsWith(PUBLIEK + path.sep)) return stuurJson(res, 404, { fout: 'Niet gevonden.' });
      return stuurBestand(res, bestand);
    } catch (fout) {
      if (fout instanceof regels.InvoerFout) return stuurJson(res, 400, { fout: fout.message });
      console.error(fout);
      return stuurJson(res, 500, { fout: `Er ging iets mis: ${fout.message}` });
    }
  });
}

// Alleen starten als dit bestand direct wordt uitgevoerd (niet in de tests).
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const poort = Number(process.env.PORT) || 4848;
  const dataMap = process.env.DOELEN_DATA || path.join(MAP, 'data');
  let server;
  try {
    server = maakServer({ dataMap });
  } catch (fout) {
    console.error('\nDe app kan niet starten:\n' + fout.message + '\n');
    process.exit(1);
  }
  server.on('error', (fout) => {
    if (fout.code === 'EADDRINUSE') console.error(`\nPoort ${poort} is al in gebruik. Draait de app misschien al? Kijk op http://localhost:${poort}\n`);
    else console.error(fout);
    process.exit(1);
  });
  server.listen(poort, '127.0.0.1', () => {
    console.log(`\nDoelen-tracker draait op http://localhost:${poort}`);
    console.log(`Je gegevens staan in ${dataMap}`);
    console.log('Sluit dit venster (of druk Ctrl+C) om de app te stoppen.\n');
  });
}
