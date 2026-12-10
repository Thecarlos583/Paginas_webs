/* Precios por peso con temporada opcional y lista de pedido que arma el WhatsApp.
   Módulo reutilizable (ver LEEME.md). JS clásico, sin dependencias, cada parte protegida.
   Raíz de configuración: <div data-pp-pedido data-pp-json="precios.json" data-pp-wa="58..." data-pp-negocio="..." data-pp-ns="...">
   Fichas: <article data-pp-ficha data-id="camaron" data-nombre="Camarón">  */
(function (raiz) {
  "use strict";

  /* ---------- Parte pura (se prueba en Node) ---------- */
  function coma(n, d) {
    var s = Number(n).toFixed(d), p = s.split(".");
    p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    return p.join(",");
  }
  function dinero(n, simbolo) { return (simbolo || "$") + coma(n, 2); }
  function kilosTexto(k) {
    var s = (Math.round(k * 100) / 100).toString().replace(".", ",");
    return s;
  }
  function parseKilos(txt) {
    var t = String(txt == null ? "" : txt).trim().replace(",", ".");
    if (!/^\d+(\.\d+)?$/.test(t)) return null;
    var n = Math.round(parseFloat(t) * 100) / 100;
    if (!(n > 0) || n > 100) return null;
    return n;
  }
  function productoPorId(datos, id) {
    var l = (datos && datos.productos) || [];
    for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i];
    return null;
  }
  function precioVigente(prod, datos) {
    if (!prod) return null;
    if (prod.temporadas) {
      var v = prod.temporadas[datos.temporada];
      return typeof v === "number" ? v : null;
    }
    return typeof prod.precio === "number" ? prod.precio : null;
  }
  function etiquetaTemporada(prod, datos) {
    return prod && prod.temporadas ? "temporada " + datos.temporada : "";
  }
  function fechaLarga(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || "");
    if (!m) return "";
    var meses = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
    return parseInt(m[3], 10) + " de " + meses[parseInt(m[2], 10) - 1] + " de " + m[1];
  }
  /* pedido: { id: kilos } -> líneas en el orden de datos.productos */
  function calcular(pedido, datos) {
    var lineas = [], total = 0, pend = 0, sim = datos.simbolo || "$";
    (datos.productos || []).forEach(function (p) {
      var k = pedido[p.id];
      if (!(k > 0)) return;
      var pr = precioVigente(p, datos), sub = pr === null ? null : Math.round(pr * k * 100) / 100;
      if (sub === null) pend++; else total += sub;
      lineas.push({ id: p.id, nombre: p.nombre, kilos: k, precio: pr, subtotal: sub, temporada: etiquetaTemporada(p, datos) });
    });
    return { lineas: lineas, total: Math.round(total * 100) / 100, pendientes: pend, simbolo: sim };
  }
  function mensaje(calc, negocio) {
    var out = ["Hola, " + negocio + ". Quisiera hacer este pedido por peso:"];
    calc.lineas.forEach(function (l) {
      var n = l.nombre + (l.temporada ? " (" + l.temporada + ")" : "");
      if (l.subtotal === null) out.push("- " + n + ": " + kilosTexto(l.kilos) + " kg, precio por confirmar");
      else out.push("- " + n + ": " + kilosTexto(l.kilos) + " kg a " + dinero(l.precio, calc.simbolo) + " el kilo = " + dinero(l.subtotal, calc.simbolo));
    });
    var t = "Total estimado: " + dinero(calc.total, calc.simbolo);
    if (calc.pendientes) t += " (no incluye " + (calc.pendientes === 1 ? "el producto" : "los productos") + " con precio por confirmar)";
    out.push(t + ".");
    out.push("Precio final por confirmar. ¿Me confirman disponibilidad y el total?");
    return out.join("\n");
  }

  var Nucleo = { coma: coma, dinero: dinero, kilosTexto: kilosTexto, parseKilos: parseKilos, precioVigente: precioVigente,
    calcular: calcular, mensaje: mensaje, fechaLarga: fechaLarga, productoPorId: productoPorId };
  if (typeof module !== "undefined" && module.exports) { module.exports = Nucleo; return; }
  raiz.PreciosPorPeso = Nucleo;

  /* ---------- Parte del navegador ---------- */
  var doc = document;
  function safe(fn, n) { try { fn(); } catch (e) { if (raiz.console) console.warn("[precios-por-peso:" + n + "]", e); } }
  function $$(s, r) { return Array.prototype.slice.call((r || doc).querySelectorAll(s)); }
  var quieto = raiz.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  function iniciar() {
    var cfg = doc.querySelector("[data-pp-pedido]");
    if (!cfg) return;
    var negocio = cfg.getAttribute("data-pp-negocio") || "";
    var numero = cfg.getAttribute("data-pp-wa") || "";
    var ns = "pp:" + (cfg.getAttribute("data-pp-ns") || "pedido");
    var urlJson = cfg.getAttribute("data-pp-json") || "precios.json";
    var datos = { simbolo: "$", temporada: "alta", productos: [] };
    var pedido = {};
    var pildora = doc.querySelector("[data-pp-pildora]");
    var lista = cfg.querySelector("[data-pp-lineas]");
    var vacio = cfg.querySelector("[data-pp-vacio]");
    var pie = cfg.querySelector("[data-pp-pie]");
    var totalEl = cfg.querySelector("[data-pp-total]");
    var notaPend = cfg.querySelector("[data-pp-nota-pend]");
    var enviar = cfg.querySelector("[data-pp-enviar]");
    var ultimoFoco = null;

    /* Datos de las fichas (vienen escritos en el HTML; el JSON los actualiza) */
    function leerDeHtml() {
      /* Todas las páginas traen los datos escritos en la raíz (data-pp-datos): la lista funciona aunque la página no tenga fichas */
      var crudo = cfg.getAttribute("data-pp-datos");
      if (crudo) {
        try {
          var d = JSON.parse(crudo);
          datos = { simbolo: d.simbolo || "$", temporada: d.temporada === "baja" ? "baja" : "alta", actualizado: d.actualizado, productos: d.productos || [] };
          return;
        } catch (e) {}
      }
      var prods = [];
      $$("[data-pp-ficha]").forEach(function (f) {
        var o = { id: f.getAttribute("data-id"), nombre: f.getAttribute("data-nombre") };
        var t = f.getAttribute("data-temporadas");
        if (t) { try { o.temporadas = JSON.parse(t); } catch (e) {} }
        else { var p = f.getAttribute("data-precio"); o.precio = p === "" || p === null ? null : parseFloat(p); }
        prods.push(o);
      });
      var tg = cfg.getAttribute("data-pp-temporada");
      if (tg) datos.temporada = tg;
      var sim = cfg.getAttribute("data-pp-simbolo"); if (sim) datos.simbolo = sim;
      datos.productos = prods;
    }

    function cargar() { try { var v = JSON.parse(localStorage.getItem(ns) || "{}"); return v && typeof v === "object" ? v : {}; } catch (e) { return {}; } }
    function guardar() { try { localStorage.setItem(ns, JSON.stringify(pedido)); } catch (e) {} }
    function limpiarHuerfanos() {
      if (!datos.productos.length) return;
      Object.keys(pedido).forEach(function (id) { if (!productoPorId(datos, id) || !(pedido[id] > 0)) delete pedido[id]; });
    }

    function pintarFichas() {
      $$("[data-pp-ficha]").forEach(function (f) {
        var p = productoPorId(datos, f.getAttribute("data-id")); if (!p) return;
        var pr = precioVigente(p, datos);
        var el = f.querySelector("[data-pp-precio]");
        if (el) {
          el.textContent = pr === null ? "Precio por confirmar" : dinero(pr, datos.simbolo);
          el.classList.toggle("pp-pendiente", pr === null);
        }
        var u = f.querySelector("[data-pp-unidad]"); if (u) u.hidden = pr === null;
        var tp = f.querySelector("[data-pp-temp]");
        if (tp) tp.textContent = p.temporadas ? "Temporada " + datos.temporada : "";
      });
      $$("[data-pp-actualizado]").forEach(function (el) {
        var t = fechaLarga(datos.actualizado);
        if (t) el.textContent = "Precios actualizados el " + t;
      });
    }

    function pintarPedido() {
      var c = calcular(pedido, datos), n = c.lineas.length;
      if (lista) {
        lista.innerHTML = "";
        c.lineas.forEach(function (l) {
          var li = doc.createElement("li"); li.className = "pp-linea"; li.setAttribute("data-id", l.id);
          var pr = l.subtotal === null ? "Precio por confirmar" : dinero(l.subtotal, c.simbolo);
          var det = l.precio === null ? "precio por kilo por confirmar" : dinero(l.precio, c.simbolo) + " por kilo" + (l.temporada ? ", " + l.temporada : "");
          li.innerHTML = '<div class="pp-l-nom"><b></b><small></small></div>' +
            '<div class="pp-paso" role="group"><button type="button" data-pp-menos></button><output aria-live="polite"></output><button type="button" data-pp-mas></button></div>' +
            '<p class="pp-l-sub"></p><button type="button" class="pp-quitar" data-pp-quitar>Quitar</button>';
          li.querySelector("b").textContent = l.nombre;
          li.querySelector("small").textContent = det;
          li.querySelector("[data-pp-menos]").textContent = "−";
          li.querySelector("[data-pp-menos]").setAttribute("aria-label", "Medio kilo menos de " + l.nombre);
          li.querySelector("[data-pp-mas]").textContent = "+";
          li.querySelector("[data-pp-mas]").setAttribute("aria-label", "Medio kilo más de " + l.nombre);
          li.querySelector("output").textContent = kilosTexto(l.kilos) + " kg";
          var s = li.querySelector(".pp-l-sub"); s.textContent = pr; if (l.subtotal === null) s.className += " pp-pendiente";
          li.querySelector("[data-pp-quitar]").setAttribute("aria-label", "Quitar " + l.nombre + " del pedido");
          lista.appendChild(li);
        });
      }
      if (vacio) vacio.hidden = n > 0;
      if (pie) pie.hidden = n === 0;
      if (totalEl) totalEl.textContent = dinero(c.total, c.simbolo);
      if (notaPend) notaPend.hidden = !c.pendientes;
      if (enviar) enviar.href = "https://wa.me/" + numero + "?text=" + encodeURIComponent(mensaje(c, negocio));
      if (pildora) {
        pildora.hidden = n === 0;
        var tt = pildora.querySelector("[data-pp-pild-n]"), tm = pildora.querySelector("[data-pp-pild-t]");
        if (tt) tt.textContent = n + (n === 1 ? " producto" : " productos");
        if (tm) tm.textContent = c.pendientes && c.total === 0 ? "por confirmar" : dinero(c.total, c.simbolo);
      }
      doc.documentElement.classList.toggle("pp-con-pedido", n > 0);
    }

    function cambiar() { limpiarHuerfanos(); guardar(); pintarPedido(); }

    /* Fichas: elegir kilos y agregar */
    function initFichas() {
      $$("[data-pp-ficha]").forEach(function (f) {
        var otro = f.querySelector("[data-pp-otro]"), radios = $$("input[type=radio]", f);
        var ok = f.querySelector("[data-pp-ok]"), err = f.querySelector("[data-pp-error]");
        function kilos() {
          if (otro && otro.value.trim() !== "") return parseKilos(otro.value);
          var r = radios.filter(function (x) { return x.checked; })[0];
          return r ? parseKilos(r.value) : null;
        }
        if (otro) {
          otro.addEventListener("input", function () {
            if (otro.value.trim() !== "") radios.forEach(function (r) { r.checked = false; });
            if (err) err.textContent = "";
          });
        }
        radios.forEach(function (r) { r.addEventListener("change", function () { if (otro) otro.value = ""; if (err) err.textContent = ""; }); });
        var b = f.querySelector("[data-pp-agregar]");
        if (b) b.addEventListener("click", function () {
          var k = kilos();
          if (k === null) { if (err) err.textContent = "Escriba cuántos kilos, por ejemplo 1,5."; if (otro) otro.focus(); return; }
          var id = f.getAttribute("data-id");
          var nuevo = Math.round(((pedido[id] || 0) + k) * 100) / 100;
          if (nuevo > 100) { if (err) err.textContent = "Para más de 100 kilos escríbanos por WhatsApp."; return; }
          pedido[id] = nuevo;
          cambiar();
          if (err) err.textContent = "";
          if (ok) {
            ok.textContent = "Agregado: " + kilosTexto(k) + " kg. En su pedido: " + kilosTexto(nuevo) + " kg.";
            b.classList.remove("pp-hecho"); void b.offsetWidth; b.classList.add("pp-hecho");
          }
        });
      });
    }

    /* Hoja del pedido */
    function abrir() {
      ultimoFoco = doc.activeElement;
      cfg.hidden = false; void cfg.offsetWidth; cfg.classList.add("abierta");
      var c = cfg.querySelector(".pp-cerrar"); if (c) c.focus();
    }
    function cerrar() {
      cfg.classList.remove("abierta");
      setTimeout(function () { cfg.hidden = true; }, quieto ? 0 : 320);
      if (ultimoFoco && ultimoFoco.focus) ultimoFoco.focus();
    }
    function initHoja() {
      $$("[data-pp-abrir]").forEach(function (b) { b.addEventListener("click", abrir); });
      $$("[data-pp-cerrar]", cfg).forEach(function (b) { b.addEventListener("click", cerrar); });
      doc.addEventListener("keydown", function (ev) {
        if (cfg.hidden) return;
        if (ev.key === "Escape") cerrar();
        if (ev.key === "Tab") {
          var f = $$("a[href],button:not([disabled])", cfg.querySelector(".pp-hoja-int")).filter(function (x) { return !x.closest("[hidden]"); });
          if (!f.length) return;
          if (ev.shiftKey && doc.activeElement === f[0]) { ev.preventDefault(); f[f.length - 1].focus(); }
          else if (!ev.shiftKey && doc.activeElement === f[f.length - 1]) { ev.preventDefault(); f[0].focus(); }
        }
      });
      cfg.addEventListener("click", function (ev) {
        var li = ev.target.closest ? ev.target.closest(".pp-linea") : null; if (!li) return;
        var id = li.getAttribute("data-id");
        if (ev.target.closest("[data-pp-quitar]")) { delete pedido[id]; cambiar(); return; }
        if (ev.target.closest("[data-pp-mas]")) { pedido[id] = Math.min(100, Math.round(((pedido[id] || 0) + 0.5) * 100) / 100); cambiar(); return; }
        if (ev.target.closest("[data-pp-menos]")) { pedido[id] = Math.max(0.5, Math.round(((pedido[id] || 0) - 0.5) * 100) / 100); cambiar(); }
      });
      var v = cfg.querySelector("[data-pp-vaciar]");
      if (v) v.addEventListener("click", function () { pedido = {}; cambiar(); cerrar(); });
    }

    leerDeHtml();
    pedido = cargar();
    safe(initFichas, "fichas");
    safe(initHoja, "hoja");
    limpiarHuerfanos(); pintarPedido();

    /* Los precios salen del archivo JSON: si responde, manda sobre lo escrito en el HTML */
    if (raiz.fetch) {
      fetch(urlJson + (urlJson.indexOf("?") < 0 ? "?t=" + Date.now() : ""), { cache: "no-cache" })
        .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
        .then(function (j) {
          if (!j || !j.productos) return;
          datos = { simbolo: j.simbolo || "$", temporada: j.temporada === "baja" ? "baja" : "alta", actualizado: j.actualizado, productos: j.productos };
          raiz.__ppDatos = datos;
          safe(pintarFichas, "fichas-json"); cambiar();
        })
        .catch(function (e) { if (raiz.console) console.warn("[precios-por-peso] se usan los precios escritos en la página", e); });
    }
    safe(pintarFichas, "fichas-html");
  }

  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", function () { safe(iniciar, "iniciar"); });
  else safe(iniciar, "iniciar");
})(typeof window !== "undefined" ? window : this);
