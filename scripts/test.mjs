// Colour maths, browser behaviour, layout and the local server are tested at the same time. `npm test -- engine` runs one part, `browser:1/4` a quarter of it.
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const shots = fs.mkdtempSync(path.join(os.tmpdir(), 'fll-')), ts = ['--experimental-strip-types', '--no-warnings', '--test', '--test-reporter=spec'];
const parts = { engine: [...ts, 'test/engine.test.ts', 'test/finish.test.ts', 'test/crop.test.ts', 'test/styles.test.ts'], browser: [...ts, 'test/ui.test.ts'], layout: ['test/shots.mjs', shots], server: [...ts, 'test/server.test.mjs'] }, asked = process.argv.slice(2);
for (const a of asked) if (!parts[a.split(':')[0]]) throw new Error('Unknown part: ' + a);
const run = (n) => new Promise((r) => { let o = ''; const [part, shard] = n.split(':'), p = spawn(process.execPath, parts[part], { env: { ...process.env, ...(shard && { SHARD: shard }) } }); p.stdout.on('data', (d) => (o += d)); p.stderr.on('data', (d) => (o += d)); p.on('close', (c) => { console.log(`\n=== ${n}: ${c === 0 ? 'ok' : 'FAILED'}\n${o}`); if (c !== 0 && process.env.GITHUB_ACTIONS) console.log(`::error title=${n}::` + (o.split('failing tests:')[1] ?? o).trim().slice(0, 3000).replaceAll('%', '%25').replaceAll('\r', '').replaceAll('\n', '%0A')); r(c); }); });
const codes = await Promise.all((asked.length ? asked : Object.keys(parts)).map(run));
fs.rmSync(shots, { recursive: true, force: true }); process.exitCode = codes.some((c) => c !== 0) ? 1 : 0;
