// Buscador local con Fuse.js: ignora mayúsculas y tildes y tolera errores de tipeo.
import Fuse from 'fuse.js';
import type { Album, Artist, Library, Track, Video } from './types';
import { normalize } from './utils';

type Doc<T> = { item: T; title: string; artist?: string; album?: string; genre?: string; category?: string };

export type SearchIndex = {
  tracks: Fuse<Doc<Track>>;
  videos: Fuse<Doc<Video>>;
  albums: Fuse<Doc<Album>>;
  artists: Fuse<Doc<Artist>>;
};

export type SearchResults = { tracks: Track[]; videos: Video[]; albums: Album[]; artists: Artist[]; total: number };

const base = { includeScore: true, ignoreLocation: true, threshold: 0.38, minMatchCharLength: 1 };

export function buildIndex(lib: Library): SearchIndex {
  return {
    tracks: new Fuse<Doc<Track>>(
      lib.tracks.map((t) => ({ item: t, title: normalize(t.title), artist: normalize(t.artist), album: normalize(t.album), genre: normalize(t.genre) })),
      { ...base, keys: [{ name: 'title', weight: 3 }, { name: 'artist', weight: 2 }, { name: 'album', weight: 1.5 }, { name: 'genre', weight: 1 }] }
    ),
    videos: new Fuse<Doc<Video>>(
      lib.videos.map((v) => ({ item: v, title: normalize(v.title), category: normalize(v.category) })),
      { ...base, keys: [{ name: 'title', weight: 3 }, { name: 'category', weight: 1 }] }
    ),
    albums: new Fuse<Doc<Album>>(
      lib.albums.map((a) => ({ item: a, title: normalize(a.name), artist: normalize(a.artist), genre: normalize(a.genre) })),
      { ...base, keys: [{ name: 'title', weight: 3 }, { name: 'artist', weight: 2 }, { name: 'genre', weight: 1 }] }
    ),
    artists: new Fuse<Doc<Artist>>(
      lib.artists.map((a) => ({ item: a, title: normalize(a.name) })),
      { ...base, keys: ['title'] }
    ),
  };
}

export function search(index: SearchIndex, query: string, filter: 'all' | 'music' | 'video' = 'all'): SearchResults {
  const q = normalize(query);
  const empty = { tracks: [], videos: [], albums: [], artists: [], total: 0 };
  if (!q) return empty;
  const pick = <T,>(f: Fuse<Doc<T>>, limit: number) => f.search(q, { limit }).map((r) => r.item.item);
  const music = filter !== 'video';
  const video = filter !== 'music';
  const tracks = music ? pick(index.tracks, 50) : [];
  const albums = music ? pick(index.albums, 12) : [];
  const artists = music ? pick(index.artists, 12) : [];
  const videos = video ? pick(index.videos, 30) : [];
  return { tracks, albums, artists, videos, total: tracks.length + albums.length + artists.length + videos.length };
}
