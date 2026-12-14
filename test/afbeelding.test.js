import { test } from 'node:test';
import assert from 'node:assert/strict';
import { afmetingen, soortVan } from '../lib/afbeelding.js';
import { maakPng } from './hulp.js';

test('afmetingen van een PNG', () => {
  assert.deepEqual(afmetingen(maakPng(30, 20)), { soort: 'png', breedte: 30, hoogte: 20 });
});

test('afmetingen van een JPG', () => {
  // begin van een JPEG: SOI, een APP0-blok en een SOF0-blok met 480 x 640
  const jpg = Buffer.from([
    0xff, 0xd8, 0xff, 0xe0, 0x00, 0x04, 0x00, 0x00,
    0xff, 0xc0, 0x00, 0x11, 0x08, 0x02, 0x80, 0x01, 0xe0, 0x03, 0, 0, 0, 0, 0, 0, 0, 0, 0,
  ]);
  assert.deepEqual(afmetingen(jpg), { soort: 'jpg', breedte: 480, hoogte: 640 });
});

test('onbekende bestanden worden herkend als "geen plaatje"', () => {
  assert.equal(soortVan(Buffer.from('dit is tekst')), null);
  assert.equal(afmetingen(Buffer.from('dit is tekst')), null);
});
