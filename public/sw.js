// Akkad Field Review – offline support.
// On install it saves every page and the files they need, so the app opens with no internet.
const VERSION = 'v11';
const CACHE = 'akkad-' + VERSION;
const PAGES = ['/', '/login', '/check', '/reviews', '/review', '/chemicals', '/team', '/me', '/admin', '/join'];
const FILES = ['/products/midos-energy-forte.webp', '/products/mayaimida-200-sc.webp', '/products/roach-bait.webp', '/products/sharda-lambda.webp', '/products/sindoxa-cockroach-gel.webp', '/products/sindoxa-ants-gel.webp', '/products/glue-trap.webp', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png', '/icons/apple-touch-icon.png'];

async function precache() {
  const cache = await caches.open(CACHE);
  await cache.addAll(FILES).catch(() => {});
  const assets = new Set();
  for (const page of PAGES) {
    try {
      const res = await fetch(page, { cache: 'no-store' });
      if (!res.ok) continue;
      const html = await res.clone().text();
      await cache.put(page, res);
      for (const m of html.matchAll(/\/_next\/static\/[^"'\s)\\]+/g)) assets.add(m[0]);
    } catch {}
  }
  await Promise.all([...assets].map(a => cache.add(a).catch(() => {})));
}

self.addEventListener('install', e => { e.waitUntil(precache().then(() => self.skipWaiting())); });

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('akkad-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  // Pages: try the network (fresh version), fall back to the saved page offline
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(url.pathname, copy)); }
      return res;
    }).catch(async () => (await caches.match(url.pathname)) || (await caches.match('/')) ));
    return;
  }

  // Next.js page data requests (RSC): network, then saved copy
  if (url.searchParams.has('_rsc') || req.headers.get('RSC')) {
    e.respondWith(fetch(req).catch(async () => (await caches.match(req, { ignoreSearch: true })) || Response.error()));
    return;
  }

  // Built files, icons, fonts: saved copy first, then network
  if (url.pathname.startsWith('/_next/static/') || url.pathname.startsWith('/icons/') || url.pathname.startsWith('/products/') || url.pathname.startsWith('/_next/image')) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    })));
  }
});
