// SONORA · service worker: deja la app instalable y abre la interfaz sin red.
// Funciona en la raíz del sitio o en una subcarpeta (por ejemplo /Music/ en GitHub Pages).
// Tu música no pasa por acá: la importada vive en IndexedDB y la de la PC (/media) se pide siempre.
const CACHE = 'sonora-v2';
const BASE = new URL(self.registration.scope).pathname; // termina en "/"
const SHELL = ['', 'explorar/', 'biblioteca/', 'perfil/', 'musica/', 'videos/', 'playlists/', 'manifest.webmanifest', 'icons/icon-192.png'].map((p) => BASE + p);

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL).catch(() => {})).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin || !url.pathname.startsWith(BASE)) return;
  const path = url.pathname.slice(BASE.length);
  if (path.startsWith('media/') || req.headers.has('range')) return;

  // Archivos con hash de Next e imágenes: caché primero.
  if (path.startsWith('_next/static/') || path.startsWith('covers/') || path.startsWith('thumbs/') || path.startsWith('icons/')) {
    e.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(CACHE).then((c) => c.put(req, copy));
            }
            return res;
          })
      )
    );
    return;
  }

  // Páginas, datos de navegación y library.json: red primero, caché si no hay red.
  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: url.pathname.endsWith('.txt') }).then((hit) => hit || caches.match(BASE)))
  );
});
