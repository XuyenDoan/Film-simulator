import { clamp01, labToSrgb, srgbToLab, type RGB } from './color.ts';
import { sample, type Lut3D } from './lut.ts';
import { FILM_DATA } from './films.data.ts';

export type Shelf = 'negative' | 'slide' | 'bw';
export interface FilmData {
  id: string; brand: string; name: string; shelf: Shelf; iso: number;
  /** Lab tone curves as [x, y, x, y, ...]; spline 0 = natural cubic, 2 = monotone Hermite */
  curves?: number[][]; spline?: number;
  /** black-and-white film: 17x17x17 grey table, base64 bytes, red fastest */
  grey?: string;
}
export interface Film extends FilmData { wb: { temp: number; tint: number }; grain: number; halation: number }

/**
 * Starting values of ours, not measurements. White balance is kept apart from the colour table and applied
 * to linear light before it, so a film's warmth survives the camera's auto white balance (an idea from NOVA).
 */
const WB: Record<string, [number, number]> = {
  'kodak-gold-200': [22, 2], 'kodak-ultra-max-400': [16, 0], 'kodak-colorplus-200': [18, 0], 'kodak-portra-160': [8, 0],
  'kodak-portra-400': [10, 0], 'kodak-portra-800': [10, 0], 'kodak-kodachrome-25': [10, 0], 'kodak-kodachrome-64': [10, 0],
  'agfa-vista-200': [10, 0], 'cinestill-800t': [-26, 4], 'cinestill-50d': [5, 0],
};
const HALATION: Record<string, number> = { 'cinestill-800t': 60, 'cinestill-50d': 30 };

export const FILMS: Film[] = FILM_DATA.map((f) => {
  const speed = Math.log2(f.iso / 25) / 7;
  return {
    ...f,
    wb: { temp: WB[f.id]?.[0] ?? 0, tint: WB[f.id]?.[1] ?? 0 },
    grain: Math.round((f.shelf === 'bw' ? 18 : f.shelf === 'slide' ? 4 : 8) + 42 * speed),
    halation: HALATION[f.id] ?? 0,
  };
});
export const filmById = (id: string) => FILMS.find((f) => f.id === id);

/** Interpolating curve through nodes. */
export function spline(nodes: number[], type: number): (x: number) => number {
  const n = nodes.length / 2, x: number[] = [], y: number[] = [];
  for (let i = 0; i < n; i++) { x.push(nodes[2 * i]); y.push(nodes[2 * i + 1]); }
  const h: number[] = [], d: number[] = [];
  for (let i = 0; i < n - 1; i++) { h.push(x[i + 1] - x[i]); d.push((y[i + 1] - y[i]) / h[i]); }
  const m = new Array<number>(n).fill(0);
  if (type === 2) {
    m[0] = d[0]; m[n - 1] = d[n - 2];
    for (let i = 1; i < n - 1; i++) m[i] = (d[i - 1] + d[i]) / 2;
    for (let i = 0; i < n - 1; i++) {
      if (d[i] === 0) { m[i] = m[i + 1] = 0; continue; }
      const a = m[i] / d[i], b = m[i + 1] / d[i], r = a * a + b * b;
      if (r > 9) { const t = 3 / Math.sqrt(r); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; }
    }
  } else {
    // natural cubic: solve for second derivatives, then convert to node slopes
    const c = new Array<number>(n).fill(0), z = new Array<number>(n).fill(0), s = new Array<number>(n).fill(0);
    for (let i = 1; i < n - 1; i++) {
      const p = 2 * (h[i - 1] + h[i]) - h[i - 1] * c[i - 1];
      c[i] = h[i] / p; z[i] = (6 * (d[i] - d[i - 1]) - h[i - 1] * z[i - 1]) / p;
    }
    for (let i = n - 2; i > 0; i--) s[i] = z[i] - c[i] * s[i + 1];
    for (let i = 0; i < n - 1; i++) m[i] = d[i] - (h[i] * (2 * s[i] + s[i + 1])) / 6;
    m[n - 1] = d[n - 2] + (h[n - 2] * (s[n - 2] + 2 * s[n - 1])) / 6;
  }
  return (v) => {
    if (v <= x[0]) return y[0];
    if (v >= x[n - 1]) return y[n - 1];
    let i = 0;
    while (v > x[i + 1]) i++;
    const t = (v - x[i]) / h[i], t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * y[i] + (t3 - 2 * t2 + t) * h[i] * m[i] + (3 * t2 - 2 * t3) * y[i + 1] + (t3 - t2) * h[i] * m[i + 1];
  };
}

const cache = new Map<string, (c: RGB) => RGB>();

/** The film's colour response as a function on display sRGB. */
export function filmFn(f: FilmData): (c: RGB) => RGB {
  let fn = cache.get(f.id);
  if (fn) return fn;
  if (f.grey) {
    const raw = atob(f.grey), data = new Float32Array(raw.length * 3);
    for (let i = 0; i < raw.length; i++) data.fill(raw.charCodeAt(i) / 255, i * 3, i * 3 + 3);
    const lut: Lut3D = { size: 17, data };
    fn = (c) => sample(lut, c);
  } else {
    const [L, a, b] = f.curves!.map((k) => spline(k, f.spline!));
    fn = (c) => {
      const p = srgbToLab(c);
      return labToSrgb([100 * clamp01(L(p[0] / 100)), 256 * clamp01(a((p[1] + 128) / 256)) - 128, 256 * clamp01(b((p[2] + 128) / 256)) - 128]);
    };
  }
  cache.set(f.id, fn);
  return fn;
}
