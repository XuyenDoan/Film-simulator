import { Renderer, type View } from '../engine/renderer.ts';
import { FILMS, filmById, type Shelf } from '../engine/film.ts';
import { parseCube, writeCube, type Lut3D } from '../engine/lut.ts';
import { BANDS, bakeFull, fullFn, neutral, RANGES, sanitize, type Look, type Slider } from '../engine/look.ts';
import { insertExif, openPhoto, type Photo } from '../engine/files.ts';
import { samplePhoto } from './sample.ts';
import { loadCubes, loadLook, loadSaved, packCube, storeCubes, storeLook, storeSaved, unpackCube, type Cube } from './store.ts';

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
let past: string[] = [], future: string[] = [], committed = JSON.stringify(look);
let photo: Omit<Photo, 'bitmap'> = { name: 'anh-mau', exif: null, fromRaw: false }, fullW = 0, fullH = 0, band = 0;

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
function queue() { queued ||= requestAnimationFrame(() => { queued = 0; renderer.setLook(look, cubes, coarse ? 17 : 33); paint(); if (!coarse) drawCurve(); }); }

const stage = $('stage'), view = $<HTMLCanvasElement>('view'), split = $('split');
let zoom = 0, cx = 0.5, cy = 0.5, splitAt = 0.5; // zoom 0 = fit; otherwise CSS pixels per photo pixel
const dpr = () => Math.min(3, window.devicePixelRatio || 1);
const fitZoom = () => Math.min((stage.clientWidth - 24) / renderer.width, (stage.clientHeight - 24) / renderer.height, 1);
function place(): { v: View; left: number; top: number; w: number; h: number } {
  const z = zoom || fitZoom(), W = renderer.width * z, H = renderer.height * z, sw = stage.clientWidth, sh = stage.clientHeight;
  const w = Math.max(1, Math.min(W, sw)), h = Math.max(1, Math.min(H, sh)), vw = w / W, vh = h / H;
  cx = Math.max(vw / 2, Math.min(1 - vw / 2, cx)); cy = Math.max(vh / 2, Math.min(1 - vh / 2, cy));
  return { v: { x: cx - vw / 2, y: cy - vh / 2, w: vw, h: vh }, left: (sw - w) / 2, top: (sh - h) / 2, w, h };
}
function paint() {
  if (!renderer.width || !stage.clientWidth || !stage.clientHeight) return;
  const p = place(), pw = Math.max(1, Math.round(p.w * dpr())), ph = Math.max(1, Math.round(p.h * dpr()));
  if (view.width !== pw || view.height !== ph) { view.width = pw; view.height = ph; }
  Object.assign(view.style, { left: p.left + 'px', top: p.top + 'px', width: p.w + 'px', height: p.h + 'px' });
  split.style.left = p.left + p.w * splitAt + 'px';
  renderer.draw(p.v, original, split.hidden ? -1 : p.v.x + p.v.w * splitAt);
  $('fit').setAttribute('aria-pressed', String(!zoom)); $('actual').setAttribute('aria-pressed', String(Math.abs(zoom * dpr() - 1) < 1e-6));
}
new ResizeObserver(() => paint()).observe(stage);

function zoomTo(z: number, x = stage.clientWidth / 2, y = stage.clientHeight / 2) {
  const p = place(), old = zoom || fitZoom(), px = p.v.x + (x - p.left) / (renderer.width * old), py = p.v.y + (y - p.top) / (renderer.height * old);
  zoom = z <= fitZoom() * 1.001 ? 0 : Math.min(z, 8 / dpr());
  const n = zoom || fitZoom();
  cx = px - (x - stage.clientWidth / 2) / (renderer.width * n); cy = py - (y - stage.clientHeight / 2) / (renderer.height * n);
  paint();
}

const fingers = new Map<number, { x: number; y: number }>(); let moved = false, lastTap = 0;
const local = (e: PointerEvent | WheelEvent) => { const r = stage.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
stage.addEventListener('pointerdown', (e) => { if ((e.target as Element).closest('button,#split')) return; stage.setPointerCapture(e.pointerId); if (!fingers.size) moved = false; fingers.set(e.pointerId, local(e)); });
stage.addEventListener('pointermove', (e) => {
  const was = fingers.get(e.pointerId); if (!was) return;
  const now = local(e), other = [...fingers].find(([id]) => id !== e.pointerId)?.[1], z = zoom || fitZoom();
  if (Math.hypot(now.x - was.x, now.y - was.y) > 2) moved = true;
  if (other) { const a = Math.hypot(was.x - other.x, was.y - other.y), b = Math.hypot(now.x - other.x, now.y - other.y); if (a > 8) zoomTo((z * b) / a, (now.x + other.x) / 2, (now.y + other.y) / 2); }
  cx -= (now.x - was.x) / (renderer.width * z) / fingers.size; cy -= (now.y - was.y) / (renderer.height * z) / fingers.size;
  fingers.set(e.pointerId, now); paint();
});
const lift = (e: PointerEvent) => {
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
  const now = JSON.stringify(look); if (now === committed) return;
  past.push(committed); if (past.length > 100) past.shift(); future = []; committed = now; storeLook(look); syncHistory();
}
function restore(s: string) { committed = s; look = known(sanitize(JSON.parse(s))); storeLook(look); syncAll(); refresh(); syncHistory(); }
const undo = () => { const s = past.pop(); if (s) { future.push(committed); restore(s); } }, redo = () => { const s = future.pop(); if (s) { past.push(committed); restore(s); } };
function syncHistory() { $<HTMLButtonElement>('undo').disabled = !past.length; $<HTMLButtonElement>('redo').disabled = !future.length; }
$('undo').onclick = undo; $('redo').onclick = redo;
function setLook(l: Look) { look = known(l); commit(); syncAll(); refresh(); }
function chooseFilm(id: string) {
  const from = filmById(look.film), to = filmById(id), l = { ...look, film: id, strength: 100 };
  // grain and halation follow the film until the user sets their own
  if (l.grain === (from?.grain ?? 0)) l.grain = to?.grain ?? 0;
  if (l.halation === (from?.halation ?? 0)) l.halation = to?.halation ?? 0;
  setLook(l);
}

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
const percent = (v: number) => v + '%';
function section(tab: string, title: string, ...kids: Node[]) { const s = el('section', {}, el('h2', { textContent: title }), ...kids); s.dataset.of = tab; $('panel').append(s); return s; }

const curve = el('canvas', { id: 'curve' }); curve.setAttribute('role', 'img'); curve.setAttribute('aria-label', 'Đường cong tông: xám vào, ba kênh đỏ, lục, lam ra');
const wbBox = el('input', { type: 'checkbox', id: 'filmWb' });
wbBox.onchange = () => { look = { ...look, filmWb: wbBox.checked }; commit(); refresh(); };
const wbRow = el('label', { className: 'check' }, wbBox, 'Dùng cân bằng trắng của film');
syncs.push(() => { wbBox.checked = look.filmWb; const w = filmById(look.film)?.wb; wbRow.hidden = !w || !(w.temp || w.tint); });
section('film', 'Film', plain('strength', 'Độ đậm của film', percent), wbRow, curve);
section('light', 'Ánh sáng', plain('exposure', 'Phơi sáng', (v) => (v > 0 ? '+' : '') + (v / 100).toFixed(2).replace('.', ',') + ' EV'), plain('contrast', 'Tương phản'), plain('highlights', 'Vùng sáng'), plain('shadows', 'Vùng tối'), plain('fade', 'Đen phai'), plain('white', 'Trắng dịu'));
const bands = el('div', { id: 'bands' }); bands.setAttribute('role', 'radiogroup'); bands.setAttribute('aria-label', 'Dải màu cần chỉnh');
BANDS.forEach((b, i) => { const n = el('button', { title: b.name, onclick: () => { band = i; syncAll(); } }); n.style.setProperty('--c', b.css); n.setAttribute('role', 'radio'); n.setAttribute('aria-label', b.name); bands.append(n); });
const bandHint = el('p', { className: 'hint' });
syncs.push(() => { [...bands.children].forEach((n, i) => n.setAttribute('aria-checked', String(i === band))); bandHint.textContent = `Đang chỉnh dải màu: ${BANDS[band].name.toLowerCase()}`; });
const mix = (k: 0 | 1 | 2, id: string, label: string) => slider(id, label, [-100, 100], () => look.mixer[band][k], (v) => { const m = look.mixer.map((x) => [...x]) as Look['mixer']; m[band][k] = v; look = { ...look, mixer: m }; }, () => 0);
section('colour', 'Màu sắc', plain('temp', 'Nhiệt độ màu', undefined, undefined, 'linear-gradient(90deg,#4a7fd0,#a9a9a9,#e0982f)'), plain('tint', 'Sắc lục / hồng', undefined, undefined, 'linear-gradient(90deg,#4b9b4b,#a9a9a9,#c659a5)'), plain('saturation', 'Độ rực'), bands, bandHint, mix(0, 'mixHue', 'Đổi sắc'), mix(1, 'mixSat', 'Độ rực của dải'), mix(2, 'mixLight', 'Độ sáng của dải'));
section('texture', 'Chất film', plain('grain', 'Hạt film', percent, () => filmById(look.film)?.grain ?? 0), plain('grainSize', 'Cỡ hạt', percent), plain('halation', 'Halation (quầng đỏ quanh đèn)', percent, () => filmById(look.film)?.halation ?? 0), plain('halationSize', 'Độ rộng quầng', percent), el('p', { className: 'hint', textContent: 'Bấm 100% để thấy đúng hạt film. Khi thu nhỏ ảnh, hạt mịn sẽ hòa vào nhau.' }));

const nameBox = el('input', { id: 'lookName', type: 'text', maxLength: 60, placeholder: 'Tên look' }); nameBox.setAttribute('aria-label', 'Tên look');
const mine = el('ul', { id: 'mine' }), lookFile = el('input', { type: 'file', accept: '.cube,.json,.txt', id: 'lookFile', hidden: true });
function drawMine() {
  mine.replaceChildren(...saved.map((s, i) => { const x = el('button', { textContent: 'Xóa', onclick: () => { const gone = saved[i]; saved = saved.filter((_, k) => k !== i); storeSaved(saved); drawMine(); toast(`Đã xóa "${gone.name}".`); } }); x.setAttribute('aria-label', 'Xóa ' + s.name); return el('li', {}, el('button', { textContent: s.name, onclick: () => setLook(s.look) }), x); }));
}
const keep = () => {
  const film = filmById(look.film), name = nameBox.value.trim() || `${film?.name ?? cubeList.find((c) => c.id === look.film)?.title ?? 'Look'} ${saved.length + 1}`;
  saved = [{ name, look: structuredClone(look) }, ...saved.filter((s) => s.name !== name)]; nameBox.value = ''; drawMine();
  toast(storeSaved(saved) ? `Đã lưu "${name}" trên thiết bị này.` : 'Bộ nhớ trình duyệt đã đầy hoặc bị chặn. Hãy dùng Lưu > Lưu look .json.');
};
nameBox.onkeydown = (e) => { if (e.key === 'Enter') keep(); };
section('mine', 'Look của tôi', el('div', { className: 'saveName' }, nameBox, el('button', { textContent: 'Lưu look', onclick: keep })), mine,
  el('div', { className: 'buttons' }, el('button', { textContent: 'Nhập .cube hoặc .json', onclick: () => lookFile.click() }), el('button', { textContent: 'Đặt lại tất cả', onclick: () => setLook(neutral()) })), lookFile,
  el('p', { className: 'hint', textContent: 'LUT .cube cần là loại dùng cho ảnh thường (sRGB/Rec.709). LUT cho V-Log hay N-Log sẽ ra màu sai.' }));
drawMine();

const TABS = [['film', 'Film'], ['light', 'Ánh sáng'], ['colour', 'Màu'], ['texture', 'Chất film'], ['mine', 'Của tôi']];
for (const [id, t] of TABS) $('tabs').append(el('button', { textContent: t, onclick: () => showTab(id) }));
function showTab(id: string) { document.body.dataset.tab = id; [...$('tabs').children].forEach((b, i) => b.setAttribute('aria-pressed', String(TABS[i][0] === id))); $('panel').scrollTop = 0; if (id === 'film') { drawCurve(); showChosen(); } }

function drawCurve() {
  const w = curve.clientWidth, h = curve.clientHeight, k = dpr(); if (!w) return;
  curve.width = w * k; curve.height = h * k; const x = curve.getContext('2d')!, fn = fullFn(look, cubes), n = 96; x.scale(k, k);
  x.strokeStyle = '#c4c4c4'; x.beginPath(); x.moveTo(0, h); x.lineTo(w, 0); x.stroke();
  const pts = Array.from({ length: n + 1 }, (_, i) => fn([i / n, i / n, i / n])); x.lineWidth = 2; x.globalCompositeOperation = 'multiply';
  ['#e0483c', '#3f9d4b', '#3b6fd4'].forEach((c, q) => { x.strokeStyle = c; x.beginPath(); pts.forEach((p, i) => x.lineTo((i / n) * w, 1 + (1 - p[q]) * (h - 2))); x.stroke(); });
}

// ---------------------------------------------------------------- contact sheet
const SHELVES: [string, string][] = [['all', 'Tất cả'], ['negative', 'Âm bản màu'], ['slide', 'Dương bản'], ['bw', 'Đen trắng'], ['cube', 'LUT của tôi']];
let shelf = 'all'; const frames = new Map<string, HTMLButtonElement>();
for (const [id, t] of SHELVES) { const b = el('button', { textContent: t, onclick: () => { shelf = id; syncShelf(); } }); b.dataset.id = id; $('shelves').append(b); }
function frame(id: string, name: string, side: string, group: Shelf | 'cube' | 'none') {
  const title = group === 'cube' || !side ? name : `${side} ${name}`, b = el('button', { className: 'frame', title, onclick: () => chooseFilm(id) }, el('span', {}, el('b', { textContent: name }), el('small', { textContent: side })), el('canvas', { width: 272, height: 182 }));
  b.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 140 130" preserveAspectRatio="none" aria-hidden="true"><path vector-effect="non-scaling-stroke" d="M22 9C58 1 108 3 128 13c12 9 11 88 3 104-14 13-98 14-118 5C2 108 3 30 9 16c7-9 44-14 84-12"/></svg>');
  b.dataset.group = group; b.setAttribute('aria-label', title); frames.set(id, b); return b;
}
function buildStrip() {
  frames.clear(); $('strip').replaceChildren(frame('none', 'Không dùng film', '', 'none'), ...cubeList.map((c) => frame(c.id, c.title, 'LUT', 'cube')), ...['negative', 'slide', 'bw'].flatMap((s) => FILMS.filter((f) => f.shelf === s)).map((f) => frame(f.id, f.name, f.brand, f.shelf)));
  syncShelf(); syncFrames();
}
function syncShelf() {
  for (const b of $('shelves').children as Iterable<HTMLElement>) { b.setAttribute('aria-pressed', String(b.dataset.id === shelf)); if (b.dataset.id === 'cube') b.hidden = !cubeList.length; }
  for (const b of frames.values()) b.hidden = shelf !== 'all' && b.dataset.group !== shelf && b.dataset.group !== 'none';
  $('strip').scrollLeft = 0; showChosen();
}
function syncFrames() { for (const [id, b] of frames) b.setAttribute('aria-pressed', String(id === look.film)); }
function showChosen() { const b = frames.get(look.film), s = $('strip'); if (b && !b.hidden && s.clientWidth) { const x = b.offsetLeft - s.offsetLeft; if (x < s.scrollLeft || x + b.offsetWidth > s.scrollLeft + s.clientWidth) s.scrollLeft = x - (s.clientWidth - b.offsetWidth) / 2; } }
syncs.push(() => { syncFrames(); showChosen(); });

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
    renderer.setLook(look, cubes, coarse ? 17 : 33); paint();
    if (todo.length) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

// ---------------------------------------------------------------- opening
async function show(img: ImageBitmap | HTMLCanvasElement) {
  fullW = img.width; fullH = img.height;
  const k = Math.min(1, maxSide / Math.max(fullW, fullH), Math.sqrt(maxArea / (fullW * fullH)));
  if (k < 1) { const small = await createImageBitmap(img, { resizeWidth: Math.floor(fullW * k), resizeHeight: Math.floor(fullH * k), resizeQuality: 'high' }); if ('close' in img) img.close(); img = small; }
  renderer.setImage(img); if ('close' in img) img.close();
  zoom = 0; cx = cy = 0.5; refresh(); printSheet();
  return k < 1;
}
let opening = 0;
async function open(file: File) {
  if (/\.(cube|json|txt)$/i.test(file.name)) return importLook(file);
  const turn = ++opening; toast('Đang mở ảnh…', 60000);
  try {
    const { bitmap, ...rest } = await openPhoto(file); if (turn !== opening) return bitmap.close();
    const smaller = await show(bitmap); photo = rest; $('fileName').textContent = file.name; $('note').hidden = true;
    toast(rest.fromRaw ? `Đã mở ảnh JPEG ${fullW} × ${fullH} có sẵn trong file RAW. Ảnh này đã mang màu Picture Control của máy.` : smaller ? `Ảnh ${fullW} × ${fullH} vượt giới hạn của thiết bị nên được thu còn ${renderer.width} × ${renderer.height}.` : `Đã mở ${file.name}.`, rest.fromRaw || smaller ? 9000 : 2000);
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
const pick = (input: HTMLInputElement, use: (f: File) => void) => { input.onchange = () => { const f = input.files?.[0]; input.value = ''; if (f) use(f); }; };
pick($<HTMLInputElement>('file'), open); pick(lookFile, importLook); $('open').onclick = () => $('file').click();
document.addEventListener('dragover', (e) => { e.preventDefault(); stage.classList.add('drop'); });
document.addEventListener('dragleave', (e) => { if (!e.relatedTarget) stage.classList.remove('drop'); });
document.addEventListener('drop', (e) => { e.preventDefault(); stage.classList.remove('drop'); const f = e.dataTransfer?.files[0]; if (f) open(f); });
document.addEventListener('paste', (e) => { const f = e.clipboardData?.files[0]; if (f) open(f); });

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
$('save').onclick = () => {
  const long = Math.max(renderer.width, renderer.height);
  size.replaceChildren(...[long, 4096, 2048, 1080].filter((v, i) => !i || v < long).map((v, i) => el('option', { value: String(v), textContent: `${i ? '' : 'Lớn nhất: '}${Math.round((renderer.width * v) / long)} × ${Math.round((renderer.height * v) / long)}` })));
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
  const k = +size.value / Math.max(renderer.width, renderer.height), type = $<HTMLSelectElement>('format').value;
  renderer.setLook(look, cubes, 33);
  const c = renderer.render(Math.max(1, Math.round(renderer.width * k)), Math.max(1, Math.round(renderer.height * k)));
  let blob = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/' + type, 0.95)); c.width = c.height = 0;
  if (!blob) throw new Error('Không đủ bộ nhớ để tạo ảnh cỡ này. Hãy chọn cỡ nhỏ hơn.');
  if (type === 'jpeg' && photo.exif) blob = new Blob([insertExif(new Uint8Array(await blob.arrayBuffer()), photo.exif) as BlobPart], { type: 'image/jpeg' });
  return saveFile(blob, `${photo.name}-${lookName()}.${type === 'jpeg' ? 'jpg' : 'png'}`);
});
$('saveCube').onclick = () => working('saveCube', () => saveFile(new Blob([writeCube(bakeFull(look, 33, cubes), lookName())], { type: 'text/plain' }), lookName() + '.cube'));
$('saveLook').onclick = () => working('saveLook', () => { const c = cubeList.find((q) => q.id === look.film); return saveFile(new Blob([JSON.stringify({ app: 'film-look-lab', version: 1, look, ...(c && { cube: packCube(c) }) })], { type: 'application/json' }), lookName() + '.json'); });

document.addEventListener('keydown', (e) => {
  if (box.open || (e.target as Element).matches('input[type=text]')) return;
  const k = e.key.toLowerCase(), mod = e.ctrlKey || e.metaKey;
  if (mod && k === 'z') { e.preventDefault(); (e.shiftKey ? redo : undo)(); } else if (mod && k === 'y') { e.preventDefault(); redo(); }
  else if (mod && k === 'o') { e.preventDefault(); $('file').click(); } else if (mod && k === 's') { e.preventDefault(); $('save').click(); }
  else if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !(e.target as Element).matches('input,select,#split')) {
    e.preventDefault(); const ids = [...frames].filter(([, b]) => !b.hidden).map(([id]) => id), i = ids.indexOf(look.film) + (e.key === 'ArrowLeft' ? -1 : 1); if (ids[i]) chooseFilm(ids[i]);
  }
});

buildStrip(); syncAll(); showTab('film'); $('fileName').textContent = 'Ảnh mẫu'; void show(samplePhoto());
