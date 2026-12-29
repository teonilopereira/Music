// Datos personales en IndexedDB: favoritos, playlists, historial, ajustes, "Mi ambiente" y búsquedas.
import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { Ambient, Favorite, HistoryEntry, Playlist, Settings } from './types';

interface SonoraDB extends DBSchema {
  favorites: { key: string; value: Favorite };
  playlists: { key: string; value: Playlist };
  history: { key: number; value: HistoryEntry; indexes: { at: number } };
  settings: { key: string; value: unknown };
  ambients: { key: string; value: Ambient };
  searches: { key: string; value: { q: string; at: number } };
}

let dbp: Promise<IDBPDatabase<SonoraDB>> | null = null;

export function db() {
  if (!dbp) {
    dbp = openDB<SonoraDB>('sonora', 1, {
      upgrade(d) {
        d.createObjectStore('favorites', { keyPath: 'id' });
        d.createObjectStore('playlists', { keyPath: 'id' });
        const h = d.createObjectStore('history', { keyPath: 'key', autoIncrement: true });
        h.createIndex('at', 'at');
        d.createObjectStore('settings');
        d.createObjectStore('ambients', { keyPath: 'id' });
        d.createObjectStore('searches', { keyPath: 'q' });
      },
    });
  }
  return dbp;
}

export const HISTORY_LIMIT = 1000;

export async function loadAll() {
  const d = await db();
  const [favorites, playlists, history, settings, ambients, searches, photo] = await Promise.all([
    d.getAll('favorites'),
    d.getAll('playlists'),
    d.getAll('history'),
    d.get('settings', 'main') as Promise<Settings | undefined>,
    d.getAll('ambients'),
    d.getAll('searches'),
    d.get('settings', 'photo') as Promise<Blob | undefined>,
  ]);
  return { favorites, playlists, history, settings, ambients, searches, photo };
}

export async function addHistory(e: HistoryEntry) {
  const d = await db();
  const key = await d.add('history', e);
  const count = await d.count('history');
  if (count > HISTORY_LIMIT) {
    const tx = d.transaction('history', 'readwrite');
    let cursor = await tx.store.openCursor();
    let toDelete = count - HISTORY_LIMIT;
    while (cursor && toDelete > 0) {
      await cursor.delete();
      toDelete--;
      cursor = await cursor.continue();
    }
    await tx.done;
  }
  return key;
}

function blobToDataUrl(b: Blob): Promise<string> {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result as string);
    r.onerror = rej;
    r.readAsDataURL(b);
  });
}

export async function exportData() {
  const all = await loadAll();
  return {
    app: 'sonora',
    version: 1,
    exportedAt: new Date().toISOString(),
    favorites: all.favorites,
    playlists: all.playlists,
    history: all.history.map(({ id, type, at }) => ({ id, type, at })),
    settings: all.settings ?? null,
    ambients: all.ambients,
    searches: all.searches,
    photo: all.photo ? await blobToDataUrl(all.photo) : null,
  };
}

export async function importData(data: any) {
  if (!data || data.app !== 'sonora') throw new Error('Este archivo no es una copia de SONORA.');
  const d = await db();
  const tx = d.transaction(['favorites', 'playlists', 'history', 'settings', 'ambients', 'searches'], 'readwrite');
  for (const s of ['favorites', 'playlists', 'history', 'ambients', 'searches'] as const) await tx.objectStore(s).clear();
  await tx.objectStore('settings').delete('main');
  await tx.objectStore('settings').delete('photo');
  for (const f of data.favorites ?? []) await tx.objectStore('favorites').put(f);
  for (const p of data.playlists ?? []) await tx.objectStore('playlists').put(p);
  for (const h of data.history ?? []) await tx.objectStore('history').add({ id: h.id, type: h.type, at: h.at });
  for (const a of data.ambients ?? []) await tx.objectStore('ambients').put(a);
  for (const s of data.searches ?? []) await tx.objectStore('searches').put(s);
  if (data.settings) await tx.objectStore('settings').put(data.settings, 'main');
  if (data.photo) {
    const blob = await (await fetch(data.photo)).blob();
    await tx.objectStore('settings').put(blob, 'photo');
  }
  await tx.done;
}
