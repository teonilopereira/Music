'use client';
import { useState } from 'react';
import { ListMusic, Plus } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { LibraryGate } from '@/components/LibraryGate';
import { PlaylistCard } from '@/components/Cards';
import { Empty, Grid, PageTitle } from '@/components/ui';
import { useUser } from '@/store/user';

function Playlists() {
  const playlists = useUser((s) => s.playlists);
  const createPlaylist = useUser((s) => s.createPlaylist);
  const [name, setName] = useState('');
  const router = useRouter();
  return (
    <>
      <PageTitle sub="Tus listas se guardan en este dispositivo">Playlists</PageTitle>
      <form
        className="mt-4 flex max-w-md gap-2"
        onSubmit={async (e) => {
          e.preventDefault();
          const p = await createPlaylist(name || 'Nueva playlist');
          setName('');
          router.push(`/playlist/?id=${p.id}`);
        }}
      >
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Nombre de la playlist"
          aria-label="Nombre de la playlist nueva"
          className="min-h-11 min-w-0 flex-1 rounded-full border border-line bg-surface-2 px-4 outline-none focus:border-accent"
        />
        <button className="flex min-h-11 items-center gap-1 rounded-full bg-accent px-4 font-medium text-white">
          <Plus className="h-4 w-4" /> Crear
        </button>
      </form>
      {playlists.length ? (
        <div className="mt-6">
          <Grid>
            {playlists.map((p) => (
              <PlaylistCard key={p.id} playlist={p} />
            ))}
          </Grid>
        </div>
      ) : (
        <Empty icon={<ListMusic className="h-10 w-10" />} title="Todavía no tenés playlists">
          Creá una acá, o tocá los tres puntos de cualquier canción y elegí “Agregar a una playlist”.
        </Empty>
      )}
    </>
  );
}

export default function Page() {
  return (
    <LibraryGate>
      <Playlists />
    </LibraryGate>
  );
}
