/** Reading photos and carrying their EXIF into the saved JPEG. */

const u16 = (d: DataView, o: number, le: boolean) => d.getUint16(o, le);

/** The EXIF APP1 segment of a JPEG (marker included), or null. */
export function readExif(jpeg: Uint8Array): Uint8Array | null {
  if (jpeg[0] !== 0xff || jpeg[1] !== 0xd8) return null;
  for (let p = 2; p + 4 < jpeg.length && jpeg[p] === 0xff; ) {
    const m = jpeg[p + 1], len = (jpeg[p + 2] << 8) | jpeg[p + 3];
    if (m === 0xda || len < 2) return null;
    if (m === 0xe1 && String.fromCharCode(...jpeg.subarray(p + 4, p + 8)) === 'Exif') return p + 2 + len <= jpeg.length ? jpeg.slice(p, p + 2 + len) : null;
    p += 2 + len;
  }
  return null;
}

/**
 * EXIF for the edited picture: the pixels are already upright, so orientation becomes 1, and the old
 * thumbnail (IFD1) is unlinked because it would show the picture before editing.
 */
export function cleanExif(app1: Uint8Array): Uint8Array | null {
  const out = app1.slice(), d = new DataView(out.buffer), t = 10;
  if (out.length < t + 14) return null;
  const le = out[t] === 0x49;
  if (u16(d, t + 2, le) !== 42) return null;
  const ifd = t + d.getUint32(t + 4, le);
  if (ifd + 2 > out.length) return null;
  const n = u16(d, ifd, le);
  if (ifd + 6 + n * 12 > out.length) return null;
  for (let i = 0; i < n; i++) { const e = ifd + 2 + i * 12; if (u16(d, e, le) === 0x0112) d.setUint16(e + 8, 1, le); }
  d.setUint32(ifd + 2 + n * 12, 0, le);
  return out;
}

/** Put an EXIF segment right after the JPEG's start marker. */
export function insertExif(jpeg: Uint8Array, app1: Uint8Array): Uint8Array {
  const out = new Uint8Array(jpeg.length + app1.length);
  out.set(jpeg.subarray(0, 2)); out.set(app1, 2); out.set(jpeg.subarray(2), 2 + app1.length);
  return out;
}

/** What the camera noted when the picture was taken; empty string or 0 where it said nothing. */
export interface Shot { camera: string; taken: string; focal: number; aperture: number; seconds: number; iso: number }
/** Nikon writes "NIKON Z50_2" for a Z50II. */
export const cameraName = (s: string) => s.replace(/^NIKON CORPORATION\s*/i, '').replace(/^NIKON\b/i, 'Nikon').replace(/\bZ (?=\d|f)/, 'Z').replace(/_2\b/, 'II').replace(/_3\b/, 'III').trim();
/** Read the shooting data from TIFF-style data (an EXIF block or a RAW file) that starts at byte t. */
export function readShot(b: Uint8Array, t: number): Shot | null {
  const d = new DataView(b.buffer, b.byteOffset, b.byteLength), le = b[t] === 0x49, s: Shot = { camera: '', taken: '', focal: 0, aperture: 0, seconds: 0, iso: 0 };
  if (t + 8 > b.length || u16(d, t + 2, le) !== 42) return null;
  const walk = (at: number, deep: boolean) => {
    if (at + 2 > b.length) return; const n = u16(d, at, le); if (at + 2 + n * 12 > b.length) return;
    for (let i = 0; i < n; i++) {
      const e = at + 2 + i * 12, tag = u16(d, e, le), type = u16(d, e + 2, le), count = d.getUint32(e + 4, le), far = t + d.getUint32(e + 8, le);
      const text = () => { const p = count > 4 ? far : e + 8; return type === 2 && count < 200 && p + count <= b.length ? String.fromCharCode(...b.subarray(p, p + count)).replace(/\0[^]*$/, '').trim() : ''; };
      const ratio = () => { const v = type === 5 && far + 8 <= b.length ? d.getUint32(far, le) / d.getUint32(far + 4, le) : 0; return Number.isFinite(v) ? v : 0; };
      if (tag === 0x0110) s.camera = cameraName(text()); else if (tag === 0x8769 && !deep) walk(far, true);
      else if (tag === 0x9003) { const m = /^(\d{4}):(\d\d):(\d\d)(.*)$/.exec(text()); if (m && +m[1] > 1900 && +m[2] && +m[3]) s.taken = `${m[1]}-${m[2]}-${m[3]}${m[4]}`; }
      else if (tag === 0x829a) s.seconds = ratio(); else if (tag === 0x829d) s.aperture = ratio(); else if (tag === 0x920a) s.focal = ratio();
      else if (tag === 0x8827 && type === 3) s.iso = u16(d, e + 8, le);
    }
  };
  walk(t + d.getUint32(t + 4, le), false);
  return s.camera || s.taken || s.focal || s.aperture || s.seconds || s.iso ? s : null;
}

const orientationExif = (o: number) => Uint8Array.from([0xff, 0xe1, 0, 34, 0x45, 0x78, 0x69, 0x66, 0, 0, 0x4d, 0x4d, 0, 42, 0, 0, 0, 8, 0, 1, 1, 0x12, 0, 3, 0, 0, 0, 1, 0, o, 0, 0, 0, 0, 0, 0]);

/** The largest JPEG preview a TIFF-style RAW (NEF, DNG, ARW, CR2...) carries. This is not RAW development. */
export function embeddedJpegs(raw: Uint8Array): Uint8Array[] {
  const d = new DataView(raw.buffer, raw.byteOffset, raw.byteLength), le = raw[0] === 0x49;
  if (raw.length < 16 || raw[0] !== raw[1] || (raw[0] !== 0x49 && raw[0] !== 0x4d) || u16(d, 2, le) !== 42) return [];
  const todo = [d.getUint32(4, le)], seen = new Set<number>(), found: [number, number][] = [];
  let orientation = 1;
  while (todo.length && seen.size < 64) {
    const at = todo.shift()!;
    if (!at || seen.has(at) || at + 2 > raw.length) continue;
    seen.add(at);
    const n = u16(d, at, le), tag = new Map<number, number[]>();
    if (at + 2 + n * 12 + 4 > raw.length) continue;
    for (let i = 0; i < n; i++) {
      const e = at + 2 + i * 12, type = u16(d, e + 2, le), count = d.getUint32(e + 4, le), size = type === 3 ? 2 : 4;
      if ((type !== 3 && type !== 4 && type !== 13) || count > 64) continue;
      const p = count * size > 4 ? d.getUint32(e + 8, le) : e + 8;
      if (p + count * size > raw.length) continue;
      tag.set(u16(d, e, le), Array.from({ length: count }, (_, k) => (size === 2 ? u16(d, p + 2 * k, le) : d.getUint32(p + 4 * k, le))));
    }
    if (seen.size === 1) orientation = tag.get(0x0112)?.[0] ?? 1;
    todo.push(...(tag.get(0x014a) ?? []), d.getUint32(at + 2 + n * 12, le));
    const add = (o?: number[], l?: number[]) => { if (o?.length === 1 && l?.length === 1) found.push([o[0], l[0]]); };
    add(tag.get(0x0201), tag.get(0x0202)); add(tag.get(0x0111), tag.get(0x0117));
  }
  return found
    .filter(([o, l]) => l > 100 && o + l <= raw.length && raw[o] === 0xff && raw[o + 1] === 0xd8 && raw[o + 2] === 0xff)
    .sort((a, b) => b[1] - a[1])
    .map(([o, l]) => { const j = raw.slice(o, o + l); return orientation > 1 && orientation < 9 && !readExif(j) ? insertExif(j, orientationExif(orientation)) : j; });
}

export interface Photo { bitmap: ImageBitmap; name: string; exif: Uint8Array | null; shot: Shot | null; fromRaw: boolean }

export async function openPhoto(file: File): Promise<Photo> {
  const name = file.name.replace(/\.[^.]+$/, '') || 'anh', isRaw = /\.(nef|nrw|dng|arw|cr2|pef|rw2)$/i.test(file.name);
  if (isRaw) {
    const raw = new Uint8Array(await file.arrayBuffer());
    for (const j of embeddedJpegs(raw)) {
      try {
        const bitmap = await createImageBitmap(new Blob([j as BlobPart], { type: 'image/jpeg' })), e = readExif(j);
        return { bitmap, name, exif: e && cleanExif(e), shot: readShot(raw, 0), fromRaw: true };
      } catch { /* not a displayable JPEG (e.g. lossless RAW data): try the next one */ }
    }
    throw new Error('Không tìm thấy ảnh JPEG trong file RAW này. Hãy xuất ảnh ra JPEG hoặc PNG rồi mở lại.');
  }
  let bitmap: ImageBitmap;
  try { bitmap = await createImageBitmap(file); } catch {
    throw new Error(/\.(heic|heif)$/i.test(file.name) ? 'Trình duyệt này không đọc được HEIC. Hãy đổi ảnh sang JPEG rồi mở lại.' : 'Không đọc được file này. Hãy chọn ảnh JPEG, PNG, WebP hoặc NEF.');
  }
  const exif = readExif(new Uint8Array(await file.slice(0, 262144).arrayBuffer()));
  return { bitmap, name, exif: exif && cleanExif(exif), shot: exif && readShot(exif, 10), fromRaw: false };
}
