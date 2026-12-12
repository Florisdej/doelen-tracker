// Hulpjes voor de tests: een tijdelijke datamap die na afloop weer weg is.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export function tijdelijkeMap(t) {
  const map = fs.mkdtempSync(path.join(os.tmpdir(), 'doelen-test-'));
  t.after(() => fs.rmSync(map, { recursive: true, force: true }));
  return map;
}

// Een echt (piepklein) PNG-plaatje van breedte x hoogte, in één kleur.
import zlib from 'node:zlib';

const CRC_TABEL = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABEL[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function blok(type, data) {
  const lengte = Buffer.alloc(4);
  lengte.writeUInt32BE(data.length);
  const typeEnData = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(typeEnData));
  return Buffer.concat([lengte, typeEnData, crc]);
}
export function maakPng(breedte, hoogte, [r, g, b] = [40, 120, 200]) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(breedte, 0);
  ihdr.writeUInt32BE(hoogte, 4);
  ihdr[8] = 8; // bitdiepte
  ihdr[9] = 2; // RGB
  const rij = Buffer.concat([Buffer.from([0]), Buffer.from(Array.from({ length: breedte }, () => [r, g, b]).flat())]);
  const ruw = Buffer.concat(Array.from({ length: hoogte }, () => rij));
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    blok('IHDR', ihdr),
    blok('IDAT', zlib.deflateSync(ruw)),
    blok('IEND', Buffer.alloc(0)),
  ]);
}

// Pakt een zip-bestand (zoals .docx) uit naar { bestandsnaam: Buffer }.
export function pakZipUit(zip) {
  const eind = zip.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  const aantal = zip.readUInt16LE(eind + 10);
  let p = zip.readUInt32LE(eind + 16);
  const bestanden = {};
  for (let i = 0; i < aantal; i++) {
    const methode = zip.readUInt16LE(p + 10);
    const grootte = zip.readUInt32LE(p + 20);
    const naamLengte = zip.readUInt16LE(p + 28);
    const extraLengte = zip.readUInt16LE(p + 30);
    const commentaarLengte = zip.readUInt16LE(p + 32);
    const lokaal = zip.readUInt32LE(p + 42);
    const naam = zip.toString('utf8', p + 46, p + 46 + naamLengte);
    const start = lokaal + 30 + zip.readUInt16LE(lokaal + 26) + zip.readUInt16LE(lokaal + 28);
    const ruw = zip.subarray(start, start + grootte);
    bestanden[naam] = methode === 8 ? zlib.inflateRawSync(ruw) : Buffer.from(ruw);
    p += 46 + naamLengte + extraLengte + commentaarLengte;
  }
  return bestanden;
}
