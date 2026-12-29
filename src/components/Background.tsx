'use client';
import { useUser } from '@/store/user';
import { GRADIENTS } from '@/lib/backgrounds';

export function Background() {
  const settings = useUser((s) => s.settings);
  const photoUrl = useUser((s) => s.photoUrl);
  const light = settings.theme === 'light';
  const bg = settings.background;
  const g = GRADIENTS.find((x) => bg.kind === 'gradient' && x.id === bg.id) ?? GRADIENTS[0];
  return (
    <div aria-hidden className="fixed inset-0 -z-10">
      {bg.kind === 'photo' && photoUrl ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photoUrl} alt="" className="h-full w-full object-cover" />
          <div className="absolute inset-0" style={{ background: 'var(--overlay)', backdropFilter: 'blur(2px)' }} />
          <div className="absolute inset-0" style={{ background: light ? 'linear-gradient(180deg, rgba(246,242,255,.35), rgba(246,242,255,.9))' : 'linear-gradient(180deg, rgba(23,19,33,.35), rgba(23,19,33,.92))' }} />
        </>
      ) : (
        <div className="h-full w-full" style={{ background: light ? g.lightCss : g.css }} />
      )}
    </div>
  );
}
