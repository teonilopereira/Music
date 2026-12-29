'use client';
// Controles en la pantalla bloqueada, la notificación y los auriculares.
// En el navegador usa la Media Session API; en la app de Android usa un plugin nativo
// que además mantiene la música sonando con la pantalla apagada.
import { isNative, withBase } from './native';

type Action = 'play' | 'pause' | 'previoustrack' | 'nexttrack' | 'seekbackward' | 'seekforward' | 'seekto';
type Handler = (d: { seekTime?: number | null; seekOffset?: number }) => void;

let plugin: typeof import('@capgo/capacitor-media-session').MediaSession | null = null;
async function native() {
  if (!plugin) plugin = (await import('@capgo/capacitor-media-session')).MediaSession;
  return plugin;
}

async function toDataUrl(url: string): Promise<string | null> {
  try {
    const blob = await (await fetch(url)).blob();
    return await new Promise((res) => {
      const r = new FileReader();
      r.onload = () => res(r.result as string);
      r.onerror = () => res(null);
      r.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

export async function setMetadata(m: { title: string; artist: string; album: string; cover: string | null }) {
  if (isNative()) {
    const art = m.cover ? await toDataUrl(m.cover) : null;
    (await native()).setMetadata({ title: m.title, artist: m.artist, album: m.album, artwork: art ? [{ src: art }] : [] }).catch(() => {});
    return;
  }
  if (!('mediaSession' in navigator)) return;
  const abs = (p: string) => new URL(p, location.href).href;
  navigator.mediaSession.metadata = new MediaMetadata({
    title: m.title,
    artist: m.artist,
    album: m.album,
    artwork: m.cover
      ? [{ src: abs(m.cover), sizes: '512x512', type: m.cover.endsWith('.png') ? 'image/png' : 'image/jpeg' }]
      : [{ src: abs(withBase('/icons/icon-512.png')), sizes: '512x512', type: 'image/png' }],
  });
}

export function setPlaybackState(playing: boolean) {
  if (isNative()) {
    native().then((p) => p.setPlaybackState({ playbackState: playing ? 'playing' : 'paused' })).catch(() => {});
    return;
  }
  if ('mediaSession' in navigator) navigator.mediaSession.playbackState = playing ? 'playing' : 'paused';
}

let lastPos = 0;
export function setPositionState(duration: number, position: number, playbackRate = 1) {
  if (!duration || !isFinite(duration)) return;
  if (isNative()) {
    // El plugin nativo no necesita actualizaciones constantes.
    const now = Date.now();
    if (now - lastPos < 2000) return;
    lastPos = now;
    native().then((p) => p.setPositionState({ duration, position: Math.min(position, duration), playbackRate })).catch(() => {});
    return;
  }
  if ('mediaSession' in navigator) {
    try {
      navigator.mediaSession.setPositionState({ duration, position: Math.min(position, duration), playbackRate });
    } catch {}
  }
}

export function setActionHandlers(handlers: [Action, Handler][]) {
  if (isNative()) {
    native()
      .then((p) => {
        for (const [action, h] of handlers) p.setActionHandler({ action }, (d) => h({ seekTime: d.seekTime })).catch(() => {});
      })
      .catch(() => {});
    return;
  }
  if (!('mediaSession' in navigator)) return;
  for (const [action, h] of handlers) {
    try {
      navigator.mediaSession.setActionHandler(action, (d) => h({ seekTime: d.seekTime, seekOffset: d.seekOffset }));
    } catch {}
  }
}
