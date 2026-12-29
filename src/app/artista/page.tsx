'use client';
import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { Heart, Play, Shuffle } from 'lucide-react';
import { LibraryGate } from '@/components/LibraryGate';
import { CollectionHeader } from '@/components/CollectionHeader';
import { AlbumCard } from '@/components/Cards';
import { TrackList } from '@/components/TrackList';
import { Empty, GhostButton, Grid, IconButton, PrimaryButton, Section } from '@/components/ui';
import { useLibrary } from '@/store/library';
import { usePlayer } from '@/store/player';
import { useUser } from '@/store/user';
import { useTracks } from '@/lib/hooks';
import { cx, shuffleArray } from '@/lib/utils';
import type { Album } from '@/lib/types';

function ArtistView() {
  const id = useSearchParams().get('id') ?? '';
  const artist = useLibrary((s) => s.artists.get(id));
  const albumsMap = useLibrary((s) => s.albums);
  const tracks = useTracks(artist?.trackIds ?? []);
  const playList = usePlayer((s) => s.playList);
  const fav = useUser((s) => s.favorites.has(id));
  const toggleFavorite = useUser((s) => s.toggleFavorite);
  if (!artist) return <Empty title="No encontré ese artista" />;
  const albums = artist.albumIds.map((a) => albumsMap.get(a)).filter(Boolean) as Album[];
  return (
    <>
      <CollectionHeader cover={artist.cover} seed={artist.name} kind="artist" eyebrow="Artista" title={artist.name} sub={`${albums.length} álbumes · ${tracks.length} canciones`}>
        <PrimaryButton onClick={() => playList(artist.trackIds, 0, artist.name)}>
          <Play className="h-4 w-4 fill-current" /> Reproducir
        </PrimaryButton>
        <GhostButton onClick={() => playList(shuffleArray(artist.trackIds), 0, artist.name)}>
          <Shuffle className="h-4 w-4" /> Mezclar
        </GhostButton>
        <IconButton label={fav ? 'Dejar de seguir' : 'Seguir artista'} active={fav} onClick={() => toggleFavorite(artist.id, 'artist')}>
          <Heart className={cx('h-5 w-5', fav && 'fill-current')} />
        </IconButton>
      </CollectionHeader>
      <Section title="Canciones">
        <TrackList tracks={tracks} label={artist.name} />
      </Section>
      {albums.length > 0 && (
        <Section title="Álbumes">
          <Grid>
            {albums.map((a) => (
              <AlbumCard key={a.id} album={a} />
            ))}
          </Grid>
        </Section>
      )}
    </>
  );
}

export default function Page() {
  return (
    <LibraryGate>
      <Suspense>
        <ArtistView />
      </Suspense>
    </LibraryGate>
  );
}
