/* Service worker sencillo: guarda las páginas de la agencia para abrir rápido.
   Páginas: primero la red (para ver siempre lo último) y, sin conexión, la copia guardada.
   CSS, JS e íconos: la copia guardada (cambian de nombre con ?v= en cada versión).
   Fotos y videos de otros sitios: no se tocan (los maneja el navegador). */
var CACHE = "agencia-3485de3f";
var ARCHIVOS = ["./", "index.html", "paquetes.html", "servicios.html", "grupos.html", "cotizar.html", "contacto.html", "creditos.html", "asesores.html", "requisitos.html", "paquete-los-roques.html", "paquete-canaima-salto-angel.html", "paquete-isla-de-margarita.html", "paquete-china.html", "paquete-estados-unidos.html", "paquete-canada.html", "paquete-viento-del-egeo.html", "paquete-turkiye-y-grecia.html", "paquete-maravillas-turkiye-y-grecia.html", "paquete-libano.html", "paquete-dubai.html", "paquete-gran-sabana.html", "paquete-merida-andes.html", "paquete-morrocoy.html", "paquete-punta-cana.html", "paquete-curazao.html", "paquete-cartagena.html", "paquete-cusco-machu-picchu.html", "paquete-madrid-paris.html", "excursion-buenos-aires.html", "excursion-museo-del-louvre.html", "excursion-helicoptero-nueva-york.html", "excursion-museos-vaticanos.html", "excursion-londres-al-completo.html", "estilos.css?v=3485de3f", "sitio.js?v=3485de3f", "manifest.webmanifest", "img/favicon-32.png"];

self.addEventListener("install", function (ev) {
  ev.waitUntil(
    caches.open(CACHE).then(function (c) {
      return Promise.all(ARCHIVOS.map(function (a) { return c.add(a).catch(function () {}); }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (ev) {
  ev.waitUntil(
    caches.keys().then(function (ks) {
      return Promise.all(ks.filter(function (k) { return k.indexOf("agencia-") === 0 && k !== CACHE; })
        .map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (ev) {
  var req = ev.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin !== location.origin) return;
  // el panel y su API (módulo de Novedades) siempre van directo a la red
  if (/^\/(?:api\/|panel(?:\/|$))/.test(url.pathname)) return;
  var esPagina = req.mode === "navigate" || /\.html$|\/$/.test(url.pathname);
  if (esPagina) {
    ev.respondWith(
      fetch(req).then(function (r) {
        var copia = r.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copia); });
        return r;
      }).catch(function () {
        return caches.match(req, { ignoreSearch: true }).then(function (r) { return r || caches.match("./index.html"); });
      })
    );
    return;
  }
  ev.respondWith(
    caches.match(req).then(function (r) {
      return r || fetch(req).then(function (resp) {
        if (resp.ok) { var copia = resp.clone(); caches.open(CACHE).then(function (c) { c.put(req, copia); }); }
        return resp;
      });
    })
  );
});
