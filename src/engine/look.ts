import { clamp01, oklabToSrgb, srgbToOklab, toLinear, toSrgb, type RGB } from './color.ts';
import { filmById, filmFn } from './film.ts';
import { bake, sample, type Lut3D } from './lut.ts';

/** Where the amount of grain comes from; it stays when the film changes. own: set by hand. */
export const GRAIN_MODES = ['film', 'soft', 'off', 'own'] as const;
export type GrainMode = (typeof GRAIN_MODES)[number];
/** Every slider is an integer; 0 means "leave alone" except strength (100 = the whole film). */
export interface Look {
  film: string; // film id, 'none', or 'cube:<id>'
  strength: number; filmWb: boolean;
  exposure: number; contrast: number; highlights: number; shadows: number; fade: number; white: number;
  temp: number; tint: number; saturation: number;
  mixer: [number, number, number][]; // per band: hue, saturation, lightness
  grainMode: GrainMode; grain: number; grainSize: number; halation: number; halationSize: number;
}

export const BANDS = [
  { name: 'Đỏ', hue: 25, css: '#d8402f' }, { name: 'Cam', hue: 58, css: '#e58a2c' }, { name: 'Vàng', hue: 105, css: '#dcc52f' },
  { name: 'Lục', hue: 143, css: '#4f9e3f' }, { name: 'Ngọc', hue: 195, css: '#2fa6a6' }, { name: 'Lam', hue: 257, css: '#3b72cf' },
  { name: 'Tím', hue: 300, css: '#7d55c4' }, { name: 'Hồng', hue: 345, css: '#cc4f97' },
];

export const RANGES = {
  strength: [0, 100], exposure: [-200, 200], contrast: [-100, 100], highlights: [-100, 100], shadows: [-100, 100],
  fade: [0, 100], white: [0, 100], temp: [-100, 100], tint: [-100, 100], saturation: [-100, 100],
  grain: [0, 100], grainSize: [0, 100], halation: [0, 100], halationSize: [0, 100],
} as const;
export type Slider = keyof typeof RANGES;

export const neutral = (): Look => ({
  film: 'none', strength: 100, filmWb: true, exposure: 0, contrast: 0, highlights: 0, shadows: 0, fade: 0, white: 0,
  temp: 0, tint: 0, saturation: 0, mixer: BANDS.map(() => [0, 0, 0]), grainMode: 'film', grain: 0, grainSize: 35, halation: 0, halationSize: 40,
});

const filmGrain = (film: string) => filmById(film)?.grain ?? 0;
/** The look with its grain worked out for its film. */
export const withGrain = (l: Look, mode: GrainMode): Look => ({ ...l, grainMode: mode, grain: mode === 'film' ? filmGrain(l.film) : mode === 'soft' ? Math.round(filmGrain(l.film) * 0.4) : mode === 'off' ? 0 : l.grain });
/** What a grain value set by hand means. */
export const grainModeOf = (film: string, grain: number): GrainMode => (grain === filmGrain(film) ? 'film' : grain ? 'own' : 'off');

/** A look from a file or from storage: unknown keys dropped, numbers forced into range. */
export function sanitize(x: unknown): Look {
  const o = (x && typeof x === 'object' ? x : {}) as Record<string, unknown>, l = neutral();
  const num = (v: unknown, lo: number, hi: number, d: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, Math.round(v))) : d);
  for (const k of Object.keys(RANGES) as Slider[]) l[k] = num(o[k], RANGES[k][0], RANGES[k][1], l[k]);
  if (typeof o.film === 'string') l.film = o.film;
  if (typeof o.filmWb === 'boolean') l.filmWb = o.filmWb;
  if (Array.isArray(o.mixer)) l.mixer = BANDS.map((_, i) => [0, 1, 2].map((k) => num((o.mixer as number[][])[i]?.[k], -100, 100, 0)) as [number, number, number]);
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

export function toneFn(l: Look): (y: number) => number {
  const c = 2 ** (l.contrast / 110), p = 0.46, sh = (l.shadows / 100) * 0.9, hi = (l.highlights / 100) * 0.9;
  const lo = l.fade * 0.0016, top = 1 - l.white * 0.0016;
  return (v) => {
    let y = clamp01(v);
    if (c !== 1) y = y < p ? p * (y / p) ** c : 1 - (1 - p) * ((1 - y) / (1 - p)) ** c;
    y += sh * y * (1 - y) ** 3;
    y += hi * y ** 3 * (1 - y);
    return lo + (top - lo) * y;
  };
}

function mixerFn(l: Look): ((c: RGB) => RGB) | null {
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

/** Everything that depends on colour alone, on display sRGB: mixer -> film -> tone -> saturation. */
export function colourFn(l: Look, cubes?: Map<string, Lut3D>): (c: RGB) => RGB {
  const film = filmById(l.film), cube = cubes?.get(l.film), s = l.strength / 100;
  const base = film ? filmFn(film) : cube ? (c: RGB) => sample(cube, c) : null;
  const mix = mixerFn(l), tone = toneFn(l), sat = 1 + l.saturation / 100;
  const touched = l.contrast || l.shadows || l.highlights || l.fade || l.white;
  return (c) => {
    if (mix) c = mix(c);
    if (base && s) { const f = base(c); c = [c[0] + (f[0] - c[0]) * s, c[1] + (f[1] - c[1]) * s, c[2] + (f[2] - c[2]) * s]; }
    if (touched) c = [tone(c[0]), tone(c[1]), tone(c[2])];
    if (sat !== 1) { const o = srgbToOklab([clamp01(c[0]), clamp01(c[1]), clamp01(c[2])]); c = oklabToSrgb([o[0], o[1] * sat, o[2] * sat]); }
    return [clamp01(c[0]), clamp01(c[1]), clamp01(c[2])];
  };
}

/** Gains followed by colour: what a .cube of this look must contain (grain and halation cannot be in it). */
export function fullFn(l: Look, cubes?: Map<string, Lut3D>): (c: RGB) => RGB {
  const g = gains(l), fn = colourFn(l, cubes);
  return (c) => fn(c.map((v, i) => clamp01(toSrgb(applyGain(toLinear(v), g[i])))) as RGB);
}
export const bakeColour = (l: Look, size: number, cubes?: Map<string, Lut3D>) => bake(size, colourFn(l, cubes));
export const bakeFull = (l: Look, size: number, cubes?: Map<string, Lut3D>) => bake(size, fullFn(l, cubes));
