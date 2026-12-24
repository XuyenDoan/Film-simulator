// Drives the built page in Edge or Chrome. Independent pages, so the tests run side by side.
import test, { after, before } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
import { chromium, type Browser, type Page } from 'playwright-core'; import { PNG } from 'pngjs';
import { fullFn, neutral, type Look } from '../src/engine/look.ts'; import { deltaE2000, srgbToLab, type RGB } from '../src/engine/color.ts'; import { parseCube, sample } from '../src/engine/lut.ts'; import { readExif, readShot } from '../src/engine/files.ts'; import { z50 } from './exif.ts';

const url = pathToFileURL(path.resolve('film-look-lab.html')).href; let b: Browser;
before(async () => { for (const channel of ['msedge', 'chrome']) try { b = await chromium.launch({ channel, args: ['--enable-unsafe-swiftshader'] }); return; } catch { /* next */ } throw new Error('Cần Edge hoặc Chrome'); });
after(() => b?.close());
const SLOW = 120000; // without a graphics card a 20 MP save alone takes half a minute
async function page() { const c = await b.newContext({ viewport: { width: 1200, height: 800 }, acceptDownloads: true }); c.setDefaultTimeout(SLOW); const p = await c.newPage(), errs: string[] = []; p.on('pageerror', (e) => errs.push(e.message)); await p.goto(url); return { p, errs, done: async () => { assert.deepEqual(errs, []); await c.close(); } }; }
const open = async (p: Page, name: string, buffer: Buffer, says: RegExp) => { await p.locator('#file').setInputFiles({ name, mimeType: '', buffer }); await p.waitForFunction((r) => new RegExp(r).test(document.querySelector('#toast')!.textContent!), says.source); };
const set = (p: Page, o: Record<string, number>) => p.evaluate((o) => { for (const [k, v] of Object.entries(o)) { const i = document.getElementById(k) as HTMLInputElement; i.value = String(v); i.dispatchEvent(new Event('input')); i.dispatchEvent(new Event('change')); } }, o);
const film = (p: Page, title: string) => p.locator(`.frame[title="${title}"]`).click();
async function save(p: Page, button: string, format = 'png') { if (button === '#savePhoto') { await p.locator('#save').click(); assert.equal(await p.locator('dialog[open] button', { hasText: /cube|json/ }).count(), 0); await p.locator('#format').selectOption(format); } const d = p.waitForEvent('download'); await p.locator(button).click(); const f = await d; return { name: f.suggestedFilename(), data: fs.readFileSync((await f.path())!) }; }
const png = (w: number, h: number, f: (x: number, y: number) => number[]) => { const i = new PNG({ width: w, height: h }); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = f(x, y), o = (y * w + x) * 4; i.data[o] = c[0]; i.data[o + 1] = c[1]; i.data[o + 2] = c[2]; i.data[o + 3] = 255; } return PNG.sync.write(i); };
const chart = png(512, 128, (x, y) => { const k = (y >> 3) * 64 + (x >> 3); return [(k * 37) % 256, (k * 91 + 40) % 256, (k * 151 + 90) % 256]; });
// SHARD=2/4 runs the second quarter: without a graphics card the pages are slow, so the pipeline spreads them over machines.
const [part, parts] = (process.env.SHARD ?? '1/1').split('/').map(Number), jobs: [string, () => Promise<void>][] = [], job = (name: string, fn: () => Promise<void>) => { jobs.push([name, fn]); };
const opts = { concurrency: 4, timeout: 240000 };

  job('no film, no sliders: saved pixels equal the photo', async () => {
    const { p, done } = await page(); await open(p, 'chart.png', chart, /Đã mở/); await film(p, 'Không dùng film');
    const a = PNG.sync.read(chart).data, f = await save(p, '#savePhoto'), o = PNG.sync.read(f.data).data; assert.equal(f.name, 'chart-look.png');
    let worst = 0; for (let i = 0; i < a.length; i++) worst = Math.max(worst, Math.abs(a[i] - o[i])); assert.ok(worst <= 1, 'worst ' + worst); await done();
  });
  (['Fuji Velvia 50', 'Kodak Gold 200', 'Kodak Tri-X 400'] as const).forEach((name, n) => job('saved photo and .cube match the colour maths: ' + name, async () => {
    const { p, done } = await page(); await open(p, 'chart.png', chart, /Đã mở/); await film(p, name);
    const s = { contrast: 25, exposure: [60, -50, 0][n], temp: 20, saturation: [15, 0, 0][n], fade: 20 }; await set(p, { ...s, grain: 0, halation: 0 });
    const l: Look = { ...neutral(), film: name.toLowerCase().replaceAll(' ', '-'), ...s }, fn = fullFn(l), a = PNG.sync.read(chart).data, o = PNG.sync.read((await save(p, '#savePhoto')).data).data;
    const cube = parseCube(String((await save(p, '#saveCube')).data)); let sum = 0, cs = 0, k = 0, worst = 0;
    for (let y = 4; y < 128; y += 8) for (let x = 4; x < 512; x += 8) { const i = (y * 512 + x) * 4, c = [a[i] / 255, a[i + 1] / 255, a[i + 2] / 255] as RGB, want = srgbToLab(fn(c)), d = deltaE2000(want, srgbToLab([o[i] / 255, o[i + 1] / 255, o[i + 2] / 255])); sum += d; worst = Math.max(worst, d); cs += deltaE2000(want, srgbToLab(sample(cube, c))); k++; }
    console.log(`${name}: photo dE mean ${(sum / k).toFixed(3)} max ${worst.toFixed(2)}; cube dE mean ${(cs / k).toFixed(3)}`); assert.ok(sum / k < 0.5 && worst < 3 && cs / k < 0.6); await done();
  }));
  job('JPEG at Z50II size keeps EXIF, orientation reset, grain present', async () => {
    const { p, done } = await page(), tiff = Buffer.alloc(26); tiff.write('II'); tiff.writeUInt16LE(42, 2); tiff.writeUInt32LE(8, 4); tiff.writeUInt16LE(1, 8); tiff.writeUInt16LE(0x112, 10); tiff.writeUInt16LE(3, 12); tiff.writeUInt32LE(1, 14); tiff.writeUInt16LE(6, 18);
    const raw = Buffer.from(await p.evaluate(() => { const c = document.createElement('canvas'); c.width = 5568; c.height = 3712; const x = c.getContext('2d')!; x.fillStyle = '#808080'; x.fillRect(0, 0, 5568, 3712); return c.toDataURL('image/jpeg', 0.9).split(',')[1]; }), 'base64');
    const jpg = Buffer.concat([raw.subarray(0, 2), Buffer.from([0xff, 0xe1, 0, 34]), Buffer.from('Exif\0\0'), tiff, raw.subarray(2)]); await open(p, 'DSC_0001.JPG', jpg, /Đã mở/);
    const t0 = Date.now(), f = await save(p, '#savePhoto', 'jpeg'); console.log(`20.7 MP save: ${Date.now() - t0} ms, ${(f.data.length / 1e6).toFixed(1)} MB`); assert.equal(f.name, 'DSC_0001-kodak-portra-400.jpg');
    const e = readExif(f.data)!; assert.ok(e); assert.equal(Buffer.from(e).readUInt16LE(28), 1);
    const r = await p.evaluate(async (b64) => { const i = await createImageBitmap(await (await fetch('data:image/jpeg;base64,' + b64)).blob()), c = document.createElement('canvas'); c.width = c.height = 200; const x = c.getContext('2d')!; x.drawImage(i, 1000, 1000, 200, 200, 0, 0, 200, 200); const d = x.getImageData(0, 0, 200, 200).data; let s = 0, q = 0; for (let k = 0; k < d.length; k += 4) { s += d[k + 1]; q += d[k + 1] ** 2; } const n = d.length / 4; return { w: i.width, h: i.height, sd: Math.sqrt(q / n - (s / n) ** 2) }; }, f.data.toString('base64'));
    console.log('size and grain s.d.', r); assert.deepEqual([r.w, r.h], [3712, 5568]); assert.ok(r.sd > 1.5 && r.sd < 14); await done();
  });
  job('halation: red ring around a light, dark areas far away untouched', async () => {
    const { p, done } = await page(); await open(p, 'light.png', png(600, 400, (x, y) => (Math.hypot(x - 300, y - 200) < 25 ? [255, 255, 255] : [20, 20, 20])), /Đã mở/); await film(p, 'Không dùng film'); await set(p, { halation: 70 });
    const o = PNG.sync.read((await save(p, '#savePhoto')).data), at = (x: number) => [...o.data.subarray((200 * 600 + x) * 4, (200 * 600 + x) * 4 + 3)], ring = at(330), far = at(20);
    console.log('halation ring', ring, 'far', far); assert.ok(ring[0] > ring[1] + 15 && ring[1] >= ring[2]); assert.ok(Math.max(...far) <= 22); await done();
  });
  job('undo, redo, reload, keyboard, zoom, compare', async () => {
    const { p, done } = await page(), v = () => p.locator('#contrast').inputValue(), chosen = () => p.locator('.frame[aria-pressed=true]').getAttribute('title');
    await set(p, { contrast: 40 }); await p.keyboard.press('Control+z'); assert.equal(await v(), '0'); await p.keyboard.press('Control+y'); assert.equal(await v(), '40');
    await film(p, 'Fuji Velvia 50'); await p.locator('#stage').click(); await p.keyboard.press('ArrowRight'); assert.notEqual(await chosen(), 'Fuji Velvia 50'); await p.keyboard.press('ArrowLeft'); assert.equal(await chosen(), 'Fuji Velvia 50');
    await p.reload(); assert.equal(await v(), '40'); assert.equal(await chosen(), 'Fuji Velvia 50');
    await p.waitForTimeout(600); const shot = async () => (await p.locator('#view').screenshot()).toString('base64'); const edited = await shot();
    await p.locator('#hold').hover(); await p.mouse.down(); await p.waitForTimeout(80); assert.notEqual(await shot(), edited); await p.mouse.up(); await p.waitForTimeout(80); assert.equal(await shot(), edited);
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
    const { p, done } = await page(); await set(p, { temp: 33 }); await p.locator('#lookName').fill('<b>Hoi An</b>'); await p.locator('#lookName').press('Enter'); await set(p, { temp: 0 }); await p.reload();
    await p.locator('#mine button', { hasText: 'Hoi An' }).click(); assert.equal(await p.locator('#temp').inputValue(), '33'); assert.equal(await p.locator('#mine b').count(), 0); await p.locator('#mine button', { hasText: 'Xóa' }).click(); assert.equal(await p.locator('#mine li').count(), 0);
    await open(p, 'a.txt.jpg', Buffer.from('hello'), /Không đọc được file này/); await open(p, 'a.nef', Buffer.from('hello'), /Không tìm thấy ảnh JPEG/); await open(p, 'a.cube', Buffer.from('LUT_1D_SIZE 2'), /LUT 1D/); await open(p, 'a.json', Buffer.from('{"a":'), /bị hỏng/); await done();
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
      await p.goto(url); await p.locator('#save').click(); await p.locator('#savePhoto').click(); await p.waitForFunction(() => /Đã lưu/.test(document.querySelector('#toast')!.textContent!)); await p.waitForTimeout(300);
      const shared = await p.evaluate(() => (window as unknown as { shared: string[] }).shared); assert.deepEqual([shared, downloads], name === 'android' ? [[], 1] : [['image/jpeg'], 0], name); await c.close();
    }
  });
  const jpegs = (p: Page, sizes: [number, number, string][]) => p.evaluate((s) => s.map(([w, h, c]) => { const v = document.createElement('canvas'); v.width = w; v.height = h; const x = v.getContext('2d')!; x.fillStyle = c; x.fillRect(0, 0, w, h); return v.toDataURL('image/jpeg', 0.95).split(',')[1]; }), sizes);
  const withExif = (b64: string, taken: string) => { const j = Buffer.from(b64, 'base64'); return Buffer.concat([j.subarray(0, 2), z50(taken), j.subarray(2)]); };
  const near = (o: PNG, x: number, y: number, c: number[], by = 6) => { const i = (y * o.width + x) * 4; assert.ok(c.every((v, k) => Math.abs(v - o.data[i + k]) <= by), `pixel ${x},${y} is ${[...o.data.subarray(i, i + 3)]}, wanted ${c}`); };
  job('frames, date and shooting data go around the photo and leave it alone', async () => {
    const { p, done } = await page(); const [b64] = await jpegs(p, [[960, 640, '#406080']]); await open(p, 'DSC_1.JPG', withExif(b64, '2026:12:23 17:05:09'), /Đã mở/); await film(p, 'Không dùng film');
    const plain = PNG.sync.read((await save(p, '#savePhoto')).data), at = (o: PNG, x: number, y: number) => o.data.subarray((y * o.width + x) * 4, (y * o.width + x) * 4 + 3), kind = (t: string) => p.locator('#frames button', { hasText: t }).click();
    for (const [t, l, top, w, h] of [['Film 35mm', 32, 147, 1024, 934], ['Polaroid', 38, 38, 1036, 825], ['Viền trắng', 32, 32, 1024, 704]] as const) {
      await kind(t); const o = PNG.sync.read((await save(p, '#savePhoto')).data); assert.deepEqual([o.width, o.height], [w, h], t);
      for (let y = 2; y < 638; y += 53) for (let x = 2; x < 958; x += 53) assert.deepEqual([...at(o, x + l, y + top)], [...at(plain, x, y)], `${t} ${x},${y}`);
      near(o, 2, t === 'Film 35mm' ? Math.round(top - 6) : 2, t === 'Film 35mm' ? [13, 12, 11] : t === 'Polaroid' ? [245, 243, 238] : [255, 255, 255]);
    }
    await kind('Không khung'); await p.locator('#stamp').check(); await p.locator('#caption').check(); const o = PNG.sync.read((await save(p, '#savePhoto')).data); assert.deepEqual([o.width, o.height], [960, 691]);
    let orange = 0, ink = 0; for (let y = 560; y < 640; y++) for (let x = 700; x < 960; x++) { const c = at(o, x, y); if (c[0] > 230 && c[1] < 190 && c[2] < 120) orange++; } for (let y = 645; y < 690; y++) for (let x = 0; x < 960; x++) if (at(o, x, y)[0] < 110) ink++;
    assert.ok(orange > 60, 'date stamp ' + orange); assert.ok(ink > 300, 'caption ' + ink); assert.deepEqual([...at(o, 100, 100)], [...at(plain, 100, 100)]);
    const j = await save(p, '#savePhoto', 'jpeg'); assert.equal(readShot(readExif(j.data)!, 10)!.camera, 'Nikon Z50II');
    await p.reload(); assert.ok(await p.locator('#stamp').isChecked()); await open(p, 'plain.png', chart, /Đã mở/); assert.ok(await p.getByText('không có thông tin chụp nên').isVisible()); await done();
  });
  job('a roll: order, marks, saving, contact sheet', async () => {
    const { p, done } = await page(), raw = await jpegs(p, [[900, 600, '#c03030'], [600, 900, '#30a040'], [900, 600, '#3050c0']]), days = ['2026:12:23 10:00:00', '2026:12:22 09:00:00', '2026:12:23 08:00:00'];
    await p.locator('#file').setInputFiles([...raw.map((r, i) => ({ name: `DSC_${i + 1}.JPG`, mimeType: 'image/jpeg', buffer: withExif(r, days[i]) })), { name: 'broken.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('x') }]);
    await p.waitForFunction(() => /Cuộn film có 3 kiểu.*Không đọc được: broken\.jpg/.test(document.querySelector('#toast')!.textContent!));
    assert.deepEqual(await p.locator('.shot').evaluateAll((l) => l.map((e) => (e as HTMLElement).title)), ['DSC_2.JPG', 'DSC_3.JPG', 'DSC_1.JPG']);
    const look = () => p.locator('.shot canvas').evaluateAll((l) => l.map((c) => [...(c as HTMLCanvasElement).getContext('2d')!.getImageData(50, 50, 1, 1).data].slice(0, 3))); const settles = async (ok: (c: number[][]) => boolean, what: string) => { let c: number[][] = []; for (let i = 0; i < 300; i++) { c = await look(); if (ok(c)) return; await p.waitForTimeout(100); } assert.fail(what + ' ' + JSON.stringify(c)); };
    await settles((c) => c[0][1] > c[0][0] && c[1][2] > c[1][0] && c[2][0] > c[2][1], 'frames show their photos');
    await film(p, 'Kodak Tri-X 400'); await settles((l) => l.every((c) => Math.max(...c) > 0 && Math.max(...c) - Math.min(...c) <= 2), 'every frame follows the film');
    const got: { name: string; data: Buffer }[] = []; p.on('download', async (d) => { const f = await d.path(); got.push({ name: d.suggestedFilename(), data: fs.readFileSync(f!) }); });
    const wait = async (n: number) => { for (let i = 0; i < 900 && got.length < n; i++) await p.waitForTimeout(100); assert.equal(got.length, n); };
    await p.locator('.mark').nth(2).click(); await p.locator('#save').click(); assert.equal(await p.locator('#saveRoll').textContent(), 'Lưu 1 ảnh'); await p.locator('#saveRoll').click(); await wait(1); assert.equal(got[0].name, '03-DSC_1-kodak-tri-x-400.jpg'); await p.waitForFunction(() => !document.querySelector('dialog[open]'));
    await p.locator('#save').click(); await p.locator('#pickAll').click(); await p.locator('#rollSize').selectOption('1080'); await p.locator('#saveRoll').click(); await wait(4); assert.deepEqual(got.slice(1).map((g) => g.name).sort(), ['01-DSC_2-kodak-tri-x-400.jpg', '02-DSC_3-kodak-tri-x-400.jpg', '03-DSC_1-kodak-tri-x-400.jpg']); await p.waitForFunction(() => !document.querySelector('dialog[open]'));
    assert.ok(got.every((g) => readShot(readExif(g.data)!, 10)!.taken.startsWith('2026-12-2')));
    await p.locator('#save').click(); await p.locator('#saveSheet').click(); await wait(5); assert.equal(got[4].name, 'contact-sheet-kodak-tri-x-400.jpg');
    const dims = await p.evaluate(async (b64) => { const i = await createImageBitmap(await (await fetch('data:image/jpeg;base64,' + b64)).blob()); return [i.width, i.height]; }, got[4].data.toString('base64')); assert.deepEqual(dims, [(3 * 38 + 16) * 14, (12 + 38 - 3 + 8) * 14]);
    await p.locator('.shot').first().click(); await p.waitForFunction(() => (document.querySelector('#roll') as HTMLElement).hidden && document.querySelector('#fileName')!.textContent === 'DSC_2.JPG'); await p.locator('#toRoll').click(); assert.equal(await p.locator('li.marked').count(), 1);
    await p.locator('#rollClear').click(); await p.locator('#toRoll').click(); assert.ok(await p.locator('#rollPick').isVisible()); await done();
  });
  job('a roll holds 36; an iPhone shares it in one go', async () => {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1' }); c.setDefaultTimeout(SLOW); const p = await c.newPage();
    await p.addInitScript(() => { const w = window as unknown as { shared: string[] }; Object.defineProperty(navigator, 'canShare', { value: () => true }); Object.defineProperty(navigator, 'share', { value: async (d: ShareData) => { w.shared = d.files!.map((f) => f.name); } }); });
    await p.goto(url); const [r] = await jpegs(p, [[300, 200, '#888']]); await p.locator('#file').setInputFiles(Array.from({ length: 38 }, (_, i) => ({ name: `P${i + 1}.jpg`, mimeType: 'image/jpeg', buffer: Buffer.from(r, 'base64') })));
    await p.waitForFunction(() => /36 kiểu.*2 ảnh bị bỏ lại/.test(document.querySelector('#toast')!.textContent!)); assert.equal(await p.locator('.shot').count(), 36); assert.equal(await p.locator('.shot').nth(9).getAttribute('title'), 'P10.jpg'); assert.ok(!(await p.locator('#rollAdd').isVisible()));
    await p.locator('.mark').nth(1).tap(); await p.locator('.mark').nth(4).tap(); await p.locator('#save').tap(); await p.locator('#saveRoll').tap(); await p.locator('#saveRoll', { hasText: 'Chia sẻ 2 ảnh' }).tap(); await p.waitForFunction(() => (window as unknown as { shared?: string[] }).shared); assert.deepEqual(await p.evaluate(() => (window as unknown as { shared: string[] }).shared), ['02-P2-kodak-portra-400.jpg', '05-P5-kodak-portra-400.jpg']); await c.close();
  });
  // left half red, right half blue, with a green top-left corner to tell every turn and mirror apart
  const marked = (w: number, h: number) => png(w, h, (x, y) => (x < w / 4 && y < h / 4 ? [0, 200, 0] : x < w / 2 ? [200, 0, 0] : [0, 0, 200]));
  const crops = async (p: Page, act: () => Promise<void>) => { await p.locator('#toCrop').click(); await p.locator('#cropBox').waitFor(); await act(); await p.locator('#cropDone').click(); await p.waitForFunction(() => !document.querySelector('dialog[open]')); };
  job('crop: turns, mirror, shapes, dragging, straightening, reset', async () => {
    const { p, done } = await page(), src = marked(600, 400); await open(p, 'm.png', src, /Đã mở/); await film(p, 'Không dùng film'); await p.locator('#toCrop').waitFor(); const out = async () => PNG.sync.read((await save(p, '#savePhoto')).data);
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
    const { p, done } = await page(), buffer = marked(600, 400); await film(p, 'Không dùng film'); await p.locator('#file').setInputFiles(['a.png', 'b.png'].map((name) => ({ name, mimeType: 'image/png', buffer }))); await p.waitForFunction(() => /Cuộn film có 2 kiểu/.test(document.querySelector('#toast')!.textContent!));
    await p.locator('.shot').nth(1).click(); await p.waitForFunction(() => document.querySelector('#fileName')!.textContent === 'b.png'); await crops(p, async () => { await p.locator('#cropTurn').click(); await p.locator('#shapes [data-id="1"]').click(); });
    await p.locator('#toRoll').click(); await p.waitForFunction(() => { const c = [...document.querySelectorAll<HTMLCanvasElement>('.shot canvas')]; return c[0].width === 360 && c[0].height === 240 && c[1].width === c[1].height; });
    const got: Record<string, Buffer> = {}; p.on('download', async (d) => { got[d.suggestedFilename()] = fs.readFileSync((await d.path())!); }); await p.locator('#save').click(); await p.locator('#saveRoll').click(); for (let i = 0; i < 900 && Object.keys(got).length < 2; i++) await p.waitForTimeout(100);
    const dims = await p.evaluate((l) => Promise.all(l.map(async (b64) => { const i = await createImageBitmap(await (await fetch('data:image/jpeg;base64,' + b64)).blob()); return [i.width, i.height]; })), ['01-a-look.jpg', '02-b-look.jpg'].map((n) => got[n].toString('base64'))); assert.deepEqual(dims, [[600, 400], [400, 400]]);
    await p.locator('.shot').nth(0).click(); await p.waitForFunction(() => document.querySelector('#fileName')!.textContent === 'a.png'); await p.locator('#save').click(); assert.equal(await p.locator('#saveRoll').textContent(), 'Lưu 1 ảnh'); assert.equal(await p.locator('#picks [aria-pressed=true]').getAttribute('title'), 'a.png');
    // choose by hand: nothing, then only the other photo, as PNG
    await p.locator('#pickNone').click(); assert.ok(await p.locator('#saveRoll').isDisabled()); await p.waitForFunction(() => [...document.querySelectorAll<HTMLCanvasElement>('#picks canvas')].every((c) => c.width === 240 || c.height === 240));
    await p.locator('#picks button').nth(1).click(); await p.locator('#rollFormat').selectOption('png'); const d = p.waitForEvent('download'); await p.locator('#saveRoll').click(); const f = await d; assert.match(f.suggestedFilename(), /^02-.*\.png$/); assert.ok(PNG.sync.read(fs.readFileSync((await f.path())!)).width > 0);
    await p.waitForFunction(() => !document.querySelector('dialog[open]')); await done();
  });
  job('favourite films: star, shelf, reload', async () => {
    const { p, done } = await page(), shelf = p.locator('#shelves [data-id=fav]'), star = (t: string) => p.locator('.cell', { has: p.locator(`.frame[title="${t}"]`) }).locator('.star'); assert.ok(!(await shelf.isVisible()));
    for (const t of ['Fuji Velvia 50', 'Kodak Tri-X 400']) { await film(p, t); await star(t).click(); } await p.reload(); await shelf.click();
    const seen = () => p.locator('.frame:visible').evaluateAll((l) => l.map((e) => (e as HTMLElement).title)); assert.deepEqual(await seen(), ['Không dùng film', 'Fuji Velvia 50', 'Kodak Tri-X 400']);
    await p.locator('#stage').click(); await p.keyboard.press('ArrowLeft'); assert.equal(await p.locator('.frame[aria-pressed=true]').getAttribute('title'), 'Fuji Velvia 50');
    await star('Fuji Velvia 50').click(); assert.equal((await seen()).length, 3); await shelf.click(); assert.deepEqual(await seen(), ['Không dùng film', 'Kodak Tri-X 400']); await done();
  });
  job('film shelf: keys, tap, swipe, star, load, leave', async () => {
    const { p, done } = await page(), name = () => p.locator('#shelfName').textContent(), chosen = () => p.locator('.frame[aria-pressed=true]').getAttribute('title'), shut = () => p.waitForFunction(() => !document.querySelector('dialog[open]')), still = async () => { let a = ''; for (let i = 0; i < 200; i++) { const s = (await p.locator('#shelfView').screenshot()).toString('base64'); if (s === a) return; a = s; await p.waitForTimeout(150); } assert.fail('the shelf never comes to rest'); };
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
    const raw = await jpegs(p, [[1500, 1000, '#a33'], [1500, 1000, '#3a3'], [1500, 1000, '#33a'], [1500, 1000, '#aa3']]); await p.locator('#file').setInputFiles(raw.map((r, i) => ({ name: `P${i + 1}.jpg`, mimeType: 'image/jpeg', buffer: Buffer.from(r, 'base64') }))); await p.waitForFunction(() => /Cuộn film có 4 kiểu/.test(document.querySelector('#toast')!.textContent!));
    const at = (n: number) => p.waitForFunction((n) => document.querySelector('#fileName')!.textContent === `P${n}.jpg` && document.querySelector('#toRoll')!.textContent === `Cuộn film ${n}/4`, n);
    await p.locator('.shot').first().tap(); await at(1); assert.ok(await p.locator('#prev').isDisabled()); await p.locator('#next').tap(); await at(2); await p.keyboard.press('PageDown'); await p.keyboard.press('PageDown'); await at(4); assert.ok(await p.locator('#next').isDisabled()); await p.keyboard.press('PageUp'); await at(3);
    const swipe = (from: number, to: number) => p.evaluate(([from, to]) => { const s = document.querySelector('#stage')!, r = s.getBoundingClientRect(), y = r.top + r.height / 2; s.setPointerCapture = () => {}; for (const [t, x] of [['pointerdown', from], ['pointermove', (from + to) / 2], ['pointermove', to], ['pointerup', to]] as const) s.dispatchEvent(new PointerEvent(t, { pointerId: 9, pointerType: 'touch', clientX: x, clientY: y, bubbles: true })); }, [from, to]);
    await swipe(100, 300); await at(2); await swipe(300, 100); await at(3); await p.locator('#actual').tap(); await swipe(300, 100); await p.waitForTimeout(300); await at(3); // zoomed in, a drag moves the photo
    await p.locator('#toRoll').tap(); await p.locator('#rollClear').tap(); assert.ok(!(await p.locator('#next').isVisible())); assert.equal(await p.locator('#toRoll').textContent(), 'Cuộn film'); assert.deepEqual(errs, []); await c.close();
  });
  job('no grain: smooth picture, stays off through film changes and reload', async () => {
    const { p, done } = await page(), pick = (id: string) => p.locator(`#grains [data-id=${id}]`), v = async () => +(await p.locator('#grain').inputValue()); await open(p, 'grey.png', png(400, 300, () => [128, 128, 128]), /Đã mở/); await film(p, 'Kodak Tri-X 400'); const full = await v();
    const spread = async () => { const d = PNG.sync.read((await save(p, '#savePhoto')).data).data; let lo = 255, hi = 0; for (let i = 0; i < d.length; i += 4) { lo = Math.min(lo, d[i]); hi = Math.max(hi, d[i]); } return hi - lo; };
    const rough = await spread(); await pick('soft').click(); const soft = await spread(); assert.ok(soft > 0 && soft < rough, `${soft} ${rough}`); await pick('off').click(); assert.equal(await spread(), 0);
    await film(p, 'Không dùng film'); await film(p, 'Ilford Delta 3200'); assert.equal(await v(), 0); await p.reload(); assert.equal(await pick('off').getAttribute('aria-checked'), 'true'); assert.equal(await v(), 0);
    await pick('film').click(); assert.ok((await v()) > full); await p.keyboard.press('Control+z'); assert.equal(await v(), 0); assert.equal(await pick('off').getAttribute('aria-checked'), 'true');
    await set(p, { grain: 11 }); assert.equal(await p.locator('#grains [aria-checked=true]').count(), 0); await film(p, 'Kodak Tri-X 400'); assert.equal(await v(), 11); await done();
  });
  const grey = (v: number) => png(300, 200, () => [v, v, v]), says = (p: Page, r: RegExp) => p.waitForFunction((r) => new RegExp(r).test(document.querySelector('#toast')!.textContent!), r.source);
  const load = async (p: Page, names: string[]) => { await p.locator('#file').setInputFiles(names.map((name) => ({ name, mimeType: 'image/png', buffer: grey(100) }))); await says(p, new RegExp(`Cuộn film có ${names.length} kiểu`)); };
  const levels = (p: Page) => p.locator('.shot canvas').evaluateAll((l) => l.map((c) => (c as HTMLCanvasElement).width === 360 ? (c as HTMLCanvasElement).getContext('2d')!.getImageData(50, 50, 1, 1).data[0] : -1));
  const becomes = async (p: Page, want: number[]) => { let c: number[] = []; for (let i = 0; i < 300; i++) { c = await levels(p); if (c.length === want.length && c.every((v, k) => Math.abs(v - want[k]) <= 1)) return; await p.waitForTimeout(100); } assert.fail(`${c} instead of ${want}`); };
  const view = async (p: Page, n: number, name: string) => { await p.locator('.shot').nth(n).click(); await p.waitForFunction((t) => document.querySelector('#fileName')!.textContent === t && (document.querySelector('#roll') as HTMLElement).hidden, name); };
  const up = Math.round(fullFn({ ...neutral(), exposure: 100 })([100 / 255, 100 / 255, 100 / 255])[0] * 255); // one stop up
  job('brightness of one photo: only that photo, saved, undone', async () => {
    const { p, done } = await page(); await film(p, 'Không dùng film'); assert.ok(!(await p.locator('#own').isVisible())); await load(p, ['a.png', 'b.png', 'c.png']); await becomes(p, [100, 100, 100]);
    await view(p, 1, 'b.png'); assert.ok(await p.locator('#ownEv').isVisible()); await set(p, { ownEv: 100 }); await p.locator('#toRoll').click(); await becomes(p, [100, up, 100]); assert.match((await p.locator('.shot').nth(1).textContent())!, /\+1,00 EV/);
    const got: Record<string, Buffer> = {}; p.on('download', async (d) => { got[d.suggestedFilename()] = fs.readFileSync((await d.path())!); });
    await p.locator('#save').click(); await p.locator('#rollFormat').selectOption('png'); await p.locator('#saveRoll').click(); for (let i = 0; i < 900 && Object.keys(got).length < 3; i++) await p.waitForTimeout(100);
    const v = ['01-a-look.png', '02-b-look.png', '03-c-look.png'].map((n) => PNG.sync.read(got[n]).data[0]); assert.ok(Math.abs(v[0] - 100) <= 1 && Math.abs(v[1] - up) <= 1 && Math.abs(v[2] - 100) <= 1, String(v)); await p.waitForFunction(() => !document.querySelector('dialog[open]'));
    // the next photo has its own slider; the roll's exposure adds to it; undo goes back through both
    await view(p, 2, 'c.png'); assert.equal(await p.locator('#ownEv').inputValue(), '0'); await set(p, { exposure: -100 }); await p.locator('#toRoll').click(); const down = Math.round(fullFn({ ...neutral(), exposure: -100 })([100 / 255, 100 / 255, 100 / 255])[0] * 255); await becomes(p, [down, 100, down]);
    await p.keyboard.press('Control+z'); await becomes(p, [100, up, 100]); await p.keyboard.press('Control+z'); await becomes(p, [100, 100, 100]); await p.keyboard.press('Control+y'); await becomes(p, [100, up, 100]);
    await open(p, 'single.png', chart, /Đã mở single/); assert.ok(!(await p.locator('#own').isVisible())); await done();
  });
  job('an unfinished roll comes back after the page is closed', async () => {
    const { p, done } = await page(), settled = async (ok: string) => { for (let i = 0; i < 300; i++) { if (await p.evaluate((ok) => new Promise<boolean>((r) => { const q = indexedDB.open('film-look-lab', 1); q.onsuccess = () => { const s = q.result.transaction('roll').objectStore('roll'), m = s.get('meta'), k = s.count(); k.onsuccess = () => { q.result.close(); r(!!new Function('m', 'n', 'return ' + ok)(m.result, k.result)); }; }; }), ok)) return; await p.waitForTimeout(100); } assert.fail('never stored: ' + ok); };
    await film(p, 'Không dùng film'); await load(p, ['a.png', 'b.png', 'c.png']); await p.locator('.mark').nth(2).click(); await view(p, 1, 'b.png'); await set(p, { ownEv: 100 }); await crops(p, async () => { await p.locator('#shapes [data-id="1"]').click(); });
    await settled('n === 4 && m.shots.length === 3 && m.open === 1 && m.shots[1].ev === 100 && m.shots[1].crop && m.shots[2].marked'); await p.reload();
    await p.locator('#again').waitFor(); assert.match((await p.locator('#againText').textContent())!, /^3 kiểu/); await p.locator('#againOpen').click(); await says(p, /Đã mở lại cuộn 3 kiểu/); assert.ok(!(await p.locator('#again').isVisible()));
    assert.deepEqual(await p.locator('.shot').evaluateAll((l) => l.map((e) => (e as HTMLElement).title)), ['a.png', 'b.png', 'c.png']); assert.ok(await p.locator('#shots li').nth(2).evaluate((e) => e.classList.contains('marked')));
    await p.waitForFunction(() => { const c = document.querySelectorAll<HTMLCanvasElement>('.shot canvas')[1]; return c.width === c.height && c.width > 0; }); await p.locator('#rollBack').click(); assert.equal(await p.locator('#ownEv').inputValue(), '100'); assert.equal(await p.locator('#fileName').textContent(), 'b.png');
    // the photos themselves came back, at full size
    await p.locator('#save').click(); await p.locator('#rollFormat').selectOption('png'); const d = p.waitForEvent('download'); await p.locator('#saveRoll').click(); const f = PNG.sync.read(fs.readFileSync((await (await d).path())!)); assert.deepEqual([f.width, f.height], [200, 200]); assert.ok(Math.abs(f.data[0] - up) <= 1); await p.waitForFunction(() => !document.querySelector('dialog[open]'));
    // a new roll takes its place; opening one photo leaves it alone; dropping the roll empties the store
    await load(p, ['x.png', 'y.png']); await settled('n === 3 && m.shots.length === 2'); await p.reload(); await p.locator('#again').waitFor(); await open(p, 'one.png', chart, /Đã mở one/); assert.ok(!(await p.locator('#again').isVisible())); await p.locator('#toRoll').click(); await p.locator('#rollAgain').click(); await says(p, /Đã mở lại cuộn 2 kiểu/);
    await p.locator('#rollClear').click(); await settled('n === 0'); await p.reload(); await p.waitForTimeout(500); assert.ok(!(await p.locator('#again').isVisible())); await done();
  });
  job('a browser that cannot keep the roll still works', async () => {
    const c = await b.newContext({ viewport: { width: 1200, height: 800 } }); c.setDefaultTimeout(SLOW); await c.addInitScript(() => { IDBFactory.prototype.open = () => { throw new Error('no storage'); }; }); const p = await c.newPage(), errs: string[] = []; p.on('pageerror', (e) => errs.push(e.message)); await p.goto(url);
    await film(p, 'Không dùng film'); await p.locator('#file').setInputFiles(['a.png', 'b.png'].map((name) => ({ name, mimeType: 'image/png', buffer: grey(100) }))); await says(p, /không cho giữ cuộn này|Cuộn film có 2 kiểu/); await becomes(p, [100, 100]); await view(p, 0, 'a.png'); assert.deepEqual(errs, []); await c.close();
  });

test('app in the browser', opts, async (t) => { const mine = jobs.filter((_, i) => i % parts === part - 1); assert.ok(mine.length); await Promise.all(mine.map(([name, fn]) => t.test(name, fn))); });
