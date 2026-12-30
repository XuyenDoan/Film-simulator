/** What there is to choose from, in words: names, groups, search, and what changed between two looks. */
import { FILMS, filmById } from '../engine/film.ts';
import { BANDS, neutral, RANGES, type Look, type Slider } from '../engine/look.ts';
import { FIRST_PICKS, GROUPS, SCENES, STYLES, styleByKey, styleKey } from '../engine/styles.ts';
import type { Cube } from './store.ts';

export type Mode = 'look' | 'film';
export const LOOK_SHELVES: [string, string][] = [['picks', 'Nên thử'], ...GROUPS, ['fav', 'Yêu thích'], ['recent', 'Vừa dùng'], ['mine', 'Của tôi']]; // those that come and go stand last, so the others stay under the finger
export const FILM_SHELVES: [string, string][] = [['all', 'Tất cả'], ['negative', 'Âm bản màu'], ['slide', 'Dương bản'], ['bw', 'Đen trắng'], ['fav', 'Yêu thích'], ['cube', 'LUT của tôi']];
export const SCENE_NAMES = SCENES as [string, string][];
export interface Entry { id: string; name: string; side: string; group: string; words: string }
/** Without marks and case, so that "da lat" finds "Đà Lạt". */
export const plainText = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();
const KIND: Record<string, string> = { negative: 'Âm bản màu', slide: 'Dương bản', bw: 'Đen trắng' };

export function entries(cubes: Cube[], saved: { name: string }[]): Entry[] {
  const e = (id: string, name: string, side: string, group: string, more = ''): Entry => ({ id, name, side, group, words: plainText([name, side, more].join(' ')) });
  return [e('none', 'Gốc', '', 'none'), ...saved.map((s) => e('mine:' + s.name, s.name, 'Của tôi', 'mine')),
    ...STYLES.map((s) => e(styleKey(s), s.name, GROUPS.find(([g]) => g === s.group)![1], s.group, [s.id.replaceAll('-', ' '), s.inspired, s.trait, s.suits, ...s.scenes.map((q) => SCENES.find(([k]) => k === q)![1])].join(' '))),
    ...cubes.map((c) => e(c.id, c.title, 'LUT', 'cube')), ...['negative', 'slide', 'bw'].flatMap((g) => FILMS.filter((f) => f.shelf === g).map((f) => e(f.id, f.name, f.brand, g, `film ${KIND[g]} ISO ${f.iso}`)))];
}
export function onShelf(e: Entry, mode: Mode, shelf: string, favs: Set<string>, recent: string[]): boolean {
  if (e.group === 'none') return true; const style = styleByKey(e.id);
  if (shelf === 'fav') return favs.has(e.id); if (shelf === 'recent') return recent.includes(e.id); if (shelf === 'picks') return FIRST_PICKS.includes(e.id);
  if (shelf === 'mine') return e.group === 'mine'; if (shelf.startsWith('scene:')) return !!style?.scenes.some((s) => 'scene:' + s === shelf);
  return mode === 'look' ? style?.group === shelf : !style && e.group !== 'mine' && (shelf === 'all' || e.group === shelf);
}
export const nameOf = (id: string, cubes: Cube[]) => { const f = filmById(id); return f ? `${f.brand} ${f.name}` : styleByKey(id)?.name ?? cubes.find((c) => c.id === id)?.title ?? 'Film Look Lab'; };
/** The name used in file names. */
export const fileTag = (id: string) => filmById(id)?.id ?? styleByKey(id)?.id ?? (id === 'none' ? 'look' : 'lut');

export const LABELS: Partial<Record<Slider, string>> = {
  strength: 'Độ đậm', exposure: 'Sáng', temp: 'Ấm / lạnh', tint: 'Lục / hồng', contrast: 'Tương phản', highlights: 'Vùng sáng', shadows: 'Vùng tối', whites: 'Chỗ sáng nhất', blacks: 'Chỗ tối nhất', fade: 'Đen phai', white: 'Trắng dịu',
  saturation: 'Độ rực', vibrance: 'Tươi màu nhạt', skin: 'Giữ màu da', skinHue: 'Da hồng / vàng', skinLight: 'Da tối / sáng', skinEven: 'Đều màu da', balance: 'Nghiêng về tối / sáng',
  grain: 'Độ hạt', grainSize: 'Cỡ hạt', grainRough: 'Hạt thô', grainColour: 'Màu trong hạt', grainLow: 'Hạt ở vùng tối', grainMid: 'Hạt ở vùng giữa', grainHigh: 'Hạt ở vùng sáng', seed: 'Kiểu hạt',
  halation: 'Quầng đỏ quanh đèn', halationSize: 'Độ rộng quầng', bloom: 'Tỏa sáng mềm', vignette: 'Tối góc', sharpen: 'Độ nét', clarity: 'Độ nổi khối',
};
/** What a step did, for the history. */
export function changeName(a: Look, b: Look, cubes: Cube[]): string {
  if (a.film !== b.film) return b.film === 'none' ? (JSON.stringify(b) === JSON.stringify(neutral()) ? 'Về màu gốc' : 'Bỏ look') : nameOf(b.film, cubes);
  const keys = (Object.keys(LABELS) as Slider[]).filter((k) => a[k] !== b[k]), v = (n: number) => (n > 0 ? '+' : '') + n; if (keys.length === 1) return keys[0] === 'seed' ? 'Hạt khác' : keys[0] === 'exposure' ? `Sáng ${(b.exposure > 0 ? '+' : '') + (b.exposure / 100).toFixed(2).replace('.', ',')}` : `${LABELS[keys[0]]} ${RANGES[keys[0]][0] < 0 ? v(b[keys[0]]) : b[keys[0]]}`;
  const m = b.mixer.findIndex((x, i) => x.some((q, k) => q !== a.mixer[i][k])); if (!keys.length && m >= 0) return `Dải ${BANDS[m].name.toLowerCase()}`;
  const c = (['all', 'red', 'green', 'blue'] as const).findIndex((k) => String(a.curves[k]) !== String(b.curves[k])); if (!keys.length && c >= 0) return `Đường cong ${['chung', 'đỏ', 'lục', 'lam'][c]}, ${b.curves[(['all', 'red', 'green', 'blue'] as const)[c]].length / 2} điểm`;
  const w = b.wheels.findIndex((x, i) => String(x) !== String(a.wheels[i])); if (!keys.length && w >= 0) return `Bánh xe ${['vùng tối', 'vùng giữa', 'vùng sáng'][w]}, đậm ${b.wheels[w][1]}`; if (!keys.length && a.filmWb !== b.filmWb) return 'Cân bằng trắng của film';
  if (keys.length === 2 && keys.includes('temp') && keys.includes('tint')) return 'Lấy chỗ trắng làm chuẩn'; if (keys.includes('grain') && a.grainMode !== b.grainMode) return b.grainMode === 'off' ? 'Tắt hạt' : 'Đổi hạt'; return 'Nhiều chỉnh sửa';
}
