/** Cropping, straightening, quarter turns and mirroring. Everything is worked out before the film, so frames and grain fit the cut picture. */

/**
 * The photo is turned by quarter turns (clockwise), then mirrored; W and H below are its size after that.
 * x, y: centre of the crop, w, h: its size, all as parts of W and H. angle: degrees the photo is rotated clockwise under the crop.
 */
export interface Crop { turn: number; flip: boolean; angle: number; x: number; y: number; w: number; h: number }
export const wholePhoto = (): Crop => ({ turn: 0, flip: false, angle: 0, x: 0.5, y: 0.5, w: 1, h: 1 });
export const isWhole = (c: Crop) => !c.turn && !c.flip && !c.angle && c.w > 1 - 1e-6 && c.h > 1 - 1e-6;
export const turnedSize = (c: Crop, w: number, h: number): [number, number] => (c.turn % 2 ? [h, w] : [w, h]);

const rad = (c: Crop) => (c.angle * Math.PI) / 180;
/** How far the crop may grow around its centre before a corner leaves the photo (1: it just fits). */
function room(c: Crop, W: number, H: number) {
  const s = Math.abs(Math.sin(rad(c))), k = Math.cos(rad(c)), w = c.w * W, h = c.h * H;
  return Math.min((2 * Math.min(c.x, 1 - c.x) * W) / (w * k + h * s), (2 * Math.min(c.y, 1 - c.y) * H) / (w * s + h * k));
}
/** Shrink the crop around its centre until no empty corner shows. */
export function fitCrop(c: Crop, W: number, H: number): Crop { const k = Math.min(1, room(c, W, H)); return { ...c, w: c.w * k, h: c.h * k }; }
/** Same centre and area, new shape (width / height in pixels). */
export function shapeCrop(c: Crop, ratio: number, W: number, H: number): Crop { const w = Math.sqrt(c.w * W * c.h * H * ratio); return { ...c, w: w / W, h: w / ratio / H }; }
export const swapCrop = (c: Crop, W: number, H: number): Crop => ({ ...c, w: (c.h * H) / W, h: (c.w * W) / H });
/** A quarter turn clockwise, as seen on screen. */
export const turnCrop = (c: Crop): Crop => ({ ...c, turn: (c.turn + (c.flip ? 3 : 1)) % 4, x: 1 - c.y, y: c.x, w: c.h, h: c.w });
export const flipCrop = (c: Crop): Crop => ({ ...c, flip: !c.flip, angle: c.angle ? -c.angle : 0, x: 1 - c.x });

/** Move the crop's centre by dx, dy pixels along the screen's axes. */
function shift(c: Crop, dx: number, dy: number, W: number, H: number): Crop { const a = rad(c), s = Math.sin(a), k = Math.cos(a); return { ...c, x: c.x + (dx * k + dy * s) / W, y: c.y + (dy * k - dx * s) / H }; }
/** The furthest step from 0 to 1 that keeps the crop inside the photo. Valid crops form a convex set, so halving finds it. */
function furthest(step: (t: number) => Crop, W: number, H: number): Crop {
  const ok = (c: Crop) => c.x > 0 && c.x < 1 && c.y > 0 && c.y < 1 && room(c, W, H) >= 1 - 1e-9; if (ok(step(1))) return step(1);
  let a = 0, b = 1; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (ok(step(m))) a = m; else b = m; } return step(a);
}
/** Drag a handle (hx, hy: -1, 0 or 1 for left/top, none, right/bottom; 0, 0 moves the crop) by dx, dy photo pixels. ratio 0: any shape. */
export function dragCrop(c: Crop, hx: number, hy: number, dx: number, dy: number, ratio: number, W: number, H: number): Crop {
  if (!hx && !hy) { const a = furthest((t) => shift(c, dx * t, 0, W, H), W, H); return furthest((t) => shift(a, 0, dy * t, W, H), W, H); }
  const w = c.w * W, h = c.h * H, least = 0.06 * Math.min(W, H);
  const grow = (from: Crop, gw: number, gh: number) => furthest((t) => ({ ...shift(from, (hx * gw * t) / 2, (hy * gh * t) / 2, W, H), w: from.w + (gw * t) / W, h: from.h + (gh * t) / H }), W, H);
  if (ratio) { const sx = hx ? 1 + (hx * dx) / w : 0, sy = hy ? 1 + (hy * dy) / h : 0, s = Math.max(sx, sy, Math.min(1, least / Math.min(w, h))); return grow(c, w * (s - 1), h * (s - 1)); }
  const a = hx ? grow(c, Math.max(w + hx * dx, Math.min(w, least)) - w, 0) : c; return hy ? grow(a, 0, Math.max(h + hy * dy, Math.min(h, least)) - h) : a;
}

/** Size of the cut picture. A rotated one loses a pixel all round, where the edge of the photo is blended with nothing. */
export function cropSize(c: Crop, W: number, H: number): [number, number] { const n = (v: number) => Math.max(1, c.angle ? Math.floor(v) - 2 : Math.round(v)); return [n(c.w * W), n(c.h * H)]; }
type Picture = ImageBitmap | HTMLCanvasElement;
/** Draw the turned and mirrored photo with its corner at (0,0), W x H large. */
export function drawTurned(x: CanvasRenderingContext2D, img: Picture, c: Crop, W: number, H: number) {
  x.save(); if (c.flip) x.transform(-1, 0, 0, 1, W, 0);
  if (c.turn === 1) x.transform(0, 1, -1, 0, W, 0); else if (c.turn === 2) x.transform(-1, 0, 0, -1, W, H); else if (c.turn === 3) x.transform(0, -1, 1, 0, 0, H);
  const [w, h] = turnedSize(c, W, H); x.drawImage(img, 0, 0, w, h); x.restore();
}
/** The cut picture. Without straightening every pixel is copied as it is. */
export function cutPhoto(img: Picture, c: Crop): HTMLCanvasElement {
  const [W, H] = turnedSize(c, img.width, img.height), [w, h] = cropSize(c, W, H), out = document.createElement('canvas'); out.width = w; out.height = h;
  const x = out.getContext('2d'); if (!x) throw new Error('Không đủ bộ nhớ để cắt ảnh này.');
  if (c.angle) { x.imageSmoothingQuality = 'high'; x.translate(w / 2, h / 2); x.rotate(rad(c)); x.translate(-c.x * W, -c.y * H); }
  else { x.imageSmoothingEnabled = false; const at = (mid: number, n: number, all: number) => Math.max(0, Math.min(all - n, Math.round(mid * all - n / 2))); x.translate(-at(c.x, w, W), -at(c.y, h, H)); }
  drawTurned(x, img, c, W, H); return out;
}
