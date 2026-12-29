'use client';
import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowDown, ArrowUp, Check, Pencil, Play, Shuffle, Trash2, X } from 'lucide-react';
import { LibraryGate } from '@/components/LibraryGate';
import { CollectionHeader } from '@/components/CollectionHeader';
import { TrackList } from '@/components/TrackList';
import { Empty, GhostButton, IconButton, PrimaryButton } from '@/components/ui';
import { usePlayer } from '@/store/player';
import { useUser } from '@/store/user';
import { useUI } from '@/store/ui';
import { useTracks } from '@/lib/hooks';
import { formatTotal, shuffleArray } from '@/lib/utils';
import { Cover } from '@/components/Cover';

function PlaylistView() {
  const id = useSearchParams().get('id') ?? '';
  const playlist = useUser((s) => s.playlists.find((p) => p.id === id));
  const ready = useUser((s) => s.ready);
  const { renamePlaylist, deletePlaylist, setPlaylistTracks } = useUser.getState();
  const tracks = useTracks(playlist?.trackIds ?? []);
  const playList = usePlayer((s) => s.playList);
  const toast = useUI((s) => s.toast);
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [arrange, setArrange] = useState(false);

  if (!ready) return null;
  if (!playlist)
    return (
      <Empty title="No encontré esa playlist">
        <Link href="/playlists/" className="text-accent-strong">Ver tus playlists</Link>
      </Empty>
    );
  const ids = tracks.map((t) => t.id);
  const total = tracks.reduce((s, t) => s + t.duration, 0);
  const move = (i: number, to: number) => {
    if (to < 0 || to >= ids.length) return;
    const next = ids.slice();
    const [x] = next.splice(i, 1);
    next.splice(to, 0, x);
    setPlaylistTracks(playlist.id, next);
  };

  return (
    <>
      <CollectionHeader
        seed={playlist.name}
        eyebrow="Playlist"
        title={playlist.name}
        coverNode={<Cover src={tracks[0]?.cover} seed={playlist.name} className="h-52 w-52 shrink-0 shadow-2xl shadow-black/50 md:h-56 md:w-56" rounded="rounded-3xl" />}
        sub={`${tracks.length} canciones${total ? ` · ${formatTotal(total)}` : ''}`}
      >
        <PrimaryButton onClick={() => playList(ids, 0, playlist.name)}>
          <Play className="h-4 w-4 fill-current" /> Reproducir
        </PrimaryButton>
        <GhostButton onClick={() => playList(shuffleArray(ids), 0, playlist.name)}>
          <Shuffle className="h-4 w-4" /> Mezclar
        </GhostButton>
        <IconButton label="Cambiar el nombre" onClick={() => { setName(playlist.name); setEditing(true); }}>
          <Pencil className="h-5 w-5" />
        </IconButton>
        <IconButton
          label="Borrar playlist"
          onClick={async () => {
            if (!confirm(`¿Borrar la playlist "${playlist.name}"? Tus canciones no se borran.`)) return;
            await deletePlaylist(playlist.id);
            toast('Playlist borrada');
            router.push('/playlists/');
          }}
        >
          <Trash2 className="h-5 w-5" />
        </IconButton>
      </CollectionHeader>

      {editing && (
        <form
          className="mx-auto mt-4 flex max-w-md gap-2 md:mx-0"
          onSubmit={async (e) => {
            e.preventDefault();
            await renamePlaylist(playlist.id, name);
            setEditing(false);
          }}
        >
          <input autoFocus value={name} onChange={(e) => setName(e.target.value)} aria-label="Nuevo nombre" className="min-h-11 min-w-0 flex-1 rounded-full border border-line bg-surface-2 px-4 outline-none focus:border-accent" />
          <button type="submit" aria-label="Guardar nombre" className="flex h-11 w-11 items-center justify-center rounded-full bg-accent text-white">
            <Check className="h-5 w-5" />
          </button>
          <IconButton label="Cancelar" onClick={() => setEditing(false)}>
            <X className="h-5 w-5" />
          </IconButton>
        </form>
      )}

      {tracks.length ? (
        <>
          <div className="mt-6 flex justify-end">
            <button onClick={() => setArrange(!arrange)} className="min-h-10 rounded-full border border-line px-4 text-sm hover:bg-surface-2">
              {arrange ? 'Listo' : 'Ordenar y quitar'}
            </button>
          </div>
          <TrackList
            tracks={tracks}
            label={playlist.name}
            actions={
              arrange
                ? (t, i) => (
                    <span className="flex">
                      <IconButton label="Subir" size="sm" onClick={() => move(i, i - 1)}>
                        <ArrowUp className="h-4 w-4" />
                      </IconButton>
                      <IconButton label="Bajar" size="sm" onClick={() => move(i, i + 1)}>
                        <ArrowDown className="h-4 w-4" />
                      </IconButton>
                      <IconButton label={`Quitar ${t.title}`} size="sm" onClick={() => setPlaylistTracks(playlist.id, ids.filter((_, j) => j !== i))}>
                        <X className="h-4 w-4" />
                      </IconButton>
                    </span>
                  )
                : undefined
            }
          />
        </>
      ) : (
        <Empty title="Esta playlist está vacía">
          Buscá canciones en <Link href="/explorar/" className="text-accent-strong">Explorar</Link>, tocá los tres puntos y elegí “Agregar a una playlist”.
        </Empty>
      )}
    </>
  );
}

export default function Page() {
  return (
    <LibraryGate>
      <Suspense>
        <PlaylistView />
      </Suspense>
    </LibraryGate>
  );
}
