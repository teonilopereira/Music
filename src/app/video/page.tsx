'use client';
import { Suspense, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowLeft, Captions, Gauge, Heart, Maximize, PictureInPicture2 } from 'lucide-react';
import { LibraryGate } from '@/components/LibraryGate';
import { VideoCard } from '@/components/Cards';
import { Empty, Grid, Section } from '@/components/ui';
import { useLibrary } from '@/store/library';
import { usePlayer } from '@/store/player';
import { useUser } from '@/store/user';
import { cx, formatTime } from '@/lib/utils';

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];

function VideoView() {
  const id = useSearchParams().get('id') ?? '';
  const video = useLibrary((s) => s.videos.get(id));
  const lib = useLibrary((s) => s.lib)!;
  const fav = useUser((s) => s.favorites.has(id));
  const toggleFavorite = useUser((s) => s.toggleFavorite);
  const ref = useRef<HTMLVideoElement>(null);
  const recorded = useRef<string | null>(null);
  const [speed, setSpeed] = useState(1);
  const [subs, setSubs] = useState<number>(-1);

  useEffect(() => {
    setSpeed(1);
    setSubs(video?.subtitles.length ? 0 : -1);
  }, [video]);

  useEffect(() => {
    if (ref.current) ref.current.playbackRate = speed;
  }, [speed]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const apply = () => {
      for (let i = 0; i < el.textTracks.length; i++) el.textTracks[i].mode = i === subs ? 'showing' : 'disabled';
    };
    apply();
    el.textTracks.addEventListener?.('addtrack', apply);
    return () => el.textTracks.removeEventListener?.('addtrack', apply);
  }, [subs, video]);

  if (!video)
    return (
      <Empty title="No encontré ese video">
        <Link href="/videos/" className="text-accent-strong">Volver a Videos</Link>
      </Empty>
    );

  const more = lib.videos.filter((v) => v.id !== video.id).sort((a, b) => Number(b.category === video.category) - Number(a.category === video.category));

  const fullscreen = () => {
    const el = ref.current as any;
    if (!el) return;
    if (el.requestFullscreen) el.requestFullscreen().catch(() => {});
    else if (el.webkitEnterFullscreen) el.webkitEnterFullscreen(); // iPhone
  };
  const pip = () => {
    const el = ref.current as any;
    if (document.pictureInPictureElement) document.exitPictureInPicture();
    else el?.requestPictureInPicture?.().catch(() => {});
  };

  return (
    <>
      <Link href="/videos/" className="mt-2 inline-flex min-h-11 items-center gap-1 text-sm text-muted hover:text-text">
        <ArrowLeft className="h-4 w-4" /> Videos
      </Link>
      <div className="-mx-4 overflow-hidden bg-black md:mx-0 md:rounded-3xl md:border md:border-line">
        <video
          key={video.id}
          ref={ref}
          src={video.src}
          poster={video.thumb ?? undefined}
          controls
          playsInline
          preload="metadata"
          className="aspect-video max-h-[75vh] w-full bg-black"
          onPlay={() => {
            usePlayer.getState().setPlaying(false); // pausa la música
            if (recorded.current !== video.id) {
              recorded.current = video.id;
              useUser.getState().recordPlay(video.id, 'video');
            }
          }}
          onRateChange={(e) => setSpeed(e.currentTarget.playbackRate)}
        >
          {video.subtitles.map((s, i) => (
            <track key={s.src} kind="subtitles" src={s.src} srcLang={s.lang} label={s.label} default={i === 0} />
          ))}
        </video>
      </div>
      <div className="mt-4 flex flex-wrap items-start gap-3">
        <div className="w-full min-w-0 md:w-auto md:flex-1">
          <h1 className="text-xl font-bold md:text-2xl">{video.title}</h1>
          <p className="text-sm text-muted">
            {video.category} · {formatTime(video.duration)}
          </p>
        </div>
        <button
          onClick={() => toggleFavorite(video.id, 'video')}
          aria-pressed={fav}
          className={cx('flex min-h-11 items-center gap-2 rounded-full border border-line px-4', fav ? 'bg-accent text-white' : 'bg-surface-2')}
        >
          <Heart className={cx('h-4 w-4', fav && 'fill-current')} /> {fav ? 'En favoritos' : 'Favorito'}
        </button>
        <button onClick={fullscreen} className="flex min-h-11 items-center gap-2 rounded-full border border-line bg-surface-2 px-4">
          <Maximize className="h-4 w-4" /> Pantalla completa
        </button>
        <button onClick={pip} className="hidden min-h-11 items-center gap-2 rounded-full border border-line bg-surface-2 px-4 sm:flex" aria-label="Imagen en imagen">
          <PictureInPicture2 className="h-4 w-4" />
        </button>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="flex items-center gap-1 text-sm text-muted">
          <Gauge className="h-4 w-4" /> Velocidad
        </span>
        {SPEEDS.map((s) => (
          <button
            key={s}
            onClick={() => setSpeed(s)}
            aria-pressed={speed === s}
            className={cx('min-h-9 rounded-full px-3 text-sm', speed === s ? 'bg-accent text-white' : 'bg-surface-2 hover:bg-surface')}
          >
            {s}x
          </button>
        ))}
      </div>
      {video.subtitles.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="flex items-center gap-1 text-sm text-muted">
            <Captions className="h-4 w-4" /> Subtítulos
          </span>
          <button onClick={() => setSubs(-1)} aria-pressed={subs === -1} className={cx('min-h-9 rounded-full px-3 text-sm', subs === -1 ? 'bg-accent text-white' : 'bg-surface-2')}>
            No
          </button>
          {video.subtitles.map((s, i) => (
            <button key={s.src} onClick={() => setSubs(i)} aria-pressed={subs === i} className={cx('min-h-9 rounded-full px-3 text-sm', subs === i ? 'bg-accent text-white' : 'bg-surface-2')}>
              {s.label}
            </button>
          ))}
        </div>
      )}
      {more.length > 0 && (
        <Section title="Más videos">
          <Grid min={220}>
            {more.slice(0, 12).map((v) => (
              <VideoCard key={v.id} video={v} />
            ))}
          </Grid>
        </Section>
      )}
    </>
  );
}

export default function Page() {
  return (
    <LibraryGate>
      <Suspense>
        <VideoView />
      </Suspense>
    </LibraryGate>
  );
}
