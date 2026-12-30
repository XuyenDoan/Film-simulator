// The single photo being worked on, kept on this device so closing the page does not lose it. A database of its own: the roll's store deletes whatever is not in the roll.
import type { Crop } from '../engine/crop.ts';
import type { Look } from '../engine/look.ts';
import { ME, Taken } from './session.ts';

export interface DraftState { at: number; look: Look; crop: Crop | null; owner?: string }
const NAME = 'film-look-lab-draft', STORE = 'draft'; let opened: Promise<IDBDatabase> | null = null;
const db = () => (opened ??= new Promise<IDBDatabase>((ok, no) => {
  const r = indexedDB.open(NAME, 1); r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains(STORE)) r.result.createObjectStore(STORE); };
  r.onsuccess = () => { const d = r.result; d.onversionchange = () => { d.close(); opened = null; }; d.onclose = () => { opened = null; }; ok(d); }; r.onerror = () => no(r.error); r.onblocked = () => no(new Error('blocked'));
}).catch((e) => { opened = null; throw e; }));
async function run<T>(mode: IDBTransactionMode, work: (s: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> {
  const t = (await db()).transaction(STORE, mode); return new Promise((ok, no) => { const r = work(t.objectStore(STORE)); t.oncomplete = () => ok(r?.result); t.onabort = t.onerror = () => no(t.error); });
}
/** The settings once more where they are written at once: a page that is reloaded may be gone before the database has them. */
const QUICK = 'fll.v2.draft', quick = (s: DraftState) => { try { localStorage.setItem(QUICK, JSON.stringify({ ...s, owner: ME })); } catch { /* the database has them a moment later */ } };
export const keepDraft = (file: File, state: DraftState) => run('readwrite', (s) => { s.put(file, 'photo'); s.put({ ...state, owner: ME }, 'state'); });
/** Only the settings: the photo itself is written once. Another open page may have put its photo there meanwhile; that one stays whole. */
export async function keepState(state: DraftState) { quick(state); let taken = false; await run('readwrite', (s) => { const k = s.get('state'); k.onsuccess = () => { if ((k.result as DraftState | undefined)?.owner === ME) s.put({ ...state, owner: ME }, 'state'); else taken = true; }; }); if (taken) throw new Taken(); }
export const dropDraft = () => { try { localStorage.removeItem(QUICK); } catch { /* blocked: nothing was kept there */ } return run('readwrite', (s) => { s.clear(); }); };
export async function draft(): Promise<{ file: File; state: DraftState } | null> { const file = (await run('readonly', (s) => s.get('photo'))) as File | undefined, state = (await run('readonly', (s) => s.get('state'))) as DraftState | undefined; if (!file || !state) return null; let q: DraftState | null = null; try { q = JSON.parse(localStorage.getItem(QUICK) ?? 'null'); } catch { /* none */ } return { file, state: q && q.owner === state.owner && q.at > state.at ? q : state }; }
