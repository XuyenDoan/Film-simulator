import test from 'node:test'; import assert from 'node:assert/strict'; import { createHash } from 'node:crypto'; import { readFileSync, writeFileSync } from 'node:fs';
import { deltaE2000, oklabToSrgb, srgbToLab, srgbToOklab, type RGB } from '../src/engine/color.ts';
import { FILMS } from '../src/engine/film.ts';
import { bake, sample } from '../src/engine/lut.ts';
import { FIRST_PICKS, GROUPS, SCENES, RETIRED, STYLES, styleByKey, styleKey } from '../src/engine/styles.ts';
import { choose, colourFn, effect, fullFn, isMono, neutral, sanitize, withGrain, type Look } from '../src/engine/look.ts';
import { channelFns, curveFn } from '../src/engine/grade.ts';
import { apart, CHART, meanDE, SKIN, skinShift } from './charts.ts';

const look = (o: Partial<Look>): Look => ({ ...neutral(), ...o }), on = (film: string, o: Partial<Look> = {}): Look => ({ ...choose(neutral(), film), ...o });
const through = (l: Look, cs: RGB[]) => { const f = fullFn(l); return cs.map(f); }, L = (c: RGB) => srgbToLab(c)[0], grey = (v: number): RGB => [v, v, v];
const chroma = (c: RGB) => { const p = srgbToLab(c); return Math.hypot(p[1], p[2]); }, de = (a: RGB, b: RGB) => deltaE2000(srgbToLab(a), srgbToLab(b));
const greyAt = (l: number) => { let lo = 0, hi = 1; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (L(grey(m)) < l) lo = m; else hi = m; } return grey(lo); };

test('39 looks, complete and labelled', () => {
  assert.equal(STYLES.length, 39); assert.equal(new Set(STYLES.map((s) => s.name)).size, 39); assert.equal(new Set(STYLES.map((s) => s.id)).size, 39);
  const count = (g: string) => STYLES.filter((s) => s.group === g).length; assert.deepEqual(GROUPS.map(([g]) => count(g)), [7, 6, 4, 7, 4, 11]);
  for (const s of STYLES) { assert.ok(s.trait && s.suits && s.avoid && s.inspired && s.scenes.length, s.id); const l = sanitize(on(styleKey(s))); assert.deepEqual(l, on(styleKey(s)), s.id); }
  for (const [k] of SCENES) assert.ok(STYLES.some((s) => s.scenes.includes(k)), k); for (const k of FIRST_PICKS) assert.ok(styleByKey(k) || FILMS.some((f) => f.id === k), k);
});
test('every pair of looks can be told apart: 3 across groups, 2 inside one and against the films', () => {
  const charts = STYLES.map((s) => through(on(styleKey(s)), CHART)), films = FILMS.map((f) => through(look({ film: f.id }), CHART)); let near = [9, ''] as [number, string], inside = [9, ''] as [number, string], film = [9, ''] as [number, string]; const bad: string[] = [];
  STYLES.forEach((a, i) => {
    for (let j = i + 1; j < STYLES.length; j++) { const b = STYLES[j], d = apart(charts[i], charts[j]), same = a.group === b.group, n = `${a.id} / ${b.id}`; if (same) { if (d < inside[0]) inside = [d, n]; } else if (d < near[0]) near = [d, n]; if (d < (same ? 2 : 3)) bad.push(`${n} ${d.toFixed(2)}`); }
    FILMS.forEach((f, j) => { if (a.id === 'mono-rich' && f.shelf === 'bw') return; const d = apart(charts[i], films[j]), n = `${a.id} / ${f.id}`; if (d < film[0]) film = [d, n]; if (d < 2) bad.push(`${n} ${d.toFixed(2)}`); });
  });
  console.log(`closest across groups ${near[0].toFixed(2)} (${near[1]}), inside a group ${inside[0].toFixed(2)} (${inside[1]}), to a film ${film[0].toFixed(2)} (${film[1]})`); assert.deepEqual(bad, []);
});
test('looks: strength 0 is the photo and grows evenly; greys never turn back', () => {
  for (const s of STYLES) {
    const at = [0, 25, 50, 75, 100].map((strength) => meanDE(through(on(styleKey(s), { strength }), CHART), CHART)); assert.ok(at[0] <= 0.5, s.id); for (let i = 1; i < 5; i++) assert.ok(at[i] > at[i - 1], `${s.id} ${at}`);
    const f = fullFn(on(styleKey(s))); let p = -1; for (let i = 0; i <= 64; i++) { const v = L(f(grey(i / 64))); assert.ok(v >= p - 0.05, `${s.id} grey ${i}`); p = v; }
  }
});
test('skin: held at 100, still natural at the default 50', () => {
  const worst = { full: [0, 9, 0, 0], half: [0, 0, 0] };
  for (const s of STYLES) {
    if (s.id === 'mono-rich') continue; const a = skinShift(SKIN, through(on(styleKey(s), { skin: 100, skinEven: 0 }), SKIN)), b = skinShift(SKIN, through(on(styleKey(s), { skinEven: 0 }), SKIN)); assert.equal(on(styleKey(s)).skin, 50);
    assert.ok(a.hue <= 3 && a.min >= 0.9 && a.max <= 1.15 && a.pale <= 4, `${s.id} 100: ${JSON.stringify(a)}`); assert.ok(b.hue <= 6 && b.max <= 1.25 && b.pale <= 6, `${s.id} 50: ${JSON.stringify(b)}`);
    worst.full = [Math.max(worst.full[0], a.hue), Math.min(worst.full[1], a.min), Math.max(worst.full[2], a.max), Math.max(worst.full[3], a.pale)]; worst.half = [Math.max(worst.half[0], b.hue), Math.max(worst.half[1], b.max), Math.max(worst.half[2], b.pale)];
  }
  console.log('worst skin at 100 (hue, chroma low, high, pale), at 50 (hue, chroma, pale):', worst.full.map((v) => +v.toFixed(2)), worst.half.map((v) => +v.toFixed(2)));
});
test('skin correction: turns and lightens skin, leaves other colours alone', () => {
  const others = CHART.slice(2);
  for (const t of [-100, 100]) {
    const hue = through(look({ skinHue: t }), SKIN), light = through(look({ skinLight: t }), SKIN);
    SKIN.forEach((c, i) => { const p = srgbToLab(c), q = srgbToLab(hue[i]); if (Math.hypot(p[1], p[2]) >= 10) { const d = ((Math.atan2(q[2], q[1]) - Math.atan2(p[2], p[1])) * 180) / Math.PI * Math.sign(t); assert.ok(d >= 6 && d <= 15, `hue ${i} ${d}`); } const up = (L(light[i]) - p[0]) * Math.sign(t); assert.ok(up >= 4 && up <= 12, `light ${i} ${up}`); });
    for (const o of [{ skinHue: t }, { skinLight: t }]) through(look(o), others).forEach((c, i) => assert.ok(de(c, others[i]) <= 1, `other ${i} ${de(c, others[i])}`));
  }
});
test('wheels: zero is nothing, zones stay apart, greys never turn back', () => {
  for (const c of CHART) assert.ok(de(fullFn(look({ balance: 60 }))(c), c) < 1e-6);
  for (const h of [0, 90, 180, 270]) { const lo = fullFn(look({ wheels: [[h, 50, 0], [0, 0, 0], [0, 0, 0]] })), hi = fullFn(look({ wheels: [[0, 0, 0], [0, 0, 0], [h, 50, 0]] })), [d, m, l] = [20, 50, 80].map(greyAt); assert.ok(de(lo(d), d) >= 3 && de(lo(m), m) <= 1 && de(hi(l), l) >= 3 && de(hi(m), m) <= 1, `${h}`); }
  for (const a of [-100, 100]) for (const b of [-100, 100]) for (const c of [-100, 100]) for (const balance of [-100, 0, 100]) { const f = fullFn(look({ balance, wheels: [[40, 100, a], [200, 100, b], [300, 100, c]] })); let p = -1; for (let i = 0; i <= 96; i++) { const v = L(f(grey(i / 96))); assert.ok(v >= p - 0.06, `${a} ${b} ${c} ${balance} @${i}: ${v} < ${p}`); p = v; } }
});
test('whites, blacks and vibrance', () => {
  const mid = greyAt(50); for (const whites of [-100, 100]) for (const blacks of [-100, 100]) for (const contrast of [-100, 0, 100]) for (const shadows of [-100, 0, 100]) { const o = { whites, blacks, contrast, shadows }, f = fullFn(look(o)); if (!contrast && !shadows) assert.ok(Math.abs(L(f(mid)) - 50) <= 2); let p = -1; for (let i = 0; i <= 128; i++) { const v = f(grey(i / 128))[0]; assert.ok(v >= p - 1e-9, JSON.stringify(o)); p = v; } }
  assert.ok(L(fullFn(look({ whites: 100 }))(greyAt(85))) > 88 && L(fullFn(look({ blacks: -100 }))(greyAt(15))) < 11);
  const f = fullFn(look({ vibrance: 100 })), gain = (c: RGB) => chroma(f(c)) / chroma(c) - 1, pale = ['b9c4cf', 'c5cfbd', 'cdbfd0'], strong = ['af363c', '1f5fc4', '2f9a3a'], hex = (h: string) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as RGB, avg = (q: string[]) => q.reduce((s, h) => s + gain(hex(h)), 0) / q.length;
  assert.ok(avg(pale) >= 2 * avg(strong), `${avg(pale)} ${avg(strong)}`); assert.ok(skinShift(SKIN, through(look({ vibrance: 100 }), SKIN)).hue <= 2);
});
test('curves: straight is nothing, ends hold, bad ones are refused', () => {
  assert.equal(channelFns(neutral()), null); const c = curveFn([0, 0, 64, 40, 190, 215, 255, 255]); let p = -1; for (let i = 0; i <= 255; i++) { const v = c(i / 255); assert.ok(v >= p); p = v; } assert.ok(Math.abs(c(64 / 255) - 40 / 255) < 1e-9);
  const back = (all: unknown) => sanitize({ curves: { all } }).curves.all; assert.deepEqual(back([0, 0, 64, 40, 255, 255]), [0, 0, 64, 40, 255, 255]); for (const bad of [[0, 0], [0, 0, 0, 9, 255, 255], [9, 0, 3, 1], [0, 0, NaN, 1, 255, 255], 'x', Array(40).fill(1)]) assert.deepEqual(back(bad), [0, 0, 255, 255]);
});
test('style tables: 33 points hold the recipe', () => {
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, cs = Array.from({ length: 300 }, () => [rnd(), rnd(), rnd()] as RGB), all: number[] = [];
  for (const s of STYLES.filter((_, i) => i % 4 === 0)) { const f = colourFn(on(styleKey(s))), t = bake(33, f); for (const c of cs) all.push(de(f(c), sample(t, c))); }
  all.sort((a, b) => a - b); console.log('style table error: p95', all[Math.floor(all.length * 0.95)].toFixed(2), 'max', all.at(-1)!.toFixed(2)); assert.ok(all[Math.floor(all.length * 0.95)] <= 0.5 && all.at(-1)! <= 2);
});
test('what comes with a look changes with it, what was set by hand stays', () => {
  const neon = on('style:hongkong-neon@1'); assert.deepEqual([neon.halation, neon.halationSize, neon.grain, neon.skin], [22, 40, 18, 50]);
  const mine = choose({ ...neon, halation: 50, own: ['halation'] }, 'kodak-gold-200'); assert.deepEqual([mine.halation, mine.halationSize, mine.skin], [50, 40, 50]); assert.equal(choose(neon, 'none').halation, 0);
  assert.equal(effect({ ...neon, strength: 50 }, 'halation'), 11); assert.equal(effect({ ...neon, strength: 50, own: ['halation'] }, 'halation'), 22); assert.equal(effect(look({ film: 'cinestill-800t', strength: 50, halation: 60 }), 'halation'), 60);
  const bw = on('style:mono-rich@1'); assert.ok(isMono(bw)); assert.equal(bw.skin, 0); for (const c of through({ ...bw, skin: 100, skinHue: 100 }, SKIN)) assert.ok(chroma(c) < 0.1);
  assert.ok(withGrain(neon, 'soft').grain < 18); const old = sanitize({ film: 'cinestill-800t', halation: 60, grainSize: 50 }); assert.deepEqual(old.own, ['skin', 'grainSize']); assert.equal(old.skin, 0); /* its colour stays */ assert.equal(on('ilford-hp5-plus-400').skin, 0); assert.equal(sanitize({ film: 'style:hongkong-neon@1' }).halation, 22);
});
test('even skin: yellow and green patches come to common skin, lips and other colours stay', () => {
  const at = (h: number, C = 0.06, L = 0.72) => oklabToSrgb([L, C * Math.cos((h * Math.PI) / 180), C * Math.sin((h * Math.PI) / 180)]), hue = (c: RGB) => { const o = srgbToOklab(c); return (Math.atan2(o[2], o[1]) * 180) / Math.PI; }, f = fullFn(look({ skinEven: 100 }));
  for (const h of [70, 80, 88]) assert.ok(Math.abs(hue(f(at(h))) - 58) <= 0.45 * (h - 58), `${h} to ${hue(f(at(h)))}`); for (const c of [at(20), at(30), at(40), at(50), at(58)]) assert.ok(de(f(c), c) <= 1, `${hue(c)} moved ${de(f(c), c)}`);
  for (const c of [at(140), at(250), [0.5, 0.5, 0.5] as RGB]) assert.ok(de(f(c), c) <= 0.5); let last = hue(f(at(40))); for (let h = 41; h < 110; h++) { const v = hue(f(at(h))); assert.ok(v >= last - 0.6, `folds back at ${h}`); last = v; }
});
/** A released recipe never changes, so that old looks keep their colour: a new version gets a new number. */
const RELEASED: Record<string, string> = JSON.parse(readFileSync(new URL('./recipes.json', import.meta.url), 'utf8'));
test('released recipes do not change', () => {
  const now = Object.fromEntries([...STYLES, ...RETIRED].map((s) => [styleKey(s), createHash('sha1').update(JSON.stringify([s.recipe, s.effects])).digest('hex').slice(0, 12)]));
  if (process.env.RELEASE) writeFileSync(new URL('./recipes.json', import.meta.url), JSON.stringify({ ...now, ...RELEASED }, null, 1) + '\n'); // adds new ones, never replaces
  for (const [k, h] of Object.entries(RELEASED)) assert.equal(now[k], h, k + ' was released with other numbers'); assert.deepEqual(Object.keys(now).filter((k) => !(k in RELEASED) && !process.env.RELEASE), [], 'new recipes: run once with RELEASE=1');
});
