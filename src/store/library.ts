'use client';
import { create } from 'zustand';
import type { Album, Artist, Library, Track, Video } from '@/lib/types';
import { mergeLibraries } from '@/lib/aggregate';
import { loadDeviceLibrary } from '@/lib/device';
import { isNative } from '@/lib/native';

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
    if (!isNative()) {
      try {
        const res = await fetch('/library.json', { cache: 'no-store' });
        if (res.ok) base = (await res.json()) as Library;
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
