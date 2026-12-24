// Layout check at real screen sizes; writes screenshots to the folder given.
import { chromium } from 'playwright-core'; import { pathToFileURL } from 'node:url'; import path from 'node:path';
const dir = process.argv[2], url = pathToFileURL(path.resolve('film-look-lab.html')).href;
const b = await chromium.launch({ channel: 'msedge', args: ['--enable-unsafe-swiftshader'] });
const sizes = { desktop: [1440, 900], pane: [1024, 700], tablet: [768, 1024], phone: [390, 844], small: [360, 640], sideways: [844, 390] }; let bad = 0;
await Promise.all(Object.entries(sizes).map(async ([n, [width, height]]) => {
  const mobile = width < 900 , c = await b.newContext({ viewport: { width, height }, deviceScaleFactor: mobile ? 2 : 1, hasTouch: mobile, isMobile: mobile }), p = await c.newPage(), errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  await p.goto(url); await p.waitForTimeout(3500);
  const check = async (tab) => {
    const r = await p.evaluate((tab) => {
      const W = innerWidth, H = innerHeight, out = [], seen = (e) => e.offsetParent && getComputedStyle(e).visibility !== 'hidden';
      if (document.documentElement.scrollWidth > W) out.push('page wider than screen ' + document.documentElement.scrollWidth);
      const s = document.querySelector('#stage').getBoundingClientRect(); if (s.height < H * 0.3) out.push('photo area only ' + Math.round(s.height));
      for (const e of document.querySelectorAll('header button,#tabs button,#viewTools button,#canister,#toRoll,#toCrop,#rollBar button,.mark')) if (seen(e)) { const q = e.getBoundingClientRect(); if (q.left < 0 || q.right > W + 0.5 || q.bottom > H + 0.5) out.push('off screen: ' + e.textContent + e.id); if (e.scrollWidth > e.clientWidth + 1) out.push('text cut: ' + e.textContent); if (q.height < 40) out.push('small target: ' + e.textContent); }
      const want = { film: 'strength', light: 'exposure', colour: 'temp', texture: 'grains', frame: 'frames', mine: 'lookName' }[tab], c = document.getElementById(want), cr = c.getBoundingClientRect(), pr = document.querySelector('#panel').getBoundingClientRect(); if (!c.offsetParent || cr.top < pr.top || cr.bottom > pr.bottom + 1) out.push('control not visible: ' + want);
      const name = document.createRange(); name.selectNodeContents(document.querySelector('h1')); if (name.getBoundingClientRect().right > document.querySelector('#undo').getBoundingClientRect().left) out.push('app name runs under undo'); if (document.querySelector('h1').offsetHeight > 40) out.push('app name on three lines');
      for (const e of document.querySelectorAll('header button')) if (e.offsetHeight > 46) out.push('button text wraps: ' + e.textContent);
      for (const e of document.querySelectorAll('.frame b')) if (e.offsetParent && e.scrollWidth > e.clientWidth + 1) out.push('film name cut: ' + e.textContent);
      const pn = document.querySelector('#panel'); if (pn.scrollWidth > pn.clientWidth) out.push('panel scrolls sideways');
      return out;
    }, tab);
    if (r.length) { bad++; console.log(n, tab, r); }
  };
  await check('film'); await p.screenshot({ path: `${dir}/${n}.png` });
  if (await p.locator('#tabs').isVisible()) for (const [i, t] of ['texture', 'light', 'colour', 'frame', 'mine'].entries()) { await p.locator('#tabs button').nth(i + 1).tap(); await p.waitForTimeout(150); await check(t); if (n === 'phone' || n === 'sideways') await p.screenshot({ path: `${dir}/${n}-${t}.png` }); }
  // the film shelf
  if (await p.locator('#tabs').isVisible()) await p.locator('#tabs button').first().tap();
  await p.locator('#canister').click(); await p.locator('#shelfBox').waitFor(); await p.waitForTimeout(1200); await p.screenshot({ path: `${dir}/${n}-shelf.png` });
  const rack = await p.evaluate(() => { const out = [], v = document.querySelector('#shelfView').getBoundingClientRect(), i = document.querySelector('#shelfInfo'); if (v.height < innerHeight * 0.4 || v.width < innerWidth * 0.5) out.push('shelf only ' + v.width + 'x' + v.height); if (i.scrollWidth > i.clientWidth) out.push('text too wide'); for (const e of document.querySelectorAll('#shelfInfo button,#shelfClose,#shelfName,#shelfFacts,#scrub')) { const q = e.getBoundingClientRect(); if (q.bottom > innerHeight + 0.5 || q.right > innerWidth + 0.5 || q.left < 0) out.push('off screen: ' + e.id); } return out; }); if (rack.length) { bad++; console.log(n, 'shelf', rack); }
  await p.locator('#shelfClose').click();
  // cropping
  if (await p.locator('#tabs').isVisible()) await p.locator('#tabs button').first().tap();
  await p.locator('#toCrop').click(); await p.locator('#cropBox').waitFor(); await p.locator('#angle').fill('6'); await p.waitForTimeout(700); await p.screenshot({ path: `${dir}/${n}-crop.png` });
  const cut = await p.evaluate(() => { const out = [], v = document.querySelector('#cropView').getBoundingClientRect(), t = document.querySelector('#cropTools'); if (v.height < innerHeight * 0.4 || v.width < innerWidth * 0.4) out.push('crop area only ' + v.width + 'x' + v.height); if (t.scrollHeight > t.clientHeight + 1 || t.scrollWidth > t.clientWidth) out.push('crop tools scroll ' + t.scrollHeight + '>' + t.clientHeight); for (const e of t.querySelectorAll('button')) { const q = e.getBoundingClientRect(); if (q.bottom > innerHeight + 0.5 || (e.parentElement.id !== 'shapes' && q.right > innerWidth)) out.push('off screen: ' + e.textContent); if (e.scrollWidth > e.clientWidth + 1) out.push('text cut: ' + e.textContent); } return out; }); if (cut.length) { bad++; console.log(n, 'crop', cut); }
  await p.locator('#cropCancel').click();
  // the finish, then a full roll
  const pics = await p.evaluate(() => { document.querySelector('#frames [data-id=film]').click(); document.querySelector('#stamp').click(); document.querySelector('#caption').click(); return [[900, 600], [600, 900]].map(([w, h]) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#f6b26b'); g.addColorStop(1, '#2b4a7a'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = '#3d7a45'; x.fillRect(w * 0.1, h * 0.6, w * 0.5, h * 0.3); return c.toDataURL('image/jpeg').split(',')[1]; }); });
  await p.waitForTimeout(300); await p.screenshot({ path: `${dir}/${n}-finish.png` });
  await p.locator('#file').setInputFiles(Array.from({ length: 36 }, (_, i) => ({ name: `DSC_${i + 1}.jpg`, mimeType: 'image/jpeg', buffer: Buffer.from(pics[i % 5 === 3 ? 1 : 0], 'base64') }))); await p.waitForFunction(() => document.querySelectorAll('.shot').length === 36);
  await p.locator('.mark').nth(1).click(); if (mobile) await p.locator('#tabs button').first().tap(); await p.waitForTimeout(900); await p.screenshot({ path: `${dir}/${n}-roll.png` });
  const wide = await p.evaluate(() => { const r = document.querySelector('#roll'), out = []; if (r.scrollWidth > r.clientWidth) out.push('roll scrolls sideways'); if (document.querySelector('#rollBar').offsetHeight > 100) out.push('roll bar too tall'); for (const e of document.querySelectorAll('#rollBar button')) if (e.offsetParent && e.getBoundingClientRect().right > innerWidth) out.push('off screen ' + e.textContent); return out; }); if (wide.length) { bad++; console.log(n, 'roll', wide); }
  await p.locator('.shot').nth(1).click(); await p.locator('#next').waitFor(); await p.waitForFunction(() => /2\/36/.test(document.querySelector('#toRoll').textContent)); await p.waitForTimeout(500); await p.screenshot({ path: `${dir}/${n}-step.png` });
  const nav = await p.evaluate(() => { const box = (i) => document.getElementById(i).getBoundingClientRect(), s = box('stage'), out = []; for (const i of ['prev', 'next']) { const q = box(i); if (q.left < s.left - 0.5 || q.right > s.right + 0.5) out.push('off stage: ' + i); for (const o of ['toRoll', 'toCrop', 'viewTools']) { const w = box(o); if (q.left < w.right && w.left < q.right && q.top < w.bottom && w.top < q.bottom) out.push(i + ' covers ' + o); } } if (box('toRoll').right > box('toCrop').left) out.push('top buttons overlap'); return out; }); if (nav.length) { bad++; console.log(n, 'steps', nav); }
  // brightness of this photo alone
  if (await p.locator('#tabs').isVisible()) await p.locator('#tabs button').nth(2).tap(); await p.locator('#ownEv').fill('70'); await p.waitForTimeout(400); await p.screenshot({ path: `${dir}/${n}-own.png` });
  const own = await p.evaluate(() => { const q = document.querySelector('#ownEv').getBoundingClientRect(), r = document.querySelector('#panel').getBoundingClientRect(), i = document.querySelector('#panel'), out = []; if (innerWidth <= 820 && (q.top < r.top || q.bottom > r.bottom + 1)) out.push('own brightness not visible'); if (i.scrollWidth > i.clientWidth) out.push('panel scrolls sideways'); return out; }); if (own.length) { bad++; console.log(n, 'own', own); }
  if (await p.locator('#tabs').isVisible()) await p.locator('#tabs button').first().tap();
  // saving: which photos of the roll
  await p.locator('#save').click(); await p.locator('#rollBox').waitFor(); await p.waitForTimeout(900); await p.screenshot({ path: `${dir}/${n}-save.png` });
  const keep = await p.evaluate(() => { const out = [], d = document.querySelector('#rollBox'); if (d.scrollWidth > d.clientWidth) out.push('save box scrolls sideways'); if (document.querySelector('#picks').clientHeight < 100) out.push('few photos visible'); for (const e of d.querySelectorAll('button')) if (e.offsetParent && e.scrollWidth > e.clientWidth + 1) out.push('text cut: ' + e.textContent); for (const i of ['saveRoll', 'closeRoll']) { const q = document.getElementById(i).getBoundingClientRect(); if (q.top < 0 || q.bottom > innerHeight) out.push('off screen: ' + i); } return out; }); if (keep.length) { bad++; console.log(n, 'save', keep); }
  // the roll offered again after a reload
  await p.locator('#closeRoll').click(); await p.waitForTimeout(1500); await p.reload(); await p.locator('#again').waitFor(); await p.waitForTimeout(1500); await p.screenshot({ path: `${dir}/${n}-again.png` });
  const offer = await p.evaluate(() => { const s = document.querySelector('#stage').getBoundingClientRect(), g = document.querySelector('#again'), q = g.getBoundingClientRect(), out = []; if (q.top < s.top || q.bottom > s.bottom || q.left < s.left || q.right > s.right) out.push('does not fit the stage'); for (const e of g.querySelectorAll('button')) if (e.scrollWidth > e.clientWidth + 1) out.push('text cut: ' + e.textContent); for (const i of ['toRoll', 'toCrop', 'viewTools']) { const w = document.getElementById(i).getBoundingClientRect(); if (q.left < w.right && w.left < q.right && q.top < w.bottom && w.top < q.bottom) out.push('covers ' + i); } return out; }); if (offer.length) { bad++; console.log(n, 'again', offer); }
  if (errs.length) { bad++; console.log(n, 'errors', errs); }
  await c.close();
}));
await b.close(); console.log(bad ? 'LAYOUT PROBLEMS: ' + bad : 'layout ok at ' + Object.keys(sizes).join(', ')); process.exitCode = bad ? 1 : 0;
