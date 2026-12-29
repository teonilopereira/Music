'use client';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { Search, X } from 'lucide-react';
import { useUI } from '@/store/ui';
import { useUser } from '@/store/user';
import { cx } from '@/lib/utils';

export function SearchBox({ className, navigate = false, autoFocus = false }: { className?: string; navigate?: boolean; autoFocus?: boolean }) {
  const query = useUI((s) => s.query);
  const setQuery = useUI((s) => s.setQuery);
  const ref = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const pathname = usePathname();
  const onExplore = pathname?.replace(/\/$/, '') === '/explorar';

  useEffect(() => {
    const onFocus = () => {
      const el = ref.current;
      if (el && el.offsetParent !== null) {
        el.focus();
        el.select();
      }
    };
    window.addEventListener('sonora:focus-search', onFocus);
    return () => window.removeEventListener('sonora:focus-search', onFocus);
  }, []);

  useEffect(() => {
    if (autoFocus && window.matchMedia('(min-width: 768px)').matches) ref.current?.focus();
  }, [autoFocus]);

  const go = () => {
    if (navigate && !onExplore) router.push('/explorar/');
  };

  return (
    <form
      role="search"
      className={cx('relative', className)}
      onSubmit={(e) => {
        e.preventDefault();
        go();
        useUser.getState().addSearch(query);
        ref.current?.blur();
      }}
    >
      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" />
      <input
        ref={ref}
        type="search"
        inputMode="search"
        enterKeyHint="search"
        autoComplete="off"
        spellCheck={false}
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          if (e.target.value) go();
        }}
        onFocus={() => navigate && query && go()}
        placeholder="Buscar en tu música y videos"
        aria-label="Buscar en tu biblioteca"
        className="min-h-11 w-full rounded-full border border-line bg-surface-2 pl-11 pr-20 text-[15px] outline-none transition placeholder:text-muted focus:border-accent focus:bg-surface [&::-webkit-search-cancel-button]:hidden"
      />
      {query ? (
        <button
          type="button"
          aria-label="Borrar búsqueda"
          onClick={() => {
            setQuery('');
            ref.current?.focus();
          }}
          className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-muted hover:bg-surface-2 hover:text-text"
        >
          <X className="h-4 w-4" />
        </button>
      ) : (
        <kbd className="pointer-events-none absolute right-4 top-1/2 hidden -translate-y-1/2 rounded border border-line px-1.5 text-[11px] text-muted md:block">Ctrl K</kbd>
      )}
    </form>
  );
}
