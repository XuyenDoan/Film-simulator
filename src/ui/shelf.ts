/** The film shelf: canisters in a row that roll under the finger. The one in front lets out a frame of film with the open photo on it. */
import { filmEdge } from '../engine/finish.ts';
import { BODY, drawCanister, process, type Roll } from './canister.ts';

export interface ShelfHooks { rolls: () => Roll[]; chosen: () => string; thumb: (id: string) => HTMLCanvasElement | null; print: (id: string) => HTMLCanvasElement; isFav: (id: string) => boolean; toggleFav: (id: string) => void; load: (id: string) => void }
const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const GROUPS: [string, string][] = [['all', 'Tất cả'], ['fav', 'Yêu thích'], ['negative', 'Âm bản màu'], ['slide', 'Dương bản'], ['bw', 'Đen trắng'], ['cube', 'LUT của tôi']];
const KIND: Record<Roll['group'], string> = { negative: 'Âm bản màu', slide: 'Dương bản màu', bw: 'Đen trắng', cube: 'LUT bạn đã nhập', none: 'Giữ màu gốc của ảnh' };
const box = $<HTMLDialogElement>('shelfBox'), view = $<HTMLCanvasElement>('shelfView'), scrub = $<HTMLInputElement>('scrub'), star = $<HTMLButtonElement>('shelfStar'), loadButton = $<HTMLButtonElement>('shelfLoad');
const calm = matchMedia('(prefers-reduced-motion: reduce)'), PAPER = '#e6e6e6', LENGTH = 40; // millimetres of film let out

let hooks: ShelfHooks, list: Roll[] = [], at = 0, goal = 0, raf = 0, last = 0, settled = 0, loading = 0, drawn = '';
const prints = new Map<string, HTMLCanvasElement>();
const clamp = (v: number) => Math.max(0, Math.min(list.length - 1, v)), front = () => list[clamp(Math.round(goal))];

/** Sizes that follow the room there is: the front canister with its film has to fit across. */
function measure() { const w = view.clientWidth, h = view.clientHeight, u = Math.min((h - 36) / 56, (w - 20) / (BODY.w + LENGTH + 14), 7.6); return { w, h, u, gap: 27 * u, foot: h / 2 + 27 * u }; }
const out = (d: number) => Math.max(0, 1 - Math.abs(d) * 2.2) ** 0.7;
/** Where canister i stands: its centre, scale and how much film it lets out. */
function spot(i: number, m = measure()) {
  const d = i - at, k = 1 - 0.3 * Math.min(1, Math.abs(d)) - 0.05 * Math.min(3, Math.max(0, Math.abs(d) - 1)), near = Math.round(at), pull = out(d), lead = LENGTH * m.u * out(near - at);
  const push = i > near ? lead : 0; return { x: m.w / 2 - lead / 2 + d * m.gap + push, k, pull, d };
}
function draw() {
  const m = measure(), k = Math.min(3, devicePixelRatio || 1); if (!m.w || !m.h || !list.length) return;
  if (view.width !== Math.round(m.w * k) || view.height !== Math.round(m.h * k)) { view.width = Math.round(m.w * k); view.height = Math.round(m.h * k); }
  const x = view.getContext('2d')!; x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, m.w, m.h);
  const near = [...list.keys()].filter((i) => Math.abs(i - at) < 6).sort((a, b) => Math.abs(b - at) - Math.abs(a - at));
  for (const i of near) {
    const s = spot(i, m), r = list[i], u = m.u * s.k, mine = i === Math.round(goal), wind = mine ? Math.min(1, loading * 2) : 0, fall = mine ? Math.max(0, loading * 2 - 1) ** 2 : 0, pull = s.pull * (1 - wind * wind);
    if (s.x < -m.gap || s.x > m.w + m.gap) continue; const foot = m.foot - (1 - s.k) * 12 * m.u + fall * m.h;
    if (pull > 0.01) {
      const w = LENGTH * u, shown = 11 * u + w * pull, top = foot - 2.2 * u - 41 * u; x.save(); x.beginPath(); x.rect(s.x, 0, shown, m.h); x.clip(); x.translate(s.x + 11 * u - w * (1 - pull), top);
      x.fillStyle = '#0d0c0b'; x.fillRect(-w, 0, 2 * w, 35 * u); filmEdge(x, w, u, PAPER, r.group === 'none' ? '' : `${r.group === 'cube' ? '' : r.brand + ' '}${r.name}`.toUpperCase(), '', '1');
      const c = prints.get(r.id) ?? hooks.thumb(r.id); if (c?.width) { const z = Math.max(36 / c.width, 24 / c.height), sw = 36 / z, sh = 24 / z; x.imageSmoothingQuality = 'high'; x.drawImage(c, (c.width - sw) / 2, (c.height - sh) / 2, sw, sh, 2 * u, 5.5 * u, 36 * u, 24 * u); }
      const g = x.createLinearGradient(0, 0, 7 * u, 0); g.addColorStop(0, 'rgb(0 0 0/.75)'); g.addColorStop(1, 'rgb(0 0 0/0)'); x.translate(w * (1 - pull), 0); x.fillStyle = g; x.fillRect(0, 0, 7 * u, 35 * u); x.restore();
    }
    drawCanister(x, r, s.x, foot, u, -Math.max(-1.1, Math.min(1.1, s.d * 0.55)) + (mine ? wind * 1.6 * (1 - fall) : 0), fall === 0);
  }
}
function tick(t: number) {
  raf = 0; if (!box.open) return; const dt = Math.min(0.05, (t - last) / 1000 || 0.016); last = t;
  if (!drag) at += (goal - at) * (calm.matches ? 1 : 1 - Math.exp(-dt * 11)); if (Math.abs(goal - at) < 0.002 && !drag) at = goal;
  if (loading) loading = Math.min(1, loading + dt / 0.62);
  draw(); if (loading >= 1) return finish(); if (loading || drag || at !== goal) wake(); else if (!settled) settled = window.setTimeout(develop, 60);
}
const wake = () => { if (!raf) { raf = requestAnimationFrame(tick); } };
/** Once the row stands still, print the photo at full sharpness on the front film, then on its neighbours. */
function develop() {
  settled = 0; if (!box.open || drag || at !== goal || loading) return; const i = Math.round(goal), next = [i, i + 1, i - 1].map((q) => list[q]).find((r) => r && !prints.has(r.id)); if (!next) return;
  prints.set(next.id, hooks.print(next.id)); if (prints.size > 16) prints.delete(prints.keys().next().value!); wake();
}
function describe() {
  const r = front(); if (!r) return; const key = r.id + hooks.isFav(r.id) + list.length; scrub.value = String(clamp(Math.round(goal))); if (key === drawn) return; drawn = key;
  $('shelfBrand').textContent = r.group === 'cube' || r.group === 'none' ? '' : r.brand; $('shelfName').textContent = r.name; const dev = process(r);
  $('shelfFacts').textContent = r.group === 'cube' || r.group === 'none' ? KIND[r.group] : [KIND[r.group], 'ISO ' + r.iso, dev && 'tráng ' + dev].filter(Boolean).join(' · ');
  scrub.setAttribute('aria-valuetext', `${r.brand} ${r.name}`.trim()); star.hidden = r.group === 'none'; const on = hooks.isFav(r.id); star.setAttribute('aria-pressed', String(on)); star.setAttribute('aria-label', on ? 'Bỏ khỏi Yêu thích' : 'Thêm vào Yêu thích');
  loadButton.textContent = r.id === hooks.chosen() ? 'Đang dùng' : r.group === 'none' ? 'Bỏ film' : 'Lắp film này';
}
function go(i: number) { if (loading) return; goal = clamp(i); describe(); wake(); }
function fill(g: string, spin: number) {
  const all = hooks.rolls(); list = all.filter((r) => g === 'all' || (g === 'fav' ? hooks.isFav(r.id) : r.group === g)); drawn = '';
  for (const b of $('shelfGroups').children as Iterable<HTMLElement>) { const id = b.dataset.id!; b.setAttribute('aria-pressed', String(id === g)); b.hidden = id !== g && ((id === 'cube' && !all.some((r) => r.group === 'cube')) || (id === 'fav' && !all.some((r) => hooks.isFav(r.id)))); }
  scrub.max = String(list.length - 1); scrub.hidden = list.length < 2; goal = Math.max(0, list.findIndex((r) => r.id === hooks.chosen())); at = calm.matches ? goal : goal + spin; describe(); wake();
}
function start() { const r = front(); if (!r || loading) return; if (r.id === hooks.chosen()) return box.close(); if (calm.matches) return finish(); goal = Math.round(goal); at = goal; loading = 0.001; last = performance.now(); wake(); }
function finish() { const r = front(); loading = 0; box.close(); if (r) hooks.load(r.id); }

for (const [id, t] of GROUPS) { const b = document.createElement('button'); b.textContent = t; b.dataset.id = id; b.onclick = () => { if (!loading) fill(id, 1.6); }; $('shelfGroups').append(b); }
let drag: { id: number; x: number; from: number; seen: { x: number; t: number }[]; moved: boolean } | null = null;
view.addEventListener('pointerdown', (e) => { if (drag || loading) return; view.setPointerCapture(e.pointerId); drag = { id: e.pointerId, x: e.offsetX, from: at, seen: [{ x: e.offsetX, t: e.timeStamp }], moved: false }; });
view.addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.id) return; const dx = e.offsetX - drag.x; if (!drag.moved && Math.abs(dx) < 5) return; drag.moved = true; drag.seen.push({ x: e.offsetX, t: e.timeStamp }); while (drag.seen.length > 2 && e.timeStamp - drag.seen[0].t > 90) drag.seen.shift();
  const v = drag.from - dx / (measure().gap * 1.25); at = v < 0 ? v / 3 : v > list.length - 1 ? list.length - 1 + (v - list.length + 1) / 3 : v; goal = clamp(Math.round(at)); describe(); wake();
});
const release = (e: PointerEvent) => {
  if (!drag || e.pointerId !== drag.id) return; const { moved, seen } = drag, a = seen[0], z = seen.at(-1)!; drag = null; last = e.timeStamp;
  if (moved) { const speed = e.timeStamp - z.t < 60 && z.t > a.t ? (z.x - a.x) / (z.t - a.t) : 0; return go(Math.round(at - (speed * 220) / measure().gap)); }
  if (e.type === 'pointercancel') return go(Math.round(at));
  const m = measure(), hit = [...list.keys()].find((i) => { const s = spot(i, m), u = m.u * s.k; return e.offsetX > s.x - 13 * u && e.offsetX < s.x + 13 * u + LENGTH * u * s.pull && Math.abs(e.offsetY - (m.foot - 25 * u)) < 32 * u; });
  if (hit === undefined) go(Math.round(at)); else if (hit === Math.round(goal) && Math.abs(at - goal) < 0.1) start(); else go(hit);
};
view.addEventListener('pointerup', release); view.addEventListener('pointercancel', release);
let rolled = 0; view.addEventListener('wheel', (e) => { e.preventDefault(); rolled += Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; const n = Math.trunc(rolled / 60); if (n) { rolled = 0; go(Math.round(goal) + Math.sign(n) * Math.min(3, Math.abs(n))); } }, { passive: false });
box.addEventListener('keydown', (e) => {
  const step = { ArrowLeft: -1, ArrowRight: 1, PageUp: -5, PageDown: 5, Home: -999, End: 999 }[e.key];
  if (step) { e.preventDefault(); go(Math.round(goal) + step); } else if (e.key === 'Enter' && !(e.target as Element).matches('button')) { e.preventDefault(); start(); }
});
scrub.oninput = () => go(+scrub.value); loadButton.onclick = start; $('shelfClose').onclick = () => box.close();
star.onclick = () => { const r = front(); if (r) { hooks.toggleFav(r.id); drawn = ''; describe(); for (const b of $('shelfGroups').children as Iterable<HTMLElement>) if (b.dataset.id === 'fav' && hooks.isFav(r.id)) b.hidden = false; } };
box.addEventListener('close', () => { drag = null; loading = 0; clearTimeout(settled); settled = 0; prints.clear(); view.width = view.height = 0; });
new ResizeObserver(() => { if (box.open) wake(); }).observe(view);

export async function openShelf(h: ShelfHooks) { hooks = h; prints.clear(); await document.fonts.ready; if (box.open) return; box.showModal(); loading = 0; last = performance.now(); fill('all', 1.6); view.focus({ preventScroll: true }); }
