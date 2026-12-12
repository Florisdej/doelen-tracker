// De schermen van de app: overzicht, doelpagina, doel-formulier,
// weekoverzicht en export. Wisselen gaat via het stukje na # in het adres.

import { api } from './api.js';
import { html, ruw } from './html.js';
import { vandaag, kort, weekBegin, telDagenOp, weekLabel, zelfdeWeek } from './datum.js';
import { tekenGrafiek } from './grafiek.js';
import { maakScreenshotZone } from './screenshots.js';

const app = document.getElementById('app');
const VOLGORDE = { hoog: 0, middel: 1, laag: 2 };
const BELANG = { hoog: 'Hoog', middel: 'Middel', laag: 'Laag' };
const STATUS = { actief: 'Actief', gehaald: 'Gehaald', gepauzeerd: 'Gepauzeerd' };
const LO = { LO1: 'LO1', LO2: 'LO2', LO3: 'LO3', LO4: 'LO4', geen: 'Geen LO' };
const LO_UITLEG = { LO1: 'LO1', LO2: 'LO2', LO3: 'LO3', LO4: 'LO4', geen: 'Geen leeruitkomst' };

let onopgeslagen = false; // staat er iets in een formulier dat nog niet bewaard is?
let negeerVolgende = false; // na "toch blijven" terug naar het formulier zonder opnieuw te tekenen
window.addEventListener('beforeunload', (e) => { if (onopgeslagen) e.preventDefault(); });

// ---------- kleine hulpjes ----------

let meldingTimer;
function melding(tekst, isFout = false) {
  const el = document.getElementById('melding');
  el.textContent = tekst;
  el.className = `melding zichtbaar${isFout ? ' fout' : ''}`;
  clearTimeout(meldingTimer);
  meldingTimer = setTimeout(() => { el.className = 'melding'; }, isFout ? 6000 : 2500);
}

function toon(inhoud) {
  app.innerHTML = inhoud.tekst;
  window.scrollTo(0, 0);
}

function gesorteerd(doelen) {
  return [...doelen].sort((a, b) => VOLGORDE[a.belang] - VOLGORDE[b.belang]);
}

function nieuwsteEerst(checkins) {
  return [...checkins].sort((a, b) => b.datum.localeCompare(a.datum) || (b.id < a.id ? -1 : 1));
}

function laatsteCheckin(doel) {
  return nieuwsteEerst(doel.checkins)[0];
}

function heeftCheckinDezeWeek(doel) {
  return doel.checkins.some((c) => zelfdeWeek(c.datum, vandaag()));
}

function labels(doel) {
  return html`
    <span class="label belang-${doel.belang}">${BELANG[doel.belang]} belang</span>
    <span class="label lo">${LO[doel.leeruitkomst]}</span>`;
}

function cijferBolletjes(cijfer) {
  return html`<span class="bolletjes" aria-label="cijfer ${cijfer} van 5">${[1, 2, 3, 4, 5].map((i) => html`<i class="${i <= cijfer ? 'vol' : ''}"></i>`)}</span>`;
}

function screenshotsHtml(namen) {
  if (!namen.length) return '';
  return html`<div class="duimnagels">${namen.map((n) => html`<img src="/screenshots/${n}" data-groot="/screenshots/${n}" alt="Screenshot" loading="lazy">`)}</div>`;
}

function aantal(n, enkel, meer) {
  return `${n} ${n === 1 ? enkel : meer}`;
}

// Vanaf wanneer telt een doel mee in het weekoverzicht: aanmaakdatum,
// of de eerste check-in als die eerder is.
function beginVan(doel) {
  return [doel.aangemaakt, ...doel.checkins.map((c) => c.datum)].filter(Boolean).reduce((a, b) => (a < b ? a : b), '9999-12-31');
}

function formulierWaarden(form) {
  return Object.fromEntries(new FormData(form).entries());
}

function bijWijziging(form) {
  form.addEventListener('input', () => { onopgeslagen = true; });
}

// ---------- groot bekijken van screenshots ----------

const groot = document.getElementById('groot');
document.addEventListener('click', (e) => {
  const img = e.target.closest('img[data-groot]');
  if (img) {
    groot.querySelector('img').src = img.dataset.groot;
    groot.hidden = false;
  } else if (e.target.closest('#groot')) {
    groot.hidden = true;
  }
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') groot.hidden = true; });

// ---------- Overzicht ----------

function doelKaart(doel) {
  const laatste = laatsteCheckin(doel);
  const letOp = !heeftCheckinDezeWeek(doel);
  return html`
    <a class="kaart${letOp ? ' let-op' : ''}" href="#/doel/${doel.id}">
      <div class="labels">${labels(doel)}</div>
      <h3>${doel.titel}</h3>
      <dl>
        <div><dt>Laatste cijfer</dt><dd>${laatste ? html`${cijferBolletjes(laatste.cijfer)} <span><b>${laatste.cijfer}</b>/5</span>` : '–'}</dd></div>
        <div><dt>Laatste check-in</dt><dd>${laatste ? kort(laatste.datum) : 'nog geen'}</dd></div>
      </dl>
      ${letOp ? html`<p class="waarschuwing">⚠ Nog geen check-in deze week</p>` : html`<p class="goed">✓ Deze week bijgewerkt</p>`}
    </a>`;
}

function overigeLijst(titel, doelen) {
  if (!doelen.length) return '';
  return html`
    <details class="overig">
      <summary>${titel} (${doelen.length})</summary>
      <ul>${gesorteerd(doelen).map((d) => html`<li><a href="#/doel/${d.id}">${d.titel}</a> ${labels(d)}</li>`)}</ul>
    </details>`;
}

async function overzicht() {
  const { doelen } = await api.data();
  const actief = gesorteerd(doelen.filter((d) => d.status === 'actief'));
  const bijgewerkt = actief.filter(heeftCheckinDezeWeek).length;
  toon(html`
    <div class="kop">
      <div>
        <h1>Mijn doelen</h1>
        <p class="sub">${weekLabel(weekBegin(vandaag()))}: <b>${bijgewerkt} van ${actief.length}</b> actieve doelen bijgewerkt</p>
      </div>
      <a class="knop hoofd" href="#/nieuw">+ Nieuw doel</a>
    </div>
    ${actief.length ? html`<div class="kaarten">${actief.map(doelKaart)}</div>` : html`<p class="leeg">Geen actieve doelen. Maak een nieuw doel aan of zet een doel weer op actief.</p>`}
    ${overigeLijst('Gehaald', doelen.filter((d) => d.status === 'gehaald'))}
    ${overigeLijst('Gepauzeerd', doelen.filter((d) => d.status === 'gepauzeerd'))}
  `);
}

// ---------- Doel toevoegen / bewerken ----------

function keuzes(naam, opties, gekozen) {
  return html`<select name="${naam}" id="${naam}">${Object.entries(opties).map(([waarde, tekst]) => html`<option value="${waarde}" ${waarde === gekozen ? ruw('selected') : ''}>${tekst}</option>`)}</select>`;
}

async function doelFormulier(id) {
  const { doelen } = await api.data();
  const doel = id ? doelen.find((d) => d.id === id) : null;
  if (id && !doel) return nietGevonden();
  const d = doel || { titel: '', omschrijving: '', gehaaldAls: '', belang: 'middel', leeruitkomst: 'geen', status: 'actief' };

  toon(html`
    <a class="terug" href="${doel ? `#/doel/${doel.id}` : '#/'}">← Terug</a>
    <h1>${doel ? 'Doel bewerken' : 'Nieuw doel'}</h1>
    <form class="formulier paneel" id="doel-form">
      <label for="titel">Titel</label>
      <input id="titel" name="titel" value="${d.titel}" required maxlength="200" autofocus>
      <label for="omschrijving">Korte omschrijving</label>
      <textarea id="omschrijving" name="omschrijving" rows="2">${d.omschrijving}</textarea>
      <label for="gehaaldAls">Gehaald als …</label>
      <textarea id="gehaaldAls" name="gehaaldAls" rows="2" placeholder="ik elke week …">${d.gehaaldAls}</textarea>
      <div class="rij">
        <div><label for="belang">Belang</label>${keuzes('belang', BELANG, d.belang)}</div>
        <div><label for="leeruitkomst">Leeruitkomst</label>${keuzes('leeruitkomst', LO_UITLEG, d.leeruitkomst)}</div>
        <div><label for="status">Status</label>${keuzes('status', STATUS, d.status)}</div>
      </div>
      <div class="knoppen">
        <button class="knop hoofd" type="submit">Opslaan</button>
        <a class="knop" href="${doel ? `#/doel/${doel.id}` : '#/'}">Annuleren</a>
        ${doel ? html`<button class="knop gevaar rechts" type="button" id="verwijder-doel">Doel verwijderen</button>` : ''}
      </div>
    </form>`);

  const form = document.getElementById('doel-form');
  bijWijziging(form);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const opgeslagen = doel ? await api.bewaarDoel(doel.id, formulierWaarden(form)) : await api.nieuwDoel(formulierWaarden(form));
      onopgeslagen = false;
      melding('Doel opgeslagen ✓');
      location.hash = `#/doel/${opgeslagen.id}`;
    } catch (fout) {
      melding(fout.message, true);
    }
  });
  document.getElementById('verwijder-doel')?.addEventListener('click', async () => {
    const n = doel.checkins.length;
    if (!confirm(`Weet je zeker dat je het doel "${doel.titel}"${n ? ` en alle ${n} check-ins` : ''} wilt verwijderen?`)) return;
    try {
      await api.verwijderDoel(doel.id);
      onopgeslagen = false;
      melding('Doel verwijderd');
      location.hash = '#/';
    } catch (fout) {
      melding(fout.message, true);
    }
  });
}

// ---------- Doelpagina met grafiek, check-in en tijdlijn ----------

function checkinFormulier(c, bewerken) {
  return html`
    <form class="formulier" id="checkin-form">
      <div class="rij">
        <div><label for="datum">Datum</label><input type="date" id="datum" name="datum" value="${c.datum}" required></div>
        <fieldset class="cijfers">
          <legend>Cijfer <small>(1 = ging slecht, 5 = ging heel goed)</small></legend>
          ${[1, 2, 3, 4, 5].map((i) => html`<label><input type="radio" name="cijfer" value="${i}" ${c.cijfer === i ? ruw('checked') : ''} required><span>${i}</span></label>`)}
        </fieldset>
      </div>
      <label for="watDeedIk">Wat deed ik?</label>
      <textarea id="watDeedIk" name="watDeedIk" rows="3">${c.watDeedIk}</textarea>
      <label for="watLeerdeIk">Wat leerde ik?</label>
      <textarea id="watLeerdeIk" name="watLeerdeIk" rows="2">${c.watLeerdeIk}</textarea>
      <div id="screenshot-zone"></div>
      <div class="knoppen">
        <button class="knop hoofd" type="submit">${bewerken ? 'Wijzigingen opslaan' : 'Check-in opslaan'}</button>
        ${bewerken ? html`<button class="knop" type="button" id="annuleer-checkin">Annuleren</button>` : ''}
      </div>
    </form>`;
}

function tijdlijnItem(c) {
  return html`
    <article class="checkin">
      <header>
        <strong>${kort(c.datum)}</strong>
        <span class="cijfer">${cijferBolletjes(c.cijfer)} ${c.cijfer}/5</span>
        <span class="acties">
          <button class="klein" data-bewerk="${c.id}">Bewerken</button>
          <button class="klein gevaar" data-verwijder="${c.id}">Verwijderen</button>
        </span>
      </header>
      ${c.watDeedIk ? html`<p><b>Wat deed ik:</b> ${c.watDeedIk}</p>` : ''}
      ${c.watLeerdeIk ? html`<p><b>Wat leerde ik:</b> ${c.watLeerdeIk}</p>` : ''}
      ${screenshotsHtml(c.screenshots)}
    </article>`;
}

async function doelPagina(id) {
  const { doelen } = await api.data();
  const doel = doelen.find((d) => d.id === id);
  if (!doel) return nietGevonden();
  const tijdlijn = nieuwsteEerst(doel.checkins);

  toon(html`
    <a class="terug" href="#/">← Overzicht</a>
    <div class="kop">
      <div>
        <div class="labels">${labels(doel)} <span class="label status-${doel.status}">${STATUS[doel.status]}</span></div>
        <h1>${doel.titel}</h1>
      </div>
      <div class="knoppen">
        <a class="knop" href="#/doel/${doel.id}/bewerken">Bewerken</a>
        <a class="knop" href="/api/export?doel=${doel.id}" download>Exporteer naar Word</a>
      </div>
    </div>
    ${doel.omschrijving ? html`<p class="omschrijving">${doel.omschrijving}</p>` : ''}
    <p class="gehaald-als"><b>Gehaald als</b> ${doel.gehaaldAls || '–'}</p>

    <section class="paneel">
      <h2>Voortgang</h2>
      <div class="grafiek" id="grafiek"></div>
    </section>

    <section class="paneel" id="checkin-paneel">
      <h2 id="checkin-titel">Nieuwe check-in</h2>
      <div id="checkin-houder"></div>
    </section>

    <section>
      <h2>Tijdlijn <small>(${aantal(tijdlijn.length, 'check-in', 'check-ins')})</small></h2>
      ${tijdlijn.length ? tijdlijn.map(tijdlijnItem) : html`<p class="leeg">Nog geen check-ins.</p>`}
    </section>`);

  const grafiek = document.getElementById('grafiek');
  const oplopend = [...tijdlijn].reverse();
  tekenGrafiek(grafiek, oplopend);
  let breedte = grafiek.clientWidth;
  const bijResize = () => {
    if (!document.body.contains(grafiek)) return window.removeEventListener('resize', bijResize);
    if (grafiek.clientWidth !== breedte) { breedte = grafiek.clientWidth; tekenGrafiek(grafiek, oplopend); }
  };
  window.addEventListener('resize', bijResize);

  function openFormulier(bestaande) {
    const c = bestaande || { datum: vandaag(), cijfer: null, watDeedIk: '', watLeerdeIk: '', screenshots: [] };
    document.getElementById('checkin-titel').textContent = bestaande ? `Check-in van ${kort(bestaande.datum)} bewerken` : 'Nieuwe check-in';
    const houder = document.getElementById('checkin-houder');
    houder.innerHTML = checkinFormulier(c, Boolean(bestaande)).tekst;
    const form = document.getElementById('checkin-form');
    const zone = maakScreenshotZone(document.getElementById('screenshot-zone'), { bestaande: c.screenshots, melding });
    bijWijziging(form);
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const knop = form.querySelector('button[type=submit]');
      knop.disabled = true;
      knop.textContent = 'Bezig met opslaan…';
      try {
        const invoer = { ...formulierWaarden(form), screenshots: await zone.bewaar() };
        if (bestaande) await api.bewaarCheckin(doel.id, bestaande.id, invoer);
        else await api.nieuweCheckin(doel.id, invoer);
        onopgeslagen = false;
        melding('Check-in opgeslagen ✓');
        doelPagina(doel.id);
      } catch (fout) {
        melding(fout.message, true);
        knop.disabled = false;
        knop.textContent = 'Opnieuw proberen';
      }
    });
    document.getElementById('annuleer-checkin')?.addEventListener('click', () => {
      onopgeslagen = false;
      openFormulier(null);
    });
    if (bestaande) document.getElementById('checkin-paneel').scrollIntoView({ behavior: 'smooth' });
  }
  openFormulier(null);

  app.querySelectorAll('[data-bewerk]').forEach((knop) => knop.addEventListener('click', () => {
    openFormulier(doel.checkins.find((c) => c.id === knop.dataset.bewerk));
  }));
  app.querySelectorAll('[data-verwijder]').forEach((knop) => knop.addEventListener('click', async () => {
    const c = doel.checkins.find((x) => x.id === knop.dataset.verwijder);
    if (!confirm(`Weet je zeker dat je de check-in van ${kort(c.datum)} wilt verwijderen?`)) return;
    try {
      await api.verwijderCheckin(doel.id, c.id);
      melding('Check-in verwijderd');
      doelPagina(doel.id);
    } catch (fout) {
      melding(fout.message, true);
    }
  }));
}

// ---------- Weekoverzicht ----------

async function weekoverzicht() {
  const { doelen } = await api.data();
  const alle = doelen.flatMap((d) => d.checkins.map((c) => ({ ...c, doel: d })));
  const huidige = weekBegin(vandaag());
  const datums = [...alle.map((c) => c.datum), ...doelen.map((d) => d.aangemaakt).filter(Boolean)];
  const eerste = weekBegin(datums.length ? datums.reduce((a, b) => (a < b ? a : b)) : vandaag());
  const laatste = weekBegin(alle.length ? alle.map((c) => c.datum).reduce((a, b) => (a > b ? a : b)) : vandaag());

  const weken = [];
  for (let maandag = laatste > huidige ? laatste : huidige; maandag >= eerste; maandag = telDagenOp(maandag, -7)) {
    const zondag = telDagenOp(maandag, 6);
    const checkins = nieuwsteEerst(alle.filter((c) => c.datum >= maandag && c.datum <= zondag));
    const metCheckin = new Set(checkins.map((c) => c.doel.id));
    const zonder = gesorteerd(doelen.filter((d) => d.status === 'actief' && beginVan(d) <= zondag && !metCheckin.has(d.id)));
    weken.push(html`
      <section class="paneel week">
        <h2>${weekLabel(maandag)} ${maandag === huidige ? html`<span class="label lo">deze week</span>` : ''}</h2>
        ${zonder.length ? html`
          <div class="zonder"><b>⚠ Geen check-in:</b> ${zonder.map((d) => html`<a class="label let-op-label" href="#/doel/${d.id}">${d.titel}</a>`)}</div>` : html`<p class="goed">✓ Alle actieve doelen hadden een check-in.</p>`}
        ${checkins.length ? checkins.map((c) => html`
          <article class="checkin">
            <header>
              <strong>${kort(c.datum)}</strong>
              <a href="#/doel/${c.doel.id}">${c.doel.titel}</a>
              <span class="cijfer">${cijferBolletjes(c.cijfer)} ${c.cijfer}/5</span>
            </header>
            ${c.watDeedIk ? html`<p><b>Wat deed ik:</b> ${c.watDeedIk}</p>` : ''}
            ${c.watLeerdeIk ? html`<p><b>Wat leerde ik:</b> ${c.watLeerdeIk}</p>` : ''}
            ${screenshotsHtml(c.screenshots)}
          </article>`) : html`<p class="leeg">Geen check-ins in deze week.</p>`}
      </section>`);
  }
  toon(html`<h1>Weekoverzicht</h1><p class="sub">Per week (maandag t/m zondag) je check-ins, en welke actieve doelen geen check-in hadden.</p>${weken}`);
}

// ---------- Export ----------

async function exportPagina() {
  const { doelen } = await api.data();
  const perLo = Object.keys(LO_UITLEG).map((lo) => {
    const lijst = doelen.filter((d) => d.leeruitkomst === lo);
    const checkins = lijst.reduce((n, d) => n + d.checkins.length, 0);
    return html`
      <li>
        <span><b>${LO_UITLEG[lo]}</b><br><small>${aantal(lijst.length, 'doel', 'doelen')}, ${aantal(checkins, 'check-in', 'check-ins')}</small></span>
        <a class="knop" href="/api/export?lo=${lo}" download>Download .docx</a>
      </li>`;
  });
  const perDoel = gesorteerd(doelen).map((d) => html`
    <li>
      <span><b>${d.titel}</b> ${labels(d)}<br><small>${aantal(d.checkins.length, 'check-in', 'check-ins')} · ${STATUS[d.status]}</small></span>
      <a class="knop" href="/api/export?doel=${d.id}" download>Download .docx</a>
    </li>`);
  toon(html`
    <h1>Export naar Word</h1>
    <p class="sub">Een Word-bestand met het doel, alle check-ins op datum (oudste eerst) en de screenshots erin. Handig als basis voor een bewijsstuk in je portfolio. Het bestand komt in je map Downloads.</p>
    <section class="paneel"><h2>Per leeruitkomst</h2><ul class="export-lijst">${perLo}</ul></section>
    <section class="paneel"><h2>Per doel</h2><ul class="export-lijst">${perDoel}</ul></section>`);
}

// ---------- Wisselen tussen schermen ----------

function nietGevonden() {
  toon(html`<h1>Niet gevonden</h1><p>Dit doel bestaat niet (meer).</p><p><a href="#/">← Naar het overzicht</a></p>`);
}

async function route() {
  if (negeerVolgende) {
    negeerVolgende = false;
    return;
  }
  if (onopgeslagen && !confirm('Je hebt iets ingevuld dat nog niet is opgeslagen. Toch weggaan?')) {
    negeerVolgende = true;
    history.back();
    return;
  }
  onopgeslagen = false;
  groot.hidden = true;
  const pad = location.hash.replace(/^#/, '') || '/';
  const delen = pad.split('/').filter(Boolean);
  const menu = delen[0] === 'week' ? 'week' : delen[0] === 'export' ? 'export' : 'overzicht';
  document.querySelectorAll('[data-nav]').forEach((a) => a.classList.toggle('actief', a.dataset.nav === menu));
  try {
    if (delen[0] === 'nieuw') await doelFormulier(null);
    else if (delen[0] === 'doel' && delen[2] === 'bewerken') await doelFormulier(delen[1]);
    else if (delen[0] === 'doel') await doelPagina(delen[1]);
    else if (delen[0] === 'week') await weekoverzicht();
    else if (delen[0] === 'export') await exportPagina();
    else await overzicht();
  } catch (fout) {
    toon(html`<h1>Er ging iets mis</h1><p class="fouttekst">${fout.message}</p>`);
  }
}

window.addEventListener('hashchange', route);
route();
