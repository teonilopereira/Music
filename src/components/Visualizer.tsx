'use client';
import { useEffect, useRef } from 'react';
import { getAnalyser } from '@/lib/audio';
import { usePlayer } from '@/store/player';

/** Ondas en vivo con Web Audio (AnalyserNode). Solo se monta con el reproductor completo abierto. */
export function Visualizer({ className }: { className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const playing = usePlayer((s) => s.playing);

  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const analyser = getAnalyser();
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const data = new Uint8Array(analyser ? analyser.frequencyBinCount : 64);
    let raf = 0;
    let phase = 0;
    const draw = () => {
      const dpr = window.devicePixelRatio || 1;
      const w = c.clientWidth;
      const h = c.clientHeight;
      if (c.width !== w * dpr) {
        c.width = w * dpr;
        c.height = h * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      if (analyser) analyser.getByteFrequencyData(data);
      const bins = 48;
      let level = 0;
      for (let i = 0; i < bins; i++) level += data[i] ?? 0;
      level = level / bins / 255;
      phase += 0.03 + level * 0.08;
      const lines = [
        { amp: 0.42, color: 'rgba(155,120,234,0.95)', width: 2.4, speed: 1 },
        { amp: 0.3, color: 'rgba(232,223,255,0.55)', width: 1.4, speed: 1.6 },
        { amp: 0.22, color: 'rgba(128,85,217,0.6)', width: 1.2, speed: 0.7 },
      ];
      for (const l of lines) {
        ctx.beginPath();
        for (let x = 0; x <= w; x += 4) {
          const i = Math.floor((x / w) * bins);
          const v = (data[i] ?? 0) / 255;
          const env = Math.sin((x / w) * Math.PI);
          const y = h / 2 + Math.sin(x * 0.02 * l.speed + phase * l.speed) * (h * l.amp) * (0.15 + v * 0.85) * env;
          x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        }
        ctx.strokeStyle = l.color;
        ctx.lineWidth = l.width;
        ctx.stroke();
      }
      raf = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  return <canvas ref={canvas} aria-hidden className={className} />;
}
