// The unfinished roll, kept on this device (IndexedDB) so closing the page does not lose it. One roll at a time; nothing is uploaded.
import type { Crop } from '../engine/crop.ts';
import type { Shot } from '../engine/files.ts';

/** One photo as stored. `small`: its contact-sheet copy, so reopening does not have to decode every photo again. */
export interface KeptShot { file: File; small: Blob; shot: Shot | null }
export interface Entry { id: string; marked: boolean; crop: Crop | null; ev: number }
export interface Meta { at: number; open: number; shots: Entry[] }

const STORE = 'roll', META = 'meta';
let opened: Promise<IDBDatabase> | null = null;
const db = () => (opened ??= new Promise<IDBDatabase>((ok, no) => {
  const r = indexedDB.open('film-look-lab', 1);
  r.onupgradeneeded = () => r.result.createObjectStore(STORE); r.onsuccess = () => { r.result.onclose = () => { opened = null; }; ok(r.result); }; r.onerror = () => no(r.error); r.onblocked = () => no(new Error('blocked'));
}).catch((e) => { opened = null; throw e; }));
async function run<T>(mode: IDBTransactionMode, work: (s: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> {
  const t = (await db()).transaction(STORE, mode);
  return new Promise((ok, no) => { const r = work(t.objectStore(STORE)); t.oncomplete = () => ok(r?.result); t.onabort = t.onerror = () => no(t.error); });
}

/** Store the roll's list, with one photo if given, and drop photos no longer in it: all of it or none. */
export const keep = (meta: Meta, id?: string, photo?: KeptShot) => run('readwrite', (s) => {
  if (id && photo) s.put(photo, id); s.put(meta, META);
  const ids = new Set([META, ...meta.shots.map((e) => e.id)]), keys = s.getAllKeys(); keys.onsuccess = () => { for (const k of keys.result) if (!ids.has(String(k))) s.delete(k); };
});
export const forget = () => run('readwrite', (s) => { s.clear(); });
export const kept = async () => { const m = (await run('readonly', (s) => s.get(META))) as Meta | undefined; return m?.shots?.length ? m : null; };
export const keptShot = (id: string) => run('readonly', (s) => s.get(id)) as Promise<KeptShot | undefined>;
