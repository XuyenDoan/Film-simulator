import { Renderer, type View } from '../engine/renderer.ts';
import { FILMS, filmById, type Shelf } from '../engine/film.ts';
import { parseCube, writeCube, type Lut3D } from '../engine/lut.ts';
import { BANDS, bakeFull, fullFn, grainModeOf, neutral, RANGES, sanitize, withGrain, type GrainMode, type Look, type Slider } from '../engine/look.ts';
import { insertExif, openPhoto, type Photo, type Shot } from '../engine/files.ts';
import { active, captionOf, contactSheet, drawFinish, FRAMES, margins, RING, type Finish } from '../engine/finish.ts';
import { cropSize, cutPhoto, isWhole, turnedSize, type Crop } from '../engine/crop.ts';
import { closeCrop, editCrop } from './crop.ts';
import { drawCanister, type Roll } from './canister.ts';
import { openShelf } from './shelf.ts';
import { samplePhoto } from './sample.ts';
import { loadCubes, loadFavs, loadFinish, loadLook, loadSaved, packCube, storeCubes, storeFavs, storeFinish, storeLook, storeSaved, unpackCube, type Cube } from './store.ts';
import { forget, keep as keepOnDevice, kept, keptShot, type Meta } from './session.ts';

interface Downloads { save(r: { filename: string; data: Blob }): Promise<unknown> }
declare global { interface Window { claude?: { use?: (n: string) => Promise<unknown> } } }

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}, ...kids: (Node | string)[]) => { const e = document.createElement(tag); Object.assign(e as object, props); (e as HTMLElement).append(...kids); return e; };
const message = (e: unknown) => (e instanceof Error ? e.message : String(e));
let toastTimer = 0;
function toast(text: string, ms = 4500) { const t = $('toast'); t.textContent = text; t.classList.add('show'); clearTimeout(toastTimer); toastTimer = window.setTimeout(() => t.classList.remove('show'), ms); }

// ---------------------------------------------------------------- state
const cubeList: Cube[] = loadCubes(), cubes = new Map<string, Lut3D>(cubeList.map((c) => [c.id, c.lut]));
const known = (l: Look): Look => (l.film === 'none' || filmById(l.film) || cubes.has(l.film) ? l : { ...l, film: 'none' });
const START: Look = { ...neutral(), film: 'kodak-portra-400', grain: filmById('kodak-portra-400')!.grain };
let look = known(loadLook() ?? START), saved = loadSaved();
/** A step back: a whole look, or the brightness one photo of the roll had. */
type Step = string | { s: RollShot; ev: number };
let past: Step[] = [], future: Step[] = [], committed = JSON.stringify(look);
let current: RollShot | null = null; // the photo of the roll on the stage
/** The look for one photo of the roll: the roll's look plus that photo's own brightness. */
const lit = (l: Look, s: RollShot | null): Look => (s?.ev ? { ...l, exposure: l.exposure + s.ev } : l);
const today = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
let finish: Finish = { ...loadFinish(), day: today() }, frameNo = 1;
let photo: Omit<Photo, 'bitmap'> = { name: 'anh-mau', exif: null, shot: { camera: 'Nikon Z50II', taken: today(), focal: 35, aperture: 1.7, seconds: 1 / 60, iso: 800 }, fromRaw: false }, fullW = 0, fullH = 0, band = 0;

let renderer: Renderer;
try { renderer = new Renderer($<HTMLCanvasElement>('view')); } catch (e) { $('note').textContent = message(e); $('note').hidden = false; throw e; }
$('view').addEventListener('webglcontextlost', (e) => { e.preventDefault(); $('note').textContent = 'Trình duyệt vừa mất kết nối với card đồ họa. Hãy tải lại trang; thông số chỉnh của bạn vẫn còn.'; $('note').hidden = false; });

const iOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));
const maxSide = renderer.gl.getParameter(renderer.gl.MAX_TEXTURE_SIZE) as number, maxArea = iOS ? 16_700_000 : 120_000_000;

// ---------------------------------------------------------------- drawing
let queued = 0, coarse = false, original = false, settle = 0;
function refresh(dragging = false) {
  if (dragging) { coarse = true; clearTimeout(settle); settle = window.setTimeout(() => { coarse = false; queue(); }, 160); } else { coarse = false; clearTimeout(settle); }
  queue();
}
function queue() { queued ||= requestAnimationFrame(() => { queued = 0; renderer.setLook(lit(look, current), cubes, coarse ? 17 : 33); paint(); printRoll(); if (!coarse) drawCurve(); }); }

const stage = $('stage'), view = $<HTMLCanvasElement>('view'), split = $('split');
let zoom = 0, cx = 0.5, cy = 0.5, splitAt = 0.5; // zoom 0 = fit; otherwise CSS pixels per photo pixel
const dpr = () => Math.min(3, window.devicePixelRatio || 1);
const around = () => margins(renderer.width, renderer.height, finish, photo.shot);
const fitZoom = () => { const m = around(); return Math.min((stage.clientWidth - 24) / (renderer.width + m.l + m.r), (stage.clientHeight - 24) / (renderer.height + m.t + m.b), 1); };
function place(): { v: View; left: number; top: number; w: number; h: number } {
  const m = around(), z = zoom || fitZoom(), W = renderer.width * z, H = renderer.height * z, sw = stage.clientWidth, sh = stage.clientHeight;
  const w = Math.max(1, Math.min(W, sw)), h = Math.max(1, Math.min(H, sh)), vw = w / W, vh = h / H;
  cx = Math.max(vw / 2, Math.min(1 - vw / 2, cx)); cy = Math.max(vh / 2, Math.min(1 - vh / 2, cy));
  return { v: { x: cx - vw / 2, y: cy - vh / 2, w: vw, h: vh }, left: (sw - w) / 2 + (W < sw ? ((m.l - m.r) / 2) * z : 0), top: (sh - h) / 2 + (H < sh ? ((m.t - m.b) / 2) * z : 0), w, h };
}
function paint() {
  if (!renderer.width || !stage.clientWidth || !stage.clientHeight) return;
  const p = place(), pw = Math.max(1, Math.round(p.w * dpr())), ph = Math.max(1, Math.round(p.h * dpr()));
  if (view.width !== pw || view.height !== ph) { view.width = pw; view.height = ph; }
  Object.assign(view.style, { left: p.left + 'px', top: p.top + 'px', width: p.w + 'px', height: p.h + 'px' });
  split.style.left = p.left + p.w * splitAt + 'px';
  renderer.draw(p.v, original, split.hidden ? -1 : p.v.x + p.v.w * splitAt);
  paintAround(p.left - p.v.x * (p.w / p.v.w), p.top - p.v.y * (p.h / p.v.h), p.w / p.v.w / renderer.width);
  $('fit').setAttribute('aria-pressed', String(!zoom)); $('actual').setAttribute('aria-pressed', String(Math.abs(zoom * dpr() - 1) < 1e-6));
}
const filmName = () => { const f = filmById(look.film); return f ? `${f.brand} ${f.name}` : (cubeList.find((c) => c.id === look.film)?.title ?? 'Film Look Lab'); };
/** The frame and date are drawn on a second canvas over the photo; x, y, z: where the photo's corner is and its scale. */
let aroundKey = '';
function paintAround(x: number, y: number, z: number) {
  const c = $<HTMLCanvasElement>('around'), k = dpr(), W = Math.round(stage.clientWidth * k), H = Math.round(stage.clientHeight * k), key = JSON.stringify([x, y, z, W, H, finish, photo.shot, frameNo, filmName(), renderer.width, renderer.height]);
  if (key === aroundKey) return; aroundKey = key; c.hidden = !active(finish); if (c.hidden) return;
  c.width = W; c.height = H; const g = c.getContext('2d')!; g.setTransform(z * k, 0, 0, z * k, x * k, y * k);
  drawFinish(g, renderer.width, renderer.height, finish, photo.shot, { film: filmName(), number: frameNo }, z * k, 0.5 / z);
}
new ResizeObserver(() => paint()).observe(stage);

function zoomTo(z: number, x = stage.clientWidth / 2, y = stage.clientHeight / 2) {
  const p = place(), old = zoom || fitZoom(), px = p.v.x + (x - p.left) / (renderer.width * old), py = p.v.y + (y - p.top) / (renderer.height * old);
  zoom = z <= fitZoom() * 1.001 ? 0 : Math.min(z, 8 / dpr());
  const n = zoom || fitZoom();
  cx = px - (x - stage.clientWidth / 2) / (renderer.width * n); cy = py - (y - stage.clientHeight / 2) / (renderer.height * n);
  paint();
}

const fingers = new Map<number, { x: number; y: number }>(); let moved = false, lastTap = 0, swipe: { x: number; y: number } | null = null;
const local = (e: PointerEvent | WheelEvent) => { const r = stage.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
stage.addEventListener('pointerdown', (e) => { if ((e.target as Element).closest('button,#split')) return; stage.setPointerCapture(e.pointerId); if (!fingers.size) moved = false; swipe = fingers.size || zoom || e.pointerType === 'mouse' ? null : local(e); fingers.set(e.pointerId, local(e)); });
stage.addEventListener('pointermove', (e) => {
  const was = fingers.get(e.pointerId); if (!was) return;
  const now = local(e), other = [...fingers].find(([id]) => id !== e.pointerId)?.[1], z = zoom || fitZoom();
  if (Math.hypot(now.x - was.x, now.y - was.y) > 2) moved = true;
  if (other) { const a = Math.hypot(was.x - other.x, was.y - other.y), b = Math.hypot(now.x - other.x, now.y - other.y); if (a > 8) zoomTo((z * b) / a, (now.x + other.x) / 2, (now.y + other.y) / 2); }
  cx -= (now.x - was.x) / (renderer.width * z) / fingers.size; cy -= (now.y - was.y) / (renderer.height * z) / fingers.size;
  fingers.set(e.pointerId, now); paint();
});
const lift = (e: PointerEvent) => {
  if (swipe && e.type === 'pointerup' && !zoom) { const q = local(e), dx = q.x - swipe.x; if (Math.abs(dx) > 50 && Math.abs(dx) > 2 * Math.abs(q.y - swipe.y)) void stepRoll(dx < 0 ? 1 : -1); } swipe = null;
  if (!fingers.delete(e.pointerId) || fingers.size || moved || e.type === 'pointercancel') return;
  const p = local(e); if (e.timeStamp - lastTap < 320) { zoomTo(zoom ? 0 : 1 / dpr(), p.x, p.y); lastTap = 0; } else lastTap = e.timeStamp;
};
stage.addEventListener('pointerup', lift); stage.addEventListener('pointercancel', lift);
stage.addEventListener('wheel', (e) => { e.preventDefault(); const p = local(e); zoomTo((zoom || fitZoom()) * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0016)), p.x, p.y); }, { passive: false });
$('fit').onclick = () => { zoom = 0; paint(); };
$('actual').onclick = () => zoomTo(1 / dpr());
$('compare').onclick = () => { split.hidden = !split.hidden; $('compare').setAttribute('aria-pressed', String(!split.hidden)); paint(); };
const moveSplit = (v: number) => { splitAt = Math.max(0, Math.min(1, v)); split.setAttribute('aria-valuenow', String(Math.round(splitAt * 100))); paint(); };
split.addEventListener('pointerdown', (e) => split.setPointerCapture(e.pointerId));
split.addEventListener('pointermove', (e) => { if (split.hasPointerCapture(e.pointerId)) { const p = place(); moveSplit((local(e).x - p.left) / p.w); } });
split.addEventListener('keydown', (e) => { const d = { ArrowLeft: -0.02, ArrowRight: 0.02 }[e.key]; if (d) { e.preventDefault(); moveSplit(splitAt + d); } });
const showOriginal = (on: boolean) => { if (original !== on) { original = on; paint(); } };
const hold = $('hold');
hold.addEventListener('pointerdown', (e) => { hold.setPointerCapture(e.pointerId); showOriginal(true); });
for (const t of ['pointerup', 'pointercancel', 'blur']) hold.addEventListener(t, () => showOriginal(false));
hold.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); showOriginal(true); } });
hold.addEventListener('keyup', () => showOriginal(false)); hold.addEventListener('contextmenu', (e) => e.preventDefault());

// ---------------------------------------------------------------- changing the look
function commit() {
  if (current && current.ev !== current.was) { remember({ s: current, ev: current.was }); current.was = current.ev; keepRoll(); }
  const now = JSON.stringify(look); if (now === committed) return;
  remember(committed); committed = now; storeLook(look);
}
function remember(s: Step) { past.push(s); if (past.length > 100) past.shift(); future = []; syncHistory(); }
function restore(s: string) { committed = s; look = known(sanitize(JSON.parse(s))); storeLook(look); syncAll(); refresh(); syncHistory(); }
function travel(from: Step[], to: Step[]) {
  let s = from.pop(); while (s && typeof s !== 'string' && s.s !== current && !roll.includes(s.s)) s = from.pop(); // that photo is no longer here
  if (!s) return syncHistory(); if (typeof s === 'string') { to.push(committed); return restore(s); }
  const t = s.s; to.push({ s: t, ev: t.ev }); t.ev = t.was = s.ev; keepRoll(); syncAll(); refresh(); syncHistory(); syncEv(t);
  if (t !== current || !$('roll').hidden) toast(`Độ sáng riêng của kiểu ${roll.indexOf(t) + 1}: ${evText(t.ev)}`);
}
const undo = () => travel(past, future), redo = () => travel(future, past);
function syncHistory() { $<HTMLButtonElement>('undo').disabled = !past.length; $<HTMLButtonElement>('redo').disabled = !future.length; }
$('undo').onclick = undo; $('redo').onclick = redo;
function setLook(l: Look) { look = known(l); commit(); syncAll(); refresh(); }
function withFilm(id: string): Look {
  const from = filmById(look.film), to = filmById(id), l = { ...look, film: id, strength: 100 };
  // halation follows the film until the user sets their own; grain has its own choice for that
  if (l.halation === (from?.halation ?? 0)) l.halation = to?.halation ?? 0;
  return withGrain(l, l.grainMode);
}
const chooseFilm = (id: string) => setLook(withFilm(id));

// ---------------------------------------------------------------- controls
const syncs: (() => void)[] = [];
const syncAll = () => { for (const s of syncs) s(); };
function slider(id: string, label: string, [min, max]: readonly [number, number], get: () => number, set: (v: number) => void, base: () => number, show: (v: number) => string = (v) => (min < 0 && v > 0 ? '+' : '') + v, track = '') {
  const input = el('input', { type: 'range', id, min: String(min), max: String(max), step: '1' }), out = el('button', { title: 'Đặt lại' });
  if (track) input.style.setProperty('--track', track);
  const sync = () => { const v = get(); input.value = String(v); out.textContent = show(v); out.classList.toggle('on', v !== base()); out.setAttribute('aria-label', `${label} ${show(v)}, đặt lại`); input.setAttribute('aria-valuetext', show(v)); };
  input.oninput = () => { set(+input.value); sync(); refresh(true); };
  input.onchange = () => { commit(); refresh(); };
  out.onclick = () => { set(base()); sync(); commit(); refresh(); };
  syncs.push(sync); sync();
  return el('div', { className: 'row' }, el('label', { htmlFor: id, textContent: label }), out, input);
}
const plain = (k: Slider, label: string, show?: (v: number) => string, base: () => number = () => (k === 'strength' ? 100 : neutral()[k]), track?: string) => slider(k, label, RANGES[k], () => look[k], (v) => { look = { ...look, [k]: v }; }, base, show, track);
const percent = (v: number) => v + '%', evText = (v: number) => (v > 0 ? '+' : '') + (v / 100).toFixed(2).replace('.', ',') + ' EV';
function section(tab: string, title: string, ...kids: Node[]) { const s = el('section', {}, el('h2', { textContent: title }), ...kids); s.dataset.of = tab; $('panel').append(s); return s; }

const curve = el('canvas', { id: 'curve' }); curve.setAttribute('role', 'img'); curve.setAttribute('aria-label', 'Đường cong tông: xám vào, ba kênh đỏ, lục, lam ra');
const wbBox = el('input', { type: 'checkbox', id: 'filmWb' });
wbBox.onchange = () => { look = { ...look, filmWb: wbBox.checked }; commit(); refresh(); };
const wbRow = el('label', { className: 'check' }, wbBox, 'Dùng cân bằng trắng của film');
syncs.push(() => { wbBox.checked = look.filmWb; const w = filmById(look.film)?.wb; wbRow.hidden = !w || !(w.temp || w.tint); });
section('film', 'Film', plain('strength', 'Độ đậm của film', percent), wbRow, curve);
const grains = el('div', { id: 'grains' }); grains.setAttribute('role', 'radiogroup'); grains.setAttribute('aria-label', 'Hạt film');
for (const [id, t] of [['film', 'Theo film'], ['soft', 'Nhẹ'], ['off', 'Không hạt']] as [GrainMode, string][]) { const b = el('button', { textContent: t, onclick: () => setLook(withGrain(look, id)) }); b.dataset.id = id; b.setAttribute('role', 'radio'); grains.append(b); }
syncs.push(() => { for (const b of grains.children as Iterable<HTMLElement>) b.setAttribute('aria-checked', String(b.dataset.id === look.grainMode)); });
const grainRow = slider('grain', 'Độ hạt', RANGES.grain, () => look.grain, (v) => { look = { ...look, grain: v, grainMode: grainModeOf(look.film, v) }; for (const b of grains.children as Iterable<HTMLElement>) b.setAttribute('aria-checked', String(b.dataset.id === look.grainMode)); }, () => filmById(look.film)?.grain ?? 0, percent);
section('texture', 'Hạt film và quầng sáng', grains, grainRow, plain('grainSize', 'Cỡ hạt', percent), plain('halation', 'Halation (quầng đỏ quanh đèn)', percent, () => filmById(look.film)?.halation ?? 0), plain('halationSize', 'Độ rộng quầng', percent), el('p', { className: 'hint', textContent: 'Lựa chọn hạt được giữ khi bạn đổi film. Bấm 100% để thấy đúng hạt film. Khi thu nhỏ ảnh, hạt mịn sẽ hòa vào nhau.' }));
const own = el('div', { id: 'own' }, slider('ownEv', 'Sáng riêng ảnh này', RANGES.exposure, () => current?.ev ?? 0, (v) => { if (current) { current.ev = v; syncEv(current); } }, () => 0, evText), el('p', { className: 'hint', textContent: 'Các thanh dưới đây đổi cả cuộn.' }));
syncs.push(() => { own.hidden = !current; });
section('light', 'Ánh sáng', own, plain('exposure', 'Phơi sáng', evText), plain('contrast', 'Tương phản'), plain('highlights', 'Vùng sáng'), plain('shadows', 'Vùng tối'), plain('fade', 'Đen phai'), plain('white', 'Trắng dịu'));
const bands = el('div', { id: 'bands' }); bands.setAttribute('role', 'radiogroup'); bands.setAttribute('aria-label', 'Dải màu cần chỉnh');
BANDS.forEach((b, i) => { const n = el('button', { title: b.name, onclick: () => { band = i; syncAll(); } }); n.style.setProperty('--c', b.css); n.setAttribute('role', 'radio'); n.setAttribute('aria-label', b.name); bands.append(n); });
const bandHint = el('p', { className: 'hint' });
syncs.push(() => { [...bands.children].forEach((n, i) => n.setAttribute('aria-checked', String(i === band))); bandHint.textContent = `Đang chỉnh dải màu: ${BANDS[band].name.toLowerCase()}`; });
const mix = (k: 0 | 1 | 2, id: string, label: string) => slider(id, label, [-100, 100], () => look.mixer[band][k], (v) => { const m = look.mixer.map((x) => [...x]) as Look['mixer']; m[band][k] = v; look = { ...look, mixer: m }; }, () => 0);
section('colour', 'Màu sắc', plain('temp', 'Nhiệt độ màu', undefined, undefined, 'linear-gradient(90deg,#4a7fd0,#a9a9a9,#e0982f)'), plain('tint', 'Sắc lục / hồng', undefined, undefined, 'linear-gradient(90deg,#4b9b4b,#a9a9a9,#c659a5)'), plain('saturation', 'Độ rực'), bands, bandHint, mix(0, 'mixHue', 'Đổi sắc'), mix(1, 'mixSat', 'Độ rực của dải'), mix(2, 'mixLight', 'Độ sáng của dải'));

const kinds = el('div', { id: 'frames' }); kinds.setAttribute('role', 'radiogroup'); kinds.setAttribute('aria-label', 'Khung ảnh');
const setFinish = (f: Partial<Finish>) => { finish = { ...finish, ...f }; storeFinish(finish); syncAll(); paint(); };
for (const [id, t] of FRAMES) { const b = el('button', { textContent: t, onclick: () => setFinish({ frame: id }) }); b.dataset.id = id; b.setAttribute('role', 'radio'); kinds.append(b); }
const tick = (id: string, label: string, k: 'stamp' | 'caption') => { const i = el('input', { type: 'checkbox', id }); i.onchange = () => setFinish({ [k]: i.checked }); syncs.push(() => { i.checked = finish[k]; }); return el('label', { className: 'check' }, i, label); };
const dayBox = el('input', { type: 'date', id: 'day' }); dayBox.onchange = () => { if (dayBox.value) setFinish({ day: dayBox.value }); else dayBox.value = finish.day; };
const dayRow = el('label', { className: 'check' }, 'Ngày cho ảnh không ghi ngày chụp', dayBox), noData = el('p', { className: 'hint', textContent: 'Ảnh đang mở không có thông tin chụp nên dòng thông số được bỏ qua.' });
syncs.push(() => { for (const b of kinds.children as Iterable<HTMLElement>) b.setAttribute('aria-checked', String(b.dataset.id === finish.frame)); dayBox.value = finish.day; dayRow.hidden = !finish.stamp; noData.hidden = !finish.caption || captionOf(photo.shot) !== ''; });
section('frame', 'Khung và ngày tháng', kinds, tick('stamp', 'In ngày chụp màu cam', 'stamp'), dayRow, tick('caption', 'In máy ảnh và thông số chụp', 'caption'), noData);

const nameBox = el('input', { id: 'lookName', type: 'text', maxLength: 60, placeholder: 'Tên look' }); nameBox.setAttribute('aria-label', 'Tên look');
const mine = el('ul', { id: 'mine' }), lookFile = el('input', { type: 'file', accept: '.cube,.json,.txt', id: 'lookFile', hidden: true });
function drawMine() {
  mine.replaceChildren(...saved.map((s, i) => { const x = el('button', { textContent: 'Xóa', onclick: () => { const gone = saved[i]; saved = saved.filter((_, k) => k !== i); storeSaved(saved); drawMine(); toast(`Đã xóa "${gone.name}".`); } }); x.setAttribute('aria-label', 'Xóa ' + s.name); return el('li', {}, el('button', { textContent: s.name, onclick: () => setLook(s.look) }), x); }));
}
const keep = () => {
  const film = filmById(look.film), name = nameBox.value.trim() || `${film?.name ?? cubeList.find((c) => c.id === look.film)?.title ?? 'Look'} ${saved.length + 1}`;
  saved = [{ name, look: structuredClone(look) }, ...saved.filter((s) => s.name !== name)]; nameBox.value = ''; drawMine();
  toast(storeSaved(saved) ? `Đã lưu "${name}" trên thiết bị này.` : 'Bộ nhớ trình duyệt đã đầy hoặc bị chặn. Hãy bấm Xuất look .json để giữ lại.');
};
nameBox.onkeydown = (e) => { if (e.key === 'Enter') keep(); };
section('mine', 'Look của tôi', el('div', { className: 'saveName' }, nameBox, el('button', { textContent: 'Lưu look', onclick: keep })), mine,
  el('div', { className: 'buttons' }, el('button', { textContent: 'Nhập .cube hoặc .json', onclick: () => lookFile.click() }), el('button', { textContent: 'Đặt lại tất cả', onclick: () => setLook(neutral()) })), lookFile,
  el('p', { className: 'hint', textContent: 'LUT .cube cần là loại dùng cho ảnh thường (sRGB/Rec.709). LUT cho V-Log hay N-Log sẽ ra màu sai.' }));
section('mine', 'Xuất công thức màu', el('div', { className: 'buttons' }, el('button', { id: 'saveCube', textContent: 'Xuất LUT .cube' }), el('button', { id: 'saveLook', textContent: 'Xuất look .json' })),
  el('p', { className: 'hint', textContent: 'Đây là file màu để dùng lại, không phải ảnh. LUT không chứa hạt film và halation; file look giữ đủ mọi thanh chỉnh.' }));
drawMine();

const TABS = [['film', 'Film'], ['texture', 'Hạt'], ['light', 'Ánh sáng'], ['colour', 'Màu'], ['frame', 'Khung'], ['mine', 'Của tôi']];
for (const [id, t] of TABS) $('tabs').append(el('button', { textContent: t, onclick: () => showTab(id) }));
function showTab(id: string) { document.body.dataset.tab = id; [...$('tabs').children].forEach((b, i) => b.setAttribute('aria-pressed', String(TABS[i][0] === id))); $('panel').scrollTop = 0; if (id === 'film') { drawCurve(); showChosen(); } }

function drawCurve() {
  const w = curve.clientWidth, h = curve.clientHeight, k = dpr(); if (!w) return;
  curve.width = w * k; curve.height = h * k; const x = curve.getContext('2d')!, fn = fullFn(lit(look, current), cubes), n = 96; x.scale(k, k);
  x.strokeStyle = '#c4c4c4'; x.beginPath(); x.moveTo(0, h); x.lineTo(w, 0); x.stroke();
  const pts = Array.from({ length: n + 1 }, (_, i) => fn([i / n, i / n, i / n])); x.lineWidth = 2; x.globalCompositeOperation = 'multiply';
  ['#e0483c', '#3f9d4b', '#3b6fd4'].forEach((c, q) => { x.strokeStyle = c; x.beginPath(); pts.forEach((p, i) => x.lineTo((i / n) * w, 1 + (1 - p[q]) * (h - 2))); x.stroke(); });
}

// ---------------------------------------------------------------- contact sheet
const SHELVES: [string, string][] = [['all', 'Tất cả'], ['fav', 'Yêu thích'], ['negative', 'Âm bản màu'], ['slide', 'Dương bản'], ['bw', 'Đen trắng'], ['cube', 'LUT của tôi']];
let shelf = 'all'; const favs = loadFavs(), frames = new Map<string, HTMLButtonElement>();
for (const [id, t] of SHELVES) { const b = el('button', { textContent: t, onclick: () => { shelf = id; syncShelf(); } }); b.dataset.id = id; $('shelves').append(b); }
function frame(id: string, name: string, side: string, group: Shelf | 'cube' | 'none') {
  const title = group === 'cube' || !side ? name : `${side} ${name}`, b = el('button', { className: 'frame', title, onclick: () => chooseFilm(id) }, el('span', {}, el('b', { textContent: name }), el('small', { textContent: side })), el('canvas', { width: 272, height: 182 }));
  b.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 140 130" preserveAspectRatio="none" aria-hidden="true"><path vector-effect="non-scaling-stroke" d="M22 9C58 1 108 3 128 13c12 9 11 88 3 104-14 13-98 14-118 5C2 108 3 30 9 16c7-9 44-14 84-12"/></svg>');
  b.dataset.group = group; b.setAttribute('aria-label', title); frames.set(id, b); const cell = el('div', { className: 'cell' }, b); if (group === 'none') return cell;
  const star = el('button', { className: 'star', onclick: () => toggleFav(id) });
  star.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.4l-5.7 3.1 1.2-6.4L2.8 9.7l6.4-.8z"/></svg>'; star.setAttribute('aria-label', 'Yêu thích ' + title);
  cell.append(star); syncStar(id, star); return cell;
}
function syncStar(id: string, star = frames.get(id)?.nextElementSibling as HTMLElement | null) { if (!star) return; const on = favs.has(id); star.setAttribute('aria-pressed', String(on)); star.title = on ? 'Bỏ khỏi Yêu thích' : 'Thêm vào Yêu thích'; }
function toggleFav(id: string) { if (!favs.delete(id)) favs.add(id); const kept = storeFavs(favs); syncStar(id); syncShelves(); if (!kept) toast('Bộ nhớ trình duyệt đã đầy hoặc bị chặn nên dấu yêu thích sẽ mất khi đóng ứng dụng.'); }
function buildStrip() {
  frames.clear(); $('strip').replaceChildren(frame('none', 'Không dùng film', '', 'none'), ...cubeList.map((c) => frame(c.id, c.title, 'LUT', 'cube')), ...['negative', 'slide', 'bw'].flatMap((s) => FILMS.filter((f) => f.shelf === s)).map((f) => frame(f.id, f.name, f.brand, f.shelf)));
  syncShelf(); syncFrames();
}
function syncShelves() { for (const b of $('shelves').children as Iterable<HTMLElement>) { const id = b.dataset.id; b.setAttribute('aria-pressed', String(id === shelf)); if (id !== shelf) b.hidden = (id === 'cube' && !cubeList.length) || (id === 'fav' && ![...favs].some((f) => frames.has(f))); } }
/** A film whose star was just taken away stays on the favourites shelf until the shelf is opened again, so a slip is easy to undo. */
function syncShelf() {
  syncShelves();
  for (const [id, b] of frames) b.parentElement!.hidden = shelf !== 'all' && b.dataset.group !== 'none' && (shelf === 'fav' ? !favs.has(id) : b.dataset.group !== shelf);
  $('strip').scrollLeft = 0; showChosen();
}
function syncFrames() { for (const [id, b] of frames) b.setAttribute('aria-pressed', String(id === look.film)); }
function showChosen() { const b = frames.get(look.film), s = $('strip'); const cell = b?.parentElement; if (b && cell && !cell.hidden && s.clientWidth) { const x = cell.offsetLeft - s.offsetLeft; if (x < s.scrollLeft || x + b.offsetWidth > s.scrollLeft + s.clientWidth) s.scrollLeft = x - (s.clientWidth - b.offsetWidth) / 2; } }
syncs.push(() => { syncFrames(); showChosen(); });

// The canister beside the strip is the film in use, and the way to the shelf.
const rollOf = (id: string): Roll => { const f = filmById(id), c = cubeList.find((q) => q.id === id); return f ? { id, brand: f.brand, name: f.name, group: f.shelf, iso: f.iso } : c ? { id, brand: '', name: c.title, group: 'cube', iso: 0 } : { id: 'none', brand: '', name: 'Không dùng film', group: 'none', iso: 0 }; };
const canister = $('canister'); let loaded = '';
function drawLoaded() {
  const c = canister.querySelector('canvas')!, w = c.clientWidth, h = c.clientHeight, k = dpr(), key = [look.film, w, h, k].join(); if (!w || key === loaded) return; const before = loaded.split(',')[0]; loaded = key;
  c.width = w * k; c.height = h * k; const x = c.getContext('2d')!; x.scale(k, k); const u = Math.min(w / 28, h / 58); drawCanister(x, rollOf(look.film), w / 2, h / 2 + 26 * u, u, 0, false); canister.setAttribute('aria-label', `Kệ film, đang dùng ${filmName()}`);
  if (before && before !== look.film) { canister.classList.remove('in'); void canister.offsetWidth; canister.classList.add('in'); }
}
syncs.push(drawLoaded); new ResizeObserver(drawLoaded).observe(canister); void document.fonts.ready.then(() => { loaded = ''; drawLoaded(); });
canister.onclick = () => openShelf({
  rolls: () => [...frames.keys()].map(rollOf), chosen: () => look.film, thumb: (id) => frames.get(id)?.querySelector('canvas') ?? null, isFav: (id) => favs.has(id), toggleFav, load: chooseFilm,
  print: (id) => { const k = Math.max(864 / renderer.width, 576 / renderer.height); renderer.setLook(lit(withFilm(id), current), cubes, 17); const c = renderer.render(Math.max(1, Math.round(renderer.width * k)), Math.max(1, Math.round(renderer.height * k))); renderer.setLook(lit(look, current), cubes, 33); return c; },
});

let sheet = 0;
/** Print the open photo through every film, a few frames at a time so the page stays responsive. */
function printSheet() {
  const run = ++sheet, todo = [...frames.keys()], k = Math.max(272 / renderer.width, 182 / renderer.height), w = Math.max(1, Math.round(renderer.width * k)), h = Math.max(1, Math.round(renderer.height * k));
  const step = () => {
    if (run !== sheet) return;
    const end = performance.now() + 12;
    while (todo.length && performance.now() < end) {
      const id = todo.shift()!, c = frames.get(id)?.querySelector('canvas'), f = filmById(id); if (!c) continue;
      renderer.setLook({ ...neutral(), film: id, halation: f?.halation ?? 0 }, cubes, 17); renderer.render(w, h, c);
    }
    renderer.setLook(lit(look, current), cubes, coarse ? 17 : 33); paint();
    if (todo.length) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

// ---------------------------------------------------------------- opening
/** Shrink a picture this device cannot hold. keep: leave the original open and always return a copy. */
type Picture = ImageBitmap | HTMLCanvasElement;
async function fitDevice(img: Picture, long = maxSide, keep = false): Promise<Picture> {
  const k = Math.min(1, long / Math.max(img.width, img.height), Math.sqrt(maxArea / (img.width * img.height))); if (k === 1) return keep ? createImageBitmap(img) : img;
  const small = await createImageBitmap(img, { resizeWidth: Math.max(1, Math.floor(img.width * k)), resizeHeight: Math.max(1, Math.floor(img.height * k)), resizeQuality: 'high' }); if (!keep && 'close' in img) img.close(); return small;
}
const cut = (img: Picture, c: Crop | null): Picture => { if (!c) return img; const out = cutPhoto(img, c); if ('close' in img) img.close(); return out; };
/** The open photo is kept only as cropped; `source` reads the whole one again when the crop is edited. */
let source: () => Promise<Picture> = async () => samplePhoto(), crop: Crop | null = null;
/** Returns the size the whole photo was shrunk to, if this device could not hold it. */
async function show(img: Picture) {
  fullW = img.width; fullH = img.height; img = await fitDevice(img); const size = img.width < fullW ? `${img.width} × ${img.height}` : ''; img = cut(img, crop);
  renderer.setImage(img); if ('close' in img) img.close();
  zoom = 0; cx = cy = 0.5; refresh(); printSheet();
  return size;
}
$('toCrop').onclick = async () => {
  const from = source;
  try {
    const img = await fitDevice(await from()), w = img.width, h = img.height, small = await fitDevice(img, 1600); if (source !== from) return;
    const r = lab(); r.setLook(lit(look, current), cubes, 33); r.setImage(small); const preview = r.render(small.width, small.height); if ('close' in small) small.close();
    editCrop(preview, w, h, crop, async (c) => {
      try {
        const whole = await from(); if (source !== from) return; const next = isWhole(c) ? null : c;
        if (current) { const s = current, k = await fitDevice(whole, Math.min(maxSide, Math.ceil(960 / Math.max(0.05, c.w, c.h))), true), p = cut(k, next), q = await fitDevice(p, 640, true); for (const x of [k, p, s.small]) if ('close' in x) x.close(); s.small = q; s.crop = next; keepShot(s); if (source !== from) return; }
        crop = next; await show(whole); toast(crop ? `Đã cắt còn ${cropSize(crop, ...turnedSize(crop, w, h)).join(' × ')}. Bấm Cắt, xoay để sửa lại.` : 'Ảnh đang giữ nguyên cỡ gốc.');
      } catch (e) { toast(message(e), 9000); }
    });
  } catch (e) { toast(message(e), 9000); }
};
let opening = 0;
async function open(file: File, number = 1, from: RollShot | null = null) {
  if (/\.(cube|json|txt)$/i.test(file.name)) return importLook(file);
  const turn = ++opening; toast('Đang mở ảnh…', 60000);
  try {
    const { bitmap, ...rest } = await openPhoto(file); if (turn !== opening) return bitmap.close();
    closeCrop(); source = async () => (await openPhoto(file)).bitmap; crop = from?.crop ?? null; current = from; photo = rest; frameNo = number; const smaller = await show(bitmap); syncAll(); showRoll(false); $('again').hidden = true; if (from) keepRoll(); $('fileName').textContent = file.name; $('note').hidden = true;
    toast(rest.fromRaw ? `Đã mở ảnh JPEG ${fullW} × ${fullH} có sẵn trong file RAW. Ảnh này đã mang màu Picture Control của máy.` : smaller ? `Ảnh ${fullW} × ${fullH} vượt giới hạn của thiết bị nên được thu còn ${smaller}.` : `Đã mở ${file.name}.`, rest.fromRaw || smaller ? 9000 : 2000);
  } catch (e) { if (turn === opening) toast(message(e), 9000); }
}
async function importLook(file: File) {
  try {
    const text = await file.text();
    if (/^\s*\{/.test(text)) {
      const o = JSON.parse(text) as { app?: string; look?: unknown; cube?: unknown }; if (o.app !== 'film-look-lab') throw new Error('File .json này không phải look của Film Look Lab.');
      const c = o.cube ? unpackCube(o.cube) : null; if (c && !cubes.has(c.id)) addCube(c);
      const l = sanitize(o.look); setLook(l); toast(known(l).film === l.film ? 'Đã nhập look.' : 'Đã nhập look, nhưng ứng dụng không có film mà look này dùng.');
    } else {
      const { title, ...lut } = parseCube(text), c = unpackCube(packCube({ id: 'cube:' + Date.now().toString(36), title: (title || file.name.replace(/\.(cube|txt)+$/gi, '')).slice(0, 60), lut }))!;
      const stored = addCube(c); chooseFilm(c.id); toast(stored ? `Đã nhập LUT "${c.title}".` : `Đã nhập LUT "${c.title}", nhưng bộ nhớ trình duyệt đã đầy nên LUT sẽ mất khi đóng ứng dụng.`);
    }
  } catch (e) { toast(e instanceof SyntaxError ? 'File .json này bị hỏng.' : message(e), 9000); }
}
function addCube(c: Cube) { cubeList.unshift(c); cubes.set(c.id, c.lut); const ok = storeCubes(cubeList); buildStrip(); printSheet(); return ok; }
const pick = (input: HTMLInputElement, use: (f: File[]) => void) => { input.onchange = () => { const f = [...(input.files ?? [])]; input.value = ''; if (f.length) use(f); }; };
const openFiles = (f: File[]) => { if (f.length === 1) void open(f[0]); else if (f.length) void loadRoll(f, false); };
const dropFiles = (list?: FileList | null) => { if (document.querySelector('dialog[open]')) return; const f = [...(list ?? [])]; if (f.length && !$('roll').hidden && !f.some((q) => /\.(cube|json|txt)$/i.test(q.name))) void loadRoll(f, true); else openFiles(f); };
pick($<HTMLInputElement>('file'), openFiles); pick(lookFile, (f) => void importLook(f[0])); $('open').onclick = () => $('file').click();
document.addEventListener('dragover', (e) => { e.preventDefault(); stage.classList.add('drop'); });
document.addEventListener('dragleave', (e) => { if (!e.relatedTarget) stage.classList.remove('drop'); });
document.addEventListener('drop', (e) => { e.preventDefault(); stage.classList.remove('drop'); dropFiles(e.dataTransfer?.files); });
document.addEventListener('paste', (e) => { dropFiles(e.clipboardData?.files); });

// ---------------------------------------------------------------- the roll
interface RollShot { /** its key on this device */ id: string; /** brightness of this photo only, in 1/100 EV; was: before the slider moved */ ev: number; was: number; label: HTMLElement; file: File; small: ImageBitmap | HTMLCanvasElement; shot: Shot | null; marked: boolean; crop: Crop | null; canvas: HTMLCanvasElement }
const ROLL = 36; const rollBox = $<HTMLDialogElement>('rollBox'), picks = new Map<RollShot, HTMLButtonElement>(); let roll: RollShot[] = [], rollTurn = 0, rollRun = 0, darkroom: Renderer | null = null;
const lab = () => (darkroom ??= new Renderer(document.createElement('canvas'))); // its own renderer, so the photo on the stage stays put
/** Going through the roll one photo at a time. `heading`: the photo being opened, so quick presses count on from it. */
let heading: RollShot | null = null;
async function stepRoll(d: number) {
  const at = roll.indexOf((heading ?? current)!), s = roll[at + d]; if (at < 0 || !s || !$('roll').hidden) return;
  heading = s; syncSteps(); await open(s.file, at + d + 1, s); if (heading === s) { heading = null; syncSteps(); }
}
function syncSteps() {
  const at = roll.indexOf((heading ?? current)!), prev = $<HTMLButtonElement>('prev'), next = $<HTMLButtonElement>('next'); prev.hidden = next.hidden = at < 0 || roll.length < 2;
  prev.disabled = at <= 0; next.disabled = at >= roll.length - 1; $('toRoll').textContent = at < 0 ? 'Cuộn film' : `Cuộn film ${at + 1}/${roll.length}`;
}
$('prev').onclick = () => void stepRoll(-1); $('next').onclick = () => void stepRoll(1);
function showRoll(on: boolean) { $('roll').hidden = !on; syncSteps(); if (on) { drawRoll(); printRoll(); } }
let shotNo = 0;
const newShot = (o: Pick<RollShot, 'file' | 'small' | 'shot'> & Partial<RollShot>): RollShot => ({ id: `${Date.now().toString(36)}-${shotNo++}`, ev: 0, was: 0, label: el('i'), marked: false, crop: null, canvas: el('canvas'), ...o });
const syncEv = (s: RollShot) => { s.label.textContent = s.ev ? evText(s.ev) : ''; };

// The roll is also written to this device, one photo after another behind the scenes, so closing the page does not lose it.
const stored = new Set<string>(); let writing: Promise<unknown> = Promise.resolve(), keeping = true;
const rollMeta = (): Meta => { const shots = roll.filter((s) => stored.has(s.id)); return { at: Date.now(), open: Math.max(0, shots.indexOf(current!)), shots: shots.map(({ id, marked, crop, was }) => ({ id, marked, crop, ev: was })) }; };
const write = (job: () => Promise<unknown>) => { writing = writing.then(async () => { if (keeping) await job(); }).catch(() => {
  keeping = false; stored.clear(); void forget().catch(() => {}); if (roll.length) toast('Máy không đủ chỗ hoặc trình duyệt không cho giữ cuộn này. Hãy lưu ảnh trước khi đóng trang.', 9000);
}); };
function keepRoll() { if (roll.length) write(async () => { if (roll.length && stored.size) await keepOnDevice(rollMeta()); }); }
function keepShot(s: RollShot) {
  write(async () => {
    if (!roll.includes(s)) return; const c = el('canvas', { width: s.small.width, height: s.small.height }); c.getContext('2d')!.drawImage(s.small, 0, 0);
    const small = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/jpeg', 0.95)); c.width = c.height = 0; if (!small) throw new Error('small'); if (!roll.includes(s)) return;
    stored.add(s.id); await keepOnDevice(rollMeta(), s.id, { file: s.file, small, shot: s.shot });
  });
}
function forgetRoll() { $('again').hidden = $('rollAgain').hidden = true; stored.clear(); keeping = true; writing = writing.then(forget).catch(() => {}); }
/** Put back the roll left on this device. */
async function reopenRoll(m: Meta) {
  const turn = ++rollTurn; $('again').hidden = $('rollAgain').hidden = true; toast('Đang mở lại cuộn film…', 60000); const back: RollShot[] = [];
  for (const { id, marked, crop, ev } of m.shots) try { const k = await keptShot(id); if (k) back.push(newShot({ id, marked, crop, ev, was: ev, file: k.file, shot: k.shot, small: await createImageBitmap(k.small) })); } catch { /* counted below */ }
  if (turn !== rollTurn) return; if (!back.length) { forgetRoll(); return toast('Trình duyệt đã xóa cuộn này. Ảnh gốc trên máy vẫn còn nguyên.', 9000); }
  roll = back; stored.clear(); for (const s of back) { stored.add(s.id); syncEv(s); }
  const at = Math.max(0, back.findIndex((s) => s.id === m.shots[m.open]?.id)); await open(back[at].file, at + 1, back[at]); if (turn !== rollTurn) return; showRoll(true);
  const lost = m.shots.length - back.length; toast(`Đã mở lại cuộn ${back.length} kiểu.` + (lost ? ` ${lost} ảnh không đọc lại được.` : ''), lost ? 9000 : 4500);
}
void kept().then((m) => {
  if (!m || roll.length || rollTurn) return; const again = $('rollAgain'); again.hidden = false; $('again').hidden = opening > 0;
  $('againText').textContent = `${m.shots.length} kiểu, ${new Date(m.at).toLocaleString('vi', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' })}`;
  $('againOpen').onclick = again.onclick = () => void reopenRoll(m); $('againDrop').onclick = () => { forgetRoll(); toast('Đã bỏ cuộn cũ. Ảnh gốc trên máy vẫn còn nguyên.'); };
}).catch(() => {});
/** Read the photos one by one and keep only a small copy of each. */
async function loadRoll(files: File[], add: boolean) {
  const turn = ++rollTurn, room = ROLL - (add ? roll.length : 0), images = files.filter((f) => !/\.(cube|json|txt)$/i.test(f.name)).sort((a, b) => a.name.localeCompare(b.name, 'vi', { numeric: true }));
  if (!room) return toast('Cuộn film đã đủ 36 kiểu.');
  const fresh: RollShot[] = [], bad: string[] = [], take = images.slice(0, room);
  for (const [i, file] of take.entries()) {
    toast(`Đang tráng cuộn film… ${i + 1}/${take.length}`, 60000);
    try { const { bitmap, shot } = await openPhoto(file), small = await fitDevice(bitmap, 640); if (turn !== rollTurn) return; fresh.push(newShot({ file, small, shot })); } catch { bad.push(file.name); }
    if (turn !== rollTurn) return;
  }
  if (!fresh.length) return toast('Không đọc được ảnh nào. Hãy chọn ảnh JPEG, PNG, WebP hoặc NEF.', 9000);
  if (!roll.length || !add) { keeping = true; stored.clear(); } $('again').hidden = $('rollAgain').hidden = true;
  roll = add ? [...roll, ...fresh] : fresh;
  if (roll.every((s) => s.shot?.taken)) roll.sort((a, b) => a.shot!.taken.localeCompare(b.shot!.taken)); // the order they were taken
  for (const s of fresh) keepShot(s);
  if (!add) { await open(roll[0].file, 1, roll[0]); if (turn !== rollTurn) return; }
  showRoll(true);
  const over = images.length - take.length;
  toast(`Cuộn film có ${roll.length} kiểu. Đổi film bên dưới, cả cuộn đổi theo.` + (over > 0 ? ` Một cuộn chỉ có 36 kiểu nên ${over} ảnh bị bỏ lại.` : '') + (bad.length ? ` Không đọc được: ${bad.join(', ')}.` : ''), over > 0 || bad.length ? 12000 : 5000);
}
function drawRoll() {
  const n = roll.length; $('rollTitle').textContent = n ? `Cuộn film, ${n} kiểu` : 'Cuộn film'; $('rollEmpty').hidden = !!n; $('rollAdd').hidden = !n || n >= ROLL; $('rollClear').hidden = !n;
  $('shots').replaceChildren(...roll.map((s, i) => {
    const view = el('button', { className: 'shot', title: s.file.name, onclick: () => void open(s.file, i + 1, s) }, el('span', {}, el('b', { textContent: String(i + 1) }), s.label, i + 1 + 'A'), s.canvas), mark = el('button', { className: 'mark', title: 'Khoanh tấm ưng ý' });
    view.setAttribute('aria-label', `Mở kiểu ${i + 1}, ${s.file.name}`); mark.setAttribute('aria-label', `Khoanh kiểu ${i + 1}`);
    mark.innerHTML = '<svg viewBox="0 0 24 24" width="22" aria-hidden="true"><path d="m4 20 1-5L16 4l4 4L9 19z"/></svg>';
    const li = el('li', {}, view, mark); li.insertAdjacentHTML('beforeend', `<svg class="ring" viewBox="0 0 140 130" preserveAspectRatio="none" aria-hidden="true"><path vector-effect="non-scaling-stroke" d="${RING}"/></svg>`);
    const sync = () => { li.classList.toggle('marked', s.marked); mark.setAttribute('aria-pressed', String(s.marked)); }; mark.onclick = () => { s.marked = !s.marked; sync(); keepRoll(); }; sync(); return li;
  }));
}
const printShot = (s: RollShot, long: number, out?: HTMLCanvasElement, fine = 17) => { const r = lab(), k = long / Math.max(s.small.width, s.small.height); r.setLook(lit(look, s), cubes, fine); r.setImage(s.small); return r.render(Math.max(1, Math.round(s.small.width * k)), Math.max(1, Math.round(s.small.height * k)), out); };
/** Reprint the contact sheet on screen and the small prints in the save box, a few at a time. */
function printRoll() {
  const todo: [RollShot, number, HTMLCanvasElement][] = [...(rollBox.open ? [...picks].map(([s, b]): [RollShot, number, HTMLCanvasElement] => [s, 240, b.querySelector('canvas')!]) : []), ...($('roll').hidden ? [] : roll.map((s): [RollShot, number, HTMLCanvasElement] => [s, 360, s.canvas]))];
  if (!todo.length) return; const run = ++rollRun;
  const step = () => {
    if (run !== rollRun) return; const end = performance.now() + 14;
    while (todo.length && performance.now() < end) printShot(...todo.shift()!);
    if (todo.length) requestAnimationFrame(step);
  };
  step();
}
$('toRoll').onclick = () => showRoll(true); $('rollBack').onclick = () => showRoll(false);
$('rollPick').onclick = $('rollAdd').onclick = () => $('rollFiles').click(); pick($<HTMLInputElement>('rollFiles'), (f) => void loadRoll(f, roll.length > 0));
$('rollClear').onclick = () => { const old = roll; roll = []; rollRun++; forgetRoll(); showRoll(false); toast(`Đã bỏ cuộn ${old.length} kiểu. Ảnh gốc trên máy vẫn còn nguyên.`); };

// ---------------------------------------------------------------- saving
async function saveFile(data: Blob, filename: string) {
  if (window.claude?.use) {
    const d = (await window.claude.use('downloads')) as Downloads | null;
    if (!d) throw new Error('Trang này chưa được phép lưu file. Hãy mở bản cài trên máy tính.');
    if (filename.endsWith('.cube')) filename += '.txt'; // the host only takes known file types; the app reads it back as is
    try { await d.save({ filename, data }); } catch (e) { const c = (e as { code?: string }).code; if (c === 'declined') return false; throw new Error(c === 'host_unavailable' ? 'Ứng dụng Claude trên máy này không lưu được file. Hãy mở trang bằng trình duyệt.' : 'Không lưu được file. Hãy thử lại sau giây lát.'); }
    return filename;
  }
  const file = new File([data], filename, { type: data.type });
  // iPhone and iPad: only the share sheet can put a picture in Photos. (iPadOS calls itself a Mac, but has a touch screen.) Elsewhere a download reaches the gallery.
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  if (ios && data.type.startsWith('image/') && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return filename; } catch (e) { if ((e as Error).name === 'AbortError') return false; }
  }
  const a = el('a', { href: URL.createObjectURL(data), download: filename }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  return filename;
}
const box = $<HTMLDialogElement>('saveBox'), size = $<HTMLSelectElement>('size');
/** Finished size of the renderer's photo with its frame, and the scale that brings its long side to `long` (0: as large as this device allows). */
function outer(r: Renderer, shot: Shot | null, long: number) {
  const m = margins(r.width, r.height, finish, shot), w = r.width + m.l + m.r, h = r.height + m.t + m.b;
  return { w, h, k: Math.min(1, long ? long / Math.max(w, h) : 1, Math.sqrt(maxArea / (w * h))) };
}
function compose(r: Renderer, shot: Shot | null, number: number, long: number): HTMLCanvasElement {
  const { k } = outer(r, shot, long), w = Math.max(1, Math.round(r.width * k)), h = Math.max(1, Math.round(r.height * k)), c = r.render(w, h); if (!active(finish)) return c;
  const m = margins(w, h, finish, shot), out = el('canvas', { width: w + m.l + m.r, height: h + m.t + m.b }), x = out.getContext('2d'); if (!x) throw new Error('Không đủ bộ nhớ để tạo ảnh cỡ này. Hãy chọn cỡ nhỏ hơn.');
  x.drawImage(c, m.l, m.t); c.width = c.height = 0; x.translate(m.l, m.t); drawFinish(x, w, h, finish, shot, { film: filmName(), number }); return out;
}
async function encode(c: HTMLCanvasElement, type: string, exif: Uint8Array | null) {
  const blob = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/' + type, 0.95)); c.width = c.height = 0;
  if (!blob) throw new Error('Không đủ bộ nhớ để tạo ảnh cỡ này. Hãy chọn cỡ nhỏ hơn.');
  return type === 'jpeg' && exif ? new Blob([insertExif(new Uint8Array(await blob.arrayBuffer()), exif) as BlobPart], { type: 'image/jpeg' }) : blob;
}
$('save').onclick = () => {
  if (roll.length && (!$('roll').hidden || roll.includes(current!))) return askRoll();
  const o = outer(renderer, photo.shot, 0), long = Math.round(Math.max(o.w, o.h) * o.k);
  size.replaceChildren(...[long, 4096, 2048, 1080].filter((v, i) => !i || v < long).map((v, i) => el('option', { value: String(i ? v : 0), textContent: `${i ? '' : 'Lớn nhất: '}${Math.round((o.w * o.k * v) / long)} × ${Math.round((o.h * o.k * v) / long)}` })));
  box.showModal();
};
$('closeSave').onclick = () => box.close(); box.onclick = (e) => { if (e.target === box) box.close(); };
const lookName = () => (filmById(look.film)?.id ?? (look.film === 'none' ? 'look' : 'lut'));
async function working(id: string, job: () => Promise<string | false>) {
  const b = $<HTMLButtonElement>(id), t = b.textContent; b.disabled = true; b.textContent = 'Đang tạo file…';
  await new Promise((r) => setTimeout(r, 30));
  try { const n = await job(); if (n) { box.close(); toast(`Đã lưu ${n}.`); } } catch (e) { box.close(); toast(message(e), 9000); } finally { b.disabled = false; b.textContent = t; }
}
$('savePhoto').onclick = () => working('savePhoto', async () => {
  const type = $<HTMLSelectElement>('format').value; renderer.setLook(lit(look, current), cubes, 33);
  return saveFile(await encode(compose(renderer, photo.shot, frameNo, +size.value), type, photo.exif), `${photo.name}-${lookName()}.${type === 'jpeg' ? 'jpg' : 'png'}`);
});
$('saveCube').onclick = () => working('saveCube', () => saveFile(new Blob([writeCube(bakeFull(look, 33, cubes), lookName())], { type: 'text/plain' }), lookName() + '.cube'));
$('saveLook').onclick = () => working('saveLook', () => { const c = cubeList.find((q) => q.id === look.film); return saveFile(new Blob([JSON.stringify({ app: 'film-look-lab', version: 1, look, ...(c && { cube: packCube(c) }) })], { type: 'application/json' }), lookName() + '.json'); });

// The whole roll: each photo is opened, printed and saved in turn, so memory holds one at a time.
const saveRoll = $<HTMLButtonElement>('saveRoll'), saveSheet = $<HTMLButtonElement>('saveSheet'), rollOptions = $<HTMLFieldSetElement>('rollOptions'); let rollJob = 0, share: File[] = [];
/** Starts with the photo being looked at; from the contact sheet, with the circled ones, or all if none is circled. */
function askRoll() {
  const marked = roll.filter((s) => s.marked), viewing = $('roll').hidden; picks.clear();
  $('picks').replaceChildren(...roll.map((s, i) => {
    const b = el('button', { title: s.file.name, onclick: () => { b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')); repick(); } }, el('canvas'), el('b', { textContent: String(i + 1) }));
    b.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 5 5 9-10"/></svg>'); b.setAttribute('aria-label', `Kiểu ${i + 1}, ${s.file.name}`); picks.set(s, b); return el('li', {}, b);
  }));
  $('pickOpen').hidden = !viewing; $('pickMarked').hidden = !marked.length; $('pickMarked').textContent = `Đã khoanh (${marked.length})`; $('pickAll').textContent = `Cả cuộn (${roll.length})`;
  choose((s) => (viewing ? s === current : !marked.length || s.marked)); rollBox.showModal(); printRoll();
  if (viewing) picks.get(current!)?.scrollIntoView({ block: 'nearest' });
}
const choose = (want: (s: RollShot) => boolean) => { for (const [s, b] of picks) b.setAttribute('aria-pressed', String(want(s))); repick(); };
$('pickOpen').onclick = () => choose((s) => s === current); $('pickMarked').onclick = () => choose((s) => s.marked); $('pickAll').onclick = () => choose(() => true); $('pickNone').onclick = () => choose(() => false);
const chosen = () => roll.map((s, i) => ({ s, i })).filter(({ s }) => picks.get(s)?.getAttribute('aria-pressed') === 'true');
function rollReady() { const n = chosen().length; saveRoll.textContent = share.length ? `Chia sẻ ${share.length} ảnh` : n ? `Lưu ${n} ảnh` : 'Chưa chọn ảnh'; saveRoll.disabled = !n; rollOptions.disabled = false; $('closeRoll').textContent = 'Đóng'; }
const repick = () => { share = []; rollReady(); };
$('rollSize').onchange = $('rollFormat').onchange = repick;
const stopRoll = () => { rollJob++; rollBox.close(); }; $('closeRoll').onclick = stopRoll; rollBox.addEventListener('cancel', () => { rollJob++; });
saveRoll.onclick = async () => {
  if (share.length) { try { await navigator.share({ files: share }); toast(`Đã chia sẻ ${share.length} ảnh.`); rollBox.close(); } catch (e) { if ((e as Error).name !== 'AbortError') toast('Máy không nhận từng này ảnh một lúc. Hãy chọn cỡ nhỏ hơn hoặc khoanh ít tấm hơn.', 9000); } return; }
  const job = ++rollJob, list = chosen(), long = +$<HTMLSelectElement>('rollSize').value, type = $<HTMLSelectElement>('rollFormat').value, bad: string[] = [], files: File[] = []; let done = 0, declined = false;
  rollRun++; saveRoll.disabled = rollOptions.disabled = true; $('closeRoll').textContent = 'Dừng';
  const together = list.length > 1 && iOS && !window.claude?.use && !!navigator.canShare; // iPhone: one share sheet for all of them
  for (const { s, i } of list) {
    saveRoll.textContent = `Đang in ảnh ${done + bad.length + 1}/${list.length}…`; await new Promise((r) => setTimeout(r, 30));
    if (job !== rollJob) break;
    try {
      const { bitmap, exif, shot, name } = await openPhoto(s.file), img = cut(await fitDevice(bitmap), s.crop), r = lab(); r.setLook(lit(look, s), cubes, 33); r.setImage(img); if ('close' in img) img.close();
      const blob = await encode(compose(r, shot, i + 1, long), type, exif), file = `${String(i + 1).padStart(2, '0')}-${name}-${lookName()}.${type === 'jpeg' ? 'jpg' : 'png'}`; if (job !== rollJob) break;
      if (together) files.push(new File([blob], file, { type: blob.type })); else { if (!(await saveFile(blob, file))) { declined = true; break; } await new Promise((r) => setTimeout(r, 250)); }
      done++;
    } catch { bad.push(s.file.name); }
  }
  printRoll(); const failed = bad.length ? ` Không lưu được: ${bad.join(', ')}.` : '';
  if (job !== rollJob) return toast(together ? 'Đã dừng.' : `Đã dừng sau ${done} ảnh.`);
  if (declined && !done) return rollReady(); // the person closed the share sheet: leave the choice as it was
  if (files.length && navigator.canShare({ files })) { share = files; rollReady(); if (failed) toast(failed.trim(), 9000); return; }
  if (files.length) { rollReady(); return toast('Máy không nhận từng này ảnh một lúc. Hãy chọn cỡ nhỏ hơn hoặc khoanh ít tấm hơn.', 9000); }
  rollBox.close(); toast(`Đã lưu ${done}/${list.length} ảnh.` + failed, failed ? 12000 : 4500);
};
saveSheet.onclick = async () => {
  const t = saveSheet.textContent; saveSheet.disabled = true; saveSheet.textContent = 'Đang tạo file…'; await new Promise((r) => setTimeout(r, 30)); rollRun++;
  try {
    const days = roll.map((s) => s.shot?.taken.slice(0, 10)).filter(Boolean).sort() as string[], vn = (d: string) => d.split('-').reverse().join('.'), a = days[0], z = days.at(-1);
    const when = a && z ? (a === z ? vn(a) : `${vn(a)} – ${vn(z)}`) : '', c = contactSheet(roll.map((s) => ({ canvas: printShot(s, 504, undefined, 33), marked: s.marked })), filmName(), [`${roll.length} kiểu`, when].filter(Boolean).join(' · '));
    const n = await saveFile(await encode(c, 'jpeg', null), `contact-sheet-${lookName()}.jpg`); if (n) { rollBox.close(); toast(`Đã lưu ${n}.`); }
  } catch (e) { toast(message(e), 9000); } finally { saveSheet.disabled = false; saveSheet.textContent = t; printRoll(); }
};

document.addEventListener('keydown', (e) => {
  if (document.querySelector('dialog[open]') || (e.target as Element).matches('input[type=text],input[type=date]')) return;
  const k = e.key.toLowerCase(), mod = e.ctrlKey || e.metaKey;
  if (mod && k === 'z') { e.preventDefault(); (e.shiftKey ? redo : undo)(); } else if (mod && k === 'y') { e.preventDefault(); redo(); }
  else if (mod && k === 'o') { e.preventDefault(); $('file').click(); } else if (mod && k === 's') { e.preventDefault(); $('save').click(); }
  else if ((e.key === 'PageUp' || e.key === 'PageDown') && roll.length && $('roll').hidden) { e.preventDefault(); void stepRoll(e.key === 'PageUp' ? -1 : 1); }
  else if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !(e.target as Element).matches('input,select,#split')) {
    e.preventDefault(); const ids = [...frames].filter(([, b]) => !b.parentElement!.hidden).map(([id]) => id), i = ids.indexOf(look.film) + (e.key === 'ArrowLeft' ? -1 : 1); if (ids[i]) chooseFilm(ids[i]);
  }
});

buildStrip(); syncAll(); showTab('film'); $('fileName').textContent = 'Ảnh mẫu'; void show(samplePhoto());
