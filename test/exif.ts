/** A little-endian EXIF block like a Nikon writes, for tests. */
export function exifApp1(o: { model: string; taken: string; iso: number; f: [number, number]; t: [number, number]; mm: [number, number] }): Buffer {
  const b = Buffer.alloc(400); let far = 200; b.write('II'); b.writeUInt16LE(42, 2); b.writeUInt32LE(8, 4);
  const tag = (at: number, k: number, type: number, n: number, v: number) => { b.writeUInt16LE(k, at); b.writeUInt16LE(type, at + 2); b.writeUInt32LE(n, at + 4); b.writeUInt32LE(v, at + 8); };
  const text = (s: string) => { const p = far; b.write(s + '\0', p, 'latin1'); far += s.length + 2; return p; }, ratio = ([n, d]: [number, number]) => { const p = far; b.writeUInt32LE(n, p); b.writeUInt32LE(d, p + 4); far += 8; return p; };
  b.writeUInt16LE(2, 8); tag(10, 0x110, 2, o.model.length + 1, text(o.model)); tag(22, 0x8769, 4, 1, 60);
  b.writeUInt16LE(5, 60); tag(62, 0x829a, 5, 1, ratio(o.t)); tag(74, 0x829d, 5, 1, ratio(o.f)); tag(86, 0x8827, 3, 1, o.iso); tag(98, 0x9003, 2, 20, text(o.taken)); tag(110, 0x920a, 5, 1, ratio(o.mm));
  return Buffer.concat([Buffer.from([0xff, 0xe1, (408 >> 8) & 255, 408 & 255]), Buffer.from('Exif\0\0'), b]);
}
export const z50 = (taken: string) => exifApp1({ model: 'NIKON Z50_2', taken, iso: 400, f: [17, 10], t: [10, 2500], mm: [350, 10] });
