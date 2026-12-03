/* L'otropueblo Pampatar · prompt 56. JS clásico: todo el contenido ya está en el HTML; esto solo arma mensajes y anima. */
(function () {
  "use strict";
  var NUM = "584140346155", NOMBRE = "L\'otropueblo", URL_BASE = "https://thecarlos583.github.io/Paginas_webs/lotropueblo-pampatar/";
  var CUARTOS = ["Añil", "Almagre", "Guayacán", "Ocre"];
  var CLAVE = "lotropueblo:reparto";
  var reducido = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.documentElement.classList.add("js");

  function safe(fn, n) { try { fn(); } catch (e) { if (window.console) console.warn("[" + n + "]", e); } }
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function wa(t, num) { return "https://wa.me/" + (num === "" ? "" : (num || NUM)) + "?text=" + encodeURIComponent(t); }
  function limpiar(v, n) { return String(v || "").replace(/[\u0000-\u001f<>]/g, "").replace(/\s+/g, " ").trim().slice(0, n || 24); }

  /* ---------- hoja de páginas (N06) ---------- */
  function initHoja() {
    var hoja = $("#hoja"), velo = $("[data-hoja-velo]");
    if (!hoja) return;
    var abridores = $$("[data-hoja-abrir]"), ultimo = null;
    function abrir(e) {
      e.preventDefault(); ultimo = e.currentTarget;
      hoja.hidden = false; velo.hidden = false;
      requestAnimationFrame(function () { requestAnimationFrame(function () { hoja.classList.add("abierta"); velo.classList.add("abierta"); }); });
      abridores.forEach(function (b) { b.setAttribute("aria-expanded", "true"); });
      var x = $(".hoja-x", hoja); if (x) x.focus();
    }
    function cerrar() {
      if (hoja.hidden) return;
      hoja.classList.remove("abierta"); velo.classList.remove("abierta");
      abridores.forEach(function (b) { b.setAttribute("aria-expanded", "false"); });
      setTimeout(function () { hoja.hidden = true; velo.hidden = true; }, reducido ? 0 : 320);
      if (ultimo) ultimo.focus();
    }
    abridores.forEach(function (b) { b.addEventListener("click", abrir); });
    $$("[data-hoja-cerrar]").forEach(function (b) { b.addEventListener("click", cerrar); });
    velo.addEventListener("click", cerrar);
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") cerrar(); });
  }

  /* ---------- persiana entre páginas (X05) ---------- */
  function initPersiana() {
    if (reducido) return;
    var b = document.body;
    if (sessionStorage.getItem("lotro-persiana") === "1") {
      sessionStorage.removeItem("lotro-persiana");
      b.classList.add("entrando");
      setTimeout(function () { b.classList.remove("entrando"); }, 600);
    }
    window.addEventListener("pageshow", function () { b.classList.remove("saliendo"); });
    document.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest("a[href]");
      if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || a.target) return;
      var h = a.getAttribute("href");
      if (!/^[a-z-]+\.html(#.*)?$/.test(h) || h.split("#")[0] === location.pathname.split("/").pop()) return;
      e.preventDefault();
      try { sessionStorage.setItem("lotro-persiana", "1"); } catch (x) {}
      b.classList.add("saliendo");
      setTimeout(function () { location.href = h; }, 300);
    });
  }

  /* ---------- lista de preguntas ---------- */
  function initPreguntas() {
    $$("[data-preguntas]").forEach(function (caja) {
      var vista = $("[data-preg-vista]", caja), a = $("[data-wa-preg]", caja);
      function armar() {
        var p = $$(".chip[aria-pressed='true']", caja).map(function (c) { return c.getAttribute("data-preg"); });
        var t;
        if (!p.length) {
          t = "Hola, " + NOMBRE + ". Vi la casa de Pampatar y quisiera saber algunos detalles.";
          vista.textContent = "Toca una o varias para armar el mensaje.";
        } else {
          t = "Hola, " + NOMBRE + ". Vi la casa de Pampatar y quisiera saber " + unir(p) + ".";
          vista.textContent = "«" + t + "»";
        }
        a.href = wa(t);
      }
      $$(".chip", caja).forEach(function (c) {
        c.addEventListener("click", function () { c.setAttribute("aria-pressed", c.getAttribute("aria-pressed") === "true" ? "false" : "true"); armar(); });
      });
    });
  }
  function unir(l) { return l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + " y " + l[l.length - 1]; }

  /* ---------- reparto (E18) ---------- */
  var estado = { gente: [], activa: 0 };   // gente: [{n:"Ana", c:-1|0..3}]
  function cargarReparto() {
    var h = location.hash.match(/reparto=([^&]+)/);
    var crudo = null;
    if (h) { try { crudo = JSON.parse(decodeURIComponent(h[1])); } catch (e) {} }
    if (!crudo) { try { crudo = JSON.parse(localStorage.getItem(CLAVE) || "null"); } catch (e) {} }
    if (crudo && crudo.length) {
      estado.gente = crudo.slice(0, 30).map(function (p) {
        var c = parseInt(p[1], 10);
        return { n: limpiar(p[0]), c: (c >= 0 && c < CUARTOS.length) ? c : -1 };
      }).filter(function (p) { return p.n; });
    }
  }
  function guardarReparto() {
    try { localStorage.setItem(CLAVE, JSON.stringify(estado.gente.map(function (p) { return [p.n, p.c]; }))); } catch (e) {}
  }
  function textoReparto() {
    var l = CUARTOS.map(function (q, i) {
      var g = estado.gente.filter(function (p) { return p.c === i; }).map(function (p) { return p.n; });
      return "Habitación " + (i + 1) + " (" + q + "): " + (g.length ? g.join(", ") : "sin asignar");
    });
    var s = estado.gente.filter(function (p) { return p.c < 0; }).map(function (p) { return p.n; });
    if (s.length) l.push("Sin habitación: " + s.join(", "));
    return l.join("\n");
  }
  function enlaceReparto() {
    return URL_BASE + "habitaciones.html#reparto=" + encodeURIComponent(JSON.stringify(estado.gente.map(function (p) { return [p.n, p.c]; })));
  }

  function initReparto() {
    var cajas = $$("[data-reparto]");
    if (!cajas.length) return;
    cargarReparto();
    cajas.forEach(function (caja) {
      var form = $("[data-grupo-form]", caja), input = $("input", form), sueltos = $("[data-sueltos]", caja),
        guia = $("[data-guia]", caja), puertas = $$(".puerta", caja), sello = $("[data-pap-estado]", caja),
        compartir = $("[data-compartir]", caja), casa = $("[data-enviar-casa]", caja), copiar = $("[data-copiar]", caja);

      function pintar() {
        // nombres sueltos
        sueltos.textContent = "";
        estado.gente.forEach(function (p, idx) {
          if (p.c >= 0) return;
          var li = document.createElement("li"), b = document.createElement("button"), i = document.createElement("i");
          b.type = "button"; b.className = "ficha-n";
          b.style.setProperty("--p", getComputedStyle(puertas[estado.activa]).getPropertyValue("--p"));
          b.setAttribute("aria-label", "Poner a " + p.n + " en la habitación " + (estado.activa + 1));
          b.appendChild(document.createTextNode(p.n));
          i.textContent = String(estado.activa + 1); i.setAttribute("aria-hidden", "true");
          b.appendChild(i);
          b.addEventListener("click", function () { mover(idx, estado.activa); });
          li.appendChild(b); sueltos.appendChild(li);
        });
        // puertas y papeleta
        puertas.forEach(function (pu, i) {
          pu.setAttribute("aria-pressed", i === estado.activa ? "true" : "false");
          var g = estado.gente.filter(function (p) { return p.c === i; });
          $("[data-cuenta]", pu).textContent = String(g.length);
          $("[data-nombres]", pu).textContent = g.length ? g.map(function (p) { return p.n; }).join(", ") : "Nadie todavía";
          var fila = $("[data-pap='" + i + "']", caja);
          fila.textContent = "";
          if (!g.length) { var v = document.createElement("span"); v.className = "pap-vacia"; v.textContent = "Sin asignar"; fila.appendChild(v); }
          estado.gente.forEach(function (p, idx) {
            if (p.c !== i) return;
            var x = document.createElement("button");
            x.type = "button"; x.className = "pap-x"; x.textContent = p.n;
            x.setAttribute("aria-label", "Sacar a " + p.n + " de la habitación " + (i + 1));
            x.addEventListener("click", function () { mover(idx, -1); });
            fila.appendChild(x);
          });
        });
        var total = estado.gente.length, sin = estado.gente.filter(function (p) { return p.c < 0; }).length;
        var listo = total > 0 && sin === 0;
        sello.textContent = !total ? "Falta gente" : (listo ? "Listo" : sin + " sin cuarto");
        sello.classList.toggle("listo", listo);
        if (!total) guia.textContent = "Agrega los nombres. Después toca una puerta y luego los nombres que duermen ahí.";
        else if (sin) guia.textContent = "Puerta " + (estado.activa + 1) + " abierta (" + CUARTOS[estado.activa] + "). Toca un nombre para ponerlo ahí.";
        else guia.textContent = "Todos tienen habitación. Ya puedes mandarlo al grupo.";
        var hay = estado.gente.some(function (p) { return p.c >= 0; });
        var t = "Así nos repartimos en " + NOMBRE + " (Pampatar):\n" + textoReparto() + "\n\nVer el reparto: " + enlaceReparto();
        compartir.href = wa(t, "");
        casa.href = wa("Hola, " + NOMBRE + ". Ya repartimos las habitaciones del grupo y quisiera consultar disponibilidad.\n" + textoReparto());
        [compartir, casa].forEach(function (a) { if (hay) a.removeAttribute("aria-disabled"); else a.setAttribute("aria-disabled", "true"); });
        guardarReparto();
        document.dispatchEvent(new CustomEvent("reparto-cambio"));
      }
      function mover(idx, c) {
        if (!estado.gente[idx]) return;
        estado.gente[idx].c = c;
        if (c >= 0) saltar(c);
        sincronizar();
      }
      function saltar(i) {
        if (reducido) return;
        var pu = puertas[i]; pu.classList.remove("salta"); void pu.offsetWidth; pu.classList.add("salta");
      }
      caja._pintar = pintar;
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        var n = limpiar(input.value);
        if (!n) { input.focus(); return; }
        if (estado.gente.length >= 30) { guia.textContent = "Máximo 30 nombres."; return; }
        estado.gente.push({ n: n, c: -1 }); input.value = ""; input.focus(); sincronizar();
      });
      puertas.forEach(function (pu, i) { pu.addEventListener("click", function () { estado.activa = i; sincronizar(); }); });
      $("[data-azar]", caja).addEventListener("click", function () {
        if (!estado.gente.length) { guia.textContent = "Primero agrega los nombres del grupo."; input.focus(); return; }
        var orden = estado.gente.map(function (_, i) { return i; });
        for (var k = orden.length - 1; k > 0; k--) { var j = Math.floor(Math.random() * (k + 1)); var t = orden[k]; orden[k] = orden[j]; orden[j] = t; }
        orden.forEach(function (idx, k) { estado.gente[idx].c = k % CUARTOS.length; });
        sincronizar();
        puertas.forEach(function (_, i) { setTimeout(function () { saltar(i); }, i * 70); });
      });
      $("[data-vaciar]", caja).addEventListener("click", function () { estado.gente = []; estado.activa = 0; sincronizar(); });
      copiar.addEventListener("click", function () {
        var u = enlaceReparto(), s = $("span", copiar);
        function ok() { s.textContent = "Enlace copiado"; setTimeout(function () { s.textContent = "Copiar enlace"; }, 1800); }
        if (navigator.clipboard) navigator.clipboard.writeText(u).then(ok, function () { prompt("Copia el enlace:", u); });
        else prompt("Copia el enlace:", u);
      });
      [compartir, casa].forEach(function (a) {
        a.addEventListener("click", function (e) { if (a.getAttribute("aria-disabled") === "true") { e.preventDefault(); guia.textContent = "Pon al menos un nombre en una habitación."; } });
      });
    });
    function sincronizar() { cajas.forEach(function (c) { c._pintar(); }); }
    sincronizar();
  }

  /* ---------- armador de reserva ---------- */
  function initArmador() {
    $$("[data-armador]").forEach(function (f) {
      var ent = f.elements.entrada, sal = f.elements.salida, per = $("[data-personas]", f), noc = $("[data-noches]", f),
        noct = $("[data-noches-t]", f), vista = $("[data-vista]", f), a = $("[data-wa-armador]", f),
        conR = $("[data-con-reparto]", f), n = 6;
      var hoy = new Date(); hoy.setMinutes(hoy.getMinutes() - hoy.getTimezoneOffset());
      ent.min = hoy.toISOString().slice(0, 10);
      function fecha(v) { if (!v) return ""; var p = v.split("-"); return p[2] + "/" + p[1] + "/" + p[0]; }
      function armar() {
        sal.min = ent.value || ent.min;
        var noches = 0;
        if (ent.value && sal.value) noches = Math.round((new Date(sal.value) - new Date(ent.value)) / 864e5);
        noc.textContent = noches > 0 ? String(noches) : "0";
        noct.textContent = noches === 1 ? "noche" : "noches";
        per.textContent = String(n);
        var hayR = estado.gente.some(function (p) { return p.c >= 0; });
        if (conR) conR.hidden = !hayR;
        var l = ["Hola, " + NOMBRE + ". Quisiera reservar la casa de Pampatar."];
        l.push("Entrada: " + (fecha(ent.value) || "por definir"));
        l.push("Salida: " + (fecha(sal.value) || "por definir") + (noches > 0 ? " (" + noches + (noches === 1 ? " noche)" : " noches)") : ""));
        l.push("Personas: " + n);
        if (f.elements.nombre && limpiar(f.elements.nombre.value, 40)) l.push("Nombre: " + limpiar(f.elements.nombre.value, 40));
        if (f.elements.nota && limpiar(f.elements.nota.value, 300)) l.push("Nota: " + limpiar(f.elements.nota.value, 300));
        if (conR && hayR && f.elements.reparto.checked) l.push("Reparto de habitaciones:\n" + textoReparto());
        var t = l.join("\n");
        a.href = wa(t);
        if (ent.value && sal.value && noches <= 0) vista.textContent = "La salida tiene que ser después de la entrada.";
        else vista.textContent = (ent.value && sal.value) ? t : "Elige las fechas y te respondemos por WhatsApp con la disponibilidad.";
        var malo = !!(ent.value && sal.value && noches <= 0);
        if (malo) a.setAttribute("aria-disabled", "true"); else a.removeAttribute("aria-disabled");
      }
      $("[data-menos]", f).addEventListener("click", function () { if (n > 1) { n--; armar(); } });
      $("[data-mas]", f).addEventListener("click", function () { if (n < 40) { n++; armar(); } });
      f.addEventListener("input", armar); f.addEventListener("change", armar);
      f.addEventListener("submit", function (e) { e.preventDefault(); });
      a.addEventListener("click", function (e) {
        if (a.getAttribute("aria-disabled") === "true") { e.preventDefault(); return; }
        a.setAttribute("aria-busy", "true"); $("span", a).textContent = "Abriendo WhatsApp";
        setTimeout(function () { a.removeAttribute("aria-busy"); $("span", a).textContent = "Consultar estas fechas"; }, 1600);
      });
      document.addEventListener("reparto-cambio", armar);
      if (!$("[data-reparto]") ) cargarReparto();
      armar();
    });
  }

  /* ---------- galería (G04) + visor ---------- */
  function initGaleria() {
    var gal = $("[data-gal]");
    if (!gal) return;
    var items = $$(".gal-i", gal), chips = $$("[data-filtro]"), cuenta = $("[data-gal-cuenta]");
    var caja = $("[data-visor-caja]"), img = $("[data-visor-img]"), nom = $("[data-visor-n]"), actual = 0, visibles = items, ultimo = null;
    function filtrar(f, push) {
      chips.forEach(function (c) { c.setAttribute("aria-pressed", c.getAttribute("data-filtro") === f ? "true" : "false"); });
      items.forEach(function (it) { it.hidden = !(f === "todo" || it.getAttribute("data-grupo") === f); });
      visibles = items.filter(function (it) { return !it.hidden; });
      cuenta.textContent = visibles.length + (visibles.length === 1 ? " foto" : " fotos");
      if (push) { var u = new URL(location.href); if (f === "todo") u.searchParams.delete("ver"); else u.searchParams.set("ver", f); history.replaceState(null, "", u); }
    }
    chips.forEach(function (c) { c.addEventListener("click", function () { filtrar(c.getAttribute("data-filtro"), true); }); });
    var q = new URLSearchParams(location.search).get("ver");
    if (q && chips.some(function (c) { return c.getAttribute("data-filtro") === q; })) filtrar(q, false);
    function mostrar(i) {
      actual = (i + visibles.length) % visibles.length;
      var b = $(".gal-b", visibles[actual]), o = $("img", b);
      img.src = o.currentSrc || o.src; img.alt = o.alt;
      var g = b.getAttribute("data-grupo-n"), del = visibles.filter(function (it) { return $(".gal-b", it).getAttribute("data-grupo-n") === g; });
      nom.textContent = g + " · " + (del.indexOf(visibles[actual]) + 1) + " de " + del.length;
      img.style.animation = "none"; void img.offsetWidth; img.style.animation = "";
    }
    function abrir(i) { ultimo = document.activeElement; caja.hidden = false; mostrar(i); $("[data-visor-cerrar]").focus(); document.documentElement.style.overflow = "hidden"; }
    function cerrar() { caja.hidden = true; document.documentElement.style.overflow = ""; if (ultimo) ultimo.focus(); }
    items.forEach(function (it) { $(".gal-b", it).addEventListener("click", function () { abrir(visibles.indexOf(it)); }); });
    $("[data-visor-cerrar]").addEventListener("click", cerrar);
    $("[data-visor-ant]").addEventListener("click", function () { mostrar(actual - 1); });
    $("[data-visor-sig]").addEventListener("click", function () { mostrar(actual + 1); });
    caja.addEventListener("click", function (e) { if (e.target === caja) cerrar(); });
    document.addEventListener("keydown", function (e) {
      if (caja.hidden) return;
      if (e.key === "Escape") cerrar(); else if (e.key === "ArrowLeft") mostrar(actual - 1); else if (e.key === "ArrowRight") mostrar(actual + 1);
    });
    var x0 = null;
    caja.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    caja.addEventListener("touchend", function (e) { if (x0 === null) return; var d = e.changedTouches[0].clientX - x0; if (Math.abs(d) > 50) mostrar(actual + (d < 0 ? 1 : -1)); x0 = null; });
  }

  /* ---------- rutas (pestañas) ---------- */
  function initRutas() {
    var tabs = $$(".ruta-tab");
    if (!tabs.length) return;
    function elegir(i, foco) {
      tabs.forEach(function (t, k) {
        var s = k === i; t.setAttribute("aria-selected", s ? "true" : "false"); t.tabIndex = s ? 0 : -1;
        document.getElementById(t.getAttribute("aria-controls")).hidden = !s;
      });
      if (foco) tabs[i].focus();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { elegir(i); });
      t.addEventListener("keydown", function (e) {
        if (e.key === "ArrowRight") elegir((i + 1) % tabs.length, true);
        if (e.key === "ArrowLeft") elegir((i - 1 + tabs.length) % tabs.length, true);
      });
    });
  }

  function initPausa() {
    document.addEventListener("visibilitychange", function () { document.body.classList.toggle("pausado", document.hidden); });
  }

  safe(initHoja, "hoja");
  safe(initPersiana, "persiana");
  safe(initPreguntas, "preguntas");
  safe(initReparto, "reparto");
  safe(initArmador, "armador");
  safe(initGaleria, "galeria");
  safe(initRutas, "rutas");
  safe(initPausa, "pausa");
})();
