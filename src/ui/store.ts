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
// Version 2 has its own keys: a page of the old version still open, or gone back to, would drop the new settings and write the rest back. The old keys stay as they are.
const either = (k: string) => get('fll.v2.' + k) ?? get('fll.' + k);
export const loadLook = () => { const v = either('look'); if (!v) return null; if (!('skin' in (v as object))) put('fll.v2.oldskin', true); return sanitize(v); };
/** The look on the stage is from before films held skin: it keeps its colour, but the next look brings its own skin. */
export const oldSkin = () => get('fll.v2.oldskin') === true; export const endOldSkin = () => { put('fll.v2.oldskin', false); };
export const storeLook = (l: Look) => put('fll.v2.look', l);
export const loadFinish = () => sanitizeFinish(get('fll.finish'));
export const storeFinish = (f: Finish) => put('fll.finish', { ...f, day: undefined });
export const readSaved = (v: unknown): Saved[] => (Array.isArray(v) ? v : []).map((s) => ({ name: String(s?.name ?? 'Look').slice(0, 60), look: sanitize(s?.look) }));
export const loadSaved = (): Saved[] => readSaved(either('looks'));
export const storeSaved = (s: Saved[]) => put('fll.v2.looks', s);
export const loadRecent = () => list('fll.v2.recent').filter((v): v is string => typeof v === 'string').slice(0, 12);
export const storeRecent = (r: string[]) => put('fll.v2.recent', r);
export const loadClip = () => { const v = get('fll.v2.clip'); return v ? sanitize(v) : null; };
export const storeClip = (l: Look) => put('fll.v2.clip', l);
export interface SaveChoice { type: string; quality: number; noPlace: boolean; noInfo: boolean }
export const loadSaveChoice = (): SaveChoice => { const o = (get('fll.v2.save') ?? {}) as Partial<SaveChoice>; return { type: ['jpeg', 'png', 'webp'].includes(o.type!) ? o.type! : 'jpeg', quality: [100, 95, 92, 85, 75].includes(o.quality!) ? o.quality! : 92, noInfo: o.noInfo === true, noPlace: o.noPlace !== false }; };
export const storeSaveChoice = (c: SaveChoice) => put('fll.v2.save', c);
export const loadFavs = () => new Set(list('fll.favs').filter((v): v is string => typeof v === 'string'));
export const storeFavs = (f: Set<string>) => put('fll.favs', [...f]);
export const loadCubes = (): Cube[] => list('fll.cubes').map(unpackCube).filter((c): c is Cube => !!c);
export const storeCubes = (c: Cube[]) => put('fll.cubes', c.map(packCube));
