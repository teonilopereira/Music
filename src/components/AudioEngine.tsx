'use client';
// El único <audio> de la app. Escucha al store del reproductor, actualiza Media Session
// (controles en pantalla bloqueada y auriculares) y guarda el historial.
import { useEffect, useRef } from 'react';
import { usePlayer } from '@/store/player';
import { useLibrary } from '@/store/library';
import { useUser } from '@/store/user';
import { setAudioElement, resumeAudioContext } from '@/lib/audio';

export function AudioEngine() {
  const ref = useRef<HTMLAudioElement>(null);
  const loadedId = useRef<string | null>(null);
  const recorded = useRef<string | null>(null);
  const played = useRef({ last: 0, total: 0 });

  const currentId = usePlayer((s) => s.queue[s.index] ?? null);
  const playing = usePlayer((s) => s.playing);
  const volume = usePlayer((s) => s.volume);
  const muted = usePlayer((s) => s.muted);
  const seekTo = usePlayer((s) => s.seekTo);
  const track = useLibrary((s) => (currentId ? s.tracks.get(currentId) : undefined));

  useEffect(() => {
    setAudioElement(ref.current);
    return () => setAudioElement(null);
  }, []);

  // Cargar la canción actual
  useEffect(() => {
    const a = ref.current;
    if (!a || !track) return;
    if (loadedId.current !== track.id) {
      loadedId.current = track.id;
      recorded.current = null;
      played.current = { last: 0, total: 0 };
      a.src = track.src;
      a.load();
      const st = usePlayer.getState();
      if (st.seekTo) {
        const t = st.seekTo;
        a.addEventListener('loadedmetadata', () => (a.currentTime = t), { once: true });
      }
      usePlayer.setState({ seekTo: null });
      if (usePlayer.getState().playing) a.play().catch(() => usePlayer.getState().setPlaying(false));
    }
  }, [track]);

  // Play / pausa
  useEffect(() => {
    const a = ref.current;
    if (!a || !a.src) return;
    if (playing && a.paused) {
      resumeAudioContext();
      a.play().catch(() => usePlayer.getState().setPlaying(false));
    } else if (!playing && !a.paused) a.pause();
  }, [playing, track]);

  // Saltos
  useEffect(() => {
    const a = ref.current;
    if (!a || seekTo === null || loadedId.current !== currentId) return;
    if (a.readyState >= 1) a.currentTime = seekTo;
    else a.addEventListener('loadedmetadata', () => (a.currentTime = seekTo), { once: true });
    usePlayer.setState({ seekTo: null });
    // Repetir una canción (o una cola de un solo tema): el audio terminó y hay que volver a darle play.
    if (usePlayer.getState().playing && a.paused) a.play().catch(() => usePlayer.getState().setPlaying(false));
  }, [seekTo, currentId]);

  useEffect(() => {
    if (ref.current) {
      ref.current.volume = volume;
      ref.current.muted = muted;
    }
  }, [volume, muted]);

  // Media Session
  useEffect(() => {
    if (!('mediaSession' in navigator) || !track) return;
    const abs = (p: string) => new URL(p, location.href).href;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: track.title,
      artist: track.artist,
      album: track.album,
      artwork: track.cover
        ? [{ src: abs(track.cover), sizes: '512x512', type: track.cover.endsWith('.png') ? 'image/png' : 'image/jpeg' }]
        : [{ src: abs('/icons/icon-512.png'), sizes: '512x512', type: 'image/png' }],
    });
  }, [track]);

  useEffect(() => {
    if (!('mediaSession' in navigator)) return;
    const ms = navigator.mediaSession;
    const p = usePlayer.getState;
    const handlers: [MediaSessionAction, MediaSessionActionHandler][] = [
      ['play', () => p().setPlaying(true)],
      ['pause', () => p().setPlaying(false)],
      ['previoustrack', () => p().prev()],
      ['nexttrack', () => p().next()],
      ['seekbackward', (d) => p().seek(p().time - (d.seekOffset ?? 10))],
      ['seekforward', (d) => p().seek(p().time + (d.seekOffset ?? 10))],
      ['seekto', (d) => d.seekTime !== undefined && p().seek(d.seekTime)],
    ];
    for (const [action, h] of handlers) {
      try {
        ms.setActionHandler(action, h);
      } catch {}
    }
  }, []);

  useEffect(() => {
    if ('mediaSession' in navigator) navigator.mediaSession.playbackState = playing ? 'playing' : 'paused';
  }, [playing]);

  return (
    <audio
      ref={ref}
      preload="metadata"
      onTimeUpdate={(e) => {
        const a = e.currentTarget;
        usePlayer.getState()._tick(a.currentTime, a.duration || track?.duration || 0);
        // Cuenta como escuchada después de 5 segundos reales de reproducción.
        const delta = a.currentTime - played.current.last;
        played.current.last = a.currentTime;
        if (!a.paused && delta > 0 && delta < 1.5) played.current.total += delta;
        if (track && recorded.current !== track.id && played.current.total > 5) {
          recorded.current = track.id;
          useUser.getState().recordPlay(track.id, 'track');
        }
        if ('mediaSession' in navigator && a.duration && isFinite(a.duration)) {
          try {
            navigator.mediaSession.setPositionState({ duration: a.duration, position: Math.min(a.currentTime, a.duration), playbackRate: a.playbackRate });
          } catch {}
        }
      }}
      onLoadedMetadata={(e) => usePlayer.getState()._tick(e.currentTarget.currentTime, e.currentTarget.duration)}
      onPlay={() => usePlayer.getState().setPlaying(true)}
      onPause={(e) => {
        if (!e.currentTarget.ended) usePlayer.getState().setPlaying(false);
      }}
      onEnded={() => usePlayer.getState().next(true)}
      onError={() => {
        if (track) console.warn('No se pudo reproducir', track.src);
      }}
    />
  );
}
