'use client';
import { create } from 'zustand';

export type Toast = { id: number; text: string };
export type Sheet =
  | { kind: 'track'; trackId: string }
  | { kind: 'addToPlaylist'; trackIds: string[] }
  | null;

type State = {
  toasts: Toast[];
  toast: (text: string) => void;
  sheet: Sheet;
  openSheet: (s: Sheet) => void;
  closeSheet: () => void;
  query: string;
  setQuery: (q: string) => void;
  filter: 'all' | 'music' | 'video';
  setFilter: (f: State['filter']) => void;
};

let n = 0;
export const useUI = create<State>((set, get) => ({
  toasts: [],
  toast(text) {
    const id = ++n;
    set({ toasts: [...get().toasts, { id, text }] });
    setTimeout(() => set({ toasts: get().toasts.filter((t) => t.id !== id) }), 2600);
  },
  sheet: null,
  openSheet: (sheet) => set({ sheet }),
  closeSheet: () => set({ sheet: null }),
  query: '',
  setQuery: (query) => set({ query }),
  filter: 'all',
  setFilter: (filter) => set({ filter }),
}));

export const focusSearch = () => window.dispatchEvent(new CustomEvent('sonora:focus-search'));
