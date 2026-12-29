'use client';
// Biblioteca del dispositivo: música y videos que importás desde el teléfono (o la PC) a la app.
// Los archivos se copian a IndexedDB, así funcionan sin la PC y sin internet.
import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { Video } from './types';
import { shortHash, type RawTrack } from './aggregate';

type DeviceTrack = RawTrack & { kind: 'track'; fileKey: string; coverKey: string | null; addedAt: number; size: number };
type DeviceVideo = Omit<Video, 'thumb' | 'subtitles' | 'src'> & {
  kind: 'video';
  fileKey: string;
  thumbKey: string | null;
  subtitles: { key: string; lang: string; label: string }[];
  addedAt: number;
  size: number;
};
type DeviceItem = DeviceTrack | DeviceVideo;

interface MediaDB extends DBSchema {
  items: { key: string; value: DeviceItem };
  blobs: { key: string; value: Blob };
}

let dbp: Promise<IDBPDatabase<MediaDB>> | null = null;
function mediaDb() {
  if (!dbp)
    dbp = openDB<MediaDB>('sonora-media', 1, {
      upgrade(d) {
        d.createObjectStore('items', { keyPath: 'id' });
        d.createObjectStore('blobs');
      },
    });
  return dbp;
}

export const LOCAL = 'local:';
const urlCache = new Map<string, string>();

/** Convierte "local:clave" en una URL que el reproductor puede usar. */
export async function resolveMedia(src: string): Promise<string> {
  if (!src.startsWith(LOCAL)) return src;
  const key = src.slice(LOCAL.length);
  const hit = urlCache.get(key);
  if (hit) return hit;
  const blob = await (await mediaDb()).get('blobs', key);
  if (!blob) throw new Error('El archivo ya no está en este dispositivo.');
  const url = URL.createObjectURL(blob);
  urlCache.set(key, url);
  return url;
}

/** Imagen en base64 (para la notificación de Android, que no acepta blob:). */
export async function mediaDataUrl(src: string): Promise<string | null> {
  try {
    const key = src.slice(LOCAL.length);
    const blob = await (await mediaDb()).get('blobs', key);
    if (!blob) return null;
    return await new Promise((res, rej) => {
      const r = new FileReader();
      r.onload = () => res(r.result as string);
      r.onerror = rej;
      r.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

/** Lee la biblioteca del dispositivo. Las portadas y miniaturas se resuelven ya (son chicas). */
export async function loadDeviceLibrary(): Promise<{ tracks: RawTrack[]; videos: Video[] }> {
  try {
    const d = await mediaDb();
    const items = await d.getAll('items');
    const imgUrl = async (key: string | null) => (key ? resolveMedia(LOCAL + key).catch(() => null) : null);
    const tracks: RawTrack[] = [];
    const videos: Video[] = [];
    for (const it of items) {
      if (it.kind === 'track') {
        const { kind, fileKey, coverKey, addedAt, size, ...t } = it;
        tracks.push({ ...t, src: LOCAL + fileKey, cover: await imgUrl(coverKey) });
      } else {
        const { kind, fileKey, thumbKey, subtitles, addedAt, size, ...v } = it;
        videos.push({ ...v, src: LOCAL + fileKey, thumb: await imgUrl(thumbKey), subtitles: subtitles.map((s) => ({ src: LOCAL + s.key, lang: s.lang, label: s.label })) });
      }
    }
    return { tracks, videos };
  } catch (e) {
    console.warn('Biblioteca del dispositivo no disponible', e);
    return { tracks: [], videos: [] };
  }
}

export async function deviceStats() {
  const items = await (await mediaDb()).getAll('items');
  const est = await navigator.storage?.estimate?.().catch(() => undefined);
  return {
    tracks: items.filter((i) => i.kind === 'track').length,
    videos: items.filter((i) => i.kind === 'video').length,
    bytes: items.reduce((s, i) => s + (i.size || 0), 0),
    quota: est?.quota ?? null,
  };
}

export async function removeDeviceItem(id: string) {
  const d = await mediaDb();
  const it = await d.get('items', id);
  if (!it) return;
  const keys = [it.fileKey, ...(it.kind === 'video' ? [it.thumbKey, ...it.subtitles.map((s) => s.key)] : [])].filter(Boolean) as string[];
  const tx = d.transaction(['items', 'blobs'], 'readwrite');
  await tx.objectStore('items').delete(id);
  for (const k of keys) await tx.objectStore('blobs').delete(k);
  // La portada se borra solo si ningún otro tema la usa.
  if (it.kind === 'track' && it.coverKey) {
    const others = (await tx.objectStore('items').getAll()).some((x) => x.kind === 'track' && x.coverKey === it.coverKey);
    if (!others) await tx.objectStore('blobs').delete(it.coverKey);
  }
  await tx.done;
  for (const k of keys) {
    const u = urlCache.get(k);
    if (u) URL.revokeObjectURL(u);
    urlCache.delete(k);
  }
}

export async function clearDevice() {
  const d = await mediaDb();
  const tx = d.transaction(['items', 'blobs'], 'readwrite');
  await tx.objectStore('items').clear();
  await tx.objectStore('blobs').clear();
  await tx.done;
  for (const u of urlCache.values()) URL.revokeObjectURL(u);
  urlCache.clear();
}

// ---------- Importar ----------

const AUDIO = /\.(mp3|m4a|aac|flac|ogg|oga|opus|wav|weba)$/i;
const VIDEO = /\.(mp4|m4v|webm|mov|mkv|3gp)$/i;
const SUBS = /\.(vtt|srt)$/i;
const LANGS: Record<string, string> = { es: 'Español', en: 'English', pt: 'Português', fr: 'Français', it: 'Italiano', de: 'Deutsch' };

const clean = (s: unknown) => (s ?? '').toString().replace(/\s+/g, ' ').trim();
const stem = (name: string) => name.replace(/\.[^.]+$/, '');
const niceName = (name: string) => clean(stem(name).replace(/^\d{1,3}[\s._-]+/, '').replace(/_+/g, ' '));
const folderOf = (f: File) => {
  const parts = (f.webkitRelativePath || '').split('/');
  return parts.length > 1 ? parts[parts.length - 2] : '';
};

function kindOf(f: File): 'audio' | 'video' | 'subs' | null {
  if (SUBS.test(f.name)) return 'subs';
  if (f.type.startsWith('audio/') || AUDIO.test(f.name)) return 'audio';
  if (f.type.startsWith('video/') || VIDEO.test(f.name)) return 'video';
  return null;
}

function srtToVtt(text: string) {
  return 'WEBVTT\n\n' + text.replace(/\r/g, '').replace(/^\uFEFF/, '').replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g, '$1.$2').trim() + '\n';
}

function videoInfo(file: File): Promise<{ duration: number; thumb: Blob | null }> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const v = document.createElement('video');
    v.muted = true;
    v.preload = 'metadata';
    v.playsInline = true;
    let duration = 0;
    const done = (thumb: Blob | null) => {
      clearTimeout(timer);
      URL.revokeObjectURL(url);
      v.removeAttribute('src');
      v.load();
      resolve({ duration, thumb });
    };
    const timer = setTimeout(() => done(null), 10000);
    v.onloadedmetadata = () => {
      duration = isFinite(v.duration) ? Math.round(v.duration) : 0;
      v.currentTime = Math.min(duration * 0.2 || 0.5, 30);
    };
    v.onseeked = () => {
      try {
        const w = 480;
        const h = Math.round((v.videoHeight / v.videoWidth) * w) || 270;
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        c.getContext('2d')!.drawImage(v, 0, 0, w, h);
        c.toBlob((b) => done(b), 'image/jpeg', 0.8);
      } catch {
        done(null);
      }
    };
    v.onerror = () => done(null);
    v.src = url;
  });
}

export type ImportResult = { added: number; skipped: number; failed: string[] };

export async function importFiles(files: File[], onProgress?: (done: number, total: number, name: string) => void): Promise<ImportResult> {
  const d = await mediaDb();
  navigator.storage?.persist?.().catch(() => {});
  const media = files.filter((f) => kindOf(f) === 'audio' || kindOf(f) === 'video');
  const subs = files.filter((f) => kindOf(f) === 'subs');
  const existing = new Set(await d.getAllKeys('items'));
  const res: ImportResult = { added: 0, skipped: 0, failed: [] };
  const { parseBlob } = await import('music-metadata');

  for (let i = 0; i < media.length; i++) {
    const f = media[i];
    onProgress?.(i, media.length, f.name);
    const id = 'l' + shortHash(`${f.webkitRelativePath || f.name}|${f.size}|${f.lastModified}`);
    if (existing.has(id)) {
      res.skipped++;
      continue;
    }
    const fileKey = 'file:' + id;
    try {
      if (kindOf(f) === 'audio') {
        let c: any = {};
        let duration = 0;
        try {
          const meta = await parseBlob(f, { duration: true });
          c = meta.common;
          duration = Math.round(meta.format.duration ?? 0);
        } catch {}
        if (!duration) {
          duration = await new Promise<number>((r) => {
            const a = new Audio();
            const u = URL.createObjectURL(f);
            a.preload = 'metadata';
            a.onloadedmetadata = () => (URL.revokeObjectURL(u), r(isFinite(a.duration) ? Math.round(a.duration) : 0));
            a.onerror = () => (URL.revokeObjectURL(u), r(0));
            a.src = u;
          });
        }
        const artist = clean(c.artist) || clean(c.albumArtist ?? c.albumartist) || 'Artista desconocido';
        const albumArtist = clean(c.albumArtist ?? c.albumartist) || artist;
        const album = clean(c.album) || folderOf(f) || 'Sueltos';
        let coverKey: string | null = null;
        const pic = (c.picture ?? c.pictures)?.[0];
        if (pic?.data) {
          coverKey = 'cover:' + shortHash(albumArtist + '|' + album);
          if (!(await d.get('blobs', coverKey))) await d.put('blobs', new Blob([pic.data], { type: pic.format || 'image/jpeg' }), coverKey);
        }
        const trackNo = c.trackNumber ?? c.track?.no ?? null;
        const item: DeviceTrack = {
          kind: 'track',
          id,
          title: clean(c.title) || niceName(f.name),
          artist,
          albumArtist,
          album,
          genre: clean((c.genres ?? c.genre)?.[0]) || 'Sin género',
          year: c.year ?? null,
          trackNo: typeof trackNo === 'number' ? trackNo : null,
          disc: c.discNumber ?? c.disk?.no ?? null,
          duration,
          src: '',
          cover: null,
          fileKey,
          coverKey,
          addedAt: Date.now(),
          size: f.size,
        };
        await d.put('blobs', f, fileKey);
        await d.put('items', item);
      } else {
        const { duration, thumb } = await videoInfo(f);
        let thumbKey: string | null = null;
        if (thumb) {
          thumbKey = 'thumb:' + id;
          await d.put('blobs', thumb, thumbKey);
        }
        const base = stem(f.name);
        const subtitles: DeviceVideo['subtitles'] = [];
        for (const s of subs) {
          const ss = stem(s.name);
          if (ss !== base && !ss.startsWith(base + '.')) continue;
          const lang = ss === base ? 'es' : ss.slice(base.length + 1).toLowerCase();
          const text = await s.text();
          const vtt = /\.srt$/i.test(s.name) ? srtToVtt(text) : text;
          const key = `subs:${id}.${lang}`;
          await d.put('blobs', new Blob([vtt], { type: 'text/vtt' }), key);
          subtitles.push({ key, lang, label: LANGS[lang] ?? lang.toUpperCase() });
        }
        const folder = folderOf(f);
        const item: DeviceVideo = {
          kind: 'video',
          id,
          title: niceName(f.name),
          category: folder && !/^videos?$/i.test(folder) ? folder : 'Del dispositivo',
          duration,
          fileKey,
          thumbKey,
          subtitles,
          addedAt: Date.now(),
          size: f.size,
        };
        await d.put('blobs', f, fileKey);
        await d.put('items', item);
      }
      existing.add(id);
      res.added++;
    } catch (e) {
      console.warn('No se pudo importar', f.name, e);
      res.failed.push(f.name);
    }
  }
  onProgress?.(media.length, media.length, '');
  return res;
}
