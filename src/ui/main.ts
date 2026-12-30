import { Renderer, type View } from '../engine/renderer.ts';
import { filmById, type Shelf } from '../engine/film.ts';
import { parseCube, writeCube, type Lut3D } from '../engine/lut.ts';
import { BANDS, bakeFull, choose, FOLLOW, followed, fullFn, grainModeOf, isMono, neutral, neutralise, RANGES, sanitize, withGrain, type Follow, type GrainMode, type Look, type Slider } from '../engine/look.ts';
import { hasPlace } from '../engine/exif.ts';
import { isStraight } from '../engine/grade.ts';
import { LIMITS, openPhoto, tooBig, type Photo, type Shot } from '../engine/files.ts';
import { active, captionOf, contactSheet, drawFinish, FRAMES, margins, RING, sanitizeFinish, type Finish } from '../engine/finish.ts';
import { cropSize, cutPhoto, fitCrop, isWhole, turnedSize, type Crop } from '../engine/crop.ts';
import { FIRST_PICKS, GROUPS, STYLES, styleByKey, styleKey } from '../engine/styles.ts';
import { ready, warm } from '../engine/tables.ts';
import { $, arrows, choice, dpr, el, kids, message, toast } from './dom.ts';
import { letGo, connect, section, slider, syncAll, marks, syncMarks, syncs } from './controls.ts';
import { curveEditor } from './curveui.ts';
import { wheelEditor } from './wheelui.ts';
import { closeCrop, editCrop } from './crop.ts';
import { drawCanister, type Roll } from './canister.ts';
import { openShelf } from './shelf.ts';
import { samplePhoto } from './sample.ts';
import { changeName, entries, fileTag, FILM_SHELVES, LABELS, LOOK_SHELVES, nameOf, onShelf, plainText, SCENE_NAMES, type Entry, type Mode } from './looks.ts';
import { loadClip, loadCubes, loadFavs, loadFinish, loadLook, oldSkin, endOldSkin, loadRecent, loadSaveChoice, loadSaved, packCube, readSaved, storeClip, storeCubes, storeFavs, storeFinish, storeLook, storeRecent, storeSaveChoice, storeSaved, unpackCube, type Cube } from './store.ts';
import { claim, forget, keepQuickly, Taken, keep as keepOnDevice, kept, keptShot, type Meta } from './session.ts';
import { draft, dropDraft, keepDraft, keepState } from './draft.ts';
import { canWebp, encode, EXT, fitShape, iOS, NO_ROOM, saveFile, shareFile, SHAPES, TapAgain, type Format, type Shape } from './export.ts';

// ---------------------------------------------------------------- state
const cubeList: Cube[] = loadCubes(), cubes = new Map<string, Lut3D>(cubeList.map((c) => [c.id, c.lut]));
const known = (l: Look): Look => (l.film === 'none' || filmById(l.film) || styleByKey(l.film) || cubes.has(l.film) ? l : choose(l, 'none'));
/** Someone here for the first time sees the sample photo in a look, and then their own photo untouched. */
let newcomer = !loadLook();
let look = known(loadLook() ?? choose(neutral(), 'style:portrait-gold@1')), saved = loadSaved(), clip = loadClip();
/** What can belong to one photo of the roll and not to the look: its light (ev in 1/100 stop), and its tones on top of the look's. */
interface Light { ev: number; temp: number; tint: number }
const TONES = ['contrast', 'highlights', 'shadows', 'whites', 'blacks'] as const; type Tone = (typeof TONES)[number];
interface Base extends Light, Record<Tone, number> {}
const DARK: Base = { ev: 0, temp: 0, tint: 0, contrast: 0, highlights: 0, shadows: 0, whites: 0, blacks: 0 }, PARTS = Object.keys(DARK) as (keyof Base)[];
const baseOf = (s: Partial<Base>): Base => { const b = { ...DARK }; for (const k of PARTS) b[k] = s[k] ?? 0; return b; }, sameBase = (a: Base, b: Base) => PARTS.every((k) => a[k] === b[k]), owns = (s: RollShot | null) => !!s && PARTS.some((k) => s[k]);
/** A step back: a whole look, or the light one photo of the roll had, with the look if both changed at once. */
type Step = string | { s: RollShot; base: Base; look?: string };
const lightOf = (l: Look): Light => ({ ev: l.exposure, temp: l.temp, tint: l.tint }), relight = (l: Look, b: Light): Look => ({ ...l, exposure: b.ev, temp: b.temp, tint: b.tint });
let rollLight: Light = DARK; // the light of the whole roll, while a photo outside it is on the stage
let past: Step[] = [], future: Step[] = [], committed = JSON.stringify(look);
let current: RollShot | null = null, wholeRoll = false; // the photo of the roll on the stage; do the light sliders move all of them?
/** The look for one photo of the roll: the roll's look plus that photo's own light. */
const lit = (l: Look, s: RollShot | null): Look => {
  if (!s || !owns(s)) return l; const o = { ...l, exposure: l.exposure + s.ev, temp: l.temp + s.temp, tint: l.tint + s.tint }; for (const k of TONES) o[k] = Math.max(-100, Math.min(100, l[k] + s[k])); return o;
};
const today = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
let finish: Finish = { ...loadFinish(), day: today() }, frameNo = 1;
let photo: Omit<Photo, 'bitmap'> = { name: 'anh-mau', exif: null, shot: { camera: 'Nikon Z50II', taken: today(), focal: 35, aperture: 1.7, seconds: 1 / 60, iso: 800 }, fromRaw: false }, fullW = 0, fullH = 0, band = 0;
let single: File | null = null; // the photo on the stage when it is not from a roll or the sample

let renderer: Renderer;
try { renderer = new Renderer($<HTMLCanvasElement>('view')); } catch (e) { $('note').textContent = message(e); $('note').hidden = false; throw e; }
$('view').addEventListener('webglcontextlost', (e) => { e.preventDefault(); $('note').textContent = 'Trình duyệt vừa mất kết nối với card đồ họa. Đang chờ kết nối lại; thông số chỉnh của bạn vẫn còn.'; $('note').hidden = false; });
$('view').addEventListener('webglcontextrestored', async () => { try { renderer.setup(); const from = source, img = await from(); if (source === from) await show(img); else if ('close' in img) img.close(); $('note').hidden = true; } catch (e) { $('note').textContent = 'Không dựng lại được ảnh. Hãy tải lại trang; thông số chỉnh của bạn vẫn còn.'; console.error(e); } });

const maxSide = renderer.gl.getParameter(renderer.gl.MAX_TEXTURE_SIZE) as number, maxArea = iOS ? 16_700_000 : 120_000_000;
const ROWS = matchMedia('(pointer:coarse)').matches ? 192 : 512; // rows drawn at a time when saving
/** Table points on the stage. A phone stays with the coarse table: no eye sees the difference, and changing tables is where phone graphics went black. Saving uses the fine one. */
const STAGE = matchMedia('(pointer:coarse)').matches ? 17 : 33;

// ---------------------------------------------------------------- drawing
let queued = 0, coarse = false, original = false, settle = 0;
function refresh(dragging = false) {
  if (original) showOriginal(false); // a change must be seen
  if (dragging) { coarse = true; clearTimeout(settle); settle = window.setTimeout(() => { coarse = false; queue(); }, 160); } else { coarse = false; clearTimeout(settle); }
  queue();
}
function queue() { queued ||= requestAnimationFrame(() => {
  queued = 0; const film = look.film, fine = !coarse && (STAGE < 33 || ready(film)); renderer.setLook(lit(look, current), cubes, fine ? STAGE : 17); paint(); printRoll(); curve.draw(); if (coarse) return;
  if (!fine) void warm(film).then((ok) => { if (ok && look.film === film) queue(); }); else reprint();
}); }

const stage = $('stage'), view = $<HTMLCanvasElement>('view'), split = $('split');
let before = false, other: Look | null = null, ghostKey = '', turnShown = 0; // compare with the look used before this one
let zoom = 0, cx = 0.5, cy = 0.5, splitAt = 0.5; // zoom 0 = fit; otherwise CSS pixels per photo pixel
const around = () => margins(renderer.width, renderer.height, finish, photo.shot);
const fitZoom = () => { const m = around(); return Math.min((stage.clientWidth - 24) / (renderer.width + m.l + m.r), (stage.clientHeight - 24) / (renderer.height + m.t + m.b), 1); };
function place(): { v: View; left: number; top: number; w: number; h: number } {
  const m = around(), z = zoom || fitZoom(), W = renderer.width * z, H = renderer.height * z, sw = stage.clientWidth, sh = stage.clientHeight;
  // Whole pixels of the screen, for the size, the place on the page and the part of the photo: only then is 100% what will be saved.
  const k = dpr(), page = stage.getBoundingClientRect(), snap = (v: number) => Math.round(v * k) / k, some = (all: number, room: number) => (all <= room ? Math.max(1 / k, snap(all)) : Math.max(1, Math.floor(room * k)) / k);
  const w = some(W, sw), h = some(H, sh), vw = W <= sw ? 1 : w / W, vh = H <= sh ? 1 : h / H;
  cx = Math.max(vw / 2, Math.min(1 - vw / 2, cx)); cy = Math.max(vh / 2, Math.min(1 - vh / 2, cy));
  const from = (c: number, part: number, all: number) => (part >= 1 ? 0 : Math.max(0, Math.min(1 - part, snap((c - part / 2) * all) / all)));
  return { v: { x: from(cx, vw, W), y: from(cy, vh, H), w: vw, h: vh }, left: snap(page.left + (sw - w) / 2 + (W < sw ? ((m.l - m.r) / 2) * z : 0)) - page.left, top: snap(page.top + (sh - h) / 2 + (H < sh ? ((m.t - m.b) / 2) * z : 0)) - page.top, w, h };
}
function paint() {
  if (!renderer.width || !stage.clientWidth || !stage.clientHeight) return;
  const p = place(), pw = Math.max(1, Math.round(p.w * dpr())), ph = Math.max(1, Math.round(p.h * dpr()));
  if (view.width !== pw || view.height !== ph) { view.width = pw; view.height = ph; }
  Object.assign(view.style, { left: p.left + 'px', top: p.top + 'px', width: p.w + 'px', height: p.h + 'px' });
  split.style.left = p.left + p.w * splitAt + 'px';
  const against = !split.hidden && before && other ? other : null, ghost = $<HTMLCanvasElement>('ghost'); ghost.hidden = !against;
  if (against) { // the look used before, drawn once and cut off at the line
    const key = JSON.stringify([against, current && baseOf(current), p, pw, ph, photo.name, renderer.width, turnShown]);
    if (key !== ghostKey) { ghostKey = key; renderer.setLook(lit(against, current), cubes, 17); renderer.draw(p.v); ghost.width = pw; ghost.height = ph; ghost.getContext('2d')!.drawImage(view, 0, 0); renderer.setLook(lit(look, current), cubes, coarse || !ready(look.film) ? 17 : STAGE); }
    Object.assign(ghost.style, { left: p.left + 'px', top: p.top + 'px', width: p.w + 'px', height: p.h + 'px', clipPath: `inset(0 ${100 - splitAt * 100}% 0 0)` });
  }
  renderer.draw(p.v, original, split.hidden || against ? -1 : p.v.x + p.v.w * splitAt); placeLoupe();
  paintAround(p.left - p.v.x * (p.w / p.v.w), p.top - p.v.y * (p.h / p.v.h), p.w / p.v.w / renderer.width);
  $('info').textContent = `${renderer.width} × ${renderer.height} · ${Math.round((zoom || fitZoom()) * dpr() * 100)}%`; $('splitWith').textContent = against ? 'Trước: ' + nameOf(against.film, cubeList).replace('Film Look Lab', 'Gốc') : 'Trước: ảnh gốc'; $('splitWith').hidden = $('splitAfter').hidden = split.hidden; $('splitAfter').textContent = 'Sau: ' + (look.film === 'none' ? 'ảnh đang chỉnh' : filmName());
  $('fit').setAttribute('aria-pressed', String(!zoom)); $('actual').setAttribute('aria-pressed', String(Math.abs(zoom * dpr() - 1) < 1e-6));
}
const filmName = () => nameOf(look.film, cubeList);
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
  const fit = fitZoom(), least = Math.min(fit, 1 / dpr()); z = Math.max(least, Math.min(z, 8 / dpr())); // a small photo on a sharp screen is enlarged to fit, so 100% may be less than that
  zoom = Math.abs(z / fit - 1) < 0.001 ? 0 : z;
  const n = zoom || fitZoom();
  cx = px - (x - stage.clientWidth / 2) / (renderer.width * n); cy = py - (y - stage.clientHeight / 2) / (renderer.height * n);
  paint();
}

const fingers = new Map<number, { x: number; y: number }>(); let moved = false, lastTap = 0, swipe: { x: number; y: number } | null = null;
const local = (e: PointerEvent | WheelEvent) => { const r = stage.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
stage.addEventListener('pointerdown', (e) => { if ((e.target as Element).closest('button,#split,#again,#pickBar')) return; if (picking) return aim(e); stage.setPointerCapture(e.pointerId); if (!fingers.size) moved = false; swipe = fingers.size || zoom || e.pointerType === 'mouse' ? null : local(e); fingers.set(e.pointerId, local(e)); });
stage.addEventListener('pointermove', (e) => {
  if (picking) return aim(e);
  const was = fingers.get(e.pointerId); if (!was) return;
  const now = local(e), other = [...fingers].find(([id]) => id !== e.pointerId)?.[1], z = zoom || fitZoom();
  if (Math.hypot(now.x - was.x, now.y - was.y) > 2) moved = true;
  if (other) { const a = Math.hypot(was.x - other.x, was.y - other.y), b = Math.hypot(now.x - other.x, now.y - other.y); if (a > 8) zoomTo((z * b) / a, (now.x + other.x) / 2, (now.y + other.y) / 2); }
  cx -= (now.x - was.x) / (renderer.width * z) / fingers.size; cy -= (now.y - was.y) / (renderer.height * z) / fingers.size;
  fingers.set(e.pointerId, now); paint();
});
const lift = (e: PointerEvent) => {
  if (picking) { if (picking.id === e.pointerId) { picking.id = -1; if (e.type === 'pointerup') tryPick(); } return; }
  if (swipe && e.type === 'pointerup' && !zoom) { const q = local(e), dx = q.x - swipe.x; if (Math.abs(dx) > 50 && Math.abs(dx) > 2 * Math.abs(q.y - swipe.y)) void stepRoll(dx < 0 ? 1 : -1); } swipe = null;
  if (!fingers.delete(e.pointerId) || fingers.size || moved || e.type === 'pointercancel') return;
  const p = local(e); if (e.timeStamp - lastTap < 320) { zoomTo(zoom ? 0 : 1 / dpr(), p.x, p.y); lastTap = 0; } else lastTap = e.timeStamp;
};
stage.addEventListener('pointerup', lift); stage.addEventListener('pointercancel', lift);
stage.addEventListener('wheel', (e) => { e.preventDefault(); const p = local(e); zoomTo((zoom || fitZoom()) * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0016)), p.x, p.y); }, { passive: false });
$('fit').onclick = () => { zoom = 0; paint(); };
$('actual').onclick = () => zoomTo(1 / dpr());
$('compare').onclick = (e) => { if (original) showOriginal(false); split.hidden = !split.hidden; if (!split.hidden && !e.detail) split.focus({ preventScroll: true }); if (!split.hidden && look.film === 'none' && !byHand() && !owns(current) && !look.exposure && !look.temp && !look.tint) toast('Chưa có gì để so sánh. Hãy chọn một màu trước.'); $('compare').setAttribute('aria-pressed', String(!split.hidden)); paint(); };
$('splitWith').onclick = () => { if (!other) return toast('Hãy dùng thêm một look khác, rồi bấm lại để so hai look.'); before = !before; paint(); };
const moveSplit = (v: number) => { splitAt = Math.max(0, Math.min(1, v)); split.setAttribute('aria-valuenow', String(Math.round(splitAt * 100))); paint(); };
split.addEventListener('pointerdown', (e) => split.setPointerCapture(e.pointerId));
split.addEventListener('pointermove', (e) => { if (split.hasPointerCapture(e.pointerId)) { const p = place(); moveSplit((local(e).x - p.left) / p.w); } });
split.addEventListener('keydown', (e) => { const d = { ArrowLeft: -0.02, ArrowRight: 0.02 }[e.key]; if (d) { e.preventDefault(); moveSplit(splitAt + d); } });
/** Hold to look at the untouched photo, or tap to keep it on until the next tap. */
const showOriginal = (on: boolean) => { if (on) flush(); /* a change saved later would end it at once */ if (original !== on) { original = on; $('hold').setAttribute('aria-pressed', String(on)); $('untouched').hidden = !on; if (on) $('toast').classList.remove('show'); /* it would lie on the label */ $('toOriginal').hidden = JSON.stringify(sanitize(look)) === JSON.stringify(neutral()) && !owns(current); paint(); } };
$('toOriginal').onclick = () => { showOriginal(false); resetAll(); };
const hold = $('hold'); let held = 0, was = false;
hold.addEventListener('pointerdown', (e) => { hold.setPointerCapture(e.pointerId); held = e.timeStamp; was = original; showOriginal(true); });
hold.addEventListener('pointerup', (e) => { if (was || e.timeStamp - held > 350) showOriginal(false); });
hold.addEventListener('pointercancel', () => showOriginal(false));
hold.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); showOriginal(!original); } });
hold.addEventListener('contextmenu', (e) => e.preventDefault());

// ---------------------------------------------------------------- picking the white point
let picking: { from: Look; base: Base | null; x: number; y: number; /** the finger on the photo */ id: number } | null = null; const probe = el('canvas');
/** A small copy of the photo as opened, to read true colours from. */
function sample5(img: ImageBitmap | HTMLCanvasElement) { const k = Math.min(1, 1200 / Math.max(img.width, img.height)); probe.width = Math.max(1, Math.round(img.width * k)); probe.height = Math.max(1, Math.round(img.height * k)); const x = probe.getContext('2d', { willReadFrequently: true })!; x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, probe.width, probe.height); }
function startPick() {
  if (!$('roll').hidden) showRoll(false); flush(); zoom = 0; picking = { from: look, base: current && baseOf(current), x: 0.5, y: 0.5, id: -1 }; $('pickBar').hidden = false; document.body.classList.add('picking'); paint(); placeLoupe(); stage.tabIndex = -1; stage.focus({ preventScroll: true });
}
function aim(e: PointerEvent) {
  if (!picking) return; if (e.type === 'pointerdown') { picking.id = e.pointerId; stage.setPointerCapture(e.pointerId); } else if (picking.id !== e.pointerId) return; // a finger that slips on the buttons is not aiming
  const p = place(), q = local(e); picking.x = Math.max(0, Math.min(1, (q.x - p.left) / p.w)); picking.y = Math.max(0, Math.min(1, (q.y - p.top) / p.h)); placeLoupe();
}
/** A magnifier above the finger, with the spot being read in its middle. */
function placeLoupe() {
  const c = $<HTMLCanvasElement>('loupe'); c.hidden = !picking; if (!picking) return; const p = place(), x = p.left + picking.x * p.w, y = p.top + picking.y * p.h, g = c.getContext('2d')!, n = 24;
  g.imageSmoothingEnabled = false; g.fillStyle = '#222'; g.fillRect(0, 0, 192, 192); g.drawImage(probe, picking.x * probe.width - n / 2, picking.y * probe.height - n / 2, n, n, 0, 0, 192, 192); g.lineWidth = 2; g.strokeStyle = '#000'; g.strokeRect(75, 75, 42, 42); g.strokeStyle = '#fff'; g.strokeRect(77, 77, 38, 38);
  c.style.left = Math.max(0, Math.min(stage.clientWidth - 96, x - 48)) + 'px'; c.style.top = (y > 130 ? y - 124 : y + 40) + 'px';
}
function tryPick() {
  if (!picking) return; const x = Math.max(0, Math.min(probe.width - 5, Math.round(picking.x * probe.width) - 2)), y = Math.max(0, Math.min(probe.height - 5, Math.round(picking.y * probe.height) - 2)), d = probe.getContext('2d')!.getImageData(x, y, Math.min(5, probe.width), Math.min(5, probe.height)).data, s = [0, 0, 0]; let n = 0, burnt = 0;
  for (let i = 0; i < d.length; i += 4) { for (let k = 0; k < 3; k++) s[k] += d[i + k] / 255; if (Math.max(d[i], d[i + 1], d[i + 2]) > 252) burnt++; n++; } const c = s.map((v) => v / n) as [number, number, number];
  if (burnt > n / 3) return toast('Chỗ này cháy sáng nên không còn màu để đo. Hãy chọn chỗ xám, hoặc trắng dịu hơn.'); if (Math.max(...c) < 0.08) return toast('Chỗ này quá tối. Hãy chọn chỗ sáng hơn.');
  const alone = current && !wholeRoll, r = neutralise(c, look.exposure + (current?.ev ?? 0)); if (alone) { current!.temp = r.temp - look.temp; current!.tint = r.tint - look.tint; } else look = { ...look, temp: r.temp - (current?.temp ?? 0), tint: r.tint - (current?.tint ?? 0) }; syncAll(); refresh();
  if (r.left > 1.2) toast('Đã chỉnh hết mức nhưng chỗ này vẫn còn lệch màu. Nếu nó không phải màu trắng hay xám, hãy chọn chỗ khác.', 6000);
}
/** Cancelling takes back the white balance alone; whatever else was changed meanwhile stays. */
function endPick(use: boolean, focus = true) { if (!picking) return; const p = picking; picking = null; $('pickBar').hidden = true; document.body.classList.remove('picking'); if (!use) { look = { ...look, temp: p.from.temp, tint: p.from.tint }; if (current && p.base) { current.temp = p.base.temp; current.tint = p.base.tint; } } placeLoupe(); syncAll(); commit(); refresh(); if (focus) $('pickWhite').focus({ preventScroll: true }); }
$('pickCancel').onclick = () => endPick(false); $('pickDone').onclick = () => endPick(true);
document.addEventListener('click', (e) => { if (picking && !(e.target as Element).closest?.('#stage,#pickWhite,#fit,#actual')) endPick(true, false); }, true); // going on to something else means done

// ---------------------------------------------------------------- changing the look
let soon = 0; const flush = () => { if (soon) { clearTimeout(soon); soon = 0; commit(); } };
/** Finish everything under way, a drag too, so that it belongs to the photo it was meant for. */
const finishAll = () => { letGo(); commit(); };
function commit() {
  clearTimeout(soon); soon = 0; const now = JSON.stringify(look), changed = now !== committed, own = !!current && !sameBase(baseOf(current), current.was); if (!changed && !own) return;
  remember(own ? { s: current!, base: current!.was, ...(changed && { look: committed }) } : committed);
  if (own) { current!.was = baseOf(current!); syncEv(current!); } if (own || changed) $('toast').querySelector('button')?.parentElement!.classList.remove('show'); /* its button would take back this step, not the one it names */ if (changed) { if (JSON.parse(committed).film === look.film) told = false; committed = now; storeLook(look); keepDraftState(); } if (current) keepRoll(); drawHistory();
}
/** The stage goes from the roll to a photo of its own or back: the colour comes along, the light belongs to where it was set. */
function enter(light: Light) {
  const move = (t: string) => JSON.stringify(relight(JSON.parse(t) as Look, light)), all = (steps: Step[]) => steps.map((q): Step => (typeof q === 'string' ? move(q) : q.look ? { ...q, look: move(q.look) } : q)).filter((q, i, a) => typeof q !== 'string' || q !== (a[i + 1] ?? move(committed)));
  past = all(past); future = all(future); look = relight(look, light); committed = JSON.stringify(look); storeLook(look); syncHistory();
}
function remember(s: Step) { newcomer = false; $('hello').hidden = true; past.push(s); if (past.length > 100) past.shift(); future = []; syncHistory(); }
function restore(s: string) { picked = ''; look = known(sanitize(JSON.parse(s))); committed = JSON.stringify(look); storeLook(look); keepDraftState(); syncAll(); refresh(); syncHistory(); }
function travel(from: Step[], to: Step[]) {
  let s = from.pop(); while (s && typeof s !== 'string' && s.s !== current && !roll.includes(s.s)) s = from.pop(); // that photo is no longer here
  if (!s) return syncHistory(); if (typeof s === 'string') { to.push(committed); return restore(s); }
  const t = s.s; to.push({ s: t, base: baseOf(t), ...(s.look && { look: committed }) }); Object.assign(t, s.base); t.was = { ...s.base }; keepRoll(); if (s.look) restore(s.look); syncAll(); refresh(); syncHistory(); syncEv(t);
  if (t !== current || !$('roll').hidden) toast(`Đã đổi phần chỉnh riêng của ảnh ${roll.indexOf(t) + 1}.`);
}
const undo = () => { finishAll(); $('toast').querySelector('button')?.parentElement!.classList.remove('show'); travel(past, future); }, redo = () => { finishAll(); travel(future, past); }; // finishing may start a new list of steps, so it comes first
/** Steps that set the light of a photo no longer in the roll: only the look they changed is left. */
function dropSteps() { const some = (l: Step[]) => l.flatMap((q): Step[] => (typeof q === 'string' || roll.includes(q.s) ? [q] : q.look ? [q.look] : [])); past = some(past); future = some(future); syncHistory(); }
function syncHistory() { $<HTMLButtonElement>('undo').disabled = !past.length; $<HTMLButtonElement>('redo').disabled = !future.length; drawHistory(); }
$('undo').onclick = undo; $('redo').onclick = redo;
let picked = ''; // a saved look chosen in the strip: its film alone does not say which one
function setLook(l: Look) { flush(); picked = ''; const was = look; look = known(l); if (was.film !== look.film) { other = was; if (look.film !== 'none') noteRecent(look.film); } commit(); syncAll(); refresh(); }
const renewed = (l: Look): Look => (l.own.includes('skin') && !l.skin && oldSkin() ? choose({ ...l, own: l.own.filter((k) => k !== 'skin') }, l.film) : l);
const withFilm = (id: string): Look => ({ ...choose(id === look.film ? look : renewed(look), id), strength: 100 });
function chooseFilm(id: string) { const same = id === look.film; const mine = id.startsWith('mine:') ? saved.find((s) => 'mine:' + s.name === id) : null; setLook(mine ? { ...mine.look, exposure: look.exposure, temp: look.temp, tint: look.tint } : withFilm(id)); if (mine) { picked = id; syncFrames(); } if (!same) endOldSkin(); newcomer = false;
  if (id === 'none') { if (byHand() || look.exposure || look.temp || look.tint) toastDo('Đã bỏ look. Các chỉnh tay vẫn còn.', 'Về màu gốc', resetAll); }
  else if (!mine && !told && byHand()) { told = true; toastDo('Chỉnh tay của bạn vẫn đi theo look mới.', 'Bỏ chỉnh tay', bare); } }
/** Edits made by hand, apart from light, that come along to another look or photo. */
const byHand = () => !picked && JSON.stringify(sanitize(relight(renewed(look), DARK))) !== JSON.stringify(sanitize({ ...choose(neutral(), look.film), strength: look.strength }));
let told = false; // said once, until something is changed by hand again
const bare = () => { setLook(relight({ ...choose(neutral(), look.film), strength: look.strength }, lightOf(look))); toast('Đã bỏ chỉnh tay, giữ look và ánh sáng.'); };

// ---------------------------------------------------------------- controls
connect({ live: () => refresh(true), done: () => { told = false; commit(); syncMarks(); refresh(); }, soon: () => { clearTimeout(soon); syncMarks(); soon = window.setTimeout(() => { soon = 0; commit(); refresh(); }, 800); } });
marks.push(() => kids($('bands') ?? el('div')).forEach((n, i) => n.classList.toggle('touched', look.mixer[i].some(Boolean))));
const follows = (k: Slider): k is Slider & Follow => (FOLLOW as readonly string[]).includes(k);
/** What a slider goes back to: nothing, or what the look brings. */
const baseValue = (k: Slider) => (follows(k) ? followed(look.film)[k] : k === 'grain' ? withGrain(look, 'film').grain : neutral()[k]);
const plain = (k: Slider, more: { show?: (v: number) => string; read?: (v: number) => number; track?: string; step?: number } = {}) => slider({
  id: k, label: LABELS[k]!, min: RANGES[k][0], max: RANGES[k][1], get: () => look[k], base: () => baseValue(k), ...more,
  set: (v) => { look = follows(k) ? { ...look, [k]: v, own: [...new Set([...look.own, k])] } : { ...look, [k]: v }; },
  reset: () => { look = { ...look, [k]: baseValue(k), own: look.own.filter((q) => q !== k) }; },
});
const percent = { show: (v: number) => v + '%', step: 2 }, evText = (v: number) => (v > 0 ? '+' : '') + (v / 100).toFixed(2).replace('.', ','), differs = (...ks: Slider[]) => () => ks.some((k) => look[k] !== baseValue(k));
const hint = (text: string) => el('p', { className: 'hint', textContent: text }), button = (text: string, act: () => void, id = '') => el('button', { textContent: text, onclick: act, id });

const trait = el('p', { className: 'hint', id: 'trait' }), about = button('Về màu này', () => showInfo(look.film), 'about');
section('look', 'Look', () => look.film !== 'none' && look.strength !== 100, plain('strength', percent), el('div', { className: 'traitRow' }, trait, about), button('Lưu thành look của tôi', () => { showTab('more'); const s = nameBox.closest('section')!; if (s.classList.contains('shut')) s.querySelector<HTMLElement>('.fold')!.click(); s.scrollIntoView({ block: 'start' }); nameBox.focus({ preventScroll: true }); }, 'toKeep'));
syncs.push(() => { const s = styleByKey(look.film), f = filmById(look.film), off = look.film === 'none'; $<HTMLInputElement>('strength').disabled = off; $('strength').closest('.row')!.classList.toggle('off', off); trait.textContent = off ? 'Ảnh đang giữ màu gốc. Chọn một ô để thử màu.' : s ? `${s.trait}. Hợp với: ${s.suits.toLowerCase()}.` : f ? `${KIND[f.shelf]}, ISO ${f.iso}.${look.grain ? ' Độ đậm chỉ đổi màu; hạt chỉnh ở Hiệu ứng.' : ''}` : 'LUT bạn đã nhập.'; about.hidden = off; });
const KIND: Record<Shelf, string> = { negative: 'Film âm bản màu', slide: 'Film dương bản màu', bw: 'Film đen trắng' };

/** Light belongs to one photo; in a roll it can also be moved for all of them. */
const light = (k: 'exposure' | 'temp' | 'tint' | Tone, b: keyof Base, more: object) => slider({ id: k, label: LABELS[k]!, min: RANGES[k][0], max: RANGES[k][1], step: 2, get: () => (current && !wholeRoll ? current[b] : look[k]), base: () => 0, set: (v) => { if (current && !wholeRoll) { current[b] = v; syncEv(current); } else look = { ...look, [k]: v }; }, ...more });
const scopes = ['scope', 'toneScope'].map((id) => { const s = choice('Áp dụng cho', [['one', 'Ảnh này'], ['all', 'Cả cuộn']], () => (wholeRoll ? 'all' : 'one'), (v) => { wholeRoll = v === 'all'; syncAll(); }); s.box.id = id; s.box.classList.add('two'); syncs.push(() => { s.box.hidden = !current; s.sync(); }); return s.box; });
/** Said wherever a slider has no switch between this photo and the whole roll. */
const whole = () => { const p = el('p', { className: 'whole' }); syncs.push(() => { p.hidden = !current; p.textContent = `Phần này đổi cả ${roll.length} ảnh trong cuộn.`; }); return p; };
const wbBox = el('input', { type: 'checkbox', id: 'filmWb' }); wbBox.onchange = () => { look = { ...look, filmWb: wbBox.checked }; commit(); refresh(); };
const wbRow = el('label', { className: 'check' }, wbBox, 'Dùng cân bằng trắng của film'); syncs.push(() => { wbBox.checked = look.filmWb; const w = filmById(look.film)?.wb; wbRow.hidden = !w || !(w.temp || w.tint); });
section('basic', 'Cơ bản', () => differs('exposure', 'temp', 'tint', 'skin', 'skinHue', 'skinLight', 'skinEven')() || owns(current), hint('Sửa ảnh trước, áp màu sau.'), scopes[0],
  light('exposure', 'ev', { show: evText, read: (v: number) => v * 100, step: 5 }), light('temp', 'temp', { track: 'linear-gradient(90deg,#4a7fd0,#8f8f8f,#e0982f)' }), light('tint', 'tint', { track: 'linear-gradient(90deg,#4b9b4b,#8f8f8f,#c659a5)' }),
  el('div', { className: 'buttons' }, button('Lấy chỗ trắng làm chuẩn', startPick, 'pickWhite')), wbRow, el('h3', { textContent: 'Màu da' }), whole(), plain('skin', percent), plain('skinHue', { track: 'linear-gradient(90deg,#d98a86,#c9a184,#d9b45e)', step: 5 }), plain('skinLight', { step: 5 }), plain('skinEven', percent), hint('Giữ màu da: kéo da về màu thật của ảnh. Đều màu da: gỡ chỗ da ám vàng, ám lục. Vật có màu giống da, như gỗ hay tường kem, cũng đổi theo.'));

const openCurve = button('Đường cong…', () => focusOn('curve'), 'openCurve'), openWheels = button('Bánh xe màu…', () => focusOn('wheels'), 'openWheels'); openCurve.className = openWheels.className = 'phoneOnly';
const TONE: Slider[] = ['contrast', 'highlights', 'shadows', 'whites', 'blacks', 'fade', 'white'], bent = () => Object.values(look.curves).some((p) => !isStraight(p)), wheeled = () => look.wheels.some((w) => w[1] || w[2]);
const toLight = el('div', { className: 'phoneOnly' }, button('Sáng cả ảnh: ở Cơ bản', () => showTab('basic'), 'toLight'));
section('light', 'Sáng tối', () => differs(...TONE)() || (narrow() && bent()) || owns(current), toLight, scopes[1], ...TONE.map((k) => ((TONES as readonly string[]).includes(k) ? light(k as Tone, k as Tone, {}) : plain(k, { step: 2 }))).flatMap((r, i) => (i === 3 ? [openCurve, r] : [r])));
const curve = curveEditor({ get: () => look.curves, set: (c) => { look = { ...look, curves: c }; }, live: () => refresh(true), done: () => { commit(); syncAll(); refresh(); }, soon: () => { clearTimeout(soon); soon = window.setTimeout(() => { soon = 0; commit(); syncAll(); refresh(); }, 800); }, behind: () => { const f = fullFn(lit(look, current), cubes); return (v) => f([v, v, v]); } });
section('curve', 'Đường cong', bent, whole(), ...curve.nodes);
const bands = el('div', { id: 'bands' }); bands.setAttribute('role', 'radiogroup'); bands.setAttribute('aria-label', 'Dải màu cần chỉnh');
BANDS.forEach((b, i) => { const n = el('button', { title: b.name, onclick: () => { band = i; syncAll(); } }); n.style.setProperty('--c', b.css); n.setAttribute('role', 'radio'); n.setAttribute('aria-label', b.name); bands.append(n); }); arrows(bands);
const bandHint = el('p', { className: 'hint' });
syncs.push(() => { kids(bands).forEach((n, i) => { n.setAttribute('aria-checked', String(i === band)); n.classList.toggle('touched', look.mixer[i].some(Boolean)); }); bandHint.textContent = `Đang chỉnh dải màu: ${BANDS[band].name.toLowerCase()}`; });
const mix = (k: 0 | 1 | 2, id: string, label: string) => slider({ id, label, min: -100, max: 100, step: 2, get: () => look.mixer[band][k], set: (v) => { const m = look.mixer.map((x) => [...x]) as Look['mixer']; m[band][k] = v; look = { ...look, mixer: m }; }, base: () => 0 });
/** A coloured filter before the lens, for black and white: how light each band of colour turns out. */
const LENSES: [string, string, number[]][] = [['none', 'Không', [0, 0, 0, 0, 0, 0, 0, 0]], ['yellow', 'Vàng', [25, 30, 30, 5, -25, -45, -15, 5]], ['orange', 'Cam', [60, 50, 30, -15, -60, -75, -20, 10]], ['red', 'Đỏ', [100, 60, 25, -50, -90, -100, -30, 20]], ['green', 'Lục', [-60, -15, 20, 60, 20, -40, -45, -55]]];
const lensRow = choice('Kính lọc màu', LENSES.map(([id, t]) => [id, t] as const), () => LENSES.find(([, , v]) => v.every((x, i) => look.mixer[i][2] === x))?.[0] ?? '', (id) => { const v = LENSES.find(([k]) => k === id)![2]; setLook({ ...look, mixer: look.mixer.map((m, i) => [m[0], m[1], v[i]] as [number, number, number]) }); });
const lens = el('div', { id: 'lens' }, el('h3', { textContent: 'Kính lọc cho đen trắng' }), lensRow.box); syncs.push(() => { lens.hidden = !isMono(look); lensRow.sync(); });
section('colour', 'Màu', () => differs('saturation', 'vibrance')() || look.mixer.some((m) => m.some(Boolean)) || (narrow() && wheeled()), whole(), plain('saturation', { step: 2 }), plain('vibrance', { step: 2 }), lens, openWheels, bands, bandHint, mix(0, 'mixHue', 'Đổi sắc'), mix(1, 'mixSat', 'Độ rực của dải'), mix(2, 'mixLight', 'Độ sáng của dải'));
section('wheels', 'Bánh xe màu', wheeled, whole(), ...wheelEditor({ get: () => look.wheels, set: (w) => { look = { ...look, wheels: w }; }, balance: () => look.balance, setBalance: (v) => { look = { ...look, balance: v }; }, live: () => refresh(true), done: () => { commit(); syncAll(); refresh(); } }));

const grains = choice('Hạt', [['film', 'Theo look'], ['soft', 'Nhẹ'], ['strong', 'Mạnh'], ['off', 'Tắt']], () => look.grainMode, (id) => setLook(withGrain(look, id as GrainMode))); grains.box.id = 'grains'; grains.box.classList.add('four'); syncs.push(grains.sync);
const grainRow = slider({ id: 'grain', label: LABELS.grain!, min: 0, max: 100, get: () => look.grain, set: (v) => { look = { ...look, grain: v, grainMode: grainModeOf(look.film, v) }; grains.sync(); }, reset: () => { look = withGrain(look, 'film'); grains.sync(); }, base: () => baseValue('grain'), ...percent });
const GRAIN: Slider[] = ['grainSize', 'grainRough', 'grainColour', 'grainLow', 'grainMid', 'grainHigh'], resetGrain = () => { const n = neutral(), l = { ...look, own: look.own.filter((k) => k !== 'grainSize') }; for (const k of GRAIN) l[k] = follows(k) ? followed(look.film)[k] : n[k]; l.seed = n.seed; setLook(withGrain(l, 'film')); };
section('effects', 'Hạt và hiệu ứng', () => look.grainMode !== 'film' || differs(...GRAIN, 'halation', 'halationSize', 'bloom', 'sharpen', 'clarity', 'vignette')(), whole(), grains.box, grainRow, ...GRAIN.map((k) => plain(k, RANGES[k][0] < 0 ? { step: 5 } : percent)),
  el('div', { className: 'buttons' }, button('Hạt khác', () => setLook({ ...look, seed: (look.seed + 1 + Math.floor(Math.random() * 9000)) % 10000 }), 'newGrain'), button('Đặt lại hạt', resetGrain, 'resetGrain')), hint('Bấm hai lần vào ảnh để xem 100%. Khi thu nhỏ, hạt mịn hòa vào nhau nên nhẹ hơn.'),
  el('h3', { textContent: 'Ánh sáng tỏa' }), plain('halation', percent), plain('halationSize', percent), plain('bloom', percent), el('h3', { textContent: 'Chi tiết và rìa ảnh' }), plain('sharpen', percent), plain('clarity', { step: 5 }), plain('vignette', percent));

const setFinish = (f: Partial<Finish>) => { finish = { ...finish, ...f }; storeFinish(finish); syncAll(); if (original) showOriginal(false); paint(); };
const frameKinds = choice('Khung ảnh', FRAMES, () => finish.frame, (id) => setFinish({ frame: id as Finish['frame'] })); frameKinds.box.id = 'frames'; frameKinds.box.classList.add('two'); syncs.push(frameKinds.sync);
const tick = (id: string, label: string, k: 'stamp' | 'caption') => { const i = el('input', { type: 'checkbox', id }); i.onchange = () => setFinish({ [k]: i.checked }); syncs.push(() => { i.checked = finish[k]; }); return el('label', { className: 'check' }, i, label); };
const dayBox = el('input', { type: 'date', id: 'day' }); dayBox.onchange = () => { if (dayBox.value) setFinish({ day: dayBox.value }); else dayBox.value = finish.day; };
const dayRow = el('label', { className: 'check' }, 'Ngày cho ảnh không ghi ngày chụp', dayBox), noData = hint('Ảnh đang mở không có thông tin chụp nên dòng thông số được bỏ qua.');
syncs.push(() => { dayBox.value = finish.day; dayRow.hidden = !finish.stamp; noData.hidden = !finish.caption || captionOf(photo.shot) !== ''; });
section('frame', 'Khung và ngày tháng', () => active(finish), frameKinds.box, tick('stamp', 'In ngày chụp màu cam', 'stamp'), dayRow, tick('caption', 'In máy ảnh và thông số chụp', 'caption'), noData);

// More: history, copying, saved looks, files
const steps = el('ol', { id: 'steps' }), HISTORY = 12;
function drawHistory() {
  if (!$('panel').contains(steps)) return; const rows: HTMLElement[] = []; let now = JSON.parse(committed) as Look;
  for (let i = past.length - 1; i >= 0 && rows.length < HISTORY; i--) { const s = past[i], back = past.length - 1 - i, was = typeof s === 'string' ? s : s.look; let text = typeof s === 'string' ? '' : `Sáng riêng ảnh ${roll.indexOf(s.s) + 1}`; if (was) { const b = JSON.parse(was) as Look; text = changeName(b, now, cubeList); now = b; } rows.push(el('li', {}, el('button', { textContent: text, disabled: !back, title: back ? 'Quay về bước này' : 'Đang ở bước này', onclick: () => { for (let n = 0; n < back; n++) undo(); } }))); }
  steps.replaceChildren(...rows); steps.hidden = !rows.length; noSteps.hidden = !!rows.length;
}
const noSteps = hint('Chưa có thay đổi nào.');
const resetAll = () => { finishAll(); if (current) { Object.assign(current, DARK); syncEv(current); } setLook(neutral()); toastUndo(current ? 'Cả cuộn đã về màu gốc. Phần cắt và khung vẫn giữ.' : 'Đã về màu gốc. Phần cắt và khung vẫn giữ.', undo); };
section('more', 'Lịch sử', () => false, el('div', { className: 'buttons' }, button('Về màu gốc', resetAll, 'resetAll')), noSteps, steps, hint('Ảnh chỉ được xử lý trên máy này, không gửi đi đâu.'));
function copyLook() { flush(); clip = structuredClone(look); storeClip(clip); syncClip(); toast('Đã chép màu. Mở ảnh khác rồi bấm Dán màu. Sang máy khác thì dùng Look của tôi.'); }
/** The light set for this photo stays: only the colour comes along. */
function pasteLook() { if (!clip) return toast('Chưa chép màu nào.'); setLook({ ...structuredClone(clip), exposure: look.exposure, temp: look.temp, tint: look.tint }); toast(current ? `Đã dán màu vào ${roll.length} ảnh trong cuộn. Sáng riêng từng ảnh và phần cắt giữ nguyên.` : 'Đã dán màu. Sáng, ấm lạnh và phần cắt của ảnh này giữ nguyên.'); }
function surprise() {
  const pool = STYLES.filter((s) => styleKey(s) !== look.film), s = pool[Math.floor(Math.random() * pool.length)], by = (n: number) => Math.round((Math.random() * 2 - 1) * n), l = choose({ ...neutral(), exposure: look.exposure, temp: look.temp, tint: look.tint }, styleKey(s));
  setLook({ ...l, strength: 100 - Math.floor(Math.random() * 26), contrast: by(12), fade: Math.max(0, by(14)), saturation: by(10), wheels: l.wheels.map((w, i) => (i === 1 ? w : [Math.floor(Math.random() * 360), Math.floor(Math.random() * 14), 0])) as Look['wheels'] }); toast(`${s.name}, pha thêm chút ngẫu nhiên. Bấm lần nữa để thử kiểu khác.`);
}
const paste2 = button('Dán màu', pasteLook, 'pasteHere'), syncClip = () => { paste2.disabled = !clip; $<HTMLButtonElement>('pasteLook').disabled = !clip; }; $('copyLook').onclick = copyLook; $('pasteLook').onclick = pasteLook;
section('more', 'Dùng lại màu', () => false, el('div', { className: 'buttons' }, button('Chép màu', copyLook, 'copyHere'), paste2, button('Look ngẫu nhiên', surprise, 'surprise'))); syncClip();
const nameBox = el('input', { id: 'lookName', type: 'text', maxLength: 60, placeholder: 'Đặt tên look' }); nameBox.setAttribute('aria-label', 'Tên look');
const mine = el('ul', { id: 'mine' }), lookFile = el('input', { type: 'file', accept: '.cube,.json,.txt', id: 'lookFile', hidden: true });
let onDisk = true; // are the saved looks in memory also in the browser's storage?
const keepSaved = () => (onDisk = storeSaved(saved));
/** Another open page may have changed what is stored: start from that, never from an old copy. */
function fresh() {
  if (onDisk) saved = loadSaved(); const f = loadFavs(); if (favsOnDisk) { favs.clear(); for (const id of f) favs.add(id); }
  for (const c of loadCubes()) if (!cubes.has(c.id)) { cubeList.push(c); cubes.set(c.id, c.lut); }
}
addEventListener('storage', (e) => { if (['fll.v2.looks', 'fll.favs', 'fll.cubes'].includes(e.key ?? '')) { fresh(); drawMine(); } });
function drawMine() {
  mine.replaceChildren(...saved.map((s) => { const x = el('button', { textContent: 'Xóa', onclick: () => { fresh(); const at = Math.max(0, saved.findIndex((q) => q.name === s.name)); saved = saved.filter((q) => q.name !== s.name); keepSaved(); drawMine(); toastUndo(`Đã xóa "${s.name}".`, () => { fresh(); saved.splice(at, 0, s); keepSaved(); drawMine(); }); } }); x.setAttribute('aria-label', 'Xóa ' + s.name); return el('li', {}, el('button', { textContent: s.name, onclick: () => setLook(s.look) }), x); }));
  buildStrip(); printSheet();
}
/** A message with a way back. */
function toastDo(text: string, label: string, act: () => void, ms = 7000) { toast(text, ms); $('toast').append(' ', el('button', { textContent: label, onclick: act })); }
const toastUndo = (text: string, back: () => void) => toastDo(text, 'Hoàn tác', () => { back(); toast('Đã lấy lại.', 1500); });
let keptAt = 0; // a second tap of the same press must not save a second look
const keep = () => {
  fresh(); if (Date.now() - keptAt < 700 && !nameBox.value.trim()) return; keptAt = Date.now();
  let name = nameBox.value.trim(); if (!name) { let n = saved.length + 1; const free = (t: string) => !saved.some((s) => s.name === t), base = (look.film === 'none' ? 'Look' : filmName()).slice(0, 50); while (!free(`${base} ${n}`)) n++; name = `${base} ${n}`; }
  const replaced = saved.find((s) => s.name === name);
  saved = [{ name, look: structuredClone(look) }, ...saved.filter((s) => s.name !== name)]; nameBox.value = ''; drawMine(); const ok = keepSaved(); if (ok && replaced) return toastUndo(`Đã thay look cũ cùng tên "${name}".`, () => { fresh(); saved = saved.map((s) => (s.name === name ? replaced : s)); keepSaved(); drawMine(); });
  toast(ok ? `Đã lưu "${name}" vào Của tôi, trên thiết bị này.` : 'Bộ nhớ trình duyệt đã đầy hoặc bị chặn. Hãy bấm Lưu file look để giữ lại.');
};
nameBox.onkeydown = (e) => { if (e.key === 'Enter') keep(); };
section('more', 'Look của tôi', () => false, el('div', { className: 'saveName' }, nameBox, button('Lưu look', keep, 'keepLook')), mine, el('div', { className: 'buttons' }, button('Xuất tất cả look', () => void working('saveAll', () => saveJson({ looks: saved, cubes: cubeList.filter((c) => saved.some((s) => s.look.film === c.id)).map(packCube) }, 'look-cua-toi')), 'saveAll'), button('Mở look từ file', () => lookFile.click(), 'openLooks')), hint('Muốn dùng ở máy khác: lưu look ở trên, bấm Xuất tất cả look, gửi file đó cho mình qua tin nhắn hay email, rồi ở máy kia bấm Mở look từ file. Nên xuất để giữ lâu dài, vì iPhone có thể xóa dữ liệu của trang không mở trong 7 ngày.'));
section('more', 'File', () => false, el('div', { className: 'buttons' }, button('Mở file look, LUT, dự án', () => lookFile.click(), 'openLook'), button('Lưu dự án', () => void working('saveProject', () => saveJson({ look, crop, finish, photo: photo.name, ...ownCube() }, photo.name + '-du-an')), 'saveProject'), button('Lưu file look', () => void working('saveLook', () => saveJson({ look, ...ownCube() }, fileTag(look.film))), 'saveLook'), button('Lưu LUT .cube', () => void working('saveCube', () => saveFile(new Blob([writeCube(bakeFull(look, 33, cubes), fileTag(look.film))], { type: 'text/plain' }), fileTag(look.film) + '.cube')), 'saveCube')), lookFile,
  hint('Dự án giữ màu, khung, phần cắt và tên file ảnh, không giữ ảnh. LUT là file bảng màu (.cube) dùng được ở ứng dụng khác. LUT chỉ giữ màu: không có hạt, quầng sáng, nét hay tối góc. LUT mở vào cần là loại cho ảnh thường (không phải loại cho video quay log).'));
section('more', 'Xem ảnh', () => false, el('div', { className: 'buttons' }, button('Vừa khung', () => $('fit').click()), button('100%', () => $('actual').click()))).classList.add('phoneOnly');
section('more', 'Phím tắt', () => false, hint('Mũi tên trái, phải: đổi look, hoặc đổi ảnh khi đang xem một ảnh trong cuộn. Page Up, Page Down: đổi ảnh. Ctrl+Z, Ctrl+Y: hoàn tác, làm lại. Ctrl+O: mở ảnh. Ctrl+S: lưu ảnh. Ctrl+C, Ctrl+V: chép, dán màu. Esc: tắt so sánh. Dán màu cũng được bằng hai nút ở trên.')).classList.add('wideOnly');
const ownCube = () => { const c = cubeList.find((q) => q.id === look.film); return c ? { cube: packCube(c) } : {}; }, saveJson = (o: object, name: string) => saveFile(new Blob([JSON.stringify({ app: 'film-look-lab', version: 2, ...o })], { type: 'application/json' }), name + '.json');

// ---------------------------------------------------------------- tabs, and the close-up editors on a phone
const TABS = [['look', 'Look'], ['basic', 'Cơ bản'], ['light', 'Sáng tối'], ['colour', 'Màu'], ['effects', 'Hiệu ứng'], ['frame', 'Khung'], ['more', 'Thêm']];
const narrow = () => getComputedStyle($('tabs')).display !== 'none';
for (const [id, t] of TABS) { const b = el('button', { textContent: t, onclick: () => showTab(id) }); b.dataset.id = id; $('tabs').append(b); }
function showTab(id: string) { document.body.dataset.tab = id; if (id !== 'look') { $('hello').hidden = true; $('toast').classList.remove('show'); } for (const b of kids($('tabs'))) b.setAttribute('aria-pressed', String(b.dataset.id === id)); $('panel').scrollTop = 0; if (id === 'look') showChosen(); }
let focus: { from: Look } | null = null;

function focusOn(id: 'curve' | 'wheels') { flush(); $('hello').hidden = true; focus = { from: look }; document.body.dataset.focus = id; $('focusTitle').textContent = id === 'curve' ? 'Đường cong' : 'Bánh xe màu'; $('focusBar').hidden = false; $('panel').scrollTop = 0; $('focusDone').focus({ preventScroll: true }); }
function endFocus(use: boolean) { if (!focus) return; const f = focus; focus = null; delete document.body.dataset.focus; $('focusBar').hidden = true; if (!use) setLook(f.from); else commit(); syncAll(); }
$('focusCancel').onclick = () => endFocus(false); $('focusDone').onclick = () => endFocus(true); addEventListener('unfold', () => curve.draw());

// ---------------------------------------------------------------- the strip: the open photo in every look
let mode: Mode = styleByKey(look.film) || look.film === 'none' ? 'look' : 'film'; const shelves: Record<Mode, string> = { look: 'picks', film: 'all' };
let favsOnDisk = true; const favs = loadFavs(), frames = new Map<string, HTMLButtonElement>(); let list: Entry[] = [], recent = loadRecent();
function noteRecent(id: string) { recent = [id, ...recent.filter((r) => r !== id)].slice(0, 12); storeRecent(recent); if (shelves[mode] !== 'recent') syncShelves(); }
for (const b of kids($('mode'))) b.onclick = () => setMode(b.dataset.id as Mode);
const scenes = $<HTMLSelectElement>('scene'); scenes.append(el('option', { value: '', textContent: 'Tất cả' }), ...SCENE_NAMES.map(([id, t]) => el('option', { value: 'scene:' + id, textContent: t }))); scenes.onchange = () => setShelf(scenes.value || 'picks');
function setMode(m: Mode) { mode = m; document.body.dataset.mode = m; drawShelves(); syncShelf(); drawLoaded(); }
function setShelf(id: string) { shelves[mode] = id; syncShelf(); }
function drawShelves() {
  $('shelves').replaceChildren(...(mode === 'look' ? [...LOOK_SHELVES, ...SCENE_NAMES.map(([id, t]) => ['scene:' + id, t])] : FILM_SHELVES).map(([id, t]) => { const b = el('button', { textContent: t, onclick: () => setShelf(id) }); b.dataset.id = id; b.classList.toggle('scene', id.startsWith('scene:')); return b; }));
  $('sceneRow').hidden = mode !== 'look'; for (const b of kids($('mode'))) b.setAttribute('aria-pressed', String(b.dataset.id === mode));
}
const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.4l-5.7 3.1 1.2-6.4L2.8 9.7l6.4-.8z"/></svg>';
function frame({ id, name, side, group }: Entry) {
  const film = !!filmById(id), title = film ? `${side} ${name}` : name, b = el('button', { className: 'frame', title, onclick: () => chooseFilm(id) }, el('span', {}, el('b', { textContent: name }), el('small', { textContent: film ? side : '' })), el('canvas', { width: 272, height: 182 }));
  b.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 140 130" preserveAspectRatio="none" aria-hidden="true"><path vector-effect="non-scaling-stroke" d="M22 9C58 1 108 3 128 13c12 9 11 88 3 104-14 13-98 14-118 5C2 108 3 30 9 16c7-9 44-14 84-12"/></svg>');
  b.dataset.id = id; b.setAttribute('aria-label', title); frames.set(id, b); const cell = el('div', { className: 'cell' }, b); if (group === 'none' || group === 'mine') return cell;
  const star = el('button', { className: 'star', onclick: () => toggleFav(id) }); star.innerHTML = STAR; star.setAttribute('aria-label', 'Yêu thích ' + title); cell.append(star); syncStar(id, star); return cell;
}
function syncStar(id: string, star = frames.get(id)?.nextElementSibling as HTMLElement | null) { if (!star) return; const on = favs.has(id); star.setAttribute('aria-pressed', String(on)); star.title = on ? 'Bỏ khỏi Yêu thích' : 'Thêm vào Yêu thích'; }
function toggleFav(id: string) { const on = !favs.has(id); fresh(); if (on) favs.add(id); else favs.delete(id); const kept = (favsOnDisk = storeFavs(favs)); syncStar(id); syncShelves(); if (!kept) toast('Bộ nhớ trình duyệt đã đầy hoặc bị chặn nên dấu yêu thích sẽ mất khi đóng ứng dụng.'); }
function buildStrip() { const old = new Map([...frames].map(([id, b]) => [id, b.querySelector('canvas')!])); frames.clear(); list = entries(cubeList, saved); $('strip').replaceChildren(...list.map(frame)); for (const [id, b] of frames) { const c = old.get(id); if (c) b.querySelector('canvas')!.replaceWith(c); } drawShelves(); syncShelf(); syncFrames(); }
function syncShelves() {
  const shelf = shelves[mode]; for (const b of kids($('shelves'))) { const id = b.dataset.id!; b.setAttribute('aria-pressed', String(id === shelf)); if (id !== shelf) b.hidden = (id === 'cube' && !cubeList.length) || (id === 'mine' && !saved.length) || (id === 'fav' && ![...favs].some((f) => frames.has(f))); }
  const seen = $('shelves').querySelector<HTMLButtonElement>('[data-id=recent]'); if (seen) seen.disabled = shelf !== 'recent' && !recent.some((r) => frames.has(r)); // always in its place, so the pictures below stay where they are
  scenes.value = shelf.startsWith('scene:') ? shelf : ''; $('sceneRow').classList.toggle('on', shelf.startsWith('scene:'));
}
let reordered = false; // two shelves have an order of their own
/** A look whose star was just taken away stays on the favourites shelf until the shelf is opened again, so a slip is easy to undo. */
function syncShelf() {
  syncShelves(); const shelf = shelves[mode]; for (const e of list) frames.get(e.id)!.parentElement!.hidden = !onShelf(e, mode, shelf, favs, recent);
  if (reordered) { $('strip').append(...list.map((e) => frames.get(e.id)!.parentElement!)); reordered = false; }
  if (shelf === 'recent' || shelf === 'picks') { reordered = true; const order = shelf === 'recent' ? recent : FIRST_PICKS; for (const id of [...order].reverse()) { const c = frames.get(id)?.parentElement; if (c) frames.get('none')!.parentElement!.after(c); } }
  $('strip').scrollLeft = $('strip').scrollTop = 0; showChosen(); kids($('shelves')).find((b) => b.dataset.id === shelf)?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
function syncFrames() { for (const [id, b] of frames) b.setAttribute('aria-pressed', String(id === (picked || look.film))); }
function showChosen() {
  const b = frames.get(picked) ?? frames.get(look.film), s = $('strip'), cell = b?.parentElement; if (!b || !cell || cell.hidden || !s.clientWidth) return; const r = cell.getBoundingClientRect(), q = s.getBoundingClientRect();
  if (r.left < q.left || r.right > q.right) s.scrollLeft += r.left - q.left - (s.clientWidth - r.width) / 2; if (r.top < q.top || r.bottom > q.bottom) s.scrollTop += r.top - q.top - (s.clientHeight - r.height) / 2;
}
syncs.push(() => { syncFrames(); showChosen(); });

function showInfo(id: string) {
  const s = styleByKey(id), f = filmById(id), rows: [string, string][] = s ? [['Đặc điểm', s.trait], ['Hợp với', s.suits], ['Không hợp với', s.avoid], ['Lấy cảm hứng từ', s.inspired], ['Nhóm', GROUPS.find(([g]) => g === s.group)![1]]] : f ? [['Loại', KIND[f.shelf]], ['Độ nhạy', 'ISO ' + f.iso]] : [];
  $('infoTitle').textContent = nameOf(id, cubeList); $('infoList').replaceChildren(...rows.flatMap(([a, b]) => [el('dt', { textContent: a }), el('dd', { textContent: b })]));
  $('infoNote').textContent = s ? 'Màu do ứng dụng tự pha theo cảm hứng, không đo từ cuộn film thật và không phải giả lập chính thức của hãng nào.' : f ? 'Đường màu lấy từ bộ dữ liệu mở t3mujinpack, mô phỏng film cùng tên. Chưa ai đối chiếu với ảnh quét từ film thật, nên màu có thể khác cuộn film bạn biết. Hạt, cân bằng trắng và quầng sáng do ứng dụng tự đặt. Không phải sản phẩm chính thức của hãng film nào.' : 'LUT bạn đã nhập. Ứng dụng không biết LUT này được làm thế nào.'; $<HTMLDialogElement>('infoBox').showModal();
}
$('infoClose').onclick = () => $<HTMLDialogElement>('infoBox').close();

// Everything on one page, with a search
const allBox = $<HTMLDialogElement>('allBox'), search = $<HTMLInputElement>('search');
const tiles = new Map<string, HTMLCanvasElement>(), FILM_GROUPS = ['negative', 'slide', 'bw', 'cube'];
/** Copy a small picture onto the page of all looks; done again when it is printed while that page is open. */
function drawTile(id: string) { const c = tiles.get(id), from = frames.get(id)?.querySelector('canvas'); if (!c || !from) return; const k = Math.max(204 / from.width, 136 / from.height); c.getContext('2d')!.drawImage(from, (204 - from.width * k) / 2, (136 - from.height * k) * 0.22, from.width * k, from.height * k); }
function drawAll() {
  tiles.clear();
  const words = plainText(search.value).split(/\s+/).filter(Boolean), hit = list.filter((e) => e.group !== 'none' && words.every((w) => e.words.includes(w))), groups: [string, string][] = [['mine', 'Của tôi'], ...GROUPS, ['cube', 'LUT của tôi'], ['negative', 'Film âm bản màu'], ['slide', 'Film dương bản'], ['bw', 'Film đen trắng']]; if (mode === 'film') groups.sort(([a], [b]) => +!FILM_GROUPS.includes(a) - +!FILM_GROUPS.includes(b));
  $('allList').replaceChildren(...(hit.length ? groups.flatMap(([g, t]) => { const of = hit.filter((e) => e.group === g); if (!of.length) return []; return [el('h3', { textContent: t }), el('div', { className: 'grid' }, ...of.map((e) => { const c = el('canvas', { width: 204, height: 136 }); tiles.set(e.id, c); drawTile(e.id); const b = el('button', { onclick: () => { allBox.close(); if (!onShelf(e, mode, shelves[mode], favs, recent)) { const m: Mode = filmById(e.id) || e.group === 'cube' ? 'film' : 'look'; shelves[m] = m === 'film' ? 'all' : e.group; setMode(m); } chooseFilm(e.id); } }, c, el('span', { textContent: filmById(e.id) ? `${e.side} ${e.name}` : e.name })); b.setAttribute('aria-pressed', String(e.id === look.film)); return b; }))]; }) : [el('p', { className: 'hint', textContent: `Không thấy "${search.value.trim()}". Thử tên vùng, tên film hoặc cảnh chụp, ví dụ: Hàn, Portra, đêm.` })]));
}
search.oninput = () => { drawAll(); $('allList').scrollTop = allBox.scrollTop = 0; }; $('toAll').onclick = () => { search.value = ''; drawAll(); allBox.showModal(); if (matchMedia('(pointer:coarse)').matches) $('allClose').focus(); }; $('allClose').onclick = () => allBox.close();

// The canister beside the strip is the film in use, and the way to the shelf.
const rollOf = (id: string): Roll => { const f = filmById(id), c = cubeList.find((q) => q.id === id), s = styleByKey(id); return f ? { id, brand: f.brand, name: f.name, group: f.shelf, iso: f.iso } : c ? { id, brand: '', name: c.title, group: 'cube', iso: 0 } : { id: 'none', brand: '', name: s ? s.name : 'Không dùng film', group: 'none', iso: 0 }; };
const canister = $('canister'); let loaded = '';
function drawLoaded() {
  const c = canister.querySelector('canvas')!, w = c.clientWidth, h = c.clientHeight, k = dpr(), key = [look.film, w, h, k].join(); if (!w || key === loaded) return; const before = loaded.split(',')[0]; loaded = key;
  c.width = w * k; c.height = h * k; const x = c.getContext('2d')!; x.scale(k, k); const u = Math.min(w / 28, h / 58); drawCanister(x, rollOf(look.film), w / 2, h / 2 + 26 * u, u, 0, false); canister.setAttribute('aria-label', `Kệ film, đang dùng ${filmName()}`);
  if (before && before !== look.film) { canister.classList.remove('in'); void canister.offsetWidth; canister.classList.add('in'); }
}
syncs.push(drawLoaded); new ResizeObserver(drawLoaded).observe(canister); void document.fonts.ready.then(() => { loaded = ''; drawLoaded(); });
canister.onclick = () => openShelf({
  rolls: () => [...frames.keys()].filter((id) => !styleByKey(id) && !id.startsWith('mine:')).map(rollOf), chosen: () => (styleByKey(look.film) ? 'none' : look.film), thumb: (id) => frames.get(id)?.querySelector('canvas') ?? null, isFav: (id) => favs.has(id), toggleFav, load: chooseFilm,
  print: (id) => { const k = Math.max(864 / renderer.width, 576 / renderer.height); renderer.setLook(lit(withFilm(id), current), cubes, 17); const c = renderer.render(Math.max(1, Math.round(renderer.width * k)), Math.max(1, Math.round(renderer.height * k))); renderer.setLook(lit(look, current), cubes, ready(look.film) ? STAGE : 17); return c; },
});

let sheet = 0, sheetOf = '', reprintAt = 0;
const lightNow = () => { const l = lit(look, current); return { exposure: l.exposure, temp: l.temp, tint: l.tint }; }, sheetKey = () => JSON.stringify([turnShown, lightNow()]);
/** The small pictures show the photo with its light corrected, so they follow when that changes. */
function reprint() { if (sheetKey() === sheetOf) return; clearTimeout(reprintAt); reprintAt = window.setTimeout(() => { if (sheetKey() !== sheetOf) printSheet(); }, 500); }
/** Print the open photo in every look, a few frames at a time so the page stays responsive; those in view first. */
function printSheet() {
  if (!renderer.width) return; const run = ++sheet, base = lightNow(), k = Math.min(2048 / Math.max(renderer.width, renderer.height), Math.max(272 / renderer.width, 182 / renderer.height)), w = Math.max(1, Math.round(renderer.width * k)), h = Math.max(1, Math.round(renderer.height * k)); sheetOf = sheetKey();
  const all = [...frames.keys()], shown = (id: string) => !frames.get(id)!.parentElement!.hidden, todo = [...all.filter(shown), ...all.filter((id) => !shown(id))];
  const step = () => {
    if (run !== sheet || renderer.lost) return; const end = performance.now() + 12;
    while (todo.length && performance.now() < end) {
      const id = todo.shift()!, c = frames.get(id)?.querySelector('canvas'), mine = id.startsWith('mine:') ? saved.find((s) => 'mine:' + s.name === id) : null; if (!c) continue;
      renderer.setLook({ ...(mine ? known(mine.look) : choose(neutral(), id)), ...base, grainMode: 'off', grain: 0 }, cubes, 17); renderer.render(w, h, c); if (allBox.open) drawTile(id);
    }
    renderer.setLook(lit(look, current), cubes, coarse || !ready(look.film) ? 17 : STAGE); paint(); if (todo.length) requestAnimationFrame(step);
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
let showing = 0;
/** Returns the size the whole photo was shrunk to, if this device could not hold it; null if another photo came in between. */
async function show(img: Picture): Promise<string | null> {
  const turn = ++showing; $('hello').hidden = true; const w = img.width, h = img.height; img = await fitDevice(img); if (turn !== showing) { if ('close' in img) img.close(); return null; } // a photo asked for later is already here
  fullW = w; fullH = h; const size = img.width < fullW ? `${img.width} × ${img.height}` : ''; img = cut(img, crop);
  renderer.setImage(img); sample5(img); if ('close' in img) img.close(); else img.width = img.height = 0; turnShown++; // free the copy as soon as the card has it
  zoom = 0; cx = cy = 0.5; showOriginal(false); refresh(); printSheet();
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
        crop = next; await show(whole); keepDraftState(); toast(crop ? `Đã cắt còn ${cropSize(crop, ...turnedSize(crop, w, h)).join(' × ')}. Bấm Cắt để sửa lại.` : 'Ảnh đang giữ nguyên cỡ gốc.');
      } catch (e) { toast(message(e), 9000); }
    });
  } catch (e) { toast(message(e), 9000); }
};
let opening = 0;
async function open(file: File, number = 1, from: RollShot | null = null, cropped: Crop | null = null, looked: Look | null = null) {
  if (/\.(cube|json|txt)$/i.test(file.name)) return importLook(file);
  const turn = ++opening; toast('Đang mở ảnh…', 60000);
  try {
    const { bitmap, ...rest } = await openPhoto(file); if (turn !== opening) return bitmap.close();
    if (picking) endPick(false); if (focus) endFocus(true); finishAll(); if (box.open) box.close(); if (rollBox.open) stopRoll(); // everything still under way belongs to the photo before
    if (from) { if (!current) enter(rollLight); } else { if (current) rollLight = lightOf(look); if (newcomer) { look = neutral(); committed = JSON.stringify(look); } enter(DARK); }
    if (looked) { look = looked; committed = JSON.stringify(look); storeLook(look); drawHistory(); } // before the draft is stored again, so that it never loses its colour
    closeCrop(); source = async () => (await openPhoto(file)).bitmap; crop = from?.crop ?? cropped; current = from; photo = rest; frameNo = number; single = from ? null : file;
    const smaller = await show(bitmap); if (smaller === null) return; syncAll(); showRoll(false); $('again').hidden = true; if (from) keepRoll(); else startDraft(file); $('fileName').textContent = file.name; $('note').hidden = true;
    const carried = !from && !looked && !newcomer && byHand(); if (!from) { kind = 'full'; kindRow.sync(); } // a shape chosen for the photo before could cut this one // edits by hand come along to the next photo: say so
    toast(rest.fromRaw ? `Đã mở ảnh JPEG ${fullW} × ${fullH} có sẵn trong file RAW. Ảnh này đã mang màu Picture Control của máy.` : smaller ? `Ảnh ${fullW} × ${fullH} vượt giới hạn của thiết bị nên được thu còn ${smaller}.` : `Đã mở ${file.name}.` + (newcomer ? ' Chạm một ô để thử màu.' : look.film !== 'none' ? ` Đang dùng ${filmName()}.` : ''), rest.fromRaw || smaller ? 9000 : newcomer ? 5000 : 2500); if (carried) { told = true; toastDo(`Đã mở ${file.name}. Vẫn giữ look và chỉnh tay của ảnh trước; ánh sáng và ấm lạnh thì không.`, 'Bỏ chỉnh tay', bare); } newcomer = false;
  } catch (e) { if (turn === opening) toast(message(e), 9000); }
}
async function importLook(file: File) {
  try {
    const cube = !/\.json$/i.test(file.name); tooBig(file, cube ? LIMITS.cube : LIMITS.json); const text = await file.text();
    if (/^\s*\{/.test(text)) {
      const o = JSON.parse(text) as { app?: string; version?: number; look?: unknown; cube?: unknown; cubes?: unknown[]; looks?: unknown; photo?: string; crop?: Crop | null; finish?: unknown };
      if (o.app !== 'film-look-lab') throw new Error('File .json này không phải look của Film Look Lab.'); if (Number(o.version) > 2) throw new Error('File này do bản mới hơn của Film Look Lab tạo ra. Hãy tải lại trang để cập nhật rồi nhập lại.');
      const renamed = new Map<string, string>(); for (const raw of [o.cube, ...(Array.isArray(o.cubes) ? o.cubes : [])]) { const c = raw ? unpackCube(raw) : null; if (!c) continue; const mine = cubeList.find((q) => q.id === c.id); if (mine && packCube(mine).data === packCube(c).data) continue; if (mine) { const id = newCube(); renamed.set(c.id, id); c.id = id; } addCube(c); }
      const fix = (l: Look) => (renamed.has(l.film) ? { ...l, film: renamed.get(l.film)! } : l);
      if (o.looks) { fresh(); const more = readSaved(o.looks).map((s) => ({ ...s, look: fix(s.look) })), names = new Set(more.map((s) => s.name)); saved = [...more, ...saved.filter((s) => !names.has(s.name))]; const ok = keepSaved(); drawMine(); return toast(`Đã nhập ${more.length} look vào Của tôi.` + (ok ? '' : ' Bộ nhớ trình duyệt đã đầy nên chúng sẽ mất khi đóng ứng dụng.'), 6000); }
      const l = fix(sanitize(o.look)); if (o.finish) setFinish({ ...sanitizeFinish(o.finish), day: finish.day }); setLook(l);
      const same = o.photo && o.photo === photo.name && !current; if (same) { const from = source, img = await from(); if (source !== from) { if ('close' in img) img.close(); return; } crop = o.crop ? safeCrop(o.crop) : null; await show(img); keepDraftState(); }
      toast(known(l).film !== l.film ? 'Đã nhập look, nhưng ứng dụng không có film mà look này dùng.' : o.photo ? (same ? 'Đã mở dự án.' : `Đã nhập màu và khung của dự án. Muốn có cả phần cắt, hãy mở ảnh ${String(o.photo).slice(0, 60)} rồi nhập lại.`) : 'Đã nhập look.', o.photo && !same ? 9000 : 4500);
    } else {
      if (!/LUT_[13]D_SIZE/.test(text)) throw new Error(`${file.name} không phải ảnh, cũng không phải look hay LUT.`);
      const { title, ...lut } = parseCube(text), c = unpackCube(packCube({ id: newCube(), title: (title || file.name.replace(/\.(cube|txt)+$/gi, '')).slice(0, 60), lut }))!;
      const stored = addCube(c); chooseFilm(c.id); if (shelves.film !== 'all') shelves.film = 'cube'; setMode('film'); toast(stored ? `Đã nhập LUT "${c.title}".` : `Đã nhập LUT "${c.title}", nhưng bộ nhớ trình duyệt đã đầy nên LUT sẽ mất khi đóng ứng dụng.`);
    }
  } catch (e) { toast(e instanceof SyntaxError ? 'File .json này bị hỏng.' : message(e), 9000); }
}
let cubeNo = 0; const newCube = () => `cube:${Date.now().toString(36)}${cubeNo++ || ''}`;
/** A crop from a file: numbers only, inside the photo. */
function safeCrop(c: Crop): Crop | null { const n = (v: unknown, lo: number, hi: number, d: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d), q = c as unknown as Record<string, unknown>, t: Crop = { turn: Math.round(n(q.turn, 0, 3, 0)), flip: q.flip === true, x: n(q.x, 0, 1, 0.5), y: n(q.y, 0, 1, 0.5), w: n(q.w, 0.02, 1, 1), h: n(q.h, 0.02, 1, 1), angle: n(q.angle, -20, 20, 0) }; const out = fitCrop(t, ...turnedSize(t, fullW, fullH)); return isWhole(out) ? null : out; }
function addCube(c: Cube) { fresh(); cubeList.unshift(c); cubes.set(c.id, c.lut); const ok = storeCubes(cubeList); buildStrip(); printSheet(); return ok; }
const pick = (input: HTMLInputElement, use: (f: File[]) => void) => { input.onchange = () => { const f = [...(input.files ?? [])]; input.value = ''; if (f.length) use(f); }; };
const openFiles = (f: File[]) => { if (f.length === 1) void open(f[0]); else if (f.length) void loadRoll(f, false); };
const dropFiles = (list?: FileList | null) => { if (document.querySelector('dialog[open]')) return; const f = [...(list ?? [])]; if (f.length && !$('roll').hidden && !f.some((q) => /\.(cube|json|txt)$/i.test(q.name))) void loadRoll(f, true); else openFiles(f); };
pick($<HTMLInputElement>('file'), openFiles); pick(lookFile, (f) => void importLook(f[0])); $('open').onclick = () => $('file').click();
document.addEventListener('dragover', (e) => { e.preventDefault(); stage.classList.add('drop'); });
document.addEventListener('dragleave', (e) => { if (!e.relatedTarget) stage.classList.remove('drop'); });
document.addEventListener('drop', (e) => { e.preventDefault(); stage.classList.remove('drop'); dropFiles(e.dataTransfer?.files); });
document.addEventListener('paste', (e) => { if (e.clipboardData?.files.length) dropFiles(e.clipboardData.files); else if (clip && !document.querySelector('dialog[open]') && !(e.target as Element).matches('input')) pasteLook(); });

// ---------------------------------------------------------------- the unfinished single photo
let draftTimer = 0, drafting = true;
const draftState = () => ({ at: Date.now(), look, crop });
const noDraft = (e: unknown) => { if (drafting) toast(e instanceof Taken ? 'Ảnh đang dở nay được giữ ở một trang Film Look Lab khác bạn đang mở. Ảnh ở trang này vẫn chỉnh được, nhưng hãy lưu trước khi đóng.' : 'Máy không đủ chỗ hoặc trình duyệt không cho giữ ảnh đang dở. Hãy lưu ảnh trước khi đóng trang.', 9000); drafting = false; };
const startDraft = (file: File) => { drafting = true; void keepDraft(file, draftState()).catch(noDraft); };
function keepDraftState() { if (!single || !drafting) return; clearTimeout(draftTimer); draftTimer = window.setTimeout(writeDraft, 500); }
function writeDraft() { clearTimeout(draftTimer); draftTimer = 0; if (single && drafting) void keepState(draftState()).catch(noDraft); }
/** The page may be closed at any moment: finish what is still waiting. */
const leaving = () => { if (!picking) commit(); if (draftTimer) writeDraft(); if (roll.length && stored.size) { if (!single) rollAt = Date.now(); keepQuickly(rollMeta()); } };
addEventListener('pagehide', leaving); document.addEventListener('visibilitychange', () => { if (document.hidden) leaving(); });

// ---------------------------------------------------------------- the roll
interface RollShot extends Base { /** its key on this device */ id: string; /** its light and tones before a slider moved */ was: Base; label: HTMLElement; file: File; small: ImageBitmap | HTMLCanvasElement; shot: Shot | null; marked: boolean; crop: Crop | null; /** the crop the small copy on this device was made with */ kept: Crop | null; canvas: HTMLCanvasElement }
const ROLL = 36; const rollBox = $<HTMLDialogElement>('rollBox'), picks = new Map<RollShot, HTMLButtonElement>(); let roll: RollShot[] = [], rollTurn = 0, rollRun = 0, darkroom: Renderer | null = null;
/** A renderer of its own, so the photo on the stage stays put; a new one if the browser took the last one's graphics away. */
let printer: Renderer | null = null; // and one for saving, which nothing else touches: a sheet redrawn meanwhile would end up in the file
const press = () => { if (printer?.lost) printer = null; return (printer ??= new Renderer(document.createElement('canvas'))); };
const lab = () => { if (darkroom?.lost) darkroom = null; return (darkroom ??= new Renderer(document.createElement('canvas'))); };
/** Going through the roll one photo at a time. `heading`: the photo being opened, so quick presses count on from it. */
let heading: RollShot | null = null;
async function stepRoll(d: number) {
  const at = roll.indexOf((heading ?? current)!), s = roll[at + d]; if (at < 0 || !s || !$('roll').hidden) return;
  heading = s; syncSteps(); await open(s.file, at + d + 1, s); if (heading === s) { heading = null; syncSteps(); }
}
function syncSteps() {
  const at = roll.indexOf((heading ?? current)!), prev = $<HTMLButtonElement>('prev'), next = $<HTMLButtonElement>('next'); prev.hidden = next.hidden = at < 0 || roll.length < 2;
  prev.disabled = at <= 0; next.disabled = at >= roll.length - 1; $('toRoll').textContent = at < 0 ? (roll.length ? 'Cuộn film' : 'Nhiều ảnh') : `Cuộn film ${at + 1}/${roll.length}`;
}
$('prev').onclick = () => void stepRoll(-1); $('next').onclick = () => void stepRoll(1);
function showRoll(on: boolean) { $('roll').hidden = !on; for (const id of ['compare', 'hold', 'toCrop', 'fit', 'actual']) $<HTMLButtonElement>(id).disabled = on; syncSteps(); if (on) { drawRoll(); printRoll(); } }
let shotNo = 0;
const newShot = (o: Pick<RollShot, 'file' | 'small' | 'shot'> & Partial<RollShot>): RollShot => ({ id: `${Date.now().toString(36)}-${shotNo++}`, ...DARK, was: DARK, label: el('i'), marked: false, crop: null, kept: o.crop ?? null, canvas: el('canvas'), ...o });
const syncEv = (s: RollShot) => { s.label.textContent = (s.ev ? evText(s.ev) : '') + (PARTS.some((k) => k !== 'ev' && s[k]) ? ' •' : ''); };

// The roll is also written to this device, one photo after another behind the scenes, so closing the page does not lose it.
const stored = new Set<string>(); let writing: Promise<unknown> = Promise.resolve(), keeping = true, unkept = '', /** when the roll itself last changed, not a photo opened beside it */ rollAt = 0;
const rollMeta = (): Meta => { const shots = roll.filter((s) => stored.has(s.id)); return { at: rollAt, light: current ? lightOf(look) : rollLight, open: Math.max(0, shots.indexOf(current!)), shots: shots.map(({ id, marked, kept, was }) => ({ id, marked, crop: kept, ...was })) }; };
const write = (job: () => Promise<unknown>) => { writing = writing.then(async () => { if (keeping) await job(); }).catch((e) => {
  keeping = false; stored.clear(); void forget().catch(() => {}); unkept = e instanceof Taken ? 'Cuộn đang dở nay được giữ ở một trang Film Look Lab khác bạn đang mở. Cuộn ở trang này vẫn dùng được, nhưng hãy lưu ảnh trước khi đóng.' : 'Máy không đủ chỗ hoặc trình duyệt không cho giữ cuộn này. Hãy lưu ảnh trước khi đóng trang.'; if (roll.length) toast(unkept, 9000);
}); };
function keepRoll() { if (roll.length) rollAt = Date.now(); if (roll.length) write(async () => { if (roll.length && stored.size) await keepOnDevice(rollMeta()); }); }
function keepShot(s: RollShot) {
  rollAt = Date.now();
  write(async () => {
    if (!roll.includes(s)) return; const crop = s.crop, c = el('canvas', { width: s.small.width, height: s.small.height }); c.getContext('2d')!.drawImage(s.small, 0, 0);
    const small = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/jpeg', 0.95)); c.width = c.height = 0; if (!small) throw new Error('small'); if (!roll.includes(s)) return;
    stored.add(s.id); s.kept = crop; await keepOnDevice(rollMeta(), s.id, { file: s.file, small, shot: s.shot });
  });
}
function forgetRoll(of?: Meta) { $('again').hidden = $('rollAgain').hidden = true; stored.clear(); keeping = true; writing = writing.then(() => forget(of)).catch(() => {}); }
/** Put back the roll left on this device. */
async function reopenRoll(m: Meta) {
  const turn = ++rollTurn; $('again').hidden = $('rollAgain').hidden = true; toast('Đang mở lại cuộn film…', 60000); const back: RollShot[] = [];
  for (const { id, marked, crop, ...own } of m.shots) try { const k = await keptShot(id); if (k) back.push(newShot({ id, marked, crop, ...baseOf(own), was: baseOf(own), file: k.file, shot: k.shot, small: await createImageBitmap(k.small) })); } catch { /* counted below */ }
  if (turn !== rollTurn) return; if (!back.length) { forgetRoll(m); return toast('Trình duyệt đã xóa cuộn này. Ảnh gốc trên máy vẫn còn nguyên.', 9000); }
  finishAll(); claim(); keeping = true; roll = back; current = null; dropSteps(); rollLight = m.light ?? lightOf(look); newcomer = false; stored.clear(); for (const s of back) { stored.add(s.id); syncEv(s); }
  const at = Math.max(0, back.findIndex((s) => s.id === m.shots[m.open]?.id)); await open(back[at].file, at + 1, back[at]); if (turn !== rollTurn) return; showRoll(true);
  const lost = m.shots.length - back.length; toast(`Đã mở lại cuộn ${back.length} ảnh.` + (lost ? ` ${lost} ảnh không đọc lại được.` : ''), lost ? 9000 : 4500);
}
/** A roll taken away by one tap can be taken back, with its light, crops and marks. */
const snapRoll = () => ({ shots: roll, light: current ? lightOf(look) : rollLight, look, open: Math.max(0, roll.indexOf(current!)) });
async function returnRoll(o: ReturnType<typeof snapRoll>) {
  const turn = ++rollTurn; finishAll(); claim(); keeping = true; unkept = ''; stored.clear(); $('again').hidden = $('rollAgain').hidden = true;
  roll = o.shots; current = null; rollLight = o.light; look = o.look; committed = JSON.stringify(look); dropSteps(); for (const s of roll) keepShot(s);
  await open(roll[o.open].file, o.open + 1, roll[o.open]); if (turn === rollTurn) { syncAll(); refresh(); showRoll(true); toast(`Đã lấy lại cuộn ${roll.length} ảnh.`); }
}
/** Offer what was left unfinished: the newer of the roll and the single photo first, the other one below it. */
void Promise.all([kept().catch(() => null), draft().catch(() => null)]).then(([m, d]) => {
  const when = (t: number) => new Date(t).toLocaleString('vi', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' }), reopen = $('rollAgain');
  if (m && !roll.length && !rollTurn) { reopen.hidden = false; reopen.onclick = () => void reopenRoll(m); }
  if (opening || rollTurn || (!m && !d)) return; $('again').hidden = false; $('hello').hidden = true;
  const other = $('againOther'), offer = (one: boolean, both: boolean) => { other.hidden = !both; other.textContent = one ? 'Xem cuộn film đang dở' : 'Xem ảnh đang chỉnh dở'; other.onclick = () => offer(!one, true);
  if (one && d) {
    $('againTitle').textContent = 'Ảnh đang chỉnh dở'; $('againText').textContent = `${d.file.name}, ${when(d.state.at)}`; $('againDrop').onclick = () => { $('again').hidden = true; void dropDraft().catch(() => {}); if (both) { $('again').hidden = false; offer(false, false); } };
    $('againOpen').onclick = async () => { $('again').hidden = true; newcomer = false; const back = known(sanitize(d.state.look)); await open(d.file, 1, null, d.state.crop, back); if (single === d.file) { toast(`Đã mở lại ${d.file.name}.`); } };
  } else if (m) {
    $('againTitle').textContent = 'Cuộn film đang dở'; $('againText').textContent = `${m.shots.length} ảnh, ${when(m.at)}`; $('againOpen').onclick = () => void reopenRoll(m); $('againDrop').onclick = () => { forgetRoll(m); toast('Đã bỏ cuộn cũ. Ảnh gốc trên máy vẫn còn nguyên.'); if (both) { $('again').hidden = false; offer(true, false); } };
  } };
  offer(!!d && (!m || d.state.at > m.at), !!d && !!m);
});
/** Read the photos one by one and keep only a small copy of each. */
let reading = 0; const loadRoll = async (files: File[], add: boolean, lead: File | null = null) => { reading++; try { await readRoll(files, add, lead); } finally { reading--; } };
async function readRoll(files: File[], add: boolean, lead: File | null) {
  const turn = ++rollTurn, room = ROLL - (add ? roll.length : 0), byName = (a: File, b: File) => a.name.localeCompare(b.name, 'vi', { numeric: true }), images = files.filter((f) => !/\.(cube|json|txt)$/i.test(f.name)).sort(byName);
  if (!room) return toast('Cuộn film đã đủ 36 ảnh.');
  const fresh: RollShot[] = [], bad: string[] = [], take = lead ? [lead, ...images.slice(0, room - 1)].sort(byName) : images.slice(0, room); // the photo on the stage has its place kept
  for (const [i, file] of take.entries()) {
    toast(`Đang tráng cuộn film… ${i + 1}/${take.length}`, 60000);
    try { const { bitmap, shot } = await openPhoto(file), small = await fitDevice(bitmap, 640); if (turn !== rollTurn) return; fresh.push(newShot({ file, small, shot })); } catch { bad.push(file.name); }
    if (turn !== rollTurn) return;
  }
  if (!fresh.length) return toast('Không đọc được ảnh nào. Hãy chọn ảnh JPEG, PNG, WebP hoặc NEF.', 9000);
  if (!roll.length || !add) { claim(); keeping = true; unkept = ''; stored.clear(); if (!/Firefox/.test(navigator.userAgent)) void navigator.storage?.persist?.().catch(() => {}); } $('again').hidden = $('rollAgain').hidden = true;
  const shape = lead && single === lead ? crop : null, asCut = shape && fresh.some((s) => s.file === lead) ? await openPhoto(lead!).then(async ({ bitmap }) => fitDevice(cut(await fitDevice(bitmap), shape), 640)).catch(() => null) : null; if (turn !== rollTurn) return;
  if (!add || lead) finishAll(); const gone = !add && roll.length ? snapRoll() : null, mine = lead && single === lead ? lightOf(look) : null;
  if (!add) { current = null; rollLight = DARK; if (newcomer) { look = neutral(); committed = JSON.stringify(look); newcomer = false; } } // a new roll starts in its own light
  const first = (lead && fresh.find((s) => s.file === lead)) || fresh[0]; if (mine && first.file === lead) { const b = { ...DARK, ev: mine.ev - rollLight.ev, temp: mine.temp - rollLight.temp, tint: mine.tint - rollLight.tint }; Object.assign(first, b, { was: { ...b } }, asCut && { small: asCut, crop: shape, kept: shape }); syncEv(first); }
  roll = add ? [...roll, ...fresh] : fresh; dropSteps();
  if (roll.every((s) => s.shot?.taken)) roll.sort((a, b) => a.shot!.taken.localeCompare(b.shot!.taken)); // the order they were taken
  for (const s of fresh) keepShot(s);
  if (!add || lead) { const at = lead ? roll.indexOf(first) : 0; await open(roll[at].file, at + 1, roll[at]); if (turn !== rollTurn) return; }
  showRoll(true);
  const over = images.length + (lead ? 1 : 0) - take.length, say = (t: string, ms: number) => (gone ? toastDo(t.replace('.', `, thay cuộn cũ ${gone.shots.length} ảnh.`), 'Lấy lại cuộn cũ', () => void returnRoll(gone), 12000) : toast(t, ms));
  say(`Cuộn film có ${roll.length} ảnh. Đổi look hay film, cả cuộn đổi theo.` + (over > 0 ? ` Một cuộn chỉ có 36 ảnh nên ${over} ảnh bị bỏ lại.` : '') + (bad.length ? ` Không đọc được: ${bad.join(', ')}.` : '') + (unkept && ' ' + unkept), over > 0 || bad.length || unkept ? 12000 : 5000);
}
function drawRoll() {
  const n = roll.length; $('rollTitle').textContent = n ? `Cuộn film, ${n} ảnh` : 'Cuộn film'; $('rollEmpty').hidden = !!n; $('rollWith').hidden = !single; $('rollJoin').hidden = !n || n >= ROLL || !single || roll.some((s) => s.file === single); $('rollAdd').hidden = !n || n >= ROLL; $('rollClear').hidden = !n;
  $('shots').replaceChildren(...roll.map((s, i) => {
    const view = el('button', { className: 'shot', title: s.file.name, onclick: () => void open(s.file, i + 1, s) }, el('span', {}, el('b', { textContent: String(i + 1) }), s.label, i + 1 + 'A'), s.canvas), mark = el('button', { className: 'mark', title: 'Khoanh tấm ưng ý' });
    view.setAttribute('aria-label', `Mở ảnh ${i + 1}, ${s.file.name}`); mark.setAttribute('aria-label', `Khoanh ảnh ${i + 1}`);
    mark.innerHTML = '<svg viewBox="0 0 24 24" width="22" aria-hidden="true"><path d="m4 20 1-5L16 4l4 4L9 19z"/></svg>';
    const li = el('li', {}, view, mark); li.insertAdjacentHTML('beforeend', `<svg class="ring" viewBox="0 0 140 130" preserveAspectRatio="none" aria-hidden="true"><path vector-effect="non-scaling-stroke" d="${RING}"/></svg>`);
    const sync = () => { li.classList.toggle('marked', s.marked); mark.setAttribute('aria-pressed', String(s.marked)); }; mark.onclick = () => { s.marked = !s.marked; sync(); keepRoll(); }; sync(); return li;
  }));
}
/** The look for a photo of the roll, also while a photo outside the roll is on the stage with a light of its own. */
const rollLook = (s: RollShot) => lit(current ? look : relight(look, rollLight), s);
const printShot = (s: RollShot, long: number, out?: HTMLCanvasElement, fine = 17) => { const r = lab(), k = long / Math.max(s.small.width, s.small.height); r.setLook(rollLook(s), cubes, fine); r.setImage(s.small); return r.render(Math.max(1, Math.round(s.small.width * k)), Math.max(1, Math.round(s.small.height * k)), out); };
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
$('rollPick').onclick = $('rollAdd').onclick = () => { joining = null; $('rollFiles').click(); }; pick($<HTMLInputElement>('rollFiles'), (f) => { const lead = joining; joining = null; void loadRoll(f, roll.length > 0, lead); });
let joining: File | null = null; $('rollJoin').onclick = () => { if (reading) return toast('Đang nhập ảnh. Xong rồi hãy bấm lại.'); if (single) void loadRoll([], true, single); }; $('rollWith').onclick = () => { joining = single; $('rollFiles').click(); };
$('rollClear').onclick = () => {
  finishAll(); const old = roll, mine = current, gone = snapRoll(); roll = []; rollRun++; forgetRoll(); rollLight = DARK; dropSteps();
  if (mine) { const all = lit(look, mine), light = lightOf(all); look = relight(all, lightOf(look)); current = null; wholeRoll = false; single = mine.file; enter(light); startDraft(mine.file); syncAll(); refresh(); } // the photo on the stage goes on as a photo of its own
  showRoll(false); toastDo(`Đã bỏ cuộn ${old.length} ảnh. Ảnh gốc trên máy vẫn còn nguyên.`, 'Lấy lại cuộn', () => void returnRoll(gone), 12000); };

// ---------------------------------------------------------------- saving
const box = $<HTMLDialogElement>('saveBox'), size = $<HTMLSelectElement>('size'), format = $<HTMLSelectElement>('format'), quality = $<HTMLSelectElement>('quality'), noPlace = $<HTMLInputElement>('noPlace'), border = $<HTMLInputElement>('border'), noInfo = $<HTMLInputElement>('noInfo'), choiceNow = loadSaveChoice();
void canWebp().then((ok) => { if (!ok) { for (const f of [format, $<HTMLSelectElement>('rollFormat')]) f.querySelector('[value=webp]')!.remove(); if (choiceNow.type === 'webp') choiceNow.type = 'jpeg'; } });
/** Finished size of the renderer's photo with its frame, and the scale that brings its long side to `long` (0: as large as this device allows). */
function outer(r: Renderer, shot: Shot | null, long: number) {
  const m = margins(r.width, r.height, finish, shot), w = r.width + m.l + m.r, h = r.height + m.t + m.b;
  return { w, h, k: Math.min(1, long ? long / Math.max(w, h) : 1, Math.sqrt(maxArea / (w * h))) };
}
/** The photo printed at that size with its frame; null if stopped. */
async function compose(r: Renderer, shot: Shot | null, number: number, long: number, stop?: () => boolean): Promise<HTMLCanvasElement | null> {
  const { k } = outer(r, shot, long), w = Math.max(1, Math.round(r.width * k)), h = Math.max(1, Math.round(r.height * k)), c = await r.renderSlowly(w, h, ROWS, stop); if (!c || !active(finish)) return c;
  const m = margins(w, h, finish, shot), out = el('canvas', { width: w + m.l + m.r, height: h + m.t + m.b }), x = out.getContext('2d'); if (!x) throw new Error(NO_ROOM);
  x.drawImage(c, m.l, m.t); c.width = c.height = 0; x.translate(m.l, m.t); drawFinish(x, w, h, finish, shot, { film: filmName(), number }); return out;
}
/** size: a long side in pixels, or a shape for posting. */
async function posed(r: Renderer, shot: Shot | null, number: number, size: string, stop?: () => boolean, framed = false, x = 0.5, y = 0.5): Promise<HTMLCanvasElement | null> {
  if (!(size in SHAPES)) return compose(r, shot, number, +size, stop);
  const o = outer(r, shot, 0), f = fitShape(o.w, o.h, size as Shape, framed, x, y), c = await compose(r, shot, number, Math.max(f.dw, f.dh), stop); if (!c) return null;
  const out = el('canvas', { width: f.w, height: f.h }), g = out.getContext('2d')!; g.fillStyle = '#fff'; g.fillRect(0, 0, f.w, f.h); g.imageSmoothingQuality = 'high'; g.drawImage(c, f.dx, f.dy, f.dw, f.dh); c.width = c.height = 0; return out;
}
let kind = 'full', shape: Shape = '4:5', posX = 0.5, posY = 0.5, small: HTMLCanvasElement | null = null, waiting: File | null = null;
const kindRow = choice('Kiểu lưu', [['full', 'Ảnh đầy đủ'], ['social', 'Đăng mạng']], () => kind, (v) => { kind = v; syncSave(); }); kindRow.box.classList.add('two'); $('saveKind').append(kindRow.box);
const shapeRow = choice('Tỉ lệ', [['3:4', '3:4'], ['4:5', '4:5'], ['1:1', 'Vuông'], ['9:16', '9:16']], () => shape, (v) => { shape = v as Shape; posX = posY = 0.5; syncSave(); }); shapeRow.box.classList.add('four'); $('shapeRow').append(shapeRow.box);
function syncSave() {
  waiting = null; $('savePhoto').textContent = 'Lưu ảnh'; const o = outer(renderer, photo.shot, 0), post = kind === 'social', f = fitShape(o.w, o.h, shape, border.checked, posX, posY), type = format.value as Format, hasGps = hasPlace(photo.exif), text = post ? `${f.w} × ${f.h}` : (size.selectedOptions[0]?.textContent ?? '').replace(/^.*: /, '');
  $('social').hidden = !post; $('sizeRow').hidden = post; quality.disabled = type === 'png'; /* stays in its place, or the save button would jump */ $('placeRow').hidden = !hasGps || type !== 'jpeg' || noInfo.checked; $('infoRow').hidden = type !== 'jpeg'; $('poseHint').hidden = border.checked;
  $('saveSay').textContent = [{ jpeg: 'JPEG', png: 'PNG', webp: 'WebP' }[type], text, 'sRGB', hasGps && type === 'jpeg' ? (noPlace.checked || noInfo.checked ? 'xóa vị trí chụp' : 'giữ vị trí chụp') : ''].filter(Boolean).join(' · ');
  $('saveHint').textContent = (type === 'jpeg' ? (noInfo.checked ? 'File không kèm thông tin chụp nào.' : 'JPEG giữ tên máy, thông số, ngày chụp và tên tác giả nếu máy có ghi.' + (hasGps ? '' : ' Ảnh này không có vị trí chụp.')) : `${type === 'png' ? 'PNG' : 'WebP'} không giữ thông số chụp.`) + (Math.max(fullW, fullH) > Math.max(renderer.width, renderer.height) && !crop ? ` Ảnh gốc ${fullW} × ${fullH} lớn hơn mức máy này xử lý được nên đã thu nhỏ.` : ''); drawPose();
}
function drawPose() {
  const v = $<HTMLCanvasElement>('socialView'); if (kind !== 'social' || !small) return; const o = outer(renderer, photo.shot, 0), f = fitShape(o.w, o.h, shape, border.checked, posX, posY), k = 420 / Math.max(f.w, f.h); v.width = Math.round(f.w * k); v.height = Math.round(f.h * k);
  const g = v.getContext('2d')!; g.fillStyle = '#fff'; g.fillRect(0, 0, v.width, v.height); g.drawImage(small, f.dx * k, f.dy * k, f.dw * k, f.dh * k); v.style.cursor = border.checked ? 'default' : 'grab';
}
{ const v = $<HTMLCanvasElement>('socialView'); let grab: { id: number; x: number; y: number; px: number; py: number } | null = null; const clamp = (n: number) => Math.max(0, Math.min(1, n));
  /** Room to move, in CSS pixels. */ const room = () => { const o = outer(renderer, photo.shot, 0), f = fitShape(o.w, o.h, shape, false), k = v.clientWidth / f.w; return { x: (f.dw - f.w) * k, y: (f.dh - f.h) * k }; };
  v.addEventListener('pointerdown', (e) => { if (grab || border.checked) return; v.setPointerCapture(e.pointerId); grab = { id: e.pointerId, x: e.clientX, y: e.clientY, px: posX, py: posY }; });
  v.addEventListener('pointermove', (e) => { if (grab?.id !== e.pointerId) return; const r = room(); if (r.x > 1) posX = clamp(grab.px - (e.clientX - grab.x) / r.x); if (r.y > 1) posY = clamp(grab.py - (e.clientY - grab.y) / r.y); waiting = null; drawPose(); });
  for (const t of ['pointerup', 'pointercancel'] as const) v.addEventListener(t, () => { grab = null; });
  v.addEventListener('keydown', (e) => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (d) { e.preventDefault(); posX = clamp(posX + d[0] * 0.05); posY = clamp(posY + d[1] * 0.05); waiting = null; drawPose(); } }); }
$('save').onclick = async () => {
  finishAll(); showOriginal(false); if (roll.length && (!$('roll').hidden || roll.includes(current!))) return askRoll();
  const o = outer(renderer, photo.shot, 0), long = Math.round(Math.max(o.w, o.h) * o.k);
  size.replaceChildren(...[long, 4096, 2048, 1080].filter((v, i) => !i || v < long).map((v, i) => el('option', { value: String(i ? v : 0), textContent: `${i ? '' : 'Lớn nhất: '}${Math.round((o.w * o.k * v) / long)} × ${Math.round((o.h * o.k * v) / long)}` })));
  format.value = choiceNow.type; quality.value = String(choiceNow.quality); noPlace.checked = choiceNow.noPlace; noInfo.checked = choiceNow.noInfo; posX = posY = 0.5; small = null; renderer.setLook(lit(look, current), cubes, 33); syncSave(); box.showModal(); small = await compose(renderer, photo.shot, frameNo, 700).catch(() => null); drawPose();
};
for (const e of [size, format, quality, noPlace, noInfo, border]) e.addEventListener('change', () => { Object.assign(choiceNow, { type: format.value, quality: +quality.value, noPlace: noPlace.checked, noInfo: noInfo.checked }); storeSaveChoice(choiceNow); syncSave(); });
$('closeSave').onclick = () => box.close(); box.onclick = (e) => { if (e.target === box) box.close(); }; box.addEventListener('close', () => { if (small) small.width = small.height = 0; small = null; waiting = null; });
async function working(id: string, job: () => Promise<string | false>) {
  const b = $<HTMLButtonElement>(id), t = b.textContent; b.disabled = true; b.textContent = 'Đang tạo file…'; let next = t; await new Promise((r) => setTimeout(r, 30));
  try { const n = await job(); if (n) { box.close(); toast(`Đã lưu ${n}.`); } } catch (e) { if (e instanceof TapAgain) { waiting = e.file; next = 'Chia sẻ ảnh'; toast('Ảnh đã xong. Bấm Chia sẻ ảnh để lưu vào máy.'); } else { box.close(); toast(message(e), 9000); } } finally { b.disabled = false; b.textContent = next; }
}
$('savePhoto').onclick = () => working('savePhoto', async () => {
  if (waiting) return shareFile(waiting); const { name, exif, shot } = photo, number = frameNo, film = look.film; const type = format.value as Format; renderer.setLook(lit(look, current), cubes, 33);
  const c = await posed(renderer, shot, number, kind === 'social' ? shape : size.value, () => !box.open, border.checked, posX, posY); if (!c) return false;
  return saveFile(await encode(c, type, +quality.value, noInfo.checked ? null : exif, !noPlace.checked), `${name}-${fileTag(film)}.${EXT[type]}`);
});

$<HTMLDetailsElement>('saveMore').ontoggle = () => { if ($<HTMLDetailsElement>('saveMore').open) $('saveMore').scrollIntoView({ block: 'start' }); };

// The whole roll: each photo is opened, printed and saved in turn, so memory holds one at a time.
const saveRoll = $<HTMLButtonElement>('saveRoll'), saveSheet = $<HTMLButtonElement>('saveSheet'), rollOptions = $<HTMLFieldSetElement>('rollOptions'); let rollJob = 0, printing = 0, share: File[] = [];
/** Starts with the photo being looked at; from the contact sheet, with the circled ones, or all if none is circled. */
function askRoll() {
  const marked = roll.filter((s) => s.marked), viewing = $('roll').hidden; picks.clear();
  $('picks').replaceChildren(...roll.map((s, i) => {
    const b = el('button', { title: s.file.name, onclick: () => { b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')); repick(); } }, el('canvas'), el('b', { textContent: String(i + 1) }));
    b.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 5 5 9-10"/></svg>'); b.setAttribute('aria-label', `Ảnh ${i + 1}, ${s.file.name}`); picks.set(s, b); return el('li', {}, b);
  }));
  $<HTMLSelectElement>('rollFormat').value = choiceNow.type; $<HTMLInputElement>('rollPlace').checked = choiceNow.noPlace; $<HTMLInputElement>('rollInfo').checked = choiceNow.noInfo; failed = [];
  $('pickOpen').hidden = !viewing; $('pickMarked').hidden = !marked.length; $('pickMarked').textContent = `Đã khoanh (${marked.length})`; $('pickAll').textContent = `Cả cuộn (${roll.length})`;
  pickOnly((s) => (viewing ? s === current : !marked.length || s.marked)); rollBox.showModal(); printRoll();
  if (viewing) picks.get(current!)?.scrollIntoView({ block: 'nearest' });
}
const pickOnly = (want: (s: RollShot) => boolean) => { for (const [s, b] of picks) b.setAttribute('aria-pressed', String(want(s))); repick(); };
$('pickOpen').onclick = () => pickOnly((s) => s === current); $('pickMarked').onclick = () => pickOnly((s) => s.marked); $('pickAll').onclick = () => pickOnly(() => true); $('pickNone').onclick = () => pickOnly(() => false);
const chosen = () => roll.map((s, i) => ({ s, i })).filter(({ s }) => picks.get(s)?.getAttribute('aria-pressed') === 'true');
function rollReady() { const n = chosen().length; saveRoll.textContent = share.length ? `Chia sẻ ${share.length} ảnh` : n ? `Lưu ${n} ảnh` : 'Chưa chọn ảnh'; saveRoll.disabled = !n && !share.length; rollOptions.disabled = false; $('closeRoll').textContent = 'Đóng'; }
const repick = () => { share = []; rest = []; rollReady(); };
$('rollSize').onchange = $('rollFormat').onchange = $('rollPlace').onchange = $('rollInfo').onchange = () => { Object.assign(choiceNow, { type: $<HTMLSelectElement>('rollFormat').value, noPlace: $<HTMLInputElement>('rollPlace').checked, noInfo: $<HTMLInputElement>('rollInfo').checked }); storeSaveChoice(choiceNow); repick(); };
const stopRoll = () => { rollJob++; rollBox.close(); }; $('closeRoll').onclick = stopRoll; rollBox.addEventListener('cancel', () => { rollJob++; });
const LOT = 10, LOT_BYTES = 150e6; type Picked = { s: RollShot; i: number }; let rest: Picked[] = [], failed: RollShot[] = [];
saveRoll.onclick = async () => {
  if (!share.length) return printAndSave(chosen());
  const files = share; try { await navigator.share({ files }); } catch (e) { const n = (e as Error).name; if (n === 'NotAllowedError') toast('Hãy bấm Chia sẻ thêm một lần nữa.'); else if (n !== 'AbortError') toast('Máy không nhận từng này ảnh một lúc. Hãy chọn cỡ nhỏ hơn hoặc khoanh ít tấm hơn.', 9000); return; }
  share = []; if (rest.length) { toast(`Đã chia sẻ ${files.length} ảnh, còn ${rest.length} ảnh.`); return printAndSave(rest); } toast(`Đã chia sẻ ${files.length} ảnh.`); endRoll();
};
/** Close, or stay open on the photos that failed. */
function endRoll() { if (!failed.length) return rollBox.close(); const bad = failed; failed = []; pickOnly((s) => bad.includes(s)); saveRoll.textContent = `Thử lại ${bad.length} ảnh lỗi`; }
async function printAndSave(todo: Picked[]) {
  const job = ++rollJob, size = $<HTMLSelectElement>('rollSize').value, type = $<HTMLSelectElement>('rollFormat').value as Format, bad: RollShot[] = [], files: File[] = [], total = todo.length, stopped = () => job !== rollJob; let done = 0, bytes = 0, declined = false; rest = [];
  rollRun++; printing++; saveRoll.disabled = rollOptions.disabled = true; $('closeRoll').textContent = 'Dừng';
  const together = total > 1 && iOS && !window.claude?.use && !!navigator.canShare; // iPhone: a share sheet for up to ten at a time, so they fit in memory
  for (const [n, { s, i }] of todo.entries()) {
    saveRoll.textContent = `Đang in ảnh ${n + 1}/${total}…`; await new Promise((r) => setTimeout(r, 30)); if (stopped()) break;
    try {
      const make = async () => {
        const { bitmap, exif, shot, name } = await openPhoto(s.file), img = cut(await fitDevice(bitmap), s.crop); if (stopped()) { if ('close' in img) img.close(); return null; } const r = press(); r.setLook(rollLook(s), cubes, 33); r.setImage(img); if ('close' in img) img.close(); else img.width = img.height = 0;
        const c = await posed(r, shot, i + 1, size, stopped); return c && { blob: await encode(c, type, choiceNow.quality, choiceNow.noInfo ? null : exif, !$<HTMLInputElement>('rollPlace').checked), name };
      };
      const got = await make().catch((e) => { if (printer?.lost) return make(); throw e; }); if (!got || stopped()) break; // graphics taken away in the middle: once more with a new renderer
      const { blob, name } = got, file = `${String(i + 1).padStart(2, '0')}-${name}-${fileTag(look.film)}${size === '0' ? '' : '-' + size.replace(':', 'x')}.${EXT[type]}`;
      if (together) { files.push(new File([blob], file, { type: blob.type })); bytes += blob.size; } else { if (!(await saveFile(blob, file))) { declined = true; break; } await new Promise((r) => setTimeout(r, 250)); }
      done++; if (together && (files.length >= LOT || bytes > LOT_BYTES)) { rest = todo.slice(n + 1); break; }
    } catch (e) { if (e instanceof TapAgain) { files.push(e.file); rest = todo.slice(n + 1); break; } console.error(e); bad.push(s); }
  }
  if (!--printing) printer?.clear(); printRoll(); failed = [...failed.filter((s) => !todo.some((q) => q.s === s)), ...bad]; const why = bad.length ? ` Không lưu được: ${bad.map((s) => s.file.name).join(', ')}.` : '';
  if (stopped()) return toast(together ? 'Đã dừng.' : `Đã dừng sau ${done} ảnh.`);
  if (declined && !done) return rollReady(); // the person closed the share sheet: leave the choice as it was
  if (files.length) { if (navigator.canShare({ files })) { share = files; rollReady(); if (total === 1) toast('Ảnh đã xong. Bấm Chia sẻ để lưu vào máy.'); if (why) toast(why.trim(), 9000); } else { rollReady(); toast('Máy không nhận từng này ảnh một lúc. Hãy chọn cỡ nhỏ hơn hoặc khoanh ít tấm hơn.', 9000); } return; }
  toast(`Đã lưu ${done}/${total} ảnh.` + why, why ? 12000 : 4500); rollReady(); endRoll();
}
saveSheet.onclick = async () => {
  const t = saveSheet.textContent; saveSheet.disabled = true; saveSheet.textContent = 'Đang tạo file…'; await new Promise((r) => setTimeout(r, 30)); rollRun++;
  try {
    const days = (choiceNow.noInfo ? [] : roll).map((s) => s.shot?.taken.slice(0, 10)).filter(Boolean).sort() as string[], vn = (d: string) => d.split('-').reverse().join('.'), a = days[0], z = days.at(-1);
    const when = a && z ? (a === z ? vn(a) : `${vn(a)} – ${vn(z)}`) : '', c = contactSheet(roll.map((s) => ({ canvas: printShot(s, 504, undefined, 33), marked: s.marked })), filmName(), [`${roll.length} ảnh`, when].filter(Boolean).join(' · '));
    const n = await saveFile(await encode(c, 'jpeg', 95, null), `contact-sheet-${fileTag(look.film)}.jpg`); if (n) { rollBox.close(); toast(`Đã lưu ${n}.`); }
  } catch (e) { if (e instanceof TapAgain) { share = [e.file]; rest = []; rollReady(); toast('Tờ ảnh cả cuộn đã xong. Bấm Chia sẻ để lưu vào máy.'); } else toast(message(e), 9000); } finally { saveSheet.disabled = false; saveSheet.textContent = t; printRoll(); }
};

document.addEventListener('keydown', (e) => {
  if (picking) { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (d) { e.preventDefault(); picking.x = Math.max(0, Math.min(1, picking.x + d[0] * 0.01)); picking.y = Math.max(0, Math.min(1, picking.y + d[1] * 0.01)); placeLoupe(); } else if (e.key === 'Enter' && !(e.target as Element).matches('button')) { e.preventDefault(); tryPick(); endPick(true); } else if (e.key === 'Escape') { e.preventDefault(); endPick(false); } return; }
  if (e.key === 'Escape' && focus) return endFocus(false);
  if (document.querySelector('dialog[open]') || (e.target as Element).matches('input[type=text],input[type=search],input[type=date]')) return;
  const k = e.key.toLowerCase(), mod = e.ctrlKey || e.metaKey, words = String(getSelection() ?? '');
  if (mod && k === 'z') { e.preventDefault(); (e.shiftKey ? redo : undo)(); } else if (mod && k === 'y') { e.preventDefault(); redo(); }
  else if (mod && k === 'o') { e.preventDefault(); $('file').click(); } else if (mod && k === 's') { e.preventDefault(); $('save').click(); }
  else if (e.key === 'Escape' && !split.hidden) $('compare').click(); else if (mod && k === 'c' && !words) copyLook(); else if (!mod && k === 'l' && !(e.target as Element).matches('select') && innerWidth >= 1280) toast(document.body.classList.toggle('wideStage') ? 'Đã ẩn cột look. Bấm phím L lần nữa để hiện lại.' : 'Đã hiện lại cột look.');
  else if ((e.key === 'PageUp' || e.key === 'PageDown') && roll.length && $('roll').hidden) { e.preventDefault(); void stepRoll(e.key === 'PageUp' ? -1 : 1); }
  else if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !(e.target as Element).matches('input,select,[role=radio],#split,#curve,#wheel')) {
    const d = e.key === 'ArrowLeft' ? -1 : 1, strip = (e.target as Element).closest('#strip'); // on the row of looks: the next look; anywhere else: the next photo of the roll
    if (!strip && current && $('roll').hidden) { e.preventDefault(); return void stepRoll(d); } if (!strip && (e.target as Element).matches('button,a')) return;
    e.preventDefault(); const ids = kids($('strip')).filter((c) => !c.hidden).map((c) => (c.firstElementChild as HTMLElement).dataset.id!), i = ids.indexOf(picked || look.film) + d; if (ids[i]) { chooseFilm(ids[i]); if (strip) frames.get(ids[i])?.focus(); }
  }
});

document.body.dataset.mode = mode; if (mode === 'look' && styleByKey(look.film) && !FIRST_PICKS.includes(look.film)) shelves.look = styleByKey(look.film)!.group;
drawMine(); syncAll(); syncHistory(); showTab('look'); $('fileName').textContent = 'Ảnh mẫu'; void show(samplePhoto()).then(() => { $('hello').hidden = !$('again').hidden || !!single || !!current; });
