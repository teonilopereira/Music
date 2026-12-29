'use client';
import { create } from 'zustand';
import type { Album, Artist, Library, Track, Video } from '@/lib/types';

type State = {
  status: 'idle' | 'loading' | 'ready' | 'error';
  error?: string;
  lib: Library | null;
  tracks: Map<string, Track>;
  albums: Map<string, Album>;
  artists: Map<string, Artist>;
  videos: Map<string, Video>;
  load: () => Promise<void>;
};

export const useLibrary = create<State>((set, get) => ({
  status: 'idle',
  lib: null,
  tracks: new Map(),
  albums: new Map(),
  artists: new Map(),
  videos: new Map(),
  async load() {
    if (get().status === 'loading') return;
    set({ status: 'loading' });
    try {
      const res = await fetch('/library.json', { cache: 'no-store' });
      if (!res.ok) throw new Error('No encontré library.json. Corré "npm run scan".');
      const lib = (await res.json()) as Library;
      set({
        status: 'ready',
        lib,
        tracks: new Map(lib.tracks.map((t) => [t.id, t])),
        albums: new Map(lib.albums.map((a) => [a.id, a])),
        artists: new Map(lib.artists.map((a) => [a.id, a])),
        videos: new Map(lib.videos.map((v) => [v.id, v])),
      });
    } catch (e: any) {
      set({ status: 'error', error: e?.message ?? 'Error al cargar la biblioteca' });
    }
  },
}));
