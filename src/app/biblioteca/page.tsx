'use client';
import { Suspense, useMemo } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Heart, History, Play } from 'lucide-react';
import { LibraryGate } from '@/components/LibraryGate';
import { AlbumCard, ArtistCard, PlaylistCard, VideoCard } from '@/components/Cards';
import { TrackList } from '@/components/TrackList';
import { Cover } from '@/components/Cover';
import { Chip, Empty, Grid, PageTitle, PrimaryButton, Rail, Section } from '@/components/ui';
import { useLibrary } from '@/store/library';
import { useUser } from '@/store/user';
import { usePlayer } from '@/store/player';
import type { Album, Artist, Track, Video } from '@/lib/types';

const TABS = [
  { id: 'favoritos', label: 'Favoritos' },
  { id: 'playlists', label: 'Playlists' },
  { id: 'historial', label: 'Historial' },
];

function dayLabel(ts: number) {
  const d = new Date(ts);
  const today = new Date();
  const y = new Date();
  y.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return 'Hoy';
  if (d.toDateString() === y.toDateString()) return 'Ayer';
  return d.toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' });
}

function Favorites() {
  const favorites = useUser((s) => s.favorites);
  const { tracks, videos, albums, artists } = useLibrary();
  const playList = usePlayer((s) => s.playList);
  const list = [...favorites.values()].sort((a, b) => b.at - a.at);
  const favTracks = list.filter((f) => f.type === 'track').map((f) => tracks.get(f.id)).filter(Boolean) as Track[];
  const favVideos = list.filter((f) => f.type === 'video').map((f) => videos.get(f.id)).filter(Boolean) as Video[];
  const favAlbums = list.filter((f) => f.type === 'album').map((f) => albums.get(f.id)).filter(Boolean) as Album[];
  const favArtists = list.filter((f) => f.type === 'artist').map((f) => artists.get(f.id)).filter(Boolean) as Artist[];
  if (!list.length)
    return (
      <Empty icon={<Heart className="h-10 w-10" />} title="Todavía no tenés favoritos">
        Tocá el corazón en una canción, un álbum, un artista o un video para guardarlo acá.
      </Empty>
    );
  return (
    <>
      {favTracks.length > 0 && (
        <Section title={`Canciones (${favTracks.length})`} className="mt-5">
          <PrimaryButton className="mb-3" onClick={() => playList(favTracks.map((t) => t.id), 0, 'Tus favoritas')}>
            <Play className="h-4 w-4 fill-current" /> Reproducir favoritas
          </PrimaryButton>
          <TrackList tracks={favTracks} label="Tus favoritas" />
        </Section>
      )}
      {favAlbums.length > 0 && (
        <Section title="Álbumes">
          <Rail grid>{favAlbums.map((a) => <AlbumCard key={a.id} album={a} rail />)}</Rail>
        </Section>
      )}
      {favArtists.length > 0 && (
        <Section title="Artistas">
          <Rail grid>{favArtists.map((a) => <ArtistCard key={a.id} artist={a} rail />)}</Rail>
        </Section>
      )}
      {favVideos.length > 0 && (
        <Section title="Videos">
          <Grid min={220}>{favVideos.map((v) => <VideoCard key={v.id} video={v} />)}</Grid>
        </Section>
      )}
    </>
  );
}

function HistoryView() {
  const history = useUser((s) => s.history);
  const clearHistory = useUser((s) => s.clearHistory);
  const { tracks, videos } = useLibrary();
  const playList = usePlayer((s) => s.playList);
  const groups = useMemo(() => {
    const g: { day: string; items: typeof history }[] = [];
    for (const h of history.slice(0, 300)) {
      const day = dayLabel(h.at);
      if (!g.length || g[g.length - 1].day !== day) g.push({ day, items: [] });
      g[g.length - 1].items.push(h);
    }
    return g;
  }, [history]);
  if (!history.length)
    return (
      <Empty icon={<History className="h-10 w-10" />} title="Tu historial está vacío">
        Lo que escuches y mires va a aparecer acá.
      </Empty>
    );
  return (
    <>
      <div className="mt-4 flex justify-end">
        <button
          onClick={() => confirm('¿Borrar todo el historial?') && clearHistory()}
          className="min-h-10 rounded-full border border-line px-4 text-sm hover:bg-surface-2"
        >
          Borrar historial
        </button>
      </div>
      {groups.map((g) => (
        <section key={g.day} className="mt-4">
          <h2 className="mb-1 text-sm font-semibold capitalize text-muted">{g.day}</h2>
          <ul>
            {g.items.map((h) => {
              const t = h.type === 'track' ? tracks.get(h.id) : undefined;
              const v = h.type === 'video' ? videos.get(h.id) : undefined;
              if (!t && !v) return null;
              const time = new Date(h.at).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });
              const inner = (
                <>
                  <Cover src={t ? t.cover : v!.thumb} seed={t ? t.album : v!.title} kind={v ? 'video' : 'music'} className={v ? 'h-11 w-[78px]' : 'h-11 w-11'} rounded="rounded-lg" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{t ? t.title : v!.title}</span>
                    <span className="block truncate text-xs text-muted">{t ? t.artist : `Video · ${v!.category}`}</span>
                  </span>
                  <span className="text-xs tabular-nums text-muted">{time}</span>
                </>
              );
              return (
                <li key={h.key ?? h.at + h.id} className="row-auto">
                  {t ? (
                    <button onClick={() => playList([t.id], 0, 'Historial')} className="flex min-h-14 w-full items-center gap-3 rounded-xl px-2 text-left hover:bg-surface-2">
                      {inner}
                    </button>
                  ) : (
                    <Link href={`/video/?id=${v!.id}`} className="flex min-h-14 items-center gap-3 rounded-xl px-2 hover:bg-surface-2">
                      {inner}
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </>
  );
}

function PlaylistsTab() {
  const playlists = useUser((s) => s.playlists);
  return playlists.length ? (
    <div className="mt-5">
      <Grid>{playlists.map((p) => <PlaylistCard key={p.id} playlist={p} />)}</Grid>
      <Link href="/playlists/" className="mt-4 inline-flex min-h-11 items-center text-sm font-medium text-accent-strong">Crear una playlist</Link>
    </div>
  ) : (
    <Empty title="Todavía no tenés playlists">
      <Link href="/playlists/" className="text-accent-strong">Crear la primera</Link>
    </Empty>
  );
}

function LibraryView() {
  const tab = useSearchParams().get('tab') ?? 'favoritos';
  const router = useRouter();
  return (
    <>
      <PageTitle>Biblioteca</PageTitle>
      <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">
        {TABS.map((t) => (
          <Chip key={t.id} active={tab === t.id} onClick={() => router.replace(`/biblioteca/?tab=${t.id}`)}>
            {t.label}
          </Chip>
        ))}
      </div>
      {tab === 'favoritos' && <Favorites />}
      {tab === 'playlists' && <PlaylistsTab />}
      {tab === 'historial' && <HistoryView />}
    </>
  );
}

export default function Page() {
  return (
    <LibraryGate>
      <Suspense>
        <LibraryView />
      </Suspense>
    </LibraryGate>
  );
}
