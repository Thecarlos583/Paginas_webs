// Guarda la app en el teléfono para que abra sin internet. publicar.py sube VERSION en cada publicación.
const VERSION = 'dt-57-3';
const ARCHIVOS = ['./', 'index.html', 'crear-enlace.html', 'estilos.css', 'manifest.json',
  'js/base.js', 'js/datos.js', 'js/tienda.js', 'js/panel.js', 'js/eventos.js', 'js/arranque.js',
  'fuentes/anton.woff2', 'fuentes/instrument-sans.woff2',
  'iconos/icono-192.png', 'iconos/icono-512.png', 'iconos/icono-maskable-512.png', 'iconos/apple-touch-icon.png', 'iconos/favicon-48.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(ARCHIVOS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return; // la tasa del BCV va directo a internet
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then((r) => r || fetch(e.request).catch(() =>
      e.request.mode === 'navigate' ? caches.match('index.html') : Response.error()))
  );
});
