// Lijngrafiek van de cijfers (1-5) door de tijd, als SVG.
// Eén lijn, een rustig raster en een tooltip als je over de grafiek beweegt.

import { vanTekst, kort } from './datum.js';
import { html } from './html.js';

const KLEUR = '#257de0';
const HOOGTE = 220;
const MARGE = { boven: 16, rechts: 28, onder: 34, links: 34 };
const DAG = 24 * 3600 * 1000;
const MAANDEN = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];

function kortLabel(d) {
  return `${d.getDate()} ${MAANDEN[d.getMonth()]}`;
}

export function tekenGrafiek(houder, checkinsOplopend) {
  const punten = checkinsOplopend.map((c) => ({ ...c, tijd: vanTekst(c.datum).getTime() }));
  if (punten.length === 0) {
    houder.innerHTML = '<p class="leeg">Nog geen cijfers. Na je eerste check-in verschijnt hier de grafiek.</p>';
    return;
  }

  const breedte = Math.max(houder.clientWidth || 600, 280);
  const plotB = breedte - MARGE.links - MARGE.rechts;
  const plotH = HOOGTE - MARGE.boven - MARGE.onder;

  let min = punten[0].tijd;
  let max = punten.at(-1).tijd;
  if (max - min < DAG) { min -= 3 * DAG; max += 3 * DAG; } // één dag: zet het punt in het midden
  const x = (t) => MARGE.links + ((t - min) / (max - min)) * plotB;
  const y = (cijfer) => MARGE.boven + ((5 - cijfer) / 4) * plotH;

  const raster = [1, 2, 3, 4, 5].map((c) => html`
    <line x1="${MARGE.links}" x2="${breedte - MARGE.rechts}" y1="${y(c)}" y2="${y(c)}" class="raster"/>
    <text x="${MARGE.links - 10}" y="${y(c) + 4}" text-anchor="end" class="as">${c}</text>`);

  const aantalTicks = Math.min(5, Math.max(2, Math.floor(plotB / 110)));
  const ticks = Array.from({ length: aantalTicks }, (_, i) => min + (i * (max - min)) / (aantalTicks - 1));
  const datums = ticks.map((t, i) => {
    const anker = i === 0 ? 'start' : i === ticks.length - 1 ? 'end' : 'middle';
    const tekst = kortLabel(new Date(t));
    return html`<text x="${x(t)}" y="${HOOGTE - 10}" text-anchor="${anker}" class="as">${tekst}</text>`;
  });

  const lijn = punten.map((p, i) => `${i ? 'L' : 'M'}${x(p.tijd).toFixed(1)},${y(p.cijfer).toFixed(1)}`).join(' ');
  const rondjes = punten.map((p) => html`<circle cx="${x(p.tijd)}" cy="${y(p.cijfer)}" r="5" fill="${KLEUR}" stroke="#fff" stroke-width="2"/>`);
  const laatste = punten.at(-1);

  houder.innerHTML = html`
    <div class="grafiek-binnen">
      <svg width="${breedte}" height="${HOOGTE}" role="img" aria-label="Grafiek van je cijfers door de tijd">
        ${raster}${datums}
        <line class="kruis" y1="${MARGE.boven}" y2="${HOOGTE - MARGE.onder}" visibility="hidden"/>
        <path d="${lijn}" fill="none" stroke="${KLEUR}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
        ${rondjes}
        <text x="${x(laatste.tijd) + 9}" y="${y(laatste.cijfer) - 8}" class="waarde">${laatste.cijfer}</text>
        <rect class="vang" x="${MARGE.links - 10}" y="0" width="${plotB + 20}" height="${HOOGTE}" fill="transparent"/>
      </svg>
      <div class="tip" hidden></div>
    </div>`.tekst;

  const svg = houder.querySelector('svg');
  const kruis = houder.querySelector('.kruis');
  const tip = houder.querySelector('.tip');
  const vang = houder.querySelector('.vang');

  vang.addEventListener('mousemove', (e) => {
    const muisX = e.clientX - svg.getBoundingClientRect().left;
    const dichtstbij = punten.reduce((best, p) => (Math.abs(x(p.tijd) - muisX) < Math.abs(x(best.tijd) - muisX) ? p : best));
    const zelfdeDag = punten.filter((p) => p.datum === dichtstbij.datum);
    const px = x(dichtstbij.tijd);
    kruis.setAttribute('x1', px);
    kruis.setAttribute('x2', px);
    kruis.setAttribute('visibility', 'visible');
    tip.innerHTML = html`<strong>${kort(dichtstbij.datum)}</strong>${zelfdeDag.map((p) => html`
      <div>Cijfer <b>${p.cijfer}</b> van 5${p.watDeedIk ? html`<br><span>${p.watDeedIk.slice(0, 80)}${p.watDeedIk.length > 80 ? '…' : ''}</span>` : ''}</div>`)}`.tekst;
    tip.hidden = false;
    const links = Math.min(Math.max(px - tip.offsetWidth / 2, 0), breedte - tip.offsetWidth);
    tip.style.left = `${links}px`;
    tip.style.top = `${Math.max(y(dichtstbij.cijfer) - tip.offsetHeight - 14, 0)}px`;
  });
  vang.addEventListener('mouseleave', () => { kruis.setAttribute('visibility', 'hidden'); tip.hidden = true; });
}
