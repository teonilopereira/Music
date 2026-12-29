'use client';
import { useEffect, useMemo, useState } from 'react';
import { SearchX } from 'lucide-react';
import { useLibrary } from '@/store/library';
import { useUI } from '@/store/ui';
import { useUser } from '@/store/user';
import { buildIndex, search } from '@/lib/search';
import { TrackList } from './TrackList';
import { AlbumCard, ArtistCard, VideoCard } from './Cards';
import { Empty, Grid, Rail, Section } from './ui';

export function SearchResults() {
  const lib = useLibrary((s) => s.lib);
  const query = useUI((s) => s.query);
  const filter = useUI((s) => s.filter);
  const [debounced, setDebounced] = useState(query);
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(query), 150);
    return () => clearTimeout(t);
  }, [query]);
  useEffect(() => setShowAll(false), [debounced, filter]);

  const index = useMemo(() => (lib ? buildIndex(lib) : null), [lib]);
  const res = useMemo(() => (index ? search(index, debounced, filter) : null), [index, debounced, filter]);
  if (!res || !debounced.trim()) return null;

  // Guardar la búsqueda cuando abrís o reproducís un resultado.
  const remember = () => useUser.getState().addSearch(debounced);

  if (!res.total)
    return (
      <Empty icon={<SearchX className="h-10 w-10" />} title={`No encontré nada para "${debounced}"`}>
        Probá con otra palabra, el nombre del artista o parte del título.
      </Empty>
    );

  const tracks = showAll ? res.tracks : res.tracks.slice(0, 8);
  return (
    <div onClickCapture={remember}>
      {res.tracks.length > 0 && (
        <Section title="Canciones" className="mt-5">
          <TrackList tracks={tracks} label={`Búsqueda: ${debounced}`} />
          {res.tracks.length > 8 && (
            <button onClick={() => setShowAll(!showAll)} className="mt-1 min-h-11 px-2 text-sm font-medium text-accent-strong">
              {showAll ? 'Ver menos' : `Ver las ${res.tracks.length} canciones`}
            </button>
          )}
        </Section>
      )}
      {res.videos.length > 0 && (
        <Section title="Videos">
          <Grid min={220}>
            {res.videos.slice(0, 12).map((v) => (
              <VideoCard key={v.id} video={v} />
            ))}
          </Grid>
        </Section>
      )}
      {res.albums.length > 0 && (
        <Section title="Álbumes">
          <Rail grid>
            {res.albums.map((a) => (
              <AlbumCard key={a.id} album={a} rail />
            ))}
          </Rail>
        </Section>
      )}
      {res.artists.length > 0 && (
        <Section title="Artistas">
          <Rail grid>
            {res.artists.map((a) => (
              <ArtistCard key={a.id} artist={a} rail />
            ))}
          </Rail>
        </Section>
      )}
    </div>
  );
}
