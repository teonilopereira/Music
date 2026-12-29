'use client';
import { Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Film } from 'lucide-react';
import { LibraryGate } from '@/components/LibraryGate';
import { VideoCard } from '@/components/Cards';
import { Chip, Empty, Grid, PageTitle } from '@/components/ui';
import { useLibrary } from '@/store/library';
import { useUser } from '@/store/user';

function Videos() {
  const params = useSearchParams();
  const router = useRouter();
  const cat = params.get('categoria');
  const lib = useLibrary((s) => s.lib)!;
  const favorites = useUser((s) => s.favorites);
  const categories = [...new Set(lib.videos.map((v) => v.category))];
  const list =
    cat === '__fav' ? lib.videos.filter((v) => favorites.has(v.id)) : cat ? lib.videos.filter((v) => v.category === cat) : lib.videos;
  const go = (c: string | null) => router.replace(c ? `/videos/?categoria=${encodeURIComponent(c)}` : '/videos/');
  return (
    <>
      <PageTitle sub={`${lib.videos.length} videos`}>Videos</PageTitle>
      <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">
        <Chip active={!cat} onClick={() => go(null)}>Todos</Chip>
        <Chip active={cat === '__fav'} onClick={() => go('__fav')}>Favoritos</Chip>
        {categories.map((c) => (
          <Chip key={c} active={cat === c} onClick={() => go(c)}>
            {c}
          </Chip>
        ))}
      </div>
      {list.length ? (
        <div className="mt-5">
          <Grid min={240}>
            {list.map((v) => (
              <VideoCard key={v.id} video={v} />
            ))}
          </Grid>
        </div>
      ) : (
        <Empty icon={<Film className="h-10 w-10" />} title={cat === '__fav' ? 'Todavía no marcaste videos favoritos' : 'No hay videos acá'}>
          {cat === '__fav' ? 'Abrí un video y tocá el corazón.' : <>Poné videos en <code>media/videos</code> y corré <code>npm run scan</code>.</>}
        </Empty>
      )}
    </>
  );
}

export default function Page() {
  return (
    <LibraryGate>
      <Suspense>
        <Videos />
      </Suspense>
    </LibraryGate>
  );
}
