'use client';
import Link from 'next/link';
import { Film, Heart, History, ListMusic, Play, Shuffle } from 'lucide-react';
import { LibraryGate, EmptyLibrary, useIsEmptyLibrary } from '@/components/LibraryGate';
import { AlbumCard, ArtistCard, VideoCard } from '@/components/Cards';
import { TrackTile } from '@/components/TrackTile';
import { TrackList } from '@/components/TrackList';
import { Chip, GhostButton, PrimaryButton, Rail, Section } from '@/components/ui';
import { Logo, Waves } from '@/components/Waves';
import { useLibrary } from '@/store/library';
import { usePlayer } from '@/store/player';
import { useUser } from '@/store/user';
import { useMostPlayed, useRecent } from '@/lib/hooks';
import { greeting, shuffleArray } from '@/lib/utils';
import { useRouter } from 'next/navigation';

function Home() {
  const lib = useLibrary((s) => s.lib)!;
  const empty = useIsEmptyLibrary();
  const favorites = useUser((s) => s.favorites);
  const playlists = useUser((s) => s.playlists);
  const settingsName = useUser((s) => s.settings.name);
  const { recentTracks, recentVideos } = useRecent();
  const most = useMostPlayed(5);
  const router = useRouter();
  const playList = usePlayer((s) => s.playList);
  const allIds = lib.tracks.map((t) => t.id);

  const quick = [
    { href: '/biblioteca/', label: 'Favoritos', icon: Heart, n: favorites.size },
    { href: '/playlists/', label: 'Playlists', icon: ListMusic, n: playlists.length },
    { href: '/videos/', label: 'Videos', icon: Film, n: lib.videos.length },
    { href: '/biblioteca/?tab=historial', label: 'Historial', icon: History, n: null },
  ];

  return (
    <>
      <section className="relative -mx-4 overflow-hidden px-4 pb-6 pt-4 md:mx-0 md:rounded-3xl md:border md:border-line md:p-8">
        <Waves className="absolute inset-x-0 bottom-0 h-16 opacity-70" />
        <div className="relative">
          <Logo className="mb-4 text-sm md:hidden" />
          <p className="text-sm text-muted">{greeting()}{settingsName ? `, ${settingsName}` : ''}</p>
          <h1 className="mt-1 text-3xl font-bold leading-tight md:text-4xl">¿Qué querés escuchar hoy?</h1>
          <p className="mt-2 text-sm text-muted">
            {lib.tracks.length} canciones · {lib.albums.length} álbumes · {lib.videos.length} videos
          </p>
          {!empty && (
            <div className="mt-5 flex flex-wrap gap-3">
              <PrimaryButton onClick={() => playList(allIds, 0, 'Toda tu música')}>
                <Play className="h-4 w-4 fill-current" /> Reproducir todo
              </PrimaryButton>
              <GhostButton onClick={() => { const ids = shuffleArray(allIds); playList(ids, 0, 'Mezcla de tu música'); }}>
                <Shuffle className="h-4 w-4" /> Mezclar
              </GhostButton>
            </div>
          )}
        </div>
      </section>

      {empty ? (
        <EmptyLibrary />
      ) : (
        <>
          <div className="mt-2 grid grid-cols-2 gap-2 md:grid-cols-4 md:gap-3">
            {quick.map(({ href, label, icon: Icon, n }) => (
              <Link key={label} href={href} className="glass flex min-h-14 items-center gap-3 rounded-2xl border border-line px-3 transition hover:bg-surface-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent/90 text-white">
                  <Icon className="h-[18px] w-[18px]" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">{label}</span>
                  {n !== null && <span className="block text-xs text-muted">{n}</span>}
                </span>
              </Link>
            ))}
          </div>

          {recentTracks.length > 0 && (
            <Section title="Recientes">
              <Rail>
                {recentTracks.map((t, i) => (
                  <TrackTile key={t.id} track={t} list={recentTracks.map((x) => x.id)} index={i} label="Recientes" />
                ))}
              </Rail>
            </Section>
          )}

          {most.length > 0 && (
            <Section title="Más escuchado">
              <TrackList tracks={most.map((m) => m.track)} label="Más escuchado" />
            </Section>
          )}

          {lib.albums.length > 0 && (
            <Section title="Álbumes" href="/musica/?tab=albumes">
              <Rail grid>
                {lib.albums.slice(0, 12).map((a) => (
                  <AlbumCard key={a.id} album={a} rail />
                ))}
              </Rail>
            </Section>
          )}

          {lib.videos.length > 0 && (
            <Section title={recentVideos.length ? 'Videos vistos hace poco' : 'Videos'} href="/videos/">
              <Rail>
                {(recentVideos.length ? recentVideos : lib.videos.slice(0, 10)).map((v) => (
                  <VideoCard key={v.id} video={v} rail />
                ))}
              </Rail>
            </Section>
          )}

          {lib.artists.length > 0 && (
            <Section title="Artistas" href="/musica/?tab=artistas">
              <Rail grid>
                {lib.artists.slice(0, 12).map((a) => (
                  <ArtistCard key={a.id} artist={a} rail />
                ))}
              </Rail>
            </Section>
          )}

          {lib.genres.length > 0 && (
            <Section title="Géneros">
              <div className="flex flex-wrap gap-2">
                {lib.genres.map((g) => (
                  <Chip key={g.name} onClick={() => router.push(`/explorar/?genero=${encodeURIComponent(g.name)}`)}>
                    {g.name} <span className="text-muted">· {g.count}</span>
                  </Chip>
                ))}
              </div>
            </Section>
          )}
        </>
      )}
    </>
  );
}

export default function Page() {
  return (
    <LibraryGate>
      <Home />
    </LibraryGate>
  );
}
