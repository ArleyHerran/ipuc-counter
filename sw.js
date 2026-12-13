/* =========================================================
   Service Worker — Conteo IPUC
   IMPORTANTE: cada vez que cambies cualquier archivo de la app,
   sube VERSION (ej. 2.0.1). Así los usuarios verán "Actualizar".
   ========================================================= */
const VERSION = '2.1.0';
const CACHE = 'conteo-ipuc-' + VERSION;

const ASSETS = [
  './',
  './index.html',
  './style.css',
  './script.js',
  './manifest.webmanifest',
  './logoIpuc.png',
  './img/cards/hermanos.png',
  './img/cards/hermanas.png',
  './img/cards/ninos.png',
  './img/cards/amigos.png',
  ...[
    'red_heart', 'sparkling_heart', 'two_hearts', 'beating_heart', 'broken_heart',
    'cherry_blossom', 'blossom', 'hibiscus', 'tulip', 'rose', 'sunflower', 'wilted_flower', 'fallen_leaf',
    'star', 'glowing_star', 'sparkles', 'dizzy',
    'dove', 'white_heart', 'leaf_fluttering_in_wind',
    'party_popper', 'confetti_ball', 'balloon', 'dashing_away',
  ].map(n => `./img/fx/${n}.png`),
  './clic.mp3',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
];

// Descarga todo de una vez (sin usar caché HTTP vieja)
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE).then(cache =>
      cache.addAll(ASSETS.map(url => new Request(url, { cache: 'reload' })))
    )
  );
});

// Borra versiones anteriores y toma el control
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('conteo-ipuc-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', event => {
  const d = event.data || {};
  if (d.type === 'SKIP_WAITING') self.skipWaiting();
  if (d.type === 'GET_VERSION' && event.source) event.source.postMessage({ type: 'VERSION', version: VERSION });
});

// Primero caché (instantáneo y 100% offline); red solo si falta algo
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    event.respondWith(
      caches.match('./index.html', { cacheName: CACHE }).then(r => r || fetch(req))
    );
    return;
  }

  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then(cached => {
      if (cached) return cached;
      return fetch(req).then(res => {
        if (res && res.ok && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(req, copy));
        }
        return res;
      });
    })
  );
});
