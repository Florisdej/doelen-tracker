// Het vak voor screenshots bij een check-in: plakken (Cmd+V), slepen of kiezen.
// Nieuwe plaatjes worden pas naar de server gestuurd als je de check-in opslaat.

import { api } from './api.js';

const TOEGESTAAN = ['image/png', 'image/jpeg', 'image/gif'];
let actieveZone = null;

// Cmd+V ergens op de pagina: plaatje gaat naar het open check-in-formulier.
document.addEventListener('paste', (e) => {
  if (!actieveZone || !document.body.contains(actieveZone.element)) return;
  const bestanden = [...(e.clipboardData?.items || [])]
    .filter((i) => i.kind === 'file' && i.type.startsWith('image/'))
    .map((i) => i.getAsFile());
  if (bestanden.length) {
    e.preventDefault();
    actieveZone.voegToe(bestanden);
  }
});

export function maakScreenshotZone(element, { bestaande = [], melding }) {
  const items = bestaande.map((bestand) => ({ bestand }));

  element.innerHTML = `
    <div class="zone" tabindex="0">
      <p><strong>Screenshots:</strong> plak met <kbd>⌘</kbd> <kbd>V</kbd>, sleep ze hierheen, of
        <label class="link">kies bestanden<input type="file" accept="image/png,image/jpeg,image/gif" multiple hidden></label></p>
      <div class="voorbeelden"></div>
    </div>`;
  const zone = element.querySelector('.zone');
  const voorbeelden = element.querySelector('.voorbeelden');

  function teken() {
    voorbeelden.innerHTML = '';
    items.forEach((item, i) => {
      const div = document.createElement('div');
      div.className = 'voorbeeld';
      const img = document.createElement('img');
      img.src = item.url || `/screenshots/${item.bestand}`;
      img.alt = 'Screenshot';
      img.dataset.groot = img.src;
      const weg = document.createElement('button');
      weg.type = 'button';
      weg.className = 'weg';
      weg.title = 'Screenshot weghalen';
      weg.textContent = '×';
      weg.addEventListener('click', () => {
        if (item.url) URL.revokeObjectURL(item.url);
        items.splice(i, 1);
        teken();
      });
      div.append(img, weg);
      voorbeelden.append(div);
    });
  }

  function voegToe(bestanden) {
    for (const b of bestanden) {
      if (!TOEGESTAAN.includes(b.type)) {
        melding(`"${b.name || 'bestand'}" kan niet: alleen PNG, JPG of GIF.`, true);
        continue;
      }
      items.push({ blob: b, url: URL.createObjectURL(b) });
    }
    teken();
  }

  zone.addEventListener('dragover', (e) => { e.preventDefault(); zone.classList.add('erboven'); });
  zone.addEventListener('dragleave', () => zone.classList.remove('erboven'));
  zone.addEventListener('drop', (e) => {
    e.preventDefault();
    zone.classList.remove('erboven');
    voegToe([...e.dataTransfer.files]);
  });
  element.querySelector('input[type=file]').addEventListener('change', (e) => {
    voegToe([...e.target.files]);
    e.target.value = '';
  });

  // Stuurt nieuwe plaatjes naar de server en geeft alle bestandsnamen terug.
  async function bewaar() {
    const namen = [];
    for (const item of items) {
      if (!item.bestand) {
        item.bestand = (await api.uploadScreenshot(item.blob)).bestand;
        URL.revokeObjectURL(item.url);
        delete item.url;
        delete item.blob;
      }
      namen.push(item.bestand);
    }
    return namen;
  }

  const zoneObject = { element, voegToe, bewaar, heeftNieuwe: () => items.some((i) => !i.bestand) };
  actieveZone = zoneObject;
  teken();
  return zoneObject;
}
