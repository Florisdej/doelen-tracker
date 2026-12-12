// Hulpjes voor de tests: een tijdelijke datamap die na afloop weer weg is.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export function tijdelijkeMap(t) {
  const map = fs.mkdtempSync(path.join(os.tmpdir(), 'doelen-test-'));
  t.after(() => fs.rmSync(map, { recursive: true, force: true }));
  return map;
}
