/** Colour wheels: one wheel, three zones. The sliders beside it do the same without dragging. */
import type { Triple } from '../engine/grade.ts';
import { choice, el } from './dom.ts';
import { grabs, slider, syncs } from './controls.ts';

export interface WheelHooks { get: () => Triple[]; set: (w: Triple[]) => void; balance: () => number; setBalance: (v: number) => void; live: () => void; done: () => void }
export function wheelEditor(h: WheelHooks) {
  let zone = 0; const dot = el('i'), wheel = el('div', { id: 'wheel', tabIndex: 0 }, dot); wheel.setAttribute('role', 'application'); wheel.setAttribute('aria-label', 'Bánh xe màu. Kéo để pha màu, phím mũi tên để dời.');
  const now = () => h.get()[zone], put = (k: 0 | 1 | 2, v: number) => h.set(h.get().map((w, i) => (i === zone ? (w.map((x, j) => (j === k ? v : x)) as Triple) : w)));
  const sync = () => { const [hue, amount] = now(), a = (hue * Math.PI) / 180; dot.style.left = 50 + (Math.cos(a) * amount) / 2 + '%'; dot.style.top = 50 - (Math.sin(a) * amount) / 2 + '%'; };
  const setXY = (x: number, y: number) => { const r = Math.min(100, Math.hypot(x, y)); if (r) put(0, ((Math.round((Math.atan2(y, x) * 180) / Math.PI) % 360) + 360) % 360); put(1, Math.round(r)); for (const s of syncs) s(); h.live(); };
  const xy = () => { const [hue, r] = now(), a = (hue * Math.PI) / 180; return [r * Math.cos(a), r * Math.sin(a)]; };
  let grab: { id: number; x: number; y: number; from: number[] } | null = null; grabs.push(() => { grab = null; });
  wheel.addEventListener('pointerdown', (e) => { if (grab || e.button) return; e.preventDefault(); wheel.focus({ preventScroll: true }); wheel.setPointerCapture(e.pointerId); grab = { id: e.pointerId, x: e.clientX, y: e.clientY, from: xy() }; });
  wheel.addEventListener('pointermove', (e) => { if (grab?.id !== e.pointerId) return; const k = 200 / wheel.clientWidth; setXY(grab.from[0] + (e.clientX - grab.x) * k, grab.from[1] - (e.clientY - grab.y) * k); });
  for (const t of ['pointerup', 'pointercancel'] as const) wheel.addEventListener(t, (e) => { if (grab?.id === e.pointerId) { grab = null; h.done(); } });
  wheel.addEventListener('dblclick', () => { put(1, 0); for (const s of syncs) s(); h.done(); });
  wheel.addEventListener('keydown', (e) => { const d = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, 2], ArrowDown: [0, -2] }[e.key]; if (d) { e.preventDefault(); e.stopPropagation(); const [x, y] = xy(); setXY(x + d[0], y + d[1]); } }); wheel.addEventListener('keyup', () => h.done());
  const pick = choice('Vùng', [['0', 'Vùng tối'], ['1', 'Vùng giữa'], ['2', 'Vùng sáng']], () => String(zone), (v) => { zone = +v; for (const s of syncs) s(); }); pick.box.classList.add('three'); syncs.push(sync);
  const rainbow = 'linear-gradient(90deg,#e0708f,#d98a3c,#a8a02c,#3fae6c,#2fa9b8,#5d8de0,#a878d8,#e0708f)', deg = (v: number) => v + '°';
  return [pick.box, el('div', { className: 'wheelRow' }, wheel, el('div', {},
    slider({ id: 'wheelHue', label: 'Màu', min: 0, max: 359, get: () => now()[0], set: (v) => put(0, v), base: () => 0, show: deg, track: rainbow, step: 5 }),
    slider({ id: 'wheelAmount', label: 'Đậm', min: 0, max: 100, get: () => now()[1], set: (v) => put(1, v), base: () => 0, step: 2 }))),
    slider({ id: 'wheelLight', label: 'Độ sáng của vùng', min: -100, max: 100, get: () => now()[2], set: (v) => put(2, v), base: () => 0, step: 2 }),
    slider({ id: 'balance', label: 'Nghiêng về tối / sáng', min: -100, max: 100, get: h.balance, set: h.setBalance, base: () => 0, step: 2 })];
}
