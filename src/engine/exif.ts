/** Metadata of the saved file. It is rebuilt from a list of allowed tags, never copied whole: the old block may hold a thumbnail of the photo before cropping, the place it was taken, or a maker note with either. */

const u16 = (d: DataView, o: number, le: boolean) => d.getUint16(o, le);
const SIZE = [0, 1, 1, 2, 4, 8, 1, 1, 2, 4, 8, 4, 8]; // bytes per value, by TIFF type
const MAIN = new Set([0x010f, 0x0110, 0x011a, 0x011b, 0x0128, 0x0132, 0x013b, 0x8298]); // maker, model, resolution, date, and the author's own credit lines
const EXIF = new Set([0x829a, 0x829d, 0x8822, 0x8827, 0x8830, 0x9000, 0x9003, 0x9004, 0x9010, 0x9011, 0x9012, 0x9201, 0x9202, 0x9203, 0x9204, 0x9205, 0x9207, 0x9208, 0x9209, 0x920a, 0x9290, 0x9291, 0x9292, 0xa402, 0xa403, 0xa404, 0xa405, 0xa406, 0xa432, 0xa433, 0xa434]);
const ORIENTATION = 0x0112, EXIF_IFD = 0x8769, GPS_IFD = 0x8825, COLOUR_SPACE = 0xa001, LIMIT = 4096;

interface Tag { tag: number; type: number; count: number; data: Uint8Array }
/** The entries of the directory at `at`; offsets count from `t`. Anything that points outside the block is skipped. */
function readIfd(b: Uint8Array, d: DataView, t: number, at: number, le: boolean): Tag[] {
  const out: Tag[] = []; if (at < t + 8 || at + 2 > b.length) return out;
  const n = u16(d, at, le); if (at + 2 + n * 12 > b.length) return out;
  for (let i = 0; i < n; i++) {
    const e = at + 2 + i * 12, type = u16(d, e + 2, le), count = d.getUint32(e + 4, le), size = (SIZE[type] ?? 0) * count;
    if (!size || size > LIMIT) continue; const p = size > 4 ? t + d.getUint32(e + 8, le) : e + 8;
    if (p + size <= b.length) out.push({ tag: u16(d, e, le), type, count, data: Uint8Array.from(b.subarray(p, p + size)) });
  }
  return out;
}
const pointer = (tags: Tag[], tag: number, le: boolean) => { const p = tags.find((q) => q.tag === tag); return p && p.data.length === 4 ? new DataView(p.data.buffer).getUint32(0, le) : 0; };

function parts(app1: Uint8Array) {
  const t = 10, d = new DataView(app1.buffer, app1.byteOffset, app1.byteLength); if (app1.length < t + 14) return null;
  const le = app1[t] === 0x49; if (u16(d, t + 2, le) !== 42) return null;
  const main = readIfd(app1, d, t, t + d.getUint32(t + 4, le), le), sub = (tag: number) => { const p = pointer(main, tag, le); return p ? readIfd(app1, d, t, t + p, le) : []; };
  return { le, main, exif: sub(EXIF_IFD), gps: sub(GPS_IFD) };
}
/** Does the photo say where it was taken? */
export const hasPlace = (app1: Uint8Array | null) => !!app1 && !!parts(app1)?.gps.some((g) => g.tag >= 1 && g.tag <= 4);

/** A fresh EXIF segment (marker included) for the edited picture: upright, sRGB, no thumbnail. `place`: keep the GPS position. */
export function cleanExif(app1: Uint8Array, place = false): Uint8Array | null {
  const src = parts(app1); if (!src) return null; const { le } = src;
  const num = (tag: number, type: 3 | 4, v: number): Tag => { const data = new Uint8Array(type === 3 ? 2 : 4), d = new DataView(data.buffer); if (type === 3) d.setUint16(0, v, le); else d.setUint32(0, v, le); return { tag, type, count: 1, data }; };
  const main = src.main.filter((g) => MAIN.has(g.tag)), exif = src.exif.filter((g) => EXIF.has(g.tag)), gps = place ? src.gps : [];
  main.push(num(ORIENTATION, 3, 1)); if (exif.length) { exif.push(num(COLOUR_SPACE, 3, 1)); main.push(num(EXIF_IFD, 4, 0)); } if (gps.length) main.push(num(GPS_IFD, 4, 0));
  const dirs = [main, exif, gps].filter((q) => q.length), heavy = (g: Tag) => (g.data.length > 4 ? g.data.length + (g.data.length & 1) : 0), size = (q: Tag[]) => 6 + q.length * 12 + q.reduce((s, g) => s + heavy(g), 0);
  const at = new Map<Tag[], number>(); let end = 8; for (const q of dirs) { q.sort((a, b) => a.tag - b.tag); at.set(q, end); end += size(q); }
  if (end + 8 > 0xffff) return null;
  for (const [tag, q] of [[EXIF_IFD, exif], [GPS_IFD, gps]] as const) { const p = main.find((g) => g.tag === tag); if (p) new DataView(p.data.buffer).setUint32(0, at.get(q)!, le); }
  const out = new Uint8Array(10 + end), d = new DataView(out.buffer), t = 10;
  out.set([0xff, 0xe1, (end + 8) >> 8, (end + 8) & 255, 0x45, 0x78, 0x69, 0x66, 0, 0]); out.set(le ? [0x49, 0x49] : [0x4d, 0x4d], t); d.setUint16(t + 2, 42, le); d.setUint32(t + 4, 8, le);
  for (const q of dirs) {
    const o = t + at.get(q)!; let far = at.get(q)! + 6 + q.length * 12; d.setUint16(o, q.length, le);
    q.forEach((g, i) => { const e = o + 2 + i * 12; d.setUint16(e, g.tag, le); d.setUint16(e + 2, g.type, le); d.setUint32(e + 4, g.count, le); if (g.data.length > 4) { d.setUint32(e + 8, far, le); out.set(g.data, t + far); far += heavy(g); } else out.set(g.data, e + 8); });
  }
  return out;
}

/** Walk the segments of a JPEG up to the picture data. */
function* segments(jpeg: Uint8Array): Generator<{ m: number; p: number; len: number }> {
  if (jpeg[0] !== 0xff || jpeg[1] !== 0xd8) return;
  for (let p = 2; p + 4 < jpeg.length && jpeg[p] === 0xff; ) { const m = jpeg[p + 1], len = (jpeg[p + 2] << 8) | jpeg[p + 3]; if (len < 2) return; yield { m, p, len }; if (m === 0xda) return; p += 2 + len; }
}
export const hasProfile = (jpeg: Uint8Array) => { for (const s of segments(jpeg)) if (s.m === 0xe2 && String.fromCharCode(...jpeg.subarray(s.p + 4, s.p + 15)) === 'ICC_PROFILE') return true; return false; };

/** Width and height from the head of a JPEG, PNG or WebP, before anything is decoded; null when unknown. */
export function pictureSize(b: Uint8Array): [number, number] | null {
  const d = new DataView(b.buffer, b.byteOffset, b.byteLength), text = (o: number, n: number) => String.fromCharCode(...b.subarray(o, o + n));
  for (const s of segments(b)) if (s.m >= 0xc0 && s.m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(s.m) && s.p + 9 <= b.length) return [d.getUint16(s.p + 7), d.getUint16(s.p + 5)];
  if (b.length > 24 && text(1, 3) === 'PNG') return [d.getUint32(16), d.getUint32(20)];
  if (b.length > 30 && text(0, 4) === 'RIFF' && text(8, 4) === 'WEBP') {
    const k = text(12, 4); if (k === 'VP8X') return [1 + (b[24] | (b[25] << 8) | (b[26] << 16)), 1 + (b[27] | (b[28] << 8) | (b[29] << 16))];
    if (k === 'VP8 ') return [d.getUint16(26, true) & 0x3fff, d.getUint16(28, true) & 0x3fff]; if (k === 'VP8L') { const v = d.getUint32(21, true); return [1 + (v & 0x3fff), 1 + ((v >>> 14) & 0x3fff)]; }
  }
  return null;
}

/** A small sRGB ICC profile (version 4, parametric curve), for browsers that save a JPEG without one. */
export function srgbProfile(): Uint8Array {
  const enc = (s: string) => [...s].map((c) => c.charCodeAt(0)), be = (v: number) => [(v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255], fix = (v: number) => be(Math.round(v * 65536) >>> 0);
  const xyz = (...v: number[]) => [...enc('XYZ '), 0, 0, 0, 0, ...v.flatMap(fix)], text = (s: string) => [...enc('mluc'), 0, 0, 0, 0, ...be(1), ...be(12), ...enc('enUS'), ...be(s.length * 2), ...be(28), ...[...s].flatMap((c) => [0, c.charCodeAt(0)])];
  const curve = [...enc('para'), 0, 0, 0, 0, 0, 3, 0, 0, ...[2.4, 1 / 1.055, 0.055 / 1.055, 1 / 12.92, 0.04045].flatMap(fix)];
  const adapt = [...enc('sf32'), 0, 0, 0, 0, ...[1.047882, 0.022919, -0.050201, 0.029587, 0.990479, -0.017059, -0.009232, 0.015076, 0.751678].flatMap(fix)];
  const tags: [string, number[]][] = [['desc', text('sRGB')], ['cprt', text('CC0')], ['wtpt', xyz(0.9642, 1, 0.8249)], ['chad', adapt], ['rXYZ', xyz(0.43607, 0.22249, 0.01392)], ['gXYZ', xyz(0.38515, 0.71687, 0.09708)], ['bXYZ', xyz(0.14307, 0.06061, 0.7141)], ['rTRC', curve], ['gTRC', curve], ['bTRC', curve]];
  const body: number[] = [], table: number[] = [], start = 132 + tags.length * 12, seen = new Map<number[], number>();
  for (const [name, data] of tags) { let o = seen.get(data); if (o === undefined) { while (body.length % 4) body.push(0); o = start + body.length; seen.set(data, o); body.push(...data); } table.push(...enc(name), ...be(o), ...be(data.length)); }
  while (body.length % 4) body.push(0);
  const head = [...be(start + body.length), 0, 0, 0, 0, 4, 0x20, 0, 0, ...enc('mntrRGB XYZ '), 7, 0xea, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, ...enc('acsp'), ...Array(28).fill(0), ...fix(0.9642), ...fix(1), ...fix(0.8249)];
  while (head.length < 128) head.push(0);
  return Uint8Array.from([...head, ...be(tags.length), ...table, ...body]);
}
/** The finished JPEG: our EXIF first, and an sRGB profile if the browser left it out. */
export function finishJpeg(jpeg: Uint8Array, exif: Uint8Array | null): Uint8Array {
  const extra: Uint8Array[] = exif ? [exif] : [];
  if (!hasProfile(jpeg)) { const icc = srgbProfile(), n = icc.length + 16, seg = new Uint8Array(n + 2); seg.set([0xff, 0xe2, n >> 8, n & 255]); seg.set([...'ICC_PROFILE'].map((c) => c.charCodeAt(0)), 4); seg.set([0, 1, 1], 15); seg.set(icc, 18); extra.push(seg); }
  let p = 2; const first = segments(jpeg).next().value; if (first?.m === 0xe0 && !exif) p = first.p + 2 + first.len; // the profile may follow JFIF, EXIF must come first
  const out = new Uint8Array(jpeg.length + extra.reduce((s, e) => s + e.length, 0)); out.set(jpeg.subarray(0, p)); let o = p; for (const e of extra) { out.set(e, o); o += e.length; } out.set(jpeg.subarray(p), o); return out;
}
