import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { deltaE2000, labToSrgb, oklabToSrgb, srgbToLab, srgbToOklab, type RGB } from '../src/engine/color.ts';
import { FILMS, filmFn, filmById } from '../src/engine/film.ts';
import { bake, parseCube, sample, writeCube } from '../src/engine/lut.ts';
import { applyGain, bakeFull, colourFn, fullFn, gains, neutral, sanitize, toneFn, withGrain, type Look } from '../src/engine/look.ts';
import { embeddedJpegs, insertExif, readExif, readShot } from '../src/engine/files.ts';
import { cleanExif, finishJpeg, hasPlace, hasProfile, pictureSize, srgbProfile } from '../src/engine/exif.ts';
import { exifApp1 } from './exif.ts';

const grid = (n: number) => { const o: RGB[] = []; for (let b = 0; b < n; b++) for (let g = 0; g < n; g++) for (let r = 0; r < n; r++) o.push([r / (n - 1), g / (n - 1), b / (n - 1)]); return o; };
const look = (o: Partial<Look>): Look => ({ ...neutral(), ...o });
const near = (a: RGB, b: RGB, e: number, m = '') => a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) <= e, `${m} ${a} vs ${b}`));
const stats = (d: number[]) => { d.sort((a, b) => a - b); return { mean: d.reduce((a, b) => a + b, 0) / d.length, p95: d[Math.floor(d.length * 0.95)], max: d[d.length - 1] }; };

test('colour spaces round-trip', () => { for (const c of grid(7)) { near(labToSrgb(srgbToLab(c)), c, 1e-3, 'lab'); near(oklabToSrgb(srgbToOklab(c)), c, 2e-3, 'oklab'); } });
test('CIEDE2000 matches published pairs (Sharma et al.)', () => {
  const p: [RGB, RGB, number][] = [[[50, 2.6772, -79.7751], [50, 0, -82.7485], 2.0425], [[50, 2.5, 0], [73, 25, -18], 27.1492], [[50, 2.5, 0], [50, 0, -2.5], 4.3065], [[2.0776, 0.0795, -1.135], [0.9033, -0.0636, -0.5514], 0.9082], [[60.2574, -34.0099, 36.2677], [60.4626, -34.1751, 39.4387], 1.2644]];
  for (const [a, b, d] of p) assert.ok(Math.abs(deltaE2000(a, b) - d) < 1e-3, `${deltaE2000(a, b)} vs ${d}`);
});
test('film maths reproduces darktable\'s own HaldCLUT exports', () => {
  // The exports were made from revision a93c580a or, for some films, from another one we do not have; the app ships the
  // author's newest curves. So this checks the maths: most films must match to rounding, with both spline types.
  const read = (f: string) => fs.readFileSync(new URL(f, import.meta.url)), names: string[] = JSON.parse(String(read('./hald.json'))), bin = read('./hald.bin'), old = JSON.parse(String(read('./styles-a93c580a.json'))), g = grid(12);
  const rows = names.map((id, k) => {
    const f = filmById(id)!, fn = filmFn(f.grey ? f : { ...f, ...old[id], id: id + '@old' }), o = k * 12 ** 3 * 3;
    return { bw: !!f.grey, spline: old[id]?.spline, ...stats(g.map((c, i) => deltaE2000(srgbToLab(fn(c)), srgbToLab([bin[o + 3 * i] / 255, bin[o + 3 * i + 1] / 255, bin[o + 3 * i + 2] / 255])))) };
  });
  const bw = rows.filter((r) => r.bw), exact = rows.filter((r) => !r.bw && r.mean < 0.15);
  console.log(`B&W: ${bw.length} films, worst mean dE ${Math.max(...bw.map((r) => r.mean)).toFixed(2)}; colour: ${exact.length} of ${rows.length - bw.length} match to rounding`);
  assert.equal(bw.length, 12); for (const r of bw) assert.ok(r.mean < 0.6, String(r.mean));
  assert.ok(exact.length >= 19); assert.ok(exact.some((r) => r.spline === 0) && exact.some((r) => r.spline === 2));
});
test('every film: finite, in range, neutral look untouched', () => {
  assert.equal(FILMS.length, 53); assert.equal(new Set(FILMS.map((f) => f.id)).size, 53);
  for (const f of FILMS) { assert.ok(f.iso >= 25 && f.iso <= 3200, f.id); for (const c of grid(6)) for (const v of fullFn(look({ film: f.id }))(c)) assert.ok(v >= 0 && v <= 1, f.id); }
  for (const c of grid(9)) near(fullFn(neutral())(c), c, 1e-6);
});
test('strength 0 is the photo, 50 is halfway', () => {
  const full = colourFn(look({ film: 'fuji-velvia-50' })), half = colourFn(look({ film: 'fuji-velvia-50', strength: 50 })), off = fullFn(look({ film: 'kodak-gold-200', strength: 0 }));
  for (const c of grid(5)) { near(off(c), c, 1e-6); near(half(c), full(c).map((v, i) => (v + c[i]) / 2) as RGB, 1e-6); }
});
test('sliders at any extreme keep the tone curve rising', () => {
  for (const contrast of [-100, 0, 100]) for (const shadows of [-100, 100]) for (const highlights of [-100, 100]) for (const fade of [0, 100]) {
    const t = toneFn(look({ contrast, shadows, highlights, fade, white: fade })); let p = -1;
    for (let i = 0; i <= 512; i++) { const v = t(i / 512); assert.ok(v >= p - 1e-9 && v >= 0 && v <= 1, `${contrast} ${shadows} ${highlights} ${fade} @${i}`); p = v; }
  }
  for (const g of [0.2, 1, 4]) { assert.equal(applyGain(0, g), 0); assert.ok(applyGain(1, g) <= 1); }
});
test('white balance: warm raises red, lowers blue, holds brightness', () => {
  const [r, g, b] = gains(look({ temp: 60 })); assert.ok(r > g && g > b); assert.ok(Math.abs(0.2126 * r + 0.7152 * g + 0.0722 * b - 1) < 1e-9);
  const w = gains(look({ film: 'kodak-gold-200' })); assert.ok(w[0] > w[2]); near(gains(look({ film: 'kodak-gold-200', filmWb: false })), [1, 1, 1], 1e-9);
});
test('mixer moves only its own colours and never greys', () => {
  const l = neutral(); l.mixer[5] = [0, -100, 0]; const fn = colourFn(l);
  near(fn([0.5, 0.5, 0.5]), [0.5, 0.5, 0.5], 2e-3); near(fn([0.85, 0.35, 0.2]), [0.85, 0.35, 0.2], 3e-3);
  const b = fn([0.2, 0.4, 0.9]), s = (c: RGB) => Math.max(...c) - Math.min(...c); assert.ok(s(b) < 0.25, String(b));
});
test('33-point .cube carries the look; round-trips through text', () => {
  const l = look({ film: 'kodak-portra-400', contrast: 20, temp: 15, exposure: 30 }), fn = fullFn(l), cube = parseCube(writeCube(bakeFull(l, 33), 'Thu "nghiem"'));
  assert.equal(cube.title, 'Thu nghiem'); let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const s = stats(Array.from({ length: 4000 }, () => { const c: RGB = [rnd(), rnd(), rnd()]; return deltaE2000(srgbToLab(fn(c)), srgbToLab(sample(cube, c))); }));
  console.log('33-point cube vs exact look:', s); assert.ok(s.mean < 0.5 && s.p95 < 1.5);
});
test('.cube reader: domain, bad files', () => {
  const id = writeCube(bake(2, (c) => c), 'x'); near(sample(parseCube(id.replace('DOMAIN_MAX 1 1 1', 'DOMAIN_MAX 2 2 2')), [1, 0.5, 0]), [0.5, 0.25, 0], 1e-6);
  for (const bad of ['', 'LUT_1D_SIZE 2\n0 0 0\n1 1 1', 'LUT_3D_SIZE 2\n0 0 0', id.replace('1.000000', 'nan'), 'LUT_3D_SIZE 999']) assert.throws(() => parseCube(bad), Error);
});
test('look files are sanitised', () => {
  const l = sanitize({ film: 'kodak-gold-200', strength: 9999, contrast: 'x', temp: NaN, mixer: [[1, 2]], junk: 1 });
  assert.equal(l.strength, 100); assert.equal(l.contrast, 0); assert.equal(l.temp, 0); assert.deepEqual(l.mixer[0], [1, 2, 0]); assert.equal(l.mixer.length, 8); assert.ok(!('junk' in l));
  for (const x of [null, 3, [], 'a']) assert.deepEqual(sanitize(x), neutral());
});
test('grain choice: follows the film, softer, off or own; older look files are understood', () => {
  const at = (film: string, mode: 'film' | 'soft' | 'off' | 'own') => withGrain({ ...neutral(), film, grain: 77 }, mode).grain, d = filmById('kodak-tri-x-400')!.grain;
  assert.deepEqual([at('kodak-tri-x-400', 'film'), at('kodak-tri-x-400', 'off'), at('kodak-tri-x-400', 'own')], [d, 0, 77]); assert.ok(at('kodak-tri-x-400', 'soft') > 0 && at('kodak-tri-x-400', 'soft') < d / 2);
  const old = (grain: number) => sanitize({ film: 'kodak-tri-x-400', grain }); assert.deepEqual([old(d).grainMode, old(0).grainMode, old(5).grainMode, old(5).grain], ['film', 'off', 'own', 5]); assert.equal(sanitize({ grainMode: 'x' }).grainMode, 'film'); assert.equal(sanitize({ film: 'kodak-tri-x-400', grainMode: 'off', grain: 50 }).grain, 0);
});
test('EXIF and RAW preview handling', () => {
  // little-endian TIFF: orientation 6 and a link to a thumbnail IFD
  const tiff = Buffer.alloc(26); tiff.write('II'); tiff.writeUInt16LE(42, 2); tiff.writeUInt32LE(8, 4); tiff.writeUInt16LE(1, 8); tiff.writeUInt16LE(0x112, 10); tiff.writeUInt16LE(3, 12); tiff.writeUInt32LE(1, 14); tiff.writeUInt16LE(6, 18); tiff.writeUInt32LE(99, 22);
  const app1 = Buffer.concat([Buffer.from([0xff, 0xe1, 0, 34]), Buffer.from('Exif\0\0'), tiff]), jpg = Uint8Array.from([0xff, 0xd8, 0xff, 0xdb, 0, 3, 1, 0xff, 0xda, 0, 2, 0xff, 0xd9]);
  const got = readExif(insertExif(jpg, app1)); assert.deepEqual(Buffer.from(got!), app1); assert.equal(readExif(jpg), null);
const c = Buffer.from(cleanExif(got!)!); assert.equal(c.readUInt16LE(28), 1);
  // RAW: IFD0 (orientation 8) -> SubIFD with a JPEG
  const big = Buffer.concat([Buffer.from(jpg), Buffer.alloc(200)]), raw = Buffer.alloc(100 + big.length); raw.write('II'); raw.writeUInt16LE(42, 2); raw.writeUInt32LE(8, 4);
  const tag = (p: number, t: number, type: number, v: number) => { raw.writeUInt16LE(t, p); raw.writeUInt16LE(type, p + 2); raw.writeUInt32LE(1, p + 4); raw.writeUInt32LE(v, p + 8); };
  raw.writeUInt16LE(2, 8); tag(10, 0x112, 3, 8); tag(22, 0x14a, 4, 40); raw.writeUInt16LE(2, 40); tag(42, 0x201, 4, 100); tag(54, 0x202, 4, big.length); big.copy(raw, 100);
  const j = embeddedJpegs(raw); assert.equal(j.length, 1); assert.equal(j[0].length, big.length + 36); assert.equal(readExif(j[0])![29], 8);
  assert.deepEqual(embeddedJpegs(Buffer.from('not a raw file at all')), []);
});

test('saved metadata: camera data stays; place, thumbnail and maker note are gone from the bytes', () => {
  // A Nikon-like block with, added to it: GPS, a maker note and a thumbnail of the uncropped photo.
  const base = exifApp1({ model: 'NIKON Z50_2', taken: '2026:05:01 10:00:00', iso: 400, f: [17, 10], t: [10, 2500], mm: [350, 10] }), b = Buffer.concat([base, Buffer.alloc(300)]), t = 10; b[2] = (b.length - 2) >> 8; b[3] = (b.length - 2) & 255;
  const at = base.length - t, put = (o: number, k: number, type: number, n: number, v: number) => { b.writeUInt16LE(k, t + o); b.writeUInt16LE(type, t + o + 2); b.writeUInt32LE(n, t + o + 4); b.writeUInt32LE(v, t + o + 8); };
  // main directory moved to the end so that it can grow: model, orientation 6, exif, gps; then the thumbnail's directory
  const model = b.readUInt32LE(t + 18); b.writeUInt32LE(at, t + 4); b.writeUInt16LE(4, t + at); put(at + 2, 0x110, 2, 12, model); put(at + 14, 0x112, 3, 1, 6); put(at + 26, 0x8769, 4, 1, 60); put(at + 38, 0x8825, 4, 1, at + 60); b.writeUInt32LE(at + 100, t + at + 50);
  b.writeUInt16LE(2, t + at + 60); put(at + 62, 1, 2, 2, 0x4e); put(at + 74, 2, 5, 3, at + 180); b.write('GPSPLACE-GPSPLACE-GPSPL!', t + at + 180); b.writeUInt16LE(1, t + at + 100); put(at + 102, 0x201, 4, 1, at + 210); b.write('THUMBNAIL-OF-THE-WHOLE-PHOTO', t + at + 210);
  b.writeUInt16LE(6, t + 60); put(122, 0x927c, 7, 20, at + 250); b.write('MAKERNOTE-SECRET-GPS', t + at + 250);
  assert.ok(hasPlace(b)); const bare = Buffer.from(cleanExif(b)!), kept = Buffer.from(cleanExif(b, true)!);
  for (const s of ['GPSPLACE', 'THUMBNAIL', 'MAKERNOTE']) assert.ok(!bare.includes(s), s); assert.ok(!hasPlace(bare)); assert.ok(kept.includes('GPSPLACE') && hasPlace(kept) && !kept.includes('THUMBNAIL') && !kept.includes('MAKERNOTE'));
  assert.deepEqual(readShot(bare, 10), readShot(b, 10)); assert.ok(readShot(bare, 10)); assert.deepEqual(Buffer.from(cleanExif(bare)!), bare); for (const bad of [new Uint8Array(4), b.subarray(0, 30), new Uint8Array(60)]) assert.doesNotThrow(() => cleanExif(bad));
  // noise in the block may lose data but never crash
  let seed = 3; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 3000; i++) { const x = Uint8Array.from(b); for (let k = 0; k < 6; k++) x[10 + Math.floor(rnd() * (x.length - 10))] = Math.floor(rnd() * 256); cleanExif(x, true); readShot(x, 10); }
});
test('a saved JPEG carries a colour profile once; sizes are read before decoding', () => {
  const jpg = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0, 4, 1, 1, 0xff, 0xc0, 0, 11, 8, 0, 9, 0, 16, 1, 1, 0x11, 0, 0xff, 0xda, 0, 2, 0xff, 0xd9]), app1 = cleanExif(exifApp1({ model: 'X', taken: '2026:05:01 10:00:00', iso: 1, f: [1, 1], t: [1, 1], mm: [1, 1] }));
  const a = finishJpeg(jpg, null), b = finishJpeg(jpg, app1); assert.ok(hasProfile(a) && hasProfile(b) && !hasProfile(jpg)); assert.equal(finishJpeg(a, null).length, a.length); assert.equal(b[3], 0xe1); assert.equal(a[3], 0xe0);
  const icc = Buffer.from(srgbProfile()); assert.equal(icc.readUInt32BE(0), icc.length); assert.equal(icc.toString('latin1', 36, 40), 'acsp'); assert.deepEqual(pictureSize(b), [16, 9]); assert.equal(pictureSize(new Uint8Array(9)), null);
});
