/** Drawn 35 mm film canisters. The labels are designs of our own in colours that suit each film, not copies of real packaging. */
import type { Shelf } from '../engine/film.ts';

export interface Roll { id: string; brand: string; name: string; group: Shelf | 'cube' | 'none'; iso: number }
type Style = 'rings' | 'band' | 'half' | 'bars';
interface Paint { base: string; mark: string; ink: string; number: string; style: Style }
const p = (base: string, mark: string, ink: string, number: string, style: Style): Paint => ({ base, mark, ink, number, style });
/** First match wins, so a special film stands before its family. */
const PAINTS: [string, Paint][] = [
  ['kodak-portra-160', p('#efe9f2', '#7b5aa6', '#33224d', '#7b5aa6', 'half')], ['kodak-portra-400', p('#f3ece4', '#a0467e', '#3d1a33', '#a0467e', 'half')], ['kodak-portra-800', p('#ece9e4', '#2f5a8f', '#17304f', '#2f5a8f', 'half')],
  ['kodak-ektar', p('#b3202a', '#f3b431', '#fff4e2', '#f3b431', 'rings')], ['kodak-gold', p('#f2b51f', '#c4281f', '#ffffff', '#7a1410', 'band')], ['kodak-colorplus', p('#f4c22c', '#d2491d', '#ffffff', '#8c2410', 'band')], ['kodak-ultra-max', p('#f0b01c', '#23499b', '#ffffff', '#1d3a7a', 'band')],
  ['kodak-kodachrome', p('#cf2a1f', '#f4bc2a', '#fff3dc', '#ffd050', 'bars')], ['kodak-elite', p('#1c6ea6', '#f2b51f', '#ffffff', '#ffd050', 'bars')], ['kodak-ektachrome', p('#1f4f96', '#f2b51f', '#ffffff', '#ffd050', 'rings')], ['kodak-tri-x', p('#2b2a28', '#3f8f4e', '#ffffff', '#f2c14e', 'band')], ['kodak-t-max', p('#d9d6cf', '#2b2a28', '#ffffff', '#2b2a28', 'band')],
  ['fuji-velvia', p('#14603f', '#d8432f', '#ffffff', '#ffd9c9', 'bars')], ['fuji-provia', p('#1e6fa3', '#dfe9ee', '#ffffff', '#ffffff', 'rings')], ['fuji-astia', p('#c9577c', '#f7e3e8', '#ffffff', '#ffffff', 'rings')], ['fuji-fortia', p('#d6457f', '#ffd34d', '#ffffff', '#ffe58a', 'bars')], ['fuji-sensia', p('#3b9a8c', '#e9f3ef', '#17514a', '#ffffff', 'band')],
  ['fuji-pro', p('#eef1ec', '#1f7a4d', '#123f2a', '#1f7a4d', 'half')], ['fuji-neopan', p('#23282a', '#b9c2c0', '#ffffff', '#dfe6e4', 'rings')], ['fuji-superia', p('#1f8a4c', '#eef3ea', '#ffffff', '#ffffff', 'bars')],
  ['ilford-hp5', p('#f1f1ee', '#2f8a4e', '#ffffff', '#1d5c33', 'band')], ['ilford-fp4', p('#f1f1ee', '#2463a8', '#ffffff', '#184678', 'band')], ['ilford-xp2', p('#f1f1ee', '#6b4b9a', '#ffffff', '#4b3370', 'band')], ['ilford-delta', p('#e8e8e4', '#1d1d1d', '#1d1d1d', '#1d1d1d', 'rings')],
  ['agfa-vista', p('#d9391f', '#f6efe2', '#8f1f10', '#ffffff', 'band')], ['agfa-apx', p('#e9e4da', '#c9371f', '#2a2422', '#c9371f', 'half')], ['cinestill-800t', p('#1b1d22', '#d42c26', '#ffffff', '#ff5a4c', 'rings')], ['cinestill-50d', p('#e6eef2', '#2f8fb8', '#12394a', '#2f8fb8', 'rings')],
];
export const process = (r: Roll) => (r.id.includes('kodachrome') ? 'K-14' : r.group === 'slide' ? 'E-6' : r.group === 'bw' && r.id !== 'ilford-xp2' ? '' : 'C-41');
/** "Portra 160 NC" → title Portra NC, speed 160. */
export function nameParts(r: Roll) { const m = /^(.*?)\s*\b(\d{2,4}[A-Z]{0,2})\b\s*(.*)$/.exec(r.name); return m ? { title: [m[1] || r.brand, m[3]].filter(Boolean).join(' '), speed: m[2] } : { title: r.name, speed: String(r.iso || '') }; }

type Ctx = CanvasRenderingContext2D;
const TW = 960, TH = 500, FRONT = 330, FACE = 'Archivo, "Segoe UI", sans-serif';
function line(x: Ctx, s: string, weight: number, size: number, y: number, colour: string, max = FRONT, at = TW / 2) { x.font = `${weight} condensed ${size}px ${FACE}`; const w = x.measureText(s).width, k = Math.min(1, max / w); x.save(); x.translate(at, y); x.scale(Math.max(k, 0.72), 1); if (k < 0.72) x.scale(k / 0.72, k / 0.72); x.fillStyle = colour; x.fillText(s, 0, 0); x.restore(); }

/** The whole label laid flat: the front in the middle, the camera code and bar code round the back. */
function label(r: Roll): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = TW; c.height = TH; const x = c.getContext('2d')!; x.textAlign = 'center'; x.textBaseline = 'middle';
  if (r.group === 'none') { const g = x.createLinearGradient(0, 0, 0, TH); g.addColorStop(0, '#c9cbcc'); g.addColorStop(1, '#b3b6b8'); x.fillStyle = g; x.fillRect(0, 0, TW, TH); return c; }
  if (r.group === 'cube') { // a refilled canister with a strip of masking tape
    x.fillStyle = '#26282a'; x.fillRect(0, 0, TW, TH); x.save(); x.translate(TW / 2, TH / 2); x.rotate(-0.03); x.fillStyle = '#e8dcb8'; x.fillRect(-215, -92, 430, 184); x.restore();
    line(x, r.name, 700, 84, TH / 2 - 16, '#2a2622', 310); line(x, 'LUT', 600, 40, TH / 2 + 52, '#7b6f55'); return c;
  }
  const { base, mark, ink, number, style } = PAINTS.find(([k]) => r.id.startsWith(k))?.[1] ?? p('#e8e8e4', '#444', '#222', '#222', 'rings'), n = nameParts(r), foot = '135-36';
  x.fillStyle = base; x.fillRect(0, 0, TW, TH); x.fillStyle = mark;
  const brand = r.brand.toUpperCase();
  if (style === 'rings') { for (const [y, h] of [[26, 16], [52, 6], [TH - 42, 16], [TH - 58, 6]]) x.fillRect(0, y, TW, h); line(x, brand, 650, 40, 98, number); line(x, n.title.toUpperCase(), 800, 84, 172, ink); line(x, n.speed, 850, 190, 310, number); line(x, foot, 650, 36, 416, ink); }
  else if (style === 'band') { x.fillRect(0, 104, TW, 132); line(x, brand, 750, 46, 58, number); line(x, n.title.toUpperCase(), 800, 92, 174, ink); line(x, n.speed, 850, 186, 336, number); line(x, foot, 650, 38, 452, number); }
  else if (style === 'half') { x.fillRect(0, 262, TW, TH - 262); line(x, brand, 700, 42, 56, number); line(x, n.title.toUpperCase(), 800, 100, 142, ink); x.fillRect(TW / 2 - FRONT / 2, 212, FRONT, 5); line(x, n.speed, 850, 172, 358, '#ffffff'); line(x, foot, 650, 36, 462, '#ffffff'); }
  else { for (const s of [-1, 1]) { x.fillRect(TW / 2 + s * 206 - 22, 0, 44, TH); x.fillRect(TW / 2 + s * 246 - 6, 0, 12, TH); } line(x, brand, 700, 42, 60, number); line(x, n.title.toUpperCase(), 800, 88, 142, ink); line(x, n.speed, 850, 200, 290, number); line(x, foot, 650, 38, 432, ink); }
  for (let i = 0; i < 12; i++) { x.fillStyle = (r.iso * 7 + i * 5) % 3 ? '#d7dadb' : '#17181a'; x.fillRect(12 + (i % 2) * 52, 40 + Math.floor(i / 2) * 70, 50, 68); } // camera code
  x.fillStyle = '#fff'; x.fillRect(810, 90, 110, 320); x.fillStyle = '#151515'; for (let y = 104, i = 0; y < 392; i++) { const h = 3 + ((i * 7 + r.name.length * 3) % 4) * 2; x.fillRect(822, y, 86, h); y += h + 4 + (i % 3) * 2; }
  return c;
}
const kept = new Map<string, HTMLCanvasElement>();
/** Only a dozen labels stay in memory: each takes about 2 MB. */
function labelOf(r: Roll) { const key = r.id + r.name; let c = kept.get(key); if (c) kept.delete(key); else c = label(r); kept.set(key, c); if (kept.size > 14) { const [k, old] = kept.entries().next().value!; old.width = old.height = 0; kept.delete(k); } return c; }

/** Real proportions, in millimetres: the body is 25 wide and 47 tall, the film 35. */
export const BODY = { w: 25, h: 47, film: 35 };
/** Draw a canister standing with its foot centred on (cx, foot). u: pixels per millimetre; turn: radians the label is rolled away from the front. */
export function drawCanister(x: Ctx, r: Roll, cx: number, foot: number, u: number, turn: number, shadow = true) {
  const R = 12 * u, ry = R * 0.17, rim = 12.7 * u, rr = rim * 0.17, y1 = foot - rr, y0 = y1 - BODY.h * u, a = y0 + 2.6 * u, b = y1 - 2.6 * u;
  x.save(); x.translate(cx, 0);
  if (shadow) { x.save(); x.translate(0.8 * u, y1 + 0.4 * u); x.scale(1, 0.24); const g = x.createRadialGradient(0, 0, rim * 0.7, 0, 0, rim * 1.6); g.addColorStop(0, 'rgb(0 0 0/.5)'); g.addColorStop(1, 'rgb(0 0 0/0)'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, rim * 1.6, 0, 7); x.fill(); x.restore(); }
  const metal = x.createLinearGradient(-rim, 0, rim, 0); for (const [s, c] of [[0, '#5f6467'], [0.12, '#aab0b3'], [0.28, '#f7f9fa'], [0.42, '#b9bfc2'], [0.68, '#8b9194'], [0.86, '#dfe3e5'], [1, '#62676a']] as const) metal.addColorStop(s, c);
  const tube = (q: number, e: number, top: number, bottom: number) => { x.beginPath(); x.ellipse(0, top, q, e, 0, Math.PI, 0, true); x.lineTo(q, bottom); x.ellipse(0, bottom, q, e, 0, 0, Math.PI); x.closePath(); };
  x.fillStyle = metal; tube(rim, rr, b, y1); x.fill();
  // the label, one column at a time, each taken from where it sits on the round body
  const tex = labelOf(r), step = Math.max(0.5, Math.min(1, R / 60)), h = b - a; x.save(); tube(R + 0.3, ry, a, b); x.clip();
  for (let s = -R; s < R; s += step) {
    const q = Math.max(-1, Math.min(1, (s + step / 2) / R)), t = Math.asin(q), from = ((((t + turn) / (2 * Math.PI) + 0.5) % 1) + 1) % 1, wide = Math.min(TW / 6, (step / R / Math.max(0.08, Math.cos(t)) / (2 * Math.PI)) * TW);
    x.drawImage(tex, Math.min(TW - 1, from * TW), 0, Math.max(1, Math.min(wide, TW - from * TW)), TH, s, a + ry * Math.cos(t), step + 0.6, h);
  }
  x.restore();
  const shade = x.createLinearGradient(-R, 0, R, 0); for (const [s, c] of [[0, 'rgb(0 0 0/.62)'], [0.14, 'rgb(0 0 0/.16)'], [0.24, 'rgb(255 255 255/.34)'], [0.33, 'rgb(255 255 255/.05)'], [0.58, 'rgb(0 0 0/.04)'], [0.84, 'rgb(0 0 0/.34)'], [0.94, 'rgb(0 0 0/.5)'], [1, 'rgb(0 0 0/.72)']] as const) shade.addColorStop(s, c);
  x.fillStyle = shade; tube(R + 0.5, ry, a, b); x.fill();
  x.fillStyle = metal; tube(rim, rr, y0, a + 0.2 * u); x.fill();
  const lid = x.createLinearGradient(-rim, y0 - rr, rim, y0 + rr); lid.addColorStop(0, '#f4f6f7'); lid.addColorStop(0.5, '#a9afb2'); lid.addColorStop(1, '#e3e7e9'); x.fillStyle = lid; x.beginPath(); x.ellipse(0, y0, rim, rr, 0, 0, 7); x.fill();
  x.fillStyle = 'rgb(30 34 36/.4)'; x.beginPath(); x.ellipse(0, y0 + 0.1 * u, rim * 0.86, rr * 0.84, 0, 0, 7); x.fill(); x.fillStyle = lid; x.beginPath(); x.ellipse(0, y0 + 0.5 * u, rim * 0.82, rr * 0.78, 0, 0, 7); x.fill();
  const k = 5 * u, e = k * 0.17, hub = x.createLinearGradient(-k, 0, k, 0); hub.addColorStop(0, '#0c0c0d'); hub.addColorStop(0.3, '#55585a'); hub.addColorStop(0.6, '#1d1e20'); hub.addColorStop(1, '#08080a'); x.fillStyle = hub; tube(k, e, y0 - 3.4 * u, y0 + 0.3 * u); x.fill();
  x.fillStyle = '#35383a'; x.beginPath(); x.ellipse(0, y0 - 3.4 * u, k, e, 0, 0, 7); x.fill(); x.fillStyle = '#0a0a0b'; x.beginPath(); x.ellipse(0, y0 - 3.4 * u, k * 0.62, e * 0.62, 0, 0, 7); x.fill();
  x.restore();
}
