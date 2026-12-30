/**
 * The adjustments that follow the look: tone, curves, saturation, colour wheels, skin.
 * The same formulas are written twice, here and in the GRADE part of the shader in renderer.ts.
 * Change both together; `npm test -- browser` compares them.
 */
import { clamp01, oklabToLinear, oklabToSrgb, srgbToOklab, toSrgb, type RGB } from './color.ts';
import { spline } from './film.ts';

export type Triple = [number, number, number];
export const CHANNELS = ['all', 'red', 'green', 'blue'] as const;
/** Points of a curve as x, y, x, y..., 0 to 255. */
export type Curves = Record<(typeof CHANNELS)[number], number[]>;
export const STRAIGHT = [0, 0, 255, 255];
export const isStraight = (p: number[]) => p[0] === 0 && p.at(-2) === 255 && p.every((v, i) => i % 2 === 0 || v === p[i - 1]);
/** The least distance between two points of a curve, and the most points it takes. */
export const POINT_GAP = 4, POINT_MAX = 8;

export interface Grade {
  contrast: number; highlights: number; shadows: number; whites: number; blacks: number; fade: number; white: number;
  curves: Curves; saturation: number; vibrance: number;
  /** shadows, midtones, highlights: hue in degrees, amount 0 to 100, light -100 to 100 */
  wheels: Triple[]; balance: number;
  skinHue: number; skinLight: number; skinEven: number;
}

export const step = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const RAD = Math.PI / 180;

export function toneFn(l: Pick<Grade, 'contrast' | 'highlights' | 'shadows' | 'whites' | 'blacks' | 'fade' | 'white'>): (y: number) => number {
  const c = 2 ** (l.contrast / 110), p = 0.46, sh = (l.shadows / 100) * 0.9, hi = (l.highlights / 100) * 0.9;
  const lo = l.fade * 0.0016, top = 1 - l.white * 0.0016, wh = l.whites * 0.0016, bl = l.blacks * 0.0012;
  return (v) => {
    let y = clamp01(v);
    if (c !== 1) y = y < p ? p * (y / p) ** c : 1 - (1 - p) * ((1 - y) / (1 - p)) ** c;
    y += sh * y * (1 - y) ** 3;
    y += hi * y ** 3 * (1 - y);
    if (wh || bl) { const q = step(0.466, 1, y), r = 1 - step(0, 0.466, y); y = clamp01(y + wh * q * q + bl * r * r); }
    return lo + (top - lo) * y;
  };
}

export const curveFn = (points: number[]) => { const f = spline(points.map((v) => v / 255), 2); return (x: number) => clamp01(f(x)); };

/** Tone and curves as one function per channel; null when they change nothing. */
export function channelFns(g: Grade): ((x: number) => number)[] | null {
  const toned = g.contrast || g.highlights || g.shadows || g.whites || g.blacks || g.fade || g.white, bent = CHANNELS.some((k) => !isStraight(g.curves[k]));
  if (!toned && !bent) return null;
  const tone = toneFn(g); if (!bent) return [tone, tone, tone];
  const all = curveFn(g.curves.all); return [g.curves.red, g.curves.green, g.curves.blue].map((p) => { const f = curveFn(p); return (x: number) => f(all(tone(x))); });
}

/** How much a colour counts as skin, from its Oklab value. Any light to deep skin is in; so are sand and cream walls. */
export function skinMask(o: RGB): number {
  const C = Math.hypot(o[1], o[2]); if (C < 0.003) return 0;
  let d = Math.atan2(o[2], o[1]) / RAD - 64; if (d < -180) d += 360;
  return (d < 0 ? 1 - step(28, 50, -d) : 1 - step(24, 50, d)) * step(0.003, 0.018, C) * (1 - step(0.09, 0.135, C)) * step(0.1, 0.22, o[0]) * (1 - step(0.96, 1, o[0]));
}
/** Skin that strays to yellow or green comes back towards common skin; pink skin, lips and blushed cheeks lie on the red side and are left alone. Gone before the far side of the colour circle, where it would jump. Hue in radians, even 0 to 1. */
export const EVEN = 58;
const evened = (h: number, even: number) => { let d = h / RAD - EVEN; if (d < -180) d += 360; return d > 0 ? -d * RAD * even * (1 - step(50, 100, d)) : 0; };
export const skinHold = (keep: number) => 1 - (1 - keep / 100) ** 1.6;

const inside = (c: RGB) => Math.min(c[0], c[1], c[2]) >= -1e-4 && Math.max(c[0], c[1], c[2]) <= 1.0001;
/** Oklab to sRGB, giving up colour in place of hue or lightness when the screen cannot show it. */
export function fit(o: RGB): RGB {
  const L = clamp01(o[0]); let c = oklabToLinear([L, o[1], o[2]]);
  if (!inside(c)) {
    let lo = 0, hi = 1; for (let i = 0; i < 10; i++) { const k = (lo + hi) / 2; if (inside(oklabToLinear([L, o[1] * k, o[2] * k]))) lo = k; else hi = k; }
    c = oklabToLinear([L, o[1] * lo, o[2] * lo]);
  }
  return [toSrgb(clamp01(c[0])), toSrgb(clamp01(c[1])), toSrgb(clamp01(c[2]))];
}

/** The wheels as numbers for the shader: a, b, light for each zone. */
export const wheelVectors = (g: Grade): Triple[] => g.wheels.map(([h, a, l]) => [(a / 100) * Math.cos(h * RAD), (a / 100) * Math.sin(h * RAD), l / 100]);
export const zonePivot = (g: Grade) => 0.569 + 0.0015 * g.balance;
export const usesOklab = (g: Grade) => !!(g.vibrance || g.skinHue || g.skinLight || g.skinEven || g.wheels.some((w) => w[1] || w[2]));

/** Everything after the look, on display sRGB. ref: the photo's own colour there, which tells where the skin is. */
export function gradeFn(g: Grade): (c: RGB, ref: RGB) => RGB {
  const ch = channelFns(g), sat = 1 + g.saturation / 100, vib = g.vibrance / 100, lab = usesOklab(g), W = wheelVectors(g), p = zonePivot(g), turn = 12 * RAD * (g.skinHue / 100), lift = 0.08 * (g.skinLight / 100), even = 0.8 * (g.skinEven / 100);
  return (c, ref) => {
    if (ch) c = [ch[0](c[0]), ch[1](c[1]), ch[2](c[2])];
    if (sat !== 1) { const o = srgbToOklab([clamp01(c[0]), clamp01(c[1]), clamp01(c[2])]); c = oklabToSrgb([o[0], o[1] * sat, o[2] * sat]); }
    c = [clamp01(c[0]), clamp01(c[1]), clamp01(c[2])];
    if (!lab) return c;
    let [L, a, b] = srgbToOklab(c); const w = vib || turn || lift || even ? skinMask(srgbToOklab(ref)) : 0;
    if (vib) { const k = 1 + 0.9 * vib * (1 - step(0.03, 0.18, Math.hypot(a, b))) * (1 - 0.5 * w); a *= k; b *= k; }
    const ws = 1 - step(0.15, p, L), wh = step(p, 0.95, L), wm = 1 - ws - wh, tint = 0.08 * step(0, 0.15, L) * (1 - step(0.94, 1, L)), light = 0.06 * step(0, 0.35, L) * (1 - step(0.72, 1, L));
    a += tint * (ws * W[0][0] + wm * W[1][0] + wh * W[2][0]); b += tint * (ws * W[0][1] + wm * W[1][1] + wh * W[2][1]); L += light * (ws * W[0][2] + wm * W[1][2] + wh * W[2][2]);
    if (w) { const t = (turn + (even ? evened(Math.atan2(b, a), even) : 0)) * w, cs = Math.cos(t), sn = Math.sin(t); [a, b] = [a * cs - b * sn, a * sn + b * cs]; L += lift * w; }
    return fit([L, a, b]);
  };
}

/** Pull the look's colour on skin back to the photo's own, keeping the look's light and shade. */
export function keepSkin(c: RGB, ref: RGB, hold: number): RGB {
  const r = srgbToOklab(ref), w = skinMask(r) * hold; if (!w) return c;
  const o = srgbToOklab(c); return fit([o[0], o[1] + (r[1] - o[1]) * w, o[2] + (r[2] - o[2]) * w]);
}
