/** Small helpers every part of the page uses. */
export const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
export const el = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}, ...kids: (Node | string)[]) => { const e = document.createElement(tag); Object.assign(e as object, props); (e as HTMLElement).append(...kids); return e; };
export const message = (e: unknown) => (e instanceof Error ? e.message : String(e));
export const dpr = () => Math.min(3, window.devicePixelRatio || 1);
export const kids = (e: Element) => [...e.children] as HTMLElement[];
let toastTimer = 0;
/** A message in the way goes with the next tap; one with a button, or about work under way, stays. */
let shownAt = 0, passing = false; document.addEventListener('pointerdown', (e) => { const t = $('toast'); if (passing && Date.now() - shownAt > 500 && !t.contains(e.target as Node) && !t.querySelector('button')) t.classList.remove('show'); }, true);
export function toast(text: string, ms = 4500) { const t = $('toast'), r = $('stage').getBoundingClientRect(); t.style.setProperty('--x', r.left + r.width / 2 + 'px'); t.style.setProperty('--w', r.width - 24 + 'px'); t.style.setProperty('--b', innerHeight - r.bottom + 12 + 'px'); t.style.setProperty('--roll', Math.max(24, innerHeight - r.bottom + 12) + 'px'); t.textContent = text; t.classList.add('show'); shownAt = Date.now(); passing = ms < 30000; clearTimeout(toastTimer); toastTimer = window.setTimeout(() => t.classList.remove('show'), ms); }
/** Arrow keys walk through a group of radio buttons, and Tab stops there once. */
export function arrows(box: HTMLElement) {
  box.addEventListener('keydown', (e) => { const d = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key]; if (!d) return; const all = kids(box), at = all.indexOf(document.activeElement as HTMLElement); if (at < 0) return; e.preventDefault(); e.stopPropagation(); const n = all[(at + d + all.length) % all.length]; n.focus(); n.click(); });
  const stops = () => { const all = kids(box), on = all.find((b) => b.getAttribute('aria-checked') === 'true') ?? all[0]; for (const b of all) b.tabIndex = b === on ? 0 : -1; }; new MutationObserver(stops).observe(box, { subtree: true, childList: true, attributeFilter: ['aria-checked'] }); stops();
}
/** One of several: buttons that work as radio buttons. */
export function choice(label: string, options: readonly (readonly [string, string])[], get: () => string, set: (id: string) => void) {
  const box = el('div', { className: 'choice' }); box.setAttribute('role', 'radiogroup'); box.setAttribute('aria-label', label);
  for (const [id, text] of options) { const b = el('button', { textContent: text, onclick: () => { set(id); sync(); } }); b.dataset.id = id; b.setAttribute('role', 'radio'); box.append(b); }
  const sync = () => { const v = get(); for (const b of kids(box)) b.setAttribute('aria-checked', String(b.dataset.id === v)); };
  sync(); arrows(box); return { box, sync };
}
