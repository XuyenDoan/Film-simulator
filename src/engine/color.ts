export type RGB = [number, number, number];

export const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
export const toSrgb = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

// Linear sRGB (D65) -> XYZ D50 (Bradford), and its inverse.
const M = [0.4360747, 0.3850649, 0.1430804, 0.2225045, 0.7168786, 0.0606169, 0.0139322, 0.0971045, 0.7141733];
const I = [3.1338561, -1.6168667, -0.4906146, -0.9787684, 1.9161415, 0.033454, 0.0719453, -0.2289914, 1.4052427];
const W: RGB = [0.96422, 1, 0.82521];
const f = (t: number) => (t > 216 / 24389 ? Math.cbrt(t) : (t * 24389 / 27 + 16) / 116);
const g = (t: number) => (t > 6 / 29 ? t ** 3 : (116 * t - 16) * 27 / 24389);

/** sRGB 0..1 -> CIE Lab D50 */
export function srgbToLab(c: RGB): RGB {
  const r = toLinear(c[0]), gr = toLinear(c[1]), b = toLinear(c[2]);
  const x = f((M[0] * r + M[1] * gr + M[2] * b) / W[0]);
  const y = f(M[3] * r + M[4] * gr + M[5] * b);
  const z = f((M[6] * r + M[7] * gr + M[8] * b) / W[2]);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

/** CIE Lab D50 -> sRGB, clipped to 0..1 */
export function labToSrgb(l: RGB): RGB {
  const fy = (l[0] + 16) / 116;
  const x = g(fy + l[1] / 500) * W[0], y = g(fy), z = g(fy - l[2] / 200) * W[2];
  return [
    toSrgb(clamp01(I[0] * x + I[1] * y + I[2] * z)),
    toSrgb(clamp01(I[3] * x + I[4] * y + I[5] * z)),
    toSrgb(clamp01(I[6] * x + I[7] * y + I[8] * z)),
  ];
}

export function linearToOklab(c: RGB): RGB {
  const l = Math.cbrt(0.4122214708 * c[0] + 0.5363325363 * c[1] + 0.0514459929 * c[2]);
  const m = Math.cbrt(0.2119034982 * c[0] + 0.6806995451 * c[1] + 0.1073969566 * c[2]);
  const s = Math.cbrt(0.0883024619 * c[0] + 0.2817188376 * c[1] + 0.6299787005 * c[2]);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}
export const srgbToOklab = (c: RGB): RGB => linearToOklab([toLinear(c[0]), toLinear(c[1]), toLinear(c[2])]);

/** Not clipped: values outside 0..1 are colours the screen cannot show. */
export function oklabToLinear(o: RGB): RGB {
  const l = (o[0] + 0.3963377774 * o[1] + 0.2158037573 * o[2]) ** 3;
  const m = (o[0] - 0.1055613458 * o[1] - 0.0638541728 * o[2]) ** 3;
  const s = (o[0] - 0.0894841775 * o[1] - 1.291485548 * o[2]) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
}
export function oklabToSrgb(o: RGB): RGB { const c = oklabToLinear(o); return [toSrgb(clamp01(c[0])), toSrgb(clamp01(c[1])), toSrgb(clamp01(c[2]))]; }

/** CIEDE2000 between two Lab colours */
export function deltaE2000(a: RGB, b: RGB): number {
  const R = Math.PI / 180;
  const Cm = (Math.hypot(a[1], a[2]) + Math.hypot(b[1], b[2])) / 2;
  const G = 0.5 * (1 - Math.sqrt(Cm ** 7 / (Cm ** 7 + 25 ** 7)));
  const a1 = a[1] * (1 + G), a2 = b[1] * (1 + G);
  const C1 = Math.hypot(a1, a[2]), C2 = Math.hypot(a2, b[2]);
  const hue = (y: number, x: number) => (x === 0 && y === 0 ? 0 : (Math.atan2(y, x) / R + 360) % 360);
  const h1 = hue(a[2], a1), h2 = hue(b[2], a2);
  let dh = h2 - h1;
  if (C1 * C2 === 0) dh = 0; else if (dh > 180) dh -= 360; else if (dh < -180) dh += 360;
  const dL = b[0] - a[0], dC = C2 - C1, dH = 2 * Math.sqrt(C1 * C2) * Math.sin((dh * R) / 2);
  const L = (a[0] + b[0]) / 2, C = (C1 + C2) / 2;
  let h = h1 + h2;
  if (C1 * C2 !== 0) h = Math.abs(h1 - h2) <= 180 ? h / 2 : h < 360 ? (h + 360) / 2 : (h - 360) / 2;
  const T = 1 - 0.17 * Math.cos((h - 30) * R) + 0.24 * Math.cos(2 * h * R) + 0.32 * Math.cos((3 * h + 6) * R) - 0.2 * Math.cos((4 * h - 63) * R);
  const SL = 1 + (0.015 * (L - 50) ** 2) / Math.sqrt(20 + (L - 50) ** 2), SC = 1 + 0.045 * C, SH = 1 + 0.015 * C * T;
  const RT = -2 * Math.sqrt(C ** 7 / (C ** 7 + 25 ** 7)) * Math.sin(60 * R * Math.exp(-(((h - 275) / 25) ** 2)));
  return Math.sqrt((dL / SL) ** 2 + (dC / SC) ** 2 + (dH / SH) ** 2 + RT * (dC / SC) * (dH / SH));
}
