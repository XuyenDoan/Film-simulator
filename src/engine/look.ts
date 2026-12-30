import { clamp01, oklabToSrgb, srgbToLab, srgbToOklab, toLinear, toSrgb, type RGB } from './color.ts';
import { filmById, filmFn } from './film.ts';
import { CHANNELS, gradeFn, keepSkin, POINT_GAP, POINT_MAX, skinHold, STRAIGHT, type Curves, type Grade, type Triple } from './grade.ts';
import { bake, sample, type Lut3D } from './lut.ts';
import { styleByKey, type Band, type Recipe, type Style } from './styles.ts';
export { toneFn } from './grade.ts';

/** Where the amount of grain comes from; it stays when the film changes. own: set by hand. */
export const GRAIN_MODES = ['film', 'soft', 'strong', 'off', 'own'] as const;
export type GrainMode = (typeof GRAIN_MODES)[number];
/** Every slider is an integer; 0 means "leave alone" except strength (100 = the whole look). */
export interface Look extends Grade {
  film: string; // film id, 'none', 'style:<id>@<version>' or 'cube:<id>'
  strength: number; filmWb: boolean;
  exposure: number; temp: number; tint: number;
  mixer: Triple[]; // per band: hue, saturation, lightness
  skin: number; // how far skin keeps the photo's own colour
  grainMode: GrainMode; grain: number; grainSize: number; grainRough: number; grainColour: number;
  grainLow: number; grainMid: number; grainHigh: number; seed: number;
  halation: number; halationSize: number; bloom: number; vignette: number; sharpen: number; clarity: number;
  own: string[]; // which of FOLLOW the user set by hand
}

export const BANDS = [
  { name: 'Đỏ', hue: 25, css: '#d8402f' }, { name: 'Cam', hue: 58, css: '#e58a2c' }, { name: 'Vàng', hue: 105, css: '#dcc52f' },
  { name: 'Lục', hue: 143, css: '#4f9e3f' }, { name: 'Ngọc', hue: 195, css: '#2fa6a6' }, { name: 'Lam', hue: 257, css: '#3b72cf' },
  { name: 'Tím', hue: 300, css: '#7d55c4' }, { name: 'Hồng', hue: 345, css: '#cc4f97' },
];

export const RANGES = {
  strength: [0, 100], exposure: [-200, 200], contrast: [-100, 100], highlights: [-100, 100], shadows: [-100, 100],
  fade: [0, 100], white: [0, 100], temp: [-150, 150], tint: [-150, 150], saturation: [-100, 100],
  whites: [-100, 100], blacks: [-100, 100], vibrance: [-100, 100], balance: [-100, 100], skin: [0, 100], skinHue: [-100, 100], skinLight: [-100, 100], skinEven: [0, 100],
  grain: [0, 100], grainSize: [0, 100], grainRough: [0, 100], grainColour: [0, 100], grainLow: [-100, 100], grainMid: [-100, 100], grainHigh: [-100, 100], seed: [0, 9999],
  halation: [0, 100], halationSize: [0, 100], bloom: [0, 100], vignette: [0, 100], sharpen: [0, 100], clarity: [-100, 100],
} as const;
export type Slider = keyof typeof RANGES;

export const neutral = (): Look => ({
  film: 'none', strength: 100, filmWb: true, exposure: 0, contrast: 0, highlights: 0, shadows: 0, fade: 0, white: 0,
  whites: 0, blacks: 0, curves: { all: [...STRAIGHT], red: [...STRAIGHT], green: [...STRAIGHT], blue: [...STRAIGHT] },
  temp: 0, tint: 0, saturation: 0, vibrance: 0, mixer: BANDS.map(() => [0, 0, 0]), wheels: [[0, 0, 0], [0, 0, 0], [0, 0, 0]], balance: 0,
  skin: 0, skinHue: 0, skinLight: 0, skinEven: 0,
  grainMode: 'film', grain: 0, grainSize: 35, grainRough: 35, grainColour: 22, grainLow: 0, grainMid: 0, grainHigh: 0, seed: 11,
  halation: 0, halationSize: 40, bloom: 0, vignette: 0, sharpen: 0, clarity: 0, own: [],
});

/** Settings that come with a look and change with it, until the user sets them by hand. */
export const FOLLOW = ['skin', 'skinEven', 'grainSize', 'halation', 'halationSize', 'bloom', 'vignette'] as const;
export type Follow = (typeof FOLLOW)[number];
const isMonoStyle = (s?: Style) => s?.recipe.saturation === -100;
export function followed(film: string): Record<Follow, number> {
  const s = styleByKey(film), e = s?.effects, f = filmById(film);
  return { skin: (s && !isMonoStyle(s)) || (f && f.shelf !== 'bw') ? 50 : 0, skinEven: e?.skinEven ?? 0, grainSize: e?.grainSize ?? 35, halation: e?.halation ?? f?.halation ?? 0, halationSize: e?.halationSize ?? 40, bloom: e?.bloom ?? 0, vignette: e?.vignette ?? 0 };
}
/** Put another film or style on: what belongs to it comes along, what the user set stays. */
export function choose(l: Look, film: string): Look {
  const n = { ...l, film }, d = followed(film); for (const k of FOLLOW) if (!l.own.includes(k)) n[k] = d[k];
  return withGrain(n, l.grainMode);
}
/** A black-and-white result: no skin colour to keep, no coloured grain. */
export const isMono = (l: Look) => l.saturation === -100 || ((filmById(l.film)?.shelf === 'bw' || isMonoStyle(styleByKey(l.film))) && l.strength === 100);
/** Effects a style brings fade with its strength; those set by hand, and those of a film, do not. */
export function effect(l: Look, k: 'grain' | 'halation' | 'bloom' | 'vignette'): number {
  const mine = k === 'grain' ? l.grainMode === 'own' : l.own.includes(k); return styleByKey(l.film) && !mine ? (l[k] * l.strength) / 100 : l[k];
}

const filmGrain = (film: string) => filmById(film)?.grain ?? styleByKey(film)?.effects.grain ?? 0;
/** The look with its grain worked out for its film. */
export const withGrain = (l: Look, mode: GrainMode): Look => ({ ...l, grainMode: mode, grain: mode === 'film' ? filmGrain(l.film) : mode === 'soft' ? Math.round(filmGrain(l.film) * 0.4) : mode === 'strong' ? Math.min(80, Math.max(36, filmGrain(l.film) * 2)) : mode === 'off' ? 0 : l.grain });
/** What a grain value set by hand means. */
export const grainModeOf = (film: string, grain: number): GrainMode => (grain === filmGrain(film) ? 'film' : grain ? 'own' : 'off');

/** 2 to 8 points, left to right and not touching; anything else is a straight line. */
export function cleanCurve(p: unknown): number[] {
  if (!Array.isArray(p) || p.length < 4 || p.length > 2 * POINT_MAX || p.length % 2 || p.some((v) => typeof v !== 'number' || !Number.isFinite(v))) return [...STRAIGHT];
  const q = p.map((v) => Math.max(0, Math.min(255, Math.round(v)))); for (let i = 2; i < q.length; i += 2) if (q[i] - q[i - 2] < POINT_GAP) return [...STRAIGHT]; return q;
}
/** A look from a file or from storage: unknown keys dropped, numbers forced into range. */
export function sanitize(x: unknown): Look {
  const o = (x && typeof x === 'object' ? x : {}) as Record<string, unknown>, l = neutral();
  const num = (v: unknown, lo: number, hi: number, d: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, Math.round(v))) : d);
  for (const k of Object.keys(RANGES) as Slider[]) l[k] = num(o[k], RANGES[k][0], RANGES[k][1], l[k]);
  if (typeof o.film === 'string') l.film = o.film.slice(0, 80);
  if (typeof o.filmWb === 'boolean') l.filmWb = o.filmWb;
  if (Array.isArray(o.mixer)) l.mixer = BANDS.map((_, i) => [0, 1, 2].map((k) => num((o.mixer as number[][])[i]?.[k], -100, 100, 0)) as [number, number, number]);
  if (Array.isArray(o.wheels)) l.wheels = l.wheels.map((_, i) => { const w = (o.wheels as number[][])[i] ?? []; return [num(w[0], 0, 359, 0), num(w[1], 0, 100, 0), num(w[2], -100, 100, 0)]; });
  const curves = (o.curves && typeof o.curves === 'object' ? o.curves : {}) as Partial<Curves>; for (const k of CHANNELS) l.curves[k] = cleanCurve(curves[k]);
  // Looks from before `own` existed: a halation or grain size that is not the film's was set by hand.
  const d = followed(l.film); l.own = Array.isArray(o.own) ? FOLLOW.filter((k) => (o.own as unknown[]).includes(k)) : FOLLOW.filter((k) => k in o && l[k] !== d[k]);
  if (!('skin' in o) && filmById(l.film) && d.skin) { l.own = ['skin', ...l.own]; l.skin = 0; } // saved before films held skin: keeps the colour it had
  for (const k of FOLLOW) if (!l.own.includes(k)) l[k] = d[k];
  const mode = GRAIN_MODES.find((m) => m === o.grainMode); // looks saved before there were modes have none
  return mode ? withGrain(l, mode) : { ...l, grainMode: grainModeOf(l.film, l.grain) };
}

/** Linear-light gains: exposure x white balance (film's own + manual), brightness held while the colour shifts. */
export function gains(l: Look): RGB {
  const f = l.filmWb ? filmById(l.film) : undefined, s = l.strength / 100;
  const temp = (l.temp + (f?.wb.temp ?? 0) * s) / 100, tint = (l.tint + (f?.wb.tint ?? 0) * s) / 100;
  const r = 2 ** (0.4 * temp), g = 2 ** (-0.3 * tint), b = 2 ** (-0.4 * temp);
  const e = 2 ** (l.exposure / 100) / (0.2126 * r + 0.7152 * g + 0.0722 * b);
  return [r * e, g * e, b * e];
}
/** A gain above 1 bends towards white in place of clipping: slope g at black, 1 stays 1. */
export const applyGain = (x: number, g: number) => (g > 1 ? (g * x) / (1 + (g - 1) * x) : g * x);

function mixerFn(l: Pick<Look, 'mixer'>): ((c: RGB) => RGB) | null {
  if (!l.mixer.some((b) => b.some(Boolean))) return null;
  const n = BANDS.length;
  return (c) => {
    const o = srgbToOklab(c), C = Math.hypot(o[1], o[2]);
    if (C < 1e-4) return c;
    const h = ((Math.atan2(o[2], o[1]) * 180) / Math.PI + 360) % 360;
    let i = n - 1;
    for (let k = 0; k < n; k++) if (h >= BANDS[k].hue) i = k; // stays n-1 when h is below the first band
    const a = h < BANDS[0].hue ? BANDS[n - 1] : BANDS[i], j = (BANDS.indexOf(a) + 1) % n;
    const span = (BANDS[j].hue - a.hue + 360) % 360, t = ((h - a.hue + 360) % 360) / span, w = t * t * (3 - 2 * t);
    const A = l.mixer[BANDS.indexOf(a)], B = l.mixer[j], mix = (k: number) => (A[k] * (1 - w) + B[k] * w) / 100;
    const q = Math.min(1, C / 0.06), grey = q * q * (3 - 2 * q); // near-greys stay put
    const H = ((h + 32 * mix(0) * grey) * Math.PI) / 180, C2 = C * (1 + mix(1) * grey);
    return oklabToSrgb([clamp01(o[0] + 0.14 * mix(2) * grey), C2 * Math.cos(H), C2 * Math.sin(H)]);
  };
}

const ORDER: Band[] = ['R', 'O', 'Y', 'G', 'A', 'B', 'P', 'M'];
/** A recipe written out as slider settings, so people can also start from them. */
export function recipeLook(r: Recipe): Look {
  const { lo, mid, hi, mix, ...plain } = r, wheel = (w?: number[]): Triple => [w?.[0] ?? 0, w?.[1] ?? 0, 0];
  return { ...neutral(), ...plain, wheels: [wheel(lo), wheel(mid), wheel(hi)], mixer: ORDER.map((k) => [...(mix?.[k] ?? [0, 0, 0])] as Triple) };
}
const compiled = new Map<Recipe, (c: RGB) => RGB>();
export function recipeFn(r: Recipe): (c: RGB) => RGB {
  let fn = compiled.get(r); if (fn) return fn;
  const l = recipeLook(r), g = gains(l), mix = mixerFn(l), grade = gradeFn(l), even = g.every((v) => Math.abs(v - 1) < 1e-9);
  fn = (c) => { if (!even) c = [0, 1, 2].map((i) => clamp01(toSrgb(applyGain(toLinear(c[i]), g[i])))) as RGB; if (mix) c = mix(c); return grade(c, c); };
  compiled.set(r, fn); return fn;
}

/** The part of a look that is a colour table: mixer, then the film, style or LUT by its strength. */
export function colourFn(l: Look, cubes?: Map<string, Lut3D>): (c: RGB) => RGB {
  const film = filmById(l.film), style = styleByKey(l.film), cube = cubes?.get(l.film), s = l.strength / 100, mix = mixerFn(l);
  const base = film ? filmFn(film) : style ? recipeFn(style.recipe) : cube ? (c: RGB) => sample(cube, c) : null;
  return (c) => {
    if (mix) c = mix(c);
    if (base && s) { const f = base(c); c = [c[0] + (f[0] - c[0]) * s, c[1] + (f[1] - c[1]) * s, c[2] + (f[2] - c[2]) * s]; }
    return [clamp01(c[0]), clamp01(c[1]), clamp01(c[2])];
  };
}
/** How strongly skin is pulled back to the photo's own colour, 0 to 1. */
export const holdOf = (l: Look) => (isMono(l) ? 0 : (skinHold(l.skin) * l.strength) / 100);
/** Exposure and white balance as the user set them, without the film's own: what skin is held to. */
export const ownGains = (l: Look) => gains({ ...l, filmWb: false });
/** A black-and-white picture has no skin colour to turn. */
export const gradeOf = (l: Look): Grade => (isMono(l) && (l.skinHue || l.skinEven) ? { ...l, skinHue: 0, skinEven: 0 } : l);

/** The whole look on one colour: what a .cube of it must contain. Grain, glow, sharpening and vignette cannot be in it. */
export function fullFn(l: Look, cubes?: Map<string, Lut3D>, table?: (c: RGB) => RGB): (c: RGB) => RGB {
  const g = gains(l), u = ownGains(l), fn = table ?? colourFn(l, cubes), hold = holdOf(l), grade = gradeFn(gradeOf(l));
  const lit = (c: RGB, k: RGB) => c.map((v, i) => clamp01(toSrgb(applyGain(toLinear(v), k[i])))) as RGB;
  return (c) => { const ref = lit(c, u); let o = fn(lit(c, g)); if (hold) o = keepSkin(o, ref, hold); return grade(o, ref); };
}
export const bakeColour = (l: Look, size: number, cubes?: Map<string, Lut3D>) => bake(size, colourFn(l, cubes));
export const bakeFull = (l: Look, size: number, cubes?: Map<string, Lut3D>) => bake(size, fullFn(l, cubes));

/** The temperature and tint that turn a colour grey, given the exposure; `left`: the colour still in it afterwards (Lab chroma). */
export function neutralise(c: RGB, exposure = 0): { temp: number; tint: number; left: number } {
  const lin = c.map(toLinear), at = (temp: number, tint: number) => { const g = gains({ ...neutral(), exposure, temp, tint }), o = srgbToLab(lin.map((v, i) => toSrgb(clamp01(applyGain(v, g[i])))) as RGB); return Math.hypot(o[1], o[2]); };
  const [lo, hi] = RANGES.temp; let best = { temp: 0, tint: 0, left: at(0, 0) };
  for (let step = 32; step; step >>= 1) for (let again = true; again; ) { again = false; for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { const temp = best.temp + x * step, tint = best.tint + y * step; if (temp < lo || temp > hi || tint < lo || tint > hi) continue; const left = at(temp, tint); if (left < best.left - 1e-9) { best = { temp, tint, left }; again = true; } } }
  return best;
}
