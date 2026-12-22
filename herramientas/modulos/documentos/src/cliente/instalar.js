/* Instalar aplicación: módulo de la skill webs-carlos (assets/instalar-app). Sin librerías.
   Va en el <head> con defer. Los datos de cada web llegan en los atributos del <script>:
     data-nombre  nombre de la aplicación            data-enlace  dirección que se comparte (la página /app)
     data-sw      service worker, junto a este archivo  data-alcance  su alcance (opcional)
     data-icono   ícono que sale en la guía          data-texto   texto para compartir
     data-nota    línea extra al final de la guía (opcional)
   En la página:
     [data-app-instalar]   botón: solo se ve donde de verdad se puede instalar
     [data-app-compartir]  botón: hoja de compartir del teléfono, o WhatsApp si no existe
     [data-app-copiar]     botón: copia el enlace
     [data-app-guia]       aquí se dibuja la guía del iPhone
     [data-app-selector]   selector iPhone / Android / Computadora, con sus pasos (la usa la página /app).
                           Si se crea después de cargar la página: InstalarApp.selector(nodo)
   El estado queda en <html data-app="…">: puede, iphone, interno, instalada o no. */
(function () {
  "use strict";
  var raiz = document.documentElement, yo = document.currentScript, D = (yo && yo.dataset) || {};
  var ua = navigator.userAgent, aviso = null, tNota, cuantos = 0;

  var esIPad = /iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  var esIOS = esIPad || /iPhone|iPod/.test(ua);
  // En iPhone solo Safari instala: los navegadores internos (WhatsApp, Instagram…) no traen «Version/» o dicen quiénes son.
  var esSafari = esIOS && /Version\//.test(ua) && /Safari\//.test(ua) &&
    !/CriOS|FxiOS|EdgiOS|EdgA|OPiOS|OPT\/|GSA\/|DuckDuckGo|YaBrowser|Instagram|FBAN|FBAV|FB_IAB|WhatsApp|Line\/|TikTok|musical_ly|BytedanceWebview|Snapchat|Twitter|Pinterest|LinkedInApp/.test(ua);

  function comoApp() {
    return navigator.standalone === true || ["standalone", "minimal-ui", "fullscreen", "window-controls-overlay"].some(function (m) {
      return window.matchMedia && matchMedia("(display-mode: " + m + ")").matches;
    });
  }
  function estado() {
    if (comoApp()) return "instalada";
    if (esIOS) return esSafari ? "iphone" : "interno";
    return aviso ? "puede" : "no";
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
  function guia() {
    var dib = dibujos();
    return '<ol class="ia-pasos">' + PASOS.map(function (p, i) {
      return '<li class="ia-paso">' + dib[i] + '<p><b class="ia-n" aria-hidden="true">' + (i + 1) + "</b><span>" + p[0] + "<small>" + p[1] + "</small></span></p></li>";
    }).join("") + "</ol>";
  }

  /* ---------- selector de dispositivo ---------- */
  var DISPOSITIVOS = [["iphone", "iPhone"], ["android", "Android"], ["pc", "Computadora"]];
  var MIO = esIOS ? "iphone" : /Android/.test(ua) ? "android" : "pc";
  var MENU = {
    android: ["Abra esta página en <strong>Chrome</strong>.", "Toque el menú (los tres puntos de arriba).",
      "Toque <strong>Instalar aplicación</strong> o <strong>Añadir a pantalla de inicio</strong> y confirme."],
    pc: ["Abra esta página en <strong>Chrome</strong> o <strong>Edge</strong>.", "Abra el menú (los tres puntos de arriba).",
      "Elija <strong>Instalar</strong> (en Edge está en <strong>Aplicaciones</strong>) y confirme."],
  };
  function lista(d) { return '<ol class="ia-lista">' + MENU[d].map(function (t) { return "<li>" + t + "</li>"; }).join("") + "</ol>"; }
  function contenido(d) {
    var otro = '<p class="ia-txt">Para instalarla en ese equipo, copie el enlace y ábralo allí.</p>';
    var ya = '<p class="ia-si-ya">Ya la tiene instalada en este equipo.</p>';
    if (d === "iphone") {
      if (d !== MIO) return otro + guia() + copia();
      if (!esSafari) return '<p class="ia-txt">Desde aquí el iPhone no permite instalar. Copie el enlace, péguelo en Safari y siga estos pasos.</p>' + copia() + guia();
      return ya + '<p class="ia-txt">En Safari, siga estos tres pasos.</p>' + guia();
    }
    if (d !== MIO) return otro + lista(d) + copia();
    return ya + '<button type="button" class="ia-btn" data-app-instalar>Instalar aplicación</button>' +
      '<p class="ia-txt ia-si-puede">Toque el botón y confirme.</p><div class="ia-si-no">' + lista(d) + copia() + "</div>";
  }
  function selector(nodo) {
    if (!nodo || nodo.firstElementChild && nodo.querySelector(".ia-seg")) return;
    var grupo = "ia-disp" + (++cuantos);
    nodo.classList.add("ia-sel");
    nodo.innerHTML = '<fieldset class="ia-seg"><legend class="ia-oculto">Elija su dispositivo</legend><span class="ia-ind" aria-hidden="true"></span>' +
      DISPOSITIVOS.map(function (d) { return '<label><input type="radio" name="' + grupo + '" value="' + d[0] + '"><span>' + d[1] + "</span></label>"; }).join("") + "</fieldset>" +
      DISPOSITIVOS.map(function (d) { return '<div class="ia-panel' + (d[0] === MIO ? " ia-mio" : "") + '" data-disp="' + d[0] + '" hidden>' + contenido(d[0]) + "</div>"; }).join("") +
      (D.nota ? '<p class="ia-nota">' + esc(D.nota) + "</p>" : "");
    var seg = nodo.querySelector(".ia-seg");
    function elegir(v) {
      DISPOSITIVOS.forEach(function (d, i) {
        if (d[0] !== v) return;
        seg.style.setProperty("--ia-i", i);
        seg.querySelectorAll("input")[i].checked = true;
      });
      Array.prototype.forEach.call(nodo.querySelectorAll(".ia-panel"), function (p) { p.hidden = p.getAttribute("data-disp") !== v; });
    }
    seg.addEventListener("change", function (ev) { elegir(ev.target.value); });
    elegir(MIO);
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
  function copia() { return '<button type="button" class="ia-btn ia-btn-suave" data-app-copiar>Copiar el enlace</button>'; }
  function abrirGuia() {
    ventana("Instalar en su " + (esIPad ? "iPad" : "iPhone"), guia() + (D.nota ? '<p class="ia-nota">' + esc(D.nota) + "</p>" : ""));
  }
  function abrirInterno() {
    ventana("Ábrala en Safari para instalarla", '<p class="ia-txt">Desde aquí el iPhone no permite instalar aplicaciones. Copie el enlace, abra Safari y péguelo en la barra de arriba.</p>' +
      '<p class="ia-url">' + esc(enlace.replace(/^https?:\/\//, "")) + "</p>" + copia());
  }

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
  function copiar() {
    var listo = function () { decir("Enlace copiado."); };
    var aMano = function () {
      var t = document.createElement("textarea"); t.value = enlace; t.setAttribute("readonly", ""); t.className = "ia-fuera";
      (document.querySelector("dialog.ia-dlg[open]") || document.body).appendChild(t); t.select();
      var ok = false; try { ok = document.execCommand("copy"); } catch (e) { /* nada */ }
      t.remove(); ok ? listo() : decir("Copie esta dirección: " + enlace);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(enlace).then(listo, aMano); else aMano();
  }

  addEventListener("beforeinstallprompt", function (ev) { ev.preventDefault(); aviso = ev; pintar(); });
  addEventListener("appinstalled", function () { aviso = null; pintar("instalada"); decir("Listo. La aplicación quedó instalada."); });
  document.addEventListener("click", function (ev) {
    var b = ev.target.closest && ev.target.closest("[data-app-instalar],[data-app-compartir],[data-app-copiar]");
    if (!b) return;
    ev.preventDefault();
    if (b.hasAttribute("data-app-instalar")) instalar();
    else if (b.hasAttribute("data-app-compartir")) compartir();
    else copiar();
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
