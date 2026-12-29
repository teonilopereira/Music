'use client';
// El único <audio> de la app. Escucha al store del reproductor, actualiza Media Session
// (controles en pantalla bloqueada y auriculares) y guarda el historial.
import { useEffect, useRef } from 'react';
import { usePlayer } from '@/store/player';
import { useLibrary } from '@/store/library';
import { useUser } from '@/store/user';
import { setAudioElement, resumeAudioContext } from '@/lib/audio';
import { resolveMedia } from '@/lib/device';
import { setActionHandlers, setMetadata, setPlaybackState, setPositionState } from '@/lib/mediaSession';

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

  // Cargar la canción actual (los archivos del dispositivo se resuelven a una URL local)
  useEffect(() => {
    const a = ref.current;
    if (!a || !track || loadedId.current === track.id) return;
    loadedId.current = track.id;
    recorded.current = null;
    played.current = { last: 0, total: 0 };
    resolveMedia(track.src)
      .then((url) => {
        if (loadedId.current !== track.id) return;
        a.src = url;
        a.load();
        const st = usePlayer.getState();
        if (st.seekTo) {
          const t = st.seekTo;
          a.addEventListener('loadedmetadata', () => (a.currentTime = t), { once: true });
        }
        usePlayer.setState({ seekTo: null });
        if (usePlayer.getState().playing) a.play().catch(() => usePlayer.getState().setPlaying(false));
      })
      .catch((e) => {
        console.warn('No se pudo abrir', track.src, e);
        usePlayer.getState().setPlaying(false);
      });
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

  // Controles del sistema (pantalla bloqueada, notificación, auriculares)
  useEffect(() => {
    if (track) setMetadata({ title: track.title, artist: track.artist, album: track.album, cover: track.cover });
  }, [track]);

  useEffect(() => {
    const p = usePlayer.getState;
    setActionHandlers([
      ['play', () => p().setPlaying(true)],
      ['pause', () => p().setPlaying(false)],
      ['previoustrack', () => p().prev()],
      ['nexttrack', () => p().next()],
      ['seekbackward', (d) => p().seek(p().time - (d.seekOffset ?? 10))],
      ['seekforward', (d) => p().seek(p().time + (d.seekOffset ?? 10))],
      ['seekto', (d) => d.seekTime != null && p().seek(d.seekTime)],
    ]);
  }, []);

  useEffect(() => {
    if (track) setPlaybackState(playing);
  }, [playing, track]);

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
        setPositionState(a.duration, a.currentTime, a.playbackRate);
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
