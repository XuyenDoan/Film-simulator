// The unfinished roll, kept on this device (IndexedDB) so closing the page does not lose it. One roll at a time; nothing is uploaded.
import type { Crop } from '../engine/crop.ts';
import type { Shot } from '../engine/files.ts';

/** One photo as stored. `small`: its contact-sheet copy, so reopening does not have to decode every photo again. */
export interface KeptShot { file: File; small: Blob; shot: Shot | null }
export interface Entry { id: string; marked: boolean; crop: Crop | null; ev: number; temp?: number; tint?: number; contrast?: number; highlights?: number; shadows?: number; whites?: number; blacks?: number }
export interface Meta { at: number; /** the open page it belongs to */ owner?: string; /** the light set for the whole roll; missing in rolls kept by older versions */ light?: { ev: number; temp: number; tint: number }; open: number; shots: Entry[] }

const STORE = 'roll', META = 'meta';
let opened: Promise<IDBDatabase> | null = null;
const db = () => (opened ??= new Promise<IDBDatabase>((ok, no) => {
  const r = indexedDB.open('film-look-lab', 1);
  r.onupgradeneeded = () => r.result.createObjectStore(STORE); r.onsuccess = () => { r.result.onclose = () => { opened = null; }; r.result.onversionchange = () => { r.result.close(); opened = null; }; ok(r.result); }; r.onerror = () => no(r.error); r.onblocked = () => no(new Error('blocked'));
}).catch((e) => { opened = null; throw e; }));
async function run<T>(mode: IDBTransactionMode, work: (s: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> {
  const t = (await db()).transaction(STORE, mode);
  return new Promise((ok, no) => { const r = work(t.objectStore(STORE)); t.oncomplete = () => ok(r?.result); t.onabort = t.onerror = () => no(t.error); });
}

/** Only one roll is kept, and only one open page may write it: the page that put its roll there last. The others are told, and touch nothing. */
export const ME = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
export class Taken extends Error { constructor() { super('taken'); } }
let mine = false; /** The next write takes the place over, whatever is there. */ export const claim = () => { mine = false; };
/** Store the roll's list, with one photo if given, and drop photos no longer in it: all of it or none. */
export async function keep(meta: Meta, id?: string, photo?: KeptShot) {
  let taken = false; const had = mine;
  await run('readwrite', (s) => { const now = s.get(META); now.onsuccess = () => {
    if (had && (now.result as Meta | undefined)?.owner !== ME) { taken = true; return; }
    if (id && photo) s.put(photo, id); s.put({ ...meta, owner: ME }, META);
    const ids = new Set([META, ...meta.shots.map((e) => e.id)]), keys = s.getAllKeys(); keys.onsuccess = () => { for (const k of keys.result) if (!ids.has(String(k))) s.delete(k); };
  }; }); if (taken) throw new Taken(); mine = true;
}
/** Empty the place if it holds the roll of this page, or the one given; a roll another page put there meanwhile stays. */
export async function forget(of: { owner?: string } = { owner: ME }) { await run('readwrite', (s) => { const now = s.get(META); now.onsuccess = () => { if ((now.result as Meta | undefined)?.owner === of.owner) s.clear(); }; }); mine = false; }
const QUICK = 'fll.v2.roll';
/** The list once more where it is written at once, for a page that is being closed or reloaded. */
export function keepQuickly(meta: Meta) { try { if (mine) localStorage.setItem(QUICK, JSON.stringify({ ...meta, owner: ME })); } catch { /* the database has it a moment later */ } }
export const kept = async () => {
  const m = (await run('readonly', (s) => s.get(META))) as Meta | undefined; if (!m?.shots?.length) return null; let q: Meta | null = null; try { q = JSON.parse(localStorage.getItem(QUICK) ?? 'null'); } catch { /* none */ }
  return q && q.owner === m.owner && q.at > m.at && q.shots.length === m.shots.length && q.shots.every((s) => m.shots.some((o) => o.id === s.id)) ? q : m;
};
export const keptShot = (id: string) => run('readonly', (s) => s.get(id)) as Promise<KeptShot | undefined>;
