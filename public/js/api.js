// Praat met de server (server.js).

async function vraag(methode, pad, body) {
  const opties = { method: methode, headers: {} };
  if (body instanceof Blob) {
    opties.body = body;
    opties.headers['Content-Type'] = body.type || 'application/octet-stream';
  } else if (body !== undefined) {
    opties.body = JSON.stringify(body);
    opties.headers['Content-Type'] = 'application/json';
  }
  let res;
  try {
    res = await fetch(pad, opties);
  } catch {
    throw new Error('De app is niet bereikbaar. Draait het Terminal-venster van Doelen nog?');
  }
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.fout || `Er ging iets mis (${res.status}).`);
  return json;
}

export const api = {
  data: () => vraag('GET', '/api/data'),
  nieuwDoel: (doel) => vraag('POST', '/api/doelen', doel),
  bewaarDoel: (id, doel) => vraag('PUT', `/api/doelen/${id}`, doel),
  verwijderDoel: (id) => vraag('DELETE', `/api/doelen/${id}`),
  nieuweCheckin: (doelId, c) => vraag('POST', `/api/doelen/${doelId}/checkins`, c),
  bewaarCheckin: (doelId, id, c) => vraag('PUT', `/api/doelen/${doelId}/checkins/${id}`, c),
  verwijderCheckin: (doelId, id) => vraag('DELETE', `/api/doelen/${doelId}/checkins/${id}`),
  uploadScreenshot: (blob) => vraag('POST', '/api/screenshots', blob),
};
