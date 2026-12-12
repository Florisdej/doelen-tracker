// Maakt een Word-bestand (.docx) met doelen, hun check-ins op datum en
// de screenshots erin. Basis voor een portfolio-bewijsstuk.

import fs from 'node:fs';
import path from 'node:path';
import { Document, Packer, Paragraph, TextRun, ImageRun, HeadingLevel, PageBreak } from 'docx';
import { afmetingen } from './afbeelding.js';
import { checkinsOpDatum } from './doelen.js';
import { lang, vandaag } from '../public/js/datum.js';

const MAX_BREEDTE = 600; // in beeldpunten, past op een A4 met marges
const MAX_HOOGTE = 800;
const BELANG_TEKST = { hoog: 'Hoog', middel: 'Middel', laag: 'Laag' };
const STATUS_TEKST = { actief: 'Actief', gehaald: 'Gehaald', gepauzeerd: 'Gepauzeerd' };

export function loTekst(lo) {
  return lo === 'geen' ? 'Geen leeruitkomst' : lo;
}

function regel(label, waarde) {
  return new Paragraph({ children: [new TextRun({ text: `${label}: `, bold: true }), new TextRun(waarde || '–')] });
}

function plaatje(screenshotMap, naam) {
  const bestand = path.join(screenshotMap, path.basename(naam));
  if (!fs.existsSync(bestand)) return new Paragraph({ children: [new TextRun({ text: `(screenshot ${naam} niet gevonden)`, italics: true })] });
  const data = fs.readFileSync(bestand);
  const maat = afmetingen(data);
  if (!maat) return new Paragraph({ children: [new TextRun({ text: `(screenshot ${naam} kan niet in Word)`, italics: true })] });
  const schaal = Math.min(1, MAX_BREEDTE / maat.breedte, MAX_HOOGTE / maat.hoogte);
  return new Paragraph({
    spacing: { before: 120, after: 120 },
    children: [new ImageRun({
      type: maat.soort,
      data,
      transformation: { width: Math.round(maat.breedte * schaal), height: Math.round(maat.hoogte * schaal) },
      altText: { title: naam, description: `Screenshot ${naam}`, name: naam },
    })],
  });
}

function doelBlok(doel, screenshotMap) {
  const delen = [
    new Paragraph({ text: doel.titel, heading: HeadingLevel.HEADING_1 }),
    regel('Leeruitkomst', loTekst(doel.leeruitkomst)),
    regel('Belang', BELANG_TEKST[doel.belang]),
    regel('Status', STATUS_TEKST[doel.status]),
  ];
  if (doel.omschrijving) delen.push(regel('Omschrijving', doel.omschrijving));
  delen.push(regel('Gehaald als', doel.gehaaldAls));

  const checkins = checkinsOpDatum(doel);
  delen.push(new Paragraph({ text: `Check-ins (${checkins.length})`, heading: HeadingLevel.HEADING_2 }));
  if (checkins.length === 0) {
    delen.push(new Paragraph({ children: [new TextRun({ text: 'Nog geen check-ins.', italics: true })] }));
  }
  for (const c of checkins) {
    delen.push(new Paragraph({ text: `${lang(c.datum)} — cijfer ${c.cijfer} van 5`, heading: HeadingLevel.HEADING_3 }));
    if (c.watDeedIk) delen.push(regel('Wat deed ik', c.watDeedIk));
    if (c.watLeerdeIk) delen.push(regel('Wat leerde ik', c.watLeerdeIk));
    for (const naam of c.screenshots) delen.push(plaatje(screenshotMap, naam));
  }
  return delen;
}

export async function maakWordBestand({ titel, doelen, screenshotMap }) {
  const inhoud = [
    new Paragraph({ text: titel, heading: HeadingLevel.TITLE }),
    new Paragraph({ children: [new TextRun({ text: `Gemaakt op ${lang(vandaag())} met Doelen-tracker`, italics: true })] }),
  ];
  if (doelen.length === 0) {
    inhoud.push(new Paragraph('Er zijn (nog) geen doelen in deze selectie.'));
  }
  doelen.forEach((doel, i) => {
    if (i > 0) inhoud.push(new Paragraph({ children: [new PageBreak()] }));
    inhoud.push(...doelBlok(doel, screenshotMap));
  });
  const document = new Document({
    creator: 'Doelen-tracker',
    title: titel,
    styles: { default: { document: { run: { font: 'Calibri', size: 22 } } } },
    sections: [{ children: inhoud }],
  });
  return Packer.toBuffer(document);
}
