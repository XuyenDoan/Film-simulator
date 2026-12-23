// Runs the local server against a pretend GitHub: first deploy, update, bad downloads, restart while offline.
import test from 'node:test'; import assert from 'node:assert/strict'; import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { createHash } from 'node:crypto';
const listen = (s) => new Promise((r) => s.listen(0, '127.0.0.1', () => r(s.address().port)));
test('local server deploys releases and survives bad ones', { timeout: 30000 }, async (t) => {
  let rel = null; const hub = http.createServer((q, r) => { if (!rel) { r.writeHead(404); return r.end(); } r.end(q.url.endsWith('version.json') ? JSON.stringify({ version: rel.v, commit: 'a'.repeat(40), sha256: rel.sha ?? createHash('sha256').update(rel.html).digest('hex') }) : rel.html); });
  const hubPort = await listen(hub), spare = http.createServer(), port = await listen(spare); await new Promise((r) => spare.close(r));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fll-server-')), base = `http://127.0.0.1:${port}`; let child;
  const start = () => { child = spawn(process.execPath, ['deploy/server.mjs'], { env: { ...process.env, PORT: port, HOST: '127.0.0.1', DATA_DIR: dir, CHECK_SECONDS: '0.1', SOURCE: `http://127.0.0.1:${hubPort}` } }); }, stop = () => new Promise((r) => { child.on('close', r); child.kill(); });
  t.after(async () => { await stop(); hub.close(); fs.rmSync(dir, { recursive: true, force: true }); });
  const until = async (f) => { for (let i = 0; i < 100; i++) { try { if (await f()) return; } catch { /* starting */ } await new Promise((r) => setTimeout(r, 50)); } assert.fail('timed out: ' + f); };
  const text = async () => (await fetch(base)).text(), health = async () => (await fetch(base + '/healthz')).json();
  start(); await until(async () => (await fetch(base)).status === 503 && (await health()).error);
  rel = { v: 1, html: '<p>một</p>' }; await until(async () => (await text()) === '<p>một</p>');
  const r = await fetch(base); assert.match(r.headers.get('content-type'), /text\/html/); assert.equal((await fetch(base, { headers: { 'if-none-match': r.headers.get('etag') } })).status, 304);
  assert.equal((await fetch(base + '/version.json')).status, 404); assert.equal((await fetch(base + '/..%2fcurrent.json')).status, 404); assert.equal((await fetch(base, { method: 'POST' })).status, 405);
  rel = { v: 2, html: '<p>hỏng</p>', sha: '0'.repeat(64) }; await until(async () => /checksum/.test((await health()).error)); assert.equal(await text(), '<p>một</p>');
  for (let v = 3; v <= 9; v++) { rel = { v, html: `<p>${v}</p>` }; await until(async () => (await text()) === `<p>${v}</p>`); }
  assert.equal(fs.readdirSync(dir).filter((f) => f.endsWith('.html')).length, 5);
  await stop(); rel = null; start(); await until(async () => (await text()) === '<p>9</p>');
});
