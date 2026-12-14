// Veilig HTML maken: alle tekst wordt "ontsmet", zodat een < of & in je
// notitie gewoon als teken verschijnt.

class Ruw {
  constructor(tekst) { this.tekst = tekst; }
  toString() { return this.tekst; }
}

export const ruw = (tekst) => new Ruw(tekst);

function ontsmet(tekst) {
  return tekst.replace(/[&<>"']/g, (t) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[t]));
}

function waarde(v) {
  if (v instanceof Ruw) return v.tekst;
  if (Array.isArray(v)) return v.map(waarde).join('');
  if (v === null || v === undefined || v === false) return '';
  return ontsmet(String(v));
}

export function html(stukken, ...waarden) {
  return ruw(stukken.reduce((uit, stuk, i) => uit + stuk + (i < waarden.length ? waarde(waarden[i]) : ''), ''));
}
