/** Flat colours the looks are measured on: the 24 patches of a colour chart, and 12 skin tones (the 10 Monk tones and the chart's own two). */
import { deltaE2000, srgbToLab, toLinear, toSrgb, clamp01, type RGB } from '../src/engine/color.ts';
export const hex = (h: string): RGB => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as RGB;
export const CHART = '735244 c29682 627a9d 576c43 8580b1 67bdaa d67e2c 505ba6 c15a63 5e3c6c 9dbc40 e0a32e 383d96 469449 af363c e7c71f bb5695 0885a1 f3f3f2 c8c8c8 a0a0a0 7a7a79 555555 343434'.split(' ').map(hex);
export const SKIN = 'f6ede4 f3e7db f7ead0 eadaba d7bd96 a07e56 825c43 604134 3a312a 292420 c29682 735244'.split(' ').map(hex);
export const gainAll = (cs: RGB[], g: number) => cs.map((c) => c.map((v) => clamp01(toSrgb(toLinear(v) * g))) as RGB);
const meanL = (cs: RGB[]) => cs.reduce((s, c) => s + srgbToLab(c)[0], 0) / cs.length;
/** One gain in linear light on the whole chart, so its mean L* becomes `to`. */
export function matched(cs: RGB[], to: number): RGB[] { let lo = -4, hi = 4; for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; if (meanL(gainAll(cs, 2 ** m)) < to) lo = m; else hi = m; } return gainAll(cs, 2 ** lo); }
export const meanDE = (a: RGB[], b: RGB[]) => a.reduce((s, c, i) => s + deltaE2000(srgbToLab(c), srgbToLab(b[i])), 0) / a.length;
/** How different two looks are once their brightness is evened out. */
export const apart = (a: RGB[], b: RGB[]) => meanDE(a, matched(b, meanL(a)));
/** What a look does to skin: the worst turn of hue in degrees, the range of chroma ratios (both from Lab chroma 10 up), and for paler skin the worst shift in a*b*. */
export function skinShift(before: RGB[], after: RGB[]) {
  let hue = 0, min = 9, max = 0, pale = 0;
  before.forEach((c, i) => { const p = srgbToLab(c), q = srgbToLab(after[i]), C = Math.hypot(p[1], p[2]), D = Math.hypot(q[1], q[2]); if (C < 10) { pale = Math.max(pale, Math.hypot(p[1] - q[1], p[2] - q[2])); return; } let d = Math.abs(Math.atan2(p[2], p[1]) - Math.atan2(q[2], q[1])) * 180 / Math.PI; if (d > 180) d = 360 - d; hue = Math.max(hue, d); min = Math.min(min, D / C); max = Math.max(max, D / C); });
  return { hue, min, max, pale };
}
