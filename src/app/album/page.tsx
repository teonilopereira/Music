'use client';
import { Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Heart, ListPlus, Play, Shuffle } from 'lucide-react';
import { LibraryGate } from '@/components/LibraryGate';
import { CollectionHeader } from '@/components/CollectionHeader';
import { TrackList } from '@/components/TrackList';
import { Empty, GhostButton, IconButton, PrimaryButton } from '@/components/ui';
import { useLibrary } from '@/store/library';
import { usePlayer } from '@/store/player';
import { useUser } from '@/store/user';
import { useUI } from '@/store/ui';
import { useTracks } from '@/lib/hooks';
import { cx, formatTotal, shuffleArray } from '@/lib/utils';

function AlbumView() {
  const id = useSearchParams().get('id') ?? '';
  const album = useLibrary((s) => s.albums.get(id));
  const artistId = useLibrary((s) => s.lib?.artists.find((a) => a.name === album?.artist)?.id);
  const tracks = useTracks(album?.trackIds ?? []);
  const playList = usePlayer((s) => s.playList);
  const fav = useUser((s) => s.favorites.has(id));
  const toggleFavorite = useUser((s) => s.toggleFavorite);
  const openSheet = useUI((s) => s.openSheet);
  if (!album) return <Empty title="No encontré ese álbum" />;
  const total = tracks.reduce((s, t) => s + t.duration, 0);
  return (
    <>
      <CollectionHeader
        cover={album.cover}
        seed={album.name}
        eyebrow="Álbum"
        title={album.name}
        sub={
          <>
            {artistId ? <Link href={`/artista/?id=${artistId}`} className="font-medium text-text hover:underline">{album.artist}</Link> : album.artist}
            {album.year ? ` · ${album.year}` : ''} · {tracks.length} canciones · {formatTotal(total)}
          </>
        }
      >
        <PrimaryButton onClick={() => playList(album.trackIds, 0, album.name)}>
          <Play className="h-4 w-4 fill-current" /> Reproducir
        </PrimaryButton>
        <GhostButton onClick={() => playList(shuffleArray(album.trackIds), 0, album.name)}>
          <Shuffle className="h-4 w-4" /> Mezclar
        </GhostButton>
        <IconButton label={fav ? 'Quitar álbum de favoritos' : 'Guardar álbum en favoritos'} active={fav} onClick={() => toggleFavorite(album.id, 'album')}>
          <Heart className={cx('h-5 w-5', fav && 'fill-current')} />
        </IconButton>
        <IconButton label="Agregar el álbum a una playlist" onClick={() => openSheet({ kind: 'addToPlaylist', trackIds: album.trackIds })}>
          <ListPlus className="h-5 w-5" />
        </IconButton>
      </CollectionHeader>
      <div className="mt-6">
        <TrackList tracks={tracks} label={album.name} numbered showCover={false} showAlbum={false} />
      </div>
    </>
  );
}

export default function Page() {
  return (
    <LibraryGate>
      <Suspense>
        <AlbumView />
      </Suspense>
    </LibraryGate>
  );
}
