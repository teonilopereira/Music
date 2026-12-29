'use client';
import type { ReactNode } from 'react';
import { FolderOpen, Loader2 } from 'lucide-react';
import { useLibrary } from '@/store/library';
import { Empty } from './ui';
import { DeviceImport } from './DeviceImport';
import { deviceOnly, isNative } from '@/lib/native';

export function LibraryGate({ children }: { children: ReactNode }) {
  const status = useLibrary((s) => s.status);
  if (status === 'ready') return <>{children}</>;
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
  const native = isNative();
  return (
    <Empty icon={<FolderOpen className="h-10 w-10" />} title="Tu biblioteca está vacía">
      <p>
        {native
          ? 'Elegí canciones y videos de tu teléfono. SONORA los guarda adentro de la app, así los escuchás sin internet y sin la PC.'
          : deviceOnly()
            ? 'Elegí canciones y videos de este dispositivo. Se guardan solo acá, en este navegador: no se suben a ningún lado.'
            : 'Agregá canciones y videos de este dispositivo, o en la PC copiá tus archivos a la carpeta media/ del proyecto, corré npm run scan y recargá.'}
      </p>
      <DeviceImport className="mt-4 justify-center" />
    </Empty>
  );
}
