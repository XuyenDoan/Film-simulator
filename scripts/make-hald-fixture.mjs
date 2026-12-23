// Test reference: every 13th node (12 per axis, exact lattice points) of t3mujinpack's own HaldCLUT exports.
// usage: node scripts/make-hald-fixture.mjs <folder with HaldCLUT *.png>
import fs from 'node:fs'; import path from 'node:path'; import { PNG } from 'pngjs';
const dir = process.argv[2], names = [], parts = [];
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.png')).sort()) {
  const png = PNG.sync.read(fs.readFileSync(path.join(dir, f))), b = Buffer.alloc(12 ** 3 * 3); let i = 0;
  if (png.width !== 1728) throw new Error(f);
  for (let z = 0; z < 144; z += 13) for (let y = 0; y < 144; y += 13) for (let x = 0; x < 144; x += 13) { const p = (x + 144 * (y + 144 * z)) * 4; b[i++] = png.data[p]; b[i++] = png.data[p + 1]; b[i++] = png.data[p + 2]; }
  names.push(f.replace(/^t3mujinpack - .+? - |\.png$/g, '').replace('Kodakchrome', 'Kodachrome').toLowerCase().replace(/[^a-z0-9]+/g, '-')); parts.push(b);
}
fs.writeFileSync(new URL('../test/hald.bin', import.meta.url), Buffer.concat(parts)); fs.writeFileSync(new URL('../test/hald.json', import.meta.url), JSON.stringify(names));
console.log(names.length, 'references');
