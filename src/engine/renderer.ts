import type { Lut3D } from './lut.ts';
import { bakeColour, gains, type Look } from './look.ts';
import { filmById } from './film.ts';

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

// Light bright enough to pass through the emulsion and bounce off the film base.
const BRIGHT = `${HEAD}
uniform vec3 gain;
vec3 g(vec3 x) { return mix(gain * x, gain * x / (1. + (gain - 1.) * x), step(1., gain)); }
void main() {
  vec3 c = g(texture(src, uv).rgb);
  float y = dot(c, vec3(.45, .45, .1));
  o = vec4(sqrt(y * smoothstep(.35, .95, max(c.r, c.g))));
}`;

const BLUR = `${HEAD}
uniform vec2 dir; // one sigma
void main() {
  float s = 0., w = 0.;
  for (int i = -12; i <= 12; i++) {
    float t = float(i) / 4.8, k = exp(-.5 * t * t), v = texture(src, uv + dir * t).r;
    s += k * v * v; w += k;
  }
  o = vec4(sqrt(s / w));
}`;

const FINAL = `${HEAD}
uniform sampler3D lut; uniform sampler2D halo;
uniform vec3 gain; uniform vec2 cells; uniform vec2 pixels;
uniform float lutN, haloAmt, grainAmt, colourGrain, original, split;
vec3 g(vec3 x) { return mix(gain * x, gain * x / (1. + (gain - 1.) * x), step(1., gain)); }
vec3 enc(vec3 c) { return mix(12.92 * c, 1.055 * pow(max(c, 1e-6), vec3(1. / 2.4)) - .055, step(.0031308, c)); }
uvec3 pcg(uvec3 v) {
  v = v * 1664525u + 1013904223u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  v ^= v >> 16u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; return v;
}
vec4 node(ivec2 p, uint seed) { // four near-Gaussian values, s.d. 1
  uvec3 a = pcg(uvec3(uvec2(p), seed)), b = pcg(uvec3(uvec2(p), seed + 77u));
  vec3 u = vec3(a) / 4294967296., v = vec3(b) / 4294967296.;
  vec2 r = sqrt(-2. * log(max(vec2(u.x, v.x), 1e-6)));
  return vec4(r.x * cos(6.2831853 * u.y), r.x * sin(6.2831853 * u.y), r.y * cos(6.2831853 * v.y), r.y * sin(6.2831853 * v.y));
}
vec4 noise(vec2 p, uint seed) { // smooth lattice noise, variance evened out between nodes
  ivec2 i = ivec2(floor(p)); vec2 f = fract(p); f = f * f * (3. - 2. * f);
  vec4 w = vec4((1. - f.x) * (1. - f.y), f.x * (1. - f.y), (1. - f.x) * f.y, f.x * f.y);
  return (w.x * node(i, seed) + w.y * node(i + ivec2(1, 0), seed) + w.z * node(i + ivec2(0, 1), seed) + w.w * node(i + ivec2(1, 1), seed)) / length(w);
}
void main() {
  vec3 c = texture(src, uv).rgb;
  if (original > .5 || uv.x < split) { o = vec4(enc(c), 1.); return; }
  c = g(c);
  if (haloAmt > 0.) {
    float h = texture(halo, uv).r; h *= h;
    float own = dot(c, vec3(.45, .45, .1)) * smoothstep(.35, .95, max(c.r, c.g));
    c = 1. - (1. - c) * (1. - min(vec3(1.), haloAmt * max(h - .6 * own, 0.) * vec3(1., .26, .05)));
  }
  c = texture(lut, clamp(enc(c), 0., 1.) * ((lutN - 1.) / lutN) + .5 / lutN).rgb;
  if (grainAmt > 0.) {
    float y = dot(c, vec3(.299, .587, .114)); vec2 p = uv * cells;
    vec2 fp = max(vec2(1.), cells / pixels); float damp = 1. / max(fp.x, fp.y); // many grains in one pixel average out
    vec4 n = .8 * noise(p, 11u) + .6 * noise(p * .47 + 31.7, 23u);
    float a = grainAmt * damp * (.4 + 2.4 * y * (1. - y)) * smoothstep(0., .04, y) * smoothstep(1., .96, y);
    c += a * mix(vec3(n.x), n.yzw, colourGrain);
  }
  o = vec4(clamp(c, 0., 1.), 1.);
}`;

export interface View { x: number; y: number; w: number; h: number }
const FULL: View = { x: 0, y: 0, w: 1, h: 1 };
interface Prog { p: WebGLProgram; u: (n: string) => WebGLUniformLocation | null }

export class Renderer {
  readonly gl: WebGL2RenderingContext;
  width = 0; height = 0;
  private bright!: Prog; private blur!: Prog; private final!: Prog;
  private src: WebGLTexture | null = null; private lut!: WebGLTexture; private lutN = 0;
  private halo: { t: WebGLTexture; f: WebGLFramebuffer; w: number; h: number }[] = [];
  private haloFormat: number;
  private look: Look | null = null;

  constructor(readonly canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('Trình duyệt này không hỗ trợ WebGL2. Hãy dùng Chrome, Edge, Firefox hoặc Safari bản mới.');
    this.gl = gl;
    this.haloFormat = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float') ? gl.RGBA16F : gl.RGBA8;
    this.bright = this.program(BRIGHT); this.blur = this.program(BLUR); this.final = this.program(FINAL);
    gl.bindVertexArray(gl.createVertexArray());
    this.lut = gl.createTexture()!;
  }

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
    const gl = this.gl;
    if (this.src) gl.deleteTexture(this.src);
    this.src = gl.createTexture(); this.width = img.width; this.height = img.height;
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.src);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.generateMipmap(gl.TEXTURE_2D); this.params(gl.TEXTURE_2D, gl.LINEAR_MIPMAP_LINEAR);
    for (const h of this.halo) { gl.deleteTexture(h.t); gl.deleteFramebuffer(h.f); }
    const k = Math.min(1, 640 / Math.max(img.width, img.height)), w = Math.max(1, Math.round(img.width * k)), h = Math.max(1, Math.round(img.height * k));
    this.halo = [0, 1].map(() => {
      const t = gl.createTexture()!, f = gl.createFramebuffer()!;
      gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, this.haloFormat, w, h); this.params(gl.TEXTURE_2D, gl.LINEAR);
      gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      return { t, f, w, h };
    });
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    if (this.look) this.updateHalo(this.look);
  }

  /** Baking is the slow step, so tables are kept: exposure, white balance, grain and halation do not need a new one. */
  setLook(l: Look, cubes: Map<string, Lut3D>, size = 33) {
    const { film, strength, contrast, highlights, shadows, fade, white, saturation, mixer } = l;
    const key = JSON.stringify([size, film, strength, contrast, highlights, shadows, fade, white, saturation, mixer]);
    if (key !== this.lutKey) {
      let t = this.baked.get(key);
      if (!t) {
        t = bakeColour(l, size, cubes); this.baked.set(key, t);
        if (this.baked.size > 80) this.baked.delete(this.baked.keys().next().value!);
      }
      this.setLut(t); this.lutKey = key;
    }
    this.look = l; this.updateHalo(l);
  }
  private baked = new Map<string, Lut3D>(); private lutKey = '';

  private setLut(l: Lut3D) {
    const gl = this.gl, n = l.size, px = new Float32Array(n ** 3 * 4);
    for (let i = 0, j = 0; i < l.data.length; i += 3) { px[j++] = l.data[i]; px[j++] = l.data[i + 1]; px[j++] = l.data[i + 2]; px[j++] = 1; }
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_3D, this.lut);
    if (n === this.lutN) gl.texSubImage3D(gl.TEXTURE_3D, 0, 0, 0, 0, n, n, n, gl.RGBA, gl.FLOAT, px);
    else { gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA16F, n, n, n, 0, gl.RGBA, gl.FLOAT, px); this.params(gl.TEXTURE_3D, gl.LINEAR); this.lutN = n; }
  }

  private updateHalo(l: Look) {
    if (!l.halation || !this.src) return;
    const gl = this.gl, [a, b] = this.halo, sigma = 0.003 * 6 ** (l.halationSize / 100) * Math.max(a.w, a.h);
    const pass = (q: Prog, from: WebGLTexture, to: WebGLFramebuffer) => {
      gl.useProgram(q.p); gl.bindFramebuffer(gl.FRAMEBUFFER, to); gl.viewport(0, 0, a.w, a.h);
      gl.uniform4f(q.u('view'), 0, 0, 1, 1); gl.uniform1f(q.u('flip'), 0); gl.uniform1i(q.u('src'), 0);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, from);
    };
    pass(this.bright, this.src, a.f); gl.uniform3fv(this.bright.u('gain'), gains(l)); gl.drawArrays(gl.TRIANGLES, 0, 3);
    pass(this.blur, a.t, b.f); gl.uniform2f(this.blur.u('dir'), sigma / a.w, 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
    pass(this.blur, b.t, a.f); gl.uniform2f(this.blur.u('dir'), 0, sigma / a.h); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  /** Draw into the bound framebuffer. photoW/photoH: how many output pixels the whole photo would take at this scale. */
  private paint(v: View, w: number, h: number, photoW: number, photoH: number, flip: boolean, original: boolean, split: number) {
    const gl = this.gl, l = this.look!, { u, p } = this.final, long = Math.max(this.width, this.height);
    const cells = 3000 * 0.3 ** (l.grainSize / 100);
    gl.useProgram(p); gl.viewport(0, 0, w, h);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.src);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_3D, this.lut);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.halo[0].t);
    gl.uniform1i(u('src'), 0); gl.uniform1i(u('lut'), 1); gl.uniform1i(u('halo'), 2);
    gl.uniform4f(u('view'), v.x, v.y, v.w, v.h); gl.uniform1f(u('flip'), flip ? 1 : 0);
    gl.uniform3fv(u('gain'), gains(l)); gl.uniform1f(u('lutN'), this.lutN);
    gl.uniform2f(u('cells'), (cells * this.width) / long, (cells * this.height) / long); gl.uniform2f(u('pixels'), photoW, photoH);
    gl.uniform1f(u('haloAmt'), l.halation / 45); gl.uniform1f(u('grainAmt'), (l.grain / 100) * 0.085);
    gl.uniform1f(u('colourGrain'), filmById(l.film)?.shelf === 'bw' || l.saturation === -100 ? 0 : 0.22);
    gl.uniform1f(u('original'), original ? 1 : 0); gl.uniform1f(u('split'), split);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  /** split: photo x (0..1) left of which the untouched photo shows */
  draw(v: View, original = false, split = -1) {
    if (!this.src || !this.look) return;
    const { width: w, height: h } = this.canvas;
    this.gl.bindFramebuffer(this.gl.FRAMEBUFFER, null);
    this.paint(v, w, h, w / v.w, h / v.h, true, original, split);
  }

  /** Render the whole photo at w x h into a 2D canvas, in strips so any size the canvas takes will do. */
  render(w: number, h: number, out: HTMLCanvasElement = document.createElement('canvas')): HTMLCanvasElement {
    const gl = this.gl, strip = Math.min(512, h), t = gl.createTexture(), f = gl.createFramebuffer();
    out.width = w; out.height = h;
    const ctx = out.getContext('2d');
    if (!ctx) throw new Error('Không đủ bộ nhớ để tạo ảnh cỡ này. Hãy chọn cỡ nhỏ hơn.');
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, strip);
    gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    try {
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('Không đủ bộ nhớ để tạo ảnh cỡ này. Hãy chọn cỡ nhỏ hơn.');
      for (let y = 0; y < h; y += strip) {
        const n = Math.min(strip, h - y), px = new Uint8ClampedArray(w * n * 4);
        this.paint({ ...FULL, y: y / h, h: n / h }, w, n, w, h, false, false, -1);
        gl.readPixels(0, 0, w, n, gl.RGBA, gl.UNSIGNED_BYTE, px);
        ctx.putImageData(new ImageData(px, w, n), 0, y);
      }
      if (gl.isContextLost()) throw new Error('Trình duyệt vừa mất kết nối với card đồ họa. Hãy tải lại trang và chọn cỡ nhỏ hơn.');
    } finally { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f); gl.deleteTexture(t); }
    return out;
  }
}
