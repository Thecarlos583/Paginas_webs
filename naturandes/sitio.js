/* Naturandes · sitio.js (generado desde _generadores/naturandes_sitio.js). JS clásico, cada parte protegida. */
(function () {
  "use strict";
  var WA = "584141449427";
  var REDUCIDO = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var SABORES = [
    ["mora", "Mora", "#4A1838", "#F6E7EE"], ["guanabana", "Guanábana", "#DDE6C6", "#26331A"],
    ["durazno", "Durazno", "#F4A27A", "#3F1A08"], ["mango", "Mango", "#F2A81D", "#3A2205"],
    ["fresa", "Fresa", "#B82535", "#FFF1F1"], ["parchita", "Parchita", "#F2C230", "#3B2C03"],
    ["tamarindo", "Tamarindo", "#7A4A24", "#F8EBDD"], ["guayaba", "Guayaba", "#E0607A", "#3A0A14"]
  ];
  var ENTERAS = { mora: "Mora entera", guanabana: "Guanábana en motas", durazno: "Durazno entero", mango: "Mango entero", fresa: "Fresa entera", parchita: "Parchita con pepa" };
  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  function safe(fn, n) { try { fn(); } catch (e) { if (window.console) console.warn("[" + n + "]", e); } }
  function waUrl(msg) { return "https://wa.me/" + WA + "?text=" + encodeURIComponent(msg); }
  function abrirWa(msg, boton) {
    if (boton) { boton.setAttribute("aria-busy", "true"); setTimeout(function () { boton.removeAttribute("aria-busy"); }, 1600); }
    window.open(waUrl(msg), "_blank", "noopener");
  }
  function idx(id) { for (var i = 0; i < SABORES.length; i++) if (SABORES[i][0] === id) return i; return 0; }
  function num(v) { var n = parseInt(v, 10); return isNaN(n) ? 0 : n; }

  /* entrada de la portada, una sola vez */
  function initEntrada() {
    if (REDUCIDO || !$(".portada")) return;
    document.documentElement.classList.add("entra");
    setTimeout(function () { document.documentElement.classList.remove("entra"); }, 2600);
  }

  /* hoja del menú (teléfono) */
  function initHoja() {
    var hoja = $("#hoja"), btn = $(".abajo-menu");
    if (!hoja || !btn) return;
    function abrir() {
      hoja.hidden = false; btn.setAttribute("aria-expanded", "true");
      requestAnimationFrame(function () { requestAnimationFrame(function () { hoja.classList.add("abierta"); }); });
      var p = $(".hoja-nav a", hoja); if (p) p.focus({ preventScroll: true });
    }
    function cerrar() {
      hoja.classList.remove("abierta"); btn.setAttribute("aria-expanded", "false");
      setTimeout(function () { hoja.hidden = true; }, REDUCIDO ? 0 : 300); btn.focus({ preventScroll: true });
    }
    btn.addEventListener("click", function () { hoja.hidden ? abrir() : cerrar(); });
    $$("[data-cerrar]", hoja).forEach(function (b) { b.addEventListener("click", cerrar); });
    document.addEventListener("keydown", function (ev) { if (ev.key === "Escape" && !hoja.hidden) cerrar(); });
  }

  /* pasos − / + */
  function initPasos() {
    $$("[data-paso]").forEach(function (p) {
      var inp = $("input", p);
      function poner(v) {
        var min = num(inp.min), max = num(inp.max) || 999;
        v = Math.max(min, Math.min(max, v)); inp.value = v;
        inp.dispatchEvent(new Event("input", { bubbles: true }));
      }
      $("[data-menos]", p).addEventListener("click", function () { poner(num(inp.value) - 1); });
      $("[data-mas]", p).addEventListener("click", function () { poner(num(inp.value) + 1); });
      inp.addEventListener("change", function () { poner(num(inp.value)); });
    });
  }

  /* portada: sabor activo (lo mueven los discos 3D, los chips, las flechas y la barra) */
  var Portada = null;
  function initPortada() {
    var por = $(".portada"); if (!por) return;
    var chips = $$(".chip", por), tintes = $$(".tinte", por), lunas = $$(".luna-foto", por);
    var cuenta = $("[data-cuenta]", por), meta = $("[data-meta]", por), waBtn = $("[data-portada-wa]", por);
    var nombreWa = $("[data-nombre-sabor]", por), selBarra = $("[data-barra-sabor]");
    var ficha = $("[data-disco-ficha]", por), fichaPedir = $("[data-disco-pedir]", por);
    var actual = 0, discos = null;
    function poner(i, desde) {
      i = Math.max(0, Math.min(SABORES.length - 1, i));
      var s = SABORES[i]; actual = i;
      por.setAttribute("data-sabor", s[0]); por.style.setProperty("--c", s[2]); por.style.setProperty("--t", s[3]);
      tintes.forEach(function (t, k) { t.classList.toggle("es-activo", k === i); });
      lunas.forEach(function (l, k) {
        if (k === i && !l.getAttribute("src")) {
          var u = matchMedia("(max-width: 700px)").matches ? l.getAttribute("data-c-movil") : l.getAttribute("data-c-imagen");
          if (u) l.setAttribute("src", u);
        }
        l.classList.toggle("es-activa", k === i);
      });
      chips.forEach(function (c, k) { c.setAttribute("aria-selected", k === i ? "true" : "false"); c.tabIndex = k === i ? 0 : -1; });
      var chip = chips[i];
      if (chip && chip.parentNode && desde !== "carga") {
        var cont = chip.parentNode, izq = chip.offsetLeft - (cont.clientWidth - chip.offsetWidth) / 2;
        cont.scrollTo({ left: izq, behavior: REDUCIDO ? "auto" : "smooth" });
      }
      if (cuenta) cuenta.textContent = i + 1;
      if (meta) meta.textContent = "Pulpa de " + s[1].toLowerCase() + " · bolsa de 1 kg · " + (ENTERAS[s[0]] ? "también " + ENTERAS[s[0]].toLowerCase() : "solo en pulpa") + (s[0] === "guayaba" ? " · por confirmar" : "");
      if (waBtn) waBtn.href = waUrl("Hola, Naturandes. Quiero pedir pulpa de " + s[1].toLowerCase() + ".");
      if (nombreWa) nombreWa.textContent = s[1].toLowerCase();
      if (selBarra && selBarra.value !== s[0]) selBarra.value = s[0];
      if (ficha) {
        var a = $("a", ficha); if (a) { a.href = "sabor-" + s[0] + ".html"; a.textContent = "Ver la ficha de " + s[1].toLowerCase(); }
      }
      if (fichaPedir) fichaPedir.href = waUrl("Hola, Naturandes. Quiero pedir pulpa de " + s[1].toLowerCase() + ".");
      if (discos && desde !== "discos") discos.ir(i);
    }
    chips.forEach(function (c, k) {
      c.addEventListener("click", function () { poner(k); });
      c.addEventListener("keydown", function (ev) {
        var n = null;
        if (ev.key === "ArrowRight") n = k + 1; else if (ev.key === "ArrowLeft") n = k - 1;
        else if (ev.key === "Home") n = 0; else if (ev.key === "End") n = SABORES.length - 1;
        if (n !== null) { ev.preventDefault(); n = Math.max(0, Math.min(SABORES.length - 1, n)); poner(n); chips[n].focus(); }
      });
    });
    var ant = $("[data-ant]", por), sig = $("[data-sig]", por);
    if (ant) ant.addEventListener("click", function () { poner(actual - 1); });
    if (sig) sig.addEventListener("click", function () { poner(actual + 1); });
    if (selBarra) selBarra.addEventListener("change", function () { poner(idx(selBarra.value)); });
    Portada = {
      poner: poner, actual: function () { return actual; },
      conectar: function (d) { discos = d; por.classList.add("con-discos"); }
    };
    poner(0, "carga");
  }

  /* discos 3D: Three.js se carga solo cuando la portada está a la vista */
  function initDiscos() {
    var caja = $("[data-discos]"); if (!caja || !Portada) return;
    var cargado = false;
    function cargar() {
      if (cargado) return; cargado = true;
      if (navigator.connection && navigator.connection.saveData) return;
      var t = document.createElement("script");
      t.src = caja.getAttribute("data-three"); t.async = true;
      t.onload = function () {
        var d = document.createElement("script");
        d.src = caja.getAttribute("data-modulo"); d.async = true;
        d.onload = function () {
          if (!window.NaturandesDiscos) return;
          var ficha = $("[data-disco-ficha]");
          window.NaturandesDiscos.montar(caja, {
            reducido: REDUCIDO,
            inicial: Portada.actual(),
            alElegir: function (i) { Portada.poner(i, "discos"); },
            alListo: function (api) { Portada.conectar(api); },
            alDetalle: function () { if (ficha) { ficha.hidden = !ficha.hidden; if (!ficha.hidden) $("a", ficha).focus(); } },
            alPerder: function () { var p = $(".portada"); if (p) p.classList.remove("con-discos"); }
          });
        };
        document.body.appendChild(d);
      };
      document.body.appendChild(t);
    }
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (en) {
        if (en[0].isIntersecting) { io.disconnect(); if (window.requestIdleCallback) requestIdleCallback(cargar, { timeout: 700 }); else setTimeout(cargar, 200); }
      }, { rootMargin: "300px" });
      io.observe(caja);
    } else cargar();
  }

  /* barra de pedido montada en la portada */
  function initBarra() {
    var f = $("[data-barra]"); if (!f) return;
    f.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var s = SABORES[idx(f.sabor.value)], kg = Math.max(1, num(f.kg.value));
      var para = f.para.value === "negocio" ? "para mi negocio" : "para mi casa";
      abrirWa("Hola, Naturandes. Quiero pedir " + kg + " kg de pulpa de " + s[1].toLowerCase() + " " + para + ".", $("button[type=submit]", f));
    });
  }

  /* pestañas Jugo / Batido */
  function initPestanas() {
    $$(".pestanas").forEach(function (g) {
      var tabs = $$("[role=tab]", g);
      function activar(t) {
        tabs.forEach(function (x) {
          var on = x === t; x.setAttribute("aria-selected", on ? "true" : "false"); x.tabIndex = on ? 0 : -1;
          var p = document.getElementById(x.getAttribute("aria-controls")); if (p) p.hidden = !on;
        });
      }
      tabs.forEach(function (t, k) {
        t.addEventListener("click", function () { activar(t); });
        t.addEventListener("keydown", function (ev) {
          if (ev.key === "ArrowRight" || ev.key === "ArrowLeft") { ev.preventDefault(); var n = tabs[(k + (ev.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length]; activar(n); n.focus(); }
        });
      });
    });
  }

  /* calculadora de jugo */
  function initCalc() {
    var f = $("[data-calc]"); if (!f) return;
    var rKg = $("[data-res-kg]", f), rAgua = $("[data-res-agua]", f), rVasos = $("[data-res-vasos]", f), rSobra = $("[data-res-sobra]", f);
    var ultimo = null;
    function calcular() {
      var personas = Math.max(1, num(f.personas.value)), vasos = num(f.vasos.value) || 1;
      var modo = (f.querySelector("input[name=modo]:checked") || {}).value || "jugo";
      var necesarios = personas * vasos;
      var vasosPorKg = modo === "jugo" ? 16 : 12;    // jugo: 1 kg + 3 L ≈ 4 L; batido: ½ kg + 1 L ≈ 1,5 L → 1 kg ≈ 3 L
      var aguaPorKg = modo === "jugo" ? 3 : 2;
      var kg = Math.max(1, Math.ceil(necesarios / vasosPorKg));
      var rinde = kg * vasosPorKg;
      var r = { kg: kg, agua: kg * aguaPorKg, rinde: rinde, sobra: rinde - necesarios, personas: personas, modo: modo };
      [[rKg, r.kg], [rAgua, r.agua], [rVasos, r.rinde]].forEach(function (p) {
        if (String(p[0].textContent) !== String(p[1])) { p[0].textContent = p[1]; if (!REDUCIDO) { p[0].classList.remove("cambio"); void p[0].offsetWidth; p[0].classList.add("cambio"); } }
      });
      rSobra.textContent = r.sobra > 0 ? "Le sobran unos " + r.sobra + "." : "Justo para todos.";
      ultimo = r; return r;
    }
    f.addEventListener("input", calcular); f.addEventListener("change", calcular);
    f.addEventListener("submit", function (ev) {
      ev.preventDefault(); var r = ultimo || calcular();
      var s = SABORES[idx(f.sabor.value)];
      abrirWa("Hola, Naturandes. Quiero pedir " + r.kg + " kg de pulpa de " + s[1].toLowerCase() + " para " +
        (r.modo === "jugo" ? "un jugo" : "batidos") + " de unas " + r.personas + " personas (lo calculé en la página, es aproximado).", $("button[type=submit]", f));
    });
    calcular();
  }

  /* filtro del catálogo de sabores (queda en la URL) */
  function initFiltro() {
    var cat = $("[data-catalogo]"); if (!cat) return;
    var botones = $$(".filtro"), vacio = $("[data-vacio]"), fichas = $$(".ficha-c", cat);
    function aplicar(tipo, guardar) {
      var vis = 0;
      fichas.forEach(function (f) { var ok = tipo === "todos" || f.getAttribute("data-tipo") === tipo; f.hidden = !ok; if (ok) vis++; });
      botones.forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-filtro") === tipo ? "true" : "false"); });
      if (vacio) vacio.hidden = vis > 0;
      if (guardar && history.replaceState) { var u = new URL(location.href); if (tipo === "todos") u.searchParams.delete("tipo"); else u.searchParams.set("tipo", tipo); history.replaceState(null, "", u); }
    }
    $$("[data-filtro]").forEach(function (b) { b.addEventListener("click", function () { aplicar(b.getAttribute("data-filtro"), true); }); });
    var q = new URLSearchParams(location.search).get("tipo");
    if (q === "pulpa" || q === "entera") aplicar(q, false);
  }

  /* planilla al mayor */
  function initPlanilla() {
    var f = $("[data-planilla]"); if (!f) return;
    var total = $("[data-total-kg]", f), err = $("[data-error]", f);
    function sumar() {
      var t = 0; SABORES.forEach(function (s) { t += num(f["kg-" + s[0]].value); }); total.textContent = t; return t;
    }
    f.addEventListener("input", sumar);
    f.addEventListener("submit", function (ev) {
      ev.preventDefault(); err.textContent = "";
      if (!f.negocio.value.trim()) { err.textContent = "Escriba el nombre del negocio para armar la planilla."; f.negocio.focus(); return; }
      if (!f.sector.value.trim()) { err.textContent = "Escriba el pueblo o sector donde recibe el pedido."; f.sector.focus(); return; }
      var t = sumar(); if (!t) { err.textContent = "Agregue al menos un kilo de algún sabor."; var b = $("[data-mas]", f); if (b) b.focus(); return; }
      var l = ["Hola, Naturandes. Pedido al mayor para la ruta Mérida – Mucuchíes:", "", "Negocio: " + f.negocio.value.trim(), "Pueblo o sector: " + f.sector.value.trim()];
      if (f.nombre.value.trim()) l.push("Nombre: " + f.nombre.value.trim());
      l.push("", "Pulpas (bolsa de 1 kg):");
      SABORES.forEach(function (s) { var k = num(f["kg-" + s[0]].value); if (k) l.push("• " + s[1] + ": " + k + " kg"); });
      l.push("", "Total de pulpas: " + t + " kg");
      if (f.nota.value.trim()) l.push("Nota: " + f.nota.value.trim());
      l.push("", "Quedo atento al precio y al día de entrega. Gracias.");
      abrirWa(l.join("\n"), $("button[type=submit]", f));
    });
    sumar();
  }

  /* armador de pedidos */
  function initPedido() {
    var f = $("[data-pedido]"); if (!f) return;
    var msg = $("[data-msg]"), tKg = $("[data-tot-kg]"), tB = $("[data-tot-bolsas]"), err = $(".resumen [data-error]");
    var enviar = $("[data-enviar]"), vaciar = $("[data-vaciar]");
    var CLAVE = "naturandes-pedido";
    function leer() {
      var p = { pulpa: [], entera: [], kg: 0, bolsas: 0 };
      SABORES.forEach(function (s) { var n = num(f["p-" + s[0]].value); if (n) { p.pulpa.push([s[1], n]); p.kg += n; } });
      Object.keys(ENTERAS).forEach(function (id) { var n = num(f["e-" + id].value); if (n) { p.entera.push([ENTERAS[id], n]); p.bolsas += n; } });
      return p;
    }
    function armar() {
      var p = leer();
      $$(".ped-f", f).forEach(function (li) { li.classList.toggle("tiene", num($("input", li).value) > 0); });
      tKg.textContent = p.kg; tB.textContent = p.bolsas;
      if (!p.kg && !p.bolsas) { msg.textContent = "Elija al menos un sabor para armar el mensaje."; guardar(); return null; }
      var l = ["Hola, Naturandes. Quiero hacer este pedido:"];
      if (p.pulpa.length) { l.push("", "Pulpa (bolsas de 1 kg):"); p.pulpa.forEach(function (x) { l.push("• " + x[0] + ": " + x[1] + " kg"); }); }
      if (p.entera.length) { l.push("", "Fruta entera:"); p.entera.forEach(function (x) { l.push("• " + x[0] + ": " + x[1] + (x[1] === 1 ? " bolsa" : " bolsas")); }); }
      if (p.kg) l.push("", "Total de pulpa: " + p.kg + " kg");
      var nom = f.nombre.value.trim(), zona = f.zona.value.trim(), nota = f.nota.value.trim();
      l.push("", "Es para " + (f.para.value === "negocio" ? "mi negocio." : "mi casa."));
      if (nom) l.push("Nombre: " + nom);
      if (zona) l.push("Lo recibo en: " + zona);
      if (nota) l.push("Nota: " + nota);
      l.push("", "Gracias.");
      var t = l.join("\n"); msg.textContent = t; guardar(); return t;
    }
    function guardar() {
      try { var d = {}; $$("input,select,textarea", f).forEach(function (x) { if (x.name) d[x.name] = x.value; }); sessionStorage.setItem(CLAVE, JSON.stringify(d)); } catch (e) {}
    }
    try {
      var g = JSON.parse(sessionStorage.getItem(CLAVE) || "null");
      if (g) Object.keys(g).forEach(function (k) { if (f[k] && typeof f[k].value !== "undefined") f[k].value = g[k]; });
    } catch (e) {}
    var q = new URLSearchParams(location.search).get("sabor");
    if (q && f["p-" + q] && !num(f["p-" + q].value)) f["p-" + q].value = 1;
    f.addEventListener("input", armar); f.addEventListener("change", armar);
    enviar.addEventListener("click", function () {
      err.textContent = ""; var t = armar();
      if (!t) { err.textContent = "Agregue al menos un sabor con el botón +."; var b = $("[data-mas]", f); if (b) b.focus(); return; }
      abrirWa(t, enviar);
    });
    vaciar.addEventListener("click", function () {
      $$("[data-paso] input", f).forEach(function (x) { x.value = 0; }); armar();
    });
    armar();
  }

  /* hilo de montaña de Nosotros: se dibuja una vez al cargar (está en la primera pantalla) */
  function initHilo() {
    var h = $("[data-hilo]"); if (!h || REDUCIDO) return;
    h.classList.add("dibuja");
    setTimeout(function () { h.classList.remove("dibuja"); h.classList.add("dibujado"); }, 3200);
  }

  /* estado "abriendo WhatsApp" en los enlaces directos */
  function initWa() {
    $$("a[data-wa]").forEach(function (a) {
      a.addEventListener("click", function () { a.setAttribute("aria-busy", "true"); setTimeout(function () { a.removeAttribute("aria-busy"); }, 1600); });
    });
  }

  function initPausa() {
    document.addEventListener("visibilitychange", function () { document.body.classList.toggle("pausado", document.hidden); });
  }

  safe(initEntrada, "entrada"); safe(initHoja, "hoja"); safe(initPasos, "pasos"); safe(initPortada, "portada");
  safe(initDiscos, "discos"); safe(initBarra, "barra"); safe(initPestanas, "pestañas"); safe(initCalc, "calculadora");
  safe(initFiltro, "filtro"); safe(initPlanilla, "planilla"); safe(initPedido, "pedido"); safe(initHilo, "hilo");
  safe(initWa, "whatsapp"); safe(initPausa, "pausa");
})();
