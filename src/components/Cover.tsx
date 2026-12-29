'use client';
import { Film, Music2, User } from 'lucide-react';
import { cx } from '@/lib/utils';

const PALETTES = [
  ['#8055D9', '#24183B'],
  ['#5b3cb0', '#171321'],
  ['#c0537a', '#24183B'],
  ['#2a6f8f', '#24183B'],
  ['#9b78ea', '#3a2466'],
];

function pick(seed: string) {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) | 0;
  return PALETTES[Math.abs(h) % PALETTES.length];
}

export function Cover({
  src,
  seed = '',
  kind = 'music',
  className,
  rounded = 'rounded-xl',
  alt = '',
}: {
  src?: string | null;
  seed?: string;
  kind?: 'music' | 'video' | 'artist';
  className?: string;
  rounded?: string;
  alt?: string;
}) {
  if (src)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={alt} loading="lazy" decoding="async" className={cx('object-cover bg-surface-2', rounded, className)} />;
  const [a, b] = pick(seed);
  const Icon = kind === 'video' ? Film : kind === 'artist' ? User : Music2;
  return (
    <div
      aria-hidden
      className={cx('flex items-center justify-center text-lavender/80', rounded, className)}
      style={{ background: `linear-gradient(135deg, ${a}, ${b})` }}
    >
      <Icon className="h-1/3 w-1/3 max-h-12 max-w-12" strokeWidth={1.6} />
    </div>
  );
}
