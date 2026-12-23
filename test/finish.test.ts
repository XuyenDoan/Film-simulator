import test from 'node:test'; import assert from 'node:assert/strict';
import { cameraName, readShot } from '../src/engine/files.ts'; import { captionOf, margins, noFinish, sanitizeFinish, stampOf } from '../src/engine/finish.ts'; import { z50 } from './exif.ts';
const shot = readShot(z50('2026:12:23 17:05:09'), 10)!;
test('shooting data of a Z50II reads as text and as a date stamp', () => {
  assert.deepEqual(shot, { camera: 'Nikon Z50II', taken: '2026-12-23 17:05:09', focal: 35, aperture: 1.7, seconds: 0.004, iso: 400 });
  assert.equal(captionOf(shot), 'Nikon Z50II · 35mm · f/1.7 · 1/250s · ISO 400'); assert.equal(stampOf(shot, '2001-01-01'), "'26 12 23"); assert.equal(stampOf(null, '2001-01-02'), "'01 01 02"); assert.equal(stampOf(null, ''), '');
  assert.equal(captionOf({ ...shot, seconds: 2, aperture: 0, iso: 0 }), 'Nikon Z50II · 35mm · 2s'); assert.equal(captionOf(null), '');
  for (const [a, b] of [['NIKON Z 6_2', 'Nikon Z6II'], ['NIKON D750', 'Nikon D750'], ['NIKON Z f', 'Nikon Zf'], ['X-T5', 'X-T5']]) assert.equal(cameraName(a), b);
});
test('damaged shooting data never throws', () => {
  const good = z50('2026:12:23 17:05:09'); let seed = 7; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff);
  for (let i = 0; i < 20000; i++) { const b = Uint8Array.from(good.subarray(0, i % 3 ? good.length : 10 + (rnd() % 398))); for (let k = 0; k < 4; k++) if (b.length > 12) b[12 + (rnd() % (b.length - 12))] = rnd() >> 8; readShot(b, 10); }
  assert.equal(readShot(new Uint8Array(4), 0), null);
});
test('frame sizes', () => {
  const f = { ...noFinish(), frame: 'film' as const }; assert.deepEqual(margins(3600, 2400, f, null), { l: 120, t: 550, r: 120, b: 550 }); assert.deepEqual(margins(2400, 3600, f, null), { l: 550, t: 120, r: 550, b: 120 });
  assert.deepEqual(margins(3000, 2000, { ...noFinish(), stamp: true }, shot), { l: 0, t: 0, r: 0, b: 0 }); assert.equal(margins(3000, 2000, { ...noFinish(), caption: true }, null).b, 0); assert.equal(margins(3000, 2000, { ...noFinish(), caption: true }, shot).b, 160);
  assert.deepEqual(sanitizeFinish({ frame: 'x', stamp: 1, caption: true }), { ...noFinish(), caption: true }); assert.deepEqual(sanitizeFinish(null), noFinish());
});
