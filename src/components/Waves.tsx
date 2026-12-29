import { cx } from '@/lib/utils';

/** Ondas de sonido decorativas (se detienen con "reducir animaciones"). */
export function Waves({ className }: { className?: string }) {
  const fill = 'M0 32 Q 50 8 100 32 T 200 32 T 300 32 T 400 32 V64 H0 Z';
  const line = 'M0 26 Q 50 46 100 26 T 200 26 T 300 26 T 400 26';
  return (
    <div aria-hidden className={cx('pointer-events-none overflow-hidden', className)}>
      <svg viewBox="0 0 800 64" preserveAspectRatio="none" className="wave-anim h-full w-[200%]">
        <defs>
          <linearGradient id="wv1" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#8055D9" stopOpacity="0.5" />
            <stop offset="100%" stopColor="#8055D9" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0, 400].map((x) => (
          <g key={x} transform={`translate(${x} 0)`}>
            <path d={fill} fill="url(#wv1)" />
            <path d={line} fill="none" stroke="#E8DFFF" strokeOpacity="0.35" strokeWidth="1.2" />
          </g>
        ))}
      </svg>
    </div>
  );
}

export function EqBars({ playing = true, className }: { playing?: boolean; className?: string }) {
  return (
    <span aria-hidden className={cx('inline-flex h-3.5 items-end gap-[2px]', className)}>
      {[0, 0.2, 0.4].map((d) => (
        <span
          key={d}
          className={cx('w-[3px] rounded-sm bg-accent-strong', playing && 'eq-bar')}
          style={{ height: '100%', animationDelay: `${d}s`, transform: playing ? undefined : 'scaleY(0.4)' }}
        />
      ))}
    </span>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cx('inline-flex items-center gap-2 font-bold tracking-[0.18em]', className)}>
      <svg viewBox="0 0 32 32" className="h-7 w-7" aria-hidden>
        <defs>
          <linearGradient id="lg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#9b78ea" />
            <stop offset="1" stopColor="#5b3cb0" />
          </linearGradient>
        </defs>
        <rect width="32" height="32" rx="9" fill="url(#lg)" />
        <path d="M6 17c2.5 0 2.5-6 5-6s2.5 10 5 10 2.5-14 5-14 2.5 10 5 10" fill="none" stroke="#E8DFFF" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
      SONORA
    </span>
  );
}
