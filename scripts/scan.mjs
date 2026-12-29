// SONORA · escáner de biblioteca
// Recorre media/, lee los metadatos de tu música y tus videos y genera public/library.json,
// las portadas (public/covers), las miniaturas de video (public/thumbs) y los subtítulos (public/subs).
// Uso: npm run scan            (escaneo incremental, rápido)
//      npm run scan -- --full  (vuelve a leer todos los archivos)
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { parseFile } from 'music-metadata';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MEDIA = path.join(root, 'media');
const PUBLIC = path.join(root, 'public');
const COVERS = path.join(PUBLIC, 'covers');
const THUMBS = path.join(PUBLIC, 'thumbs');
const SUBS = path.join(PUBLIC, 'subs');
const OUT = path.join(PUBLIC, 'library.json');
const CACHE = path.join(root, '.sonora-cache.json');
const FULL = process.argv.includes('--full');

const AUDIO = new Set(['.mp3', '.flac', '.m4a', '.aac', '.ogg', '.oga', '.opus', '.wav', '.weba']);
const VIDEO = new Set(['.mp4', '.m4v', '.webm', '.mov', '.ogv', '.mkv']);
const IMAGE = ['.jpg', '.jpeg', '.png', '.webp'];
const FOLDER_ART = ['cover', 'folder', 'front', 'portada', 'album'];

const hash = (s) => crypto.createHash('sha1').update(s).digest('hex').slice(0, 12);
const toUrl = (rel) => '/media/' + rel.split(path.sep).map(encodeURIComponent).join('/');
const clean = (s) => (s ?? '').toString().replace(/\s+/g, ' ').trim();
const niceName = (file) =>
  clean(path.basename(file, path.extname(file)).replace(/^\d{1,3}[\s._-]+/, '').replace(/[_]+/g, ' '));

function hasFfmpeg() {
  try {
    return spawnSync('ffmpeg', ['-version'], { stdio: 'ignore' }).status === 0;
  } catch {
    return false;
  }
}

async function walk(dir, list = []) {
  let entries = [];
  try {
    entries = await fsp.readdir(dir, { withFileTypes: true });
  } catch {
    return list;
  }
  for (const e of entries) {
    if (e.name.startsWith('.')) continue;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) await walk(full, list);
    else list.push(full);
  }
  return list;
}

function readCache() {
  if (FULL) return {};
  try {
    return JSON.parse(fs.readFileSync(CACHE, 'utf8'));
  } catch {
    return {};
  }
}

function extFromMime(mime) {
  if (!mime) return '.jpg';
  if (mime.includes('png')) return '.png';
  if (mime.includes('webp')) return '.webp';
  return '.jpg';
}

function findSiblingImage(file, names) {
  const dir = path.dirname(file);
  for (const n of names) {
    for (const ext of IMAGE) {
      for (const variant of [n, n.toUpperCase(), n[0].toUpperCase() + n.slice(1)]) {
        const p = path.join(dir, variant + ext);
        if (fs.existsSync(p)) return p;
      }
    }
  }
  return null;
}

function copyImage(src, destDir, id) {
  const dest = path.join(destDir, id + path.extname(src).toLowerCase());
  if (!fs.existsSync(dest)) fs.copyFileSync(src, dest);
  return '/' + path.relative(PUBLIC, dest).split(path.sep).join('/');
}

function srtToVtt(text) {
  return (
    'WEBVTT\n\n' +
    text
      .replace(/\r/g, '')
      .replace(/^\uFEFF/, '')
      .replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g, '$1.$2')
      .trim() +
    '\n'
  );
}

const LANGS = { es: 'Español', en: 'English', pt: 'Português', fr: 'Français', it: 'Italiano', de: 'Deutsch' };

function findSubtitles(file, id) {
  const dir = path.dirname(file);
  const base = path.basename(file, path.extname(file));
  const subs = [];
  let names = [];
  try {
    names = fs.readdirSync(dir);
  } catch {
    return subs;
  }
  for (const n of names) {
    const ext = path.extname(n).toLowerCase();
    if (ext !== '.vtt' && ext !== '.srt') continue;
    const stem = path.basename(n, path.extname(n));
    if (stem !== base && !stem.startsWith(base + '.')) continue;
    const lang = stem === base ? 'es' : stem.slice(base.length + 1).toLowerCase();
    const label = LANGS[lang] ?? lang.toUpperCase();
    const full = path.join(dir, n);
    if (ext === '.vtt') {
      subs.push({ src: toUrl(path.relative(MEDIA, full)), lang, label });
    } else {
      const dest = path.join(SUBS, `${id}.${lang}.vtt`);
      fs.writeFileSync(dest, srtToVtt(fs.readFileSync(full, 'utf8')));
      subs.push({ src: `/subs/${id}.${lang}.vtt`, lang, label });
    }
  }
  return subs;
}

function makeThumb(file, id, duration) {
  const dest = path.join(THUMBS, id + '.jpg');
  if (fs.existsSync(dest)) return '/thumbs/' + id + '.jpg';
  const at = duration && duration > 4 ? Math.min(duration * 0.2, 30) : 0.5;
  const r = spawnSync(
    'ffmpeg',
    ['-y', '-loglevel', 'error', '-ss', String(at), '-i', file, '-frames:v', '1', '-vf', 'scale=640:-2', dest],
    { stdio: 'ignore' }
  );
  return r.status === 0 && fs.existsSync(dest) ? '/thumbs/' + id + '.jpg' : null;
}

async function main() {
  const t0 = Date.now();
  for (const d of [MEDIA, COVERS, THUMBS, SUBS]) fs.mkdirSync(d, { recursive: true });
  const cache = readCache();
  const newCache = {};
  const ffmpeg = hasFfmpeg();
  const files = await walk(MEDIA);

  const tracks = [];
  const videos = [];
  let parsed = 0;
  let errors = 0;

  for (const file of files) {
    const ext = path.extname(file).toLowerCase();
    const isAudio = AUDIO.has(ext);
    const isVideo = VIDEO.has(ext);
    if (!isAudio && !isVideo) continue;
    const rel = path.relative(MEDIA, file);
    const st = fs.statSync(file);
    const key = rel;
    const id = hash(rel.split(path.sep).join('/'));
    const cached = cache[key];
    if (cached && cached.size === st.size && cached.mtime === st.mtimeMs) {
      newCache[key] = cached;
      (cached.kind === 'track' ? tracks : videos).push(cached.item);
      continue;
    }

    let meta = null;
    try {
      meta = await parseFile(file, { duration: true, skipCovers: !isAudio });
      parsed++;
    } catch (e) {
      errors++;
      console.warn('  No pude leer los metadatos de', rel, '-', e.message);
    }
    // music-metadata cambió nombres entre versiones: aceptamos los dos.
    const c = meta?.common ?? {};
    const tagAlbumArtist = c.albumArtist ?? c.albumartist;
    const tagGenre = (c.genres ?? c.genre)?.[0];
    const tagTrack = c.trackNumber ?? c.track?.no ?? null;
    const tagDisc = c.discNumber ?? c.disk?.no ?? null;
    const duration = Math.round(meta?.format?.duration ?? 0);

    if (isAudio) {
      const folder = path.basename(path.dirname(file));
      const artist = clean(c.artist) || clean(tagAlbumArtist) || 'Artista desconocido';
      const albumArtist = clean(tagAlbumArtist) || artist;
      const album = clean(c.album) || (path.dirname(rel) === '.' ? 'Sueltos' : folder);
      let cover = null;
      const pic = (c.picture ?? c.pictures)?.[0];
      if (pic?.data) {
        const coverId = hash(albumArtist + '|' + album);
        const dest = path.join(COVERS, coverId + extFromMime(pic.format));
        if (!fs.existsSync(dest)) fs.writeFileSync(dest, pic.data);
        cover = '/covers/' + path.basename(dest);
      } else {
        const img = findSiblingImage(file, FOLDER_ART);
        if (img) cover = copyImage(img, COVERS, hash(albumArtist + '|' + album));
      }
      const item = {
        id,
        title: clean(c.title) || niceName(file),
        artist,
        albumArtist,
        album,
        genre: clean(tagGenre) || 'Sin género',
        year: c.year ?? null,
        trackNo: typeof tagTrack === 'object' && tagTrack ? tagTrack.no ?? null : tagTrack,
        disc: typeof tagDisc === 'object' && tagDisc ? tagDisc.no ?? null : tagDisc,
        duration,
        src: toUrl(rel),
        cover,
      };
      tracks.push(item);
      newCache[key] = { size: st.size, mtime: st.mtimeMs, kind: 'track', item };
    } else {
      const parts = rel.split(path.sep);
      let category = parts.length > 1 ? parts[parts.length - 2] : 'General';
      if (/^videos?$/i.test(category)) category = 'General';
      const sibling = findSiblingImage(file, [path.basename(file, path.extname(file))]);
      const thumb = sibling ? copyImage(sibling, THUMBS, id) : ffmpeg ? makeThumb(file, id, duration) : null;
      const item = {
        id,
        title: clean(c.title) || niceName(file),
        category,
        duration,
        src: toUrl(rel),
        thumb,
        subtitles: findSubtitles(file, id),
      };
      videos.push(item);
      newCache[key] = { size: st.size, mtime: st.mtimeMs, kind: 'video', item };
    }
  }

  // Álbumes, artistas y géneros
  const albums = new Map();
  for (const t of tracks) {
    const albumId = hash('album|' + t.albumArtist + '|' + t.album);
    t.albumId = albumId;
    if (!albums.has(albumId))
      albums.set(albumId, { id: albumId, name: t.album, artist: t.albumArtist, year: t.year, cover: t.cover, genre: t.genre, trackIds: [] });
    const a = albums.get(albumId);
    a.trackIds.push(t.id);
    if (!a.cover && t.cover) a.cover = t.cover;
    if (!a.year && t.year) a.year = t.year;
  }
  const byId = new Map(tracks.map((t) => [t.id, t]));
  for (const a of albums.values()) {
    a.trackIds.sort((x, y) => {
      const A = byId.get(x), B = byId.get(y);
      return (A.disc ?? 1) - (B.disc ?? 1) || (A.trackNo ?? 999) - (B.trackNo ?? 999) || A.title.localeCompare(B.title, 'es');
    });
    for (const tid of a.trackIds) if (!byId.get(tid).cover && a.cover) byId.get(tid).cover = a.cover;
  }

  const artists = new Map();
  for (const t of tracks) {
    const artistId = hash('artist|' + t.artist);
    t.artistId = artistId;
    if (!artists.has(artistId)) artists.set(artistId, { id: artistId, name: t.artist, albumIds: [], trackIds: [], cover: null });
    const ar = artists.get(artistId);
    ar.trackIds.push(t.id);
    if (!ar.albumIds.includes(t.albumId)) ar.albumIds.push(t.albumId);
    if (!ar.cover && t.cover) ar.cover = t.cover;
  }

  const genres = new Map();
  for (const t of tracks) genres.set(t.genre, (genres.get(t.genre) ?? 0) + 1);

  const sortEs = (a, b) => a.localeCompare(b, 'es', { sensitivity: 'base' });
  const library = {
    version: 1,
    generatedAt: new Date().toISOString(),
    tracks: tracks.sort((a, b) => sortEs(a.artist, b.artist) || sortEs(a.album, b.album) || (a.trackNo ?? 0) - (b.trackNo ?? 0)),
    albums: [...albums.values()].sort((a, b) => sortEs(a.name, b.name)),
    artists: [...artists.values()].sort((a, b) => sortEs(a.name, b.name)),
    videos: videos.sort((a, b) => sortEs(a.category, b.category) || sortEs(a.title, b.title)),
    genres: [...genres.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count),
  };

  fs.writeFileSync(OUT, JSON.stringify(library));
  fs.writeFileSync(CACHE, JSON.stringify(newCache));

  const secs = ((Date.now() - t0) / 1000).toFixed(1);
  console.log('\n  SONORA · biblioteca lista en ' + secs + ' s');
  console.log(`  ${library.tracks.length} canciones · ${library.albums.length} álbumes · ${library.artists.length} artistas · ${library.videos.length} videos`);
  console.log(`  Archivos leídos ahora: ${parsed}${errors ? ` · con errores: ${errors}` : ''}`);
  if (!ffmpeg && library.videos.some((v) => !v.thumb))
    console.log('  (Sin ffmpeg no hay miniaturas automáticas de video. Es opcional.)');
  if (!library.tracks.length && !library.videos.length)
    console.log('  No encontré archivos. Poné tu música y tus videos en la carpeta media/ y volvé a correr: npm run scan');
  console.log('');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
