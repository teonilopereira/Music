'use client';
// Acceso compartido al <audio> global y al analizador de Web Audio para el visualizador.
let audioEl: HTMLAudioElement | null = null;
let ctx: AudioContext | null = null;
let analyser: AnalyserNode | null = null;

export function setAudioElement(el: HTMLAudioElement | null) {
  audioEl = el;
}
export function getAudioElement() {
  return audioEl;
}

/**
 * Crea el analizador la primera vez que se abre el visualizador (no antes),
 * porque en iPhone pasar el audio por Web Audio puede cortar el sonido en segundo plano.
 */
export function getAnalyser(): AnalyserNode | null {
  if (!audioEl) return null;
  try {
    if (!ctx) {
      const AC = window.AudioContext || (window as any).webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      const src = ctx.createMediaElementSource(audioEl);
      analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.82;
      src.connect(analyser);
      analyser.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return analyser;
  } catch (e) {
    console.warn('Visualizador no disponible', e);
    return null;
  }
}

export function resumeAudioContext() {
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
}
