/* Agencia de viajes «rosa de rumbos» (prompt 84). JS clásico: solo adorna, el contenido está en el HTML. */
(function () {
  "use strict";
  var raiz = document.documentElement;
  var WA = raiz.getAttribute("data-wa");
  var NOMBRE = raiz.getAttribute("data-nombre");
  var quieto = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function safe(fn, n) { try { fn(); } catch (e) { if (window.console) console.warn("[" + n + "]", e); } }
  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  function waUrl(msg) { return "https://wa.me/" + WA + "?text=" + encodeURIComponent(msg); }

  /* ---------- pausa de bucles con la pestaña oculta ---------- */
  function initPausa() {
    document.addEventListener("visibilitychange", function () { document.body.classList.toggle("pausado", document.hidden); });
  }

  /* ---------- hoja del índice (teléfono) ---------- */
  function initIndice() {
    var hoja = $("#hoja-indice"), boton = $("[data-indice]");
    if (!hoja || !boton) return;
    var t;
    function abrir() {
      clearTimeout(t);
      hoja.hidden = false;
      boton.setAttribute("aria-expanded", "true");
      requestAnimationFrame(function () { requestAnimationFrame(function () { hoja.classList.add("abierta"); }); });
      var x = $(".hoja-x", hoja); if (x) x.focus();
      document.addEventListener("keydown", tecla);
    }
    function cerrar() {
      hoja.classList.remove("abierta");
      boton.setAttribute("aria-expanded", "false");
      document.removeEventListener("keydown", tecla);
      t = setTimeout(function () { hoja.hidden = true; }, quieto ? 0 : 260);
      boton.focus();
    }
    function tecla(e) { if (e.key === "Escape") cerrar(); }
    boton.addEventListener("click", function () { hoja.hidden ? abrir() : cerrar(); });
    $$("[data-cerrar]", hoja).forEach(function (b) { b.addEventListener("click", cerrar); });
  }

  /* ---------- crepúsculo de hoy: salida y puesta del sol reales ---------- */
  var SOL = null;
  function calcularSol() {
    var lat = parseFloat(raiz.getAttribute("data-lat")), lon = parseFloat(raiz.getAttribute("data-lon")), tz = parseFloat(raiz.getAttribute("data-tz"));
    var ahora = new Date();
    var local = new Date(ahora.getTime() + tz * 3600000); // hora de la ciudad en campos UTC
    function dia(fecha) {
      var ini = Date.UTC(fecha.getUTCFullYear(), 0, 1);
      var n = Math.floor((Date.UTC(fecha.getUTCFullYear(), fecha.getUTCMonth(), fecha.getUTCDate()) - ini) / 86400000) + 1;
      var g = 2 * Math.PI / 365 * (n - 1);
      var eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
      var de = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
      var la = lat * Math.PI / 180;
      var ha = Math.acos(Math.cos(90.833 * Math.PI / 180) / (Math.cos(la) * Math.cos(de)) - Math.tan(la) * Math.tan(de)) * 180 / Math.PI;
      return { sale: 720 - 4 * (lon + ha) - eq + tz * 60, pone: 720 - 4 * (lon - ha) - eq + tz * 60 };
    }
    var hoy = dia(local);
    var manana = dia(new Date(local.getTime() + 86400000));
    var min = local.getUTCHours() * 60 + local.getUTCMinutes() + local.getUTCSeconds() / 60;
    return { hoy: hoy, manana: manana, min: min };
  }
  function h12(m) {
    m = Math.round(m); var h = Math.floor(m / 60) % 24, mm = m % 60;
    return ((h + 11) % 12 + 1) + ":" + (mm < 10 ? "0" : "") + mm + " " + (h < 12 ? "a. m." : "p. m.");
  }
  function duracion(m) {
    m = Math.max(0, Math.round(m)); var h = Math.floor(m / 60), r = m % 60;
    return (h ? h + " h " : "") + r + " min";
  }
  function pintarSol(primera) {
    var s = calcularSol(); SOL = s;
    $$("[data-sol-pone]").forEach(function (e) { e.textContent = h12(s.hoy.pone); });
    $$("[data-sol-sale]").forEach(function (e) { e.textContent = h12(s.hoy.sale); });
    $$("[data-sol-luz]").forEach(function (e) { var d = s.hoy.pone - s.hoy.sale; e.textContent = Math.floor(d / 60) + " h " + ("0" + Math.round(d % 60)).slice(-2) + " min"; });
    $$("[data-hora]").forEach(function (e) { e.textContent = h12(s.min); });
    var f, txt;
    if (s.min < s.hoy.sale) { f = 0; txt = "Todavía es de noche. El sol sale en " + duracion(s.hoy.sale - s.min) + "."; }
    else if (s.min > s.hoy.pone) { f = 1; txt = "El sol ya se puso. Mañana sale a las " + h12(s.manana.sale) + "."; }
    else {
      f = (s.min - s.hoy.sale) / (s.hoy.pone - s.hoy.sale);
      var falta = s.hoy.pone - s.min;
      txt = falta <= 45 ? "Es la hora del crepúsculo: el sol se pone en " + duracion(falta) + "." : "Faltan " + duracion(falta) + " para el crepúsculo.";
    }
    $$("[data-sol-estado]").forEach(function (e) { e.textContent = txt; });
    var arco = $("[data-arco]"), punto = $("[data-sol-punto]");
    if (arco && punto) {
      var L = arco.getTotalLength ? arco.getTotalLength() : 300;
      arco.style.strokeDasharray = L;
      var poner = function () {
        arco.style.strokeDashoffset = L * (1 - f);
        var x = 120 - 108 * Math.cos(Math.PI * f), y = 96 - 84 * Math.sin(Math.PI * f);
        punto.style.transform = "translate(" + (x - 120).toFixed(1) + "px," + (y - 12).toFixed(1) + "px)";
      };
      if (primera && !quieto) {
        arco.style.strokeDashoffset = L;
        punto.style.transform = "translate(-108px,84px)";
        setTimeout(poner, 700);
      } else poner();
    }
  }
  function initSol() {
    if (!$("[data-sol-pone]") && !$("[data-arco]")) return;
    pintarSol(true);
    var vivos = $$("[data-salida],[data-crepusculo],[data-sol]");
    var visible = true;
    if ("IntersectionObserver" in window && vivos.length) {
      visible = false;
      var dentro = [];
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { var k = dentro.indexOf(e.target); if (e.isIntersecting && k < 0) dentro.push(e.target); if (!e.isIntersecting && k >= 0) dentro.splice(k, 1); });
        visible = dentro.length > 0;
      });
      vivos.forEach(function (v) { io.observe(v); });
    }
    setInterval(function () { if (!document.hidden && visible) pintarSol(false); }, 60000);
  }

  /* ---------- planificador y mensajes de WhatsApp ---------- */
  var CLAVE = "hg-plan";
  function leerPlan() { try { return JSON.parse(localStorage.getItem(CLAVE)) || {}; } catch (e) { return {}; } }
  function guardarPlan(p) { try { localStorage.setItem(CLAVE, JSON.stringify(p)); } catch (e) {} }
  function extra(p) {
    var partes = [];
    if (p.personas) partes.push("seríamos " + p.personas + (p.personas == 1 ? " persona" : " personas"));
    if (p.mes) partes.push("para " + p.mes);
    return partes.length ? " Por cierto, " + partes.join(", ") + "." : "";
  }
  function initPlan() {
    var f = $("[data-plan]");
    var p = leerPlan();
    if (f) {
      var out = $("[data-personas]", f), sel = f.elements.mes, dest = f.elements.destino;
      var n = parseInt(p.personas || 2, 10);
      out.textContent = n;
      if (p.mes && sel) sel.value = p.mes;
      $$("[data-paso]", f).forEach(function (b) {
        b.addEventListener("click", function () {
          n = Math.min(30, Math.max(1, n + parseInt(b.getAttribute("data-paso"), 10)));
          out.textContent = n; p.personas = n; guardarPlan(p);
        });
      });
      if (sel) sel.addEventListener("change", function () { p.mes = sel.value; guardarPlan(p); });
      f.addEventListener("submit", function (e) {
        e.preventDefault();
        p.personas = n; p.mes = sel ? sel.value : ""; guardarPlan(p);
        var d = dest && dest.value ? "a " + dest.value : "y todavía no sé a dónde";
        var msg = "Hola, " + NOMBRE + ". Quisiera cotizar un viaje " + d + ", " + (p.mes ? "para " + p.mes : "con fecha por definir") + ", " + n + (n == 1 ? " persona." : " personas.");
        var b = $("button[type=submit]", f); if (b) { b.setAttribute("aria-busy", "true"); setTimeout(function () { b.removeAttribute("aria-busy"); }, 1200); }
        window.open(waUrl(msg), "_blank", "noopener");
      });
    }
    // lo que se eligió en el planificador se suma a los botones de los paquetes
    document.addEventListener("click", function (e) {
      var a = e.target.closest ? e.target.closest("a[data-msg]") : null;
      if (!a) return;
      var q = leerPlan();
      if (!q.personas && !q.mes) return;
      a.href = waUrl(a.getAttribute("data-msg") + extra(q));
    }, true);
  }

  /* ---------- rosa de rumbos ---------- */
  function initRosa() {
    var caja = $("[data-rosa]");
    if (!caja) return;
    var giro = $("[data-giro]", caja), aguja = $("[data-aguja]", caja), lectura = $("[data-lectura]", caja);
    var puntos = $$(".r-dest", caja);
    var lista = $$(".rosa-lista button", caja);
    var datos = puntos.map(function (g) {
      var panel = $("#rp-" + g.getAttribute("data-dest"));
      return { slug: g.getAttribute("data-dest"), rumbo: parseFloat(g.getAttribute("data-rumbo")), tipo: g.getAttribute("data-tipo"), g: g, panel: panel,
        nombre: lista.filter(function (b) { return b.getAttribute("data-ir") === g.getAttribute("data-dest"); })[0] };
    }).sort(function (a, b) { return a.rumbo - b.rumbo; });
    var filtro = "todos", actual = null, angulo = 0;
    function visibles() { return datos.filter(function (d) { return filtro === "todos" || d.tipo === filtro; }); }
    function girarA(r) {
      var dif = ((r - angulo) % 360 + 540) % 360 - 180;
      angulo += dif;
      aguja.style.transform = "rotate(" + angulo + "deg)";
    }
    function elegir(d, enfocar) {
      if (!d) return;
      actual = d;
      girarA(d.rumbo);
      datos.forEach(function (x) {
        x.g.classList.toggle("activo", x === d);
        if (x.panel) x.panel.hidden = x !== d;
        if (x.nombre) { if (x === d) x.nombre.setAttribute("aria-current", "true"); else x.nombre.removeAttribute("aria-current"); }
      });
      var km = $(".rp-datos div:nth-child(2) dd", d.panel);
      var nom = d.nombre ? d.nombre.firstChild.textContent : d.slug;
      lectura.innerHTML = "<b></b> <span class=\"num\"></span>";
      lectura.firstChild.textContent = nom;
      lectura.lastChild.textContent = Math.round(d.rumbo) + "° · " + (km ? km.textContent : "");
      giro.setAttribute("aria-valuenow", Math.round(d.rumbo));
      giro.setAttribute("aria-valuetext", nom + ", rumbo " + Math.round(d.rumbo) + " grados");
      if (enfocar && d.nombre && d.nombre.scrollIntoView && window.innerWidth < 1080) {
        var l = d.nombre.parentNode.parentNode;
        l.scrollTo({ left: d.nombre.parentNode.offsetLeft - 20, behavior: quieto ? "auto" : "smooth" });
      }
    }
    function paso(k) {
      var v = visibles(); if (!v.length) return;
      var i = v.indexOf(actual);
      elegir(v[(i + k + v.length) % v.length], true);
    }
    function masCercano(r) {
      var v = visibles(), mejor = null, dm = 999;
      v.forEach(function (d) { var x = Math.abs(((d.rumbo - r) % 360 + 540) % 360 - 180); if (x < dm) { dm = x; mejor = d; } });
      return mejor;
    }
    // filtros
    $$("[data-rosa-filtro] button", caja).forEach(function (b) {
      b.addEventListener("click", function () {
        filtro = b.getAttribute("data-f");
        $$("[data-rosa-filtro] button", caja).forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
        datos.forEach(function (d) {
          var on = filtro === "todos" || d.tipo === filtro;
          d.g.classList.toggle("apagado", !on);
          if (d.nombre) d.nombre.parentNode.classList.toggle("apagado", !on);
        });
        if (!actual || (filtro !== "todos" && actual.tipo !== filtro)) elegir(visibles()[0], true);
      });
    });
    lista.forEach(function (b) { b.addEventListener("click", function () { elegir(datos.filter(function (d) { return d.slug === b.getAttribute("data-ir"); })[0], false); }); });
    $$("[data-paso-rosa]", caja).forEach(function (b) { b.addEventListener("click", function () { paso(parseInt(b.getAttribute("data-paso-rosa"), 10)); }); });
    giro.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight" || e.key === "ArrowUp") { e.preventDefault(); paso(1); }
      if (e.key === "ArrowLeft" || e.key === "ArrowDown") { e.preventDefault(); paso(-1); }
    });
    // arrastrar para girar
    var arrastrando = false, movido = false, x0 = 0, y0 = 0;
    function anguloDe(e) {
      var r = giro.getBoundingClientRect();
      var dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      return (Math.atan2(dx, -dy) * 180 / Math.PI + 360) % 360;
    }
    giro.addEventListener("pointerdown", function (e) {
      arrastrando = true; movido = false; x0 = e.clientX; y0 = e.clientY;
      try { giro.setPointerCapture(e.pointerId); } catch (er) {}
    });
    giro.addEventListener("pointermove", function (e) {
      if (!arrastrando) return;
      if (!movido && Math.abs(e.clientX - x0) + Math.abs(e.clientY - y0) < 6) return;
      movido = true; giro.classList.add("arrastra");
      var a = anguloDe(e);
      var dif = ((a - angulo) % 360 + 540) % 360 - 180;
      angulo += dif;
      aguja.style.transform = "rotate(" + angulo + "deg)";
      var c = masCercano(a);
      datos.forEach(function (x) { x.g.classList.toggle("activo", x === c); });
    });
    function soltar(e) {
      if (!arrastrando) return;
      arrastrando = false; giro.classList.remove("arrastra");
      if (movido) { elegir(masCercano(anguloDe(e)), true); return; }
      var t = e.target.closest ? e.target.closest(".r-dest") : null;
      if (t && !t.classList.contains("apagado")) elegir(datos.filter(function (d) { return d.g === t; })[0], true);
      else elegir(masCercano(anguloDe(e)), true);
    }
    giro.addEventListener("pointerup", soltar);
    giro.addEventListener("pointercancel", function () { arrastrando = false; giro.classList.remove("arrastra"); if (actual) elegir(actual); });
    // estado inicial
    var primero = datos.filter(function (d) { return d.panel && !d.panel.hidden; })[0] || datos[0];
    angulo = primero.rumbo;
    elegir(primero, false);
  }

  /* ---------- pestañas (paquetes del momento) ---------- */
  function initTabs() {
    $$("[data-tabs]").forEach(function (c) {
      var tabs = $$("[role=tab]", c);
      function activar(t, foco) {
        tabs.forEach(function (x) {
          var on = x === t;
          x.setAttribute("aria-selected", on ? "true" : "false");
          x.tabIndex = on ? 0 : -1;
          var p = document.getElementById(x.getAttribute("aria-controls"));
          if (p) p.hidden = !on;
        });
        if (foco) t.focus();
      }
      tabs.forEach(function (t, i) {
        t.addEventListener("click", function () { activar(t, false); });
        t.addEventListener("keydown", function (e) {
          var k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
          if (k) { e.preventDefault(); activar(tabs[(i + k + tabs.length) % tabs.length], true); }
        });
      });
    });
  }

  /* ---------- filtro de destinos ---------- */
  function initFiltroDest() {
    var g = $("[data-filtro-dest]");
    if (!g) return;
    var bs = $$("button", g), items = $$(".dest");
    function aplicar(f) {
      bs.forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-f") === f ? "true" : "false"); });
      items.forEach(function (d) { d.classList.toggle("oculto", f !== "todos" && d.getAttribute("data-tipo") !== f); });
    }
    bs.forEach(function (b) { b.addEventListener("click", function () { aplicar(b.getAttribute("data-f")); }); });
  }

  /* ---------- filtro de paquetes (destino y duración) ---------- */
  function initFiltroPaq() {
    var c = $("[data-filtro-paq]");
    if (!c) return;
    var sel = $("[data-f-dest]", c), bs = $$("[data-f-dur] button", c), items = $$(".paq", c), cuenta = $("[data-cuenta]", c), vacio = $("[data-vacio]", c);
    var q = new URLSearchParams(location.search);
    var dur = q.get("dur") || "";
    if (q.get("destino")) sel.value = q.get("destino");
    if (sel.value !== (q.get("destino") || "")) sel.value = "";
    function aplicar() {
      var n = 0;
      items.forEach(function (p) {
        var on = (!sel.value || p.getAttribute("data-destino") === sel.value) && (!dur || p.getAttribute("data-dur") === dur);
        p.classList.toggle("oculto", !on); if (on) n++;
      });
      bs.forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-dur") === dur ? "true" : "false"); });
      cuenta.textContent = n + (n === 1 ? " paquete" : " paquetes");
      vacio.hidden = n > 0;
      var u = new URL(location.href);
      if (sel.value) u.searchParams.set("destino", sel.value); else u.searchParams.delete("destino");
      if (dur) u.searchParams.set("dur", dur); else u.searchParams.delete("dur");
      try { history.replaceState(null, "", u.pathname.split("/").pop() + u.search); } catch (e) {}
    }
    sel.addEventListener("change", aplicar);
    bs.forEach(function (b) { b.addEventListener("click", function () { dur = b.getAttribute("data-dur"); aplicar(); }); });
    var l = $("[data-limpiar]", c);
    if (l) l.addEventListener("click", function () { sel.value = ""; dur = ""; aplicar(); });
    aplicar();
  }

  /* ---------- visor de fotos (fichas) ---------- */
  function initVisor() {
    var hoja = $("[data-hoja]"), caja = $("[data-visor-caja]");
    if (!hoja || !caja) return;
    var fuentes = $$(".visor-fuentes li", hoja).map(function (li) { return li.getAttribute("data-src"); });
    var im = $("[data-visor-img]", caja), cuenta = $("[data-visor-cuenta]", caja), i = 0, origen = null;
    function mostrar(k) {
      i = (k + fuentes.length) % fuentes.length;
      im.src = fuentes[i];
      cuenta.textContent = "Fotos · " + (i + 1) + " de " + fuentes.length;
    }
    function tecla(e) {
      if (e.key === "Escape") cerrar();
      if (e.key === "ArrowRight") mostrar(i + 1);
      if (e.key === "ArrowLeft") mostrar(i - 1);
    }
    function abrir(k, b) { origen = b; mostrar(k); caja.hidden = false; document.body.style.overflow = "hidden"; document.addEventListener("keydown", tecla); $("[data-visor-cerrar]", caja).focus(); }
    function cerrar() { caja.hidden = true; document.body.style.overflow = ""; document.removeEventListener("keydown", tecla); if (origen) origen.focus(); }
    $$("[data-visor]", hoja).forEach(function (b) { b.addEventListener("click", function () { abrir(parseInt(b.getAttribute("data-visor"), 10), b); }); });
    $("[data-visor-cerrar]", caja).addEventListener("click", cerrar);
    $$("[data-visor-paso]", caja).forEach(function (b) { b.addEventListener("click", function () { mostrar(i + parseInt(b.getAttribute("data-visor-paso"), 10)); }); });
    caja.addEventListener("click", function (e) { if (e.target === caja) cerrar(); });
  }

  /* ---------- formulario de contacto que arma el WhatsApp ---------- */
  function initForm() {
    var f = $("[data-form]");
    if (!f) return;
    var p = leerPlan();
    if (p.mes && f.elements.mes) f.elements.mes.value = p.mes;
    if (p.personas && f.elements.personas) f.elements.personas.value = p.personas;
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var el = f.elements, err = $("[data-error=nombre]", f);
      var nombre = el.nombre.value.trim();
      if (!nombre) { err.hidden = false; el.nombre.setAttribute("aria-invalid", "true"); el.nombre.focus(); return; }
      err.hidden = true; el.nombre.removeAttribute("aria-invalid");
      var n = parseInt(el.personas.value, 10) || 1;
      var msg = "Hola, " + NOMBRE + ". Soy " + nombre + ". Quisiera cotizar un viaje" + (el.destino.value ? " a " + el.destino.value : "") +
        (el.mes.value ? ", para " + el.mes.value : "") + ", " + n + (n === 1 ? " persona." : " personas.") +
        (el.mensaje.value.trim() ? " " + el.mensaje.value.trim() : "");
      guardarPlan({ personas: n, mes: el.mes.value });
      var b = $("button[type=submit]", f); b.setAttribute("aria-busy", "true"); setTimeout(function () { b.removeAttribute("aria-busy"); }, 1200);
      window.open(waUrl(msg), "_blank", "noopener");
    });
  }

  /* ---------- entrada de la portada (una sola vez) ---------- */
  function initEntrada() {
    if (quieto || !$("[data-portada]")) return;
    var b = document.body;
    b.classList.add("entra");
    requestAnimationFrame(function () { requestAnimationFrame(function () { b.classList.add("va"); }); });
    setTimeout(function () { b.classList.remove("entra"); b.classList.remove("va"); }, 2600);
  }

  safe(initPausa, "pausa");
  safe(initEntrada, "entrada");
  safe(initIndice, "indice");
  safe(initSol, "sol");
  safe(initPlan, "plan");
  safe(initRosa, "rosa");
  safe(initTabs, "tabs");
  safe(initFiltroDest, "filtro-dest");
  safe(initFiltroPaq, "filtro-paq");
  safe(initVisor, "visor");
  safe(initForm, "form");
})();
