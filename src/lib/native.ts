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
