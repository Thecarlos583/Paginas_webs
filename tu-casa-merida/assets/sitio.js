/* Tu Casa Mérida. Los inmuebles salen de datos/inmuebles.json. */
(function () {
  "use strict";
  var D = document, W = window;
  var $ = function (s, c) { return (c || D).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || D).querySelectorAll(s)); };
  var quieto = W.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var HORNEAR = /[?&]hornear/.test(location.search);
  var respaldoTxt = ($("#respaldo") || {}).textContent || "{\"inmuebles\":[]}";
  var DATOS = JSON.parse(respaldoTxt);

  function safe(fn, nombre) { try { fn(); } catch (e) { console.warn("[" + nombre + "]", e); } }

  /* ---------- Textos de apoyo ---------- */
  var TIPO = { apartamento: "Apartamento", casa: "Casa", townhouse: "Town house", local: "Local comercial" };
  var UN = { apartamento: "un apartamento", casa: "una casa", townhouse: "un town house", local: "un local comercial" };
  var OP = { venta: "En venta", alquiler: "En alquiler" };
  var VERBO = { venta: "comprar", alquiler: "alquilar" };

  function esc(t) {
    return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c];
    });
  }
  function miles(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, "."); }
  function precioTxt(p) { return "US$ " + miles(p.precio) + (p.operacion === "alquiler" ? " al mes" : ""); }
  function foto(url, w, h) {
    if (!url) return "";
    if (url.indexOf("images.unsplash.com") === -1) return url;
    return url + "?w=" + w + (h ? "&h=" + h : "") + "&q=68&auto=format&fit=crop";
  }
  function wa(texto) { return "https://wa.me/" + DATOS.whatsapp + "?text=" + encodeURIComponent(texto); }
  function todos() { return DATOS.inmuebles || []; }
  function porId(id) { return todos().filter(function (p) { return p.id === id; })[0]; }
  function plural(n, uno, varios) { return n + " " + (n === 1 ? uno : varios); }

  var ICO = {
    cama: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 18V6m0 8h18v4m0-4v-2a3 3 0 0 0-3-3h-7v5M7 12.5a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.6Z"/></svg>',
    bano: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16v2a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5v-2Zm2 0V6a2 2 0 0 1 4 0M8 19l-1 2m9-2 1 2"/></svg>',
    area: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5m11-5v5h-5"/></svg>',
    pin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s7-6.2 7-11.5a7 7 0 0 0-14 0C5 14.800 12 21 12 21Zm0-9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z"/></svg>',
    marca: '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="relleno" d="M6 3.5h12v17l-6-4.200-6 4.200v-17Z"/></svg>',
    wa: '<svg viewBox="0 0 24 24" aria-hidden="true" class="ico-wa"><path d="M12 2a10 10 0 0 0-8.6 15.100L2 22l5-1.300A10 10 0 1 0 12 2Zm0 18.200a8.2 8.2 0 0 1-4.2-1.200l-.3-.2-3 .8.8-2.900-.2-.3A8.2 8.2 0 1 1 12 20.200Zm4.500-6.100c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.6.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.300-2.9c-.3-.4.300-.4.700-1.300.1-.2 0-.3 0-.5l-.8-1.800c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.200 5.2 5.2 0 0 0 1.100 2.700 11.8 11.8 0 0 0 4.500 4c1.700.7 2.300.8 3.200.6.500 0 1.500-.6 1.700-1.200s.2-1.100.2-1.200-.2-.2-.5-.3Z"/></svg>'
  };

  /* ---------- Favoritos (en este teléfono) ---------- */
  var CLAVE = "tcm-favoritos", memoria = [];
  function leer() {
    try { var v = JSON.parse(localStorage.getItem(CLAVE) || "[]"); return Array.isArray(v) ? v : []; }
    catch (e) { return memoria; }
  }
  function guardar(v) { memoria = v; try { localStorage.setItem(CLAVE, JSON.stringify(v)); } catch (e) {} }
  function favoritos() { return leer().filter(porId); }
  function alternar(id) {
    var v = favoritos(), i = v.indexOf(id), estaba = i > -1;
    if (estaba) v.splice(i, 1); else v.push(id);
    guardar(v);
    var primera = false;
    try { primera = !localStorage.getItem("tcm-aviso"); localStorage.setItem("tcm-aviso", "1"); } catch (e) {}
    avisar(estaba ? "Quitado de sus favoritos" : (primera ? "Guardado solo en este teléfono. Si borra los datos del navegador, la lista se pierde." : "Guardado en favoritos"), !estaba);
    refrescarFavoritos(id);
  }
  var tAviso;
  function avisar(texto, conEnlace) {
    var a = $("#aviso"); if (!a) return;
    a.innerHTML = "<span>" + esc(texto) + "</span>" + (conEnlace && D.body.dataset.pagina !== "favoritos" ? "<a href=\"favoritos.html\">Ver lista</a>" : "");
    a.classList.add("visible");
    clearTimeout(tAviso);
    tAviso = setTimeout(function () { a.classList.remove("visible"); }, 4200);
  }
  function marcarBotones() {
    var v = favoritos();
    $$("[data-guardar]").forEach(function (b) {
      var si = v.indexOf(b.dataset.guardar) > -1;
      b.setAttribute("aria-pressed", si ? "true" : "false");
      var t = $("span", b); if (t) t.textContent = si ? "Guardado" : "Guardar";
    });
    $$("[data-cuenta]").forEach(function (c) { c.textContent = v.length; c.hidden = !v.length; });
  }
  function refrescarFavoritos(id) {
    marcarBotones();
    $$("[data-cuenta]").forEach(function (c) { c.classList.remove("salta"); void c.offsetWidth; c.classList.add("salta"); });
    safe(pintarLista, "lista");
    safe(pintarDemoLista, "demo-lista");
  }
  function mensajeLista(ids, nota) {
    var items = ids.map(porId).filter(Boolean);
    if (!items.length) return "Hola, Tu Casa Mérida. Quiero información sobre sus inmuebles.";
    var t = "Hola, Tu Casa Mérida. " + (items.length === 1 ? "Me interesa este inmueble" : "Me interesan estos inmuebles") + " de la vista previa:\n";
    t += items.map(function (p, i) {
      return (i + 1) + ". " + p.id + ", " + p.titulo + ", " + p.zona + ", " + precioTxt(p) + (p.ejemplo ? " (ejemplo)" : "");
    }).join("\n");
    if (nota) t += "\n" + nota.trim();
    return t + "\n¿Me pueden dar información?";
  }
  function mensajeUno(p) {
    return "Hola, Tu Casa Mérida. Me interesa el " + p.id + " (" + p.titulo + ", " + p.zona + ", " + precioTxt(p) + ")" +
      (p.ejemplo ? ", que vi como ejemplo en la vista previa" : "") + ". ¿Me pueden dar información?";
  }

  /* ---------- Afiche de inmueble ---------- */
  function rasgos(p) {
    var l = [];
    if (p.habitaciones) l.push(ICO.cama + "<span>" + plural(p.habitaciones, "hab.", "hab.") + "</span>");
    if (p.banos) l.push(ICO.bano + "<span>" + plural(p.banos, "baño", "baños") + "</span>");
    if (p.metros) l.push(ICO.area + "<span>" + p.metros + " m²</span>");
    return "<ul class=\"rasgos\">" + l.map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</ul>";
  }
  function botonGuardar(p) {
    return "<button type=\"button\" class=\"guardar\" data-guardar=\"" + esc(p.id) + "\" aria-pressed=\"false\">" + ICO.marca + "<span>Guardar</span></button>";
  }
  function afiche(p, nivel) {
    var h = nivel || "h3", href = "inmueble.html?id=" + encodeURIComponent(p.id);
    return "<article class=\"ficha-v op-" + esc(p.operacion) + "\">" +
      "<p class=\"banda\"><span>" + OP[p.operacion] + "</span><span class=\"ref\">" + esc(p.id) + "</span></p>" +
      "<a class=\"marco\" href=\"" + href + "\" tabindex=\"-1\" aria-hidden=\"true\"><img src=\"" + foto(p.fotos[0], 640, 440) + "\" alt=\"\" width=\"640\" height=\"440\" loading=\"lazy\" decoding=\"async\">" +
      (p.ejemplo ? "<span class=\"et et-ej\">Ejemplo</span><span class=\"et et-ref\">Imagen referencial</span>" : "") + "</a>" +
      "<div class=\"cuerpo\"><p class=\"precio\">US$ " + miles(p.precio) + (p.operacion === "alquiler" ? "<small> al mes</small>" : "") + "</p>" +
      "<" + h + " class=\"nombre\"><a href=\"" + href + "\">" + esc(p.titulo) + "</a></" + h + ">" +
      "<p class=\"zona\">" + ICO.pin + esc(p.zona) + "</p>" + rasgos(p) +
      "<div class=\"pie-ficha\"><a class=\"ver\" href=\"" + href + "\">Ver ficha</a>" + botonGuardar(p) + "</div></div></article>";
  }

  /* ---------- Menú del teléfono ---------- */
  function initMenu() {
    var b = $("#abrir-menu"), h = $("#menu"); if (!b || !h) return;
    function poner(abierto) {
      b.setAttribute("aria-expanded", abierto);
      if (abierto) { h.hidden = false; requestAnimationFrame(function () { h.classList.add("abierta"); }); var a = $("a", h); if (a) a.focus(); }
      else { h.classList.remove("abierta"); setTimeout(function () { h.hidden = true; }, quieto ? 0 : 200); }
    }
    b.addEventListener("click", function () { poner(h.hidden); });
    h.addEventListener("click", function (e) { if (e.target === h || e.target.closest("[data-cerrar]")) { poner(false); b.focus(); } });
    D.addEventListener("keydown", function (e) { if (e.key === "Escape" && !h.hidden) { poner(false); b.focus(); } });
  }

  /* ---------- Escena firma: la vitrina que contesta ---------- */
  var vit = { op: null, tipo: null, hab: null };
  function coincide(p, r, conHab) {
    if (r.op && p.operacion !== r.op) return false;
    if (r.tipo && p.tipo !== r.tipo) return false;
    if (!conHab || !r.hab || r.hab === "x") return true;
    var v = r.tipo === "local" ? p.banos : p.habitaciones;
    return r.hab === "4" ? v >= 4 : (r.tipo === "local" && r.hab === "2" ? v >= 2 : v === Number(r.hab));
  }
  function habTxt(r) {
    if (!r.hab || r.hab === "x") return "";
    if (r.tipo === "local") return r.hab === "2" ? " con 2 baños o más" : " con 1 baño";
    return r.hab === "4" ? " de 4 habitaciones o más" : " de " + plural(Number(r.hab), "habitación", "habitaciones");
  }
  function frase(r) {
    return "Busco " + (r.op ? VERBO[r.op] : "comprar o alquilar") + " " + (r.tipo ? UN[r.tipo] : "un inmueble") + habTxt(r) + " en Mérida";
  }
  function voltear(li, cambiar, retraso) {
    if (quieto || !li.animate || li.offsetParent === null) { cambiar(); return; }
    var a = li.animate([{ transform: "perspective(900px) rotateY(0)" }, { transform: "perspective(900px) rotateY(88deg)" }],
      { duration: 170, delay: retraso || 0, easing: "cubic-bezier(.55,0,1,.45)", fill: "forwards" });
    var hecho = false;
    function seguir() {
      if (hecho) return; hecho = true; cambiar(); a.cancel();
      li.animate([{ transform: "perspective(900px) rotateY(-88deg)" }, { transform: "perspective(900px) rotateY(0)" }],
        { duration: 360, easing: "cubic-bezier(.23,1,.32,1)" });
    }
    a.onfinish = seguir; setTimeout(seguir, 600);
  }
  function initVitrina() {
    var v = $("#vitrina"); if (!v) return;
    var lis = $$(".afiche", v), pasos = $$(".pasos button", v), res = $("#resumen"), enviar = $("#enviar-busqueda"),
        otra = $("#otra-vez"), ver = $("#ver-catalogo"), q3 = lis[2];
    var q3Hab = $(".opciones", q3).innerHTML, q3Titulo = $(".preg", q3).textContent;

    function activo(i) {
      lis.forEach(function (l, k) { l.classList.toggle("activo", k === i); });
      pasos.forEach(function (b, k) { b.setAttribute("aria-current", k === i ? "step" : "false"); });
    }
    function pintarResumen(extra) {
      var n = (vit.op ? 1 : 0) + (vit.tipo ? 1 : 0) + (vit.hab ? 1 : 0);
      res.textContent = n === 0 ? "Responda y la vitrina le muestra lo que encaja." : frase(vit) + "." + (extra || "");
      enviar.href = wa("Hola, Tu Casa Mérida. " + (n ? frase(vit) + "." : "Quiero contarles lo que busco.") + (enviar.dataset.ids || "") + " ¿Me ayudan?");
      otra.hidden = n === 0;
      v.toggleAttribute("data-vacia", n === 0);
      pasos.forEach(function (b, k) { b.classList.toggle("lleno", !!vit[lis[k].dataset.q]); });
    }
    function prepararQ3() {
      var local = vit.tipo === "local";
      $(".preg", q3).textContent = local ? "¿Cuántos baños?" : q3Titulo;
      $(".opciones", q3).innerHTML = local
        ? '<button type="button" data-v="1"><b>1</b><span>baño</span></button><button type="button" data-v="2"><b>2+</b><span>baños</span></button><button type="button" data-v="x" class="ancho"><span>Me da igual</span></button>'
        : q3Hab;
      pasos[2].lastChild.textContent = local ? "Baños" : "Habitaciones";
    }
    function resultados() {
      var exactos = todos().filter(function (p) { return coincide(p, vit, true); });
      var muestra = exactos.slice(0, 3);
      if (muestra.length < 3) {
        var otros = todos().filter(function (p) { return p.operacion === vit.op && muestra.indexOf(p) === -1; });
        var pts = function (p) { return (p.tipo === vit.tipo ? 10 : 0) - Math.abs((p.habitaciones || 0) - (Number(vit.hab) || p.habitaciones || 0)); };
        otros.sort(function (a, b) { return pts(b) - pts(a); });
        muestra = muestra.concat(otros.slice(0, 2 - muestra.length > 0 ? 2 - muestra.length : 0));
      }
      var nota = exactos.length ? " " + plural(exactos.length, "ejemplo encaja.", "ejemplos encajan.") : " No hay un ejemplo exacto, estos se le parecen.";
      enviar.dataset.ids = muestra.length ? " En la vista previa vi: " + muestra.map(function (p) { return p.id; }).join(", ") + "." : "";
      v.dataset.estado = "resultados";
      lis.forEach(function (li, k) {
        var p = muestra[k], caja = $(".cara-res", li), parecido = p && exactos.indexOf(p) === -1;
        voltear(li, function () {
          caja.innerHTML = p ? (parecido ? '<p class="parecido">Se le parece</p>' : "") + afiche(p) :
            '<div class="sin-mas"><p class="grande">¿Busca algo distinto?</p><p>Cuéntenos la zona y el presupuesto que tiene en mente.</p><a class="btn btn-wa" target="_blank" rel="noopener" href="' +
            wa("Hola, Tu Casa Mérida. " + frase(vit) + ". Les cuento mi zona y presupuesto:") + '">' + ICO.wa + '<span>Contarles más</span></a></div>';
          caja.hidden = false; $(".cara-preg", li).hidden = true; marcarBotones();
        }, k * 90);
      });
      setTimeout(function () {
        var r = $(".respuesta", v);
        if (r.getBoundingClientRect().bottom > W.innerHeight - 70) r.scrollIntoView({ block: "end", behavior: quieto ? "auto" : "smooth" });
      }, quieto ? 0 : 800);
      var q = "?tipo=" + vit.tipo + (vit.hab && vit.hab !== "x" ? (vit.tipo === "local" ? "&banos=" : "&hab=") + vit.hab : "");
      ver.href = (vit.op === "alquiler" ? "alquilar.html" : "comprar.html") + q;
      ver.hidden = false;
      pintarResumen(nota);
    }
    function volver(i) {
      if (v.dataset.estado !== "resultados") { activo(i); return; }
      v.dataset.estado = "preguntas"; ver.hidden = true; enviar.dataset.ids = "";
      lis.forEach(function (li, k) {
        voltear(li, function () { $(".cara-res", li).hidden = true; $(".cara-preg", li).hidden = false; }, k * 60);
      });
      activo(i); pintarResumen();
    }
    function responder(li, valor, boton) {
      var q = li.dataset.q;
      if (q === "tipo" && vit.tipo !== valor && (vit.tipo === "local" || valor === "local")) vit.hab = null;
      vit[q] = valor;
      $$("button[data-v]", li).forEach(function (b) { b.setAttribute("aria-pressed", b === boton ? "true" : "false"); });
      li.classList.add("contestado");
      if (q === "tipo") { prepararQ3(); if (!vit.hab) q3.classList.remove("contestado"); }
      pintarResumen();
      if (vit.op && vit.tipo && vit.hab) { setTimeout(resultados, quieto ? 0 : 260); return; }
      var sig = ["op", "tipo", "hab"].filter(function (k) { return !vit[k]; })[0];
      setTimeout(function () { activo(["op", "tipo", "hab"].indexOf(sig)); }, quieto ? 0 : 220);
    }
    v.addEventListener("click", function (e) {
      var b = e.target.closest("button[data-v]");
      if (b) { responder(b.closest(".afiche"), b.dataset.v, b); return; }
      var paso = e.target.closest(".pasos button");
      if (paso) volver(pasos.indexOf(paso));
    });
    otra.addEventListener("click", function () {
      vit = { op: null, tipo: null, hab: null };
      lis.forEach(function (li) { li.classList.remove("contestado"); $$("button[data-v]", li).forEach(function (b) { b.setAttribute("aria-pressed", "false"); }); });
      volver(0); prepararQ3(); activo(0); pintarResumen();
    });
    activo(0); pintarResumen();
  }

  /* ---------- Inicio: destacados y zonas ---------- */
  var opDestacada = "venta";
  function pintarDestacados() {
    var c = $("#destacados"); if (!c) return;
    var l = todos().filter(function (p) { return p.operacion === opDestacada; });
    l.sort(function (a, b) { return (b.destacado ? 1 : 0) - (a.destacado ? 1 : 0); });
    c.innerHTML = l.slice(0, 6).map(function (p) { return afiche(p); }).join("");
    c.scrollLeft = 0;
    var todosLink = $("#ver-destacados");
    if (todosLink) {
      todosLink.href = opDestacada === "venta" ? "comprar.html" : "alquilar.html";
      todosLink.textContent = opDestacada === "venta" ? "Ver todo lo que está en venta" : "Ver todo lo que está en alquiler";
    }
  }
  function initDestacados() {
    var c = $("#destacados"); if (!c) return;
    pintarDestacados();
    $$("[data-tab]").forEach(function (b) {
      b.addEventListener("click", function () {
        opDestacada = b.dataset.tab;
        $$("[data-tab]").forEach(function (x) { x.setAttribute("aria-selected", x === b ? "true" : "false"); });
        pintarDestacados(); marcarBotones();
      });
    });
    function paso(d) {
      var t = c.firstElementChild;
      c.scrollBy({ left: d * (t ? t.offsetWidth + 20 : 320), behavior: quieto ? "auto" : "smooth" });
    }
    var a = $("#antes"), s = $("#despues");
    if (a) a.addEventListener("click", function () { paso(-1); });
    if (s) s.addEventListener("click", function () { paso(1); });
  }
  function zonas() {
    var o = []; todos().forEach(function (p) { if (o.indexOf(p.zona) === -1) o.push(p.zona); }); return o;
  }
  function initZonas() {
    var caja = $("#zonas"), panel = $("#zona-panel"); if (!caja || !panel) return;
    var actual = zonas()[0];
    function pintar() {
      caja.innerHTML = zonas().map(function (z) {
        return '<button type="button" aria-pressed="' + (z === actual) + '" data-zona="' + esc(z) + '">' + ICO.pin + "<span>" + esc(z) + "</span></button>";
      }).join("");
      var l = todos().filter(function (p) { return p.zona === actual; });
      panel.innerHTML = '<h3>En ' + esc(actual) + '</h3><ul>' + l.slice(0, 4).map(function (p) {
        return '<li><a href="inmueble.html?id=' + encodeURIComponent(p.id) + '"><img src="' + foto(p.fotos[0], 180, 140) + '" alt="" width="90" height="70" loading="lazy"><span class="t"><b>' + esc(p.titulo) + "</b><span>" + OP[p.operacion] + (p.ejemplo ? ", ejemplo" : "") + '</span></span><span class="p">US$ ' + miles(p.precio) + "</span></a></li>";
      }).join("") + "</ul>";
    }
    caja.onclick = function (e) {
      var b = e.target.closest("button[data-zona]"); if (!b) return;
      actual = b.dataset.zona; pintar();
      var n = $('[data-zona="' + actual.replace(/"/g, "") + '"]', caja); if (n) n.focus();
    };
    pintar();
  }
  function pintarDemoLista() {
    var c = $("#demo-fotos"), m = $("#demo-mensaje"); if (!c || !m) return;
    var l = todos().filter(function (p) { return p.destacado; }).slice(0, 4);
    var v = favoritos();
    c.innerHTML = l.map(function (p) {
      return '<div class="mini"><img src="' + foto(p.fotos[0], 360, 270) + '" alt="' + esc(p.titulo) + '" width="360" height="270" loading="lazy"><p><b>US$ ' + miles(p.precio) + "</b><span>" + esc(p.titulo) + "</span></p>" + botonGuardar(p) + "</div>";
    }).join("");
    m.textContent = v.length ? mensajeLista(v) : "Toque Guardar en los que le gusten y aquí se escribe su mensaje.";
    m.classList.toggle("vacia", !v.length);
    var b = $("#demo-enviar");
    if (b) { b.href = wa(mensajeLista(v)); b.hidden = !v.length; }
    marcarBotones();
  }
  function initVenderMini() {
    var f = $("#mini-vender"); if (!f) return;
    function pintar() {
      var op = $("input[name=mop]:checked", f).value, tipo = $("input[name=mtipo]:checked", f).value;
      $("#letrero-op").textContent = op === "venta" ? "Se vende" : "Se alquila";
      $("#letrero-tipo").textContent = TIPO[tipo];
      $("#mini-seguir").href = "vender.html?op=" + op + "&tipo=" + tipo;
    }
    f.addEventListener("change", pintar); pintar();
  }

  /* ---------- Catálogo con filtros ---------- */
  function initCatalogo() {
    var rej = $("#rejilla"); if (!rej) return;
    var op = D.body.dataset.op, f = $("#filtros"), cuenta = $("#cuenta"), hoja = $("#panel-filtros"), abrir = $("#abrir-filtros");
    var base = function () { return todos().filter(function (p) { return p.operacion === op; }); };
    var precios = op === "venta" ? [20000, 30000, 45000, 60000, 80000, 100000] : [200, 250, 300, 350, 400, 500];
    ["desde", "hasta"].forEach(function (n) {
      var s = f.elements[n];
      s.innerHTML = '<option value="">' + (n === "desde" ? "Sin mínimo" : "Sin máximo") + "</option>" +
        precios.map(function (x) { return '<option value="' + x + '">US$ ' + miles(x) + "</option>"; }).join("");
    });
    f.elements.zona.innerHTML = '<option value="">Todas las zonas</option>' + zonas().map(function (z) { return "<option>" + esc(z) + "</option>"; }).join("");
    var q = new URLSearchParams(location.search);
    ["tipo", "hab", "banos", "zona", "desde", "hasta"].forEach(function (n) {
      var v = q.get(n); if (v == null) return;
      var campo = f.elements[n];
      if (campo.tagName === "SELECT") campo.value = $$("option", campo).some(function (o) { return o.value === v; }) ? v : "";
      else if ($$("input[name=" + n + "]", f).some(function (i) { return i.value === v; })) campo.value = v;
    });
    function valores() {
      var o = {}; ["tipo", "hab", "banos", "zona", "desde", "hasta"].forEach(function (n) { o[n] = f.elements[n].value || ""; }); return o;
    }
    function pintar(escribirURL) {
      var v = valores();
      var desde = Number(v.desde) || 0, hasta = Number(v.hasta) || Infinity;
      var l = base().filter(function (p) {
        return (!v.tipo || p.tipo === v.tipo) && (!v.hab || p.habitaciones >= Number(v.hab)) &&
          (!v.banos || p.banos >= Number(v.banos)) && (!v.zona || p.zona === v.zona) && p.precio >= desde && p.precio <= hasta;
      });
      l.sort(function (a, b) { return a.precio - b.precio; });
      rej.innerHTML = l.length ? l.map(function (p) { return afiche(p, "h2"); }).join("") :
        '<div class="vacio"><h2>Ningún ejemplo cumple todos esos filtros</h2><p>Quite alguno o cuéntenos lo que busca.</p><div class="fila"><button type="button" class="btn btn-linea" data-limpiar>Quitar filtros</button><a class="btn btn-wa" target="_blank" rel="noopener" href="' +
        wa("Hola, Tu Casa Mérida. Busco " + VERBO[op] + " algo en Mérida y quiero contarles los detalles.") + '">' + ICO.wa + "<span>Escribir por WhatsApp</span></a></div></div>";
      cuenta.textContent = plural(l.length, "inmueble", "inmuebles");
      var activos = Object.keys(v).filter(function (k) { return v[k]; }).length;
      $$("[data-activos]").forEach(function (x) { x.textContent = activos; x.hidden = !activos; });
      var ap = $("#aplicar"); if (ap) ap.textContent = "Ver " + plural(l.length, "inmueble", "inmuebles");
      var regla = $("#regla");
      if (regla) {
        var todosP = base().map(function (p) { return p.precio; });
        var min = Math.min.apply(null, todosP), max = Math.max.apply(null, todosP);
        regla.innerHTML = base().map(function (p) {
          var x = max === min ? 50 : (p.precio - min) / (max - min) * 100;
          return '<i style="left:' + x.toFixed(1) + '%"' + (p.precio >= desde && p.precio <= hasta ? ' class="dentro"' : "") + "></i>";
        }).join("");
      }
      if (escribirURL) {
        var s = new URLSearchParams();
        Object.keys(v).forEach(function (k) { if (v[k]) s.set(k, v[k]); });
        var qs = s.toString();
        try { history.replaceState(null, "", location.pathname + (qs ? "?" + qs : "")); } catch (e) {}
      }
      marcarBotones();
    }
    function limpiar() { f.reset(); f.elements.tipo.value = ""; f.elements.hab.value = ""; f.elements.banos.value = ""; pintar(true); }
    f.addEventListener("change", function () { pintar(true); });
    f.addEventListener("submit", function (e) { e.preventDefault(); panel(false); });
    D.addEventListener("click", function (e) { if (e.target.closest("[data-limpiar]")) limpiar(); });
    function panel(si) {
      hoja.classList.toggle("abierta", si); D.body.classList.toggle("sin-scroll", si);
      abrir.setAttribute("aria-expanded", si);
      if (si) { var c = $("[data-cerrar]", hoja); if (c) c.focus(); } else if (hoja.contains(D.activeElement)) abrir.focus();
    }
    abrir.addEventListener("click", function () { panel(true); });
    hoja.addEventListener("click", function (e) { if (e.target === hoja || e.target.closest("[data-cerrar]")) panel(false); });
    D.addEventListener("keydown", function (e) { if (e.key === "Escape" && hoja.classList.contains("abierta")) panel(false); });
    var comp = $("#compartir-busqueda");
    if (comp) comp.addEventListener("click", function () { compartir("Búsqueda en Tu Casa Mérida", location.href); });
    pintar(false);
    initCatalogo.repintar = function () { pintar(false); };
  }
  function compartir(titulo, url) {
    if (navigator.share) { navigator.share({ title: titulo, url: url }).catch(function () {}); return; }
    var listo = function () { avisar("Enlace copiado"); };
    if (navigator.clipboard) navigator.clipboard.writeText(url).then(listo, function () { avisar("Copie el enlace desde la barra del navegador"); });
    else avisar("Copie el enlace desde la barra del navegador");
  }

  /* ---------- Ficha ---------- */
  function pintarFicha() {
    var c = $("#ficha"); if (!c) return;
    var pedido = new URLSearchParams(location.search).get("id");
    var p = porId(pedido) || todos()[0]; if (!p) return;
    var falta = pedido && !porId(pedido);
    D.title = p.titulo + " (" + p.id + ") | Tu Casa Mérida";
    var lista = p.operacion === "venta" ? "comprar.html" : "alquilar.html";
    var fotos = p.fotos.map(function (u, i) {
      return '<button type="button" class="g-foto" data-i="' + i + '" aria-label="Ampliar foto ' + (i + 1) + " de " + p.fotos.length + '"><img src="' + foto(u, 1100, 800) + '" srcset="' + foto(u, 640, 465) + " 640w, " + foto(u, 1100, 800) + ' 1100w" sizes="(min-width: 900px) 60vw, 100vw" alt="' + (i === 0 ? esc(p.titulo) : "") + '" width="1100" height="800"' + (i === 0 ? ' fetchpriority="high"' : ' loading="lazy"') + "></button>";
    }).join("");
    var parecidos = todos().filter(function (x) { return x.operacion === p.operacion && x.id !== p.id; })
      .sort(function (a, b) { return (b.tipo === p.tipo) - (a.tipo === p.tipo) || Math.abs(a.precio - p.precio) - Math.abs(b.precio - p.precio); }).slice(0, 3);
    c.innerHTML =
      (falta ? '<p class="contenedor aviso-falta">Ese inmueble ya no está en la lista. Le mostramos otro.</p>' : "") +
      '<nav class="miga contenedor" aria-label="Ruta"><a href="' + lista + '">Volver a ' + (p.operacion === "venta" ? "Comprar" : "Alquilar") + "</a></nav>" +
      '<div class="galeria contenedor n' + Math.min(p.fotos.length, 4) + '"><div class="g-pista">' + fotos + "</div>" +
      (p.ejemplo ? '<span class="et et-ej">Ejemplo</span><span class="et et-ref">Imagen referencial</span>' : "") +
      '<span class="g-cuenta" aria-hidden="true">1 / ' + p.fotos.length + "</span></div>" +
      '<div class="ficha-cuerpo contenedor"><div class="ficha-texto">' +
      "<h1>" + esc(p.titulo) + "</h1>" +
      '<p class="zona">' + ICO.pin + esc(p.zona) + ", Mérida</p>" + rasgos(p) +
      '<h2>Sobre este inmueble</h2><p class="desc">' + esc(p.descripcion) + "</p>" +
      '<dl class="datos"><div><dt>Código</dt><dd>' + esc(p.id) + "</dd></div><div><dt>Tipo</dt><dd>" + TIPO[p.tipo] + "</dd></div><div><dt>Operación</dt><dd>" + (p.operacion === "venta" ? "Venta" : "Alquiler") + "</dd></div><div><dt>Zona</dt><dd>" + esc(p.zona) + "</dd></div>" +
      (p.habitaciones ? "<div><dt>Habitaciones</dt><dd>" + p.habitaciones + "</dd></div>" : "") +
      "<div><dt>Baños</dt><dd>" + p.banos + "</dd></div><div><dt>Superficie</dt><dd>" + p.metros + " m²</dd></div></dl></div>" +
      '<aside class="ficha-caja op-' + p.operacion + '"><p class="banda"><span>' + OP[p.operacion] + '</span><span class="ref">' + esc(p.id) + "</span></p>" +
      '<div class="cuerpo"><p class="precio">US$ ' + miles(p.precio) + (p.operacion === "alquiler" ? "<small> al mes</small>" : "") + "</p>" +
      (p.ejemplo ? '<p class="nota">Precio de ejemplo.</p>' : "") +
      '<a class="btn btn-wa ancho" target="_blank" rel="noopener" href="' + wa(mensajeUno(p)) + '">' + ICO.wa + "<span>Preguntar por WhatsApp</span></a>" +
      '<div class="fila">' + botonGuardar(p) + '<button type="button" class="guardar" id="compartir-ficha"><span>Compartir</span></button></div>' +
      '<p class="mensaje-listo">Su mensaje ya va escrito:<q>' + esc(mensajeUno(p)) + "</q></p></div></aside></div>" +
      (parecidos.length ? '<section class="parecidos contenedor"><h2>Otros en ' + (p.operacion === "venta" ? "venta" : "alquiler") + '</h2><div class="rejilla">' + parecidos.map(function (x) { return afiche(x); }).join("") + "</div></section>" : "");
    var barraWa = $(".barra .central"); if (barraWa) barraWa.href = wa(mensajeUno(p));
    var cf = $("#compartir-ficha", c); if (cf) cf.addEventListener("click", function () { compartir(p.titulo, location.href); });
    var pista = $(".g-pista", c), num = $(".g-cuenta", c);
    pista.addEventListener("scroll", function () {
      num.textContent = (Math.round(pista.scrollLeft / Math.max(1, pista.clientWidth)) + 1) + " / " + p.fotos.length;
    }, { passive: true });
    $$(".g-foto", c).forEach(function (b) { b.addEventListener("click", function () { abrirVisor(p, Number(b.dataset.i), b); }); });
    marcarBotones();
  }

  var visor = { p: null, i: 0, origen: null };
  function abrirVisor(p, i, origen) {
    var v = $("#visor"); if (!v) return;
    visor.p = p; visor.origen = origen; v.hidden = false; D.body.classList.add("sin-scroll");
    mover(i - visor.i, i); $("[data-cerrar]", v).focus();
  }
  function mover(d, fijo) {
    var v = $("#visor"), n = visor.p.fotos.length;
    visor.i = ((fijo != null ? fijo : visor.i + d) + n) % n;
    var img = $("img", v);
    img.src = foto(visor.p.fotos[visor.i], 1600); img.alt = visor.p.titulo + ", foto " + (visor.i + 1);
    $(".v-cuenta", v).textContent = visor.p.id + ", foto " + (visor.i + 1) + " de " + n;
    if (!quieto && img.animate) img.animate([{ opacity: .2 }, { opacity: 1 }], { duration: 220 });
  }
  function initVisor() {
    var v = $("#visor"); if (!v) return;
    function cerrar() { v.hidden = true; D.body.classList.remove("sin-scroll"); if (visor.origen) visor.origen.focus(); }
    v.addEventListener("click", function (e) {
      if (e.target === v || e.target.closest("[data-cerrar]")) cerrar();
      else if (e.target.closest("[data-ant]")) mover(-1);
      else if (e.target.closest("[data-sig]")) mover(1);
    });
    D.addEventListener("keydown", function (e) {
      if (v.hidden) return;
      if (e.key === "Escape") cerrar(); if (e.key === "ArrowLeft") mover(-1); if (e.key === "ArrowRight") mover(1);
      if (e.key === "Tab") {
        var b = $$("button", v), k = b.indexOf(D.activeElement);
        e.preventDefault(); b[(k + (e.shiftKey ? -1 : 1) + b.length) % b.length].focus();
      }
    });
    var x = 0;
    v.addEventListener("touchstart", function (e) { x = e.touches[0].clientX; }, { passive: true });
    v.addEventListener("touchend", function (e) { var d = e.changedTouches[0].clientX - x; if (Math.abs(d) > 45) mover(d > 0 ? -1 : 1); });
  }

  /* ---------- Página de favoritos ---------- */
  function pintarLista() {
    var c = $("#mi-lista"); if (!c) return;
    var v = favoritos(), nota = $("#nota"), msg = $("#mensaje"), enviar = $("#enviar-lista");
    c.innerHTML = v.length ? v.map(porId).map(function (p) {
      var href = "inmueble.html?id=" + encodeURIComponent(p.id);
      return '<li><a href="' + href + '" class="f"><img src="' + foto(p.fotos[0], 300, 240) + '" alt="" width="150" height="120"></a><div class="t"><p class="precio">US$ ' + miles(p.precio) + (p.operacion === "alquiler" ? "<small> al mes</small>" : "") + '</p><a href="' + href + '"><b>' + esc(p.titulo) + "</b></a><span>" + OP[p.operacion] + ", " + esc(p.zona) + (p.ejemplo ? ". Ejemplo" : "") + '</span><button type="button" data-guardar="' + esc(p.id) + '" class="quitar">Quitar</button></div></li>';
    }).join("") : '<li class="vacio"><h2>Todavía no ha guardado ninguno</h2><p>Toque Guardar en los inmuebles que le gusten y aparecen aquí.</p><div class="fila"><a class="btn btn-rojo" href="comprar.html">Ver en venta</a><a class="btn btn-linea" href="alquilar.html">Ver en alquiler</a></div></li>';
    var texto = mensajeLista(v, nota && nota.value);
    if (msg) { msg.textContent = v.length ? texto : "Aquí se escribe su mensaje cuando guarde un inmueble."; msg.classList.toggle("vacia", !v.length); }
    if (enviar) {
      enviar.href = wa(texto);
      enviar.setAttribute("aria-disabled", v.length ? "false" : "true");
      $(".dato", enviar).textContent = plural(v.length, "inmueble", "inmuebles");
    }
  }
  function initLista() {
    if (!$("#mi-lista")) return;
    var nota = $("#nota"), enviar = $("#enviar-lista");
    if (nota) nota.addEventListener("input", pintarLista);
    if (enviar) enviar.addEventListener("click", function (e) {
      if (enviar.getAttribute("aria-disabled") === "true") { e.preventDefault(); avisar("Guarde al menos un inmueble para enviar la lista"); }
    });
    var vaciar = $("#vaciar");
    if (vaciar) vaciar.addEventListener("click", function () {
      if (!favoritos().length) return;
      if (W.confirm("¿Quitar todos los favoritos?")) { guardar([]); refrescarFavoritos(); }
    });
    pintarLista();
  }

  /* ---------- Vender o alquilar mi inmueble ---------- */
  function initVender() {
    var f = $("#form-vender"); if (!f) return;
    var q = new URLSearchParams(location.search);
    if (q.get("op") === "venta" || q.get("op") === "alquiler") f.elements.op.value = q.get("op");
    if (TIPO[q.get("tipo")]) f.elements.tipo.value = q.get("tipo");
    function datos() {
      return { op: f.elements.op.value, tipo: f.elements.tipo.value, zona: f.elements.zona.value.trim(),
        hab: Number(f.elements.hab.value), nombre: f.elements.nombre.value.trim(), mas: f.elements.mas.value.trim() };
    }
    function texto(d) {
      var t = "Hola, Tu Casa Mérida. " + (d.nombre ? "Soy " + d.nombre + ". " : "") + "Quiero " + (d.op === "venta" ? "vender" : "alquilar") + " " + UN[d.tipo] +
        (d.zona ? " en " + d.zona : "") + (d.tipo !== "local" ? ", de " + plural(d.hab, "habitación", "habitaciones") : "") + ".";
      if (d.mas) t += " " + d.mas;
      return t + " ¿Me pueden orientar?";
    }
    function pintar() {
      var d = datos(), local = d.tipo === "local";
      $("#campo-hab").hidden = local;
      $("#letrero-op").textContent = d.op === "venta" ? "Se vende" : "Se alquila";
      $("#letrero-tipo").textContent = TIPO[d.tipo];
      $("#letrero-zona").textContent = d.zona || "Zona por escribir";
      $("#letrero-hab").textContent = local ? "Local comercial" : plural(d.hab, "habitación", "habitaciones");
      $("#mensaje").textContent = texto(d);
    }
    f.addEventListener("input", pintar); f.addEventListener("change", pintar);
    $$("[data-paso]", f).forEach(function (b) {
      b.addEventListener("click", function () {
        var i = f.elements.hab; i.value = Math.min(10, Math.max(1, Number(i.value) + Number(b.dataset.paso))); pintar();
      });
    });
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var d = datos(), z = f.elements.zona, err = $("#error-zona");
      if (!d.zona) { err.hidden = false; z.setAttribute("aria-invalid", "true"); z.focus(); return; }
      err.hidden = true; z.removeAttribute("aria-invalid");
      var url = wa(texto(d));
      if (!W.open(url, "_blank", "noopener")) location.href = url;
    });
    f.elements.zona.addEventListener("input", function () { $("#error-zona").hidden = true; this.removeAttribute("aria-invalid"); });
    pintar();
  }

  /* ---------- Pestañas de Nosotros y mapa ---------- */
  function initPestanas() {
    var t = $$("[data-panel]"); if (!t.length) return;
    t.forEach(function (b) {
      b.addEventListener("click", function () {
        t.forEach(function (x) {
          var si = x === b; x.setAttribute("aria-selected", si);
          var p = D.getElementById(x.dataset.panel); if (p) p.hidden = !si;
        });
      });
    });
    t.forEach(function (x, i) { var p = D.getElementById(x.dataset.panel); if (p) p.hidden = i !== 0; });
  }
  function initMapa() {
    $$("[data-mapa]").forEach(function (b) {
      b.addEventListener("click", function () {
        var caja = b.closest(".mapa"), f = D.createElement("iframe");
        f.title = "Mapa de la oficina"; f.src = b.dataset.mapa; f.loading = "lazy"; f.referrerPolicy = "no-referrer-when-downgrade";
        caja.appendChild(f); b.remove();
      });
    });
  }

  /* ---------- La foto viaja a la ficha ---------- */
  function initViaje() {
    D.addEventListener("click", function (e) {
      var a = e.target.closest('a[href^="inmueble.html"]'); if (!a) return;
      var c = a.closest(".ficha-v, li, .mini"), img = c && $("img", c);
      if (img) img.style.viewTransitionName = "foto-inmueble";
    });
    W.addEventListener("pageshow", function () { $$("img[style]").forEach(function (i) { i.style.viewTransitionName = ""; }); });
  }

  function initGuardar() {
    D.addEventListener("click", function (e) {
      var b = e.target.closest("[data-guardar]"); if (b) alternar(b.dataset.guardar);
    });
    W.addEventListener("storage", function (e) { if (e.key === CLAVE) refrescarFavoritos(); });
    marcarBotones();
  }

  safe(initGuardar, "guardar");
  safe(initMenu, "menu");
  safe(initVitrina, "vitrina");
  safe(initDestacados, "destacados");
  safe(initZonas, "zonas");
  safe(pintarDemoLista, "demo-lista");
  safe(initVenderMini, "mini-vender");
  safe(initCatalogo, "catalogo");
  safe(pintarFicha, "ficha");
  safe(initVisor, "visor");
  safe(initLista, "lista");
  safe(initVender, "vender");
  safe(initPestanas, "pestanas");
  safe(initMapa, "mapa");
  safe(initViaje, "viaje");
  safe(marcarBotones, "botones");

  if (!HORNEAR && !quieto) D.documentElement.classList.add("entra");

  /* Lee el archivo de datos publicado; si cambió, se vuelve a pintar. */
  if (!HORNEAR && location.protocol.indexOf("http") === 0 && W.fetch) {
    fetch("datos/inmuebles.json", { cache: "no-cache" }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      if (!j || !j.inmuebles || JSON.stringify(j) === JSON.stringify(JSON.parse(respaldoTxt))) return;
      DATOS = j;
      safe(pintarDestacados, "destacados"); safe(initZonas, "zonas"); safe(pintarDemoLista, "demo-lista");
      safe(function () { if (initCatalogo.repintar) initCatalogo.repintar(); }, "catalogo");
      safe(pintarFicha, "ficha"); safe(pintarLista, "lista"); safe(marcarBotones, "botones");
    }).catch(function () {});
  }
})();
