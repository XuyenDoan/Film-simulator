import { clamp01, toLinear } from './color.ts';
import { channelFns, usesOklab, wheelVectors, zonePivot } from './grade.ts';
import type { Lut3D } from './lut.ts';
import { effect, fullFn, gains, gradeOf, holdOf, isMono, ownGains, type Look } from './look.ts';
import { needsTable, tableKey, tableOf } from './tables.ts';

const VERT = `#version 300 es
uniform vec4 view; // x, y, width, height of the visible part of the photo, 0..1, top-left origin
uniform float flip;
out vec2 uv;
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  uv = view.xy + view.zw * vec2(p.x, flip > 0. ? 1. - p.y : p.y);
  gl_Position = vec4(p * 2. - 1., 0., 1.);
}`;

const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler3D;
in vec2 uv; out vec4 o;
uniform sampler2D src;
`;

const GAIN = `
vec3 gainBy(vec3 x, vec3 k) { return mix(k * x, k * x / (1. + (k - 1.) * x), step(1., k)); }
vec3 enc(vec3 c) { return mix(12.92 * c, 1.055 * pow(max(c, 1e-6), vec3(1. / 2.4)) - .055, step(.0031308, c)); }
vec3 dec(vec3 c) { return mix(c / 12.92, pow((max(c, 0.) + .055) / 1.055, vec3(2.4)), step(.04045, c)); }
const vec3 LUM = vec3(.2126, .7152, .0722);
float luma(vec3 c) { return enc(vec3(dot(c, LUM))).r; }
`;

/** What the soft maps are made from, as square roots so that 8 bits also do. 0: light bright enough to pass through the emulsion and bounce off the film base. 1: highlights in their own colour. 2: brightness. */
const PICK = `${HEAD}
uniform vec3 gain; uniform int kind;${GAIN}
void main() {
  vec3 c = gainBy(texture(src, uv).rgb, gain); float top = max(max(c.r, c.g), c.b);
  if (kind == 0) o = vec4(sqrt(dot(c, vec3(.45, .45, .1)) * smoothstep(.35, .95, max(c.r, c.g))));
  else if (kind == 1) o = vec4(sqrt(c * smoothstep(.55, 1., top)), 1.);
  else o = vec4(sqrt(luma(c)));
}`;
/** Average down before a wide blur; otherwise its 25 taps leave holes and small lights turn into a grid of dots. */
const SHRINK = `${HEAD}
uniform vec2 dir; // size of one output pixel
void main() { vec3 s = vec3(0.); for (int i = 0; i < 16; i++) { vec3 v = texture(src, uv + dir * ((vec2(i & 3, i >> 2) + .5) / 4. - .5)).rgb; s += v * v; } o = vec4(sqrt(s / 16.), 1.); }`;
const BLUR = `${HEAD}
uniform vec2 dir; // one sigma
void main() {
  vec3 s = vec3(0.); float w = 0.;
  for (int i = -12; i <= 12; i++) { float t = float(i) / 4.8, k = exp(-.5 * t * t); vec3 v = texture(src, uv + dir * t).rgb; s += k * v * v; w += k; }
  o = vec4(sqrt(s / w), 1.);
}`;

// GRADE repeats src/engine/grade.ts line for line: change both together.
const GRADE = `
float S(float a, float b, float x) { return smoothstep(a, b, x); }
vec3 lab(vec3 c) {
  vec3 l = pow(max(mat3(.4122214708, .2119034982, .0883024619, .5363325363, .6806995451, .2817188376, .0514459929, .1073969566, .6299787005) * c, 0.), vec3(1. / 3.));
  return mat3(.2104542553, 1.9779984951, .0259040371, .793617785, -2.428592205, .7827717662, -.0040720468, .4505937099, -.808675766) * l;
}
vec3 unlab(vec3 o) {
  vec3 l = vec3(o.x + .3963377774 * o.y + .2158037573 * o.z, o.x - .1055613458 * o.y - .0638541728 * o.z, o.x - .0894841775 * o.y - 1.291485548 * o.z); l = l * l * l;
  return mat3(4.0767416621, -1.2684380046, -.0041960863, -3.3077115913, 2.6097574011, -.7034186147, .2309699292, -.3413193965, 1.707614701) * l;
}
bool inside(vec3 c) { return all(greaterThanEqual(c, vec3(-1e-4))) && all(lessThanEqual(c, vec3(1.0001))); }
vec3 fit(vec3 v) {
  v.x = clamp(v.x, 0., 1.); vec3 c = unlab(v);
  if (!inside(c)) { float lo = 0., hi = 1.; for (int i = 0; i < 10; i++) { float k = (lo + hi) * .5; if (inside(unlab(vec3(v.x, v.yz * k)))) lo = k; else hi = k; } c = unlab(vec3(v.x, v.yz * lo)); }
  return enc(clamp(c, 0., 1.));
}
float skin(vec3 v) {
  float C = length(v.yz); if (C < .003) return 0.;
  float d = degrees(atan(v.z, v.y)) - 64.; if (d < -180.) d += 360.;
  return (d < 0. ? 1. - S(28., 50., -d) : 1. - S(24., 50., d)) * S(.003, .018, C) * (1. - S(.09, .135, C)) * S(.1, .22, v.x) * (1. - S(.96, 1., v.x));
}`;

const FINAL = `${HEAD}
uniform sampler3D lut; uniform sampler2D tab, halo, glow, base;
uniform vec3 gain, own, black, zones; uniform vec3 wheel[3]; uniform vec2 cells, pixels, size, texel; uniform uint seed;
uniform float lutN, tabOn, haloAmt, glowAmt, clarity, sharp, hold, sat, vib, turn, lift, even, spare, pivot, labOn, vignette, grainAmt, rough, colourGrain, original, split, dither;
${GAIN}${GRADE}
uvec3 pcg(uvec3 v) {
  v = v * 1664525u + 1013904223u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  v ^= v >> 16u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; return v;
}
vec4 node(ivec2 p, uint s) { // four near-Gaussian values, s.d. 1
  uvec3 a = pcg(uvec3(uvec2(p), s)), b = pcg(uvec3(uvec2(p), s + 1u));
  vec3 u = vec3(a) / 4294967296., v = vec3(b) / 4294967296.;
  vec2 r = sqrt(-2. * log(max(vec2(u.x, v.x), 1e-6)));
  return vec4(r.x * cos(6.2831853 * u.y), r.x * sin(6.2831853 * u.y), r.y * cos(6.2831853 * v.y), r.y * sin(6.2831853 * v.y));
}
vec4 noise(vec2 p, uint s) { // smooth lattice noise, variance evened out between nodes
  ivec2 i = ivec2(floor(p)); vec2 f = fract(p); f = f * f * (3. - 2. * f);
  vec4 w = vec4((1. - f.x) * (1. - f.y), f.x * (1. - f.y), (1. - f.x) * f.y, f.x * f.y);
  return (w.x * node(i, s) + w.y * node(i + ivec2(1, 0), s) + w.z * node(i + ivec2(0, 1), s) + w.w * node(i + ivec2(1, 1), s)) / length(w);
}
mat2 rot(float a) { return mat2(cos(a), sin(a), -sin(a), cos(a)); }
// Many grains inside one pixel average out; each layer by its own grain size.
// Shown smaller than the photo, it is the photo's own pixels that are averaged: those hold no detail finer than themselves.
float fade(float k) {
  float n = cells.x * k / 1.4, a = n / max(pixels.x, size.x), q = max(1., size.x / pixels.x), l = max(1., size.x / n);
  float e = q * q / (q - smoothstep(1., 1.15, q) / 3.); // a new pixel seldom lies exactly over old ones, so even a small reduction averages
  return 1. / sqrt((1. + a * a) * (1. + (e * e - 1.) / (l * l)));
}
void main() {
  vec3 photo = texture(src, uv).rgb;
  if (original > .5 || uv.x < split) { o = vec4(enc(photo), 1.); return; }
  vec3 c = gainBy(photo, gain), ref = gainBy(photo, own);
  if (sharp > 0. || clarity != 0.) {
    float y = luma(c), y2 = y;
    if (sharp > 0.) {
      float b = 0.; for (int i = 0; i < 4; i++) b += .25 * dot(gainBy(texture(src, uv + texel * (vec2(i & 1, i >> 1) - .5)).rgb, gain), LUM);
      y2 += .03 * tanh(3.2 * sharp * (y - enc(vec3(b)).r) / .03);
    }
    if (clarity != 0.) { float b = texture(base, uv).r; b *= b; y2 += .6 * clarity * 4. * y * (1. - y) * .12 * tanh((y - b) / .12); }
    float k = clamp(dec(vec3(clamp(y2, 0., 1.))).r / max(dec(vec3(y)).r, 1e-4), .5, 2.); c = min(c * k, 1.); ref = min(ref * k, 1.);
  }
  if (haloAmt > 0.) {
    float h = texture(halo, uv).r; h *= h;
    float self = dot(c, vec3(.45, .45, .1)) * smoothstep(.35, .95, max(c.r, c.g));
    vec3 k = 1. - min(vec3(1.), haloAmt * max(h - .6 * self, 0.) * vec3(1., .26, .05)); c = 1. - (1. - c) * k; ref = 1. - (1. - ref) * k;
  }
  if (glowAmt > 0.) { vec3 h = texture(glow, uv).rgb; vec3 k = 1. - min(vec3(1.), glowAmt * h * h); c = 1. - (1. - c) * k; ref = 1. - (1. - ref) * k; }
  c = clamp(enc(c), 0., 1.);
  if (lutN > 0.) c = texture(lut, c * ((lutN - 1.) / lutN) + .5 / lutN).rgb;
  vec3 r = vec3(0.); float w = 0.;
  if (hold > 0. || labOn > .5 || grainAmt > 0.) { r = lab(ref); w = skin(r); }
  if (hold * w > 0.) { vec3 v = lab(dec(c)); v.yz = mix(v.yz, r.yz, w * hold); c = fit(v); }
  if (tabOn > .5) { vec3 x = c * (1023. / 1024.) + .5 / 1024.; c = vec3(texture(tab, vec2(x.r, .5)).r, texture(tab, vec2(x.g, .5)).g, texture(tab, vec2(x.b, .5)).b); }
  if (sat != 1.) { vec3 v = lab(dec(clamp(c, 0., 1.))); v.yz *= sat; c = enc(clamp(unlab(v), 0., 1.)); }
  c = clamp(c, 0., 1.);
  if (labOn > .5) {
    vec3 v = lab(dec(c)); if (vib != 0.) v.yz *= 1. + .9 * vib * (1. - S(.03, .18, length(v.yz))) * (1. - .5 * w);
    float lo = 1. - S(.15, pivot, v.x), hi = S(pivot, .95, v.x); vec3 z = vec3(lo, 1. - lo - hi, hi), t = z.x * wheel[0] + z.y * wheel[1] + z.z * wheel[2];
    v += vec3(.06 * S(0., .35, v.x) * (1. - S(.72, 1., v.x)) * t.z, .08 * S(0., .15, v.x) * (1. - S(.94, 1., v.x)) * t.xy);
    if (w > 0.) { float t = turn; if (even > 0.) { float d = degrees(atan(v.z, v.y)) - 58.; if (d < -180.) d += 360.; if (d > 0.) t -= radians(d) * even * (1. - S(50., 100., d)); } v.yz = rot(t * w) * v.yz; v.x += lift * w; }
    c = fit(v);
  }
  if (vignette > 0.) { vec2 q = (uv - .5) * 2. * size; float k = 1. + vignette * dot(q, q) / dot(size, size); c = enc(clamp(black + (dec(c) - black) / (k * k), 0., 1.)); }
  if (grainAmt > 0.) {
    float y = dot(c, vec3(.299, .587, .114)); vec2 p = uv * cells; uint s = seed * 16u;
    vec3 g = mix(vec3(.8, .55, .24), vec3(.6, .68, .42), rough); g /= length(g); float k0 = w * spare; g *= 1. - k0 * vec3(.4, .65, .85); // clumps on a face look like bad skin
    vec4 n = g.x * fade(1.) * noise(rot(.2618) * p, s) + g.y * fade(.55) * noise(rot(.7854) * p * .55 + 31.7, s + 2u) + g.z * fade(.3) * noise(rot(1.309) * p * .3 + 57.3, s + 4u);
    if (rough > 0.) { float k = .35 * rough * (1. - k0); n *= exp(k * clamp(noise(p * .12 + 13.1, s + 6u).x, -2.5, 2.5) - k * k); }
    if (zones != vec3(1.)) { float L = lab(dec(c)).x, lo = 1. - S(.15, .569, L), hi = S(.569, .95, L); n *= dot(vec3(lo, 1. - lo - hi, hi), zones); }
    float a = grainAmt * (.4 + 2.4 * y * (1. - y)) * smoothstep(0., .04, y) * smoothstep(1., .96, y);
    c += a * mix(vec3(n.x), n.yzw, colourGrain);
  }
  if (dither > .5) { vec3 d = vec3(pcg(uvec3(uvec2(floor(uv * pixels)), 911u))) / 4294967296. - .5; c += (colourGrain > 0. ? d : d.xxx) / 255.; } // breaks up banding
  o = vec4(clamp(c, 0., 1.), 1.);
}`;

export interface View { x: number; y: number; w: number; h: number }
const COARSE = 17;
let noFine = false; // this device cannot draw with the fine table
const FULL: View = { x: 0, y: 0, w: 1, h: 1 };
interface Prog { p: WebGLProgram; u: (n: string) => WebGLUniformLocation | null }
interface Target { t: WebGLTexture; f: WebGLFramebuffer; w: number; h: number }
const NO_ROOM = 'Không đủ bộ nhớ để tạo ảnh cỡ này. Hãy chọn cỡ nhỏ hơn.';
export class LostContext extends Error { constructor() { super('Trình duyệt vừa mất kết nối với card đồ họa. Hãy thử lại, hoặc chọn cỡ nhỏ hơn.'); } }

export class Renderer {
  readonly gl: WebGL2RenderingContext;
  width = 0; height = 0;
  /** Off only for tests that compare colours. */
  dithered = true;
  private pick!: Prog; private shrink!: Prog; private blur!: Prog; private final!: Prog;
  private src: WebGLTexture | null = null; private lut!: WebGLTexture; private tab!: WebGLTexture; private lutN = 0;
  private luts = new Map<number, { t: WebGLTexture; key: string }>(); private tried = true; private setups = 0; private cubes = new Map<string, Lut3D>();
  private soft = new Map<number, { key: string; at: Target }>(); private softFormat!: number;
  private look: Look | null = null; private black = [0, 0, 0]; private tabKey = ''; private tabOn = false; private lutOn = false;

  constructor(readonly canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('Trình duyệt này không hỗ trợ WebGL2. Hãy dùng Chrome, Edge, Firefox hoặc Safari bản mới.');
    this.gl = gl; this.setup();
  }
  /** Everything that lives on the graphics card. Runs again after the browser gives back a lost context; the photo must then be set again. */
  setup() {
    const gl = this.gl; this.softFormat = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float') ? gl.RGBA16F : gl.RGBA8;
    this.pick = this.program(PICK); this.shrink = this.program(SHRINK); this.blur = this.program(BLUR); this.final = this.program(FINAL);
    gl.bindVertexArray(gl.createVertexArray()); this.luts.clear(); this.tried = true; if (++this.setups > 2) noFine = true; // lost twice: ask less of this card
     this.tab = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, this.tab); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, 1024, 1); this.params(gl.TEXTURE_2D, gl.LINEAR); this.lutN = 0; this.tabKey = ''; this.src = null; this.soft.clear();
    // The shader always has a table bound, even when a look needs none.
    this.setLut({ size: 2, data: new Float32Array(24) }, ''); this.setTab(null);
  }
  get lost() { return this.gl.isContextLost(); }

  private program(frag: string): Prog {
    const gl = this.gl, p = gl.createProgram()!;
    for (const [type, text] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, frag]] as const) {
      const s = gl.createShader(type)!; gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(p, s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error('Shader: ' + gl.getShaderInfoLog(s));
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error('Shader: ' + gl.getProgramInfoLog(p));
    const cache = new Map<string, WebGLUniformLocation | null>();
    return { p, u: (n) => { if (!cache.has(n)) cache.set(n, gl.getUniformLocation(p, n)); return cache.get(n)!; } };
  }

  private params(target: number, min: number) {
    const gl = this.gl;
    gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, min); gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    for (const a of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(target, a, gl.CLAMP_TO_EDGE);
  }

  setImage(img: ImageBitmap | HTMLCanvasElement) {
    const gl = this.gl; this.clear();
    this.src = gl.createTexture(); this.width = img.width; this.height = img.height;
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.src);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.generateMipmap(gl.TEXTURE_2D); this.params(gl.TEXTURE_2D, gl.LINEAR_MIPMAP_LINEAR);
    if (this.look) this.updateSoft(this.look); this.tried = false;
  }
  /** Let go of the photo: a 24-megapixel one takes about 128 MB on the card. */
  clear() { const gl = this.gl; if (this.src) gl.deleteTexture(this.src); this.src = null; for (const s of this.soft.values()) this.drop(s.at); this.soft.clear(); }
  private drop(t: Target) { this.gl.deleteTexture(t.t); this.gl.deleteFramebuffer(t.f); }

  /** size: points of the colour table; 17 is quick enough while a slider moves, 33 is what gets saved. */
  setLook(l: Look, cubes: Map<string, Lut3D>, size = 33) {
    this.lutOn = needsTable(l, cubes);
    if (noFine) size = Math.min(size, COARSE);
    this.cubes = cubes; if (this.lutOn) this.useTable(l, size, cubes);
    const { contrast, highlights, shadows, whites, blacks, fade, white, curves } = l, tk = JSON.stringify([contrast, highlights, shadows, whites, blacks, fade, white, curves]);
    if (tk !== this.tabKey) { this.setTab(channelFns(l)); this.tabKey = tk; }
    this.look = l; this.black = l.vignette ? fullFn(l, cubes)([0, 0, 0]).map((v) => toLinear(clamp01(v))) : [0, 0, 0]; this.updateSoft(l);
  }
  private useTable(l: Look, size: number, cubes: Map<string, Lut3D>) {
    const key = tableKey(l), had = this.luts.get(size); if (had?.key === key) { this.lut = had.t; this.lutN = size; } else this.setLut(tableOf(l, size, cubes), key);
  }
  /** Some phones draw black with a fine table though they accept it. Compare every new one with the coarse table, on the photo itself, and stay with that if so. */
  private tryFine() {
    if (this.tried || !this.lutOn || this.lutN <= COARSE || !this.src || !this.look) return; this.tried = true;
    const gl = this.gl, l = this.look, size = this.lutN, n = 24, t = gl.createTexture(), f = gl.createFramebuffer(), px = new Uint8Array(n * n * 4);
    const light = () => { this.paint(FULL, n, n, n, n, false, false, -1); gl.readPixels(0, 0, n, n, gl.RGBA, gl.UNSIGNED_BYTE, px); let s = 0; for (let i = 0; i < px.length; i += 4) s += px[i] + px[i + 1] + px[i + 2]; return s / (n * n * 3); };
    gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, n, n);
    gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    const fine = light(); this.useTable(l, COARSE, this.cubes); const coarse = light();
    if (!this.lost && Math.abs(fine - coarse) > 0.25 * coarse + 2) noFine = true; else this.useTable(l, size, this.cubes);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f); gl.deleteTexture(t);
  }

  private setLut(l: Lut3D, key: string) {
    const gl = this.gl, n = l.size, px = new Float32Array(n ** 3 * 4);
    for (let i = 0, j = 0; i < l.data.length; i += 3) { px[j++] = l.data[i]; px[j++] = l.data[i + 1]; px[j++] = l.data[i + 2]; px[j++] = 1; }
    // One texture for each size, its room asked for once: asking again for a texture in use is where phone drivers go wrong.
    let at = this.luts.get(n); gl.activeTexture(gl.TEXTURE1);
    if (at) gl.bindTexture(gl.TEXTURE_3D, at.t);
    else { at = { t: gl.createTexture()!, key }; this.luts.set(n, at); gl.bindTexture(gl.TEXTURE_3D, at.t); gl.texStorage3D(gl.TEXTURE_3D, 1, gl.RGBA16F, n, n, n); this.params(gl.TEXTURE_3D, gl.LINEAR); }
    gl.texSubImage3D(gl.TEXTURE_3D, 0, 0, 0, 0, n, n, n, gl.RGBA, gl.FLOAT, px); at.key = key; this.lut = at.t; this.lutN = n; if (n > COARSE) this.tried = false;
  }
  /** Tone and curves, 1024 steps for each channel. */
  private setTab(fns: ((x: number) => number)[] | null) {
    this.tabOn = !!fns; const gl = this.gl, px = new Float32Array(1024 * 4);
    for (let i = 0; i < 1024; i++) for (let k = 0; k < 4; k++) px[4 * i + k] = k === 3 ? 1 : fns ? fns[k](i / 1023) : i / 1023;
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.tab); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 1024, 1, gl.RGBA, gl.FLOAT, px);
  }

  private target(w: number, h: number): Target {
    const gl = this.gl, t = gl.createTexture()!, f = gl.createFramebuffer()!; gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, this.softFormat, w, h); this.params(gl.TEXTURE_2D, gl.LINEAR);
    gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h };
  }
  /** Blurred copies of the whole photo for halation, bloom and clarity; made only when needed and only when something they depend on changed. */
  private updateSoft(l: Look) {
    if (!this.src) return; const gl = this.gl, g = gains(l);
    const maps: [number, boolean, number][] = [[0, l.halation > 0, 0.003 * 6 ** (l.halationSize / 100)], [1, l.bloom > 0, 0.03], [2, l.clarity !== 0, 0.02]];
    for (const [kind, on, spread] of maps) {
      const key = JSON.stringify([g, spread]), had = this.soft.get(kind); if (!on || had?.key === key) continue; if (had) this.drop(had.at);
      const fitTo = (n: number) => { const k = Math.min(1, n / Math.max(this.width, this.height)); return [Math.max(1, Math.round(this.width * k)), Math.max(1, Math.round(this.height * k))] as const; };
      const pass = (q: Prog, from: WebGLTexture, to: Target, dx = 0, dy = 0) => {
        gl.useProgram(q.p); gl.bindFramebuffer(gl.FRAMEBUFFER, to.f); gl.viewport(0, 0, to.w, to.h); gl.uniform4f(q.u('view'), 0, 0, 1, 1); gl.uniform1f(q.u('flip'), 0); gl.uniform1i(q.u('src'), 0);
        if (q === this.pick) { gl.uniform3fv(q.u('gain'), g); gl.uniform1i(q.u('kind'), kind); } else gl.uniform2f(q.u('dir'), dx, dy);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, from); gl.drawArrays(gl.TRIANGLES, 0, 3);
      };
      const [w, h] = fitTo(640), long = Math.max(w, h), small = fitTo(Math.min(long, Math.round(5 / spread))), a = this.target(w, h), b = this.target(...small), c = this.target(...small), sigma = spread * Math.max(...small);
      pass(this.pick, this.src, a); pass(this.shrink, a.t, b, 1 / b.w, 1 / b.h); pass(this.blur, b.t, c, sigma / b.w, 0); pass(this.blur, c.t, b, 0, sigma / b.h);
      this.drop(a); this.drop(c); this.soft.set(kind, { key, at: b });
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  /** Draw into the bound framebuffer. photoW/photoH: how many output pixels the whole photo would take at this scale. */
  private paint(v: View, w: number, h: number, photoW: number, photoH: number, flip: boolean, original: boolean, split: number) {
    const gl = this.gl, l = this.look!, { u, p } = this.final, long = Math.max(this.width, this.height), g = gradeOf(l), cells = 3000 * 0.3 ** (l.grainSize / 100), f = (n: string, x: number) => gl.uniform1f(u(n), x);
    gl.useProgram(p); gl.viewport(0, 0, w, h);
    const bind = (unit: number, name: string, t: WebGLTexture | null, kind: number = gl.TEXTURE_2D) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(kind, t); gl.uniform1i(u(name), unit); };
    bind(0, 'src', this.src); bind(1, 'lut', this.lut, gl.TEXTURE_3D); bind(2, 'tab', this.tab); ['halo', 'glow', 'base'].forEach((n, i) => bind(3 + i, n, this.soft.get(i)?.at.t ?? this.src));
    gl.uniform4f(u('view'), v.x, v.y, v.w, v.h); f('flip', flip ? 1 : 0);
    gl.uniform3fv(u('gain'), gains(l)); gl.uniform3fv(u('own'), ownGains(l)); gl.uniform3fv(u('black'), this.black);
    f('lutN', this.lutOn ? this.lutN : 0); f('tabOn', this.tabOn ? 1 : 0);
    gl.uniform2f(u('cells'), (cells * this.width) / long, (cells * this.height) / long); gl.uniform2f(u('pixels'), photoW, photoH); gl.uniform2f(u('size'), this.width, this.height);
    gl.uniform2f(u('texel'), 1 / Math.min(photoW, this.width), 1 / Math.min(photoH, this.height)); // sharpen what will be seen: the output's pixels, or the photo's when enlarged
    f('haloAmt', effect(l, 'halation') / 45); f('glowAmt', (effect(l, 'bloom') / 100) * 0.6); f('clarity', l.clarity / 100); f('sharp', l.sharpen / 100);
    f('hold', holdOf(l)); f('sat', 1 + l.saturation / 100); f('labOn', usesOklab(g) ? 1 : 0); f('vib', l.vibrance / 100); f('turn', ((12 * Math.PI) / 180) * (g.skinHue / 100)); f('lift', 0.08 * (l.skinLight / 100)); f('even', 0.8 * (g.skinEven / 100)); f('spare', isMono(l) ? 0.4 : 1); f('pivot', zonePivot(l)); gl.uniform3fv(u('wheel'), wheelVectors(l).flat());
    f('vignette', effect(l, 'vignette') / 100); f('grainAmt', (effect(l, 'grain') / 100) * 0.085); f('rough', l.grainRough / 100); f('colourGrain', isMono(l) ? 0 : l.grainColour / 100); gl.uniform1ui(u('seed'), l.seed); gl.uniform3f(u('zones'), 2 ** (l.grainLow / 50), 2 ** (l.grainMid / 50), 2 ** (l.grainHigh / 50));
    const plain = !this.lutOn && !this.tabOn && !usesOklab(l) && !l.saturation && !l.exposure && !l.temp && !l.tint && !l.vignette && !l.halation && !l.bloom; f('dither', this.dithered && !plain ? 1 : 0);
    f('original', original ? 1 : 0); f('split', split); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  /** split: photo x (0..1) left of which the untouched photo shows */
  draw(v: View, original = false, split = -1) {
    if (!this.src || !this.look) return; this.tryFine();
    const { width: w, height: h } = this.canvas;
    this.gl.bindFramebuffer(this.gl.FRAMEBUFFER, null);
    this.paint(v, w, h, w / v.w, h / v.h, true, original, split);
  }

  /** The whole photo at w x h into a 2D canvas, a strip at a time so that any size the canvas takes will do. */
  private *strips(w: number, h: number, out: HTMLCanvasElement, rows: number): Generator<number, HTMLCanvasElement> {
    const gl = this.gl, strip = Math.min(rows, h), t = gl.createTexture(), f = gl.createFramebuffer(); if (this.lost || !this.src) throw new LostContext(); this.tryFine();
    out.width = w; out.height = h; const ctx = out.getContext('2d'); if (!ctx) throw new Error(NO_ROOM); const all = new Uint8ClampedArray(w * strip * 4);
    gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, strip);
    gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    try {
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw this.lost ? new LostContext() : new Error(NO_ROOM);
      for (let y = 0; y < h; y += strip) {
        const n = Math.min(strip, h - y), px = all.subarray(0, w * n * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
        this.paint({ ...FULL, y: y / h, h: n / h }, w, n, w, h, false, false, -1);
        gl.readPixels(0, 0, w, n, gl.RGBA, gl.UNSIGNED_BYTE, px); if (this.lost) throw new LostContext();
        ctx.putImageData(new ImageData(px, w, n), 0, y); yield (y + n) / h;
      }
    } finally { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f); gl.deleteTexture(t); }
    return out;
  }
  render(w: number, h: number, out: HTMLCanvasElement = document.createElement('canvas')): HTMLCanvasElement { const g = this.strips(w, h, out, 512); let s = g.next(); while (!s.done) s = g.next(); return s.value; }
  /** The same without freezing the page. Nothing else may use this renderer meanwhile. */
  async renderSlowly(w: number, h: number, rows: number, stop?: () => boolean): Promise<HTMLCanvasElement | null> {
    const g = this.strips(w, h, document.createElement('canvas'), rows); let s = g.next();
    while (!s.done) { await new Promise((r) => setTimeout(r)); if (stop?.()) { g.return(null as never); return null; } s = g.next(); } return s.value;
  }
}
