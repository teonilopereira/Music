'use client';
import { useRef, useState } from 'react';
import { FolderPlus, Loader2, Plus } from 'lucide-react';
import { importFiles } from '@/lib/device';
import { useLibrary } from '@/store/library';
import { useUI } from '@/store/ui';
import { isNative } from '@/lib/native';
import { cx } from '@/lib/utils';

const ACCEPT = 'audio/*,video/*,.mp3,.m4a,.aac,.flac,.ogg,.opus,.wav,.mp4,.m4v,.webm,.mkv,.mov,.vtt,.srt';

/** Botones para copiar música y videos de este dispositivo a la app. */
export function DeviceImport({ compact = false, className }: { compact?: boolean; className?: string }) {
  const files = useRef<HTMLInputElement>(null);
  const folder = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<{ done: number; total: number; name: string } | null>(null);
  const reload = useLibrary((s) => s.load);
  const toast = useUI((s) => s.toast);

  const run = async (list: FileList | null) => {
    if (!list?.length) return;
    setBusy({ done: 0, total: list.length, name: '' });
    try {
      const r = await importFiles([...list], (done, total, name) => setBusy({ done, total, name }));
      await reload();
      const parts = [];
      if (r.added) parts.push(`Agregué ${r.added} ${r.added === 1 ? 'archivo' : 'archivos'}`);
      if (r.skipped) parts.push(`${r.skipped} ya estaban`);
      if (r.failed.length) parts.push(`${r.failed.length} no se pudieron leer`);
      toast(parts.join(' · ') || 'No encontré música ni videos en lo que elegiste');
    } catch (e: any) {
      toast(e?.message?.includes('Quota') ? 'No hay más espacio para guardar archivos' : 'No pude importar los archivos');
    } finally {
      setBusy(null);
    }
  };

  if (busy)
    return (
      <div className={cx('flex min-h-11 items-center gap-3 rounded-2xl bg-surface-2 px-4 text-sm', className)} role="status">
        <Loader2 className="h-4 w-4 shrink-0 animate-spin text-accent-strong" />
        <span className="min-w-0 truncate">
          Importando {Math.min(busy.done + 1, busy.total)} de {busy.total}
          {busy.name ? ` · ${busy.name}` : ''}
        </span>
      </div>
    );

  return (
    <div className={cx('flex flex-wrap gap-2', className)}>
      <button onClick={() => files.current?.click()} className="flex min-h-11 items-center gap-2 rounded-full bg-accent px-4 font-medium text-white">
        <Plus className="h-4 w-4" /> {compact ? 'Agregar' : 'Agregar música y videos'}
      </button>
      {!isNative() && (
        <button onClick={() => folder.current?.click()} className="hidden min-h-11 items-center gap-2 rounded-full border border-line px-4 hover:bg-surface-2 md:flex">
          <FolderPlus className="h-4 w-4" /> Agregar una carpeta
        </button>
      )}
      <input ref={files} type="file" multiple accept={ACCEPT} hidden onChange={(e) => { run(e.target.files); e.target.value = ''; }} />
      <input
        ref={folder}
        type="file"
        multiple
        hidden
        {...({ webkitdirectory: '', directory: '' } as any)}
        onChange={(e) => { run(e.target.files); e.target.value = ''; }}
      />
    </div>
  );
}
