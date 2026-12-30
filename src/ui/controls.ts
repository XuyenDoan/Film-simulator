/**
 * The slider row. On a touch screen a finger moves the value from where it is, never jumps to where it lands, and a
 * vertical swipe scrolls the panel; a mouse works as people expect. The real range input stays for keys and screen readers.
 */
import { $, el } from './dom.ts';

export interface Hooks { /** the value is moving */ live: () => void; /** the change is finished */ done: () => void; /** a step button: finished once the presses stop */ soon: () => void }
export interface SliderSpec { id: string; label: string; min: number; max: number; get: () => number; set: (v: number) => void; reset?: () => void; base: () => number; show?: (v: number) => string; /** turns what is typed into the value shown on the slider */ read?: (v: number) => number; track?: string; step?: number }
let hooks: Hooks; export const syncs: (() => void)[] = [];
/** Everything that can be dragged says here how to let go: what is still under a finger may not write into the next photo. */
export const grabs: (() => void)[] = [];
export function letGo() { const a = document.activeElement; if (a instanceof HTMLElement && a.classList.contains('typed')) a.blur(); for (const g of grabs) g(); document.body.classList.remove('dragging'); }
export const connect = (h: Hooks) => { hooks = h; };
/** The small signs that something was changed: also brought up to date after every edit. */
export const marks: (() => void)[] = [], syncMarks = () => { for (const m of marks) m(); };
export const syncAll = () => { for (const s of syncs) s(); };
const signed = (min: number) => (v: number) => (min < 0 && v > 0 ? '+' : '') + v, EDGE = 24, START = 8;
export const BACK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5v5h5M5.5 10a7.5 7.5 0 1 1-1 5"/></svg>';

export function slider(s: SliderSpec) {
  const show = s.show ?? signed(s.min), input = el('input', { type: 'range', id: s.id, min: String(s.min), max: String(s.max), step: '1' }), out = el('button', { className: 'value', title: 'Gõ số' }), back = el('button', { className: 'back', title: 'Đặt lại' });
  back.innerHTML = BACK; back.setAttribute('aria-label', 'Đặt lại ' + s.label); if (s.track) input.style.setProperty('--track', s.track);
  const clamp = (v: number) => Math.max(s.min, Math.min(s.max, Math.round(v)));
  const sync = () => { const v = s.get(), on = v !== s.base(); input.value = String(v); out.textContent = show(v); out.classList.toggle('on', on); back.style.visibility = on ? 'visible' : 'hidden'; out.setAttribute('aria-label', `${s.label} ${show(v)}, gõ số`); input.setAttribute('aria-valuetext', show(v)); };
  const move = (v: number) => { v = clamp(v); if (v === s.get()) return; s.set(v); sync(); hooks.live(); };
  input.oninput = () => { s.set(+input.value); sync(); hooks.live(); }; input.onchange = () => hooks.done();
  back.onclick = () => { if (s.reset) s.reset(); else s.set(s.base()); sync(); hooks.done(); };
  const nudge = (d: number, text: string) => { const b = el('button', { className: 'nudge', textContent: text, onclick: () => { move(s.get() + d * (s.step ?? 1)); hooks.soon(); } }); b.setAttribute('aria-label', (d < 0 ? 'Giảm ' : 'Tăng ') + s.label); return b; };
  out.onclick = () => {
    const box = el('input', { type: 'text', className: 'typed', value: out.textContent!.replace(/[^\d,.\-−+]/g, '').replace('−', '-') }); box.setAttribute('aria-label', s.label); let over = false;
    const end = (use: boolean) => { if (over) return; over = true; const v = Number(box.value.trim().replace(/\s*%$/, '').replace('−', '-').replace(',', '.')); box.replaceWith(out); if (use && box.value.trim() && Number.isFinite(v)) { move(s.read ? s.read(v) : v); hooks.done(); } sync(); };
    box.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); /* or it presses the button that takes the box's place */ end(true); out.focus(); } else if (e.key === 'Escape') { e.preventDefault(); end(false); out.focus(); } }; box.onblur = () => end(true); out.replaceWith(box); box.focus(); box.select();
  };
  const track = el('div', { className: 'track' }, input); let grab: { id: number; x: number; y: number; from: number; on: boolean } | null = null;
  grabs.push(() => { grab = null; });
  const across = () => track.clientWidth - 22;
  track.addEventListener('pointerdown', (e) => {
    if (grab || e.button || input.disabled) return; const touch = e.pointerType !== 'mouse'; if (touch && (e.clientX < EDGE || e.clientX > innerWidth - EDGE)) return; // the edge belongs to the phone's back gesture
    grab = { id: e.pointerId, x: e.clientX, y: e.clientY, from: s.get(), on: !touch };
    if (!touch) { e.preventDefault(); input.focus({ preventScroll: true }); track.setPointerCapture(e.pointerId); const r = track.getBoundingClientRect(); grab.from = s.min + ((e.clientX - r.left - 11) / across()) * (s.max - s.min); document.body.classList.add('dragging'); move(grab.from); }
  });
  track.addEventListener('pointermove', (e) => {
    if (!grab || e.pointerId !== grab.id) return; const dx = e.clientX - grab.x, dy = e.clientY - grab.y;
    if (!grab.on) { if (Math.abs(dy) > START && Math.abs(dy) >= Math.abs(dx)) { grab = null; return; } if (Math.abs(dx) < START) return; grab.on = true; grab.x += Math.sign(dx) * START; track.setPointerCapture(e.pointerId); document.body.classList.add('dragging'); }
    move(grab.from + ((e.clientX - grab.x) / across()) * (s.max - s.min));
  });
  const end = (e: PointerEvent) => { if (grab?.id !== e.pointerId) return; const on = grab.on; grab = null; document.body.classList.remove('dragging'); if (on) hooks.done(); };
  track.addEventListener('pointerup', end); track.addEventListener('pointercancel', end);
  syncs.push(sync); sync();
  const row = el('div', { className: 'row' }, el('label', { htmlFor: s.id, textContent: s.label }), back, out, nudge(-1, '−'), track, nudge(1, '+')); return row;
}

/** A part of the panel: one tab on a phone, a folding section on a desktop. `touched`: does it hold any change? */
export function section(tab: string, title: string, touched: () => boolean, ...content: Node[]) {
  const b = el('button', { className: 'fold' }, el('span', { textContent: title }), el('i')), body = el('div', { className: 'body' }, ...content), s = el('section', {}, el('h2', {}, b), body); s.dataset.of = tab;
  const open = (on: boolean) => { s.classList.toggle('shut', !on); b.setAttribute('aria-expanded', String(on)); if (on) dispatchEvent(new CustomEvent('unfold', { detail: tab })); };
  b.onclick = () => open(s.classList.contains('shut')); open(tab === 'look' || tab === 'basic');
  const mark = () => { const on = touched(); s.classList.toggle('touched', on); b.querySelector('i')!.textContent = on ? 'đã chỉnh' : ''; }; syncs.push(mark); marks.push(mark);
  $('panel').append(s); return s;
}
