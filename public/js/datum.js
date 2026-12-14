// Hulpjes voor datums. Een datum is overal een tekst als "2026-12-10"
// (jaar-maand-dag, in je eigen tijdzone). Dit bestand wordt door de
// browser én door de server gebruikt.

const MAANDEN = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];
const MAANDEN_LANG = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
const DAGEN = ['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za'];

function tweeCijfers(n) {
  return String(n).padStart(2, '0');
}

export function naarTekst(d) {
  return `${d.getFullYear()}-${tweeCijfers(d.getMonth() + 1)}-${tweeCijfers(d.getDate())}`;
}

export function vanTekst(tekst) {
  const [j, m, d] = tekst.split('-').map(Number);
  return new Date(j, m - 1, d, 12); // 12 uur 's middags: geen gedoe met zomertijd
}

export function vandaag() {
  return naarTekst(new Date());
}

export function isGeldigeDatum(tekst) {
  if (typeof tekst !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(tekst)) return false;
  return naarTekst(vanTekst(tekst)) === tekst;
}

export function telDagenOp(tekst, dagen) {
  const d = vanTekst(tekst);
  d.setDate(d.getDate() + dagen);
  return naarTekst(d);
}

// Maandag van de week waarin deze datum valt.
export function weekBegin(tekst) {
  const d = vanTekst(tekst);
  const dagVanWeek = (d.getDay() + 6) % 7; // maandag = 0 ... zondag = 6
  d.setDate(d.getDate() - dagVanWeek);
  return naarTekst(d);
}

// Weeknummer zoals in de Nederlandse agenda (ISO-week).
export function weekNummer(tekst) {
  const d = vanTekst(tekst);
  const donderdag = new Date(d);
  donderdag.setDate(d.getDate() - ((d.getDay() + 6) % 7) + 3);
  const eersteDonderdag = new Date(donderdag.getFullYear(), 0, 4, 12);
  eersteDonderdag.setDate(eersteDonderdag.getDate() - ((eersteDonderdag.getDay() + 6) % 7) + 3);
  return 1 + Math.round((donderdag - eersteDonderdag) / (7 * 24 * 3600 * 1000));
}

export function zelfdeWeek(a, b) {
  return weekBegin(a) === weekBegin(b);
}

// "za 12 dec 2026"
export function kort(tekst) {
  const d = vanTekst(tekst);
  return `${DAGEN[d.getDay()]} ${d.getDate()} ${MAANDEN[d.getMonth()]} ${d.getFullYear()}`;
}

// "12 december 2026"
export function lang(tekst) {
  const d = vanTekst(tekst);
  return `${d.getDate()} ${MAANDEN_LANG[d.getMonth()]} ${d.getFullYear()}`;
}

// "Week 50 (7 dec – 13 dec 2026)"
export function weekLabel(maandag) {
  const zondag = telDagenOp(maandag, 6);
  const m = vanTekst(maandag);
  const z = vanTekst(zondag);
  return `Week ${weekNummer(maandag)} (${m.getDate()} ${MAANDEN[m.getMonth()]} – ${z.getDate()} ${MAANDEN[z.getMonth()]} ${z.getFullYear()})`;
}
