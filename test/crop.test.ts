import test from 'node:test'; import assert from 'node:assert/strict';
import { cropSize, dragCrop, fitCrop, flipCrop, isWhole, shapeCrop, swapCrop, turnCrop, wholePhoto, type Crop } from '../src/engine/crop.ts';
/** How far outside the photo the worst corner lies, in pixels. */
const outside = (c: Crop, W: number, H: number) => { const a = (-c.angle * Math.PI) / 180; let bad = 0; for (const i of [-1, 1]) for (const j of [-1, 1]) { const u = (i * c.w * W) / 2, v = (j * c.h * H) / 2, x = c.x * W + u * Math.cos(a) - v * Math.sin(a), y = c.y * H + u * Math.sin(a) + v * Math.cos(a); bad = Math.max(bad, -x, x - W, -y, y - H); } return bad; };
test('straightening never shows an empty corner and wastes no room', () => {
  for (const angle of [-20, -7.3, 0.1, 12, 20]) { const c = fitCrop({ ...wholePhoto(), angle }, 6000, 4000); assert.ok(Math.abs(outside(c, 6000, 4000)) < 1e-6); assert.ok(Math.abs((c.w * 6000) / (c.h * 4000) - 1.5) < 1e-9); }
});
test('random dragging stays inside, keeps the shape and the opposite side', () => {
  let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let n = 0; n < 4000; n++) {
    const W = 600, H = 400, ratio = n % 2 ? 0.5 + r() * 1.5 : 0; let c: Crop = { ...wholePhoto(), angle: r() * 40 - 20, x: 0.2 + r() * 0.6, y: 0.2 + r() * 0.6, w: 0.1 + r(), h: 0.1 + r() }; c = fitCrop(ratio ? shapeCrop(c, ratio, W, H) : c, W, H);
    const hx = Math.floor(r() * 3) - 1, hy = Math.floor(r() * 3) - 1, d = dragCrop(c, hx, hy, r() * 800 - 400, r() * 800 - 400, ratio, W, H); assert.ok(outside(d, W, H) < 1e-4, JSON.stringify([c, d, hx, hy])); assert.ok(d.w > 0 && d.h > 0);
    if (ratio) assert.ok(Math.abs((d.w * W) / (d.h * H) / ratio - 1) < 1e-6); if (!hx && !hy) assert.ok(Math.abs(d.w - c.w) < 1e-12);
    if (hx && (hy || !ratio)) { const a = (c.angle * Math.PI) / 180, side = (q: Crop) => q.x * W * Math.cos(a) - q.y * H * Math.sin(a) - (hx * q.w * W) / 2; assert.ok(Math.abs(side(c) - side(d)) < 1e-6, 'opposite side moved'); }
  }
});
test('turns and mirrors undo themselves', () => {
  const c: Crop = { turn: 1, flip: true, angle: 5, x: 0.3, y: 0.6, w: 0.2, h: 0.4 }, near = (a: Crop, b: Crop) => { for (const k of ['turn', 'angle', 'x', 'y', 'w', 'h'] as const) assert.ok(Math.abs(a[k] - b[k]) < 1e-12, k); assert.equal(a.flip, b.flip); };
  near(turnCrop(turnCrop(turnCrop(turnCrop(c)))), c); near(flipCrop(flipCrop(c)), c); near(swapCrop(swapCrop(c, 600, 400), 600, 400), c);
  assert.ok(isWhole(wholePhoto()) && !isWhole(flipCrop(wholePhoto())) && !isWhole(turnCrop(wholePhoto()))); assert.deepEqual(cropSize(wholePhoto(), 5568, 3712), [5568, 3712]);
});
