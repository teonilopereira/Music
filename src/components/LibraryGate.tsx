'use client';
import type { ReactNode } from 'react';
import { FolderOpen, Loader2 } from 'lucide-react';
import { useLibrary } from '@/store/library';
import { Empty } from './ui';

export function LibraryGate({ children }: { children: ReactNode }) {
  const status = useLibrary((s) => s.status);
  const error = useLibrary((s) => s.error);
  if (status === 'ready') return <>{children}</>;
  if (status === 'error')
    return (
      <Empty icon={<FolderOpen className="h-10 w-10" />} title="Todavía no hay biblioteca">
        <p>{error}</p>
        <p className="mt-2">
          Poné tu música y tus videos en la carpeta <code className="rounded bg-surface-2 px-1">media/</code> y corré{' '}
          <code className="rounded bg-surface-2 px-1">npm run scan</code>. Después recargá esta página.
        </p>
      </Empty>
    );
  return (
    <div className="flex h-[50vh] items-center justify-center text-muted" role="status">
      <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Cargando tu biblioteca…
    </div>
  );
}

export function useIsEmptyLibrary() {
  const lib = useLibrary((s) => s.lib);
  return !!lib && lib.tracks.length === 0 && lib.videos.length === 0;
}

export function EmptyLibrary() {
  return (
    <Empty icon={<FolderOpen className="h-10 w-10" />} title="Tu biblioteca está vacía">
      Copiá tus canciones y videos a la carpeta <code className="rounded bg-surface-2 px-1">media/</code> del proyecto, corré{' '}
      <code className="rounded bg-surface-2 px-1">npm run scan</code> y recargá.
    </Empty>
  );
}
