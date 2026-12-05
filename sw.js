// Simpan tampilan app + data surat yang pernah dibuka, supaya bisa dibaca offline.
const SHELL = 'quran-shell-v2';
const DATA = 'quran-data-v1';
const FILES = ['./', 'index.html', 'manifest.json', 'icon.svg'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(FILES)));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys =>
    Promise.all(keys.filter(k => k !== SHELL && k !== DATA).map(k => caches.delete(k)))
  ));
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  // Audio tidak disimpan (ukurannya besar)
  if (/\.mp3($|\?)/i.test(url.pathname)) return;

  // Data Al-Quran & font: ambil dari cache dulu, perbarui di belakang layar
  if (url.hostname === 'equran.id' || url.hostname.includes('fonts.g')) {
    e.respondWith(caches.open(DATA).then(async c => {
      const hit = await c.match(e.request);
      const net = fetch(e.request).then(r => { if (r.ok || r.type === 'opaque') c.put(e.request, r.clone()); return r; });
      if (hit) { net.catch(() => {}); return hit; }
      return net;
    }));
    return;
  }

  // File app: ambil versi terbaru dari jaringan, pakai cache kalau offline
  if (url.origin === location.origin) {
    e.respondWith(
      fetch(e.request)
        .then(r => { if (r.ok) { const c = r.clone(); caches.open(SHELL).then(x => x.put(e.request, c)); } return r; })
        .catch(() => caches.match(e.request, { ignoreSearch: true }).then(hit => hit || caches.match('index.html')))
    );
  }
});
