/* BM Travel · build 82-20261215-2213 */
(function () {
  "use strict";
  var raiz = document.documentElement;
  raiz.classList.add("js");
  var WA = raiz.getAttribute("data-wa") || "";
  var NOMBRE = raiz.getAttribute("data-nombre") || "";
  var reducir = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function safe(fn, n) { try { fn(); } catch (e) { if (window.console) console.warn("[" + n + "]", e); } }
  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  function enlaceWa(msg) { return "https://wa.me/" + WA + "?text=" + encodeURIComponent(msg); }
  function miles(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "."); }
  function km(la1, lo1, la2, lo2) {
    var r = 6371, p1 = la1 * Math.PI / 180, p2 = la2 * Math.PI / 180, dp = p2 - p1, dl = (lo2 - lo1) * Math.PI / 180;
    var a = Math.sin(dp / 2) * Math.sin(dp / 2) + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) * Math.sin(dl / 2);
    return Math.round(2 * r * Math.asin(Math.sqrt(a)) / 10) * 10;
  }

  /* entrada de la portada, una sola vez */
  function initEntrada() {
    if (reducir || !$(".portada")) return;
    raiz.classList.add("entra");
    setTimeout(function () { raiz.classList.remove("entra"); }, 2600);
  }

  /* telón entre páginas (X02) */
  function initTelon() {
    var telon = $(".telon");
    if (!telon || reducir) return;
    document.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest("a[href]");
      if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (a.target === "_blank" || a.hasAttribute("download")) return;
      var href = a.getAttribute("href");
      if (!href || href.charAt(0) === "#" || /^(https?:|mailto:|tel:)/i.test(href)) return;
      if (a.pathname === location.pathname && a.hash) return;
      e.preventDefault();
      var barra = $(".barra");
      var mapa = { "index.html": 0, "destinos.html": 1, "paquetes.html": 3 };
      var nom = href.split("?")[0].split("#")[0];
      if (barra) barra.style.setProperty("--i", nom in mapa ? mapa[nom] : (nom.indexOf("paquete-") === 0 ? 3 : 4));
      try { sessionStorage.setItem("telon", "1"); } catch (x) {}
      telon.classList.add("sube");
      setTimeout(function () { location.href = a.href; }, 300);
    });
    window.addEventListener("pageshow", function () { telon.classList.remove("sube"); });
  }

  /* menú del teléfono */
  function initMenu() {
    var b = $(".barra-menu"), p = $("#menu-panel");
    if (!b || !p) return;
    function cerrar() { p.hidden = true; b.setAttribute("aria-expanded", "false"); }
    b.addEventListener("click", function (e) {
      e.stopPropagation();
      var abrir = p.hidden;
      p.hidden = !abrir;
      b.setAttribute("aria-expanded", abrir ? "true" : "false");
      if (abrir) { var l = $("a", p); if (l) l.focus({ preventScroll: true }); }
    });
    document.addEventListener("click", function (e) { if (!p.hidden && !p.contains(e.target)) cerrar(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !p.hidden) { cerrar(); b.focus(); } });
  }

  /* contadores de viajeros */
  function initPasos() {
    $$(".paso").forEach(function (g) {
      var out = $(".paso-v", g), menos = $('[data-paso="-1"]', g), mas = $('[data-paso="1"]', g);
      function pintar() { var v = +out.textContent; menos.disabled = v <= 1; mas.disabled = v >= 20; }
      $$(".paso-b", g).forEach(function (b) {
        b.addEventListener("click", function () {
          var v = Math.min(20, Math.max(1, (+out.textContent) + (+b.getAttribute("data-paso"))));
          out.textContent = v; pintar();
          g.dispatchEvent(new Event("cambio", { bubbles: true }));
        });
      });
      pintar();
    });
  }

  function frase(destino, mes, n, salida, extra, nombre) {
    var m = "Hola, " + NOMBRE + ".";
    if (nombre) m += " Mi nombre es " + nombre + ".";
    m += destino ? (destino === "otro destino" ? " Quisiera cotizar un viaje a otro destino" : " Quisiera cotizar un viaje a " + destino)
                 : " Quisiera ideas para un viaje";
    if (mes) m += " en " + mes;
    m += " para " + n + (n == 1 ? " persona." : " personas.");
    if (salida) m += " Preferiría salir desde " + salida + ".";
    if (extra) m += " " + extra;
    return m;
  }

  /* buscador de la portada */
  function initBuscador() {
    var f = $("#buscador");
    if (!f) return;
    var dest = $("#bus-destino"), mes = $("#bus-mes"), n = $("#bus-viajeros"), a = $("#bus-wa");
    function armar() { a.href = enlaceWa(frase(dest.value, mes.value, +n.textContent)); }
    f.addEventListener("change", armar);
    f.addEventListener("cambio", armar);
    f.addEventListener("submit", function (e) { e.preventDefault(); armar(); window.open(a.href, "_blank", "noopener"); });
    $$(".rap", f).forEach(function (b) {
      b.setAttribute("aria-pressed", "false");
      b.addEventListener("click", function () {
        dest.value = b.getAttribute("data-destino");
        $$(".rap", f).forEach(function (o) { o.setAttribute("aria-pressed", o === b ? "true" : "false"); });
        armar();
      });
    });
    dest.addEventListener("change", function () {
      $$(".rap", f).forEach(function (o) { o.setAttribute("aria-pressed", o.getAttribute("data-destino") === dest.value ? "true" : "false"); });
    });
    armar();
  }

  /* pasaporte que se sella (escena firma) */
  function initPasaporte() {
    var pp = $("#pp");
    if (!pp) return;
    var libro = $(".pp-libro", pp), izq = $(".pp-izq", pp), der = $(".pp-der", pp);
    var tabs = $$(".pt"), tpls = {};
    $$(".pp-tpl").forEach(function (t) { tpls[t.getAttribute("data-i")] = t; });
    var actual = 0, ocupado = false, pendiente = null;
    var ancho = window.matchMedia("(min-width: 900px)");
    function partes(i) {
      var c = tpls[i].content;
      return { izq: $(".izq", c).innerHTML, der: $(".der", c).innerHTML };
    }
    function sellar() {
      var s = $(".pp-sello", der);
      if (!s || reducir) return;
      s.classList.remove("sella"); der.classList.remove("golpe");
      void s.offsetWidth;
      s.classList.add("sella"); der.classList.add("golpe");
    }
    function marcar(i) {
      tabs.forEach(function (t, k) {
        t.setAttribute("aria-selected", k === i ? "true" : "false");
        t.tabIndex = k === i ? 0 : -1;
      });
      pp.setAttribute("aria-labelledby", "pt-" + i);
    }
    function ir(i) {
      if (ocupado) { pendiente = i; return; }
      if (i === actual || !tpls[i]) return;
      var nuevo = partes(i);
      marcar(i);
      actual = i;
      if (reducir) { izq.innerHTML = nuevo.izq; der.innerHTML = nuevo.der; return; }
      ocupado = true;
      var hoja = document.createElement("div");
      hoja.className = "pp-hoja";
      var dosPaginas = ancho.matches;
      var base = dosPaginas ? der : libro;
      hoja.style.left = base.offsetLeft + "px";
      hoja.style.top = base.offsetTop + "px";
      hoja.style.width = base.offsetWidth + "px";
      hoja.style.height = base.offsetHeight + "px";
      var frente = document.createElement("div");
      frente.className = "pp-cara pp-pag" + (dosPaginas ? " pp-der" : "");
      frente.innerHTML = dosPaginas ? der.innerHTML : libro.innerHTML;
      if (!dosPaginas) frente.style.display = "grid";
      hoja.appendChild(frente);
      if (dosPaginas) {
        var dorso = document.createElement("div");
        dorso.className = "pp-cara pp-pag pp-izq pp-dorso";
        dorso.innerHTML = nuevo.izq;
        hoja.appendChild(dorso);
      }
      $$("[id]", hoja).forEach(function (n) { n.removeAttribute("id"); });
      der.innerHTML = nuevo.der;
      if (!dosPaginas) izq.innerHTML = nuevo.izq;
      var s = $(".pp-sello", der); if (s) s.style.opacity = "0";
      libro.appendChild(hoja);
      void hoja.offsetWidth;
      hoja.classList.add("pasa");
      var listo = false;
      function fin() {
        if (listo) return; listo = true;
        if (dosPaginas) izq.innerHTML = nuevo.izq;
        if (hoja.parentNode) hoja.parentNode.removeChild(hoja);
        var s2 = $(".pp-sello", der); if (s2) s2.style.opacity = "";
        sellar();
        ocupado = false;
        if (pendiente !== null) { var j = pendiente; pendiente = null; ir(j); }
      }
      hoja.addEventListener("transitionend", fin);
      setTimeout(fin, 820);
    }
    tabs.forEach(function (t, k) {
      t.addEventListener("click", function () { ir(k); });
      t.addEventListener("keydown", function (e) {
        var d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        if (e.key === "Home") d = -k; if (e.key === "End") d = tabs.length - 1 - k;
        if (d === undefined) return;
        e.preventDefault();
        var j = (k + d + tabs.length) % tabs.length;
        tabs[j].focus(); ir(j);
      });
    });
  }

  /* carrusel de destinos */
  function initCarrusel() {
    var car = $("#car-destinos");
    if (!car) return;
    var bs = $$(".car-b");
    function paso() { var c = $(".dc", car); return c ? c.getBoundingClientRect().width + 16 : 300; }
    function estado() {
      var max = car.scrollWidth - car.clientWidth - 4;
      bs.forEach(function (b) { b.disabled = (+b.getAttribute("data-car") < 0) ? car.scrollLeft <= 4 : car.scrollLeft >= max; });
    }
    bs.forEach(function (b) {
      b.addEventListener("click", function () {
        car.scrollBy({ left: paso() * (+b.getAttribute("data-car")) * 2, behavior: reducir ? "auto" : "smooth" });
        setTimeout(estado, 450);
      });
    });
    car.addEventListener("scroll", function () { window.requestAnimationFrame(estado); }, { passive: true });
    car.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); car.scrollBy({ left: paso() * (e.key === "ArrowRight" ? 1 : -1), behavior: "auto" }); }
    });
    /* arrastre con el mouse */
    var abajo = false, x0 = 0, s0 = 0, movio = false;
    car.addEventListener("pointerdown", function (e) { if (e.pointerType !== "mouse") return; abajo = true; movio = false; x0 = e.clientX; s0 = car.scrollLeft; });
    window.addEventListener("pointermove", function (e) { if (!abajo) return; var d = e.clientX - x0; if (Math.abs(d) > 5) { movio = true; car.style.scrollSnapType = "none"; car.scrollLeft = s0 - d; } });
    window.addEventListener("pointerup", function () { if (!abajo) return; abajo = false; car.style.scrollSnapType = ""; });
    car.addEventListener("click", function (e) { if (movio) { e.preventDefault(); movio = false; } }, true);
    estado();
  }

  /* rutas: el punto de salida redibuja la carta (novedad) */
  function proyectar(svg) {
    var p = (svg.getAttribute("data-proj") || "").split(",").map(Number);
    return function (la, lo) { return [(lo - p[0]) / (p[1] - p[0]) * p[4], (p[3] - la) / (p[3] - p[2]) * p[5]]; };
  }
  function arco(x0, y0, x1, y1) {
    var mx = (x0 + x1) / 2, my = (y0 + y1) / 2, dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1;
    var nx = -dy / L, ny = dx / L; if (ny > 0) { nx = -nx; ny = -ny; }
    var k = .22 * L;
    return "M" + x0.toFixed(1) + "," + y0.toFixed(1) + " Q" + (mx + nx * k).toFixed(1) + "," + (my + ny * k).toFixed(1) + " " + x1.toFixed(1) + "," + y1.toFixed(1);
  }
  function initRutas() {
    var grupos = $$(".chips-ori");
    if (!grupos.length) return;
    function elegir(chip) {
      var cod = chip.getAttribute("data-ori"), la = +chip.getAttribute("data-lat"), lo = +chip.getAttribute("data-lon"), nom = chip.getAttribute("data-nombre");
      $$(".chip-ori").forEach(function (c) { c.setAttribute("aria-pressed", c.getAttribute("data-ori") === cod ? "true" : "false"); });
      $$("svg.carta").forEach(function (svg) {
        var P = proyectar(svg), o = P(la, lo);
        $$(".c-ori", svg).forEach(function (g) { g.classList.toggle("es-activo", g.getAttribute("data-ori") === cod); });
        $$(".c-ruta", svg).forEach(function (r, k) {
          var d = P(+r.getAttribute("data-lat"), +r.getAttribute("data-lon"));
          r.classList.add("cambia");
          r.setAttribute("d", arco(o[0], o[1], d[0], d[1]));
          setTimeout(function () { r.classList.remove("cambia"); }, reducir ? 0 : 30 + k * 35);
        });
      });
      $$(".distancias li").forEach(function (li) {
        var n = $("[data-km]", li);
        if (n) n.textContent = miles(km(la, lo, +li.getAttribute("data-lat"), +li.getAttribute("data-lon")));
      });
      $$("[data-km-uno]").forEach(function (n) { n.textContent = miles(km(la, lo, +n.getAttribute("data-lat"), +n.getAttribute("data-lon"))); });
      $$("[data-ori-nombre]").forEach(function (n) { n.textContent = nom; });
      var w = $("#rutas-wa");
      if (w) w.href = enlaceWa(w.getAttribute("data-wa-base") + " Preferiría salir desde " + nom + ".");
      raiz.setAttribute("data-salida", nom);
      var ct = $("#ct-form"); if (ct) ct.dispatchEvent(new Event("cambio"));
    }
    $$(".chip-ori").forEach(function (c) { c.addEventListener("click", function () { elegir(c); }); });
  }

  /* pestañas de servicios */
  function initPestanas() {
    var tabs = $$(".st");
    if (!tabs.length) return;
    var panes = tabs.map(function (t) { return document.getElementById(t.getAttribute("aria-controls")); });
    function ir(i, foco) {
      tabs.forEach(function (t, k) { t.setAttribute("aria-selected", k === i ? "true" : "false"); t.tabIndex = k === i ? 0 : -1; });
      panes.forEach(function (p, k) { p.hidden = k !== i; if (k === i) { p.classList.remove("entra-p"); void p.offsetWidth; p.classList.add("entra-p"); } });
      if (foco) tabs[i].focus();
    }
    tabs.forEach(function (t, k) {
      t.addEventListener("click", function () { ir(k); });
      t.addEventListener("keydown", function (e) {
        var d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        if (d) { e.preventDefault(); ir((k + d + tabs.length) % tabs.length, true); }
      });
    });
    panes.forEach(function (p, k) { p.hidden = k !== 0; });
  }

  /* filtros de destinos y paquetes */
  function initFiltros() {
    var dl = $("#dg-lista");
    if (dl) {
      var chips = $$(".filtro .fchip[data-tipo]");
      chips.forEach(function (c) {
        c.addEventListener("click", function () {
          var t = c.getAttribute("data-tipo");
          chips.forEach(function (o) { o.setAttribute("aria-pressed", o === c ? "true" : "false"); });
          $$(".dg", dl).forEach(function (d) { d.hidden = !(t === "todos" || d.getAttribute("data-tipo") === t); });
        });
      });
    }
    var pl = $("#pq-lista");
    if (pl) {
      var sel = $("#f-destino"), durs = $$(".fchip[data-dur]"), dur = "todos";
      var q = new URLSearchParams(location.search).get("destino");
      if (q && sel.querySelector('option[value="' + q.replace(/[^a-z0-9-]/g, "") + '"]')) sel.value = q;
      function aplicar() {
        var n = 0;
        $$(".pq", pl).forEach(function (p) {
          var ok = (!sel.value || p.getAttribute("data-destino") === sel.value) && (dur === "todos" || p.getAttribute("data-dur") === dur);
          p.hidden = !ok; if (ok) n++;
        });
        $("#pq-n").textContent = n;
        $("#pq-vacio").hidden = n > 0;
      }
      sel.addEventListener("change", aplicar);
      durs.forEach(function (c) {
        c.addEventListener("click", function () {
          dur = c.getAttribute("data-dur");
          durs.forEach(function (o) { o.setAttribute("aria-pressed", o === c ? "true" : "false"); });
          aplicar();
        });
      });
      aplicar();
    }
  }

  /* contacto: arma el mensaje de WhatsApp */
  function initContacto() {
    var f = $("#ct-form");
    if (!f) return;
    var nom = $("#ct-nombre"), err = $("#ct-error");
    function mensaje() {
      return frase($("#ct-destino").value, $("#ct-mes").value, +$("#ct-viajeros").textContent,
        raiz.getAttribute("data-salida") || ($('.chip-ori[aria-pressed="true"]', f) ? $('.chip-ori[aria-pressed="true"]', f).getAttribute("data-nombre") : ""), $("#ct-mensaje").value.trim(), nom.value.trim());
    }
    nom.addEventListener("input", function () { if (nom.value.trim()) { err.hidden = true; nom.removeAttribute("aria-invalid"); } });
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!nom.value.trim()) { err.hidden = false; nom.setAttribute("aria-invalid", "true"); nom.focus(); return; }
      window.open(enlaceWa(mensaje()), "_blank", "noopener");
    });
  }

  safe(initEntrada, "entrada");
  safe(initTelon, "telon");
  safe(initMenu, "menu");
  safe(initPasos, "pasos");
  safe(initBuscador, "buscador");
  safe(initPasaporte, "pasaporte");
  safe(initCarrusel, "carrusel");
  safe(initRutas, "rutas");
  safe(initPestanas, "pestanas");
  safe(initFiltros, "filtros");
  safe(initContacto, "contacto");
})();
