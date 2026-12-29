'use client';
import { Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Clock, Play, Shuffle, X } from 'lucide-react';
import { LibraryGate } from '@/components/LibraryGate';
import { SearchBox } from '@/components/SearchBox';
import { SearchResults } from '@/components/SearchResults';
import { ArtistCard, VideoCard } from '@/components/Cards';
import { TrackList } from '@/components/TrackList';
import { Chip, GhostButton, PageTitle, PrimaryButton, Rail, Section } from '@/components/ui';
import { useLibrary } from '@/store/library';
import { useUI } from '@/store/ui';
import { useUser } from '@/store/user';
import { usePlayer } from '@/store/player';
import { shuffleArray } from '@/lib/utils';

const GENRE_COLORS = ['#8055D9', '#5b3cb0', '#c0537a', '#2a6f8f', '#9b78ea', '#3a2466', '#b06ab3', '#4c6ef5'];

function GenreView({ genre }: { genre: string }) {
  const lib = useLibrary((s) => s.lib)!;
  const playList = usePlayer((s) => s.playList);
  const tracks = lib.tracks.filter((t) => t.genre === genre);
  const ids = tracks.map((t) => t.id);
  return (
    <>
      <Link href="/explorar/" className="mt-2 inline-flex min-h-11 items-center gap-1 text-sm text-muted hover:text-text">
        <ArrowLeft className="h-4 w-4" /> Explorar
      </Link>
      <PageTitle sub={`${tracks.length} canciones`}>{genre}</PageTitle>
      <div className="mt-3 flex gap-3">
        <PrimaryButton onClick={() => playList(ids, 0, genre)}>
          <Play className="h-4 w-4 fill-current" /> Reproducir
        </PrimaryButton>
        <GhostButton onClick={() => playList(shuffleArray(ids), 0, genre)}>
          <Shuffle className="h-4 w-4" /> Mezclar
        </GhostButton>
      </div>
      <div className="mt-4">
        <TrackList tracks={tracks} label={genre} />
      </div>
    </>
  );
}

function Explore() {
  const params = useSearchParams();
  const genre = params.get('genero');
  const lib = useLibrary((s) => s.lib)!;
  const query = useUI((s) => s.query);
  const setQuery = useUI((s) => s.setQuery);
  const filter = useUI((s) => s.filter);
  const setFilter = useUI((s) => s.setFilter);
  const searches = useUser((s) => s.searches);
  const { removeSearch, clearSearches } = useUser.getState();
  const router = useRouter();

  if (genre) return <GenreView genre={genre} />;

  const categories = [...new Set(lib.videos.map((v) => v.category))];

  return (
    <>
      <div className="md:hidden">
        <PageTitle>Explorar</PageTitle>
        <SearchBox className="mt-3" />
      </div>
      <h1 className="hidden pt-2 text-3xl font-bold md:mb-1 md:block">Explorar</h1>
      <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">
        <Chip active={filter === 'all'} onClick={() => setFilter('all')}>Todo</Chip>
        <Chip active={filter === 'music'} onClick={() => setFilter('music')}>Música</Chip>
        <Chip active={filter === 'video'} onClick={() => setFilter('video')}>Videos</Chip>
      </div>

      {query.trim() ? (
        <SearchResults />
      ) : (
        <>
          {searches.length > 0 && (
            <Section title="Búsquedas recientes" className="mt-6">
              <div className="-mt-1 mb-2 flex justify-end">
                <button onClick={clearSearches} className="min-h-9 px-2 text-sm text-muted hover:text-text">
                  Borrar todas
                </button>
              </div>
              <ul className="flex flex-col">
                {searches.slice(0, 8).map((s) => (
                  <li key={s.q} className="flex items-center gap-2 rounded-xl hover:bg-surface-2">
                    <button className="flex min-h-11 flex-1 items-center gap-3 px-2 text-left" onClick={() => setQuery(s.q)}>
                      <Clock className="h-4 w-4 text-muted" /> {s.q}
                    </button>
                    <button aria-label={`Borrar "${s.q}"`} onClick={() => removeSearch(s.q)} className="flex h-10 w-10 items-center justify-center rounded-full text-muted hover:text-text">
                      <X className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            </Section>
          )}

          {filter !== 'video' && lib.genres.length > 0 && (
            <Section title="Géneros">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                {lib.genres.map((g, i) => (
                  <button
                    key={g.name}
                    onClick={() => router.push(`/explorar/?genero=${encodeURIComponent(g.name)}`)}
                    className="relative flex h-24 overflow-hidden rounded-card p-3 text-left font-semibold text-white shadow-lg transition hover:brightness-110"
                    style={{ background: `linear-gradient(135deg, ${GENRE_COLORS[i % GENRE_COLORS.length]}, #24183B)` }}
                  >
                    {g.name}
                    <span className="absolute bottom-2 right-3 text-xs font-normal text-white/70">{g.count} canciones</span>
                  </button>
                ))}
              </div>
            </Section>
          )}

          {filter !== 'video' && lib.artists.length > 0 && (
            <Section title="Artistas" href="/musica/?tab=artistas">
              <Rail grid>
                {lib.artists.slice(0, 12).map((a) => (
                  <ArtistCard key={a.id} artist={a} rail />
                ))}
              </Rail>
            </Section>
          )}

          {filter !== 'music' &&
            categories.map((c) => (
              <Section key={c} title={`Videos · ${c}`} href={`/videos/?categoria=${encodeURIComponent(c)}`}>
                <Rail>
                  {lib.videos
                    .filter((v) => v.category === c)
                    .slice(0, 10)
                    .map((v) => (
                      <VideoCard key={v.id} video={v} rail />
                    ))}
                </Rail>
              </Section>
            ))}
        </>
      )}
    </>
  );
}

export default function Page() {
  return (
    <LibraryGate>
      <Suspense>
        <Explore />
      </Suspense>
    </LibraryGate>
  );
}
