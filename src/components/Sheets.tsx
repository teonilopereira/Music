'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Disc3, Heart, ListEnd, ListMusic, ListPlus, Plus, Trash2, User, X } from 'lucide-react';
import { removeDeviceItem } from '@/lib/device';
import { useUI } from '@/store/ui';
import { useLibrary } from '@/store/library';
import { usePlayer } from '@/store/player';
import { useUser } from '@/store/user';
import { Cover } from './Cover';
import { cx } from '@/lib/utils';

function SheetFrame({ onClose, children, title }: { onClose: () => void; children: React.ReactNode; title: string }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="fade-in fixed inset-0 z-[80] flex items-end justify-center bg-black/50 md:items-center" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="slide-up pb-safe max-h-[85vh] w-full overflow-y-auto rounded-t-3xl border border-line bg-surface-solid p-4 md:max-w-md md:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-line md:hidden" />
        {children}
      </div>
    </div>
  );
}

function Item({ icon, children, onClick }: { icon: React.ReactNode; children: React.ReactNode; onClick: () => void }) {
  return (
    <button onClick={onClick} className="flex min-h-12 w-full items-center gap-4 rounded-xl px-3 text-left hover:bg-surface-2">
      <span className="text-muted">{icon}</span>
      <span>{children}</span>
    </button>
  );
}

function TrackSheet({ trackId }: { trackId: string }) {
  const t = useLibrary((s) => s.tracks.get(trackId));
  const close = useUI((s) => s.closeSheet);
  const open = useUI((s) => s.openSheet);
  const toast = useUI((s) => s.toast);
  const fav = useUser((s) => s.favorites.has(trackId));
  const toggleFavorite = useUser((s) => s.toggleFavorite);
  const router = useRouter();
  if (!t) return null;
  return (
    <SheetFrame onClose={close} title={`Opciones de ${t.title}`}>
      <div className="mb-3 flex items-center gap-3 px-1">
        <Cover src={t.cover} seed={t.album} className="h-14 w-14" />
        <div className="min-w-0">
          <p className="truncate font-semibold">{t.title}</p>
          <p className="truncate text-sm text-muted">{t.artist} · {t.album}</p>
        </div>
      </div>
      <Item icon={<ListPlus className="h-5 w-5" />} onClick={() => { usePlayer.getState().playNext([t.id]); toast('Sonará a continuación'); close(); }}>
        Reproducir a continuación
      </Item>
      <Item icon={<ListEnd className="h-5 w-5" />} onClick={() => { usePlayer.getState().addToQueue([t.id]); toast('Agregada a la cola'); close(); }}>
        Agregar a la cola
      </Item>
      <Item icon={<ListMusic className="h-5 w-5" />} onClick={() => open({ kind: 'addToPlaylist', trackIds: [t.id] })}>
        Agregar a una playlist
      </Item>
      <Item icon={<Heart className={cx('h-5 w-5', fav && 'fill-current text-accent-strong')} />} onClick={async () => { const on = await toggleFavorite(t.id, 'track'); toast(on ? 'Guardada en favoritos' : 'Quitada de favoritos'); close(); }}>
        {fav ? 'Quitar de favoritos' : 'Agregar a favoritos'}
      </Item>
      <Item icon={<Disc3 className="h-5 w-5" />} onClick={() => { close(); usePlayer.getState().setExpanded(false); router.push(`/album/?id=${t.albumId}`); }}>
        Ir al álbum
      </Item>
      <Item icon={<User className="h-5 w-5" />} onClick={() => { close(); usePlayer.getState().setExpanded(false); router.push(`/artista/?id=${t.artistId}`); }}>
        Ir al artista
      </Item>
      {t.src.startsWith('local:') && (
        <Item
          icon={<Trash2 className="h-5 w-5" />}
          onClick={async () => {
            if (!confirm(`¿Quitar "${t.title}" de este dispositivo? Se borra la copia guardada en SONORA.`)) return;
            await removeDeviceItem(t.id);
            await useLibrary.getState().load();
            toast('Quitada de este dispositivo');
            close();
          }}
        >
          Quitar de este dispositivo
        </Item>
      )}
    </SheetFrame>
  );
}

function AddToPlaylistSheet({ trackIds }: { trackIds: string[] }) {
  const close = useUI((s) => s.closeSheet);
  const toast = useUI((s) => s.toast);
  const playlists = useUser((s) => s.playlists);
  const { addToPlaylist, createPlaylist } = useUser.getState();
  const [name, setName] = useState('');
  const n = trackIds.length;
  return (
    <SheetFrame onClose={close} title="Agregar a una playlist">
      <div className="mb-2 flex items-center justify-between px-1">
        <p className="font-semibold">Agregar a una playlist</p>
        <button aria-label="Cerrar" onClick={close} className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-surface-2">
          <X className="h-5 w-5" />
        </button>
      </div>
      <form
        className="mb-3 flex gap-2"
        onSubmit={async (e) => {
          e.preventDefault();
          const p = await createPlaylist(name || 'Nueva playlist', trackIds);
          toast(`Creaste "${p.name}"`);
          close();
        }}
      >
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Nombre de una playlist nueva"
          className="min-h-11 min-w-0 flex-1 rounded-xl border border-line bg-surface-2 px-3 outline-none focus:border-accent"
        />
        <button className="flex min-h-11 items-center gap-1 rounded-xl bg-accent px-3 text-white">
          <Plus className="h-4 w-4" /> Crear
        </button>
      </form>
      {playlists.map((p) => (
        <Item
          key={p.id}
          icon={<ListMusic className="h-5 w-5" />}
          onClick={async () => {
            const added = await addToPlaylist(p.id, trackIds);
            toast(added ? `Agregada${n > 1 ? 's' : ''} a "${p.name}"` : `Ya estaba en "${p.name}"`);
            close();
          }}
        >
          {p.name} <span className="text-xs text-muted">· {p.trackIds.length}</span>
        </Item>
      ))}
    </SheetFrame>
  );
}

export function Sheets() {
  const sheet = useUI((s) => s.sheet);
  if (!sheet) return null;
  if (sheet.kind === 'track') return <TrackSheet trackId={sheet.trackId} />;
  return <AddToPlaylistSheet trackIds={sheet.trackIds} />;
}

export function Toasts() {
  const toasts = useUI((s) => s.toasts);
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-36 z-[90] flex flex-col items-center gap-2 md:bottom-28">
      {toasts.map((t) => (
        <div key={t.id} className="fade-in rounded-full bg-lavender px-4 py-2 text-sm font-medium text-ink shadow-xl">
          {t.text}
        </div>
      ))}
    </div>
  );
}
