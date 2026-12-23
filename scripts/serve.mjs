// Shares the app, and nothing else, with phones on the same Wi-Fi. Photos never leave the phone.
import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os';
const port = Number(process.env.PORT ?? 4173), file = new URL('../film-look-lab.html', import.meta.url);
http.createServer((q, r) => {
  if (new URL(q.url, 'http://x').pathname !== '/') { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache' }); fs.createReadStream(file).pipe(r);
}).on('error', (e) => { console.error(e.code === 'EADDRINUSE' ? `Cong ${port} dang duoc dung. Hay dong cua so Film Look Lab cu roi mo lai.` : e.message); process.exitCode = 1; }).listen(port, '0.0.0.0', () => {
  const ips = Object.values(os.networkInterfaces()).flat().filter((i) => i.family === 'IPv4' && !i.internal).map((i) => i.address);
  console.log('\nTren dien thoai (cung mang Wi-Fi), mo trinh duyet va go mot trong cac dia chi sau:\n'); for (const ip of ips) console.log(`   http://${ip}:${port}`);
  console.log('\nNeu Windows hoi ve tuong lua, chon cho phep mang rieng (Private).\nGiu cua so nay mo trong luc dung. Nhan Ctrl+C de tat.\n');
});
