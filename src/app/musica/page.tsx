'use client';
import { Suspense, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Play, Shuffle } from 'lucide-react';
import { AlbumCard, ArtistCard } from '@/components/Cards';
import { TrackList } from '@/components/TrackList';
import { Chip, GhostButton, Grid, PageTitle, PrimaryButton } from '@/components/ui';
import { useLibrary } from '@/store/library';
import { usePlayer } from '@/store/player';
import { shuffleArray } from '@/lib/utils';
import { DeviceImport } from '@/components/DeviceImport';
import { EmptyLibrary, LibraryGate, useIsEmptyLibrary } from '@/components/LibraryGate';

const TABS = [
  { id: 'canciones', label: 'Canciones' },
  { id: 'albumes', label: 'Álbumes' },
  { id: 'artistas', label: 'Artistas' },
];

function Music() {
  const params = useSearchParams();
  const router = useRouter();
  const tab = params.get('tab') ?? 'canciones';
  const lib = useLibrary((s) => s.lib)!;
  const playList = usePlayer((s) => s.playList);
  const [sort, setSort] = useState<'artista' | 'titulo' | 'album'>('artista');
  const tracks = useMemo(() => {
    const t = lib.tracks.slice();
    if (sort === 'titulo') t.sort((a, b) => a.title.localeCompare(b.title, 'es'));
    if (sort === 'album') t.sort((a, b) => a.album.localeCompare(b.album, 'es') || (a.trackNo ?? 0) - (b.trackNo ?? 0));
    return t;
  }, [lib, sort]);
  const ids = tracks.map((t) => t.id);
  const empty = useIsEmptyLibrary();

  return (
    <>
      <div className="float-right pt-3">
        <DeviceImport compact />
      </div>
      <PageTitle sub={`${lib.tracks.length} canciones · ${lib.albums.length} álbumes · ${lib.artists.length} artistas`}>Música</PageTitle>
      <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">
        {TABS.map((t) => (
          <Chip key={t.id} active={tab === t.id} onClick={() => router.replace(`/musica/?tab=${t.id}`)}>
            {t.label}
          </Chip>
        ))}
      </div>
      {empty && <EmptyLibrary />}
      {!empty && tab === 'canciones' && (
        <>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <PrimaryButton onClick={() => playList(ids, 0, 'Toda tu música')}>
              <Play className="h-4 w-4 fill-current" /> Reproducir
            </PrimaryButton>
            <GhostButton onClick={() => playList(shuffleArray(ids), 0, 'Mezcla de tu música')}>
              <Shuffle className="h-4 w-4" /> Mezclar
            </GhostButton>
            <label className="ml-auto flex items-center gap-2 text-sm text-muted">
              Ordenar por
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as any)}
                className="min-h-10 rounded-xl border border-line bg-surface-solid px-2 text-text"
              >
                <option value="artista">Artista</option>
                <option value="titulo">Título</option>
                <option value="album">Álbum</option>
              </select>
            </label>
          </div>
          <div className="mt-3">
            <TrackList tracks={tracks} label="Toda tu música" />
          </div>
        </>
      )}
      {tab === 'albumes' && (
        <div className="mt-5">
          <Grid>
            {lib.albums.map((a) => (
              <AlbumCard key={a.id} album={a} />
            ))}
          </Grid>
        </div>
      )}
      {tab === 'artistas' && (
        <div className="mt-5">
          <Grid min={140}>
            {lib.artists.map((a) => (
              <ArtistCard key={a.id} artist={a} />
            ))}
          </Grid>
        </div>
      )}
    </>
  );
}

export default function Page() {
  return (
    <LibraryGate>
      <Suspense>
        <Music />
      </Suspense>
    </LibraryGate>
  );
}
