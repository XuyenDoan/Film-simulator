/** Colour tables kept ready. The slow part is running a film or a recipe over the lattice, so that is stored apart from strength and mixer. */
import { filmById, filmFn } from './film.ts';
import { sample, type Lut3D } from './lut.ts';
import { bakeColour, recipeFn, type Look } from './look.ts';
import { styleByKey } from './styles.ts';
import type { RGB } from './color.ts';

const full = new Map<string, Lut3D>(); // fine tables of films and styles, least recently used first
const small = new Map<string, Lut3D>(); // coarse ones, for thumbnails and dragging: every look fits
const FINE = 33, MOST = 10;
const keyOf = (film: string, size: number) => `${film} ${size}`;
const source = (film: string): ((c: RGB) => RGB) | null => { const f = filmById(film), s = styleByKey(film); return f ? filmFn(f) : s ? recipeFn(s.recipe) : null; };
const get = (film: string, size: number) => { const k = keyOf(film, size), m = size >= FINE ? full : small, t = m.get(k); if (t && size >= FINE) { m.delete(k); m.set(k, t); } return t; };
function put(film: string, t: Lut3D) { const m = t.size >= FINE ? full : small; m.set(keyOf(film, t.size), t); if (m === full && m.size > MOST) m.delete(m.keys().next().value!); }

/** The lattice filled a slice at a time, so the page can breathe in between. */
function* fill(fn: (c: RGB) => RGB, size: number): Generator<void, Lut3D> {
  const data = new Float32Array(size ** 3 * 3), n = size - 1; let i = 0;
  for (let b = 0; b < size; b++) for (let g = 0; g < size; g++) { for (let r = 0; r < size; r++) { const o = fn([r / n, g / n, b / n]); data[i++] = o[0]; data[i++] = o[1]; data[i++] = o[2]; } yield; }
  return { size, data };
}
function base(film: string, size: number): Lut3D | null { const fn = source(film); if (!fn) return null; let t = get(film, size); if (!t) { const g = fill(fn, size); let s = g.next(); while (!s.done) s = g.next(); t = s.value; put(film, t); } return t; }

export const ready = (film: string) => !source(film) || !!get(film, FINE);
let turn = 0; const breathe = () => new Promise<void>((r) => setTimeout(r));
/** Make the fine table of a look without holding up the page. False: another look was asked for meanwhile. */
export async function warm(film: string): Promise<boolean> {
  const mine = ++turn, fn = source(film); if (!fn || get(film, FINE)) return true; const g = fill(fn, FINE); await breathe();
  for (;;) { const t = performance.now(); let s; do { s = g.next(); } while (!s.done && performance.now() - t < 8); if (s.done) { put(film, s.value); return mine === turn; } await breathe(); if (mine !== turn) return false; }
}

const mixed = (l: Look) => l.mixer.some((b) => b.some(Boolean));
/** Does the look need a colour table at all? */
export const needsTable = (l: Look, cubes: Map<string, Lut3D>) => mixed(l) || (l.strength > 0 && (!!source(l.film) || cubes.has(l.film)));
export const tableKey = (l: Look) => JSON.stringify([l.film, l.strength, l.mixer]);
export function tableOf(l: Look, size: number, cubes: Map<string, Lut3D>): Lut3D {
  const s = l.strength / 100, style = styleByKey(l.film);
  if (mixed(l)) {
    if (!style || !s) return bakeColour(l, size, cubes);
    const t = get(l.film, FINE) ?? base(l.film, size)!, mix = bakeColour({ ...l, film: 'none' }, size), d = mix.data; // the mixer first, then the finished recipe
    for (let i = 0; i < d.length; i += 3) { const o = sample(t, [d[i], d[i + 1], d[i + 2]]); for (let k = 0; k < 3; k++) d[i + k] += (o[k] - d[i + k]) * s; } return mix;
  }
  const t = base(l.film, size); if (!t || s === 1) return t ?? bakeColour(l, size, cubes);
  const data = new Float32Array(t.data.length), n = size - 1; let i = 0;
  for (let b = 0; b < size; b++) for (let g = 0; g < size; g++) for (let r = 0; r < size; r++) for (const c of [r, g, b]) { data[i] = c / n + (t.data[i] - c / n) * s; i++; }
  return { size, data };
}
