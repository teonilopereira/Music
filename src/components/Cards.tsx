'use client';
import Link from 'next/link';
import { Play } from 'lucide-react';
import { Cover } from './Cover';
import { usePlayer } from '@/store/player';
import { formatTime } from '@/lib/utils';
import type { Album, Artist, Playlist, Video } from '@/lib/types';
import { useLibrary } from '@/store/library';

const cardBase = 'group w-[42vw] max-w-[190px] shrink-0 snap-start md:w-auto md:max-w-none';

export function AlbumCard({ album, rail }: { album: Album; rail?: boolean }) {
  const playList = usePlayer((s) => s.playList);
  return (
    <div className={rail ? cardBase : 'group'}>
      <div className="relative">
        <Link href={`/album/?id=${album.id}`} aria-label={`Álbum ${album.name}`}>
          <Cover src={album.cover} seed={album.name} className="aspect-square w-full shadow-lg shadow-black/30" rounded="rounded-card" />
        </Link>
        <button
          aria-label={`Reproducir ${album.name}`}
          onClick={() => playList(album.trackIds, 0, album.name)}
          className="absolute bottom-2 right-2 flex h-11 w-11 items-center justify-center rounded-full bg-accent text-white shadow-lg transition md:translate-y-2 md:opacity-0 md:group-hover:translate-y-0 md:group-hover:opacity-100 md:focus-visible:opacity-100"
        >
          <Play className="h-5 w-5 fill-current" />
        </button>
      </div>
      <Link href={`/album/?id=${album.id}`} className="mt-2 block">
        <p className="truncate text-sm font-medium">{album.name}</p>
        <p className="truncate text-xs text-muted">{album.artist}{album.year ? ` · ${album.year}` : ''}</p>
      </Link>
    </div>
  );
}

export function ArtistCard({ artist, rail }: { artist: Artist; rail?: boolean }) {
  return (
    <Link href={`/artista/?id=${artist.id}`} className={rail ? cardBase + ' text-center' : 'group text-center'}>
      <Cover src={artist.cover} seed={artist.name} kind="artist" className="mx-auto aspect-square w-full shadow-lg shadow-black/30" rounded="rounded-full" />
      <p className="mt-2 truncate text-sm font-medium">{artist.name}</p>
      <p className="text-xs text-muted">{artist.trackIds.length} canciones</p>
    </Link>
  );
}

export function VideoCard({ video, rail }: { video: Video; rail?: boolean }) {
  return (
    <Link href={`/video/?id=${video.id}`} className={rail ? 'group w-[70vw] max-w-[300px] shrink-0 snap-start md:w-[300px]' : 'group'}>
      <div className="relative">
        <Cover src={video.thumb} seed={video.title} kind="video" className="aspect-video w-full shadow-lg shadow-black/30" rounded="rounded-card" />
        <span className="absolute bottom-2 right-2 rounded-md bg-black/70 px-1.5 py-0.5 text-[11px] text-white">{formatTime(video.duration)}</span>
        <span className="absolute inset-0 flex items-center justify-center opacity-0 transition group-hover:opacity-100">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-accent/90 text-white">
            <Play className="h-5 w-5 fill-current" />
          </span>
        </span>
      </div>
      <p className="mt-2 truncate text-sm font-medium">{video.title}</p>
      <p className="truncate text-xs text-muted">{video.category}</p>
    </Link>
  );
}

export function PlaylistCard({ playlist, rail }: { playlist: Playlist; rail?: boolean }) {
  const tracks = useLibrary((s) => s.tracks);
  const covers = playlist.trackIds.map((id) => tracks.get(id)?.cover).filter(Boolean).slice(0, 4) as string[];
  return (
    <Link href={`/playlist/?id=${playlist.id}`} className={rail ? cardBase : 'group'}>
      <div className="grid aspect-square w-full grid-cols-2 overflow-hidden rounded-card shadow-lg shadow-black/30">
        {covers.length >= 4 ? (
          covers.map((c, i) => <Cover key={i} src={c} rounded="" className="h-full w-full" />)
        ) : (
          <Cover src={covers[0]} seed={playlist.name} rounded="" className="col-span-2 row-span-2 h-full w-full" />
        )}
      </div>
      <p className="mt-2 truncate text-sm font-medium">{playlist.name}</p>
      <p className="text-xs text-muted">{playlist.trackIds.length} canciones</p>
    </Link>
  );
}
