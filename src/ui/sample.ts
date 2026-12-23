/** A drawn practice picture (dusk on a river with lanterns), so the app opens with something to look at. */
export function samplePhoto(): HTMLCanvasElement {
  const W = 1800, H = 1200, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d')!; let s = 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const lin = (y0: number, y1: number, st: [number, string][]) => { const g = x.createLinearGradient(0, y0, 0, y1); for (const [p, k] of st) g.addColorStop(p, k); return g; };
  const glow = (px: number, py: number, r: number, k: string, a: number) => { const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, k); g.addColorStop(1, k + '00'); x.globalAlpha = a; x.fillStyle = g; x.fillRect(px - r, py - r, 2 * r, 2 * r); x.globalAlpha = 1; };
  x.fillStyle = lin(0, 660, [[0, '#4d6c9c'], [0.45, '#8d93b4'], [0.75, '#dba793'], [1, '#f3c98f']]); x.fillRect(0, 0, W, 660);
  glow(1330, 480, 420, '#ffe2a8', 0.8); x.fillStyle = '#fff6dc'; x.beginPath(); x.arc(1330, 470, 40, 0, 7); x.fill();
  x.filter = 'blur(14px)'; for (let i = 0; i < 26; i++) { x.globalAlpha = 0.16; x.fillStyle = i % 3 ? '#f6d0bd' : '#717ba6'; x.beginPath(); x.ellipse(R() * W, 90 + R() * 400, 130 + R() * 260, 8 + R() * 20, 0, 0, 7); x.fill(); } x.filter = 'none'; x.globalAlpha = 1;
  for (const [y, k, a] of [[560, '#7f86a0', 60], [600, '#5c6880', 44]] as const) { x.fillStyle = k; x.beginPath(); x.moveTo(0, 680); for (let i = 0; i <= W; i += 20) x.lineTo(i, y - a * Math.sin(i / 260 + a) - a * 0.4 * Math.sin(i / 90)); x.lineTo(W, 680); x.fill(); }
  const walls = ['#d9a441', '#c98c3a', '#e2b75c', '#b9643f', '#d8c39a', '#6f8f86'], lamps: [number, number, string, number][] = [];
  for (let i = 0, px = -20; px < 1120; i++) {
    const w = 130 + R() * 70, h = 170 + R() * 110, y = 680 - h;
    x.fillStyle = lin(y, 680, [[0, walls[i % 6]], [1, '#5b3a26']]); x.fillRect(px, y, w, h);
    x.fillStyle = '#5a2f22'; x.beginPath(); x.moveTo(px - 12, y); x.lineTo(px + 22, y - 44); x.lineTo(px + w - 22, y - 44); x.lineTo(px + w + 12, y); x.fill();
    for (let k = 0; k < 2; k++) for (let r = 0; r < 2; r++) { const wx = px + 22 + (k * (w - 44)) / 1.8, wy = y + 26 + r * 82; x.fillStyle = R() > 0.45 ? '#ffd98a' : '#33424a'; x.fillRect(wx, wy, 30, 50); x.strokeStyle = '#3c5a4c'; x.lineWidth = 5; x.strokeRect(wx, wy, 30, 50); }
    lamps.push([px + w / 2, y + 74, ['#e2362b', '#f0a01f', '#d94a86', '#3f9a5a'][i % 4], 17]); px += w + 4;
  }
  for (const [tx, ty, r] of [[1180, 560, 90], [1255, 600, 66], [1120, 620, 60]]) for (let i = 0; i < 260; i++) { const a = R() * 7, q = Math.sqrt(R()) * r; x.fillStyle = ['#2f5a34', '#3f7140', '#61883f', '#264a31'][i & 3]; x.beginPath(); x.arc(tx + q * Math.cos(a), ty + q * Math.sin(a), 7 + R() * 8, 0, 7); x.fill(); }
  x.fillStyle = '#4b443e'; x.fillRect(0, 672, W, 16);
  for (const [lx, ly, k, r] of lamps) { glow(lx, ly, 80, k, 0.55); x.fillStyle = k; x.beginPath(); x.ellipse(lx, ly, r, r * 1.2, 0, 0, 7); x.fill(); x.fillStyle = '#fff3cf'; x.beginPath(); x.ellipse(lx, ly, r * 0.55, r * 0.8, 0, 0, 7); x.fill(); }
  // river: the scene above mirrored in thin wavering slices
  const up = document.createElement('canvas'); up.width = W; up.height = 688; up.getContext('2d')!.drawImage(c, 0, 0);
  for (let y = 0; y < H - 688; y += 3) x.drawImage(up, 0, Math.max(0, 684 - y * 1.25), W, 4, (Math.sin(y / 7) + Math.sin(y / 2.7)) * (2 + y / 26) - 45, 688 + y, W + 90, 4);
  x.fillStyle = lin(688, H, [[0, 'rgb(30 50 70/.18)'], [1, 'rgb(12 28 44/.72)']]); x.fillRect(0, 688, W, H - 688);
  for (let i = 0; i < 150; i++) { x.globalAlpha = 0.25 + R() * 0.4; x.fillStyle = '#ffdca0'; const d = R(); x.fillRect(1330 + (R() - 0.5) * (90 + d * 300), 694 + d * 420, 14 + d * 46, 2 + d * 3); } x.globalAlpha = 1;
  // boat, rower, lanterns
  x.fillStyle = '#3a2a20'; x.beginPath(); x.moveTo(690, 925); x.quadraticCurveTo(980, 1035, 1310, 905); x.quadraticCurveTo(1230, 1010, 1010, 1020); x.quadraticCurveTo(780, 1018, 690, 925); x.fill();
  x.strokeStyle = '#94653a'; x.lineWidth = 7; x.beginPath(); x.moveTo(690, 925); x.quadraticCurveTo(980, 1035, 1310, 905); x.stroke();
  x.fillStyle = '#7a2440'; x.beginPath(); x.moveTo(925, 972); x.quadraticCurveTo(925, 850, 985, 842); x.quadraticCurveTo(1050, 850, 1055, 978); x.fill();
  x.fillStyle = '#c98f6b'; x.beginPath(); x.ellipse(987, 812, 25, 32, 0, 0, 7); x.fill(); x.beginPath(); x.ellipse(1066, 916, 13, 11, 0, 0, 7); x.fill();
  x.fillStyle = lin(745, 805, [[0, '#f0deb2'], [1, '#b8975c']]); x.beginPath(); x.moveTo(987, 742); x.lineTo(1062, 804); x.quadraticCurveTo(987, 822, 912, 804); x.fill();
  x.strokeStyle = '#5b4029'; x.lineWidth = 6; x.beginPath(); x.moveTo(1040, 890); x.lineTo(1215, 1070); x.stroke();
  for (const [lx, ly, k] of [[770, 915, '#f08a24'], [1210, 905, '#e23a2e'], [500, 1060, '#f0a92c'], [1520, 1010, '#df5a92'], [270, 960, '#ef7d2a']] as const) { glow(lx, ly, 130, k, 0.6); x.fillStyle = k; x.beginPath(); x.ellipse(lx, ly, 25, 20, 0, 0, 7); x.fill(); x.fillStyle = '#fffbe9'; x.beginPath(); x.ellipse(lx, ly, 13, 12, 0, 0, 7); x.fill(); }
  return c;
}
