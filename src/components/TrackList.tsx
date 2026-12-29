'use client';
import { Heart, MoreVertical, Play } from 'lucide-react';
import type { ReactNode } from 'react';
import { Cover } from './Cover';
import { EqBars } from './Waves';
import { usePlayer } from '@/store/player';
import { useUser } from '@/store/user';
import { useUI } from '@/store/ui';
import { cx, formatTime } from '@/lib/utils';
import type { Track } from '@/lib/types';

export function TrackList({
  tracks,
  label = '',
  numbered = false,
  showCover = true,
  showAlbum = true,
  actions,
}: {
  tracks: Track[];
  label?: string;
  numbered?: boolean;
  showCover?: boolean;
  showAlbum?: boolean;
  actions?: (t: Track, i: number) => ReactNode;
}) {
  const currentId = usePlayer((s) => s.queue[s.index]);
  const playing = usePlayer((s) => s.playing);
  const playList = usePlayer((s) => s.playList);
  const toggle = usePlayer((s) => s.toggle);
  const favorites = useUser((s) => s.favorites);
  const toggleFavorite = useUser((s) => s.toggleFavorite);
  const openSheet = useUI((s) => s.openSheet);
  const ids = tracks.map((t) => t.id);

  return (
    <ul className="flex flex-col">
      {tracks.map((t, i) => {
        const active = t.id === currentId;
        const fav = favorites.has(t.id);
        return (
          <li
            key={t.id + i}
            className={cx('row-auto group flex items-center gap-3 rounded-xl px-2 py-1.5 transition-colors hover:bg-surface-2', active && 'bg-surface-2')}
          >
            <button
              className="flex min-h-12 min-w-0 flex-1 items-center gap-3 text-left"
              onClick={() => (active ? toggle() : playList(ids, i, label))}
              aria-label={`${active && playing ? 'Pausar' : 'Reproducir'} ${t.title}, de ${t.artist}`}
            >
              {numbered && (
                <span className="w-6 shrink-0 text-center text-sm tabular-nums text-muted">
                  {active ? <EqBars playing={playing} /> : t.trackNo ?? i + 1}
                </span>
              )}
              {showCover && (
                <span className="relative shrink-0">
                  <Cover src={t.cover} seed={t.album} className="h-12 w-12" rounded="rounded-lg" />
                  {!numbered && (
                    <span className={cx('absolute inset-0 flex items-center justify-center rounded-lg bg-black/45 text-white', active ? 'flex' : 'hidden group-hover:flex')}>
                      {active ? <EqBars playing={playing} /> : <Play className="h-4 w-4 fill-current" />}
                    </span>
                  )}
                </span>
              )}
              <span className="min-w-0 flex-1">
                <span className={cx('block truncate text-[15px]', active ? 'font-semibold text-accent-strong' : 'font-medium')}>{t.title}</span>
                <span className="block truncate text-xs text-muted">
                  {t.artist}
                  {showAlbum && ` · ${t.album}`}
                </span>
              </span>
            </button>
            <span className="hidden w-12 text-right text-xs tabular-nums text-muted sm:block">{formatTime(t.duration)}</span>
            {actions ? (
              actions(t, i)
            ) : (
              <button
                aria-label={fav ? `Quitar ${t.title} de favoritos` : `Agregar ${t.title} a favoritos`}
                aria-pressed={fav}
                onClick={() => toggleFavorite(t.id, 'track')}
                className={cx('hidden h-10 w-10 items-center justify-center rounded-full hover:bg-surface-2 sm:flex', fav ? 'text-accent-strong' : 'text-muted')}
              >
                <Heart className={cx('h-[18px] w-[18px]', fav && 'fill-current')} />
              </button>
            )}
            <button
              aria-label={`Más opciones para ${t.title}`}
              onClick={() => openSheet({ kind: 'track', trackId: t.id })}
              className="flex h-11 w-9 shrink-0 items-center justify-center rounded-full text-muted hover:bg-surface-2 hover:text-text"
            >
              <MoreVertical className="h-5 w-5" />
            </button>
          </li>
        );
      })}
    </ul>
  );
}
