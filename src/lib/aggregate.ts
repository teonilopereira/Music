// Arma álbumes, artistas y géneros a partir de canciones sueltas (igual que scripts/scan.mjs).
import type { Album, Artist, Library, Track, Video } from './types';

export function shortHash(s: string): string {
  // FNV-1a de 53 bits: ids cortos y estables sin crypto.
  let h1 = 0xdeadbeef ^ s.length, h2 = 0x41c6ce57 ^ s.length;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761);
    h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

export type RawTrack = Omit<Track, 'albumId' | 'artistId'> & { disc?: number | null };

const sortEs = (a: string, b: string) => a.localeCompare(b, 'es', { sensitivity: 'base' });

/** Agrupa canciones del dispositivo. Los ids empiezan con "l" para no chocar con los de la PC. */
export function aggregate(raw: RawTrack[]): { tracks: Track[]; albums: Album[]; artists: Artist[] } {
  const albums = new Map<string, Album>();
  const artists = new Map<string, Artist>();
  const tracks: Track[] = raw.map((t) => ({
    ...t,
    albumId: 'l' + shortHash('album|' + t.albumArtist + '|' + t.album),
    artistId: 'l' + shortHash('artist|' + t.artist),
  }));
  for (const t of tracks) {
    if (!albums.has(t.albumId))
      albums.set(t.albumId, { id: t.albumId, name: t.album, artist: t.albumArtist, year: t.year, cover: t.cover, genre: t.genre, trackIds: [] });
    const a = albums.get(t.albumId)!;
    a.trackIds.push(t.id);
    if (!a.cover && t.cover) a.cover = t.cover;
    if (!a.year && t.year) a.year = t.year;
    if (!artists.has(t.artistId)) artists.set(t.artistId, { id: t.artistId, name: t.artist, albumIds: [], trackIds: [], cover: null });
    const ar = artists.get(t.artistId)!;
    ar.trackIds.push(t.id);
    if (!ar.albumIds.includes(t.albumId)) ar.albumIds.push(t.albumId);
    if (!ar.cover && t.cover) ar.cover = t.cover;
  }
  const byId = new Map(tracks.map((t) => [t.id, t as Track & { disc?: number | null }]));
  for (const a of albums.values()) {
    a.trackIds.sort((x, y) => {
      const A = byId.get(x)!, B = byId.get(y)!;
      return (A.disc ?? 1) - (B.disc ?? 1) || (A.trackNo ?? 999) - (B.trackNo ?? 999) || sortEs(A.title, B.title);
    });
    for (const id of a.trackIds) if (!byId.get(id)!.cover && a.cover) byId.get(id)!.cover = a.cover;
  }
  return { tracks, albums: [...albums.values()], artists: [...artists.values()] };
}

/** Une la biblioteca de la PC (library.json) con la del dispositivo. */
export function mergeLibraries(base: Library | null, device: { tracks: RawTrack[]; videos: Video[] }): Library {
  const dev = aggregate(device.tracks);
  const tracks = [...(base?.tracks ?? []), ...dev.tracks].sort(
    (a, b) => sortEs(a.artist, b.artist) || sortEs(a.album, b.album) || (a.trackNo ?? 0) - (b.trackNo ?? 0)
  );
  const genres = new Map<string, number>();
  for (const t of tracks) genres.set(t.genre, (genres.get(t.genre) ?? 0) + 1);
  return {
    version: 1,
    generatedAt: base?.generatedAt ?? new Date().toISOString(),
    tracks,
    albums: [...(base?.albums ?? []), ...dev.albums].sort((a, b) => sortEs(a.name, b.name)),
    artists: [...(base?.artists ?? []), ...dev.artists].sort((a, b) => sortEs(a.name, b.name)),
    videos: [...(base?.videos ?? []), ...device.videos].sort((a, b) => sortEs(a.category, b.category) || sortEs(a.title, b.title)),
    genres: [...genres.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count),
  };
}
