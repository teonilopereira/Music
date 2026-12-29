'use client';
import { Play } from 'lucide-react';
import { Cover } from './Cover';
import { usePlayer } from '@/store/player';
import type { Track } from '@/lib/types';

export function TrackTile({ track, list, index, label }: { track: Track; list: string[]; index: number; label?: string }) {
  const playList = usePlayer((s) => s.playList);
  return (
    <button
      onClick={() => playList(list, index, label)}
      className="group w-[36vw] max-w-[160px] shrink-0 snap-start text-left md:w-[150px]"
      aria-label={`Reproducir ${track.title}, de ${track.artist}`}
    >
      <span className="relative block">
        <Cover src={track.cover} seed={track.album} className="aspect-square w-full shadow-lg shadow-black/30" rounded="rounded-card" />
        <span className="absolute bottom-2 right-2 flex h-10 w-10 items-center justify-center rounded-full bg-accent text-white opacity-90 shadow-lg md:opacity-0 md:group-hover:opacity-100">
          <Play className="h-4 w-4 fill-current" />
        </span>
      </span>
      <span className="mt-2 block truncate text-sm font-medium">{track.title}</span>
      <span className="block truncate text-xs text-muted">{track.artist}</span>
    </button>
  );
}
