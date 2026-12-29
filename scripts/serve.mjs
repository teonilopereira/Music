// SONORA · servidor local para la versión compilada (npm run build && npm start).
// Sirve la app (out/), tu biblioteca (public/library.json, portadas, miniaturas, subtítulos)
// y tus archivos de media/ con soporte para adelantar (Range). Escucha en toda la red local
// para que puedas abrirla desde el teléfono.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(root, 'out');
const PUBLIC = path.join(root, 'public');
const MEDIA = path.join(root, 'media');
const PORT = Number(process.env.PORT || process.argv[2] || 3000);
const HOST = process.env.HOST || '0.0.0.0';

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon',
  '.woff2': 'font/woff2', '.vtt': 'text/vtt; charset=utf-8',
  '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.aac': 'audio/aac', '.flac': 'audio/flac', '.ogg': 'audio/ogg', '.oga': 'audio/ogg',
  '.opus': 'audio/ogg', '.wav': 'audio/wav', '.weba': 'audio/webm',
  '.mp4': 'video/mp4', '.m4v': 'video/mp4', '.webm': 'video/webm', '.mov': 'video/quicktime', '.ogv': 'video/ogg', '.mkv': 'video/x-matroska',
};

if (!fs.existsSync(path.join(OUT, 'index.html'))) {
  console.error('\n  No encontré la app compilada. Corré primero:  npm run build\n');
  process.exit(1);
}

/** Resuelve una ruta dentro de base sin dejar salir de esa carpeta. */
function safeJoin(base, urlPath) {
  const p = path.normalize(path.join(base, urlPath));
  return p === base || p.startsWith(base + path.sep) ? p : null;
}

function fileFor(pathname) {
  if (pathname.startsWith('/media/')) return safeJoin(MEDIA, pathname.slice('/media'.length));
  if (pathname === '/library.json' || /^\/(covers|thumbs|subs)\//.test(pathname)) return safeJoin(PUBLIC, pathname);
  let p = safeJoin(OUT, pathname);
  if (!p) return null;
  try {
    if (fs.statSync(p).isDirectory()) p = path.join(p, 'index.html');
  } catch {
    if (!path.extname(p) && fs.existsSync(p + '.html')) p += '.html';
  }
  return p;
}

const server = http.createServer((req, res) => {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  } catch {
    res.writeHead(400).end();
    return;
  }
  // /explorar -> /explorar/ (la app usa barras finales)
  if (!path.extname(pathname) && !pathname.endsWith('/') && !pathname.startsWith('/media/')) {
    const q = req.url.includes('?') ? req.url.slice(req.url.indexOf('?')) : '';
    res.writeHead(308, { Location: pathname + '/' + q }).end();
    return;
  }
  const file = fileFor(pathname);
  let st;
  try {
    st = file && fs.statSync(file);
  } catch {}
  if (!st || !st.isFile()) {
    const nf = path.join(OUT, '404.html');
    res.writeHead(404, { 'Content-Type': TYPES['.html'] });
    fs.existsSync(nf) ? fs.createReadStream(nf).pipe(res) : res.end('No encontrado');
    return;
  }
  const type = TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream';
  const headers = { 'Content-Type': type, 'Accept-Ranges': 'bytes' };
  if (pathname.startsWith('/_next/static/')) headers['Cache-Control'] = 'public, max-age=31536000, immutable';
  else if (pathname === '/library.json' || type.startsWith('text/html') || pathname === '/sw.js') headers['Cache-Control'] = 'no-cache';
  else headers['Cache-Control'] = 'public, max-age=3600';

  const range = req.headers.range;
  if (range) {
    const m = /bytes=(\d*)-(\d*)/.exec(range);
    let start = m && m[1] ? parseInt(m[1], 10) : 0;
    let end = m && m[2] ? parseInt(m[2], 10) : st.size - 1;
    if (m && !m[1] && m[2]) {
      start = Math.max(0, st.size - parseInt(m[2], 10));
      end = st.size - 1;
    }
    if (!m || start >= st.size || end < start) {
      res.writeHead(416, { 'Content-Range': `bytes */${st.size}` }).end();
      return;
    }
    end = Math.min(end, st.size - 1);
    res.writeHead(206, { ...headers, 'Content-Range': `bytes ${start}-${end}/${st.size}`, 'Content-Length': end - start + 1 });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(file, { start, end }).pipe(res);
    return;
  }
  res.writeHead(200, { ...headers, 'Content-Length': st.size });
  if (req.method === 'HEAD') return res.end();
  fs.createReadStream(file).pipe(res);
});

server.on('error', (e) => {
  if (e.code === 'EADDRINUSE') console.error(`\n  El puerto ${PORT} está ocupado. Probá con otro:  npm start -- 3001\n`);
  else console.error(e);
  process.exit(1);
});

server.listen(PORT, HOST, () => {
  console.log('\n  SONORA está funcionando\n');
  console.log(`  En esta PC:      http://localhost:${PORT}`);
  for (const list of Object.values(os.networkInterfaces()))
    for (const i of list ?? []) if (i.family === 'IPv4' && !i.internal) console.log(`  En tu teléfono:  http://${i.address}:${PORT}   (misma red wifi)`);
  console.log('\n  Para cerrarlo: Ctrl + C\n');
});
