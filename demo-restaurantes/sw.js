// Deja la demostración abierta sin internet. La versión la pone marcar.py en cada publicación.
const VERSION = '116-20261229-1851';
const APP = 'dr-app-' + VERSION, FOTOS = 'dr-fotos-1';
const ARCHIVOS = ['index.html', 'menu.html', 'promociones.html', 'nosotros.html', 'ubicacion.html', 'panel.html', 'recorrido.html', 'crear-enlace.html', 'manifest.json',
  'css/base.css', 'css/sitio.css', 'css/pedido.css', 'css/panel.css', 'css/recorrido.css', 'fuentes/mona-sans.woff2',
  'js/tema.js', 'js/dinero.js', 'js/datos.js', 'js/util.js', 'js/mover.js', 'js/pizza.js', 'js/piezas.js', 'js/marco.js', 'js/sitio.js', 'js/pedido.js', 'js/panel.js', 'js/recorrido.js', 'js/crear.js',
  'iconos/icono-192.png', 'iconos/icono-512.png', 'iconos/apple-touch-icon.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(APP).then((c) => c.addAll(ARCHIVOS.map((a) => new Request(a, { cache: 'reload' })))));
});
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('dr-app-') && k !== APP) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener('message', (e) => { if (e.data === 'ya') self.skipWaiting(); });

// Las fotos quedan guardadas la primera vez que se ven. Se conservan las últimas 160.
async function foto(pedido) {
  const c = await caches.open(FOTOS), g = await c.match(pedido);
  if (g) return g;
  const r = await fetch(pedido);
  if (r.ok) { await c.put(pedido, r.clone()); const k = await c.keys(); if (k.length > 160) await c.delete(k[0]); }
  return r;
}
async function propio(pedido, u) {
  const c = await caches.open(APP);
  const g = await c.match(pedido, { ignoreSearch: true });
  if (g) return g;
  try {
    const r = await fetch(pedido);
    if (r.ok && r.type === 'basic') c.put(u.origin + u.pathname, r.clone()); // datos y logo del negocio
    return r;
  } catch (e) {
    if (pedido.mode === 'navigate') return (await c.match('index.html')) || Response.error();
    throw e;
  }
}
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  if (u.origin === location.origin) {
    if (!u.pathname.startsWith(new URL('./', location).pathname)) return;
    if (u.pathname.endsWith('/')) { e.respondWith(caches.match('index.html').then((r) => r || fetch(e.request))); return; }
    e.respondWith(propio(e.request, u));
  } else if (['images.unsplash.com', 'upload.wikimedia.org', 'thumb.wikimedia.org'].includes(u.hostname)) e.respondWith(foto(e.request));
});
