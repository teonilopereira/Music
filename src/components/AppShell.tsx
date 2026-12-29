'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { Compass, Film, Home, Library, ListMusic, Music, Settings2, User } from 'lucide-react';
import { useLibrary } from '@/store/library';
import { useUser } from '@/store/user';
import { usePlayer } from '@/store/player';
import { focusSearch, useUI } from '@/store/ui';
import { BASE_PATH, deviceOnly, isNative } from '@/lib/native';
import { AudioEngine } from './AudioEngine';
import { Background } from './Background';
import { FullPlayer, MiniPlayer } from './Player';
import { SearchBox } from './SearchBox';
import { Sheets, Toasts } from './Sheets';
import { Logo } from './Waves';
import { cx } from '@/lib/utils';

const MOBILE_NAV = [
  { href: '/', label: 'Inicio', icon: Home },
  { href: '/explorar', label: 'Explorar', icon: Compass },
  { href: '/biblioteca', label: 'Biblioteca', icon: Library },
  { href: '/perfil', label: 'Perfil', icon: User },
];

const DESKTOP_NAV = [
  { href: '/', label: 'Inicio', icon: Home },
  { href: '/explorar', label: 'Explorar', icon: Compass },
  { href: '/musica', label: 'Música', icon: Music },
  { href: '/videos', label: 'Videos', icon: Film },
  { href: '/playlists', label: 'Playlists', icon: ListMusic },
  { href: '/biblioteca', label: 'Biblioteca', icon: Library },
  { href: '/perfil', label: 'Perfil y ajustes', icon: Settings2 },
];

function usePath() {
  const p = usePathname() || '/';
  return p.length > 1 ? p.replace(/\/$/, '') : p;
}

function isActive(path: string, href: string) {
  if (href === '/') return path === '/';
  if (href === '/biblioteca') return path === '/biblioteca' || path === '/playlist' || path === '/playlists';
  if (href === '/explorar') return path === '/explorar' || path === '/album' || path === '/artista' || path === '/musica' || path === '/videos' || path === '/video';
  return path === href;
}

function Sidebar() {
  const path = usePath();
  const playlists = useUser((s) => s.playlists);
  return (
    <aside className="glass fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-line pb-[96px] md:flex">
      <Link href="/" className="px-5 py-5" aria-label="SONORA, inicio">
        <Logo />
      </Link>
      <nav aria-label="Secciones" className="flex flex-col gap-0.5 px-3">
        {DESKTOP_NAV.map(({ href, label, icon: Icon }) => {
          const active = href === '/explorar' ? path === '/explorar' : href === '/' ? path === '/' : path === href || (href === '/playlists' && path === '/playlist');
          return (
            <Link
              key={href}
              href={href === '/' ? '/' : href + '/'}
              aria-current={active ? 'page' : undefined}
              className={cx(
                'flex min-h-11 items-center gap-3 rounded-xl px-3 text-[15px] transition-colors',
                active ? 'bg-accent/90 font-semibold text-white' : 'text-muted hover:bg-surface-2 hover:text-text'
              )}
            >
              <Icon className="h-5 w-5" /> {label}
            </Link>
          );
        })}
      </nav>
      {playlists.length > 0 && (
        <div className="mt-6 min-h-0 flex-1 overflow-y-auto px-3">
          <p className="px-3 pb-2 text-xs font-semibold uppercase tracking-wider text-muted">Tus playlists</p>
          {playlists.map((p) => (
            <Link key={p.id} href={`/playlist/?id=${p.id}`} className="block truncate rounded-lg px-3 py-2 text-sm text-muted hover:bg-surface-2 hover:text-text">
              {p.name}
            </Link>
          ))}
        </div>
      )}
    </aside>
  );
}

function BottomNav() {
  const path = usePath();
  return (
    <nav aria-label="Secciones" className="bar pb-safe fixed inset-x-0 bottom-0 z-50 border-t border-line md:hidden">
      <ul className="grid h-16 grid-cols-4">
        {MOBILE_NAV.map(({ href, label, icon: Icon }) => {
          const active = isActive(path, href);
          return (
            <li key={href}>
              <Link
                href={href === '/' ? '/' : href + '/'}
                aria-current={active ? 'page' : undefined}
                className={cx('flex h-full flex-col items-center justify-center gap-1 text-[11px]', active ? 'text-text' : 'text-muted')}
              >
                <span className={cx('flex h-7 w-14 items-center justify-center rounded-full transition-colors', active && 'bg-accent/90 text-white')}>
                  <Icon className="h-5 w-5" />
                </span>
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function DesktopHeader() {
  return (
    <div className="sticky top-0 z-20 hidden items-center gap-4 px-8 py-4 md:flex" style={{ background: 'linear-gradient(var(--bg) 40%, transparent)' }}>
      <SearchBox navigate className="w-full max-w-xl" />
    </div>
  );
}

function useGlobalShortcuts() {
  const router = useRouter();
  const path = usePath();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      const typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
      if ((e.key === 'k' || e.key === 'K') && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        if (window.innerWidth < 768 && path !== '/explorar') {
          router.push('/explorar/');
          setTimeout(focusSearch, 250);
        } else focusSearch();
        return;
      }
      if (typing) return;
      if (e.key === '/') {
        e.preventDefault();
        if (window.innerWidth < 768 && path !== '/explorar') {
          router.push('/explorar/');
          setTimeout(focusSearch, 250);
        } else focusSearch();
        return;
      }
      if (t && (t.tagName === 'VIDEO' || t.tagName === 'BUTTON' || t.tagName === 'A')) {
        if (e.key === ' ') return;
      }
      if (path === '/video') return; // en la página de video manda el reproductor de video
      const p = usePlayer.getState();
      if (!p.queue.length) return;
      if (e.key === ' ') {
        e.preventDefault();
        p.toggle();
      } else if (e.key === 'ArrowRight' && e.shiftKey) {
        p.next();
      } else if (e.key === 'ArrowLeft' && e.shiftKey) {
        p.prev();
      } else if (e.key === 'ArrowRight') {
        p.seek(p.time + 10);
      } else if (e.key === 'ArrowLeft') {
        p.seek(p.time - 10);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [path, router]);
}

/** Botón "atrás" de Android: cierra lo que esté abierto, vuelve atrás o deja la app en segundo plano (la música sigue). */
function useAndroidBackButton() {
  useEffect(() => {
    if (!isNative()) return;
    let remove: (() => void) | undefined;
    import('@capacitor/app').then(({ App }) => {
      App.addListener('backButton', ({ canGoBack }) => {
        if (useUI.getState().sheet) return useUI.getState().closeSheet();
        if (usePlayer.getState().expanded) return usePlayer.getState().setExpanded(false);
        if (canGoBack) return history.back();
        App.minimizeApp();
      }).then((h) => (remove = () => h.remove()));
    });
    return () => remove?.();
  }, []);
}

export function AppShell({ children }: { children: ReactNode }) {
  const loadLibrary = useLibrary((s) => s.load);
  const initUser = useUser((s) => s.init);
  const theme = useUser((s) => s.settings.theme);
  const reduceMotion = useUser((s) => s.settings.reduceMotion);
  const hasTrack = usePlayer((s) => s.queue.length > 0);

  useEffect(() => {
    loadLibrary();
    initUser();
    if (!isNative() && 'serviceWorker' in navigator && window.isSecureContext && process.env.NODE_ENV === 'production') {
      navigator.serviceWorker.register(`${BASE_PATH}/sw.js`, { scope: `${BASE_PATH}/` }).catch(() => {});
    }
    // Pedimos que el navegador no borre solo los archivos guardados (canciones importadas).
    if (deviceOnly()) {
      navigator.storage?.persist?.().catch(() => {});
    }
  }, [loadLibrary, initUser]);

  useEffect(() => {
    const el = document.documentElement;
    el.dataset.theme = theme;
    el.classList.toggle('reduce-motion', reduceMotion);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'light' ? '#f6f2ff' : '#171321');
  }, [theme, reduceMotion]);

  useGlobalShortcuts();
  useAndroidBackButton();

  return (
    <>
      <Background />
      <AudioEngine />
      <Sidebar />
      <div className="md:pl-60">
        <DesktopHeader />
        <main id="contenido" className={cx('mx-auto max-w-[1400px] px-4 pt-safe md:px-8', hasTrack ? 'pb-44 md:pb-32' : 'pb-28 md:pb-12')}>
          {children}
        </main>
      </div>
      <MiniPlayer />
      <BottomNav />
      <FullPlayer />
      <Sheets />
      <Toasts />
    </>
  );
}
