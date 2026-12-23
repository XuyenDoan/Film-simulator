// Serves Film Look Lab on this computer and keeps it up to date with the newest GitHub release.
// It only ever downloads one HTML file, checks its SHA-256, and serves it. Nothing from the repository is run here.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto'; import { fileURLToPath } from 'node:url';

const env = process.env, port = Number(env.PORT ?? 3003), host = env.HOST ?? '127.0.0.1', every = Number(env.CHECK_SECONDS ?? 60) * 1000;
const source = env.SOURCE ?? 'https://github.com/XuyenDoan/Film-simulator/releases/latest/download';
const dir = env.DATA_DIR ?? path.join(path.dirname(fileURLToPath(import.meta.url)), 'releases'), pointer = path.join(dir, 'current.json'), KEEP = 5, MAX = 16 * 2 ** 20;
fs.mkdirSync(dir, { recursive: true });
const sha = (b) => createHash('sha256').update(b).digest('hex'), pageOf = (v) => path.join(dir, `${v}.html`);
const replace = (file, data) => { fs.writeFileSync(file + '.tmp', data); fs.renameSync(file + '.tmp', file); };
const log = (m) => { const line = `${new Date().toISOString()} ${m}\n`; process.stdout.write(line); try { const f = path.join(dir, 'deploy.log'); if (fs.existsSync(f) && fs.statSync(f).size > 1e6) fs.renameSync(f, f + '.old'); fs.appendFileSync(f, line); } catch { /* serving matters more than logging */ } };

let live = null, lastError = '', checked = null;
try { const info = JSON.parse(fs.readFileSync(pointer, 'utf8')), page = fs.readFileSync(pageOf(info.version)); if (sha(page) !== info.sha256) throw new Error('saved page is damaged'); live = { info, page }; log(`serving saved version ${info.version}`); } catch (e) { if (e.code !== 'ENOENT') log(`saved version not usable: ${e.message}`); }

async function get(name) {
  const r = await fetch(`${source}/${name}`, { signal: AbortSignal.timeout(30000), headers: { 'user-agent': 'film-look-lab-updater', 'cache-control': 'no-cache' } });
  if (!r.ok) throw new Error(`${name}: HTTP ${r.status}`);
  const b = Buffer.from(await r.arrayBuffer()); if (b.length > MAX) throw new Error(`${name}: too large`); return b;
}
async function check() {
  try {
    const { version, commit, sha256 } = JSON.parse(String(await get('version.json')));
    if (!Number.isSafeInteger(version) || !/^[0-9a-f]{64}$/.test(sha256) || !/^[0-9a-f]{40}$/.test(commit)) throw new Error('version.json is not valid');
    if (version !== live?.info.version || sha256 !== live.info.sha256) {
      const page = await get('film-look-lab.html'); if (sha(page) !== sha256) throw new Error(`version ${version}: checksum does not match, keeping the current page`);
      const info = { version, commit, sha256, deployedAt: new Date().toISOString() };
      replace(pageOf(version), page); replace(pointer, JSON.stringify(info)); live = { info, page }; log(`deployed version ${version} (${commit.slice(0, 7)})`);
      for (const v of fs.readdirSync(dir).filter((f) => /^\d+\.html$/.test(f)).map((f) => parseInt(f)).filter((v) => v !== version).sort((a, b) => b - a).slice(KEEP - 1)) fs.rmSync(pageOf(v));
    }
    if (lastError) log('update check works again'); lastError = '';
  } catch (e) { const m = e.cause?.code ?? e.message; if (m !== lastError) log(`update check failed: ${m}`); lastError = m; }
  checked = new Date().toISOString();
}

http.createServer((q, r) => {
  const send = (code, type, body, extra = {}) => { r.writeHead(code, { 'content-type': type, 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', ...extra }); r.end(q.method === 'HEAD' ? undefined : body); };
  const p = q.url.split('?')[0];
  if (q.method !== 'GET' && q.method !== 'HEAD') return send(405, 'text/plain', 'Method not allowed');
  if (p === '/healthz') return send(live ? 200 : 503, 'application/json', JSON.stringify({ ...live?.info, checked, error: lastError || undefined }));
  if (p !== '/') return send(404, 'text/plain', 'Not found');
  if (!live) return send(503, 'text/plain; charset=utf-8', 'Đang tải phiên bản đầu tiên, hãy thử lại sau một phút.', { 'retry-after': '30' });
  const etag = `"${live.info.sha256}"`; if (q.headers['if-none-match'] === etag) return send(304, 'text/html; charset=utf-8', undefined, { etag });
  send(200, 'text/html; charset=utf-8', live.page, { etag });
}).on('error', (e) => { log(`cannot start: ${e.message}`); process.exit(1); }).listen(port, host, async () => { log(`listening on http://${host}:${port}`); for (;;) { await check(); await new Promise((r) => setTimeout(r, every)); } });
