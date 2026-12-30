// Drives the built page in Edge or Chrome. Independent pages, so the tests run side by side.
import test, { after, before } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
import { chromium, type Browser, type Page } from 'playwright-core'; import { PNG } from 'pngjs';
import { choose, fullFn, neutral, type Look } from '../src/engine/look.ts'; import { deltaE2000, srgbToLab, type RGB } from '../src/engine/color.ts'; import { parseCube, sample } from '../src/engine/lut.ts'; import { readExif, readShot } from '../src/engine/files.ts'; import { z50 } from './exif.ts';

const url = pathToFileURL(path.resolve(process.env.PAGE ?? 'film-look-lab.html')).href; let b: Browser;
before(async () => { for (const channel of ['msedge', 'chrome']) try { b = await chromium.launch({ channel, args: ['--enable-unsafe-swiftshader'] }); return; } catch { /* next */ } throw new Error('Cần Edge hoặc Chrome'); });
after(() => b?.close());
const SLOW = Number(process.env.SLOW ?? 120000); // without a graphics card a 20 MP save alone takes half a minute
async function page() { const c = await b.newContext({ viewport: { width: 1200, height: 800 }, acceptDownloads: true }); c.setDefaultTimeout(SLOW); const p = await c.newPage(), errs: string[] = []; p.on('pageerror', (e) => errs.push(e.message)); await p.goto(url); return { p, errs, done: async () => { assert.deepEqual(errs, []); await c.close(); } }; }
const open = async (p: Page, name: string, buffer: Buffer, says: RegExp) => { await p.locator('#file').setInputFiles({ name, mimeType: '', buffer }); await p.waitForFunction((r) => new RegExp(r).test(document.querySelector('#toast')!.textContent!), says.source); };
const set = (p: Page, o: Record<string, number>) => p.evaluate((o) => { for (const [k, v] of Object.entries(o)) { const i = document.getElementById(k) as HTMLInputElement; i.value = String(v); i.dispatchEvent(new Event('input')); i.dispatchEvent(new Event('change')); } }, o);
/** Choose a look or film wherever it is: the shelves have their own tests. */
const film = (p: Page, title: string) => p.locator(`.frame[title="${title}"]`).evaluate((e) => (e as HTMLElement).click());
const press = (p: Page, id: string) => p.locator('#' + id).evaluate((e) => (e as HTMLElement).click());
async function save(p: Page, button: string, format = 'png') { if (button === '#savePhoto') { await p.locator('#save').click(); assert.equal(await p.locator('dialog[open] button', { hasText: /cube|json/ }).count(), 0); if (!(await p.locator('#format').isVisible())) await p.locator('#saveMore summary').click(); await p.locator('#format').selectOption(format); if (format === 'jpeg') await p.locator('#quality').selectOption('95'); } const d = p.waitForEvent('download'); if (button === '#savePhoto') await p.locator(button).click(); else await press(p, button.slice(1)); const f = await d; return { name: f.suggestedFilename(), data: fs.readFileSync((await f.path())!) }; }
const png = (w: number, h: number, f: (x: number, y: number) => number[]) => { const i = new PNG({ width: w, height: h }); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = f(x, y), o = (y * w + x) * 4; i.data[o] = c[0]; i.data[o + 1] = c[1]; i.data[o + 2] = c[2]; i.data[o + 3] = 255; } return PNG.sync.write(i); };
const chart = png(512, 128, (x, y) => { const k = (y >> 3) * 64 + (x >> 3); return [(k * 37) % 256, (k * 91 + 40) % 256, (k * 151 + 90) % 256]; });
// SHARD=2/4 runs the second quarter: without a graphics card the pages are slow, so the pipeline spreads them over machines.
const [part, parts] = (process.env.SHARD ?? '1/1').split('/').map(Number), jobs: [string, () => Promise<void>][] = [], job = (name: string, fn: () => Promise<void>) => { jobs.push([name, fn]); };
const opts = { concurrency: 4, timeout: 600000 };

  job('no film, no sliders: saved pixels equal the photo', async () => {
    const { p, done } = await page(); await open(p, 'chart.png', chart, /Đã mở/); await film(p, 'Gốc');
    const a = PNG.sync.read(chart).data, f = await save(p, '#savePhoto'), o = PNG.sync.read(f.data).data; assert.equal(f.name, 'chart-look.png');
    let worst = 0; for (let i = 0; i < a.length; i++) worst = Math.max(worst, Math.abs(a[i] - o[i])); assert.ok(worst <= 1, 'worst ' + worst); await done();
  });
  (['Fuji Velvia 50', 'Kodak Gold 200', 'Kodak Tri-X 400'] as const).forEach((name, n) => job('saved photo and .cube match the colour maths: ' + name, async () => {
    const { p, done } = await page(); await open(p, 'chart.png', chart, /Đã mở/); await film(p, name);
    const s = { contrast: 25, exposure: [60, -50, 0][n], temp: 20, saturation: [15, 0, 0][n], fade: 20 }; await set(p, { ...s, grain: 0, halation: 0 });
    const l: Look = { ...choose(neutral(), name.toLowerCase().replaceAll(' ', '-')), ...s, grain: 0, halation: 0 }, fn = fullFn(l), a = PNG.sync.read(chart).data, o = PNG.sync.read((await save(p, '#savePhoto')).data).data;
    const cube = parseCube(String((await save(p, '#saveCube')).data)); let sum = 0, cs = 0, k = 0, worst = 0;
    for (let y = 4; y < 128; y += 8) for (let x = 4; x < 512; x += 8) { const i = (y * 512 + x) * 4, c = [a[i] / 255, a[i + 1] / 255, a[i + 2] / 255] as RGB, want = srgbToLab(fn(c)), d = deltaE2000(want, srgbToLab([o[i] / 255, o[i + 1] / 255, o[i + 2] / 255])); sum += d; worst = Math.max(worst, d); cs += deltaE2000(want, srgbToLab(sample(cube, c))); k++; }
    console.log(`${name}: photo dE mean ${(sum / k).toFixed(3)} max ${worst.toFixed(2)}; cube dE mean ${(cs / k).toFixed(3)}`); assert.ok(sum / k < 0.5 && worst < 3 && cs / k < 0.6); await done();
  }));
  job('JPEG at Z50II size keeps EXIF, orientation reset, grain present', async () => {
    const { p, done } = await page(), tiff = Buffer.alloc(26); tiff.write('II'); tiff.writeUInt16LE(42, 2); tiff.writeUInt32LE(8, 4); tiff.writeUInt16LE(1, 8); tiff.writeUInt16LE(0x112, 10); tiff.writeUInt16LE(3, 12); tiff.writeUInt32LE(1, 14); tiff.writeUInt16LE(6, 18);
    const raw = Buffer.from(await p.evaluate(() => { const c = document.createElement('canvas'); c.width = 5568; c.height = 3712; const x = c.getContext('2d')!; x.fillStyle = '#808080'; x.fillRect(0, 0, 5568, 3712); return c.toDataURL('image/jpeg', 0.9).split(',')[1]; }), 'base64');
    const jpg = Buffer.concat([raw.subarray(0, 2), Buffer.from([0xff, 0xe1, 0, 34]), Buffer.from('Exif\0\0'), tiff, raw.subarray(2)]); await open(p, 'DSC_0001.JPG', jpg, /Đã mở/); await film(p, 'Kodak Portra 400');
    const t0 = Date.now(), f = await save(p, '#savePhoto', 'jpeg'); console.log(`20.7 MP save: ${Date.now() - t0} ms, ${(f.data.length / 1e6).toFixed(1)} MB`); assert.equal(f.name, 'DSC_0001-kodak-portra-400.jpg');
    const e = readExif(f.data)!; assert.ok(e); assert.equal(Buffer.from(e).readUInt16LE(28), 1);
    const r = await p.evaluate(async (b64) => { const i = await createImageBitmap(new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))])), c = document.createElement('canvas'); c.width = c.height = 200; const x = c.getContext('2d')!; x.drawImage(i, 1000, 1000, 200, 200, 0, 0, 200, 200); const d = x.getImageData(0, 0, 200, 200).data; let s = 0, q = 0; for (let k = 0; k < d.length; k += 4) { s += d[k + 1]; q += d[k + 1] ** 2; } const n = d.length / 4; return { w: i.width, h: i.height, sd: Math.sqrt(q / n - (s / n) ** 2) }; }, f.data.toString('base64'));
    console.log('size and grain s.d.', r); assert.deepEqual([r.w, r.h], [3712, 5568]); assert.ok(r.sd > 1.5 && r.sd < 14); await done();
  });
  job('halation: red ring around a light, dark areas far away untouched', async () => {
    const { p, done } = await page(); await open(p, 'light.png', png(600, 400, (x, y) => (Math.hypot(x - 300, y - 200) < 25 ? [255, 255, 255] : [20, 20, 20])), /Đã mở/); await film(p, 'Gốc'); await set(p, { halation: 70 });
    const o = PNG.sync.read((await save(p, '#savePhoto')).data), at = (x: number) => [...o.data.subarray((200 * 600 + x) * 4, (200 * 600 + x) * 4 + 3)], ring = at(330), far = at(20);
    console.log('halation ring', ring, 'far', far); assert.ok(ring[0] > ring[1] + 15 && ring[1] >= ring[2]); assert.ok(Math.max(...far) <= 22); await done();
  });
  job('undo, redo, reload, keyboard, zoom, compare', async () => {
    const { p, done } = await page(), v = () => p.locator('#contrast').inputValue(), chosen = () => p.locator('.frame[aria-pressed=true]').getAttribute('title');
    await set(p, { contrast: 40 }); await p.keyboard.press('Control+z'); assert.equal(await v(), '0'); await p.keyboard.press('Control+y'); assert.equal(await v(), '40');
    await p.locator('#mode [data-id=film]').click(); await film(p, 'Fuji Velvia 50'); await p.locator('#stage').click(); await p.keyboard.press('ArrowRight'); assert.notEqual(await chosen(), 'Fuji Velvia 50'); await p.keyboard.press('ArrowLeft'); assert.equal(await chosen(), 'Fuji Velvia 50');
    await p.reload(); assert.equal(await v(), '40'); assert.equal(await chosen(), 'Fuji Velvia 50');
    await p.waitForTimeout(600); const shot = async () => (await p.locator('#view').screenshot()).toString('base64'); const edited = await shot();
    await p.locator('#hold').hover(); await p.mouse.down(); await p.waitForTimeout(450); assert.notEqual(await shot(), edited); await p.mouse.up(); await p.waitForTimeout(80); assert.equal(await shot(), edited);
    await p.locator('#hold').click(); await p.waitForTimeout(80); assert.equal(await p.locator('#hold').getAttribute('aria-pressed'), 'true'); assert.notEqual(await shot(), edited); await p.locator('#hold').click(); await p.waitForTimeout(80); assert.equal(await shot(), edited); // a short press stays on
    await p.locator('#compare').click(); assert.ok(await p.locator('#split').isVisible()); assert.notEqual(await shot(), edited); await p.locator('#compare').click();
    await p.locator('#actual').click(); assert.equal(await p.locator('#actual').getAttribute('aria-pressed'), 'true'); const z = await shot(); await p.mouse.move(400, 300); await p.mouse.down(); await p.mouse.move(300, 260, { steps: 4 }); await p.mouse.up(); await p.waitForTimeout(80); assert.notEqual(await shot(), z);
    await p.locator('#fit').click(); await p.waitForTimeout(80); assert.equal(await shot(), edited); await done();
  });
  job('own LUT: import, survives reload, travels inside a saved look', async () => {
    const { p, done } = await page(); let cube = 'TITLE "Dao mau"\nLUT_3D_SIZE 2\n'; for (let i = 0; i < 8; i++) cube += `${1 - (i & 1)} ${1 - ((i >> 1) & 1)} ${1 - (i >> 2)}\n`;
    await p.locator('#lookFile').setInputFiles({ name: 'x.cube', mimeType: '', buffer: Buffer.from(cube) }); await p.waitForFunction(() => /Đã nhập LUT "Dao mau"/.test(document.querySelector('#toast')!.textContent!));
    await p.reload(); assert.equal(await p.locator('.frame[aria-pressed=true]').getAttribute('title'), 'Dao mau'); await set(p, { grain: 0 }); await open(p, 'chart.png', chart, /Đã mở/);
    const a = PNG.sync.read(chart).data, o = PNG.sync.read((await save(p, '#savePhoto')).data).data; for (let i = 0; i < a.length; i += 4001) if (i % 4 < 3) assert.ok(Math.abs(255 - a[i] - o[i]) <= 1);
    const look = (await save(p, '#saveLook')).data, q = await page(); await q.p.locator('#lookFile').setInputFiles({ name: 'l.json', mimeType: '', buffer: look }); await q.p.waitForFunction(() => /Đã nhập look\.$/.test(document.querySelector('#toast')!.textContent!)); assert.equal(await q.p.locator('.frame[aria-pressed=true]').getAttribute('title'), 'Dao mau'); await q.done(); await done();
  });
  job('save, apply and delete a named look; bad files explain themselves', async () => {
    const { p, done } = await page(); await set(p, { temp: 33 }); await p.locator('#panel section:has(#lookName) .fold').click(); await p.locator('#lookName').fill('<b>Hoi An</b>'); await p.locator('#lookName').press('Enter'); await set(p, { temp: 0 }); await p.reload();
    await p.locator('#panel section:has(#lookName) .fold').click(); await p.locator('#mine button', { hasText: 'Hoi An' }).click(); assert.equal(await p.locator('#temp').inputValue(), '33'); assert.equal(await p.locator('#mine b').count(), 0); await p.locator('#mine button', { hasText: 'Xóa' }).click(); assert.equal(await p.locator('#mine li').count(), 0);
    await open(p, 'a.txt.jpg', Buffer.from('hello'), /Không đọc được file này/); await open(p, 'a.nef', Buffer.from('hello'), /Không tìm thấy ảnh JPEG/); await open(p, 'a.cube', Buffer.from('LUT_1D_SIZE 2'), /LUT 1D/); await open(p, 'a.json', Buffer.from('{"a":'), /bị hỏng/); await open(p, 'note.txt', Buffer.from('hello'), /note.txt không phải ảnh/); await done();
  });
  job('NEF-style file opens its embedded JPEG upright', async () => {
    const { p, done } = await page(), jpg = Buffer.from(await p.evaluate(() => { const c = document.createElement('canvas'); c.width = 300; c.height = 200; c.getContext('2d')!.fillRect(0, 0, 300, 200); return c.toDataURL('image/jpeg').split(',')[1]; }), 'base64');
    const r = Buffer.alloc(100 + jpg.length), tag = (o: number, k: number, y: number, v: number) => { r.writeUInt16LE(k, o); r.writeUInt16LE(y, o + 2); r.writeUInt32LE(1, o + 4); r.writeUInt32LE(v, o + 8); };
    r.write('II'); r.writeUInt16LE(42, 2); r.writeUInt32LE(8, 4); r.writeUInt16LE(2, 8); tag(10, 0x112, 3, 6); tag(22, 0x14a, 4, 40); r.writeUInt16LE(2, 40); tag(42, 0x201, 4, 100); tag(54, 0x202, 4, jpg.length); jpg.copy(r, 100);
    await open(p, 'DSC.NEF', r, /200 × 300/); await done();
  });
  job('phones: Android downloads the photo, iPhone and iPad get the share sheet', async () => {
    const agents = { android: 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36', iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1', ipad: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15' };
    for (const [name, userAgent] of Object.entries(agents)) {
      const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, userAgent, acceptDownloads: true }), p = await c.newPage(); let downloads = 0; p.on('download', () => downloads++);
      await p.addInitScript(() => { const w = window as unknown as { shared: string[] }; w.shared = []; Object.defineProperty(navigator, 'maxTouchPoints', { value: 5 }); Object.defineProperty(navigator, 'canShare', { value: () => true }); Object.defineProperty(navigator, 'share', { value: async (d: ShareData) => { w.shared.push(d.files![0].type); } }); });
      await p.goto(url); await p.waitForFunction(() => document.querySelector('#info')!.textContent); await p.locator('#save').click(); await p.locator('#savePhoto').click(); await p.waitForFunction(() => /Đã lưu/.test(document.querySelector('#toast')!.textContent!)); for (let i = 0; name === 'android' && !downloads && i < 100; i++) await p.waitForTimeout(100); await p.waitForTimeout(300);
      const shared = await p.evaluate(() => (window as unknown as { shared: string[] }).shared); assert.deepEqual([shared, downloads], name === 'android' ? [[], 1] : [['image/jpeg'], 0], name); await c.close();
    }
  });
  const jpegs = (p: Page, sizes: [number, number, string][]) => p.evaluate((s) => s.map(([w, h, c]) => { const v = document.createElement('canvas'); v.width = w; v.height = h; const x = v.getContext('2d')!; x.fillStyle = c; x.fillRect(0, 0, w, h); return v.toDataURL('image/jpeg', 0.95).split(',')[1]; }), sizes);
  const withExif = (b64: string, taken: string) => { const j = Buffer.from(b64, 'base64'); return Buffer.concat([j.subarray(0, 2), z50(taken), j.subarray(2)]); };
  const near = (o: PNG, x: number, y: number, c: number[], by = 6) => { const i = (y * o.width + x) * 4; assert.ok(c.every((v, k) => Math.abs(v - o.data[i + k]) <= by), `pixel ${x},${y} is ${[...o.data.subarray(i, i + 3)]}, wanted ${c}`); };
  job('frames, date and shooting data go around the photo and leave it alone', async () => {
    const { p, done } = await page(); const [b64] = await jpegs(p, [[960, 640, '#406080']]); await open(p, 'DSC_1.JPG', withExif(b64, '2026:12:23 17:05:09'), /Đã mở/); await film(p, 'Gốc');
    const plain = PNG.sync.read((await save(p, '#savePhoto')).data), at = (o: PNG, x: number, y: number) => o.data.subarray((y * o.width + x) * 4, (y * o.width + x) * 4 + 3), kind = (t: string) => p.locator('#frames button', { hasText: t }).click(); await p.locator('#panel section:has(#frames) .fold').click();
    for (const [t, l, top, w, h] of [['Film 35mm', 32, 147, 1024, 934], ['Polaroid', 38, 38, 1036, 825], ['Viền trắng', 32, 32, 1024, 704]] as const) {
      await kind(t); const o = PNG.sync.read((await save(p, '#savePhoto')).data); assert.deepEqual([o.width, o.height], [w, h], t);
      for (let y = 2; y < 638; y += 53) for (let x = 2; x < 958; x += 53) assert.deepEqual([...at(o, x + l, y + top)], [...at(plain, x, y)], `${t} ${x},${y}`);
      near(o, 2, t === 'Film 35mm' ? Math.round(top - 6) : 2, t === 'Film 35mm' ? [13, 12, 11] : t === 'Polaroid' ? [245, 243, 238] : [255, 255, 255]);
    }
    await kind('Không khung'); await p.locator('#stamp').check(); await p.locator('#caption').check(); const o = PNG.sync.read((await save(p, '#savePhoto')).data); assert.deepEqual([o.width, o.height], [960, 691]);
    let orange = 0, ink = 0; for (let y = 560; y < 640; y++) for (let x = 700; x < 960; x++) { const c = at(o, x, y); if (c[0] > 230 && c[1] < 190 && c[2] < 120) orange++; } for (let y = 645; y < 690; y++) for (let x = 0; x < 960; x++) if (at(o, x, y)[0] < 110) ink++;
    assert.ok(orange > 60, 'date stamp ' + orange); assert.ok(ink > 300, 'caption ' + ink); assert.deepEqual([...at(o, 100, 100)], [...at(plain, 100, 100)]);
    const j = await save(p, '#savePhoto', 'jpeg'); assert.equal(readShot(readExif(j.data)!, 10)!.camera, 'Nikon Z50II');
    await p.reload(); assert.ok(await p.locator('#stamp').isChecked()); await p.locator('#panel section:has(#frames) .fold').click(); await open(p, 'plain.png', chart, /Đã mở/); assert.ok(await p.getByText('không có thông tin chụp nên').isVisible()); await done();
  });
  job('a roll: order, marks, saving, contact sheet', async () => {
    const { p, done } = await page(), raw = await jpegs(p, [[900, 600, '#c03030'], [600, 900, '#30a040'], [900, 600, '#3050c0']]), days = ['2026:12:23 10:00:00', '2026:12:22 09:00:00', '2026:12:23 08:00:00'];
    await p.locator('#file').setInputFiles([...raw.map((r, i) => ({ name: `DSC_${i + 1}.JPG`, mimeType: 'image/jpeg', buffer: withExif(r, days[i]) })), { name: 'broken.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('x') }]);
    await p.waitForFunction(() => /Cuộn film có 3 ảnh.*Không đọc được: broken\.jpg/.test(document.querySelector('#toast')!.textContent!));
    assert.deepEqual(await p.locator('.shot').evaluateAll((l) => l.map((e) => (e as HTMLElement).title)), ['DSC_2.JPG', 'DSC_3.JPG', 'DSC_1.JPG']);
    const look = () => p.locator('.shot canvas').evaluateAll((l) => l.map((c) => [...(c as HTMLCanvasElement).getContext('2d')!.getImageData(50, 50, 1, 1).data].slice(0, 3))); const settles = async (ok: (c: number[][]) => boolean, what: string) => { let c: number[][] = []; for (let i = 0; i < 300; i++) { c = await look(); if (ok(c)) return; await p.waitForTimeout(100); } assert.fail(what + ' ' + JSON.stringify(c)); };
    await settles((c) => c[0][1] > c[0][0] && c[1][2] > c[1][0] && c[2][0] > c[2][1], 'frames show their photos');
    await film(p, 'Kodak Tri-X 400'); await settles((l) => l.every((c) => Math.max(...c) > 0 && Math.max(...c) - Math.min(...c) <= 2), 'every frame follows the film');
    const got: { name: string; data: Buffer }[] = []; p.on('download', async (d) => { const f = await d.path(); got.push({ name: d.suggestedFilename(), data: fs.readFileSync(f!) }); });
    const wait = async (n: number) => { for (let i = 0; i < 900 && got.length < n; i++) await p.waitForTimeout(100); assert.equal(got.length, n); };
    await p.locator('.mark').nth(2).click(); await p.locator('#save').click(); assert.equal(await p.locator('#saveRoll').textContent(), 'Lưu 1 ảnh'); await p.locator('#saveRoll').click(); await wait(1); assert.equal(got[0].name, '03-DSC_1-kodak-tri-x-400.jpg'); await p.waitForFunction(() => !document.querySelector('dialog[open]'));
    await p.locator('#save').click(); await p.locator('#pickAll').click(); await p.locator('#rollSize').selectOption('1080'); await p.locator('#saveRoll').click(); await wait(4); assert.deepEqual(got.slice(1).map((g) => g.name).sort(), ['01-DSC_2-kodak-tri-x-400-1080.jpg', '02-DSC_3-kodak-tri-x-400-1080.jpg', '03-DSC_1-kodak-tri-x-400-1080.jpg']); await p.waitForFunction(() => !document.querySelector('dialog[open]'));
    assert.ok(got.every((g) => readShot(readExif(g.data)!, 10)!.taken.startsWith('2026-12-2')));
    await p.locator('#save').click(); await p.locator('#saveSheet').click(); await wait(5); assert.equal(got[4].name, 'contact-sheet-kodak-tri-x-400.jpg');
    const dims = await p.evaluate(async (b64) => { const i = await createImageBitmap(new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))])); return [i.width, i.height]; }, got[4].data.toString('base64')); assert.deepEqual(dims, [(3 * 38 + 16) * 14, (12 + 38 - 3 + 8) * 14]);
    await p.locator('.shot').first().click(); await p.waitForFunction(() => (document.querySelector('#roll') as HTMLElement).hidden && document.querySelector('#fileName')!.textContent === 'DSC_2.JPG'); await p.locator('#toRoll').click(); assert.equal(await p.locator('li.marked').count(), 1);
    await p.locator('#rollClear').click(); await p.locator('#toRoll').click(); assert.ok(await p.locator('#rollPick').isVisible()); await done();
  });
  job('a roll holds 36; an iPhone shares it in one go', async () => {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1' }); c.setDefaultTimeout(SLOW); const p = await c.newPage();
    await p.addInitScript(() => { const w = window as unknown as { shared: string[] }; Object.defineProperty(navigator, 'canShare', { value: () => true }); Object.defineProperty(navigator, 'share', { value: async (d: ShareData) => { w.shared = d.files!.map((f) => f.name); } }); });
    await p.goto(url); const [r] = await jpegs(p, [[300, 200, '#888']]); await p.locator('#file').setInputFiles(Array.from({ length: 38 }, (_, i) => ({ name: `P${i + 1}.jpg`, mimeType: 'image/jpeg', buffer: Buffer.from(r, 'base64') })));
    await p.waitForFunction(() => /36 ảnh.*2 ảnh bị bỏ lại/.test(document.querySelector('#toast')!.textContent!)); assert.equal(await p.locator('.shot').count(), 36); assert.equal(await p.locator('.shot').nth(9).getAttribute('title'), 'P10.jpg'); assert.ok(!(await p.locator('#rollAdd').isVisible()));
    await p.locator('.mark').nth(1).tap(); await p.locator('.mark').nth(4).tap(); await p.locator('#save').tap(); await p.locator('#saveRoll').tap(); await p.locator('#saveRoll', { hasText: 'Chia sẻ 2 ảnh' }).tap(); await p.waitForFunction(() => (window as unknown as { shared?: string[] }).shared); assert.deepEqual(await p.evaluate(() => (window as unknown as { shared: string[] }).shared), ['02-P2-look.jpg', '05-P5-look.jpg']); await c.close();
  });
  // left half red, right half blue, with a green top-left corner to tell every turn and mirror apart
  const marked = (w: number, h: number) => png(w, h, (x, y) => (x < w / 4 && y < h / 4 ? [0, 200, 0] : x < w / 2 ? [200, 0, 0] : [0, 0, 200]));
  const crops = async (p: Page, act: () => Promise<void>) => { await p.locator('#toCrop').click(); await p.locator('#cropBox').waitFor(); await act(); await p.locator('#cropDone').click(); await p.waitForFunction(() => !document.querySelector('dialog[open]')); };
  job('crop: turns, mirror, shapes, dragging, straightening, reset', async () => {
    const { p, done } = await page(), src = marked(600, 400); await open(p, 'm.png', src, /Đã mở/); await film(p, 'Gốc'); await p.locator('#toCrop').waitFor(); const out = async () => PNG.sync.read((await save(p, '#savePhoto')).data);
    await crops(p, () => p.locator('#cropTurn').click()); let o = await out(); assert.deepEqual([o.width, o.height], [400, 600]); near(o, 390, 10, [0, 200, 0], 1); near(o, 10, 10, [200, 0, 0], 1); near(o, 200, 500, [0, 0, 200], 1);
    await crops(p, () => p.locator('#cropFlip').click()); o = await out(); near(o, 10, 10, [0, 200, 0], 1); near(o, 390, 10, [200, 0, 0], 1);
    await crops(p, () => p.locator('#cropTurn').click()); o = await out(); assert.deepEqual([o.width, o.height], [600, 400]); near(o, 590, 10, [0, 200, 0], 1); near(o, 10, 10, [0, 0, 200], 1);
    await crops(p, () => p.locator('#cropReset').click()); o = await out(); assert.deepEqual([...o.data], [...PNG.sync.read(src).data]);
    await crops(p, () => p.locator('#shapes [data-id="1"]').click()); o = await out(); assert.deepEqual([o.width, o.height], [400, 400]);
    await crops(p, async () => { await p.locator('#cropReset').click(); await p.locator('#shapes [data-id="16:9"]').click(); await p.locator('#cropSwap').click(); }); o = await out(); assert.deepEqual([o.width, o.height], [225, 400]);
    await crops(p, async () => { await p.locator('#cropReset').click(); const v = (await p.locator('#cropView').boundingBox())!, z = Math.min((v.width - 48) / 600, (v.height - 48) / 400), x = v.x + v.width / 2 - 300 * z, y = v.y + v.height / 2 - 200 * z; await p.mouse.move(x + 1, y + 1); await p.mouse.down(); await p.mouse.move(x + 1 + 300 * z, y + 1 + 100 * z, { steps: 5 }); await p.mouse.up(); });
    o = await out(); assert.ok(Math.abs(o.width - 300) < 3 && Math.abs(o.height - 300) < 3, o.width + 'x' + o.height); near(o, 5, 5, [0, 0, 200], 1);
    await crops(p, async () => { await p.locator('#cropReset').click(); await set(p, { angle: 10 }); }); o = await out(); assert.ok(o.width < 590 && Math.abs(o.width / o.height - 1.5) < 0.02);
    for (const [x, y] of [[0, 0], [o.width - 1, 0], [0, o.height - 1], [o.width - 1, o.height - 1]]) { const i = (y * o.width + x) * 4; assert.ok(o.data[i] + o.data[i + 1] + o.data[i + 2] > 190, 'empty corner ' + x + ',' + y); }
    await p.locator('#toCrop').click(); await p.locator('#cropReset').click(); await p.keyboard.press('Escape'); assert.deepEqual([(await out()).width], [o.width]);
    await open(p, 'other.png', chart, /Đã mở other/); assert.equal((await out()).width, 512); await done();
  });
  job('crop belongs to its photo in a roll', async () => {
    const { p, done } = await page(), buffer = marked(600, 400); await film(p, 'Gốc'); await p.locator('#file').setInputFiles(['a.png', 'b.png'].map((name) => ({ name, mimeType: 'image/png', buffer }))); await p.waitForFunction(() => /Cuộn film có 2 ảnh/.test(document.querySelector('#toast')!.textContent!));
    await p.locator('.shot').nth(1).click(); await p.waitForFunction(() => document.querySelector('#fileName')!.textContent === 'b.png'); await crops(p, async () => { await p.locator('#cropTurn').click(); await p.locator('#shapes [data-id="1"]').click(); });
    await p.locator('#toRoll').click(); await p.waitForFunction(() => { const c = [...document.querySelectorAll<HTMLCanvasElement>('.shot canvas')]; return c[0].width === 360 && c[0].height === 240 && c[1].width === c[1].height; });
    const got: Record<string, Buffer> = {}; p.on('download', async (d) => { got[d.suggestedFilename()] = fs.readFileSync((await d.path())!); }); await p.locator('#save').click(); await p.locator('#saveRoll').click(); for (let i = 0; i < 900 && Object.keys(got).length < 2; i++) await p.waitForTimeout(100);
    const dims = await p.evaluate((l) => Promise.all(l.map(async (b64) => { const i = await createImageBitmap(new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))])); return [i.width, i.height]; })), ['01-a-look.jpg', '02-b-look.jpg'].map((n) => got[n].toString('base64'))); assert.deepEqual(dims, [[600, 400], [400, 400]]);
    await p.locator('.shot').nth(0).click(); await p.waitForFunction(() => document.querySelector('#fileName')!.textContent === 'a.png'); await p.locator('#save').click(); assert.equal(await p.locator('#saveRoll').textContent(), 'Lưu 1 ảnh'); assert.equal(await p.locator('#picks [aria-pressed=true]').getAttribute('title'), 'a.png');
    // choose by hand: nothing, then only the other photo, as PNG
    await p.locator('#pickNone').click(); assert.ok(await p.locator('#saveRoll').isDisabled()); await p.waitForFunction(() => [...document.querySelectorAll<HTMLCanvasElement>('#picks canvas')].every((c) => c.width === 240 || c.height === 240));
    await p.locator('#picks button').nth(1).click(); await p.locator('#rollFormat').selectOption('png'); const d = p.waitForEvent('download'); await p.locator('#saveRoll').click(); const f = await d; assert.match(f.suggestedFilename(), /^02-.*\.png$/); assert.ok(PNG.sync.read(fs.readFileSync((await f.path())!)).width > 0);
    await p.waitForFunction(() => !document.querySelector('dialog[open]')); await done();
  });
  job('favourite films: star, shelf, reload', async () => {
    const { p, done } = await page(); await p.locator('#mode [data-id=film]').click(); await film(p, 'Kodak Portra 400'); const shelf = p.locator('#shelves [data-id=fav]'), star = (t: string) => p.locator('.cell', { has: p.locator(`.frame[title="${t}"]`) }).locator('.star'); assert.ok(!(await shelf.isVisible()));
    for (const t of ['Fuji Velvia 50', 'Kodak Tri-X 400']) { await film(p, t); await star(t).click(); } await p.reload(); await shelf.click();
    const seen = () => p.locator('.frame:visible').evaluateAll((l) => l.map((e) => (e as HTMLElement).title)); assert.deepEqual(await seen(), ['Gốc', 'Fuji Velvia 50', 'Kodak Tri-X 400']);
    await p.locator('#stage').click(); await p.keyboard.press('ArrowLeft'); assert.equal(await p.locator('.frame[aria-pressed=true]').getAttribute('title'), 'Fuji Velvia 50');
    await star('Fuji Velvia 50').click(); assert.equal((await seen()).length, 3); await shelf.click(); assert.deepEqual(await seen(), ['Gốc', 'Kodak Tri-X 400']); await done();
  });
  job('film shelf: keys, tap, swipe, star, load, leave', async () => {
    const { p, done } = await page(); await p.locator('#mode [data-id=film]').click(); await film(p, 'Kodak Portra 400'); const name = () => p.locator('#shelfName').textContent(), chosen = () => p.locator('.frame[aria-pressed=true]').getAttribute('title'), shut = () => p.waitForFunction(() => !document.querySelector('dialog[open]')), still = async () => { let a = ''; for (let i = 0; i < 200; i++) { const s = (await p.locator('#shelfView').screenshot()).toString('base64'); if (s === a) return; a = s; await p.waitForTimeout(150); } assert.fail('the shelf never comes to rest'); };
    const open = async () => { await p.locator('#canister').click(); await p.locator('#shelfBox').waitFor(); await still(); };
    await open(); assert.equal(await name(), 'Portra 400'); assert.equal(await p.locator('#shelfLoad').textContent(), 'Đang dùng'); await p.keyboard.press('ArrowRight'); assert.equal(await name(), 'Portra 800'); await p.keyboard.press('Escape'); await shut(); assert.equal(await chosen(), 'Kodak Portra 400');
    await open(); await p.keyboard.press('ArrowRight'); await p.keyboard.press('Enter'); await shut(); assert.equal(await chosen(), 'Kodak Portra 800'); assert.match((await p.locator('#canister').getAttribute('aria-label'))!, /Kodak Portra 800/);
    await open(); const v = (await p.locator('#shelfView').boundingBox())!, y = v.y + v.height / 2, x = v.x + v.width / 2; await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x + 420, y, { steps: 8 }); await p.mouse.up(); await still(); assert.notEqual(await name(), 'Portra 800');
    await p.locator('#shelfGroups [data-id=slide]').click(); await still(); assert.equal(await name(), 'Astia 100F'); await p.locator('#shelfStar').click(); assert.equal(await p.locator('#shelfStar').getAttribute('aria-pressed'), 'true'); await p.locator('#shelfGroups [data-id=fav]').click(); await still(); assert.equal(await name(), 'Astia 100F'); assert.ok(!(await p.locator('#scrub').isVisible()));
    await p.locator('#shelfGroups [data-id=bw]').click(); await p.locator('#scrub').focus(); await p.keyboard.press('End'); await still(); assert.equal(await name(), 'Tri-X 400'); await p.mouse.click(x, y); await shut(); assert.equal(await chosen(), 'Kodak Tri-X 400'); // a tap on the front film loads it
    await p.locator('#shelves [data-id=fav]').click(); assert.ok(await p.locator('.frame[title="Fuji Astia 100F"]').isVisible()); await p.keyboard.press('Control+z'); assert.equal(await chosen(), 'Kodak Portra 800'); await done();
  });
  job('stepping through a roll: buttons, keys, quick presses, ends, swipe', async () => {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); c.setDefaultTimeout(SLOW); const p = await c.newPage(), errs: string[] = []; p.on('pageerror', (e) => errs.push(e.message)); await p.goto(url); assert.ok(!(await p.locator('#next').isVisible()));
    const raw = await jpegs(p, [[1500, 1000, '#a33'], [1500, 1000, '#3a3'], [1500, 1000, '#33a'], [1500, 1000, '#aa3']]); await p.locator('#file').setInputFiles(raw.map((r, i) => ({ name: `P${i + 1}.jpg`, mimeType: 'image/jpeg', buffer: Buffer.from(r, 'base64') }))); await p.waitForFunction(() => /Cuộn film có 4 ảnh/.test(document.querySelector('#toast')!.textContent!));
    const at = (n: number) => p.waitForFunction((n) => document.querySelector('#fileName')!.textContent === `P${n}.jpg` && document.querySelector('#toRoll')!.textContent === `Cuộn film ${n}/4`, n);
    await p.locator('.shot').first().tap(); await at(1); assert.ok(await p.locator('#prev').isDisabled()); await p.locator('#next').tap(); await at(2); await p.keyboard.press('PageDown'); await p.keyboard.press('PageDown'); await at(4); assert.ok(await p.locator('#next').isDisabled()); await p.keyboard.press('PageUp'); await at(3);
    const swipe = (from: number, to: number) => p.evaluate(([from, to]) => { const s = document.querySelector('#stage')!, r = s.getBoundingClientRect(), y = r.top + r.height / 2; s.setPointerCapture = () => {}; for (const [t, x] of [['pointerdown', from], ['pointermove', (from + to) / 2], ['pointermove', to], ['pointerup', to]] as const) s.dispatchEvent(new PointerEvent(t, { pointerId: 9, pointerType: 'touch', clientX: x, clientY: y, bubbles: true })); }, [from, to]);
    await swipe(100, 300); await at(2); await swipe(300, 100); await at(3); await p.locator('#stage').dblclick(); await swipe(300, 100); await p.waitForTimeout(300); await at(3); // zoomed in, a drag moves the photo
    await p.locator('#toRoll').tap(); await p.locator('#rollClear').tap(); assert.ok(!(await p.locator('#next').isVisible())); assert.equal(await p.locator('#toRoll').textContent(), 'Nhiều ảnh'); assert.deepEqual(errs, []); await c.close();
  });
  job('no grain: smooth picture, stays off through film changes and reload', async () => {
    const { p, done } = await page(), pick = (id: string) => p.locator(`#grains [data-id=${id}]`), v = async () => +(await p.locator('#grain').inputValue()); await open(p, 'grey.png', png(400, 300, () => [128, 128, 128]), /Đã mở/); await film(p, 'Kodak Tri-X 400'); await p.locator('#panel section:has(#grain) .fold').click(); const full = await v();
    const spread = async () => { const d = PNG.sync.read((await save(p, '#savePhoto')).data).data; let lo = 255, hi = 0; for (let i = 0; i < d.length; i += 4) { lo = Math.min(lo, d[i]); hi = Math.max(hi, d[i]); } return hi - lo; };
    const rough = await spread(); await pick('soft').click(); const soft = await spread(); assert.ok(soft > 0 && soft < rough, `${soft} ${rough}`); await pick('off').click(); assert.ok((await spread()) <= 1);
    await film(p, 'Gốc'); await film(p, 'Ilford Delta 3200'); assert.equal(await v(), 0); await p.reload(); assert.equal(await pick('off').getAttribute('aria-checked'), 'true'); assert.equal(await v(), 0);
    await p.locator('#panel section:has(#grain) .fold').click(); await pick('film').click(); await p.waitForFunction((n) => +document.querySelector<HTMLInputElement>('#grain')!.value > n, full); await p.keyboard.press('Control+z'); assert.equal(await v(), 0); assert.equal(await pick('off').getAttribute('aria-checked'), 'true');
    await set(p, { grain: 11 }); assert.equal(await p.locator('#grains [aria-checked=true]').count(), 0); await film(p, 'Kodak Tri-X 400'); assert.equal(await v(), 11); await done();
  });
  const grey = (v: number) => png(300, 200, () => [v, v, v]), says = (p: Page, r: RegExp) => p.waitForFunction((r) => new RegExp(r).test(document.querySelector('#toast')!.textContent!), r.source);
  const load = async (p: Page, names: string[]) => { await p.locator('#file').setInputFiles(names.map((name) => ({ name, mimeType: 'image/png', buffer: grey(100) }))); await says(p, new RegExp(`Cuộn film có ${names.length} ảnh`)); };
  const levels = (p: Page) => p.locator('.shot canvas').evaluateAll((l) => l.map((c) => (c as HTMLCanvasElement).width === 360 ? (c as HTMLCanvasElement).getContext('2d')!.getImageData(50, 50, 1, 1).data[0] : -1));
  const becomes = async (p: Page, want: number[]) => { let c: number[] = []; for (let i = 0; i < 300; i++) { c = await levels(p); if (c.length === want.length && c.every((v, k) => Math.abs(v - want[k]) <= 1)) return; await p.waitForTimeout(100); } assert.fail(`${c} instead of ${want}`); };
  const view = async (p: Page, n: number, name: string) => { await p.locator('.shot').nth(n).click(); await p.waitForFunction((t) => document.querySelector('#fileName')!.textContent === t && (document.querySelector('#roll') as HTMLElement).hidden, name); };
  const up = Math.round(fullFn({ ...neutral(), exposure: 100 })([100 / 255, 100 / 255, 100 / 255])[0] * 255); // one stop up
  job('brightness of one photo: only that photo, saved, undone', async () => {
    const { p, done } = await page(); await film(p, 'Gốc'); assert.ok(!(await p.locator('#scope').isVisible())); await load(p, ['a.png', 'b.png', 'c.png']); await becomes(p, [100, 100, 100]);
    await view(p, 1, 'b.png'); assert.ok(await p.locator('#scope').isVisible()); await set(p, { exposure: 100 }); await p.locator('#toRoll').click(); await becomes(p, [100, up, 100]); assert.match((await p.locator('.shot').nth(1).textContent())!, /\+1,00/);
    const got: Record<string, Buffer> = {}; p.on('download', async (d) => { got[d.suggestedFilename()] = fs.readFileSync((await d.path())!); });
    await p.locator('#save').click(); await p.locator('#rollFormat').selectOption('png'); await p.locator('#saveRoll').click(); for (let i = 0; i < 900 && Object.keys(got).length < 3; i++) await p.waitForTimeout(100);
    const v = ['01-a-look.png', '02-b-look.png', '03-c-look.png'].map((n) => PNG.sync.read(got[n]).data[0]); assert.ok(Math.abs(v[0] - 100) <= 1 && Math.abs(v[1] - up) <= 1 && Math.abs(v[2] - 100) <= 1, String(v)); await p.waitForFunction(() => !document.querySelector('dialog[open]'));
    // the next photo has its own slider; the roll's exposure adds to it; undo goes back through both
    await view(p, 2, 'c.png'); assert.equal(await p.locator('#exposure').inputValue(), '0'); await p.locator('#scope [data-id=all]').click(); await set(p, { exposure: -100 }); await p.locator('#toRoll').click(); const down = Math.round(fullFn({ ...neutral(), exposure: -100 })([100 / 255, 100 / 255, 100 / 255])[0] * 255); await becomes(p, [down, 100, down]);
    await p.keyboard.press('Control+z'); await becomes(p, [100, up, 100]); await p.keyboard.press('Control+z'); await becomes(p, [100, 100, 100]); await p.keyboard.press('Control+y'); await becomes(p, [100, up, 100]);
    await open(p, 'single.png', chart, /Đã mở single/); assert.ok(!(await p.locator('#scope').isVisible())); await done();
  });
  job('an unfinished roll comes back after the page is closed', async () => {
    const { p, done } = await page(), settled = async (ok: string) => { for (let i = 0; i < 300; i++) { const [m, n] = await p.evaluate(() => new Promise<[unknown, number]>((r) => { const q = indexedDB.open('film-look-lab', 1); q.onsuccess = () => { const s = q.result.transaction('roll').objectStore('roll'), m = s.get('meta'), k = s.count(); k.onsuccess = () => { q.result.close(); r([m.result, k.result]); }; }; })); if (new Function('m', 'n', 'return ' + ok)(m, n)) return; await p.waitForTimeout(100); } assert.fail('never stored: ' + ok); };
    await film(p, 'Gốc'); await load(p, ['a.png', 'b.png', 'c.png']); await p.locator('.mark').nth(2).click(); await view(p, 1, 'b.png'); await set(p, { exposure: 100 }); await crops(p, async () => { await p.locator('#shapes [data-id="1"]').click(); });
    await settled('n === 4 && m.shots.length === 3 && m.open === 1 && m.shots[1].ev === 100 && m.shots[1].crop && m.shots[2].marked'); await p.reload();
    await p.locator('#again').waitFor(); assert.match((await p.locator('#againText').textContent())!, /^3 ảnh/); await p.locator('#againOpen').click(); await says(p, /Đã mở lại cuộn 3 ảnh/); assert.ok(!(await p.locator('#again').isVisible()));
    assert.deepEqual(await p.locator('.shot').evaluateAll((l) => l.map((e) => (e as HTMLElement).title)), ['a.png', 'b.png', 'c.png']); assert.ok(await p.locator('#shots li').nth(2).evaluate((e) => e.classList.contains('marked')));
    await p.waitForFunction(() => { const c = document.querySelectorAll<HTMLCanvasElement>('.shot canvas')[1]; return c.width === c.height && c.width > 0; }); await p.locator('#rollBack').click(); assert.equal(await p.locator('#exposure').inputValue(), '100'); assert.equal(await p.locator('#fileName').textContent(), 'b.png');
    // the photos themselves came back, at full size
    await p.locator('#save').click(); await p.locator('#rollFormat').selectOption('png'); const d = p.waitForEvent('download'); await p.locator('#saveRoll').click(); const f = PNG.sync.read(fs.readFileSync((await (await d).path())!)); assert.deepEqual([f.width, f.height], [200, 200]); assert.ok(Math.abs(f.data[0] - up) <= 1); await p.waitForFunction(() => !document.querySelector('dialog[open]'));
    // a new roll takes its place; opening one photo leaves it alone; dropping the roll empties the store
    await load(p, ['x.png', 'y.png']); await settled('n === 3 && m.shots.length === 2'); await p.reload(); await p.locator('#again').waitFor(); await open(p, 'one.png', chart, /Đã mở one/); assert.ok(!(await p.locator('#again').isVisible())); await p.locator('#toRoll').click(); await p.locator('#rollAgain').click(); await says(p, /Đã mở lại cuộn 2 ảnh/);
    await p.locator('#rollClear').click(); await settled('n === 0'); await p.reload(); await p.locator('#again').waitFor(); assert.match((await p.locator('#againText').textContent())!, /^x\.png/); await done(); // the photo that was on the stage goes on as one of its own
  });
  job('a browser that cannot keep the roll still works', async () => {
    const c = await b.newContext({ viewport: { width: 1200, height: 800 } }); c.setDefaultTimeout(SLOW); await c.addInitScript(() => { IDBFactory.prototype.open = () => { throw new Error('no storage'); }; }); const p = await c.newPage(), errs: string[] = []; p.on('pageerror', (e) => errs.push(e.message)); await p.goto(url);
    await film(p, 'Gốc'); await p.locator('#file').setInputFiles(['a.png', 'b.png'].map((name) => ({ name, mimeType: 'image/png', buffer: grey(100) }))); await says(p, /không cho giữ cuộn này|Cuộn film có 2 ảnh/); await becomes(p, [100, 100]); await view(p, 0, 'a.png'); assert.deepEqual(errs, []); await c.close();
  });
  // ---- the studio
  const shell = (l: Look) => JSON.stringify({ app: 'film-look-lab', version: 2, look: l }), take = async (p: Page, l: Look) => { await p.locator('#lookFile').setInputFiles({ name: 'l.json', mimeType: '', buffer: Buffer.from(shell(l)) }); await says(p, /Đã nhập look\.$/); await p.evaluate(() => { document.querySelector('#toast')!.textContent = ''; }); };
  const still0 = { grain: 0, grainMode: 'off' as const, halation: 0, bloom: 0, vignette: 0, sharpen: 0, clarity: 0 };
  job('every colour setting: the graphics card and the plain maths agree', async () => {
    const { p, done } = await page(); await open(p, 'chart.png', chart, /Đã mở/); const a = PNG.sync.read(chart).data, n = neutral(), bandsUp = n.mixer.map((_, i) => [i % 2 ? 40 : -40, i % 3 ? 30 : -50, i % 2 ? -25 : 25]) as Look['mixer'];
    const cases: [string, Look][] = [
      ['tones', { ...n, contrast: 40, highlights: -60, shadows: 50, whites: 30, blacks: -30, fade: 25, white: 20 }], ['light', { ...n, exposure: 80, temp: -60, tint: 40 }], ['curves', { ...n, curves: { ...n.curves, all: [0, 10, 60, 45, 190, 215, 255, 250], red: [0, 0, 128, 150, 255, 255], blue: [0, 30, 255, 225] } as Look['curves'] }],
      ['colour', { ...n, saturation: 40, vibrance: 60 }], ['less colour', { ...n, saturation: -60, vibrance: -40 }], ['bands', { ...n, mixer: bandsUp }], ['wheels', { ...n, wheels: [[220, 60, -20], [30, 30, 10], [50, 70, 20]] as Look['wheels'], balance: 30 }],
      ['skin', { ...choose(n, 'style:hongkong-cinema@1'), skin: 80, skinHue: 40, skinLight: -40, skinEven: 80 }], ['look at 60%', { ...choose(n, 'style:portrait-gold@1'), strength: 60, contrast: 15 }], ['black and white', { ...choose(n, 'ilford-hp5-plus-400'), wheels: [[30, 40, 0], [0, 0, 0], [220, 30, 0]] as Look['wheels'] }]];
    for (const [what, l0] of cases) {
      const l: Look = { ...l0, ...still0, own: ['skin', 'skinEven', 'halation', 'bloom', 'vignette'] }; await take(p, l); const fn = fullFn(l), o = PNG.sync.read((await save(p, '#savePhoto')).data).data; let sum = 0, worst = 0, k = 0;
      for (let y = 4; y < 128; y += 8) for (let x = 4; x < 512; x += 8) { const i = (y * 512 + x) * 4, d = deltaE2000(srgbToLab(fn([a[i] / 255, a[i + 1] / 255, a[i + 2] / 255])), srgbToLab([o[i] / 255, o[i + 1] / 255, o[i + 2] / 255])); sum += d; k++; worst = Math.max(worst, d); }
      console.log(`${what}: dE mean ${(sum / k).toFixed(3)} max ${worst.toFixed(2)}`); assert.ok(sum / k < 0.6 && worst < 3.5, what);
    } await done();
  });
  job('grain: the same photo twice, another pattern on request, reset', async () => {
    const { p, done } = await page(); await open(p, 'grey.png', png(300, 200, () => [128, 128, 128]), /Đã mở/); await film(p, 'Kodak Tri-X 400'); const out = async () => (await save(p, '#savePhoto')).data.toString('base64'), a = await out(); assert.equal(await out(), a);
    await press(p, 'newGrain'); assert.notEqual(await out(), a); await set(p, { grainSize: 90 }); await press(p, 'resetGrain'); assert.equal(await out(), a); await done();
  });
  job('a phone that draws black with the fine table: the photo stays on the stage and in the saved file', async () => {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, acceptDownloads: true }); c.setDefaultTimeout(SLOW);
    await c.addInitScript(() => { const G = WebGL2RenderingContext.prototype; for (const [name, at, px] of [['texImage3D', 3, 9], ['texSubImage3D', 5, 10]] as const) { const was = G[name] as (...a: unknown[]) => void; (G as unknown as Record<string, unknown>)[name] = function (this: unknown, ...a: unknown[]) { if (a[at] === 33 && a[px]) { a[px] = new Float32Array((a[px] as Float32Array).length); (window as unknown as { broken: number }).broken = 1; } was.apply(this, a); }; } });
    const p = await c.newPage(), errs: string[] = []; p.on('pageerror', (e) => errs.push(e.message)); await p.goto(url); await open(p, 'grey.png', png(300, 200, () => [150, 150, 150]), /Đã mở/);
    const mid = (f: Buffer) => { const o = PNG.sync.read(f), i = ((o.height >> 1) * o.width + (o.width >> 1)) * 4; return o.data[i + 1]; };
    for (const name of ['Nhật trong trẻo', 'Chân dung Hàn', 'Fuji Velvia 50']) { await film(p, name); await p.waitForTimeout(1500); const g = mid(await p.locator('#view').screenshot()); assert.ok(g > 60, `${name}: ${g}`); }
    assert.ok(mid((await save(p, '#savePhoto')).data) > 60); assert.equal(await p.evaluate(() => (window as unknown as { broken?: number }).broken), 1); assert.deepEqual(errs, []); await c.close();
  });
  job('graphics that only sometimes break the fine table: crop, stage and every file of a roll keep the photo', async () => {
    for (const phone of [true, false]) {
      const c = await b.newContext({ viewport: phone ? { width: 390, height: 844 } : { width: 1200, height: 800 }, isMobile: phone, hasTouch: phone, acceptDownloads: true }); c.setDefaultTimeout(SLOW);
      await c.addInitScript(() => { const G = WebGL2RenderingContext.prototype as unknown as Record<string, unknown>, was = G.texSubImage3D as (...a: unknown[]) => void, w = window as unknown as { fines: number }; w.fines = 0; G.texSubImage3D = function (this: unknown, ...a: unknown[]) { if (a[5] === 33 && ++w.fines > 1) a[10] = new Float32Array((a[10] as Float32Array).length); was.apply(this, a); }; });
      const p = await c.newPage(), errs: string[] = []; p.on('pageerror', (e) => errs.push(e.message)); await p.goto(url); await open(p, 'grey.png', grey(150), /Đã mở/);
      const mid = (f: Buffer) => { const o = PNG.sync.read(f), i = ((o.height >> 1) * o.width + (o.width >> 1)) * 4; return o.data[i + 1]; };
      for (const name of ['Nhật trong trẻo', 'Chân dung Hàn', 'Fuji Velvia 50']) { await film(p, name); await p.waitForTimeout(900); const g = mid(await p.locator('#view').screenshot()); assert.ok(g > 60, `${phone} ${name}: ${g}`); if (phone) assert.equal(await p.evaluate(() => (window as unknown as { fines: number }).fines), 0); }
      assert.ok(mid((await save(p, '#savePhoto')).data) > 60); await load(p, ['c.png', 'd.png']);
      const got: Buffer[] = []; p.on('download', async (d) => { got.push(fs.readFileSync((await d.path())!)); }); await p.locator('#save').click(); await p.locator('#rollFormat').selectOption('png'); await p.locator('#saveRoll').click(); for (let i = 0; i < 900 && got.length < 2; i++) await p.waitForTimeout(200);
      assert.ok(got.length >= 2); for (const f of got) assert.ok(mid(f) > 60); assert.deepEqual(errs, []); await c.close();
    }
  });
  job('retest: the white picker takes back only itself, ends when something else is pressed; one press saves one look; 50% can be typed', async () => {
    const { p, done } = await page(); await open(p, 'a.png', grey(120), /Đã mở a/); await press(p, 'pickWhite'); assert.ok(await p.locator('#pickBar').isVisible()); await set(p, { contrast: 30 }); await p.locator('#pickCancel').click(); assert.equal(await p.locator('#contrast').inputValue(), '30');
    await press(p, 'pickWhite'); await film(p, 'Nhật trong trẻo'); assert.ok(await p.locator('#pickBar').isHidden()); assert.equal(await p.locator('.frame[aria-pressed=true]').getAttribute('title'), 'Nhật trong trẻo');
    await p.evaluate(() => { const k = document.getElementById('keepLook')!; k.click(); k.click(); }); assert.equal(await p.evaluate(() => [...document.querySelectorAll('.frame')].filter((f) => /^Nhật trong trẻo \d/.test((f as HTMLElement).title)).length), 1);
    await p.locator('.row:has(#strength) .value').click(); await p.keyboard.type('50%'); await p.keyboard.press('Enter'); assert.equal(await p.locator('#strength').inputValue(), '50');
    await p.locator('#hold').click(); assert.equal(await p.locator('#hold').getAttribute('aria-pressed'), 'true'); await p.locator('#compare').click(); assert.equal(await p.locator('#hold').getAttribute('aria-pressed'), 'false'); await done();
  });
  job('retest: a roll dropped or replaced in one tap comes back with its light and marks', async () => {
    const { p, done } = await page(); await load(p, ['c.png', 'd.png', 'e.png']); await p.locator('.shot').nth(1).click(); await p.waitForFunction(() => document.querySelector('#fileName')!.textContent === 'd.png'); await film(p, 'Kodak Gold 200'); await set(p, { exposure: 40 }); await p.locator('#toRoll').click(); await p.locator('.mark').nth(2).click();
    const same = async () => { await says(p, /Đã lấy lại cuộn 3 ảnh/); assert.equal(await p.locator('.shot').count(), 3); assert.equal(await p.locator('.mark[aria-pressed=true]').count(), 1); await p.locator('#rollBack').click(); assert.equal(await p.locator('#fileName').textContent(), 'd.png'); assert.equal(await p.locator('#exposure').inputValue(), '40'); assert.equal(await p.locator('.frame[aria-pressed=true]').getAttribute('title'), 'Kodak Gold 200'); await p.locator('#toRoll').click(); };
    await p.locator('#rollClear').click(); await p.locator('#toast button').click(); await same();
    await load(p, ['x.png', 'y.png']); const from = await p.evaluate(() => Date.now()); await p.locator('#toast button', { hasText: 'Lấy lại cuộn cũ' }).click(); await same();
    for (let i = 0, whole = false; !whole; i++) { assert.ok(i < 600, 'never stored'); await p.waitForTimeout(100); whole = await p.evaluate((from) => new Promise<boolean>((r) => { const o = indexedDB.open('film-look-lab', 1); o.onsuccess = () => { const g = o.result.transaction('roll').objectStore('roll').get('meta'); g.onsuccess = () => { o.result.close(); r(g.result?.shots.length === 3 && g.result.at >= from); }; }; }), from); }
    await p.reload(); await p.locator('#againOpen').click(); await says(p, /Đã mở lại cuộn 3 ảnh/); await done();
  });
  job('retest: see-through parts of a picture become white; an empty picture from the browser is refused', async () => {
    const { p, done } = await page(), i = new PNG({ width: 60, height: 40 }); for (let k = 0; k < i.data.length; k += 4) i.data.set((k / 4) % 60 < 30 ? [0, 0, 0, 0] : [90, 90, 90, 255], k);
    await open(p, 'clear.png', PNG.sync.write(i), /Đã mở clear/); await film(p, 'Gốc'); const o = PNG.sync.read((await save(p, '#savePhoto')).data); assert.ok(o.data[(20 * 60 + 10) * 4] > 250); assert.ok(Math.abs(o.data[(20 * 60 + 50) * 4] - 90) < 3);
    await p.evaluate(() => { const was = window.createImageBitmap; window.createImageBitmap = (async (...a: unknown[]) => { if (a[0] instanceof File) { const c = document.createElement('canvas'); c.width = 40; c.height = 30; return was(c); } return (was as (...a: unknown[]) => Promise<ImageBitmap>)(...a); }) as typeof was; });
    await open(p, 'cut.jpg', chart, /Không đọc được/); assert.equal(await p.locator('#fileName').textContent(), 'clear.png'); await done();
  });
  job('graphics taken away: the stage comes back, a roll being saved finishes', async () => {
    const c = await b.newContext({ viewport: { width: 1200, height: 800 }, acceptDownloads: true }); c.setDefaultTimeout(SLOW);
    await c.addInitScript(() => { const w = window as unknown as { gls: WebGL2RenderingContext[] }; w.gls = []; const was = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, ...a: unknown[]) { const g = (was as (...a: unknown[]) => unknown).apply(this, a); if (a[0] === 'webgl2' && g && !w.gls.includes(g as WebGL2RenderingContext)) w.gls.push(g as WebGL2RenderingContext); return g; } as typeof was; });
    const p = await c.newPage(), errs: string[] = []; p.on('pageerror', (e) => errs.push(e.message)); await p.goto(url); await open(p, 'chart.png', chart, /Đã mở/); await film(p, 'Kodak Gold 200'); await set(p, { grain: 0 }); const before = (await save(p, '#savePhoto')).data;
    await p.evaluate(() => { const w = window as unknown as { gls: WebGL2RenderingContext[]; lose: WEBGL_lose_context }; w.lose = w.gls[0].getExtension('WEBGL_lose_context')!; w.lose.loseContext(); }); await p.locator('#note').waitFor(); await p.evaluate(() => (window as unknown as { lose: WEBGL_lose_context }).lose.restoreContext()); await p.locator('#note').waitFor({ state: 'hidden' });
    await p.waitForTimeout(500); assert.ok((await save(p, '#savePhoto')).data.equals(before)); await load(p, ['a.png', 'b.png', 'c.png']); await p.waitForTimeout(800);
    const got: string[] = []; p.on('download', (d) => { got.push(d.suggestedFilename()); if (got.length === 1) void p.evaluate(() => { for (const g of (window as unknown as { gls: WebGL2RenderingContext[] }).gls.slice(1)) g.getExtension('WEBGL_lose_context')?.loseContext(); }); });
    await p.locator('#save').click(); await p.locator('#saveRoll').click(); await says(p, /Đã lưu 3\/3 ảnh/); for (let i = 0; i < 50 && got.length < 3; i++) await p.waitForTimeout(100); assert.equal(got.length, 3); assert.deepEqual(errs, []); await c.close();
  });
  job('place where the photo was taken: gone unless asked for', async () => {
    const { p, done } = await page(), [b64] = await jpegs(p, [[300, 200, '#888']]), j = Buffer.from(b64, 'base64'), t = Buffer.alloc(120), tag = (at: number, k: number, y: number, n: number, v: number) => { t.writeUInt16LE(k, at); t.writeUInt16LE(y, at + 2); t.writeUInt32LE(n, at + 4); t.writeUInt32LE(v, at + 8); };
    t.write('II'); t.writeUInt16LE(42, 2); t.writeUInt32LE(8, 4); t.writeUInt16LE(1, 8); tag(10, 0x8825, 4, 1, 26); t.writeUInt16LE(2, 26); tag(28, 1, 2, 2, 78); tag(40, 2, 5, 3, 60); for (const [i, v] of [987654, 1, 123457, 1, 765433, 1].entries()) t.writeUInt32LE(v, 60 + 4 * i);
    const len = t.length + 8, mark = Buffer.alloc(4); mark.writeUInt32LE(987654); const be = Buffer.alloc(4); be.writeUInt32BE(987654); const has = (d: Buffer) => d.includes(mark) || d.includes(be);
    await open(p, 'gps.jpg', Buffer.concat([j.subarray(0, 2), Buffer.from([0xff, 0xe1, len >> 8, len & 255]), Buffer.from('Exif\0\0'), t, j.subarray(2)]), /Đã mở/); assert.ok(!has((await save(p, '#savePhoto', 'jpeg')).data));
    await p.locator('#save').click(); assert.match((await p.locator('#saveSay').textContent())!, /xóa vị trí chụp/); if (!(await p.locator('#noPlace').isVisible())) await p.locator('#saveMore summary').click(); await p.locator('#noPlace').uncheck(); await p.locator('#closeSave').click(); assert.ok(has((await save(p, '#savePhoto', 'jpeg')).data)); await done();
  });
  job('an unfinished single photo comes back with its colour', async () => {
    const { p, done } = await page(); await open(p, 'chart.png', chart, /Đã mở/); await film(p, 'Kodak Kodachrome 64'); await set(p, { contrast: 22 }); await p.waitForTimeout(1500); await p.reload(); await p.locator('#again').waitFor(); assert.match((await p.locator('#againText').textContent())!, /^chart\.png/); await p.locator('#againOpen').click(); await says(p, /Đã mở lại chart/);
    assert.equal(await p.locator('#fileName').textContent(), 'chart.png'); assert.equal(await p.locator('#contrast').inputValue(), '22'); assert.equal(await p.locator('.frame[aria-pressed=true]').getAttribute('title'), 'Kodak Kodachrome 64'); await p.reload(); await p.locator('#againDrop').click(); await p.waitForTimeout(500); await p.reload(); await p.waitForTimeout(800); assert.ok(!(await p.locator('#again').isVisible())); await done();
  });
  job('copy and paste colour: the light of the photo stays', async () => {
    const { p, done } = await page(), v = (id: string) => p.locator('#' + id).inputValue(); assert.ok(await p.locator('#pasteLook').isDisabled()); await film(p, 'Kodak Kodachrome 64'); await set(p, { contrast: 30, exposure: 50 }); await p.locator('#copyLook').click(); await open(p, 'chart.png', chart, /Đã mở/); assert.equal(await v('exposure'), '0');
    await film(p, 'Gốc'); await set(p, { contrast: 0, exposure: -40 }); await p.locator('#pasteLook').click(); assert.deepEqual([await v('contrast'), await v('exposure')], ['30', '-40']); assert.equal(await p.locator('.frame[aria-pressed=true]').getAttribute('title'), 'Kodak Kodachrome 64'); await done();
  });
  job('the page may not talk to any other place', async () => {
    const { p, done } = await page(), rule = await p.locator('meta[http-equiv=Content-Security-Policy]').getAttribute('content'); assert.match(rule!, /default-src 'none'/); assert.ok(!rule!.includes('unsafe'));
    assert.equal(await p.evaluate(() => fetch('https://example.invalid/').then(() => 'sent', (e) => e.name)), 'TypeError'); assert.equal(await p.evaluate(() => new Promise((r) => { document.addEventListener('securitypolicyviolation', (e) => r(e.effectiveDirective)); const i = new Image(); i.src = 'https://example.invalid/x.png'; })), 'img-src'); await done();
  });
  job('settings of the version before are taken over and left in place', async () => {
    const c = await b.newContext({ viewport: { width: 1200, height: 800 } }); c.setDefaultTimeout(SLOW); await c.addInitScript(() => { if (localStorage.getItem('seeded')) return; localStorage.setItem('seeded', '1'); localStorage.setItem('fll.look', JSON.stringify({ film: 'kodak-gold-200', strength: 80, contrast: 12, grain: 25 })); localStorage.setItem('fll.looks', JSON.stringify([{ name: 'Cũ <img src=x>', look: { film: 'fuji-velvia-50', temp: 10 } }])); localStorage.setItem('fll.favs', '["kodak-gold-200"]'); });
    const p = await c.newPage(), errs: string[] = []; p.on('pageerror', (e) => errs.push(e.message)); await p.goto(url); assert.equal(await p.locator('.frame[aria-pressed=true]').getAttribute('title'), 'Kodak Gold 200'); assert.deepEqual([await p.locator('#strength').inputValue(), await p.locator('#contrast').inputValue(), await p.locator('#grain').inputValue()], ['80', '12', '25']);
    assert.equal(await p.locator('#mine li').count(), 1); assert.equal(await p.locator('#mine img,.frame img').count(), 0); await set(p, { contrast: 40 }); assert.match((await p.evaluate(() => localStorage.getItem('fll.look')))!, /"contrast":12/); assert.deepEqual(errs, []); await c.close();
  });
  job('white point: a tap takes the cast away; cancel puts it back', async () => {
    const { p, done } = await page(); await open(p, 'cast.png', png(300, 200, () => [180, 160, 145]), /Đã mở/); const t = () => p.locator('#temp').inputValue(); await p.locator('#pickWhite').click(); await p.locator('#stage').click(); assert.ok(+(await t()) < 0); assert.ok(await p.locator('#loupe').isVisible()); await p.locator('#pickCancel').click(); assert.equal(await t(), '0');
    await p.locator('#pickWhite').click(); await p.locator('#stage').click(); await p.locator('#pickDone').click(); assert.ok(!(await p.locator('#loupe').isVisible())); const d = PNG.sync.read((await save(p, '#savePhoto')).data).data; assert.ok(Math.max(d[0], d[1], d[2]) - Math.min(d[0], d[1], d[2]) <= 4, [...d.subarray(0, 3)].join()); await done();
  });
  job('curves and colour wheels: drag, keys, undo', async () => {
    const { p, done } = await page(); await open(p, 'chart.png', chart, /Đã mở/); const px = async () => (await save(p, '#savePhoto')).data.toString('base64'), a = await px();
    await p.locator('[data-of=curve] .fold').click(); const q = (await p.locator('#curve').boundingBox())!; await p.mouse.move(q.x + q.width / 2, q.y + q.height / 2); await p.mouse.down(); await p.mouse.move(q.x + q.width / 2, q.y + q.height / 3, { steps: 4 }); await p.mouse.up(); const curved = await px(); assert.notEqual(curved, a); await p.locator('#undo').click(); assert.equal(await px(), a); await p.locator('[data-of=curve] .fold').click();
    await p.locator('[data-of=wheels] .fold').click(); const w = (await p.locator('#wheel').boundingBox())!; await p.mouse.move(w.x + w.width / 2, w.y + w.height / 2); await p.mouse.down(); await p.mouse.move(w.x + w.width * 0.85, w.y + w.height / 2, { steps: 4 }); await p.mouse.up(); assert.ok(+(await p.locator('#wheelAmount').inputValue()) > 40); assert.notEqual(await px(), a); await p.locator('#undo').click(); assert.equal(await px(), a); await done();
  });
  job('for posting: 4:5 cut, whole with a border, WebP; the choice is remembered', async () => {
    const { p, done } = await page(); await open(p, 'big.png', png(1800, 1200, (x) => (x < 900 ? [200, 0, 0] : [0, 0, 200])), /Đã mở/); await p.locator('#save').click(); await p.locator('#saveKind [data-id=social]').click(); const get = async () => { const d = p.waitForEvent('download'); await p.locator('#savePhoto').click(); const f = await d; return { name: f.suggestedFilename(), data: fs.readFileSync((await f.path())!) }; };
    await p.locator('#saveMore summary').click(); await p.locator('#format').selectOption('png'); let o = PNG.sync.read((await get()).data); assert.deepEqual([o.width, o.height], [960, 1200]); near(o, 5, 600, [200, 0, 0], 2); near(o, 955, 600, [0, 0, 200], 2);
    await p.waitForFunction(() => !document.querySelector('dialog[open]')); await p.locator('#save').click(); await p.locator('#border').check(); o = PNG.sync.read((await get()).data); assert.deepEqual([o.width, o.height], [1080, 1350]); near(o, 5, 675, [255, 255, 255], 0); near(o, 100, 675, [200, 0, 0], 2);
    await p.waitForFunction(() => !document.querySelector('dialog[open]')); await p.locator('#save').click(); await p.locator('#format').selectOption('webp'); const f = await get(); assert.match(f.name, /\.webp$/); assert.equal(f.data.toString('latin1', 8, 12), 'WEBP'); await p.reload(); await p.locator('#save').click(); assert.equal(await p.locator('#format').inputValue(), 'webp'); await done();
  });
  job('finding a look: shelves, scenes, search without marks, information, history', async () => {
    const { p, done } = await page(), chosen = () => p.locator('.frame[aria-pressed=true]').getAttribute('title'); await p.setViewportSize({ width: 1440, height: 900 }); await p.locator('#shelves [data-id=japan]').click(); assert.ok((await p.locator('.frame:visible').count()) > 4); await p.locator('#scene').selectOption('scene:night'); assert.ok((await p.locator('.frame:visible').count()) > 2);
    await p.locator('#toAll').click(); assert.ok((await p.locator('#allList button').count()) >= 92); await p.locator('#search').fill('hong kong dem'); const n = await p.locator('#allList button').count(); assert.ok(n > 0 && n < 20, String(n)); const name = await p.locator('#allList button').first().textContent(); await p.locator('#allList button').first().click(); assert.equal(await chosen(), name);
    await p.locator('#about').click(); assert.equal(await p.locator('#infoTitle').textContent(), name); assert.match((await p.locator('#infoNote').textContent())!, /không phải giả lập chính thức/); await p.locator('#infoClose').click();
    await set(p, { contrast: 20 }); await set(p, { fade: 30 }); await p.locator('section:has(#steps) .fold').click(); assert.deepEqual((await p.locator('#steps button').allTextContents()).slice(0, 2), ['Đen phai 30', 'Tương phản +20']); await p.locator('#steps button').nth(2).click(); assert.equal(await p.locator('#contrast').inputValue(), '0'); assert.equal(await chosen(), name); await press(p, 'resetAll'); assert.equal(await chosen(), 'Gốc'); await done();
  });
  // ---- faults found by the code review
  const phone = async (share: 'needs a tap' | 'works') => {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1' }); c.setDefaultTimeout(SLOW); const p = await c.newPage();
    await p.addInitScript((first) => { const w = window as unknown as { shared: File[]; tries: number }; w.shared = []; w.tries = 0; Object.defineProperty(navigator, 'canShare', { value: () => true }); Object.defineProperty(navigator, 'share', { value: async (d: ShareData) => { if (first === 'needs a tap' && !w.tries++) throw new DOMException('', 'NotAllowedError'); w.shared.push(...d.files!); } }); }, share);
    await p.goto(url); return { p, c, shared: () => p.evaluate(async () => { const l = (window as unknown as { shared: File[] }).shared; return Promise.all(l.map(async (f) => ({ name: f.name, text: [...new Uint8Array(await f.arrayBuffer())].map((n) => String.fromCharCode(n)).join('') }))); }) };
  };
  const gpsJpeg = (b64: string) => { const j = Buffer.from(b64, 'base64'), t = Buffer.alloc(120), tag = (at: number, k: number, y: number, n: number, v: number) => { t.writeUInt16LE(k, at); t.writeUInt16LE(y, at + 2); t.writeUInt32LE(n, at + 4); t.writeUInt32LE(v, at + 8); }; t.write('II'); t.writeUInt16LE(42, 2); t.writeUInt32LE(8, 4); t.writeUInt16LE(1, 8); tag(10, 0x8825, 4, 1, 26); t.writeUInt16LE(2, 26); tag(28, 1, 2, 2, 78); tag(40, 2, 5, 3, 60); for (const [i, v] of [987654, 1, 123457, 1, 765433, 1].entries()) t.writeUInt32LE(v, 60 + 4 * i); return Buffer.concat([j.subarray(0, 2), Buffer.from([0xff, 0xe1, 0, 128]), Buffer.from('Exif\0\0'), t, j.subarray(2)]); };
  const place = Buffer.alloc(4); place.writeUInt32LE(987654); const placed = (t: string) => { const d = Buffer.from(t, 'latin1'); return d.includes(place) || d.includes(Buffer.from(place).reverse()); };
  job('review C1: photos of a roll never mix while the sheet is redrawn', async () => {
    const { p, done } = await page(), shade = (v: number) => png(2400, 1600, () => [v, v, v]), names = ['a.png', 'b.png', 'c.png'], want = [60, 200, 120]; await p.locator('#file').setInputFiles(names.map((name, i) => ({ name, mimeType: 'image/png', buffer: shade(want[i]) }))); await says(p, /Cuộn film có 3 ảnh/); await film(p, 'Gốc');
    const got: Record<string, Buffer> = {}; p.on('download', async (d) => { got[d.suggestedFilename()] = fs.readFileSync((await d.path())!); }); await p.locator('#save').click(); await p.locator('#pickAll').click(); await p.locator('#rollFormat').selectOption('png');
    await p.evaluate(() => { setInterval(() => document.querySelector<HTMLElement>('.frame[aria-pressed=true]')!.click(), 5); }); await p.locator('#saveRoll').click(); for (let i = 0; i < 900 && Object.keys(got).length < 3; i++) await p.waitForTimeout(100);
    for (const [i, n] of names.entries()) { const o = PNG.sync.read(got[`0${i + 1}-${n[0]}-look.png`]); let worst = 0; for (let k = 0; k < o.data.length; k += 4 * 97) worst = Math.max(worst, Math.abs(o.data[k] - want[i])); assert.ok(o.width === 2400 && worst <= 1, `${n} off by ${worst}`); } await done();
  });
  job('review: iPhone that wants a second tap; a place unticked late is gone', async () => {
    const one = await phone('needs a tap'), raw = gpsJpeg((await jpegs(one.p, [[300, 200, '#888']]))[0]), files = ['a.jpg', 'b.jpg'].map((name) => ({ name, mimeType: 'image/jpeg', buffer: raw }));
    await one.p.locator('#file').setInputFiles(files); await says(one.p, /Cuộn film có 2 ảnh/); await one.p.locator('.mark').first().tap(); await one.p.locator('#save').tap(); await one.p.locator('#saveRoll').tap(); await one.p.locator('#saveRoll', { hasText: 'Chia sẻ 1 ảnh' }).tap(); await says(one.p, /Đã chia sẻ 1 ảnh/); assert.deepEqual((await one.shared()).map((f) => f.name), ['01-a-look.jpg']); await one.c.close();
    const two = await phone('works'); await two.p.locator('#file').setInputFiles(files); await says(two.p, /Cuộn film có 2 ảnh/); await two.p.locator('#save').tap(); await two.p.locator('#rollPlace').uncheck(); await two.p.locator('#saveRoll').tap(); await two.p.locator('#saveRoll', { hasText: 'Chia sẻ 2 ảnh' }).waitFor(); await two.p.locator('#rollPlace').check();
    await two.p.locator('#saveRoll', { hasText: 'Lưu 2 ảnh' }).tap(); await two.p.locator('#saveRoll', { hasText: 'Chia sẻ 2 ảnh' }).tap(); await says(two.p, /Đã chia sẻ 2 ảnh/); const l = await two.shared(); assert.equal(l.length, 2); assert.ok(l.every((f) => !placed(f.text))); await two.c.close();
  });
  job('review: light stays with its photo or its roll', async () => {
    const { p, done } = await page(), v = () => p.locator('#exposure').inputValue(); await open(p, 'one.png', grey(100), /Đã mở one/); await set(p, { exposure: 100 }); await load(p, ['a.png', 'b.png']); await becomes(p, [100, 100]); await view(p, 0, 'a.png'); await p.locator('#scope [data-id=all]').click(); await set(p, { exposure: 100 }); await p.locator('#toRoll').click(); await becomes(p, [up, up]);
    await open(p, 'two.png', grey(50), /Đã mở two/); assert.equal(await v(), '0'); await p.locator('#toRoll').click(); await becomes(p, [up, up]); await view(p, 1, 'b.png'); assert.equal(await p.locator('#exposure').inputValue(), '100');
    // a step button pressed just before leaving is kept and can be undone
    await p.locator('#scope [data-id=one]').click(); await p.locator('.row:has(#exposure) .nudge').last().click(); await p.keyboard.press('PageUp'); await p.waitForFunction(() => document.querySelector('#fileName')!.textContent === 'a.png'); assert.equal(await v(), '0'); await p.keyboard.press('PageDown'); await p.waitForFunction(() => document.querySelector('#fileName')!.textContent === 'b.png'); assert.equal(await v(), '5'); await p.locator('#undo').click(); assert.equal(await v(), '0');
    // letting go of the roll keeps the photo on the stage, as one of its own, with the light it had
    await set(p, { exposure: 40 }); await p.locator('#toRoll').click(); await p.locator('#rollClear').click(); assert.ok(!(await p.locator('#scope').isVisible())); assert.equal(await v(), '140'); await set(p, { contrast: 9 }); await p.waitForTimeout(1200); await p.reload(); await p.locator('#again').waitFor(); assert.match((await p.locator('#againText').textContent())!, /^b\.png/); await done();
  });
  job('review: white point ignores the buttons and ends with its photo', async () => {
    const { p, done } = await page(), t = () => p.locator('#temp').inputValue(); await open(p, 'cast.png', png(300, 200, () => [150, 160, 190]), /Đã mở/); await set(p, { exposure: 30 }); await p.locator('#pickWhite').click();
    await p.evaluate(() => { const d = document.querySelector('#pickDone')!, q = d.getBoundingClientRect(), at = (t: string, x: number) => d.dispatchEvent(new PointerEvent(t, { pointerId: 5, pointerType: 'touch', clientX: q.left + x, clientY: q.top + 9, bubbles: true })); at('pointerdown', 9); at('pointermove', 12); at('pointerup', 12); }); assert.equal(await t(), '0');
    await open(p, 'next.png', grey(100), /Đã mở next/); assert.ok(!(await p.locator('#pickBar').isVisible())); assert.deepEqual([await t(), await p.locator('#exposure').inputValue()], ['0', '0']); await done();
  });
  job('review: saved looks are not overwritten by an automatic name; a newcomer keeps what was set', async () => {
    const { p, done } = await page(), names = () => p.locator('#mine li button:first-child').allTextContents(); await set(p, { contrast: 12 }); await open(p, 'chart.png', chart, /Đã mở/); assert.equal(await p.locator('#contrast').inputValue(), '12'); await film(p, 'Gốc');
    const again = async () => { await p.waitForTimeout(800); await press(p, 'keepLook'); }; await press(p, 'keepLook'); await again(); assert.deepEqual(await names(), ['Look 2', 'Look 1']); await p.locator('#mine li:last-child button:last-child').evaluate((e) => (e as HTMLElement).click()); await again(); assert.deepEqual(await names(), ['Look 3', 'Look 2']);
    // arrows walk through saved looks too
    await p.locator('#shelves [data-id=mine]').click(); await p.locator('#stage').click(); await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight'); assert.equal(await p.locator('.frame[aria-pressed=true]').getAttribute('title'), 'Look 2'); await done();
  });
  job('review: keys in groups, closing the page of looks, a lifted curve', async () => {
    const { p, done } = await page(), chosen = () => p.locator('.frame[aria-pressed=true]').getAttribute('title'); await open(p, 'black.png', png(64, 64, () => [0, 0, 0]), /Đã mở/); await film(p, 'Kodak Gold 200'); await p.locator('#panel section:has(#grain) .fold').click(); await p.locator('#grains [data-id=film]').focus(); await p.keyboard.press('ArrowRight'); assert.equal(await p.locator('#grains [data-id=soft]').getAttribute('aria-checked'), 'true'); assert.equal(await chosen(), 'Kodak Gold 200');
    await p.locator('#toAll').click(); await p.locator('#allClose').click(); assert.equal(await p.locator('dialog[open]').count(), 0); await take(p, { ...neutral(), ...still0, curves: { ...neutral().curves, all: [20, 20, 255, 255] } }); assert.ok(Math.abs(PNG.sync.read((await save(p, '#savePhoto')).data).data[0] - 20) <= 1); await done();
  });
  job('review: two open pages do not destroy each other\'s work', async () => {
    const c = await b.newContext({ viewport: { width: 1200, height: 800 } }); c.setDefaultTimeout(SLOW); const a = await c.newPage(), q = await c.newPage(); await a.goto(url); await q.goto(url); const titles = (p: Page) => p.locator('.shot').evaluateAll((l) => l.map((e) => (e as HTMLElement).title));
    await press(a, 'keepLook'); await a.locator('#lookName').evaluate((e) => { (e as HTMLInputElement).value = 'Trang A'; }); await press(a, 'keepLook'); await q.locator('#lookName').evaluate((e) => { (e as HTMLInputElement).value = 'Trang B'; }); await press(q, 'keepLook'); await a.locator('#mine li').nth(2).waitFor({ state: 'attached' }); const names = await a.evaluate(() => JSON.parse(localStorage.getItem('fll.v2.looks')!).map((s: { name: string }) => s.name)); assert.ok(names.includes('Trang A') && names.includes('Trang B') && names.length === 3, String(names));
    await open(a, 'a.png', chart, /Đã mở a/); await open(q, 'q.png', chart, /Đã mở q/); await a.waitForTimeout(300); await set(a, { contrast: 44 }); await says(a, /trang Film Look Lab khác/); await set(q, { contrast: 7 }); await q.waitForTimeout(900);
    const r = await c.newPage(); await r.goto(url); await r.locator('#again').waitFor(); assert.match((await r.locator('#againText').textContent())!, /^q\.png/); await r.locator('#againOpen').click(); await says(r, /Đã mở lại q/); assert.equal(await r.locator('#contrast').inputValue(), '7'); await r.close();
    const written = async (p: Page, n: number) => { for (let i = 0; i < 200; i++) { if ((await p.evaluate(() => new Promise<number>((r) => { const o = indexedDB.open('film-look-lab', 1); o.onsuccess = () => { const g = o.result.transaction('roll').objectStore('roll').get('meta'); g.onsuccess = () => { o.result.close(); r(g.result?.shots.length ?? 0); }; }; }))) === n) return; await p.waitForTimeout(100); } assert.fail('never stored'); };
    await a.bringToFront(); await load(a, ['a1.png', 'a2.png']); await written(a, 2); await q.bringToFront(); await load(q, ['q1.png', 'q2.png', 'q3.png']); await written(q, 3); await a.bringToFront(); await a.locator('.mark').first().click(); await says(a, /Cuộn đang dở nay được giữ ở một trang/); await a.locator('#rollClear').click(); await a.waitForTimeout(400);
    const s = await c.newPage(); await s.goto(url); await s.locator('#again').waitFor(); await press(s, 'rollAgain'); // the photo page A went on with is newer and offered first; the roll is still there
    await says(s, /Đã mở lại cuộn 3 ảnh/); assert.deepEqual(await titles(s), ['q1.png', 'q2.png', 'q3.png']); await c.close();
  });
  // ---- faults found when the fixes were checked again
  /** Photos open late, as on a slow phone. */
  const slowly = (p: Page, ms: number) => p.evaluate((n) => { const w = window as unknown as { real?: typeof createImageBitmap }; const real = (w.real ??= window.createImageBitmap.bind(window)); window.createImageBitmap = (async (...a: Parameters<typeof createImageBitmap>) => { if (a[0] instanceof Blob) await new Promise((r) => setTimeout(r, n)); return real(...a); }) as typeof createImageBitmap; }, ms);
  /** Photos stay unopened until `free`, however slow the computer is. */
  const gate = (p: Page) => p.evaluate(() => { const w = window as unknown as { real?: typeof createImageBitmap; free: () => void }, real = (w.real ??= window.createImageBitmap.bind(window)), shut = new Promise<void>((r) => { w.free = r; }); window.createImageBitmap = (async (...a: Parameters<typeof createImageBitmap>) => { if (a[0] instanceof Blob) await shut; return real(...a); }) as typeof createImageBitmap; }), free = (p: Page) => p.evaluate(() => (window as unknown as { free: () => void }).free());
  const named = (p: Page, n: string) => p.waitForFunction((q) => document.querySelector('#fileName')!.textContent === q, n), grip = async (p: Page, id: string) => { const l = p.locator(`.track:has(#${id})`); await l.scrollIntoViewIfNeeded(); const r = (await l.boundingBox())!, y = r.y + r.height / 2; await p.mouse.move(r.x + r.width / 2, y); await p.mouse.down(); await p.mouse.move(r.x + r.width * 0.75, y, { steps: 4 }); return () => p.mouse.move(r.x + r.width * 0.9, y, { steps: 4 }); };
  job('recheck: a slider still held when the next photo comes belongs to the photo before', async () => {
    const { p, done } = await page(), v = (id: string) => p.locator('#' + id).inputValue(); await load(p, ['a.png', 'b.png']); await view(p, 0, 'a.png'); await gate(p);
    await p.keyboard.press('PageDown'); const more = await grip(p, 'exposure'), held = await v('exposure'); assert.ok(+held > 50, held); assert.equal(await p.locator('#fileName').textContent(), 'a.png'); await free(p); await named(p, 'b.png'); await more(); await p.mouse.up(); assert.equal(await v('exposure'), '0');
    await p.keyboard.press('PageUp'); await named(p, 'a.png'); assert.equal(await v('exposure'), held); await p.locator('#undo').click(); assert.equal(await v('exposure'), '0');
    await open(p, 'one.png', grey(90), /Đã mở one/); await p.locator('#panel section:has(#contrast) .fold').click(); await gate(p); await p.locator('#file').setInputFiles({ name: 'two.png', mimeType: 'image/png', buffer: grey(60) }); const again = await grip(p, 'contrast'), c = await v('contrast'); assert.ok(+c > 20, c); await free(p); await named(p, 'two.png'); await again(); await p.mouse.up(); assert.equal(await v('contrast'), c); await p.locator('#undo').click(); assert.equal(await v('contrast'), '0'); await done();
  });
  job('recheck: undo right after a step button can be redone', async () => {
    const { p, done } = await page(), v = () => p.locator('#exposure').inputValue(), plus = p.locator('.row:has(#exposure) .nudge').last(); await open(p, 'a.png', grey(90), /Đã mở a/); await set(p, { contrast: 9 }); /* so that undo is ready at once */ await plus.click(); await p.locator('#undo').click(); assert.equal(await v(), '0'); await p.locator('#redo').click(); assert.equal(await v(), '5');
    await p.locator('#undo').click(); await plus.click(); await p.keyboard.press('Control+y'); assert.equal(await v(), '5'); assert.ok(await p.locator('#redo').isDisabled()); await done();
  });
  job('recheck: a photo taken up again and closed at once keeps its light', async () => {
    const { p, done } = await page(); await open(p, 'a.png', grey(90), /Đã mở a/); await set(p, { exposure: 60 }); await p.waitForTimeout(900); await p.reload();
    // every state written from now on must hold the light
    await p.evaluate(() => { const w = window as unknown as { seen: number[] }; w.seen = []; const real = IDBObjectStore.prototype.put; IDBObjectStore.prototype.put = function (this: IDBObjectStore, ...a: [unknown, IDBValidKey?]) { if (a[1] === 'state') w.seen.push((a[0] as { look: { exposure: number } }).look.exposure); return real.apply(this, a); }; });
    await p.locator('#againOpen').click(); await says(p, /Đã mở lại a/); await p.waitForTimeout(800); const seen = await p.evaluate(() => (window as unknown as { seen: number[] }).seen); assert.ok(seen.length && seen.every((n) => n === 60), seen.join()); assert.equal(await p.locator('#exposure').inputValue(), '60'); await done();
  });
  job('recheck: a new roll leaves no steps of the old one', async () => {
    const { p, done } = await page(); await load(p, ['a.png', 'b.png']); await view(p, 0, 'a.png'); await set(p, { exposure: 40 }); await set(p, { saturation: 9 }); await load(p, ['c.png', 'd.png']); const l = await p.locator('#steps button').allTextContents(); assert.ok(l.length && !l.some((t) => /kiểu 0/.test(t)), l.join()); await done();
  });
  job('recheck: a project read late does not cover the photo opened after it', async () => {
    const { p, done } = await page(); await open(p, 'a.png', grey(200), /Đã mở a/); await film(p, 'Gốc'); await slowly(p, 1500); const n = await p.evaluate(() => { (window as unknown as { kept: number }).kept = 0; return 0; }); assert.equal(n, 0);
    await p.locator('#lookFile').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ app: 'film-look-lab', version: 2, look: neutral(), crop: null, photo: 'a' })) }); await p.waitForTimeout(200); await slowly(p, 0); await open(p, 'b.png', grey(50), /Đã mở b/); await p.waitForTimeout(1800);
    const o = PNG.sync.read((await save(p, '#savePhoto')).data); assert.ok(Math.abs(o.data[0] - 50) <= 1, String(o.data[0])); await done();
  });
  job('recheck: iPhone, contact sheet with no photo chosen can still be shared', async () => {
    const f = await phone('needs a tap'); await f.p.locator('#file').setInputFiles(['a.png', 'b.png'].map((name) => ({ name, mimeType: 'image/png', buffer: grey(90) }))); await says(f.p, /Cuộn film có 2 ảnh/); await f.p.locator('#save').tap(); await f.p.locator('#pickNone').tap(); await f.p.locator('#saveSheet').tap(); await f.p.locator('#saveRoll:enabled', { hasText: 'Chia sẻ 1 ảnh' }).tap(); await says(f.p, /Đã chia sẻ 1 ảnh/); assert.match((await f.shared())[0].name, /^contact-sheet/); await f.c.close();
  });
  job('recheck: a stored roll whose photos are gone is offered once', async () => {
    const { p, done } = await page(), keys = (wipe: boolean) => p.evaluate((w) => new Promise<number>((r) => { const o = indexedDB.open('film-look-lab', 1); o.onsuccess = () => { const s = o.result.transaction('roll', 'readwrite').objectStore('roll'), k = s.getAllKeys(); k.onsuccess = () => { if (w) for (const x of k.result) if (x !== 'meta') s.delete(x); s.transaction.oncomplete = () => { o.result.close(); r(k.result.length); }; }; }; }), wipe);
    await load(p, ['a.png', 'b.png']); for (let i = 0; i < 200 && (await keys(false)) < 3; i++) await p.waitForTimeout(100); await keys(true); await p.reload(); await p.locator('#againOpen').click(); await says(p, /đã xóa cuộn này/); for (let i = 0; i < 100 && (await keys(false)); i++) await p.waitForTimeout(100); assert.equal(await keys(false), 0); await done();
  });
  job('recheck: the page of all looks fills up while it is open', async () => {
    const { p, done } = await page(); await p.reload(); await p.evaluate(() => document.querySelector<HTMLElement>('#toAll')!.click()); await p.waitForFunction(() => { const l = [...document.querySelectorAll<HTMLCanvasElement>('#allList canvas')]; return l.length > 80 && l.every((c) => c.getContext('2d')!.getImageData(100, 68, 1, 1).data[3] === 255); }); await done();
  });
  // ---- faults found by the testers
  job('tester: looking at the original ends with the next change, and before saving', async () => {
    const { p, done } = await page(), on = () => p.locator('#hold').getAttribute('aria-pressed'), look = async () => { await p.locator('#hold').click(); assert.equal(await on(), 'true'); assert.ok(await p.locator('#untouched').isVisible()); }; await open(p, 'a.png', chart, /Đã mở a/);
    assert.equal(await p.locator('#hold').evaluate((e) => getComputedStyle(e).backgroundColor === getComputedStyle(e).color), false);
    await look(); await p.locator('#hold').hover(); assert.equal(await p.locator('#hold').evaluate((e) => getComputedStyle(e).backgroundColor), 'rgb(255, 255, 255)'); await film(p, 'Kodak Gold 200'); assert.equal(await on(), 'false'); assert.ok(!(await p.locator('#untouched').isVisible()));
    await look(); await set(p, { exposure: 30 }); assert.equal(await on(), 'false'); await look(); await p.locator('#undo').click(); assert.equal(await on(), 'false'); await look(); await p.locator('#save').click(); assert.equal(await on(), 'false'); await done();
  });
  job('tester: the original stays on after a step button pressed just before', async () => {
    const { p, done } = await page(); await open(p, 'a.png', chart, /Đã mở a/); await p.locator('.row:has(#exposure) .nudge').last().click(); await p.locator('#hold').click(); await p.waitForTimeout(1200); assert.equal(await p.locator('#hold').getAttribute('aria-pressed'), 'true'); await done();
  });
  job('tester: an unfinished photo can be let go of when small storage is blocked', async () => {
    const { p, done } = await page(); await open(p, 'a.png', grey(90), /Đã mở a/); await set(p, { exposure: 20 }); await p.waitForTimeout(900); await p.addInitScript(() => { Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('', 'SecurityError'); } }); }); await p.reload(); await p.locator('#againDrop').click(); await p.waitForTimeout(400); await p.reload(); await p.waitForTimeout(800); assert.ok(!(await p.locator('#again').isVisible())); await done();
  });
  job('portrait: grain is quieter on skin, and edits that come along are told', async () => {
    const { p, done } = await page(), side = png(600, 400, (x) => (x < 300 ? [205, 160, 135] : [166, 166, 166])); await open(p, 'a.png', side, /Đã mở a/); await film(p, 'Gốc'); await set(p, { grain: 60, grainSize: 60 }); const o = PNG.sync.read((await save(p, '#savePhoto')).data);
    const sd = (x0: number) => { let s = 0, q = 0, n = 0; for (let y = 20; y < 380; y++) for (let x = x0; x < x0 + 260; x++) { const v = o.data[4 * (y * o.width + x) + 1]; s += v; q += v * v; n++; } return Math.sqrt(q / n - (s / n) ** 2); }, skin = sd(20), wall = sd(320); assert.ok(skin > 0.15 * wall && skin < 0.65 * wall, `${skin} ${wall}`);
    await open(p, 'b.png', grey(90), /chỉnh tay của ảnh trước/); await done();
  });
  job('people: hand edits that come along can be dropped, saving starts from the whole photo, PNG names its colours', async () => {
    const { p, done } = await page(), v = (id: string) => p.locator('#' + id).inputValue(); await open(p, 'a.png', grey(90), /Đã mở a/); await film(p, 'Nhật trong trẻo'); await set(p, { contrast: 30, exposure: 20 });
    await film(p, 'Điện ảnh Hong Kong'); await says(p, /Chỉnh tay của bạn vẫn đi theo/); await p.locator('#toast button').click(); assert.equal(await v('contrast'), '0'); assert.equal(await v('exposure'), '20'); assert.equal(await p.locator('.frame[aria-pressed=true]').getAttribute('title'), 'Điện ảnh Hong Kong');
    await set(p, { contrast: 15 }); await film(p, 'Gốc'); await says(p, /Đã bỏ look/); await p.locator('#toast button').click(); assert.deepEqual([await v('contrast'), await v('exposure')], ['0', '0']); await p.locator('#toast button').click(); assert.equal(await v('contrast'), '15');
    await p.locator('#save').click(); await p.locator('#saveKind [data-id=social]').click(); await p.locator('#closeSave').click(); await open(p, 'b.png', grey(60), /Đã mở b/); await p.locator('#save').click(); assert.equal(await p.locator('#saveKind [data-id=full]').getAttribute('aria-checked'), 'true'); await p.locator('#closeSave').click();
    const f = (await save(p, '#savePhoto')).data; assert.equal(f.subarray(37, 41).toString('latin1'), 'sRGB'); PNG.sync.read(f); await done();
  });
  job('people: no camera data in the file when asked', async () => {
    const { p, done } = await page(), [b64] = await jpegs(p, [[960, 640, '#406080']]); await open(p, 'DSC_1.JPG', withExif(b64, '2026:12:23 17:05:09'), /Đã mở/); const kept = (await save(p, '#savePhoto', 'jpeg')).data; assert.ok(kept.includes(Buffer.from('Exif'))); await p.locator('#save').click(); await p.locator('#noInfo').check(); await p.locator('#closeSave').click();
    const bare = (await save(p, '#savePhoto', 'jpeg')).data; assert.ok(!bare.includes(Buffer.from('Exif'))); await done();
  });
  job('people: the photo on the stage joins the roll as it is, tabs stay put, glass filters in black and white', async () => {
    const { p, done } = await page(), v = (id: string) => p.locator('#' + id).inputValue(); await open(p, 'a.png', grey(90), /Đã mở a/); const at = async () => (await p.locator('#shelves [data-id=hongkong]').boundingBox())!.x, x = await at(); await film(p, 'Hàn hằng ngày'); assert.equal(await at(), x);
    await set(p, { exposure: 40 }); await p.locator('#toRoll').click(); const c = p.waitForEvent('filechooser'); await p.locator('#rollWith').click(); await (await c).setFiles([{ name: 'b.png', mimeType: 'image/png', buffer: grey(60) }]); await says(p, /Cuộn film có 2 ảnh/); assert.match((await p.locator('.shot').first().textContent())!, /0,40/); assert.ok(!/0,40/.test((await p.locator('.shot').nth(1).textContent())!));
    await p.locator('.shot').first().click(); await p.waitForFunction(() => document.querySelector('#fileName')!.textContent === 'a.png'); assert.equal(await p.locator('.frame[aria-pressed=true]').getAttribute('title'), 'Hàn hằng ngày');
    await p.locator('#panel section:has(#mixLight) .fold').click(); assert.ok(!(await p.locator('#lens').isVisible())); await film(p, 'Xám giàu'); await p.locator('#lens [data-id=red]').click(); assert.equal(await v('mixLight'), '100'); await p.locator('#lens [data-id=none]').click(); assert.equal(await v('mixLight'), '0');
    await p.locator('#hold').click(); await p.locator('#toOriginal').click(); assert.equal(await p.locator('.frame[aria-pressed=true]').getAttribute('title'), 'Gốc'); assert.equal(await p.locator('#hold').getAttribute('aria-pressed'), 'false'); await done();
  });
  job('acceptance: a roll saved without camera data has none, and the choice is shared', async () => {
    const { p, done } = await page(), b = await jpegs(p, [[300, 200, '#406080'], [300, 200, '#806040']]); await p.locator('#rollFiles').setInputFiles(b.map((x, i) => ({ name: `R${i}.JPG`, mimeType: 'image/jpeg', buffer: withExif(x, '2026:12:23 17:05:09') }))); await says(p, /Cuộn film có 2 ảnh/);
    const take = async () => { const got: Buffer[] = [], on = async (d: import('playwright-core').Download) => { got.push(fs.readFileSync((await d.path())!)); }; p.on('download', on); await p.locator('#save').click(); await p.locator('#pickAll').click(); await p.locator('#saveRoll').click(); for (let i = 0; i < 300 && got.length < 2; i++) await p.waitForTimeout(100); p.off('download', on); assert.equal(got.length, 2); await p.waitForFunction(() => !document.querySelector('dialog[open]')); return got; };
    assert.ok((await take()).every((g) => g.includes('Exif'))); await p.locator('#save').click(); await p.locator('#rollInfo').check(); await p.locator('#closeRoll').click(); assert.ok((await take()).every((g) => !g.includes('Exif')));
    await p.reload(); await p.locator('#save').click(); assert.ok(await p.locator('#noInfo').isChecked()); await done();
  });
  job('acceptance: a photo edited beside an older roll is the one offered, and the roll below it', async () => {
    const { p, done } = await page(); await p.locator('#rollFiles').setInputFiles([1, 2].map((i) => ({ name: `R${i}.png`, mimeType: 'image/png', buffer: grey(50 * i) }))); await says(p, /Cuộn film có 2 ảnh/); await p.waitForTimeout(1500); await p.locator('#rollBack').click(); await open(p, 'solo.png', grey(120), /Đã mở solo/); await set(p, { contrast: 22 }); await p.waitForTimeout(1500);
    await p.reload(); await p.locator('#again').waitFor(); assert.match((await p.locator('#againText').textContent())!, /solo/); await p.locator('#againOther').click(); assert.match((await p.locator('#againText').textContent())!, /2 ảnh/); await p.locator('#againOther').click(); await p.locator('#againOpen').click(); await says(p, /Đã mở lại solo/); assert.equal(await p.locator('#contrast').inputValue(), '22');
    await p.locator('#toRoll').click(); await p.locator('#rollAgain').click(); await says(p, /Đã mở lại cuộn 2 ảnh/); await done();
  });
  job('acceptance: the photo on the stage has its place kept, comes cropped, and joins a roll already there', async () => {
    const { p, done } = await page(), files = (n: number) => Array.from({ length: n }, (_, i) => ({ name: `a${i}.png`, mimeType: 'image/png', buffer: grey(40 + i) })), name = () => p.locator('#fileName').textContent(), small = (i: number) => p.locator('.shot canvas').nth(i).evaluate((c) => (c as HTMLCanvasElement).width / (c as HTMLCanvasElement).height);
    await open(p, 'zz.png', grey(90), /Đã mở zz/); await set(p, { exposure: 70 }); await p.locator('#toCrop').click(); await p.locator('#cropBox').getByText('1:1', { exact: true }).click(); await p.locator('#cropDone').click(); await p.waitForFunction(() => !document.querySelector('dialog[open]'));
    await p.locator('#toRoll').click(); const c = p.waitForEvent('filechooser'); await p.locator('#rollWith').click(); await (await c).setFiles(files(36)); await says(p, /1 ảnh bị bỏ lại/); assert.equal(await p.locator('.shot').count(), 36); assert.equal(await p.locator('.shot[title="zz.png"]').count(), 1); assert.match((await p.locator('.shot').last().textContent())!, /0,70/);
    await p.waitForFunction(() => { const c = [...document.querySelectorAll<HTMLCanvasElement>('.shot canvas')].at(-1)!; return c.width === c.height; }); await p.locator('#rollBack').click(); assert.equal(await name(), 'zz.png'); assert.equal(await p.locator('#exposure').inputValue(), '70');
    await p.locator('#toRoll').click(); await p.locator('#rollClear').click(); await p.locator('#rollFiles').setInputFiles(files(2)); await says(p, /Cuộn film có 2 ảnh/); await p.locator('#rollBack').click(); await p.locator('#panel [data-id=all]').first().click(); await set(p, { exposure: 10 }); await open(p, 'solo.png', grey(90), /Đã mở solo/); await set(p, { exposure: 30 });
    await p.locator('#toRoll').click(); await p.locator('#rollJoin').click(); await says(p, /Cuộn film có 3 ảnh/); assert.ok(await p.locator('#rollJoin').isHidden()); assert.match((await p.locator('.shot[title="solo.png"]').textContent())!, /0,20/); assert.ok(Math.abs(await small(0) - 1.5) < 0.02); await done();
  });
  job('acceptance: a look from before films held skin keeps its colour through reload and undo', async () => {
    const { p, done } = await page(), skin = () => p.locator('#skin').inputValue(); await p.evaluate(() => { localStorage.clear(); localStorage.setItem('fll.look', JSON.stringify({ film: 'kodak-gold-200', strength: 100, grainMode: 'film' })); }); await p.reload(); assert.equal(await skin(), '0');
    await set(p, { contrast: 9 }); await p.locator('#undo').click(); assert.equal(await skin(), '0'); await set(p, { contrast: 5 }); await p.reload(); assert.equal(await skin(), '0'); await set(p, { contrast: 0 }); await film(p, 'Kodak Portra 400'); assert.equal(await skin(), '50'); assert.equal(await p.locator('#toast.show button').count(), 0); await p.locator('#undo').click(); assert.equal(await skin(), '0'); await done();
  });
  job('acceptance: the button in a message takes back what it names or goes away; a lens carried over is told', async () => {
    const { p, done } = await page(), shown = () => p.locator('#toast.show button').count(); await open(p, 'a.png', grey(90), /Đã mở a/); await film(p, 'Hàn hằng ngày'); await p.locator('#hold').click(); await p.locator('#toOriginal').click(); assert.equal(await shown(), 1); await p.keyboard.press('Control+z'); assert.equal(await shown(), 0); await p.keyboard.press('Control+y'); await set(p, { contrast: 30 }); assert.equal(await shown(), 0);
    await film(p, 'Hàn hằng ngày'); assert.equal(await shown(), 1); await film(p, 'Xám giàu'); await p.locator('#panel section:has(#mixLight) .fold').click(); await p.locator('#lens [data-id=red]').click(); await film(p, 'Hàn hằng ngày'); assert.equal(await p.locator('#toast.show button').textContent(), 'Bỏ chỉnh tay'); await done();
  });
  job('trial: tones can belong to one photo of the roll, and survive undo, reload and leaving the roll', async () => {
    const { p, done } = await page(), v = (id: string) => p.locator('#' + id).inputValue(), said = () => p.locator('#panel section:has(#saturation) .whole').isVisible(); await load(p, ['a.png', 'b.png']); await view(p, 0, 'a.png'); for (const id of ['contrast', 'saturation']) await p.locator(`#panel section:has(#${id}) .fold`).click(); assert.ok(await said());
    const mark = () => p.locator('#panel section:has(#shadows) .fold i').textContent(); assert.equal(await mark(), ''); await set(p, { shadows: 60, contrast: 20 }); assert.equal(await mark(), 'đã chỉnh'); await p.locator('#next').click(); await named(p, 'b.png'); assert.deepEqual([await v('shadows'), await v('contrast')], ['0', '0']); await p.locator('#toneScope [data-id=all]').click(); await set(p, { shadows: 10 }); await p.locator('#toneScope [data-id=one]').click();
    await p.locator('#prev').click(); await named(p, 'a.png'); assert.equal(await v('shadows'), '60'); await p.locator('#undo').click(); await p.locator('#undo').click(); assert.equal(await v('contrast'), '0'); await p.locator('#redo').click(); assert.equal(await v('contrast'), '20'); await p.waitForTimeout(1500);
    await p.reload(); await p.locator('#againOpen').click(); await says(p, /Đã mở lại cuộn 2 ảnh/); await view(p, 0, 'a.png'); assert.deepEqual([await v('shadows'), await v('contrast')], ['60', '20']);
    await p.locator('#toRoll').click(); await p.locator('#rollClear').click(); assert.deepEqual([await v('contrast'), await p.locator('#toneScope').isVisible()], ['20', false]); await done();
  });
  job('trial: arrows go to the next photo of a roll, stay quiet on other buttons, and Escape ends comparing', async () => {
    const { p, done } = await page(), on = () => p.locator('.frame[aria-pressed=true]').getAttribute('title'); await open(p, 'a.png', grey(90), /Đã mở a/); await p.locator('#toCrop').focus(); await p.keyboard.press('ArrowRight'); assert.equal(await on(), 'Gốc'); await p.locator('.frame[aria-pressed=true]').focus(); await p.keyboard.press('ArrowRight'); assert.notEqual(await on(), 'Gốc'); assert.equal(await p.evaluate(() => (document.activeElement as HTMLElement).title), await on()); await p.keyboard.press('ArrowLeft'); assert.equal(await on(), 'Gốc');
    await p.locator('#compare').focus(); await p.keyboard.press('Enter'); await says(p, /Chưa có gì để so sánh/); assert.equal(await p.evaluate(() => document.activeElement!.id), 'split'); await p.keyboard.press('Escape'); assert.ok(await p.locator('#split').isHidden());
    await load(p, ['c.png', 'd.png']); await view(p, 0, 'c.png'); await p.locator('.row:has(#exposure) .nudge').last().click(); const was = await on(); await p.keyboard.press('ArrowRight'); await named(p, 'd.png'); assert.equal(await on(), was); await done();
  });
  job('tester: a message leaves the buttons free; the pictures stay in place', async () => {
    const { p, done } = await page(); await open(p, 'a.png', chart, /Đã mở a/); const free = await p.evaluate(() => { const r = document.querySelector('#toast')!.getBoundingClientRect(); return [...document.querySelectorAll('#viewTools button, #strip .frame, #mode button')].every((b) => { const q = b.getBoundingClientRect(); return !q.width || q.right <= r.left || q.left >= r.right || q.bottom <= r.top || q.top >= r.bottom; }); }); assert.ok(free);
    const top = () => p.locator('#strip .cell:not([hidden])').first().evaluate((e) => e.getBoundingClientRect().top), was = await top(); await p.locator('#strip .cell:not([hidden]) .frame').nth(2).click(); await p.waitForTimeout(300); assert.equal(await top(), was); await done();
  });
  job('tester: 100% shows the pixels that are saved, at any size of the window', async () => {
    const { p, done } = await page(), W = 1501, H = 1000; let n = 7; const o = png(W, H, () => { n = (n * 48271) % 2147483647; const v = n % 256; return [v, v, v]; }); await open(p, 'a.png', o, /Đã mở a/); await film(p, 'Gốc'); const src = PNG.sync.read(o);
    for (const [w, h] of [[1200, 800], [1201, 800], [1201, 801], [1200, 801]]) {
      await p.setViewportSize({ width: w, height: h }); await p.locator('#actual').click(); await p.evaluate(() => { document.querySelector<HTMLElement>('#toast')!.style.visibility = 'hidden'; }); await p.waitForTimeout(250);
      const r = await p.locator('#view').evaluate((e) => { const q = e.getBoundingClientRect(); return { x: q.x, y: q.y, w: (e as HTMLCanvasElement).width, h: (e as HTMLCanvasElement).height }; }), shot = PNG.sync.read(await p.screenshot()); let best = 999;
      for (let dx = -3; dx < 4; dx++) for (let dy = -3; dy < 4; dy++) { const x0 = Math.round((W - r.w) / 2) + dx, y0 = Math.round((H - r.h) / 2) + dy; let s = 0, m = 0; for (let y = 60; y < r.h - 60; y += 7) for (let x = 60; x < r.w - 60; x += 7) { s += Math.abs(shot.data[4 * ((y + r.y) * shot.width + x + r.x)] - src.data[4 * ((y + y0) * W + x + x0)]); m++; } best = Math.min(best, s / m); }
      assert.ok(best <= 1, `${w} x ${h}: off by ${best}`);
    } await done();
  });
  job('tester: typing a number, reloading at once, very long and very narrow photos', async () => {
    const { p, done } = await page(); await open(p, 'a.png', grey(90), /Đã mở a/); await p.locator('.row:has(#exposure) .value').click(); await p.keyboard.type('0,4'); await p.keyboard.press('Enter'); assert.equal(await p.locator('.typed').count(), 0); assert.equal(await p.locator('#exposure').inputValue(), '40'); await p.keyboard.press('Control+z'); assert.equal(await p.locator('#exposure').inputValue(), '0');
    await p.waitForTimeout(900); await set(p, { exposure: 25 }); await p.reload(); await p.locator('#againOpen').click(); await says(p, /Đã mở lại a/); assert.equal(await p.locator('#exposure').inputValue(), '25');
    await open(p, 'long.png', png(9000, 30, () => [90, 90, 90]), /Đã mở long|vượt giới hạn/); await p.waitForTimeout(500); await open(p, 'thin.png', png(12, 5000, () => [90, 90, 90]), /Đã mở thin/); const f = await save(p, '#savePhoto'); assert.ok(f.data.length > 100); await done();
  });

test('app in the browser', opts, async (t) => { const mine = jobs.filter((_, i) => i % parts === part - 1); assert.ok(mine.length); const next = async () => { for (let j; (j = mine.shift()); ) await t.test(...j); }; await Promise.all(Array.from({ length: os.availableParallelism() > 4 ? mine.length : 4 }, next)); }); // a small machine without a graphics card gets four pages at a time
