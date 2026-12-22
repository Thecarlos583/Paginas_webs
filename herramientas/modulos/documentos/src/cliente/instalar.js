/* Instalar aplicación: módulo de la skill webs-carlos (assets/instalar-app). Sin librerías.
   Va en el <head> con defer. Los datos de cada web llegan en los atributos del <script>:
     data-nombre  nombre de la aplicación            data-enlace  dirección que se comparte (la página /app)
     data-sw      service worker, junto a este archivo  data-alcance  su alcance (opcional)
     data-icono   ícono que sale en la guía          data-texto   texto para compartir
     data-nota    línea extra al final de la guía (opcional)
     data-qr      SVG del código QR que se muestra en computadora (opcional)
   En la página:
     [data-app-instalar]   botón «Instalar aplicación»: instala o abre la guía ahí mismo
     [data-app-compartir]  botón: hoja de compartir del teléfono, o WhatsApp si no existe
     [data-app-guia]       aquí se dibuja la guía del iPhone
     [data-app-selector]   pantalla de instalación según el aparato (la usa la página /app): en teléfono solo el botón
                           o la guía; en computadora, el botón y el QR. Si se crea después: InstalarApp.selector(nodo)
   En teléfono, los enlaces a la página /app instalan o abren la guía sin salir de la página.
   El estado queda en <html data-app="…">: puede, iphone, interno (iPhone dentro de otra aplicación), android (sin
   aviso de Chrome), chrome (Android dentro de otra aplicación), instalada o no (computadora sin aviso). */
(function () {
  "use strict";
  var raiz = document.documentElement, yo = document.currentScript, D = (yo && yo.dataset) || {};
  var ua = navigator.userAgent, aviso = null, tNota, cuantos = 0;

  var esIPad = /iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  var esIOS = esIPad || /iPhone|iPod/.test(ua);
  // En iPhone solo Safari instala: los navegadores internos (WhatsApp, Instagram…) no traen «Version/» o dicen quiénes son.
  var esSafari = esIOS && /Version\//.test(ua) && /Safari\//.test(ua) &&
    !/CriOS|FxiOS|EdgiOS|EdgA|OPiOS|OPT\/|GSA\/|DuckDuckGo|YaBrowser|Instagram|FBAN|FBAV|FB_IAB|WhatsApp|Line\/|TikTok|musical_ly|BytedanceWebview|Snapchat|Twitter|Pinterest|LinkedInApp/.test(ua);

  var esAndroid = !esIOS && /Android/.test(ua);
  var enOtra = esAndroid && /; wv\)|Instagram|FBAN|FBAV|FB_IAB|WhatsApp|Line\/|TikTok|musical_ly|BytedanceWebview|Snapchat|LinkedInApp/.test(ua);
  var MIO = esIOS ? "iphone" : esAndroid ? "android" : "pc";

  function comoApp() {
    return navigator.standalone === true || ["standalone", "minimal-ui", "fullscreen", "window-controls-overlay"].some(function (m) {
      return window.matchMedia && matchMedia("(display-mode: " + m + ")").matches;
    });
  }
  function estado() {
    if (comoApp()) return "instalada";
    if (esIOS) return esSafari ? "iphone" : "interno";
    if (enOtra) return "chrome";
    return aviso ? "puede" : esAndroid ? "android" : "no";
  }
  function pintar(fijo) { raiz.setAttribute("data-app", fijo || estado()); }

  function url(x) { try { return new URL(x, (yo && yo.src) || location.href).href; } catch (e) { return x; } }
  var nombre = D.nombre || document.title;
  var enlace = D.enlace ? url(D.enlace) : location.origin + location.pathname;
  var texto = D.texto || "Lleve " + nombre + " en su teléfono. Se instala desde esta página:";

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  /* ---------- la guía del iPhone, dibujada ---------- */
  var COMPARTIR = '<path d="M-5.5 -1H-7.5V10H7.5V-1H5.5"/><path d="M0 4V-10M-4 -6.2 0 -10.2 4 -6.2"/>';
  function dibujos() {
    var ic = url(D.icono || ""), rec = "ia-c" + (++cuantos);
    return [
      // 1. La barra de Safari con Compartir marcado
      '<svg viewBox="0 0 320 84" aria-hidden="true"><rect class="ia-p" x=".75" y="-20" width="318.5" height="103" rx="20"/>' +
      '<rect class="ia-r" x="20" y="13" width="280" height="24" rx="12"/><path class="ia-l" d="M128 25h64"/>' +
      '<g class="ia-t"><path d="M44 54 37 61l7 7M94 54l7 7-7 7"/><path d="M212 54h9a4 4 0 0 1 4 4v10h-9a4 4 0 0 1-4-4zM238 54h-9a4 4 0 0 0-4 4v10h9a4 4 0 0 0 4-4z"/><rect x="272" y="57" width="12" height="12" rx="2.5"/><path d="M276 54h9a2.5 2.5 0 0 1 2.5 2.5V66"/></g>' +
      '<circle class="ia-m" cx="160" cy="61" r="19"/><g class="ia-i" transform="translate(160 61)">' + COMPARTIR + "</g></svg>",
      // 2. El menú con «Añadir a pantalla de inicio» marcado
      '<svg viewBox="0 0 320 84" aria-hidden="true"><rect class="ia-p" x=".75" y=".75" width="318.5" height="103" rx="20"/>' +
      '<path class="ia-l" d="M24 16h112"/><path class="ia-t" d="M286 9.5h12v12h-12z"/><path class="ia-f" d="M12 28h296"/>' +
      '<rect class="ia-m" x="10" y="33" width="300" height="36" rx="12"/><text class="ia-x" x="24" y="56">Añadir a pantalla de inicio</text>' +
      '<g class="ia-i" transform="translate(290 51)"><rect x="-8" y="-8" width="16" height="16" rx="4"/><path d="M0 -4v8M-4 0h8"/></g>' +
      '<path class="ia-l" d="M24 80h88"/></svg>',
      // 3. La ventana de confirmar, con su ícono y «Añadir» marcado
      '<svg viewBox="0 0 320 84" aria-hidden="true"><rect class="ia-p" x=".75" y=".75" width="318.5" height="103" rx="20"/>' +
      '<path class="ia-l" d="M24 22h50"/><rect class="ia-m" x="236" y="8" width="72" height="28" rx="14"/><text class="ia-x ia-xb" x="272" y="27" text-anchor="middle">Añadir</text>' +
      '<path class="ia-f" d="M12 43h296"/>' + (ic ? '<clipPath id="' + rec + '"><rect x="22" y="50" width="30" height="30" rx="7"/></clipPath><image href="' + esc(ic) + '" x="22" y="50" width="30" height="30" clip-path="url(#' + rec + ')"/>' : '<rect class="ia-r" x="22" y="50" width="30" height="30" rx="7"/>') +
      '<text class="ia-x ia-xn" x="64" y="70">' + esc(nombre.length > 26 ? nombre.slice(0, 25) + "…" : nombre) + "</text></svg>",
    ];
  }
  var PASOS = [
    ["Toque <strong>Compartir</strong> en Safari.", "Si no lo ve, toque primero los tres puntos."],
    ["Baje y toque <strong>Añadir a pantalla de inicio</strong>.", "En algunos teléfonos dice «Agregar a inicio»."],
    ["Toque <strong>Añadir</strong>, arriba a la derecha.", "También puede decir «Agregar»."],
  ];
  function guia(dib, pasos) {
    dib = dib || dibujos();
    return '<ol class="ia-pasos">' + (pasos || PASOS).map(function (p, i) {
      return '<li class="ia-paso">' + dib[i] + '<p><b class="ia-n" aria-hidden="true">' + (i + 1) + "</b><span>" + p[0] + (p[1] ? "<small>" + p[1] + "</small>" : "") + "</span></p></li>";
    }).join("") + "</ol>";
  }

  /* ---------- la guía de Android, dibujada ---------- */
  function dibujosAndroid() {
    var dir = esc(corto());
    var caja = '<svg viewBox="0 0 320 84" aria-hidden="true"><rect class="ia-p" x=".75" y=".75" width="318.5" height="103" rx="20"/>';
    var puntos = '<g class="ia-pt"><circle cx="292" cy="28" r="2.6"/><circle cx="292" cy="37" r="2.6"/><circle cx="292" cy="46" r="2.6"/></g>';
    return [
      // 1. La dirección escrita en Chrome
      caja + '<path class="ia-l" d="M24 17h40"/><rect class="ia-m" x="12" y="32" width="296" height="40" rx="20"/><text class="ia-x" x="160" y="57" text-anchor="middle"' +
      (dir.length > 34 ? ' textLength="268" lengthAdjust="spacingAndGlyphs"' : "") + ">" + dir + "</text></svg>",
      // 2. Los tres puntos, arriba a la derecha
      caja + '<rect class="ia-r" x="16" y="21" width="244" height="32" rx="16"/><path class="ia-l" d="M34 37h120"/><circle class="ia-m" cx="292" cy="37" r="20"/>' + puntos +
      '<path class="ia-f" d="M12 66h296"/></svg>',
      // 3. El menú con «Instalar aplicación» marcado
      caja + '<path class="ia-l" d="M24 16h112"/><path class="ia-f" d="M12 28h296"/><rect class="ia-m" x="10" y="33" width="300" height="36" rx="12"/><text class="ia-x" x="24" y="56">Instalar aplicación</text>' +
      '<g class="ia-i" transform="translate(290 51)"><path d="M0 -8V4M-5 -1 0 4 5 -1M-7 8H7"/></g><path class="ia-l" d="M24 80h88"/></svg>',
    ];
  }
  var PASOS_ANDROID = [
    ["Abra esta página en <strong>Chrome</strong>.", ""],
    ["Toque el menú: los <strong>tres puntos</strong> de arriba.", ""],
    ["Toque <strong>Instalar aplicación</strong> y confirme.", "También puede decir «Añadir a pantalla de inicio»."],
  ];

  /* ---------- pantalla de instalación, según el aparato ---------- */
  var EN_SAFARI = "Toque los <strong>tres puntos</strong> y elija <strong>Abrir en Safari</strong>.";
  function corto() { return enlace.replace(/^https?:\/\//, "").replace(/\/$/, ""); }
  function boton() { return '<button type="button" class="ia-btn ia-grande" data-app-instalar>Instalar aplicación</button>'; }
  function guiaAndroid() { return guia(dibujosAndroid(), PASOS_ANDROID); }
  function aChrome() {
    var u = new URL(enlace, location.href);
    return '<a class="ia-btn ia-grande" href="intent://' + esc(u.host + u.pathname) + "#Intent;scheme=" + u.protocol.slice(0, -1) +
      ";package=com.android.chrome;S.browser_fallback_url=" + encodeURIComponent(u.href) + ';end">Abrir en Chrome</a>';
  }
  function contenido() {
    var ya = '<p class="ia-si-ya">Ya la tiene instalada en este equipo.</p>';
    if (MIO === "iphone") return ya + (esSafari ? boton() : '<p class="ia-txt">' + EN_SAFARI + "</p>");
    if (MIO === "android") {
      if (enOtra) return ya + aChrome();
      return ya + '<div class="ia-si-puede">' + boton() + '</div><div class="ia-si-no">' + guiaAndroid() + "</div>";
    }
    return ya + '<div class="ia-si-puede">' + boton() + "</div>" +
      '<div class="ia-si-no"><p class="ia-txt">En Chrome o Edge, abra el menú (los tres puntos) y elija <strong>Instalar</strong>.</p></div>' +
      (D.qr ? '<figure class="ia-qr"><img src="' + esc(url(D.qr)) + '" width="220" height="220" alt="Código QR de ' + esc(corto()) + '"><figcaption>Escanéelo con su teléfono.</figcaption></figure>' : "");
  }
  function selector(nodo) {
    if (!nodo || nodo.querySelector(".ia-panel")) return;
    nodo.classList.add("ia-sel");
    nodo.innerHTML = '<div class="ia-panel" data-disp="' + MIO + '">' + contenido() + "</div>" + (D.nota ? '<p class="ia-nota">' + esc(D.nota) + "</p>" : "");
    var img = nodo.querySelector(".ia-qr img");
    if (img) img.addEventListener("error", function () { img.parentNode.remove(); });
  }

  /* ---------- ventana ---------- */
  function ventana(titulo, html) {
    var viejo = document.querySelector(".ia-dlg"); if (viejo) viejo.remove();
    var d = document.createElement("dialog"), antes = document.activeElement;
    d.className = "ia-dlg"; d.setAttribute("aria-labelledby", "ia-tit");
    d.innerHTML = '<div class="ia-in"><div class="ia-cab"><h2 id="ia-tit">' + esc(titulo) + '</h2><button type="button" class="ia-x-btn" aria-label="Cerrar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>' + html + "</div>";
    d.addEventListener("click", function (ev) { if (ev.target === d || ev.target.closest(".ia-x-btn")) d.close(); });
    d.addEventListener("close", function () { d.remove(); if (antes && antes.focus) antes.focus(); });
    document.body.appendChild(d);
    if (d.showModal) d.showModal(); else d.setAttribute("open", "");
    return d;
  }
  function abrirGuia() {
    ventana("Instalar en su " + (esIPad ? "iPad" : "iPhone"), guia() + (D.nota ? '<p class="ia-nota">' + esc(D.nota) + "</p>" : ""));
  }
  function abrirInterno() { ventana("Ábrala en Safari para instalarla", '<p class="ia-txt">' + EN_SAFARI + "</p>"); }

  function decir(t) {
    var n = document.querySelector(".ia-nota-flota");
    if (!n) { n = document.createElement("p"); n.className = "ia-nota-flota"; n.setAttribute("role", "status"); }
    (document.querySelector("dialog.ia-dlg[open]") || document.body).appendChild(n);
    n.textContent = ""; requestAnimationFrame(function () { n.textContent = t; n.classList.add("ver"); });
    clearTimeout(tNota); tNota = setTimeout(function () { n.classList.remove("ver"); }, 3200);
  }

  /* ---------- acciones ---------- */
  function instalar() {
    var e = estado();
    if (e === "iphone") return abrirGuia();
    if (e === "interno") return abrirInterno();
    if (e === "chrome") return ventana("Ábrala en Chrome para instalarla", aChrome());
    if (e === "android") return ventana("Instalar en su teléfono", guiaAndroid());
    if (e === "instalada") return decir("Ya la tiene instalada.");
    if (!aviso) return;
    var a = aviso; aviso = null;
    a.prompt();
    a.userChoice.then(function (r) { if (r.outcome === "accepted") pintar("instalada"); else pintar(); });
  }
  function compartir() {
    if (navigator.share) {
      navigator.share({ title: nombre, text: texto, url: enlace }).catch(function (e) { if (e && e.name !== "AbortError") porWhatsApp(); });
    } else porWhatsApp();
  }
  function porWhatsApp() { window.open("https://wa.me/?text=" + encodeURIComponent(texto + " " + enlace), "_blank", "noopener"); }
  addEventListener("beforeinstallprompt", function (ev) { ev.preventDefault(); aviso = ev; pintar(); });
  addEventListener("appinstalled", function () { aviso = null; pintar("instalada"); decir("Listo. La aplicación quedó instalada."); });
  function ruta(x) { return x.replace(/(index\.html)?\/?$/, ""); }
  document.addEventListener("click", function (ev) {
    if (!ev.target.closest) return;
    var b = ev.target.closest("[data-app-instalar],[data-app-compartir]");
    if (b) {
      ev.preventDefault();
      if (b.hasAttribute("data-app-instalar")) instalar(); else compartir();
      return;
    }
    // En teléfono, «Descargar la aplicación» instala ahí mismo en vez de llevar a otra página
    var a = MIO !== "pc" && ev.target.closest("a[href]");
    if (!a) return;
    var app = ruta(new URL(url("app")).pathname);
    if (/\/app$/.test(app) && a.host === location.host && ruta(a.pathname) === app && ruta(location.pathname) !== app) {
      ev.preventDefault();
      instalar();
    }
  });
  if (window.matchMedia) {
    var mq = matchMedia("(display-mode: standalone)");
    if (mq.addEventListener) mq.addEventListener("change", function () { pintar(); });
  }
  pintar();

  if (D.sw && "serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
    addEventListener("load", function () {
      navigator.serviceWorker.register(url(D.sw), D.alcance ? { scope: D.alcance } : undefined).catch(function () { /* la página sigue igual */ });
    });
  }
  function ponerGuias() {
    Array.prototype.forEach.call(document.querySelectorAll("[data-app-guia]"), function (n) { n.innerHTML = guia(); });
    Array.prototype.forEach.call(document.querySelectorAll("[data-app-selector]"), selector);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", ponerGuias); else ponerGuias();

  window.InstalarApp = { estado: estado, instalar: instalar, compartir: compartir, selector: selector };
})();
