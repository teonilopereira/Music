'use client';
// Detecta si SONORA corre como app instalada (Android, con Capacitor) o en el navegador.
import { Capacitor } from '@capacitor/core';

export function isNative(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

/** Prefijo de la app cuando se publica en una subcarpeta (por ejemplo /Music en GitHub Pages). */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || '';

/** Agrega el prefijo a una ruta absoluta del sitio ("/icons/x.png" -> "/Music/icons/x.png"). */
export function withBase(p: string): string {
  return p.startsWith('/') && !p.startsWith('//') ? BASE_PATH + p : p;
}

/**
 * Sin biblioteca de la PC: la música sale solo de este dispositivo.
 * Pasa en la app de Android y en la versión web publicada (GitHub Pages).
 */
export function deviceOnly(): boolean {
  return isNative() || process.env.NEXT_PUBLIC_DEVICE_ONLY === '1';
}
