/** The full-screen crop and straighten editor. */
import { cropSize, dragCrop, drawTurned, fitCrop, flipCrop, shapeCrop, swapCrop, turnCrop, turnedSize, wholePhoto, type Crop } from '../engine/crop.ts';

import { arrows } from './dom.ts';
const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const SHAPES: [string, string, number][] = [['free', 'Tự do', 0], ['photo', 'Như gốc', 0], ['1', '1:1', 1], ['4:5', '4:5', 4 / 5], ['9:16', '9:16', 9 / 16], ['5:4', '5:4', 5 / 4], ['4:3', '4:3', 4 / 3], ['3:2', '3:2', 3 / 2], ['16:9', '16:9', 16 / 9]];
/** The same shape lying down or standing up, when it has a button of its own. */
const partner = (id: string) => { const t = id.split(':').reverse().join(':'); return t !== id && SHAPES.some(([k]) => k === t) ? t : ''; };
const box = $<HTMLDialogElement>('cropBox'), view = $<HTMLCanvasElement>('cropView'), slide = $<HTMLInputElement>('angle'), done = $<HTMLButtonElement>('cropDone');

let img: HTMLCanvasElement | null = null, pw = 0, ph = 0, shape = 'free', ratio = 0, turning = 0, use: (c: Crop) => Promise<void> = async () => {};
let wish = wholePhoto(); // what the user last set by hand; the crop shown is this one, shaped and shrunk to fit, so straightening back to 0 gives it back
const size = () => turnedSize(wish, pw, ph);
const now = (): Crop => { const [W, H] = size(); return fitCrop(ratio ? shapeCrop(wish, ratio, W, H) : wish, W, H); };

/** Where the crop is on screen, and how many CSS pixels one photo pixel takes. */
function place() {
  const c = now(), [W, H] = size(), a = (c.angle * Math.PI) / 180, s = Math.sin(a), k = Math.cos(a), cw = view.clientWidth, ch = view.clientHeight, pad = 24;
  const z = Math.max(1e-3, Math.min((cw - 2 * pad) / (W * k + H * Math.abs(s)), (ch - 2 * pad) / (W * Math.abs(s) + H * k))), dx = (c.x - 0.5) * W * z, dy = (c.y - 0.5) * H * z, w = c.w * W * z, h = c.h * H * z;
  return { c, W, H, a, z, cw, ch, l: cw / 2 + dx * k - dy * s - w / 2, t: ch / 2 + dx * s + dy * k - h / 2, w, h };
}
function draw() {
  if (!box.open || !img || !view.clientWidth) return;
  const { c, W, H, a, z, cw, ch, l, t, w, h } = place(), d = Math.min(3, devicePixelRatio || 1), x = view.getContext('2d')!; view.width = Math.round(cw * d); view.height = Math.round(ch * d);
  x.scale(d, d); x.save(); x.translate(cw / 2, ch / 2); x.rotate(a); x.scale(z, z); x.translate(-W / 2, -H / 2); drawTurned(x, img, c, W, H); x.restore();
  x.fillStyle = 'rgb(60 60 60/.68)'; x.beginPath(); x.rect(0, 0, cw, ch); x.rect(l, t, w, h); x.fill('evenodd');
  const n = turning ? 8 : 3; x.strokeStyle = 'rgb(255 255 255/.5)'; x.lineWidth = 1; x.beginPath(); for (let i = 1; i < n; i++) { x.moveTo(l + (w * i) / n, t); x.lineTo(l + (w * i) / n, t + h); x.moveTo(l, t + (h * i) / n); x.lineTo(l + w, t + (h * i) / n); } x.stroke();
  x.strokeStyle = '#fff'; x.strokeRect(l, t, w, h); x.lineWidth = 4; x.beginPath(); const e = Math.min(22, w / 3, h / 3);
  for (const [px, sx] of [[l, 1], [l + w, -1]]) for (const [py, sy] of [[t, 1], [t + h, -1]]) { x.moveTo(px + sx * e, py); x.lineTo(px, py); x.lineTo(px, py + sy * e); }
  for (const py of [t, t + h]) { x.moveTo(l + w / 2 - e / 2, py); x.lineTo(l + w / 2 + e / 2, py); } for (const px of [l, l + w]) { x.moveTo(px, t + h / 2 - e / 2); x.lineTo(px, t + h / 2 + e / 2); } x.stroke();
  $('cropSize').textContent = cropSize(c, W, H).join(' × ');
}
function sync() {
  slide.value = String(wish.angle); const v = (wish.angle > 0 ? '+' : '') + wish.angle.toFixed(1).replace('.', ',') + '°'; $('angleOut').textContent = v; $('angleOut').classList.toggle('on', wish.angle !== 0); slide.setAttribute('aria-valuetext', v);
  for (const b of $('shapes').children as Iterable<HTMLElement>) b.setAttribute('aria-checked', String(b.dataset.id === shape)); draw();
}
new ResizeObserver(draw).observe(view);

for (const [id, text, r] of SHAPES) {
  const b = document.createElement('button'); b.textContent = text; b.dataset.id = id; b.setAttribute('role', 'radio'); $('shapes').append(b);
  b.onclick = () => { const c = now(), [W, H] = size(); if (id === 'free') wish = c; shape = id; ratio = id === 'photo' ? W / H : r && !partner(id) && c.w * W < c.h * H * 0.999 ? 1 / r : r; sync(); };
}
arrows($('shapes'));
const setAngle = (v: number) => { wish = { ...wish, angle: Math.round(v * 10) / 10 }; clearTimeout(turning); turning = window.setTimeout(() => { turning = 0; draw(); }, 500); sync(); };
slide.oninput = () => setAngle(+slide.value); $('angleOut').onclick = () => setAngle(0);
$('cropTurn').onclick = () => { wish = turnCrop(wish); if (ratio) ratio = 1 / ratio; shape = partner(shape) || shape; sync(); };
$('cropFlip').onclick = () => { wish = flipCrop(wish); sync(); };
$('cropSwap').onclick = () => { wish = swapCrop(wish, ...size()); if (ratio) ratio = 1 / ratio; shape = shape === 'photo' ? 'free' : partner(shape) || shape; sync(); };
$('cropReset').onclick = () => { wish = wholePhoto(); shape = 'free'; ratio = 0; sync(); };

let grab: { id: number; x: number; y: number; hx: number; hy: number; from: Crop; z: number } | null = null;
/** Which handle is under the pointer: -1, 0 or 1 across and down; 0, 0 is the inside; null is outside. */
function handle(x: number, y: number): [number, number] | null {
  const { l, t, w, h } = place(), out = 26; if (x < l - out || x > l + w + out || y < t - out || y > t + h + out) return null;
  const side = (v: number, n: number) => { const g = Math.min(24, n / 3); return v < g ? -1 : v > n - g ? 1 : 0; }; return [side(x - l, w), side(y - t, h)];
}
view.addEventListener('pointerdown', (e) => { if (grab) return; const q = handle(e.offsetX, e.offsetY); if (!q) return; view.setPointerCapture(e.pointerId); grab = { id: e.pointerId, x: e.offsetX, y: e.offsetY, hx: q[0], hy: q[1], from: now(), z: place().z }; });
view.addEventListener('pointermove', (e) => {
  if (!grab) { const q = handle(e.offsetX, e.offsetY); view.style.cursor = !q ? 'default' : !q[0] && !q[1] ? 'move' : !q[0] ? 'ns-resize' : !q[1] ? 'ew-resize' : q[0] === q[1] ? 'nwse-resize' : 'nesw-resize'; return; }
  if (e.pointerId !== grab.id) return; wish = dragCrop(grab.from, grab.hx, grab.hy, (e.offsetX - grab.x) / grab.z, (e.offsetY - grab.y) / grab.z, ratio, ...size()); draw();
});
for (const t of ['pointerup', 'pointercancel'] as const) view.addEventListener(t, (e) => { if (grab?.id === e.pointerId) grab = null; });
view.addEventListener('keydown', (e) => {
  const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d) return; e.preventDefault();
  const [W, H] = size(), s = Math.max(W, H) / 100; wish = e.shiftKey ? dragCrop(now(), Math.abs(d[0]), Math.abs(d[1]), d[0] * s, d[1] * s, ratio, W, H) : dragCrop(now(), 0, 0, d[0] * s, d[1] * s, ratio, W, H); draw();
});

export const closeCrop = () => box.close();
$('cropCancel').onclick = closeCrop; box.addEventListener('close', () => { img = null; grab = null; view.width = view.height = 0; });
box.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !(e.target as Element).closest('button')) { e.preventDefault(); done.click(); } });
done.onclick = async () => { const t = done.textContent; done.disabled = true; done.textContent = 'Đang cắt…'; await new Promise((r) => setTimeout(r, 30)); try { await use(now()); } finally { done.disabled = false; done.textContent = t; box.close(); } };
/** preview: a small copy of the whole photo; w, h: the photo's real size. */
export function editCrop(preview: HTMLCanvasElement, w: number, h: number, c: Crop | null, apply: (c: Crop) => Promise<void>) {
  img = preview; pw = w; ph = h; wish = c ?? wholePhoto(); shape = 'free'; ratio = 0; use = apply; if (!box.open) box.showModal(); sync(); view.focus({ preventScroll: true });
}
