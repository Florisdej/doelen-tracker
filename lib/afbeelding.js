// Leest het soort plaatje (png/jpg/gif) en de afmetingen uit de eerste
// bytes van een bestand. Nodig om screenshots goed in Word te zetten.

export function soortVan(buf) {
  if (buf.length >= 8 && buf.readUInt32BE(0) === 0x89504e47) return 'png';
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.length >= 6 && buf.toString('ascii', 0, 4) === 'GIF8') return 'gif';
  return null;
}

export function afmetingen(buf) {
  const soort = soortVan(buf);
  if (soort === 'png') return { soort, breedte: buf.readUInt32BE(16), hoogte: buf.readUInt32BE(20) };
  if (soort === 'gif') return { soort, breedte: buf.readUInt16LE(6), hoogte: buf.readUInt16LE(8) };
  if (soort === 'jpg') {
    let i = 2;
    while (i + 9 < buf.length) {
      if (buf[i] !== 0xff) { i++; continue; }
      const marker = buf[i + 1];
      if (marker === 0xff) { i++; continue; }
      const lengte = buf.readUInt16BE(i + 2);
      // SOF-markers bevatten de afmetingen (C0-CF, behalve C4, C8 en CC)
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
        return { soort, hoogte: buf.readUInt16BE(i + 5), breedte: buf.readUInt16BE(i + 7) };
      }
      i += 2 + lengte;
    }
  }
  return null;
}
