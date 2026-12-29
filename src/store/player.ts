'use client';
// Estado global del reproductor de música. Un único <audio> (AudioEngine) obedece a este store.
import { create } from 'zustand';
import { shuffleArray } from '@/lib/utils';

export type Repeat = 'off' | 'all' | 'one';

type State = {
  queue: string[];
  baseQueue: string[];
  index: number;
  playing: boolean;
  shuffle: boolean;
  repeat: Repeat;
  volume: number;
  muted: boolean;
  time: number;
  duration: number;
  expanded: boolean;
  showQueue: boolean;
  label: string;
  seekTo: number | null; // pedido de salto que atiende AudioEngine
  current: () => string | null;
  playList: (ids: string[], start?: number, label?: string) => void;
  toggle: () => void;
  setPlaying: (p: boolean) => void;
  next: (auto?: boolean) => void;
  prev: () => void;
  seek: (t: number) => void;
  setVolume: (v: number) => void;
  toggleMute: () => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  addToQueue: (ids: string[]) => void;
  playNext: (ids: string[]) => void;
  removeAt: (i: number) => void;
  move: (from: number, to: number) => void;
  jumpTo: (i: number) => void;
  clearUpcoming: () => void;
  setExpanded: (e: boolean) => void;
  setShowQueue: (s: boolean) => void;
  _tick: (time: number, duration: number) => void;
};

const SAVE_KEY = 'sonora:player';

export const usePlayer = create<State>((set, get) => ({
  queue: [],
  baseQueue: [],
  index: 0,
  playing: false,
  shuffle: false,
  repeat: 'off',
  volume: 0.9,
  muted: false,
  time: 0,
  duration: 0,
  expanded: false,
  showQueue: false,
  label: '',
  seekTo: null,

  current: () => get().queue[get().index] ?? null,

  playList(ids, start = 0, label = '') {
    if (!ids.length) return;
    const first = ids[start];
    if (get().shuffle) {
      const rest = shuffleArray(ids.filter((_, i) => i !== start));
      set({ baseQueue: ids, queue: [first, ...rest], index: 0, playing: true, label, time: 0, seekTo: 0 });
    } else {
      set({ baseQueue: ids, queue: ids, index: start, playing: true, label, time: 0, seekTo: 0 });
    }
  },
  toggle() {
    if (!get().queue.length) return;
    set({ playing: !get().playing });
  },
  setPlaying(p) {
    if (get().playing !== p) set({ playing: p });
  },
  next(auto = false) {
    const { index, queue, repeat } = get();
    if (!queue.length) return;
    if (auto && repeat === 'one') return set({ seekTo: 0, playing: true });
    if (index + 1 < queue.length) return set({ index: index + 1, time: 0, seekTo: 0, playing: true });
    if (repeat === 'all') return set({ index: 0, time: 0, seekTo: 0, playing: true });
    if (auto) set({ playing: false, seekTo: 0, time: 0 });
  },
  prev() {
    const { index, time, queue, repeat } = get();
    if (!queue.length) return;
    if (time > 3 || (index === 0 && repeat !== 'all')) return set({ seekTo: 0, time: 0 });
    set({ index: index > 0 ? index - 1 : queue.length - 1, time: 0, seekTo: 0, playing: true });
  },
  seek(t) {
    set({ seekTo: Math.max(0, t), time: Math.max(0, t) });
  },
  setVolume(v) {
    set({ volume: Math.min(1, Math.max(0, v)), muted: false });
  },
  toggleMute() {
    set({ muted: !get().muted });
  },
  toggleShuffle() {
    const { shuffle, queue, index, baseQueue } = get();
    const cur = queue[index];
    if (!shuffle) {
      const rest = shuffleArray(queue.filter((_, i) => i !== index));
      set({ shuffle: true, baseQueue: queue, queue: cur ? [cur, ...rest] : rest, index: 0 });
    } else {
      const base = baseQueue.length ? baseQueue : queue;
      const extra = queue.filter((id) => !base.includes(id));
      const restored = [...base, ...extra];
      set({ shuffle: false, queue: restored, index: Math.max(0, restored.indexOf(cur)) });
    }
  },
  cycleRepeat() {
    const r = get().repeat;
    set({ repeat: r === 'off' ? 'all' : r === 'all' ? 'one' : 'off' });
  },
  addToQueue(ids) {
    const { queue } = get();
    if (!queue.length) return get().playList(ids, 0);
    set({ queue: [...queue, ...ids], baseQueue: [...get().baseQueue, ...ids] });
  },
  playNext(ids) {
    const { queue, index } = get();
    if (!queue.length) return get().playList(ids, 0);
    const q = queue.slice();
    q.splice(index + 1, 0, ...ids);
    set({ queue: q, baseQueue: [...get().baseQueue, ...ids] });
  },
  removeAt(i) {
    const { queue, index } = get();
    if (i === index) return;
    const q = queue.slice();
    const [removed] = q.splice(i, 1);
    set({ queue: q, index: i < index ? index - 1 : index, baseQueue: get().baseQueue.filter((x) => x !== removed) });
  },
  move(from, to) {
    const { queue, index } = get();
    if (to < 0 || to >= queue.length) return;
    const q = queue.slice();
    const [item] = q.splice(from, 1);
    q.splice(to, 0, item);
    const cur = queue[index];
    set({ queue: q, index: q.indexOf(cur) });
  },
  jumpTo(i) {
    set({ index: i, time: 0, seekTo: 0, playing: true });
  },
  clearUpcoming() {
    const { queue, index } = get();
    set({ queue: queue.slice(0, index + 1), baseQueue: queue.slice(0, index + 1) });
  },
  setExpanded: (expanded) => set({ expanded, showQueue: expanded ? get().showQueue : false }),
  setShowQueue: (showQueue) => set({ showQueue }),
  _tick: (time, duration) => set({ time, duration }),
}));

// Guarda la cola y la posición para retomar al recargar.
let saveTimer: ReturnType<typeof setTimeout> | null = null;
if (typeof window !== 'undefined') {
  try {
    const saved = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    if (saved?.queue?.length) {
      usePlayer.setState({
        queue: saved.queue,
        baseQueue: saved.baseQueue ?? saved.queue,
        index: Math.min(saved.index ?? 0, saved.queue.length - 1),
        shuffle: !!saved.shuffle,
        repeat: saved.repeat ?? 'off',
        time: saved.time ?? 0,
        seekTo: saved.time ?? 0,
        label: saved.label ?? '',
        volume: typeof saved.volume === 'number' ? saved.volume : 0.9,
      });
    }
  } catch {}
  usePlayer.subscribe(() => {
    if (saveTimer) return;
    saveTimer = setTimeout(() => {
      saveTimer = null;
      const { queue, baseQueue, index, shuffle, repeat, time, label, volume } = usePlayer.getState();
      try {
        localStorage.setItem(SAVE_KEY, JSON.stringify({ queue, baseQueue, index, shuffle, repeat, time, label, volume }));
      } catch {}
    }, 1500);
  });
}
