/** What goes around and on top of the finished picture: film edge, instant-photo card, white border, date stamp, shooting data. */
import type { Shot } from './files.ts';

export const FRAMES = [['none', 'Không khung'], ['film', 'Film 35mm'], ['instant', 'Polaroid'], ['white', 'Viền trắng']] as const;
export type FrameKind = (typeof FRAMES)[number][0];
export interface Finish { frame: FrameKind; stamp: boolean; day: string; caption: boolean }
export const noFinish = (): Finish => ({ frame: 'none', stamp: false, day: '', caption: false });
export function sanitizeFinish(x: unknown): Finish {
  const o = (x && typeof x === 'object' ? x : {}) as Record<string, unknown>;
  return { frame: FRAMES.find(([k]) => k === o.frame)?.[0] ?? 'none', stamp: o.stamp === true, day: '', caption: o.caption === true };
}
export const active = (f: Finish) => f.frame !== 'none' || f.stamp || f.caption;

/** "Nikon Z50II · 35mm · f/1.7 · 1/250s · ISO 400", from whatever the camera wrote. */
export function captionOf(s: Shot | null): string {
  if (!s) return '';
  const n = (v: number) => String(Math.round(v * 10) / 10), t = s.seconds;
  return [s.camera, s.focal && n(s.focal) + 'mm', s.aperture && 'f/' + n(s.aperture), t && (t < 0.3 ? `1/${Math.round(1 / t)}s` : n(t) + 's'), s.iso && 'ISO ' + s.iso].filter(Boolean).join(' · ');
}
/** Compact cameras print year, month, day: '26 12 23. `fallback` (yyyy-mm-dd) is for photos that carry no date. */
export function stampOf(s: Shot | null, fallback: string): string {
  const m = /^(\d{4})[-:](\d\d)[-:](\d\d)/.exec(s?.taken || fallback); return m ? `'${m[1].slice(2)} ${m[2]} ${m[3]}` : '';
}

export interface Margins { l: number; t: number; r: number; b: number }
/** Space around a w x h photo, in photo pixels. A 35mm frame is 24 mm on its short side, on film 35 mm wide. */
export function margins(w: number, h: number, f: Finish, s: Shot | null): Margins {
  const a = Math.min(w, h), m = (l: number, t: number, r: number, b: number) => ({ l: Math.round(l * a), t: Math.round(t * a), r: Math.round(r * a), b: Math.round(b * a) }), text = f.caption && captionOf(s) !== '';
  if (f.frame === 'film') return w >= h ? m(1.2 / 24, 5.5 / 24, 1.2 / 24, 5.5 / 24) : m(5.5 / 24, 1.2 / 24, 5.5 / 24, 1.2 / 24);
  if (f.frame === 'instant') return m(0.06, 0.06, 0.06, 0.23);
  if (f.frame === 'white') return m(0.05, 0.05, 0.05, text ? 0.12 : 0.05);
  return m(0, 0, 0, text ? 0.08 : 0);
}

type Ctx = CanvasRenderingContext2D;
const FONT = 'Archivo, "Segoe UI", sans-serif', AMBER = '#f0a43a', PENCIL = '#d3211b';
function round(x: Ctx, l: number, t: number, w: number, h: number, r: number) { x.moveTo(l + r, t); x.arcTo(l + w, t, l + w, t + h, r); x.arcTo(l + w, t + h, l, t + h, r); x.arcTo(l, t + h, l, t, r); x.arcTo(l, t, l + w, t, r); x.closePath(); }
function fitText(x: Ctx, s: string, weight: number, size: number, max: number) { x.font = `${weight} ${size}px ${FONT}`; const w = x.measureText(s).width; if (w > max) x.font = `${weight} ${(size * max) / w}px ${FONT}`; }

/** A piece of 35mm film from (0,0): w long, u pixels per millimetre, with holes punched to `paper`. */
export function filmEdge(x: Ctx, w: number, u: number, paper: string, top: string, bottom: string, number: string) {
  const n = Math.max(2, Math.round(w / u / 4.75)), pitch = w / n;
  x.fillStyle = paper; x.beginPath();
  for (let i = 0; i < n; i++) for (const y of [2, 30.2]) round(x, (i + 0.5) * pitch - 0.99 * u, y * u, 1.98 * u, 2.8 * u, 0.5 * u);
  x.fill();
  x.fillStyle = AMBER; x.textBaseline = 'middle'; x.textAlign = 'left'; fitText(x, top, 700, 1.5 * u, w * 0.6); x.fillText(top, 2 * u, 1.05 * u);
  x.font = `700 ${1.5 * u}px ${FONT}`; x.textAlign = 'right'; x.fillText(number, w - 2 * u, 1.05 * u);
  x.textAlign = 'left'; x.fillText(number && number + 'A', 2 * u, 33.95 * u);
  if (bottom) { x.textAlign = 'right'; fitText(x, bottom, 600, 1.4 * u, w * 0.75); x.fillText(bottom, w - 2 * u, 33.95 * u); }
}

const SEGMENTS: Record<string, string> = { 0: 'abcdef', 1: 'bc', 2: 'abdeg', 3: 'abcdg', 4: 'bcfg', 5: 'acdfg', 6: 'acdefg', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };
/** Glowing seven-segment digits, right-aligned to x = 0 with their feet on y = 0. */
function digits(x: Ctx, text: string, h: number, k: number) {
  const w = h * 0.56, t = h * 0.13, gap = h * 0.24, wide = (c: string) => (c === ' ' ? w * 0.6 : c === "'" ? t : w) + gap;
  let at = -[...text].reduce((s, c) => s + wide(c), -gap);
  const bar = (x0: number, y0: number, x1: number, y1: number) => { const dx = Math.sign(x1 - x0) * t * 0.32, dy = Math.sign(y1 - y0) * t * 0.32; x.moveTo(x0 + dx, y0 + dy); x.lineTo(x1 - dx, y1 - dy); };
  x.save(); x.transform(1, 0, -0.08, 1, 0, 0); x.beginPath();
  for (const c of text) {
    const l = at + t / 2, r = at + w - t / 2, m = -h / 2, u = -h + t / 2, d = -t / 2;
    if (c === "'") bar(l, u - t / 2, l, u + h * 0.24);
    for (const s of SEGMENTS[c] ?? '') ({ a: () => bar(l, u, r, u), b: () => bar(r, u, r, m), c: () => bar(r, m, r, d), d: () => bar(l, d, r, d), e: () => bar(l, m, l, d), f: () => bar(l, u, l, m), g: () => bar(l, m, r, m) })[s]!();
    at += wide(c);
  }
  x.lineWidth = t; x.lineCap = 'butt'; x.strokeStyle = '#ff7a1f'; x.shadowColor = '#ff4a00'; x.shadowBlur = h * 0.45 * k; x.stroke(); x.shadowBlur = h * 0.12 * k; x.strokeStyle = '#ffa04a'; x.stroke(); x.restore();
}

export interface Label { film: string; number: number }
/** Draw everything but the photo, whose top-left corner is at (0,0). k: output pixels per unit; bleed: overlap onto the photo that hides seams. */
export function drawFinish(x: Ctx, w: number, h: number, f: Finish, s: Shot | null, label: Label, k = 1, bleed = 0) {
  const m = margins(w, h, f, s), a = Math.min(w, h), W = w + m.l + m.r, H = h + m.t + m.b, text = f.caption ? captionOf(s) : '', number = String(label.number || 1);
  x.save();
  if (m.l || m.t || m.b) {
    x.fillStyle = f.frame === 'film' ? '#0d0c0b' : f.frame === 'instant' ? '#f5f3ee' : '#ffffff';
    x.beginPath(); x.rect(-m.l, -m.t, W, H); x.rect(bleed, bleed, w - 2 * bleed, h - 2 * bleed); x.fill('evenodd');
  }
  if (f.frame === 'film') {
    x.save(); const across = w >= h; if (across) x.translate(-m.l, -m.t); else { x.translate(w + m.r, -m.t); x.rotate(Math.PI / 2); }
    filmEdge(x, across ? W : H, a / 24, '#ffffff', label.film.toUpperCase(), text, number); x.restore();
  } else if (text) {
    x.fillStyle = '#333'; x.textAlign = 'center'; x.textBaseline = 'middle'; fitText(x, text, 500, a * (f.frame === 'instant' ? 0.042 : 0.034), w * 0.96); x.fillText(text, w / 2, h + m.b / 2);
  }
  if (f.frame === 'instant') { x.strokeStyle = 'rgb(0 0 0/.16)'; x.lineWidth = Math.max(1 / k, a * 0.0015); x.strokeRect(0, 0, w, h); }
  const day = f.stamp ? stampOf(s, f.day) : '';
  if (day) { x.translate(w - a * 0.06, h - a * 0.06); digits(x, day, a * 0.048, k); }
  x.restore();
}

export interface Print { canvas: HTMLCanvasElement; marked: boolean }
/** The whole roll on one sheet: strips of film on white, chosen frames ringed in red pencil. u: pixels per millimetre. */
export function contactSheet(prints: Print[], film: string, note: string, u = 14): HTMLCanvasElement {
  const n = prints.length, cols = n > 16 ? 6 : n > 6 ? 4 : Math.min(n, 3), rows = Math.ceil(n / cols), edge = 8, head = 12, c = document.createElement('canvas');
  c.width = (cols * 38 + 2 * edge) * u; c.height = (head + rows * 38 - 3 + edge) * u;
  const x = c.getContext('2d'); if (!x) throw new Error('Không đủ bộ nhớ để tạo tờ contact sheet.');
  x.fillStyle = '#f4f4f2'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#171717'; x.textBaseline = 'middle';
  x.textAlign = 'left'; fitText(x, film, 800, 4.6 * u, cols * 20 * u); x.fillText(film, edge * u, 7 * u); x.textAlign = 'right'; fitText(x, note, 500, 3 * u, cols * 16 * u); x.fillText(note, c.width - edge * u, 7 * u);
  prints.forEach((p, i) => {
    const col = i % cols, row = (i - col) / cols, k = Math.min(36 / p.canvas.width, 24 / p.canvas.height) * u, w = p.canvas.width * k, h = p.canvas.height * k;
    x.save(); x.translate((edge + col * 38) * u, (head + row * 38) * u); x.fillStyle = '#0d0c0b'; x.fillRect(0, 0, 38 * u + (col < cols - 1 && i < n - 1 ? 1 : 0), 35 * u);
    filmEdge(x, 38 * u, u, '#f4f4f2', film.toUpperCase(), '', String(i + 1)); x.imageSmoothingQuality = 'high'; x.drawImage(p.canvas, 19 * u - w / 2, 17.5 * u - h / 2, w, h); x.restore();
  });
  prints.forEach((p, i) => {
    if (!p.marked) return; const col = i % cols, row = (i - col) / cols;
    x.save(); x.translate((edge + col * 38 - 1) * u, (head + row * 38 + 3) * u); x.scale((40 * u) / 140, (29 * u) / 130); const ring = new Path2D(RING); x.lineWidth = 3.4; x.lineCap = 'round'; x.strokeStyle = PENCIL; x.stroke(ring); x.restore();
  });
  return c;
}
export const RING = 'M22 9C58 1 108 3 128 13c12 9 11 88 3 104-14 13-98 14-118 5C2 108 3 30 9 16c7-9 44-14 84-12';
