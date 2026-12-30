/** Turning the picture into a file and getting it to the person. */
import { finishJpeg, cleanExif } from '../engine/exif.ts';
import { el } from './dom.ts';

interface Downloads { save(r: { filename: string; data: Blob }): Promise<unknown> }
declare global { interface Window { claude?: { use?: (n: string) => Promise<unknown> } } }
export const iOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));
export const NO_ROOM = 'Không đủ bộ nhớ để tạo ảnh cỡ này. Hãy chọn cỡ nhỏ hơn.';
/** The phone wants a fresh tap before it opens the share sheet. */
export class TapAgain extends Error { constructor(readonly file: File) { super('tap again'); } }

export async function shareFile(file: File): Promise<string | false> { try { await navigator.share({ files: [file] }); return file.name; } catch (e) { const n = (e as Error).name; if (n === 'AbortError') return false; if (n === 'NotAllowedError') throw new TapAgain(file); throw e; } }
/** Returns the name used, or false if the person said no. */
export async function saveFile(data: Blob, filename: string): Promise<string | false> {
  if (window.claude?.use) {
    const d = (await window.claude.use('downloads')) as Downloads | null;
    if (!d) throw new Error('Trang này chưa được phép lưu file. Hãy mở bản cài trên máy tính.');
    if (filename.endsWith('.cube')) filename += '.txt'; // the host only takes known file types; the app reads it back as is
    try { await d.save({ filename, data }); } catch (e) { const c = (e as { code?: string }).code; if (c === 'declined') return false; throw new Error(c === 'host_unavailable' ? 'Ứng dụng Claude trên máy này không lưu được file. Hãy mở trang bằng trình duyệt.' : 'Không lưu được file. Hãy thử lại sau giây lát.'); }
    return filename;
  }
  // iPhone and iPad: only the share sheet can put a picture in Photos. (iPadOS calls itself a Mac, but has a touch screen.) Elsewhere a download reaches the gallery.
  const file = new File([data], filename, { type: data.type });
  if (iOS && data.type.startsWith('image/') && navigator.canShare?.({ files: [file] })) try { return await shareFile(file); } catch (e) { if (e instanceof TapAgain) throw e; }
  const a = el('a', { href: URL.createObjectURL(data), download: filename }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); return filename;
}

export type Format = 'jpeg' | 'png' | 'webp';
export const EXT: Record<Format, string> = { jpeg: 'jpg', png: 'png', webp: 'webp' };
/** exif: the photo's own metadata; only what cleanExif allows goes into a JPEG, and nothing into the other formats. */
/** Says that the numbers are sRGB: browsers leave it out of a PNG, and some programs then guess. */
export function tagPng(b: Uint8Array): Uint8Array {
  const name = (p: number) => String.fromCharCode(...b.subarray(p + 4, p + 8)); for (let p = 8; p + 8 < b.length && name(p) !== 'IDAT'; p += 12 + new DataView(b.buffer, b.byteOffset).getUint32(p)) if (name(p) === 'sRGB' || name(p) === 'iCCP') return b;
  const o = new Uint8Array(b.length + 13); o.set(b.subarray(0, 33)); o.set([0, 0, 0, 1, 0x73, 0x52, 0x47, 0x42, 0, 0xae, 0xce, 0x1c, 0xe9], 33); o.set(b.subarray(33), 46); return o;
}
export async function encode(c: HTMLCanvasElement, type: Format, quality: number, exif: Uint8Array | null, place = false): Promise<Blob> {
  const blob = await new Promise<Blob | null>((r) => {
    c.toBlob(r, 'image/' + type, quality / 100);
    // Edge and Chrome never answer for a picture a few pixels wide and thousands high; the older call does work.
    if (c.width * c.height < 2e6) setTimeout(() => { if (!c.width) return; const [head, data] = c.toDataURL('image/' + type, quality / 100).split(','); r(new Blob([Uint8Array.from(atob(data), (x) => x.charCodeAt(0))], { type: head.slice(5, head.indexOf(';')) })); }, 3000);
  }); c.width = c.height = 0;
  if (!blob || blob.type !== 'image/' + type) throw new Error(blob ? 'Trình duyệt này không tạo được định dạng đã chọn. Hãy chọn JPEG.' : NO_ROOM);
  return type === 'jpeg' ? new Blob([finishJpeg(new Uint8Array(await blob.arrayBuffer()), exif && cleanExif(exif, place)) as BlobPart], { type: 'image/jpeg' }) : type === 'png' ? new Blob([tagPng(new Uint8Array(await blob.arrayBuffer())) as BlobPart], { type: 'image/png' }) : blob;
}
export const canWebp = () => new Promise<boolean>((r) => { const c = el('canvas', { width: 2, height: 2 }); c.getContext('2d')!.fillRect(0, 0, 2, 2); c.toBlob((b) => r(b?.type === 'image/webp'), 'image/webp', 0.9); });

/** Shapes for posting, and their usual pixel sizes. */
export const SHAPES = { '3:4': [1080, 1440], '4:5': [1080, 1350], '1:1': [1080, 1080], '9:16': [1080, 1920] } as const;
export type Shape = keyof typeof SHAPES;
/** How a w x h picture goes into a shape: covering it, the part shown chosen by x and y (0 to 1), or whole on a white ground. Never enlarged. */
export function fitShape(w: number, h: number, shape: Shape, border: boolean, x = 0.5, y = 0.5) {
  const [W, H] = SHAPES[shape], pad = border ? Math.round(W * 0.04) : 0, iw = W - 2 * pad, ih = H - 2 * pad, k0 = border ? Math.min(iw / w, ih / h) : Math.max(W / w, H / h), s = Math.min(1, 1 / k0), k = k0 * s;
  const ow = Math.max(1, Math.round(W * s)), oh = Math.max(1, Math.round(H * s)), dw = Math.max(border ? 1 : ow, Math.round(w * k)), dh = Math.max(border ? 1 : oh, Math.round(h * k));
  return { w: ow, h: oh, dw, dh, dx: Math.round(border ? (ow - dw) / 2 : (ow - dw) * x), dy: Math.round(border ? (oh - dh) / 2 : (oh - dh) * y) };
}
