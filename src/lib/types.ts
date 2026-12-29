export type Track = {
  id: string;
  title: string;
  artist: string;
  albumArtist: string;
  album: string;
  albumId: string;
  artistId: string;
  genre: string;
  year: number | null;
  trackNo: number | null;
  duration: number;
  src: string;
  cover: string | null;
};

export type Album = {
  id: string;
  name: string;
  artist: string;
  year: number | null;
  cover: string | null;
  genre: string;
  trackIds: string[];
};

export type Artist = { id: string; name: string; albumIds: string[]; trackIds: string[]; cover: string | null };

export type Subtitle = { src: string; lang: string; label: string };

export type Video = {
  id: string;
  title: string;
  category: string;
  duration: number;
  src: string;
  thumb: string | null;
  subtitles: Subtitle[];
};

export type Library = {
  version: number;
  generatedAt: string;
  tracks: Track[];
  albums: Album[];
  artists: Artist[];
  videos: Video[];
  genres: { name: string; count: number }[];
};

export type ItemType = 'track' | 'video' | 'album' | 'artist';

export type Favorite = { id: string; type: ItemType; at: number };
export type Playlist = { id: string; name: string; trackIds: string[]; createdAt: number; updatedAt: number };
export type HistoryEntry = { key?: number; id: string; type: 'track' | 'video'; at: number };

export type Background =
  | { kind: 'gradient'; id: string }
  | { kind: 'photo' };

export type Settings = {
  name: string;
  theme: 'dark' | 'light';
  background: Background;
  visualizer: boolean;
  reduceMotion: boolean;
  volume: number;
};

export type Ambient = {
  id: string;
  name: string;
  theme: Settings['theme'];
  background: Background;
  visualizer: boolean;
  reduceMotion: boolean;
  createdAt: number;
};

export const DEFAULT_SETTINGS: Settings = {
  name: 'teo',
  theme: 'dark',
  background: { kind: 'gradient', id: 'noche' },
  visualizer: true,
  reduceMotion: false,
  volume: 0.9,
};
