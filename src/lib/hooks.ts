'use client';
import { useMemo } from 'react';
import { useLibrary } from '@/store/library';
import { useUser } from '@/store/user';
import type { Track, Video } from './types';

export function useTracks(ids: string[]): Track[] {
  const tracks = useLibrary((s) => s.tracks);
  return useMemo(() => ids.map((id) => tracks.get(id)).filter(Boolean) as Track[], [ids, tracks]);
}

/** Lo último que escuchaste o viste, sin repetidos. */
export function useRecent(limit = 12) {
  const history = useUser((s) => s.history);
  const tracks = useLibrary((s) => s.tracks);
  const videos = useLibrary((s) => s.videos);
  return useMemo(() => {
    const seen = new Set<string>();
    const recentTracks: Track[] = [];
    const recentVideos: Video[] = [];
    for (const h of history) {
      if (seen.has(h.id)) continue;
      seen.add(h.id);
      if (h.type === 'track') {
        const t = tracks.get(h.id);
        if (t && recentTracks.length < limit) recentTracks.push(t);
      } else {
        const v = videos.get(h.id);
        if (v && recentVideos.length < limit) recentVideos.push(v);
      }
    }
    return { recentTracks, recentVideos };
  }, [history, tracks, videos, limit]);
}

export function useMostPlayed(limit = 10) {
  const history = useUser((s) => s.history);
  const tracks = useLibrary((s) => s.tracks);
  return useMemo(() => {
    const counts = new Map<string, number>();
    for (const h of history) if (h.type === 'track') counts.set(h.id, (counts.get(h.id) ?? 0) + 1);
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([id, n]) => ({ track: tracks.get(id), n }))
      .filter((x) => x.track)
      .slice(0, limit) as { track: Track; n: number }[];
  }, [history, tracks, limit]);
}
