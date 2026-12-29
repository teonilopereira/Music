'use client';
// Estado personal (refleja IndexedDB). Cada acción guarda en IndexedDB y actualiza la pantalla.
import { create } from 'zustand';
import { addHistory, db, loadAll } from '@/lib/db';
import { makeId } from '@/lib/utils';
import type { Ambient, Favorite, HistoryEntry, ItemType, Playlist, Settings } from '@/lib/types';
import { DEFAULT_SETTINGS } from '@/lib/types';
import { isNative } from '@/lib/native';

type State = {
  ready: boolean;
  favorites: Map<string, Favorite>;
  playlists: Playlist[];
  history: HistoryEntry[];
  settings: Settings;
  photoUrl: string | null;
  ambients: Ambient[];
  searches: { q: string; at: number }[];
  init: () => Promise<void>;
  toggleFavorite: (id: string, type: ItemType) => Promise<boolean>;
  createPlaylist: (name: string, trackIds?: string[]) => Promise<Playlist>;
  renamePlaylist: (id: string, name: string) => Promise<void>;
  deletePlaylist: (id: string) => Promise<void>;
  setPlaylistTracks: (id: string, trackIds: string[]) => Promise<void>;
  addToPlaylist: (id: string, trackIds: string[]) => Promise<number>;
  recordPlay: (id: string, type: 'track' | 'video') => Promise<void>;
  clearHistory: () => Promise<void>;
  updateSettings: (patch: Partial<Settings>) => Promise<void>;
  setPhoto: (file: Blob | null) => Promise<void>;
  saveAmbient: (name: string) => Promise<void>;
  applyAmbient: (id: string) => Promise<void>;
  deleteAmbient: (id: string) => Promise<void>;
  addSearch: (q: string) => Promise<void>;
  removeSearch: (q: string) => Promise<void>;
  clearSearches: () => Promise<void>;
};

const byDateDesc = <T extends { at: number }>(a: T, b: T) => b.at - a.at;

export const useUser = create<State>((set, get) => ({
  ready: false,
  favorites: new Map(),
  playlists: [],
  history: [],
  settings: DEFAULT_SETTINGS,
  photoUrl: null,
  ambients: [],
  searches: [],

  async init() {
    try {
      const all = await loadAll();
      const prev = get().photoUrl;
      if (prev) URL.revokeObjectURL(prev);
      set({
        ready: true,
        favorites: new Map(all.favorites.map((f) => [f.id, f])),
        playlists: all.playlists.sort((a, b) => b.updatedAt - a.updatedAt),
        history: all.history.sort(byDateDesc),
        // En Android el visualizador arranca apagado: pasar el audio por Web Audio puede cortarlo en segundo plano.
        settings: { ...DEFAULT_SETTINGS, ...(isNative() ? { visualizer: false } : {}), ...(all.settings ?? {}) },
        photoUrl: all.photo ? URL.createObjectURL(all.photo) : null,
        ambients: all.ambients.sort((a, b) => b.createdAt - a.createdAt),
        searches: all.searches.sort(byDateDesc),
      });
    } catch (e) {
      console.warn('IndexedDB no disponible', e);
      set({ ready: true });
    }
  },

  async toggleFavorite(id, type) {
    const favs = new Map(get().favorites);
    const d = await db();
    let on: boolean;
    if (favs.has(id)) {
      favs.delete(id);
      await d.delete('favorites', id);
      on = false;
    } else {
      const f = { id, type, at: Date.now() };
      favs.set(id, f);
      await d.put('favorites', f);
      on = true;
    }
    set({ favorites: favs });
    return on;
  },

  async createPlaylist(name, trackIds = []) {
    const now = Date.now();
    const p: Playlist = { id: makeId(), name: name.trim() || 'Nueva playlist', trackIds, createdAt: now, updatedAt: now };
    await (await db()).put('playlists', p);
    set({ playlists: [p, ...get().playlists] });
    return p;
  },
  async renamePlaylist(id, name) {
    const p = get().playlists.find((x) => x.id === id);
    if (!p) return;
    const np = { ...p, name: name.trim() || p.name, updatedAt: Date.now() };
    await (await db()).put('playlists', np);
    set({ playlists: get().playlists.map((x) => (x.id === id ? np : x)) });
  },
  async deletePlaylist(id) {
    await (await db()).delete('playlists', id);
    set({ playlists: get().playlists.filter((x) => x.id !== id) });
  },
  async setPlaylistTracks(id, trackIds) {
    const p = get().playlists.find((x) => x.id === id);
    if (!p) return;
    const np = { ...p, trackIds, updatedAt: Date.now() };
    await (await db()).put('playlists', np);
    set({ playlists: get().playlists.map((x) => (x.id === id ? np : x)) });
  },
  async addToPlaylist(id, trackIds) {
    const p = get().playlists.find((x) => x.id === id);
    if (!p) return 0;
    const fresh = trackIds.filter((t) => !p.trackIds.includes(t));
    await get().setPlaylistTracks(id, [...p.trackIds, ...fresh]);
    return fresh.length;
  },

  async recordPlay(id, type) {
    const e: HistoryEntry = { id, type, at: Date.now() };
    try {
      e.key = (await addHistory(e)) as number;
    } catch {}
    set({ history: [e, ...get().history].slice(0, 1000) });
  },
  async clearHistory() {
    await (await db()).clear('history');
    set({ history: [] });
  },

  async updateSettings(patch) {
    const settings = { ...get().settings, ...patch };
    set({ settings });
    await (await db()).put('settings', settings, 'main');
  },
  async setPhoto(file) {
    const d = await db();
    const prev = get().photoUrl;
    if (prev) URL.revokeObjectURL(prev);
    if (file) {
      await d.put('settings', file, 'photo');
      set({ photoUrl: URL.createObjectURL(file) });
      await get().updateSettings({ background: { kind: 'photo' } });
    } else {
      await d.delete('settings', 'photo');
      set({ photoUrl: null });
      if (get().settings.background.kind === 'photo') await get().updateSettings({ background: DEFAULT_SETTINGS.background });
    }
  },

  async saveAmbient(name) {
    const s = get().settings;
    const a: Ambient = {
      id: makeId(),
      name: name.trim() || 'Mi ambiente',
      theme: s.theme,
      background: s.background,
      visualizer: s.visualizer,
      reduceMotion: s.reduceMotion,
      createdAt: Date.now(),
    };
    await (await db()).put('ambients', a);
    set({ ambients: [a, ...get().ambients] });
  },
  async applyAmbient(id) {
    const a = get().ambients.find((x) => x.id === id);
    if (!a) return;
    const bg = a.background.kind === 'photo' && !get().photoUrl ? DEFAULT_SETTINGS.background : a.background;
    await get().updateSettings({ theme: a.theme, background: bg, visualizer: a.visualizer, reduceMotion: a.reduceMotion });
  },
  async deleteAmbient(id) {
    await (await db()).delete('ambients', id);
    set({ ambients: get().ambients.filter((x) => x.id !== id) });
  },

  async addSearch(q) {
    const query = q.trim();
    if (query.length < 2) return;
    const e = { q: query, at: Date.now() };
    await (await db()).put('searches', e);
    set({ searches: [e, ...get().searches.filter((s) => s.q.toLowerCase() !== query.toLowerCase())].slice(0, 20) });
  },
  async removeSearch(q) {
    await (await db()).delete('searches', q);
    set({ searches: get().searches.filter((s) => s.q !== q) });
  },
  async clearSearches() {
    await (await db()).clear('searches');
    set({ searches: [] });
  },
}));
