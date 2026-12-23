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
      for (const e of document.querySelectorAll('header button,#tabs button,#viewTools button')) if (seen(e)) { const q = e.getBoundingClientRect(); if (q.left < 0 || q.right > W + 0.5 || q.bottom > H + 0.5) out.push('off screen: ' + e.textContent + e.id); if (e.scrollWidth > e.clientWidth + 1) out.push('text cut: ' + e.textContent); if (q.height < 40) out.push('small target: ' + e.textContent); }
      const want = { film: 'strength', light: 'exposure', colour: 'temp', texture: 'grain', mine: 'lookName' }[tab], c = document.getElementById(want), cr = c.getBoundingClientRect(), pr = document.querySelector('#panel').getBoundingClientRect(); if (!c.offsetParent || cr.top < pr.top || cr.bottom > pr.bottom + 1) out.push('control not visible: ' + want);
      for (const e of document.querySelectorAll('header button')) if (e.offsetHeight > 46) out.push('button text wraps: ' + e.textContent);
      for (const e of document.querySelectorAll('.frame b')) if (e.offsetParent && e.scrollWidth > e.clientWidth + 1) out.push('film name cut: ' + e.textContent);
      const pn = document.querySelector('#panel'); if (pn.scrollWidth > pn.clientWidth) out.push('panel scrolls sideways');
      return out;
    }, tab);
    if (r.length) { bad++; console.log(n, tab, r); }
  };
  await check('film'); await p.screenshot({ path: `${dir}/${n}.png` });
  if (await p.locator('#tabs').isVisible()) for (const [i, t] of ['light', 'colour', 'texture', 'mine'].entries()) { await p.locator('#tabs button').nth(i + 1).tap(); await p.waitForTimeout(150); await check(t); if (n === 'phone' || n === 'sideways') await p.screenshot({ path: `${dir}/${n}-${t}.png` }); }
  if (errs.length) { bad++; console.log(n, 'errors', errs); }
  await c.close();
}));
await b.close(); console.log(bad ? 'LAYOUT PROBLEMS: ' + bad : 'layout ok at ' + Object.keys(sizes).join(', ')); process.exitCode = bad ? 1 : 0;
