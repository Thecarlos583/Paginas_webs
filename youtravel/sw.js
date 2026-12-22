/* Service worker mínimo (webs-carlos, assets/instalar-app). No guarda nada: todas las páginas van a la red.
   Solo hace dos cosas: que el navegador reconozca la aplicación y, si no hay internet, mostrar un aviso con «Reintentar».
   Versión bfe3f6d4 */
var FUERA = ["/admin", "/panel", "/api"];      // rutas que este archivo nunca toca (paneles, API)
var LIMPIAR = ["agencia-"];  // cachés de versiones viejas de esta misma web, que se borran
var SIN_RED = "<!DOCTYPE html><html lang=\"es\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width, initial-scale=1, viewport-fit=cover\"><meta name=\"theme-color\" content=\"#0B1C23\"><title>Sin conexión</title><style>body{margin:0;min-height:100vh;min-height:100dvh;display:grid;place-content:center;justify-items:center;gap:20px;padding:24px;box-sizing:border-box;background:#FAF9F7;color:#0B1C23;font:400 18px/1.45 system-ui,\"Segoe UI\",sans-serif;text-align:center}h1{margin:0;font-size:26px;line-height:1.2}p{margin:0;max-width:22em}button{min-height:50px;padding:0 28px;border:0;border-radius:14px;background:#0B7F8C;color:#FFFFFF;font:700 17px/1 inherit;font-family:inherit;cursor:pointer}button:focus-visible{outline:3px solid #0B1C23;outline-offset:3px}</style></head><body><h1>Sin conexión</h1><p>Vuelva a intentarlo.</p><button type=\"button\" onclick=\"location.reload()\">Reintentar</button><script>addEventListener(\"online\",function(){location.reload()})</script></body></html>";

self.addEventListener("install", function () { self.skipWaiting(); });
self.addEventListener("activate", function (ev) {
  ev.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return LIMPIAR.some(function (p) { return k.indexOf(p) === 0; }); })
      .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (ev) {
  var req = ev.request;
  if (req.mode !== "navigate" || req.method !== "GET") return;
  var ruta = new URL(req.url).pathname;
  if (FUERA.some(function (f) { return ruta === f || ruta.indexOf(f + "/") === 0; })) return;
  ev.respondWith(fetch(req).catch(function () {
    return new Response(SIN_RED, { status: 503, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
  }));
});
