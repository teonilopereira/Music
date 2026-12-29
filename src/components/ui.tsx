'use client';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { cx } from '@/lib/utils';
import type { ReactNode } from 'react';

export function Section({ title, href, children, className }: { title: string; href?: string; children: ReactNode; className?: string }) {
  return (
    <section className={cx('mt-8', className)}>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-lg font-semibold md:text-xl">{title}</h2>
        {href && (
          <Link href={href} className="flex min-h-11 items-center gap-0.5 px-1 text-sm text-muted hover:text-text">
            Ver todo <ChevronRight className="h-4 w-4" />
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

/** Carrusel horizontal en el teléfono, cuadrícula en la PC si grid=true. */
export function Rail({ children, grid = false }: { children: ReactNode; grid?: boolean }) {
  return (
    <div
      className={cx(
        'no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0',
        grid && 'md:grid md:grid-cols-[repeat(auto-fill,minmax(170px,1fr))] md:gap-4 md:overflow-visible'
      )}
    >
      {children}
    </div>
  );
}

export function Grid({ children, min = 160 }: { children: ReactNode; min?: number }) {
  return (
    <div className="grid gap-3 md:gap-4" style={{ gridTemplateColumns: `repeat(auto-fill, minmax(min(${min}px, 44%), 1fr))` }}>
      {children}
    </div>
  );
}

export function Chip({ active, onClick, children }: { active?: boolean; onClick?: () => void; children: ReactNode }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={cx(
        'min-h-9 shrink-0 rounded-full border px-4 text-sm transition-colors',
        active ? 'border-transparent bg-accent text-white' : 'border-line bg-surface-2 text-text hover:bg-surface'
      )}
    >
      {children}
    </button>
  );
}

export function IconButton({
  label,
  onClick,
  children,
  active,
  className,
  size = 'md',
}: {
  label: string;
  onClick?: (e: React.MouseEvent) => void;
  children: ReactNode;
  active?: boolean;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={cx(
        'inline-flex shrink-0 items-center justify-center rounded-full transition-colors hover:bg-surface-2 active:scale-95',
        size === 'sm' ? 'h-9 w-9' : size === 'lg' ? 'h-14 w-14' : 'h-11 w-11',
        active ? 'text-accent-strong' : 'text-text',
        className
      )}
    >
      {children}
    </button>
  );
}

export function PrimaryButton({ onClick, children, className }: { onClick?: () => void; children: ReactNode; className?: string }) {
  return (
    <button
      onClick={onClick}
      className={cx(
        'inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-accent px-5 font-medium text-white shadow-lg shadow-violet/30 transition hover:bg-accent-strong active:scale-[.98]',
        className
      )}
    >
      {children}
    </button>
  );
}

export function GhostButton({ onClick, children, className }: { onClick?: () => void; children: ReactNode; className?: string }) {
  return (
    <button
      onClick={onClick}
      className={cx('inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-line bg-surface-2 px-5 text-text transition hover:bg-surface', className)}
    >
      {children}
    </button>
  );
}

export function PageTitle({ children, sub }: { children: ReactNode; sub?: ReactNode }) {
  return (
    <header className="mb-2 pt-2">
      <h1 className="text-2xl font-bold md:text-3xl">{children}</h1>
      {sub && <p className="mt-1 text-sm text-muted">{sub}</p>}
    </header>
  );
}

export function Empty({ icon, title, children }: { icon?: ReactNode; title: string; children?: ReactNode }) {
  return (
    <div className="glass mt-6 flex flex-col items-center rounded-card border border-line p-8 text-center">
      {icon && <div className="mb-3 text-accent-strong">{icon}</div>}
      <p className="font-medium">{title}</p>
      {children && <div className="mt-2 max-w-md text-sm text-muted">{children}</div>}
    </div>
  );
}
