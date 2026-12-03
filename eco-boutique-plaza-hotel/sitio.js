/* Eco Boutique Plaza Hotel · vista previa (prompt 55). El contenido está en el HTML; este archivo solo arma enlaces y anima. */
(function () {
  "use strict";
  var NUM = "584124136369", HOTEL = "Eco Boutique Plaza Hotel", CLAVE = "ebph-reserva";
  var reducido = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  function safe(fn, nombre) { try { fn(); } catch (e) { if (window.console) console.warn("[" + nombre + "]", e); } }
  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  function leer() { try { return JSON.parse(sessionStorage.getItem(CLAVE)) || {}; } catch (e) { return {}; } }
  function guardar(o) { try { sessionStorage.setItem(CLAVE, JSON.stringify(o)); } catch (e) {} }
  function hoyISO(mas) {
    var d = new Date(); d.setDate(d.getDate() + (mas || 0));
    return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
  }
  function fmt(iso) { if (!iso) return ""; var p = iso.split("-"); return p[2] + "/" + p[1] + "/" + p[0]; }
  function noches(a, b) {
    if (!a || !b) return 0;
    return Math.round((Date.parse(b + "T12:00:00") - Date.parse(a + "T12:00:00")) / 864e5);
  }
  function wa(texto) { return "https://wa.me/" + NUM + "?text=" + encodeURIComponent(texto); }

  /* Mensaje en el orden que pide el hotel: habitación, entrada, salida (noches), personas, mascota */
  function mensajeReserva(o, completo) {
    var m = "Hola " + HOTEL + ", quiero reservar.";
    if (o.hab) m += " Habitación: " + o.hab + ".";
    var n = noches(o.entrada, o.salida), fechas = o.entrada && o.salida && n > 0;
    if (fechas) m += " Entrada: " + fmt(o.entrada) + ". Salida: " + fmt(o.salida) + " (" + n + (n === 1 ? " noche" : " noches") + ").";
    else if (o.entrada && completo) m += " Entrada: " + fmt(o.entrada) + ".";
    if (completo || fechas) {
      m += " Personas: " + (o.personas || 2) + ".";
      m += " Mascota: " + (o.mascota || o.mascotaForzada ? "sí" : "no") + ".";
    } else if (o.mascotaForzada) m += " Mascota: sí.";
    if (o.extra) m += " " + o.extra;
    return m;
  }

  var avisoT;
  function avisar(txt) {
    var a = $("#aviso"); if (!a) return;
    a.textContent = txt; a.classList.add("ver");
    clearTimeout(avisoT); avisoT = setTimeout(function () { a.classList.remove("ver"); }, 3400);
  }
  function copiar(t) {
    var ok = false;
    try {
      var ta = document.createElement("textarea");
      ta.value = t; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.top = "0"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, t.length);
      ok = document.execCommand("copy"); document.body.removeChild(ta);
    } catch (e) {}
    if (navigator.clipboard && window.isSecureContext) { navigator.clipboard.writeText(t).catch(function () {}); ok = true; }
    return ok;
  }
  function cargando(btn) {
    if (!btn) return;
    var t = $(".btn-txt", btn); if (!t) return;
    var antes = t.textContent;
    btn.setAttribute("aria-busy", "true"); t.textContent = "Abriendo WhatsApp";
    setTimeout(function () { btn.removeAttribute("aria-busy"); t.textContent = antes; }, 2600);
  }

  /* ---------- Escena firma: la P que abre la puerta ---------- */
  function initEscena() {
    var d = document.documentElement;
    if (!d.classList.contains("escena")) return;
    var tiempos = [], arrancada = false, eventos = ["wheel", "touchmove", "keydown", "scroll"];
    function paso(c) { d.classList.add(c); }
    function soltar() { eventos.forEach(function (e) { window.removeEventListener(e, saltar, { passive: true }); }); }
    function crecer() {
      if (d.classList.contains("crece")) return;
      tiempos.forEach(clearTimeout); soltar();
      paso("traza"); paso("abre"); paso("crece");
      setTimeout(function () { paso("lista"); }, 1250);
    }
    function saltar(e) {
      if (e.type === "keydown" && !/^(ArrowDown|ArrowUp|PageDown|PageUp|End|Home| |Spacebar)$/.test(e.key)) return;
      crecer();
    }
    function arrancar() {
      if (arrancada) return; arrancada = true;
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          paso("traza");
          tiempos.push(setTimeout(function () { paso("abre"); }, 1450));
          tiempos.push(setTimeout(crecer, 2400));
        });
      });
    }
    eventos.forEach(function (e) { window.addEventListener(e, saltar, { passive: true }); });
    if (document.fonts && document.fonts.load) document.fonts.load('italic 700 100px "Zodiak"', "P").then(arrancar, arrancar);
    else arrancar();
    setTimeout(arrancar, 1500);
  }

  /* ---------- Menú a pantalla completa ---------- */
  function initMenu() {
    var m = $("#menu"); if (!m) return;
    var abridores = $$("[data-abre-menu]"), ultimo = null, fotos = $$(".menu-foto img", m);
    function abrir(e) {
      ultimo = (e && e.currentTarget) || document.activeElement;
      m.hidden = false; document.body.style.overflow = "hidden";
      abridores.forEach(function (b) { b.setAttribute("aria-expanded", "true"); });
      requestAnimationFrame(function () { requestAnimationFrame(function () { m.classList.add("abierto"); }); });
      var c = $(".menu-cerrar", m); if (c) c.focus();
    }
    function cerrar() {
      m.classList.remove("abierto"); document.body.style.overflow = "";
      abridores.forEach(function (b) { b.setAttribute("aria-expanded", "false"); });
      setTimeout(function () { m.hidden = true; }, reducido ? 0 : 220);
      if (ultimo && ultimo.focus) ultimo.focus();
    }
    abridores.forEach(function (b) { b.addEventListener("click", abrir); });
    $$("[data-cierra-menu]", m).forEach(function (b) { b.addEventListener("click", cerrar); });
    m.addEventListener("keydown", function (e) { if (e.key === "Escape") cerrar(); });
    $$(".menu-lista a", m).forEach(function (a, i) {
      function activar() { fotos.forEach(function (f, j) { f.classList.toggle("activa", j === i); }); }
      a.addEventListener("mouseenter", activar); a.addEventListener("focus", activar);
    });
  }

  /* ---------- Armador de reserva (tarjeta de registro) ---------- */
  function actualizarEnlaces() {
    var o = leer();
    $$("a[data-wa-hab]").forEach(function (a) {
      var datos = { hab: a.getAttribute("data-wa-hab") || "", entrada: o.entrada, salida: o.salida, personas: o.personas, mascota: o.mascota, extra: a.getAttribute("data-extra") || "" };
      if (a.getAttribute("data-mascota") === "si") datos.mascotaForzada = true;
      a.href = wa(mensajeReserva(datos, false));
    });
  }
  function initArmador() {
    var hoy = hoyISO(0);
    $$('input[type="date"]').forEach(function (i) { if (!i.min) i.min = hoy; });
    $$("form[data-armador]").forEach(function (f) {
      var fijo = f.getAttribute("data-fijo") || "";
      var entrada = $('[name="entrada"]', f), salida = $('[name="salida"]', f), mascota = $('[name="mascota"]', f);
      var out = $("output[data-personas]", f), menos = $('[data-paso="-1"]', f), mas = $('[data-paso="1"]', f);
      var btn = $("a[data-enviar]", f), motivo = $("[data-motivo]", f), resumen = $("[data-resumen]", f), nn = $("[data-noches]", f);
      var est = leer(), personas = parseInt(est.personas, 10) || 2;
      if (!fijo && est.hab) { var r = $('input[name="hab"][value="' + est.hab + '"]', f); if (r) r.checked = true; }
      if (est.entrada && est.entrada >= hoy) entrada.value = est.entrada;
      if (est.salida && est.salida > (entrada.value || hoy)) salida.value = est.salida;
      if (mascota) mascota.checked = !!est.mascota || f.getAttribute("data-mascota") === "si";

      function hab() { if (fijo) return fijo; var r = $('input[name="hab"]:checked', f); return r ? r.value : ""; }
      function pintar(guardarTambien) {
        var e = entrada.value, s = salida.value, n = noches(e, s), malo = e && s && n <= 0;
        salida.min = e ? (function () { var d = new Date(e + "T12:00:00"); d.setDate(d.getDate() + 1); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); })() : hoy;
        out.textContent = personas; out.value = personas;
        menos.disabled = personas <= 1; mas.disabled = personas >= 8;
        if (nn) nn.textContent = n > 0 ? n : 0;
        var h = hab(), o = { hab: h, entrada: e, salida: s, personas: personas, mascota: mascota && mascota.checked };
        if (resumen) resumen.textContent = (h || "Habitación por elegir") + " · " + (n > 0 ? n + (n === 1 ? " noche" : " noches") : "fechas por elegir") + " · " + personas + (personas === 1 ? " persona" : " personas") + " · " + (o.mascota ? "con mascota" : "sin mascota");
        motivo.classList.toggle("error", !!malo);
        if (malo) motivo.textContent = "La salida tiene que ser después de la entrada. Cambia la fecha de salida.";
        else if (e && !s) motivo.textContent = "Elige la fecha de salida para calcular las noches.";
        else if (!e && !s) motivo.textContent = "Si aún no tienes fechas, igual puedes escribir: el asesor te ayuda.";
        else motivo.textContent = "Listo: el mensaje sale con todo en orden.";
        btn.setAttribute("aria-disabled", malo ? "true" : "false");
        btn.href = wa(mensajeReserva(o, true));
        if (guardarTambien) {
          var g = leer(); if (!fijo) g.hab = h; g.entrada = e; g.salida = s; g.personas = personas; g.mascota = o.mascota;
          guardar(g); actualizarEnlaces();
        }
      }
      f.addEventListener("change", function () { pintar(true); });
      f.addEventListener("input", function () { pintar(true); });
      f.addEventListener("submit", function (ev) { ev.preventDefault(); });
      menos.addEventListener("click", function () { if (personas > 1) { personas--; pintar(true); } });
      mas.addEventListener("click", function () { if (personas < 8) { personas++; pintar(true); } });
      btn.addEventListener("click", function (ev) {
        if (btn.getAttribute("aria-disabled") === "true") { ev.preventDefault(); salida.focus(); return; }
        cargando(btn);
      });
      pintar(false);
    });
    actualizarEnlaces();
    $$("a[data-wa-hab]").forEach(function (a) { a.addEventListener("click", function () { cargando(a); }); });
  }

  /* ---------- WhatsApp de salones: enlace QR que no acepta texto, se copia el mensaje ---------- */
  function mensajeEvento(f) {
    var v = function (n) { var el = $('[name="' + n + '"]', f); return el ? (el.value || "").trim() : ""; };
    var m = "Hola " + HOTEL + ", quiero información de los salones de eventos.";
    if (v("evento")) m += " Evento: " + v("evento") + ".";
    if (v("fecha")) m += " Fecha: " + fmt(v("fecha")) + ".";
    if (v("invitados")) m += " Invitados: " + v("invitados") + ".";
    if (v("nombre")) m += " Nombre: " + v("nombre") + ".";
    if (v("comentario")) m += " " + v("comentario").replace(/\s+/g, " ").slice(0, 400);
    return m;
  }
  function initSalones() {
    $$("a[data-salones]").forEach(function (a) {
      a.addEventListener("click", function () {
        var sel = a.getAttribute("data-form"), f = sel ? $(sel) : null;
        var txt = f ? mensajeEvento(f) : (a.getAttribute("data-mensaje") || "Hola " + HOTEL + ", quiero información de los salones de eventos.");
        avisar(copiar(txt) ? "Mensaje copiado, pégalo en el chat" : "Abre el chat y escribe: " + txt);
      });
    });
    $$("form[data-evento]").forEach(function (f) {
      var vista = $("[data-vista-evento]", f);
      function pintar() { if (vista) vista.textContent = mensajeEvento(f); }
      f.addEventListener("input", pintar); f.addEventListener("change", pintar);
      f.addEventListener("submit", function (e) { e.preventDefault(); });
      pintar();
    });
  }

  /* ---------- ¿Qué celebras? (Inicio) ---------- */
  function initCelebra() {
    $$("[data-celebra]").forEach(function (sec) {
      var bs = $$(".celebra button", sec), txt = $(".celebra-txt", sec), a = $("a[data-salones]", sec);
      bs.forEach(function (b) {
        b.addEventListener("click", function () {
          bs.forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
          if (txt) txt.textContent = b.getAttribute("data-txt");
          if (a) a.setAttribute("data-mensaje", "Hola " + HOTEL + ", quiero información de los salones para " + b.getAttribute("data-para") + ".");
        });
      });
    });
  }

  /* ---------- Siempre funcionando: se fue la luz ---------- */
  function initLuz() {
    $$("[data-luz]").forEach(function (sec) {
      var b = $(".interruptor", sec), estado = $("[data-luz-estado]", sec);
      if (!b) return;
      b.addEventListener("click", function () {
        var apagar = b.getAttribute("aria-pressed") !== "true";
        b.setAttribute("aria-pressed", apagar ? "true" : "false");
        sec.classList.toggle("apagon", apagar);
        if (estado) estado.textContent = apagar ? "Se fue la luz en la ciudad. El hotel sigue con luz: tiene planta eléctrica." : "La ciudad volvió a tener luz.";
      });
    });
  }

  /* ---------- Filtro del catálogo (?tipo=) ---------- */
  function initFiltro() {
    var cat = $("[data-catalogo]"); if (!cat) return;
    var enlaces = $$(".filtro a[data-tipo]"), fichas = $$(".cat-hab", cat), vacio = $("[data-vacio]");
    function aplicar(t, empujar) {
      t = t || "todas";
      var vistos = 0;
      fichas.forEach(function (fi) { var ok = t === "todas" || fi.getAttribute("data-tipo") === t; fi.hidden = !ok; if (ok) vistos++; });
      enlaces.forEach(function (a) { a.setAttribute("aria-current", a.getAttribute("data-tipo") === t ? "true" : "false"); });
      if (vacio) vacio.hidden = vistos > 0;
      if (empujar && history.replaceState) {
        var u = new URL(location.href);
        if (t === "todas") u.searchParams.delete("tipo"); else u.searchParams.set("tipo", t);
        history.replaceState(null, "", u.pathname + u.search + "#catalogo");
      }
    }
    enlaces.forEach(function (a) { a.addEventListener("click", function (e) { e.preventDefault(); aplicar(a.getAttribute("data-tipo"), true); }); });
    var q = new URLSearchParams(location.search).get("tipo");
    aplicar(q && /^(king|doble|suite)$/.test(q) ? q : "todas", false);
  }

  /* ---------- Casillero de llaves: comparar dos habitaciones ---------- */
  // Pestañas accesibles (flechas, Inicio y Fin). alCambiar(i, porUsuario)
  function pestanas(tabs, alCambiar) {
    function activar(i, foco, porUsuario) {
      tabs.forEach(function (t, j) {
        var on = j === i;
        t.setAttribute("aria-selected", on ? "true" : "false"); t.tabIndex = on ? 0 : -1;
        var p = document.getElementById(t.getAttribute("aria-controls")); if (p) p.classList.toggle("activo", on);
      });
      if (foco) tabs[i].focus();
      alCambiar(i, porUsuario);
    }
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { activar(i, false, true); });
      t.addEventListener("keydown", function (e) {
        var n = tabs.length, k = e.key, d = -1;
        if (k === "ArrowRight" || k === "ArrowDown") d = (i + 1) % n;
        else if (k === "ArrowLeft" || k === "ArrowUp") d = (i - 1 + n) % n;
        else if (k === "Home") d = 0; else if (k === "End") d = n - 1;
        if (d > -1) { e.preventDefault(); activar(d, true, true); }
      });
    });
    return activar;
  }

  function initMotivos() {
    var caja = $("[data-motivos]"); if (!caja) return;
    pestanas($$('[role="tab"]', caja), function () {});
  }

  // Capítulos que pasan solos: la barrita de la pestaña activa marca el tiempo; al terminar, pasa al siguiente.
  function initVive() {
    var caja = $("[data-vive]"); if (!caja) return;
    var tabs = $$('[role="tab"]', caja), cuadros = $$(".vive-cuadro", caja), num = $("[data-vive-num]", caja);
    var actual = 0, auto = !reducido, visible = !("IntersectionObserver" in window), encima = false;
    function pausar() { caja.classList.toggle("pausa", !visible || encima || document.hidden); }
    var activar = pestanas(tabs, function (i, porUsuario) {
      actual = i;
      cuadros.forEach(function (c, j) { c.classList.toggle("activo", j === i); });
      if (num) num.textContent = (i < 9 ? "0" : "") + (i + 1);
      if (porUsuario && auto) { auto = false; caja.classList.remove("corre"); }
    });
    tabs.forEach(function (t) {
      var barra = $(".prog i", t);
      if (barra) barra.addEventListener("animationend", function () { if (auto) activar((actual + 1) % tabs.length, false, false); });
    });
    if (auto) caja.classList.add("corre");
    caja.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") { encima = true; pausar(); } });
    caja.addEventListener("pointerleave", function () { encima = false; pausar(); });
    caja.addEventListener("focusin", function () { encima = true; pausar(); });
    caja.addEventListener("focusout", function () { encima = false; pausar(); });
    document.addEventListener("visibilitychange", pausar);
    if (!visible) new IntersectionObserver(function (ent) { visible = ent[0].isIntersecting; pausar(); }, { threshold: 0.2 }).observe(caja);
    pausar();
  }

  // Qué hacer cerca: filtro por categoría y flechas del carril.
  function initCerca() {
    var caja = $("[data-cerca]"); if (!caja) return;
    var carril = $(".cerca-carril", caja), items = $$(".lugar", caja), botones = $$("[data-cat-filtro]", caja);
    var flechas = $$("[data-dir]", caja), cuenta = $("[data-cerca-cuenta]", caja);
    function visibles() { return items.filter(function (li) { return !li.hidden; }); }
    function actualizar() {
      if (flechas.length < 2) return;
      var max = carril.scrollWidth - carril.clientWidth - 2;
      flechas[0].disabled = carril.scrollLeft <= 2; flechas[1].disabled = carril.scrollLeft >= max;
    }
    botones.forEach(function (b) {
      b.addEventListener("click", function () {
        var cat = b.getAttribute("data-cat-filtro");
        botones.forEach(function (o) { o.setAttribute("aria-pressed", o === b ? "true" : "false"); });
        items.forEach(function (li) { li.hidden = !(cat === "todos" || li.getAttribute("data-cat") === cat); });
        var n = visibles().length;
        if (cuenta) cuenta.textContent = n + (n === 1 ? " lugar" : " lugares");
        carril.scrollLeft = 0; actualizar();
      });
    });
    flechas.forEach(function (f) {
      f.addEventListener("click", function () {
        var v = visibles()[0], paso = v ? v.getBoundingClientRect().width + 18 : 300;
        carril.scrollBy({ left: paso * Number(f.getAttribute("data-dir")), behavior: reducido ? "auto" : "smooth" });
      });
    });
    carril.addEventListener("scroll", function () { window.requestAnimationFrame(actualizar); }, { passive: true });
    window.addEventListener("resize", actualizar);
    actualizar();
  }

  function initGaleria() {
    visor.el = $("#visor");
    if (visor.el) {
      $("[data-visor-cerrar]", visor.el).addEventListener("click", cerrarVisor);
      $("[data-visor-ant]", visor.el).addEventListener("click", function () { moverVisor(-1); });
      $("[data-visor-sig]", visor.el).addEventListener("click", function () { moverVisor(1); });
      visor.el.addEventListener("keydown", function (e) {
        if (e.key === "Escape") cerrarVisor();
        else if (e.key === "ArrowLeft") moverVisor(-1);
        else if (e.key === "ArrowRight") moverVisor(1);
      });
      var x0 = null;
      visor.el.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; }, { passive: true });
      visor.el.addEventListener("touchend", function (e) {
        if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0; x0 = null;
        if (Math.abs(dx) > 44) moverVisor(dx < 0 ? 1 : -1);
      }, { passive: true });
    }
    $$("[data-galeria]").forEach(function (g) {
      var grande = $(".galeria-grande", g), img = $("img", grande), cont = $(".contador", g), minis = $$(".miniaturas button", g);
      var nombre = g.getAttribute("data-galeria"), i = 0;
      var fotos = minis.map(function (b) { return { src: b.getAttribute("data-foto"), alt: $("img", b).alt }; });
      function ir(n) {
        i = n; img.src = fotos[i].src; img.removeAttribute("srcset"); img.alt = fotos[i].alt;
        minis.forEach(function (b, j) { b.setAttribute("aria-current", j === i ? "true" : "false"); });
        if (cont) cont.textContent = (i + 1) + " / " + fotos.length;
      }
      minis.forEach(function (b, j) { b.addEventListener("click", function () { ir(j); }); });
      grande.addEventListener("click", function () { abrirVisor(fotos, i, nombre); });
    });
  }

  /* ---------- Barquisimeto: postales ---------- */
  function initPostales() {
    $$("[data-postales]").forEach(function (sec) {
      var bs = $$(".postal-lista button", sec), imgs = $$(".postal-foto img", sec), maps = $("[data-postal-maps]", sec), cred = $("[data-postal-credito]", sec);
      bs.forEach(function (b, i) {
        b.addEventListener("click", function () {
          bs.forEach(function (x, j) { x.setAttribute("aria-pressed", j === i ? "true" : "false"); });
          imgs.forEach(function (im, j) { im.classList.toggle("activa", j === i); });
          if (maps) { maps.href = b.getAttribute("data-maps"); $(".btn-txt", maps).textContent = "Ver " + b.getAttribute("data-corto") + " en Google Maps"; }
          if (cred) cred.textContent = b.getAttribute("data-credito");
        });
      });
    });
  }

  function initFolio() {
    var t = "";
    try { t = new Intl.DateTimeFormat("es-VE", { day: "numeric", month: "long", year: "numeric" }).format(new Date()); } catch (e) {}
    if (t) $$("[data-hoy]").forEach(function (el) { el.textContent = t; });
  }

  function initPausa() {
    document.addEventListener("visibilitychange", function () { document.body.classList.toggle("pausado", document.hidden); });
  }

  safe(initEscena, "escena");
  safe(initMenu, "menu");
  safe(initArmador, "armador");
  safe(initSalones, "salones");
  safe(initCelebra, "celebra");
  safe(initLuz, "luz");
  safe(initFiltro, "filtro");
  safe(initMotivos, "motivos");
  safe(initVive, "vive");
  safe(initCerca, "cerca");
  safe(initGaleria, "galeria");
  safe(initPostales, "postales");
  safe(initFolio, "folio");
  safe(initPausa, "pausa");
})();
