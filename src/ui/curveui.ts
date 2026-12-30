/** The curve editor: tap to add a point, drag to move it; every move also has a button. */
import { CHANNELS, curveFn, isStraight, POINT_GAP, POINT_MAX, STRAIGHT, type Curves } from '../engine/grade.ts';
import { choice, dpr, el } from './dom.ts';
import { grabs } from './controls.ts';

export interface CurveHooks { get: () => Curves; set: (c: Curves) => void; live: () => void; done: () => void; soon: () => void; /** the tone the whole look gives, drawn behind */ behind: () => ((v: number) => number[]) | null }
type Channel = (typeof CHANNELS)[number];
const NAMES: [Channel, string][] = [['all', 'Chung'], ['red', 'Đỏ'], ['green', 'Lục'], ['blue', 'Lam']], INK: Record<Channel, string> = { all: '#171717', red: '#c5332a', green: '#2f8a3c', blue: '#2f5fc9' }, REACH = 22;

export function curveEditor(h: CurveHooks) {
  let ch: Channel = 'all', at = -1; // the chosen point
  const view = el('canvas', { id: 'curve', tabIndex: 0 }); view.setAttribute('role', 'application'); view.setAttribute('aria-label', 'Đường cong. Chạm để thêm điểm, kéo để dời; phím mũi tên dời điểm đang chọn, Delete để xóa.');
  const say = el('span', { className: 'point' }); say.setAttribute('aria-live', 'polite');
  const points = () => h.get()[ch], pad = 11, box = () => ({ w: Math.max(1, view.clientWidth - 2 * pad), h: Math.max(1, view.clientHeight - 2 * pad) });
  const spot = (i: number) => { const p = points(), { w, h: t } = box(); return [pad + (p[2 * i] / 255) * w, pad + (1 - p[2 * i + 1] / 255) * t]; };
  const put = (p: number[]) => { h.set({ ...h.get(), [ch]: p }); draw(); h.live(); };
  /** A point keeps its place in the row: it stops short of its neighbours. */
  function moveTo(i: number, x: number, y: number) { const p = [...points()], n = p.length / 2, lo = i ? p[2 * i - 2] + POINT_GAP : 0, hi = i < n - 1 ? p[2 * i + 2] - POINT_GAP : 255; p[2 * i] = Math.max(lo, Math.min(hi, Math.round(x))); p[2 * i + 1] = Math.max(0, Math.min(255, Math.round(y))); put(p); }
  function add(x: number, y: number): boolean { const p = [...points()], n = p.length / 2; if (n >= POINT_MAX) return false; let i = 0; while (i < n && p[2 * i] < x) i++; if ((i && x - p[2 * i - 2] < POINT_GAP) || (i < n && p[2 * i] - x < POINT_GAP)) return false; p.splice(2 * i, 0, Math.round(x), Math.round(y)); at = i; put(p); return true; }
  const remove = () => { const p = [...points()], n = p.length / 2; if (at <= 0 || at >= n - 1) return; p.splice(2 * at, 2); at = Math.min(at, p.length / 2 - 1); put(p); h.done(); };
  function draw() {
    const w = view.clientWidth, t = view.clientHeight, k = dpr(), p = points(), n = p.length / 2; if (at >= n) at = -1;
    say.textContent = at < 0 ? 'Chạm vào đường để thêm điểm' : `Điểm ${at + 1}/${n}: vào ${p[2 * at]}, ra ${p[2 * at + 1]}`; drop.disabled = at <= 0 || at >= n - 1; back.disabled = isStraight(p) && n === 2; for (const b of moves) b.disabled = at < 0; if (!w) return;
    view.width = w * k; view.height = t * k; const x = view.getContext('2d')!, b = box(), X = (v: number) => pad + v * b.w, Y = (v: number) => pad + (1 - v) * b.h; x.scale(k, k);
    x.strokeStyle = '#d0d0d0'; x.lineWidth = 1; x.beginPath(); for (let i = 0; i <= 4; i++) { x.moveTo(X(i / 4), Y(0)); x.lineTo(X(i / 4), Y(1)); x.moveTo(X(0), Y(i / 4)); x.lineTo(X(1), Y(i / 4)); } x.moveTo(X(0), Y(0)); x.lineTo(X(1), Y(1)); x.stroke();
    const f = h.behind(); if (f) { x.save(); x.globalCompositeOperation = 'multiply'; x.lineWidth = 1.5; const rows = Array.from({ length: 65 }, (_, i) => f(i / 64)); ['#eeb0aa', '#abd6b0', '#aec3ee'].forEach((c, q) => { x.strokeStyle = c; x.beginPath(); rows.forEach((r, i) => x.lineTo(X(i / 64), Y(r[q]))); x.stroke(); }); x.restore(); }
    for (const c of CHANNELS) { if (c !== ch && isStraight(h.get()[c])) continue; const g = curveFn(h.get()[c]); x.strokeStyle = INK[c]; x.globalAlpha = c === ch ? 1 : 0.35; x.lineWidth = c === ch ? 2.5 : 1.5; x.beginPath(); for (let i = 0; i <= 96; i++) x.lineTo(X(i / 96), Y(g(i / 96))); x.stroke(); } x.globalAlpha = 1;
    for (let i = 0; i < n; i++) { const [a, c] = spot(i); x.beginPath(); x.arc(a, c, i === at ? 8 : 6, 0, 7); x.fillStyle = i === at ? INK[ch] : '#fff'; x.fill(); x.lineWidth = 2; x.strokeStyle = INK[ch]; x.stroke(); }
  }
  let grab: { id: number; x: number; y: number; px: number; py: number; moved: boolean } | null = null; grabs.push(() => { grab = null; });
  view.addEventListener('pointerdown', (e) => {
    if (grab || e.button) return; e.preventDefault(); view.focus({ preventScroll: true }); view.setPointerCapture(e.pointerId); const p = points(), n = p.length / 2, b = box(); let best = -1, d = REACH;
    for (let i = 0; i < n; i++) { const [x, y] = spot(i), q = Math.hypot(x - e.offsetX, y - e.offsetY); if (q < d) { d = q; best = i; } }
    if (best < 0) { const x = ((e.offsetX - pad) / b.w) * 255; if (!add(x, curveFn(p)(Math.max(0, Math.min(1, x / 255))) * 255)) { best = [...Array(n).keys()].sort((i, j) => Math.abs(p[2 * i] - x) - Math.abs(p[2 * j] - x))[0]; at = best; } } else at = best;
    const q = points(); grab = { id: e.pointerId, x: e.offsetX, y: e.offsetY, px: q[2 * at], py: q[2 * at + 1], moved: false }; draw();
  });
  view.addEventListener('pointermove', (e) => {
    if (grab?.id !== e.pointerId) return; const b = box(); if (!grab.moved && Math.hypot(e.offsetX - grab.x, e.offsetY - grab.y) < 3) return; grab.moved = true;
    if (e.pointerType === 'mouse' && at > 0 && at < points().length / 2 - 1 && (e.offsetY < -30 || e.offsetY > view.clientHeight + 30)) { grab = null; return remove(); } // pulled right out of the box
    moveTo(at, grab.px + ((e.offsetX - grab.x) / b.w) * 255, grab.py - ((e.offsetY - grab.y) / b.h) * 255);
  });
  for (const t of ['pointerup', 'pointercancel'] as const) view.addEventListener(t, (e) => { if (grab?.id === e.pointerId) { grab = null; h.done(); } });
  view.addEventListener('keydown', (e) => {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; if (d && at >= 0) { e.preventDefault(); e.stopPropagation(); const p = points(), k = e.shiftKey ? 10 : 1; moveTo(at, p[2 * at] + d[0] * k, p[2 * at + 1] + d[1] * k); h.soon(); }
    else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); remove(); }
  });
  const button = (text: string, label: string, act: () => void) => { const b = el('button', { textContent: text, onclick: act }); b.setAttribute('aria-label', label); return b; };
  const by = (dx: number, dy: number) => () => { const p = points(); moveTo(at, p[2 * at] + dx, p[2 * at + 1] + dy); h.soon(); };
  const moves = [button('Tối', 'Kéo điểm xuống, tối hơn', by(0, -3)), button('Sáng', 'Kéo điểm lên, sáng hơn', by(0, 3))], drop = button('Xóa điểm', 'Xóa điểm đang chọn', remove), back = button('Thẳng lại', 'Đưa kênh này về đường thẳng', () => { at = -1; put([...STRAIGHT]); h.done(); });
  /** The next point; from the last one, a new one in the widest gap. */
  const next = button('Điểm ›', 'Chọn điểm tiếp theo hoặc thêm điểm', () => { const p = points(), n = p.length / 2; if (n === 2 && at !== 0) { add(128, curveFn(p)(128 / 255) * 255); h.done(); } else { at = (at + 1) % n; } draw(); });
  const pick = choice('Kênh màu', NAMES, () => ch, (id) => { ch = id as Channel; at = -1; draw(); }); pick.box.classList.add('four');
  new ResizeObserver(draw).observe(view);
  return { nodes: [pick.box, view, say, el('div', { className: 'pointTools' }, next, ...moves, drop, back)], draw };
}
