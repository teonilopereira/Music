'use client';
import { useEffect, useRef, useState } from 'react';
import { Download, ImagePlus, Moon, RefreshCw, Sparkles, Sun, Trash2, Upload, Waves as WavesIcon, Check } from 'lucide-react';
import { PageTitle, Section } from '@/components/ui';
import { useUser } from '@/store/user';
import { useLibrary } from '@/store/library';
import { useUI } from '@/store/ui';
import { GRADIENTS } from '@/lib/backgrounds';
import { exportData, importData } from '@/lib/db';
import { cx } from '@/lib/utils';
import { Logo } from '@/components/Waves';
import { DeviceImport } from '@/components/DeviceImport';
import { clearDevice, deviceStats } from '@/lib/device';
import { deviceOnly, isNative } from '@/lib/native';

function formatBytes(b: number) {
  if (b < 1024 * 1024) return `${Math.round(b / 1024)} KB`;
  if (b < 1024 ** 3) return `${(b / 1024 / 1024).toFixed(1)} MB`;
  return `${(b / 1024 ** 3).toFixed(2)} GB`;
}

function DeviceSection() {
  const deviceCount = useLibrary((s) => s.deviceCount);
  const reload = useLibrary((s) => s.load);
  const toast = useUI((s) => s.toast);
  const [stats, setStats] = useState<Awaited<ReturnType<typeof deviceStats>> | null>(null);
  const [persisted, setPersisted] = useState<boolean | null>(null);
  useEffect(() => {
    deviceStats().then(setStats).catch(() => {});
    navigator.storage?.persisted?.().then(setPersisted).catch(() => {});
  }, [deviceCount]);
  return (
    <Section title={isNative() ? 'Música y videos del teléfono' : 'Archivos en este dispositivo'}>
      <Card>
        <p className="px-2 text-sm text-muted">
          Elegí canciones y videos guardados en este dispositivo. SONORA guarda una copia acá, así funcionan sin la PC y sin internet. Tu música queda solo en este dispositivo: no se sube a ningún lado.
          {isNative() && ' En Android podés elegir varios archivos a la vez desde el selector.'}
        </p>
        {stats && (stats.tracks > 0 || stats.videos > 0) && (
          <p className="mt-2 px-2 text-sm">
            {stats.tracks} canciones y {stats.videos} videos · {formatBytes(stats.bytes)}
            {stats.quota ? <span className="text-muted"> de {formatBytes(stats.quota)} disponibles para la app</span> : null}
          </p>
        )}
        {!isNative() && persisted === false && (stats?.tracks || stats?.videos) ? (
          <p className="mt-2 px-2 text-xs text-muted">
            El navegador podría borrar estos archivos si se queda sin espacio. Instalá SONORA en la pantalla de inicio para protegerlos mejor.
          </p>
        ) : null}
        <DeviceImport className="mt-3 px-1" />
        {deviceCount > 0 && (
          <button
            onClick={async () => {
              if (!confirm('¿Borrar todas las canciones y videos guardados en este dispositivo? Tus archivos originales no se tocan.')) return;
              await clearDevice();
              await reload();
              toast('Archivos borrados de la app');
            }}
            className="mx-1 mt-2 flex min-h-11 items-center gap-2 rounded-full border border-line px-4 text-sm hover:bg-surface-2"
          >
            <Trash2 className="h-4 w-4" /> Borrar los archivos guardados
          </button>
        )}
      </Card>
    </Section>
  );
}

function Toggle({ checked, onChange, label, hint, icon }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string; icon: React.ReactNode }) {
  return (
    <label className="flex min-h-14 cursor-pointer items-center gap-4 rounded-2xl px-3 hover:bg-surface-2">
      <span className="text-accent-strong">{icon}</span>
      <span className="flex-1">
        <span className="block font-medium">{label}</span>
        {hint && <span className="block text-xs text-muted">{hint}</span>}
      </span>
      <input type="checkbox" role="switch" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="relative h-7 w-12 shrink-0 rounded-full bg-line transition peer-checked:bg-accent peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-accent-strong after:absolute after:left-1 after:top-1 after:h-5 after:w-5 after:rounded-full after:bg-white after:transition peer-checked:after:translate-x-5" />
    </label>
  );
}

function Card({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cx('glass rounded-3xl border border-line p-3 md:p-4', className)}>{children}</div>;
}

export default function Perfil() {
  const settings = useUser((s) => s.settings);
  const photoUrl = useUser((s) => s.photoUrl);
  const ambients = useUser((s) => s.ambients);
  const history = useUser((s) => s.history);
  const favorites = useUser((s) => s.favorites);
  const playlists = useUser((s) => s.playlists);
  const { updateSettings, setPhoto, saveAmbient, applyAmbient, deleteAmbient, clearHistory, clearSearches, init } = useUser.getState();
  const lib = useLibrary((s) => s.lib);
  const reload = useLibrary((s) => s.load);
  const toast = useUI((s) => s.toast);
  const [ambName, setAmbName] = useState('');
  const photoInput = useRef<HTMLInputElement>(null);
  const importInput = useRef<HTMLInputElement>(null);
  const bg = settings.background;

  const doExport = async () => {
    const data = await exportData();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `sonora-mis-datos-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    toast('Copia descargada');
  };

  const doImport = async (file: File) => {
    try {
      const data = JSON.parse(await file.text());
      if (!confirm('Esto reemplaza tus favoritos, playlists, historial y ajustes de este dispositivo por los del archivo. ¿Seguir?')) return;
      await importData(data);
      await init();
      toast('Datos importados');
    } catch (e: any) {
      alert(e?.message ?? 'No pude leer el archivo.');
    }
  };

  return (
    <>
      <PageTitle sub="Todo se guarda en este dispositivo. No hay cuentas ni nube.">Perfil y ajustes</PageTitle>

      <Section title="Vos" className="mt-5">
        <Card>
          <label className="flex flex-col gap-1 px-3 py-2">
            <span className="text-sm text-muted">Cómo te saludo en Inicio</span>
            <input
              value={settings.name}
              onChange={(e) => updateSettings({ name: e.target.value })}
              placeholder="Tu nombre"
              className="min-h-11 rounded-xl border border-line bg-surface-2 px-3 outline-none focus:border-accent"
            />
          </label>
          <div className="grid grid-cols-3 gap-2 px-3 pb-2 pt-2 text-center">
            <div className="rounded-2xl bg-surface-2 p-3"><p className="text-xl font-bold">{favorites.size}</p><p className="text-xs text-muted">favoritos</p></div>
            <div className="rounded-2xl bg-surface-2 p-3"><p className="text-xl font-bold">{playlists.length}</p><p className="text-xs text-muted">playlists</p></div>
            <div className="rounded-2xl bg-surface-2 p-3"><p className="text-xl font-bold">{history.length}</p><p className="text-xs text-muted">reproducciones</p></div>
          </div>
        </Card>
      </Section>

      <DeviceSection />

      <Section title="Apariencia">
        <Card>
          <div className="grid grid-cols-2 gap-2 p-1">
            {(['dark', 'light'] as const).map((t) => (
              <button
                key={t}
                onClick={() => updateSettings({ theme: t })}
                aria-pressed={settings.theme === t}
                className={cx('flex min-h-12 items-center justify-center gap-2 rounded-2xl border', settings.theme === t ? 'border-accent bg-accent text-white' : 'border-line bg-surface-2')}
              >
                {t === 'dark' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />} {t === 'dark' ? 'Oscuro' : 'Claro'}
              </button>
            ))}
          </div>
          <p className="mt-4 px-2 text-sm font-medium">Fondo</p>
          <div className="mt-2 grid grid-cols-3 gap-2 p-1 sm:grid-cols-4 lg:grid-cols-7">
            {GRADIENTS.map((g) => {
              const active = bg.kind === 'gradient' && bg.id === g.id;
              return (
                <button
                  key={g.id}
                  onClick={() => updateSettings({ background: { kind: 'gradient', id: g.id } })}
                  aria-pressed={active}
                  aria-label={`Fondo ${g.name}`}
                  className={cx('relative flex aspect-[4/5] items-end overflow-hidden rounded-2xl border-2 p-2 text-left text-xs font-medium text-white', active ? 'border-accent-strong' : 'border-transparent')}
                  style={{ background: settings.theme === 'light' ? g.lightCss : g.css }}
                >
                  <span className={settings.theme === 'light' ? 'text-ink' : ''}>{g.name}</span>
                  {active && <Check className="absolute right-2 top-2 h-4 w-4 rounded-full bg-accent p-0.5 text-white" />}
                </button>
              );
            })}
            <button
              onClick={() => (photoUrl ? updateSettings({ background: { kind: 'photo' } }) : photoInput.current?.click())}
              aria-pressed={bg.kind === 'photo'}
              className={cx('relative flex aspect-[4/5] flex-col items-center justify-center gap-1 overflow-hidden rounded-2xl border-2 bg-surface-2 text-xs', bg.kind === 'photo' ? 'border-accent-strong' : 'border-dashed border-line')}
              style={photoUrl ? { backgroundImage: `url(${photoUrl})`, backgroundSize: 'cover', backgroundPosition: 'center' } : undefined}
            >
              {!photoUrl && <ImagePlus className="h-5 w-5 text-accent-strong" />}
              <span className={cx('rounded px-1', photoUrl && 'bg-black/60 text-white')}>Tu foto</span>
            </button>
          </div>
          <div className="flex flex-wrap gap-2 px-1 pt-2">
            <button onClick={() => photoInput.current?.click()} className="flex min-h-10 items-center gap-2 rounded-full border border-line px-4 text-sm hover:bg-surface-2">
              <ImagePlus className="h-4 w-4" /> {photoUrl ? 'Cambiar foto' : 'Elegir una foto'}
            </button>
            {photoUrl && (
              <button onClick={() => setPhoto(null)} className="flex min-h-10 items-center gap-2 rounded-full border border-line px-4 text-sm hover:bg-surface-2">
                <Trash2 className="h-4 w-4" /> Quitar foto
              </button>
            )}
            <input
              ref={photoInput}
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) setPhoto(f).then(() => toast('Fondo actualizado'));
                e.target.value = '';
              }}
            />
          </div>
        </Card>
      </Section>

      <Section title="Efectos">
        <Card>
          <Toggle
            icon={<WavesIcon className="h-5 w-5" />}
            label="Visualizador de ondas"
            hint="Ondas que siguen la música en el reproductor completo. En iPhone, apagalo si la música se corta con la pantalla bloqueada."
            checked={settings.visualizer}
            onChange={(v) => updateSettings({ visualizer: v })}
          />
          <Toggle
            icon={<Sparkles className="h-5 w-5" />}
            label="Reducir animaciones"
            hint="Apaga las ondas animadas y las transiciones."
            checked={settings.reduceMotion}
            onChange={(v) => updateSettings({ reduceMotion: v })}
          />
        </Card>
      </Section>

      <Section title="Mi ambiente">
        <Card>
          <p className="px-2 text-sm text-muted">Guardá la combinación actual de tema, fondo y efectos para volver a ella con un toque.</p>
          <form
            className="mt-3 flex gap-2 px-1"
            onSubmit={async (e) => {
              e.preventDefault();
              await saveAmbient(ambName || `Ambiente ${ambients.length + 1}`);
              setAmbName('');
              toast('Ambiente guardado');
            }}
          >
            <input
              value={ambName}
              onChange={(e) => setAmbName(e.target.value)}
              placeholder="Ej.: Noche tranquila"
              aria-label="Nombre del ambiente"
              className="min-h-11 min-w-0 flex-1 rounded-full border border-line bg-surface-2 px-4 outline-none focus:border-accent"
            />
            <button className="min-h-11 rounded-full bg-accent px-4 font-medium text-white">Guardar</button>
          </form>
          {ambients.length > 0 && (
            <ul className="mt-3">
              {ambients.map((a) => {
                const g = GRADIENTS.find((x) => a.background.kind === 'gradient' && x.id === a.background.id);
                return (
                  <li key={a.id} className="flex items-center gap-3 rounded-2xl px-2 py-1 hover:bg-surface-2">
                    <span className="h-10 w-10 shrink-0 rounded-xl border border-line" style={{ background: g ? (a.theme === 'light' ? g.lightCss : g.css) : photoUrl ? `center/cover url(${photoUrl})` : '#24183B' }} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{a.name}</span>
                      <span className="block text-xs text-muted">
                        {a.theme === 'dark' ? 'Oscuro' : 'Claro'} · {g ? g.name : 'Tu foto'}
                        {a.visualizer ? ' · ondas' : ''}
                      </span>
                    </span>
                    <button onClick={() => applyAmbient(a.id).then(() => toast(`Aplicaste "${a.name}"`))} className="min-h-10 rounded-full bg-accent/90 px-4 text-sm text-white">
                      Aplicar
                    </button>
                    <button aria-label={`Borrar ${a.name}`} onClick={() => deleteAmbient(a.id)} className="flex h-10 w-10 items-center justify-center rounded-full text-muted hover:text-text">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </Section>

      <Section title="Tus datos">
        <Card>
          <p className="px-2 text-sm text-muted">
            Favoritos, playlists e historial viven en este navegador. Para pasarlos al teléfono (o a otra PC), exportá una copia y abrila allá con “Importar”.
          </p>
          <div className="mt-3 flex flex-wrap gap-2 px-1">
            <button onClick={doExport} className="flex min-h-11 items-center gap-2 rounded-full bg-accent px-4 font-medium text-white">
              <Download className="h-4 w-4" /> Exportar copia
            </button>
            <button onClick={() => importInput.current?.click()} className="flex min-h-11 items-center gap-2 rounded-full border border-line px-4 hover:bg-surface-2">
              <Upload className="h-4 w-4" /> Importar
            </button>
            <input
              ref={importInput}
              type="file"
              accept="application/json,.json"
              hidden
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) doImport(f);
                e.target.value = '';
              }}
            />
            <button onClick={() => confirm('¿Borrar todo el historial?') && clearHistory().then(() => toast('Historial borrado'))} className="min-h-11 rounded-full border border-line px-4 text-sm hover:bg-surface-2">
              Borrar historial
            </button>
            <button onClick={() => clearSearches().then(() => toast('Búsquedas borradas'))} className="min-h-11 rounded-full border border-line px-4 text-sm hover:bg-surface-2">
              Borrar búsquedas
            </button>
          </div>
        </Card>
      </Section>

      {!deviceOnly() && (
      <Section title="Biblioteca de la PC">
        <Card>
          <p className="px-2 text-sm">
            {lib ? `${lib.tracks.length} canciones, ${lib.albums.length} álbumes, ${lib.artists.length} artistas y ${lib.videos.length} videos.` : 'Sin biblioteca cargada.'}
          </p>
          {lib && <p className="px-2 text-xs text-muted">Último escaneo: {new Date(lib.generatedAt).toLocaleString('es-AR')}</p>}
          <p className="mt-2 px-2 text-sm text-muted">
            ¿Agregaste archivos? En la PC corré <code className="rounded bg-surface-2 px-1">npm run scan</code> y después tocá este botón.
          </p>
          <button onClick={() => reload().then(() => toast('Biblioteca actualizada'))} className="mx-1 mt-3 flex min-h-11 items-center gap-2 rounded-full border border-line px-4 hover:bg-surface-2">
            <RefreshCw className="h-4 w-4" /> Volver a cargar la biblioteca
          </button>
        </Card>
      </Section>
      )}

      <Section title="Atajos de teclado" className="hidden md:block">
        <Card>
          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 px-2 text-sm">
            <dt><kbd>Espacio</kbd></dt><dd className="text-muted">Reproducir o pausar</dd>
            <dt><kbd>← →</kbd></dt><dd className="text-muted">Retroceder o adelantar 10 segundos</dd>
            <dt><kbd>Shift + ← →</kbd></dt><dd className="text-muted">Canción anterior o siguiente</dd>
            <dt><kbd>/</kbd> o <kbd>Ctrl + K</kbd></dt><dd className="text-muted">Ir al buscador</dd>
            <dt><kbd>Esc</kbd></dt><dd className="text-muted">Cerrar el reproductor completo</dd>
          </dl>
        </Card>
      </Section>

      <div className="mt-10 flex flex-col items-center gap-1 text-center text-xs text-muted">
        <Logo className="text-sm text-text" />
        <p>Música y videos · uso personal</p>
      </div>
    </>
  );
}
