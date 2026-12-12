// Opslag: lezen en schrijven van data/doelen.json.
//
// Veiligheid:
// - Vóór elke opslag gaat er een kopie van het vorige bestand naar
//   data/backups/. De laatste 10 kopieën blijven bewaard.
// - Er wordt eerst naar een tijdelijk bestand geschreven, dat daarna het
//   echte bestand vervangt. Valt de stroom uit, dan blijft het oude bestand heel.
// - Is het bestand beschadigd, dan stopt de app met een melding en
//   overschrijft hij niets.

import fs from 'node:fs';
import path from 'node:path';
import { startdoelen } from './startdoelen.js';
import { migreer, HUIDIGE_VERSIE } from './migratie.js';
import { vandaag } from '../public/js/datum.js';

export const MAX_BACKUPS = 10;

export function maakOpslag(dataMap) {
  const bestand = path.join(dataMap, 'doelen.json');
  const backupMap = path.join(dataMap, 'backups');
  const screenshotMap = path.join(dataMap, 'screenshots');

  function zorgVoorMappen() {
    for (const map of [dataMap, backupMap, screenshotMap]) fs.mkdirSync(map, { recursive: true });
  }

  function maakBackup() {
    const stempel = new Date().toISOString().replace(/[:.]/g, '-');
    let naam = `doelen-${stempel}.json`;
    for (let i = 1; fs.existsSync(path.join(backupMap, naam)); i++) {
      naam = `doelen-${stempel}_${String(i).padStart(3, '0')}.json`;
    }
    fs.copyFileSync(bestand, path.join(backupMap, naam));
    ruimBackupsOp();
  }

  function backups() {
    return fs.readdirSync(backupMap).filter((n) => /^doelen-.*\.json$/.test(n)).sort();
  }

  function ruimBackupsOp() {
    const lijst = backups();
    for (const oud of lijst.slice(0, Math.max(0, lijst.length - MAX_BACKUPS))) {
      fs.unlinkSync(path.join(backupMap, oud));
    }
  }

  function bewaar(data) {
    zorgVoorMappen();
    if (fs.existsSync(bestand)) maakBackup();
    const tijdelijk = bestand + '.tmp';
    fs.writeFileSync(tijdelijk, JSON.stringify(data, null, 2) + '\n');
    fs.renameSync(tijdelijk, bestand);
  }

  function laad() {
    zorgVoorMappen();
    if (!fs.existsSync(bestand)) {
      const data = { versie: HUIDIGE_VERSIE, doelen: startdoelen(vandaag()) };
      bewaar(data);
      return data;
    }
    let ruw;
    try {
      ruw = JSON.parse(fs.readFileSync(bestand, 'utf8'));
    } catch {
      throw new Error(`Het databestand ${bestand} is beschadigd en kan niet gelezen worden. Er is niets overschreven. Zet een kopie uit ${backupMap} terug (zie README).`);
    }
    const { data, gewijzigd } = migreer(ruw);
    if (gewijzigd) bewaar(data); // het oude bestand gaat eerst naar backups/
    return data;
  }

  return { laad, bewaar, backups, bestand, backupMap, screenshotMap };
}
