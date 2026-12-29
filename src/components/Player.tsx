'use client';
import { useEffect, useState } from 'react';
import {
  ChevronDown, Heart, ListMusic, MoreHorizontal, Pause, Play, Repeat, Repeat1, Shuffle, SkipBack, SkipForward,
  Trash2, Volume1, Volume2, VolumeX, ArrowUp, ArrowDown, X,
} from 'lucide-react';
import { usePlayer } from '@/store/player';
import { useLibrary } from '@/store/library';
import { useUser } from '@/store/user';
import { useUI } from '@/store/ui';
import { Cover } from './Cover';
import { IconButton } from './ui';
import { Visualizer } from './Visualizer';
import { EqBars } from './Waves';
import { cx, formatTime } from '@/lib/utils';

function useCurrentTrack() {
  const id = usePlayer((s) => s.queue[s.index]);
  return useLibrary((s) => (id ? s.tracks.get(id) : undefined));
}

function Progress({ compact }: { compact?: boolean }) {
  const time = usePlayer((s) => s.time);
  const duration = usePlayer((s) => s.duration);
  const seek = usePlayer((s) => s.seek);
  const [drag, setDrag] = useState<number | null>(null);
  const value = drag ?? time;
  const pct = duration ? (value / duration) * 100 : 0;
  return (
    <div className={cx('flex w-full items-center gap-2 text-[11px] tabular-nums text-muted', compact && 'gap-3')}>
      <span className="w-10 text-right">{formatTime(value)}</span>
      <input
        type="range"
        className="range flex-1"
        aria-label="Posición de la canción"
        min={0}
        max={duration || 0}
        step={0.5}
        value={value}
        style={{ ['--pct' as any]: `${pct}%` }}
        onChange={(e) => setDrag(Number(e.target.value))}
        onPointerUp={() => {
          if (drag !== null) seek(drag);
          setDrag(null);
        }}
        onKeyUp={() => {
          if (drag !== null) seek(drag);
          setDrag(null);
        }}
      />
      <span className="w-10">{formatTime(duration)}</span>
    </div>
  );
}

function Volume({ className }: { className?: string }) {
  const volume = usePlayer((s) => s.volume);
  const muted = usePlayer((s) => s.muted);
  const { setVolume, toggleMute } = usePlayer.getState();
  const v = muted ? 0 : volume;
  const Icon = v === 0 ? VolumeX : v < 0.5 ? Volume1 : Volume2;
  return (
    <div className={cx('flex items-center gap-1', className)}>
      <IconButton label={muted ? 'Activar sonido' : 'Silenciar'} onClick={toggleMute} size="sm">
        <Icon className="h-5 w-5" />
      </IconButton>
      <input
        type="range"
        className="range w-24"
        aria-label="Volumen"
        min={0}
        max={1}
        step={0.01}
        value={v}
        style={{ ['--pct' as any]: `${v * 100}%` }}
        onChange={(e) => setVolume(Number(e.target.value))}
      />
    </div>
  );
}

function Controls({ big }: { big?: boolean }) {
  const playing = usePlayer((s) => s.playing);
  const shuffle = usePlayer((s) => s.shuffle);
  const repeat = usePlayer((s) => s.repeat);
  const { toggle, next, prev, toggleShuffle, cycleRepeat } = usePlayer.getState();
  const RepeatIcon = repeat === 'one' ? Repeat1 : Repeat;
  const s = big ? 'h-6 w-6' : 'h-5 w-5';
  return (
    <div className={cx('flex items-center justify-center', big ? 'gap-4' : 'gap-1')}>
      <IconButton label={shuffle ? 'Desactivar aleatorio' : 'Activar aleatorio'} onClick={toggleShuffle} active={shuffle} size={big ? 'md' : 'sm'}>
        <Shuffle className={s} />
      </IconButton>
      <IconButton label="Anterior" onClick={prev} size={big ? 'md' : 'sm'}>
        <SkipBack className={cx(s, 'fill-current')} />
      </IconButton>
      <button
        aria-label={playing ? 'Pausar' : 'Reproducir'}
        onClick={toggle}
        className={cx(
          'flex items-center justify-center rounded-full bg-text text-bg transition hover:scale-105 active:scale-95',
          big ? 'h-16 w-16' : 'h-10 w-10'
        )}
      >
        {playing ? <Pause className={cx(big ? 'h-7 w-7' : 'h-5 w-5', 'fill-current')} /> : <Play className={cx(big ? 'h-7 w-7' : 'h-5 w-5', 'translate-x-[1px] fill-current')} />}
      </button>
      <IconButton label="Siguiente" onClick={() => next()} size={big ? 'md' : 'sm'}>
        <SkipForward className={cx(s, 'fill-current')} />
      </IconButton>
      <IconButton
        label={repeat === 'off' ? 'Repetir todo' : repeat === 'all' ? 'Repetir una' : 'No repetir'}
        onClick={cycleRepeat}
        active={repeat !== 'off'}
        size={big ? 'md' : 'sm'}
      >
        <RepeatIcon className={s} />
      </IconButton>
    </div>
  );
}

function FavButton({ id }: { id: string }) {
  const fav = useUser((s) => s.favorites.has(id));
  const toggleFavorite = useUser((s) => s.toggleFavorite);
  return (
    <IconButton label={fav ? 'Quitar de favoritos' : 'Agregar a favoritos'} onClick={() => toggleFavorite(id, 'track')} active={fav}>
      <Heart className={cx('h-5 w-5', fav && 'fill-current')} />
    </IconButton>
  );
}

/** Barra del reproductor: compacta en el teléfono, completa en la PC. */
export function MiniPlayer() {
  const track = useCurrentTrack();
  const playing = usePlayer((s) => s.playing);
  const time = usePlayer((s) => s.time);
  const duration = usePlayer((s) => s.duration);
  const { toggle, setExpanded, next } = usePlayer.getState();
  const showQueue = usePlayer((s) => s.showQueue);
  if (!track) return null;
  const pct = duration ? (time / duration) * 100 : 0;
  return (
    <div className="fixed inset-x-2 bottom-[calc(64px+env(safe-area-inset-bottom))] z-40 md:inset-x-0 md:bottom-0">
      {/* Teléfono */}
      <div className="bar relative overflow-hidden rounded-2xl border border-line shadow-2xl shadow-black/40 md:hidden">
        <div className="flex items-center gap-3 p-2">
          <button className="flex min-w-0 flex-1 items-center gap-3 text-left" onClick={() => setExpanded(true)} aria-label="Abrir el reproductor completo">
            <Cover src={track.cover} seed={track.album} className="h-11 w-11" rounded="rounded-lg" />
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold">{track.title}</span>
              <span className="block truncate text-xs text-muted">{track.artist}</span>
            </span>
          </button>
          <FavButton id={track.id} />
          <IconButton label={playing ? 'Pausar' : 'Reproducir'} onClick={toggle}>
            {playing ? <Pause className="h-6 w-6 fill-current" /> : <Play className="h-6 w-6 fill-current" />}
          </IconButton>
          <IconButton label="Siguiente" onClick={() => next()} size="sm" className="hidden min-[380px]:inline-flex">
            <SkipForward className="h-5 w-5 fill-current" />
          </IconButton>
        </div>
        <div className="absolute inset-x-3 bottom-0 h-[2px] rounded bg-line">
          <div className="h-full rounded bg-accent-strong" style={{ width: `${pct}%` }} />
        </div>
      </div>
      {/* PC */}
      <div className="bar hidden h-[88px] grid-cols-[1fr_minmax(320px,2fr)_1fr] items-center gap-4 border-t border-line px-4 md:grid">
        <div className="flex min-w-0 items-center gap-3">
          <button onClick={() => setExpanded(true)} aria-label="Abrir el reproductor completo" className="shrink-0">
            <Cover src={track.cover} seed={track.album} className="h-14 w-14 shadow-lg" rounded="rounded-lg" />
          </button>
          <div className="min-w-0">
            <button onClick={() => setExpanded(true)} className="block max-w-full truncate text-left text-sm font-semibold hover:underline">
              {track.title}
            </button>
            <p className="truncate text-xs text-muted">{track.artist}</p>
          </div>
          <FavButton id={track.id} />
        </div>
        <div className="flex flex-col items-center gap-0.5">
          <Controls />
          <Progress />
        </div>
        <div className="flex items-center justify-end gap-1">
          <IconButton label="Cola de reproducción" active={showQueue} onClick={() => { setExpanded(true); usePlayer.getState().setShowQueue(true); }} size="sm">
            <ListMusic className="h-5 w-5" />
          </IconButton>
          <Volume />
        </div>
      </div>
    </div>
  );
}

function Queue() {
  const queue = usePlayer((s) => s.queue);
  const index = usePlayer((s) => s.index);
  const playing = usePlayer((s) => s.playing);
  const tracks = useLibrary((s) => s.tracks);
  const { jumpTo, removeAt, move, clearUpcoming } = usePlayer.getState();
  const upcoming = queue.length - index - 1;
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="font-semibold">Cola de reproducción</h3>
        {upcoming > 0 && (
          <button onClick={clearUpcoming} className="min-h-9 rounded-full px-3 text-sm text-muted hover:bg-surface-2 hover:text-text">
            Vaciar siguientes
          </button>
        )}
      </div>
      <ul className="no-scrollbar min-h-0 flex-1 overflow-y-auto">
        {queue.map((id, i) => {
          const t = tracks.get(id);
          if (!t) return null;
          const cur = i === index;
          return (
            <li key={id + i} className={cx('row-auto flex items-center gap-2 rounded-xl px-1 py-1', cur ? 'bg-surface-2' : i < index && 'opacity-50')}>
              <button className="flex min-h-11 min-w-0 flex-1 items-center gap-3 text-left" onClick={() => jumpTo(i)}>
                <Cover src={t.cover} seed={t.album} className="h-10 w-10" rounded="rounded-md" />
                <span className="min-w-0">
                  <span className={cx('block truncate text-sm', cur && 'font-semibold text-accent-strong')}>{t.title}</span>
                  <span className="block truncate text-xs text-muted">{t.artist}</span>
                </span>
                {cur && <EqBars playing={playing} className="ml-auto mr-2" />}
              </button>
              {!cur && (
                <>
                  <IconButton label="Subir" size="sm" onClick={() => move(i, i - 1)} className="text-muted">
                    <ArrowUp className="h-4 w-4" />
                  </IconButton>
                  <IconButton label="Bajar" size="sm" onClick={() => move(i, i + 1)} className="text-muted">
                    <ArrowDown className="h-4 w-4" />
                  </IconButton>
                  <IconButton label="Quitar de la cola" size="sm" onClick={() => removeAt(i)} className="text-muted">
                    <Trash2 className="h-4 w-4" />
                  </IconButton>
                </>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function FullPlayer() {
  const expanded = usePlayer((s) => s.expanded);
  const showQueue = usePlayer((s) => s.showQueue);
  const label = usePlayer((s) => s.label);
  const track = useCurrentTrack();
  const visualizer = useUser((s) => s.settings.visualizer);
  const reduceMotion = useUser((s) => s.settings.reduceMotion);
  const openSheet = useUI((s) => s.openSheet);
  const { setExpanded, setShowQueue } = usePlayer.getState();

  useEffect(() => {
    if (!expanded) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !useUI.getState().sheet && setExpanded(false);
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [expanded, setExpanded]);

  if (!expanded || !track) return null;
  return (
    <div role="dialog" aria-modal="true" aria-label="Reproductor" className="slide-up fixed inset-0 z-[60] overflow-hidden bg-bg">
      <div aria-hidden className="absolute inset-0 scale-125 opacity-50 blur-3xl">
        <Cover src={track.cover} seed={track.album} className="h-full w-full" rounded="" />
      </div>
      <div aria-hidden className="absolute inset-0 bg-gradient-to-b from-black/20 via-[var(--bg)]/70 to-[var(--bg)]" />

      <div className="pt-safe pb-safe relative mx-auto flex h-full max-w-6xl flex-col px-5">
        <div className="flex items-center justify-between py-2">
          <IconButton label="Cerrar reproductor" onClick={() => setExpanded(false)}>
            <ChevronDown className="h-7 w-7" />
          </IconButton>
          <div className="min-w-0 text-center">
            <p className="text-[11px] uppercase tracking-widest text-muted">Reproduciendo</p>
            <p className="truncate text-sm font-medium">{label || track.album}</p>
          </div>
          <IconButton label="Más opciones" onClick={() => openSheet({ kind: 'track', trackId: track.id })}>
            <MoreHorizontal className="h-6 w-6" />
          </IconButton>
        </div>

        <div className="flex min-h-0 flex-1 gap-10 md:items-center">
          <div className={cx('flex min-h-0 flex-1 flex-col justify-center', showQueue && 'hidden md:flex')}>
            <div className="relative mx-auto aspect-square w-full max-w-[min(78vw,46vh)] md:max-w-[min(420px,50vh)]">
              <Cover src={track.cover} seed={track.album} className="h-full w-full shadow-2xl shadow-black/50" rounded="rounded-3xl" />
            </div>
            {visualizer && !reduceMotion ? <Visualizer className="mx-auto mt-4 h-16 w-full max-w-xl" /> : <div className="h-6" />}
            <div className="mx-auto mt-2 flex w-full max-w-xl items-center gap-2">
              <div className="min-w-0 flex-1">
                <h2 className="truncate text-2xl font-bold">{track.title}</h2>
                <p className="truncate text-muted">{track.artist}</p>
              </div>
              <FavButton id={track.id} />
            </div>
            <div className="mx-auto mt-3 w-full max-w-xl">
              <Progress compact />
            </div>
            <div className="mx-auto mt-2 w-full max-w-xl">
              <Controls big />
            </div>
            <div className="mx-auto mt-4 flex w-full max-w-xl items-center justify-between">
              <Volume className="hidden sm:flex" />
              <span className="sm:hidden" />
              <IconButton label="Cola de reproducción" active={showQueue} onClick={() => setShowQueue(!showQueue)}>
                <ListMusic className="h-5 w-5" />
              </IconButton>
            </div>
          </div>
          {showQueue && (
            <div className="glass mb-4 flex min-h-0 flex-1 flex-col rounded-3xl border border-line p-4 md:mb-0 md:h-[70vh] md:max-w-md">
              <div className="mb-1 flex justify-end md:hidden">
                <IconButton label="Cerrar cola" onClick={() => setShowQueue(false)} size="sm">
                  <X className="h-5 w-5" />
                </IconButton>
              </div>
              <Queue />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
