// Regels voor doelen en check-ins: wat mag erin, en hoe pas je iets aan.
// Foute invoer geeft een InvoerFout met een Nederlandse uitleg.

import { randomUUID } from 'node:crypto';
import { isGeldigeDatum, vandaag } from '../public/js/datum.js';

export const BELANG = ['hoog', 'middel', 'laag'];
export const LEERUITKOMSTEN = ['LO1', 'LO2', 'LO3', 'LO4', 'geen'];
export const STATUSSEN = ['actief', 'gehaald', 'gepauzeerd'];
export const SCREENSHOT_NAAM = /^[A-Za-z0-9_-]+\.(png|jpg|gif)$/;

export class InvoerFout extends Error {}

function tekst(waarde, veld, { verplicht = false, max = 5000 } = {}) {
  const t = typeof waarde === 'string' ? waarde.trim() : '';
  if (verplicht && !t) throw new InvoerFout(`Vul ${veld} in.`);
  if (t.length > max) throw new InvoerFout(`${veld} is te lang (max ${max} tekens).`);
  return t;
}

function keuze(waarde, lijst, veld) {
  if (!lijst.includes(waarde)) throw new InvoerFout(`Kies een geldige waarde voor ${veld}: ${lijst.join(', ')}.`);
  return waarde;
}

function doelVelden(invoer) {
  return {
    titel: tekst(invoer.titel, 'een titel', { verplicht: true, max: 200 }),
    omschrijving: tekst(invoer.omschrijving, 'de omschrijving'),
    gehaaldAls: tekst(invoer.gehaaldAls, '"gehaald als"'),
    belang: keuze(invoer.belang, BELANG, 'belang'),
    leeruitkomst: keuze(invoer.leeruitkomst, LEERUITKOMSTEN, 'leeruitkomst'),
    status: keuze(invoer.status ?? 'actief', STATUSSEN, 'status'),
  };
}

function checkinVelden(invoer) {
  if (!isGeldigeDatum(invoer.datum)) throw new InvoerFout('Kies een geldige datum.');
  const cijfer = Number(invoer.cijfer);
  if (!Number.isInteger(cijfer) || cijfer < 1 || cijfer > 5) throw new InvoerFout('Kies een cijfer van 1 tot en met 5.');
  const screenshots = Array.isArray(invoer.screenshots) ? invoer.screenshots : [];
  for (const naam of screenshots) {
    if (typeof naam !== 'string' || !SCREENSHOT_NAAM.test(naam)) throw new InvoerFout('Onbekend screenshot-bestand.');
  }
  return {
    datum: invoer.datum,
    watDeedIk: tekst(invoer.watDeedIk, '"wat deed ik"'),
    watLeerdeIk: tekst(invoer.watLeerdeIk, '"wat leerde ik"'),
    cijfer,
    screenshots,
  };
}

export function vindDoel(data, id) {
  const doel = data.doelen.find((d) => d.id === id);
  if (!doel) throw new InvoerFout('Dit doel bestaat niet (meer).');
  return doel;
}

export function voegDoelToe(data, invoer) {
  const doel = { id: 'd_' + randomUUID().slice(0, 8), ...doelVelden(invoer), aangemaakt: vandaag(), checkins: [] };
  data.doelen.push(doel);
  return doel;
}

export function werkDoelBij(data, id, invoer) {
  const doel = vindDoel(data, id);
  Object.assign(doel, doelVelden(invoer));
  return doel;
}

export function verwijderDoel(data, id) {
  vindDoel(data, id);
  data.doelen = data.doelen.filter((d) => d.id !== id);
}

export function voegCheckinToe(data, doelId, invoer) {
  const doel = vindDoel(data, doelId);
  const checkin = { id: 'c_' + randomUUID().slice(0, 8), ...checkinVelden(invoer) };
  doel.checkins.push(checkin);
  return checkin;
}

function vindCheckin(doel, id) {
  const checkin = doel.checkins.find((c) => c.id === id);
  if (!checkin) throw new InvoerFout('Deze check-in bestaat niet (meer).');
  return checkin;
}

export function werkCheckinBij(data, doelId, checkinId, invoer) {
  const checkin = vindCheckin(vindDoel(data, doelId), checkinId);
  Object.assign(checkin, checkinVelden(invoer));
  return checkin;
}

export function verwijderCheckin(data, doelId, checkinId) {
  const doel = vindDoel(data, doelId);
  vindCheckin(doel, checkinId);
  doel.checkins = doel.checkins.filter((c) => c.id !== checkinId);
}

// Check-ins op datum, oudste eerst (handig voor grafiek en export).
export function checkinsOpDatum(doel) {
  return [...doel.checkins].sort((a, b) => a.datum.localeCompare(b.datum));
}
