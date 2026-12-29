'use client';
import type { ReactNode } from 'react';
import { Cover } from './Cover';

export function CollectionHeader({
  cover,
  seed,
  kind = 'music',
  eyebrow,
  title,
  sub,
  children,
  coverNode,
}: {
  cover?: string | null;
  seed: string;
  kind?: 'music' | 'artist';
  eyebrow: string;
  title: string;
  sub?: ReactNode;
  children?: ReactNode;
  coverNode?: ReactNode;
}) {
  return (
    <header className="flex flex-col items-center gap-5 pt-4 text-center md:flex-row md:items-end md:text-left">
      {coverNode ?? (
        <Cover
          src={cover}
          seed={seed}
          kind={kind}
          className="h-52 w-52 shrink-0 shadow-2xl shadow-black/50 md:h-56 md:w-56"
          rounded={kind === 'artist' ? 'rounded-full' : 'rounded-3xl'}
        />
      )}
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-widest text-muted">{eyebrow}</p>
        <h1 className="mt-1 text-3xl font-bold md:text-5xl">{title}</h1>
        {sub && <div className="mt-2 text-sm text-muted">{sub}</div>}
        {children && <div className="mt-4 flex flex-wrap justify-center gap-3 md:justify-start">{children}</div>}
      </div>
    </header>
  );
}
