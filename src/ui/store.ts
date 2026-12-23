import type { Lut3D } from '../engine/lut.ts';
import { bake, sample } from '../engine/lut.ts';
import { sanitize, type Look } from '../engine/look.ts';
import { sanitizeFinish, type Finish } from '../engine/finish.ts';
import { clamp01 } from '../engine/color.ts';

const get = (k: string): unknown => { try { return JSON.parse(localStorage.getItem(k) ?? 'null'); } catch { return null; } };
const put = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };

export interface Saved { name: string; look: Look }
export interface Cube { id: string; title: string; lut: Lut3D }
export interface CubeText { id: string; title: string; size: number; data: string }

/** LUTs are stored on a unit domain, at most 33 points, 16 bits a value. */
export function packCube(c: Cube): CubeText {
  const l = c.lut.size > 33 || c.lut.min?.some(Boolean) || c.lut.max?.some((v) => v !== 1) ? bake(33, (p) => sample(c.lut, p)) : c.lut;
  const b = new Uint8Array(l.data.length * 2); let s = '';
  l.data.forEach((v, i) => { const q = Math.round(clamp01(v) * 65535); b[2 * i] = q & 255; b[2 * i + 1] = q >> 8; });
  for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192));
  return { id: c.id, title: c.title, size: l.size, data: btoa(s) };
}
export function unpackCube(x: unknown): Cube | null {
  const o = x as CubeText;
  try {
    if (!/^cube:[\w-]+$/.test(o.id) || !(o.size >= 2 && o.size <= 33)) return null;
    const s = atob(o.data), data = new Float32Array(s.length / 2);
    if (data.length !== o.size ** 3 * 3) return null;
    for (let i = 0; i < data.length; i++) data[i] = (s.charCodeAt(2 * i) | (s.charCodeAt(2 * i + 1) << 8)) / 65535;
    return { id: o.id, title: String(o.title).slice(0, 60), lut: { size: o.size, data } };
  } catch { return null; }
}
const list = (k: string) => { const v = get(k); return Array.isArray(v) ? v : []; };
export const loadLook = () => { const v = get('fll.look'); return v ? sanitize(v) : null; };
export const storeLook = (l: Look) => put('fll.look', l);
export const loadFinish = () => sanitizeFinish(get('fll.finish'));
export const storeFinish = (f: Finish) => put('fll.finish', { ...f, day: undefined });
export const loadSaved = (): Saved[] => list('fll.looks').map((s) => ({ name: String(s?.name ?? 'Look').slice(0, 60), look: sanitize(s?.look) }));
export const storeSaved = (s: Saved[]) => put('fll.looks', s);
export const loadFavs = () => new Set(list('fll.favs').filter((v): v is string => typeof v === 'string'));
export const storeFavs = (f: Set<string>) => put('fll.favs', [...f]);
export const loadCubes = (): Cube[] => list('fll.cubes').map(unpackCube).filter((c): c is Cube => !!c);
export const storeCubes = (c: Cube[]) => put('fll.cubes', c.map(packCube));
