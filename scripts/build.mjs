// Bundles everything (code, styles, fonts, film data) into one HTML file that opens without a server.
import { build } from 'esbuild'; import fs from 'node:fs'; import { createHash } from 'node:crypto';
const root = new URL('../', import.meta.url), read = (p, e = 'utf8') => fs.readFileSync(new URL(p, root), e);
const js = (await build({ entryPoints: [new URL('src/ui/main.ts', root).pathname.replace(/^\/(\w:)/, '$1')], bundle: true, write: false, format: 'iife', target: 'es2022', charset: 'utf8' })).outputFiles[0].text;
const font = (n, range) => `@font-face{font-family:Archivo;font-weight:100 900;font-stretch:62% 125%;font-display:swap;src:url(data:font/woff2;base64,${read(`node_modules/@fontsource-variable/archivo/files/archivo-${n}-standard-normal.woff2`, null).toString('base64')}) format("woff2");unicode-range:${range}}\n`;
const css = font('vietnamese', 'U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB') + font('latin', 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2212') + read('src/ui/style.css');
const notice = '<!-- Film curves: t3mujinpack, MIT License, (c) 2017 Joao Almeida. Font: Archivo, SIL Open Font License 1.1. See THIRD-PARTY.md -->\n';
// The page may run only this script and these styles, and may not reach any other place. A host that adds code of its own needs `--no-csp`.
const lf = (s) => s.replaceAll('\r\n', '\n'), code = lf(js).replaceAll('</script', '<\\/script'), styles = lf(css), sha = (s) => `'sha256-${createHash('sha256').update(s, 'utf8').digest('base64')}'`;
const csp = process.argv.includes('--no-csp') ? '' : `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src ${sha(code)}; style-src ${sha(styles)}; img-src blob: data:; font-src data:; worker-src blob:; base-uri 'none'; form-action 'none'">\n`;
const html = lf(read('src/ui/index.html')).replace('<html', () => notice + '<html').replace('<meta charset="utf-8">\n', (m) => m + csp).replace('/*CSS*/', () => styles).replace('/*JS*/', () => code);
const out = process.argv.find((a) => a.startsWith('--out='))?.slice(6) ?? new URL('film-look-lab.html', root); // --out=file: beside the usual place, for trying a build
fs.writeFileSync(out, html); console.log('film-look-lab.html', Math.round(html.length / 1024) + ' KB');
