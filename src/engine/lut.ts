import { clamp01, type RGB } from './color.ts';

/** RGB lattice, red fastest (the .cube order). Values are nominally 0..1. */
export interface Lut3D { size: number; data: Float32Array; min?: RGB; max?: RGB }

export function bake(size: number, fn: (c: RGB) => RGB): Lut3D {
  const data = new Float32Array(size ** 3 * 3), n = size - 1;
  let i = 0;
  for (let b = 0; b < size; b++) for (let g = 0; g < size; g++) for (let r = 0; r < size; r++) {
    const o = fn([r / n, g / n, b / n]);
    data[i++] = o[0]; data[i++] = o[1]; data[i++] = o[2];
  }
  return { size, data };
}

/** Trilinear lookup, the same interpolation the GPU uses. */
export function sample(lut: Lut3D, c: RGB): RGB {
  const n = lut.size, d = lut.data;
  const at = (k: number) => {
    const lo = lut.min?.[k] ?? 0, hi = lut.max?.[k] ?? 1;
    const x = clamp01((c[k] - lo) / (hi - lo)) * (n - 1), i = Math.min(n - 2, Math.floor(x));
    return [i, x - i];
  };
  const [r, fr] = at(0), [g, fg] = at(1), [b, fb] = at(2);
  const out: RGB = [0, 0, 0];
  for (let k = 0; k < 8; k++) {
    const dr = k & 1, dg = (k >> 1) & 1, db = k >> 2;
    const w = (dr ? fr : 1 - fr) * (dg ? fg : 1 - fg) * (db ? fb : 1 - fb);
    if (!w) continue;
    const p = (((b + db) * n + g + dg) * n + r + dr) * 3;
    out[0] += w * d[p]; out[1] += w * d[p + 1]; out[2] += w * d[p + 2];
  }
  return out;
}

export function parseCube(text: string): Lut3D & { title: string } {
  let size = 0, title = '';
  const min: RGB = [0, 0, 0], max: RGB = [1, 1, 1], v: number[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line[0] === '#') continue;
    const t = line.split(/\s+/), key = t[0].toUpperCase();
    if (key === 'TITLE') title = line.slice(5).trim().replace(/^"|"$/g, '');
    else if (key === 'LUT_3D_SIZE') size = Number(t[1]);
    else if (key === 'LUT_1D_SIZE') throw new Error('Đây là LUT 1D. Ứng dụng chỉ đọc LUT 3D (.cube).');
    else if (key === 'DOMAIN_MIN') for (let i = 0; i < 3; i++) min[i] = Number(t[i + 1]);
    else if (key === 'DOMAIN_MAX') for (let i = 0; i < 3; i++) max[i] = Number(t[i + 1]);
    else if (key === 'LUT_3D_INPUT_RANGE') { min.fill(Number(t[1])); max.fill(Number(t[2])); }
    else if (/^[-+.\d]/.test(key)) { if (t.length < 3) throw new Error('File .cube có dòng dữ liệu bị thiếu số.'); v.push(+t[0], +t[1], +t[2]); }
  }
  if (!Number.isInteger(size) || size < 2 || size > 129) throw new Error('File .cube không ghi kích thước LUT 3D hợp lệ.');
  if (v.length !== size ** 3 * 3) throw new Error(`File .cube cần ${size ** 3} dòng màu nhưng có ${v.length / 3}.`);
  if (v.some((x) => !Number.isFinite(x)) || [0, 1, 2].some((i) => !(max[i] > min[i]))) throw new Error('File .cube chứa số không hợp lệ.');
  return { size, data: Float32Array.from(v), min, max, title };
}

export function writeCube(lut: Lut3D, title: string): string {
  const out = [`TITLE "${title.replace(/["\r\n]/g, '')}"`, '# sRGB -> sRGB, Film Look Lab', `LUT_3D_SIZE ${lut.size}`, 'DOMAIN_MIN 0 0 0', 'DOMAIN_MAX 1 1 1'];
  for (let i = 0; i < lut.data.length; i += 3) out.push(`${lut.data[i].toFixed(6)} ${lut.data[i + 1].toFixed(6)} ${lut.data[i + 2].toFixed(6)}`);
  return out.join('\n') + '\n';
}
