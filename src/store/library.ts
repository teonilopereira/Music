'use client';
import { create } from 'zustand';
import type { Album, Artist, Library, Track, Video } from '@/lib/types';
import { mergeLibraries } from '@/lib/aggregate';
import { loadDeviceLibrary } from '@/lib/device';
import { deviceOnly, withBase } from '@/lib/native';

type State = {
  status: 'idle' | 'loading' | 'ready';
  /** Hay biblioteca de la PC (library.json). */
  hasServer: boolean;
  /** Canciones y videos importados a este dispositivo. */
  deviceCount: number;
  lib: Library | null;
  tracks: Map<string, Track>;
  albums: Map<string, Album>;
  artists: Map<string, Artist>;
  videos: Map<string, Video>;
  load: () => Promise<void>;
};

export const useLibrary = create<State>((set, get) => ({
  status: 'idle',
  hasServer: false,
  deviceCount: 0,
  lib: null,
  tracks: new Map(),
  albums: new Map(),
  artists: new Map(),
  videos: new Map(),
  async load() {
    if (get().status === 'loading') return;
    set({ status: get().lib ? 'ready' : 'loading' });
    let base: Library | null = null;
    if (!deviceOnly()) {
      try {
        const res = await fetch(withBase('/library.json'), { cache: 'no-store' });
        if (res.ok) {
          base = (await res.json()) as Library;
          // Rutas de library.json con el prefijo del sitio, por si se publica en una subcarpeta.
          for (const t of base.tracks) Object.assign(t, { src: withBase(t.src), cover: t.cover && withBase(t.cover) });
          for (const a of base.albums) a.cover = a.cover && withBase(a.cover);
          for (const a of base.artists) a.cover = a.cover && withBase(a.cover);
          for (const v of base.videos)
            Object.assign(v, { src: withBase(v.src), thumb: v.thumb && withBase(v.thumb), subtitles: v.subtitles.map((s) => ({ ...s, src: withBase(s.src) })) });
        }
      } catch {}
    }
    const device = await loadDeviceLibrary();
    const lib = mergeLibraries(base, device);
    set({
      status: 'ready',
      hasServer: !!base,
      deviceCount: device.tracks.length + device.videos.length,
      lib,
      tracks: new Map(lib.tracks.map((t) => [t.id, t])),
      albums: new Map(lib.albums.map((a) => [a.id, a])),
      artists: new Map(lib.artists.map((a) => [a.id, a])),
      videos: new Map(lib.videos.map((v) => [v.id, v])),
    });
  },
}));
