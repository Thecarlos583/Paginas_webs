/* Estudio de Arquitectura Franklin Ramírez & Asociados · prompt 69b (más presencia sin saturar).
   JS clásico; cada parte en su propia función protegida. Todo el contenido ya está en el HTML. */
(function () {
  "use strict";
  var TEL = "584147445040";
  var quieto = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var raiz = document.documentElement;

  function seguro(fn) { try { fn(); } catch (e) { if (window.console) console.warn(e); } }

  /* Telón entre páginas: sale al tocar un enlace interno y se retira en la página nueva */
  function telon() {
    if (raiz.classList.contains("telon-llega")) setTimeout(function () { raiz.classList.remove("telon-llega"); }, 700);
    if (quieto) return;
    document.addEventListener("click", function (ev) {
      var a = ev.target.closest && ev.target.closest("a[href]");
      if (!a || ev.defaultPrevented || ev.button !== 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
      if (a.target === "_blank" || a.hasAttribute("download") || a.hasAttribute("data-visor")) return;
      var href = a.getAttribute("href");
      if (!href || href.charAt(0) === "#" || /^(https?:|mailto:|tel:)/i.test(href)) return;
      var destino = new URL(a.href, location.href);
      if (destino.pathname === location.pathname) return;
      ev.preventDefault();
      try { sessionStorage.setItem("telon", "1"); } catch (e) {}
      raiz.classList.add("saliendo");
      setTimeout(function () { location.href = a.href; }, 380);
    });
    window.addEventListener("pageshow", function (ev) {
      if (ev.persisted) raiz.classList.remove("saliendo", "telon-llega");
    });
  }

  /* Hoja con las páginas (teléfono) */
  function hoja() {
    var d = document.getElementById("hoja");
    var abrir = document.querySelector(".barra-indice");
    if (!d || !abrir || typeof d.showModal !== "function") return;
    function cerrar() {
      d.classList.remove("abierta");
      setTimeout(function () { if (d.open) d.close(); }, quieto ? 0 : 280);
    }
    abrir.addEventListener("click", function (ev) {
      ev.preventDefault();
      d.showModal();
      requestAnimationFrame(function () { requestAnimationFrame(function () { d.classList.add("abierta"); }); });
    });
    d.querySelector(".hoja-cerrar").addEventListener("click", cerrar);
    d.addEventListener("cancel", function (ev) { ev.preventDefault(); cerrar(); });
    d.addEventListener("click", function (ev) { if (ev.target === d) cerrar(); });
    d.addEventListener("close", function () { d.classList.remove("abierta"); });
  }

  /* Visor de fotos de una galería */
  function visor() {
    var todos = Array.prototype.slice.call(document.querySelectorAll("[data-visor]"));
    if (!todos.length) return;
    var items = todos;
    var d = document.createElement("dialog");
    d.className = "visor";
    d.setAttribute("aria-label", "Visor de fotos");
    d.innerHTML = '<div class="visor-cab"><span class="visor-cuenta" aria-live="polite"></span>' +
      '<button type="button" class="visor-cerrar" aria-label="Cerrar"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" stroke="currentColor" stroke-width="1.8" fill="none"/></svg></button></div>' +
      '<div class="visor-img"><img alt=""></div>' +
      '<div class="visor-nav"><button type="button" class="visor-ant" aria-label="Foto anterior"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M15 5l-7 7 7 7" stroke="currentColor" stroke-width="1.8" fill="none"/></svg></button>' +
      '<button type="button" class="visor-sig" aria-label="Foto siguiente"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M9 5l7 7-7 7" stroke="currentColor" stroke-width="1.8" fill="none"/></svg></button></div>';
    document.body.appendChild(d);
    if (typeof d.showModal !== "function") return;
    var img = d.querySelector(".visor-img img"), cuenta = d.querySelector(".visor-cuenta"), actual = 0, x0 = null;
    function mostrar(i) {
      actual = (i + items.length) % items.length;
      var a = items[actual], chica = a.querySelector("img");
      img.src = a.getAttribute("href");
      img.alt = chica ? chica.alt : "";
      cuenta.textContent = a.getAttribute("data-visor") + " · " + (actual + 1) + " de " + items.length;
    }
    /* recorre solo las fotos visibles de la misma galería (el filtro del archivo puede esconder algunas) */
    todos.forEach(function (a) {
      a.addEventListener("click", function (ev) {
        ev.preventDefault();
        var g = a.closest("[data-galeria]");
        items = g ? Array.prototype.slice.call(g.querySelectorAll("[data-visor]")).filter(function (x) { return !x.closest("[hidden]"); }) : [a];
        mostrar(items.indexOf(a));
        d.showModal();
      });
    });
    d.querySelector(".visor-cerrar").addEventListener("click", function () { d.close(); });
    d.querySelector(".visor-ant").addEventListener("click", function () { mostrar(actual - 1); });
    d.querySelector(".visor-sig").addEventListener("click", function () { mostrar(actual + 1); });
    d.addEventListener("keydown", function (ev) {
      if (ev.key === "ArrowLeft") mostrar(actual - 1);
      if (ev.key === "ArrowRight") mostrar(actual + 1);
    });
    d.addEventListener("touchstart", function (ev) { x0 = ev.touches[0].clientX; }, { passive: true });
    d.addEventListener("touchend", function (ev) {
      if (x0 === null) return;
      var dx = ev.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(dx) > 48) mostrar(actual + (dx < 0 ? 1 : -1));
    });
  }

  /* Filtro del archivo: esconde y muestra piezas; el # de la dirección elige el filtro al llegar */
  function archivo() {
    var caja = document.getElementById("archivo");
    if (!caja) return;
    var botones = Array.prototype.slice.call(caja.querySelectorAll("[data-filtro]"));
    var piezas = Array.prototype.slice.call(caja.querySelectorAll(".pieza"));
    function aplicar(clave) {
      botones.forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-filtro") === clave ? "true" : "false"); });
      piezas.forEach(function (p) { p.hidden = !(clave === "todas" || p.getAttribute("data-tipo") === clave); });
    }
    botones.forEach(function (b) {
      b.addEventListener("click", function () {
        var clave = b.getAttribute("data-filtro");
        aplicar(clave);
        try { history.replaceState(null, "", clave === "todas" ? "#archivo" : "#" + clave); } catch (e) {}
      });
    });
    var h = (location.hash || "").slice(1);
    if (h && h !== "archivo" && caja.querySelector('[data-filtro="' + h + '"]')) {
      aplicar(h);
      caja.scrollIntoView({ block: "start" });
    }
  }

  /* Formulario: arma el mensaje y lo abre en WhatsApp */
  function formulario() {
    var f = document.getElementById("proyecto");
    if (!f) return;
    var carta = document.getElementById("carta"), boton = document.getElementById("enviar"),
      nota = document.getElementById("enviar-nota"), cuenta = document.getElementById("cuenta");
    var NOTA_FALTA = nota.textContent;
    function valor(n) { var e = f.elements[n]; return e ? String(e.value || "").trim() : ""; }
    function tipo() { var e = f.querySelector('input[name="tipo"]:checked'); return e ? e.value : ""; }
    function mensaje() {
      var l = ["Buenas, arquitecto. Quiero contarle un proyecto.", ""];
      l.push("Tipo de espacio: " + (tipo() || "por definir"));
      l.push("Ciudad: " + (valor("ciudad") || "por definir"));
      if (valor("metros")) l.push("Metros aproximados: " + valor("metros").replace(/\s*m(2|²)\s*$/i, "") + " m²");
      if (valor("descripcion")) { l.push(""); l.push(valor("descripcion")); }
      if (valor("nombre")) { l.push(""); l.push("Mi nombre es " + valor("nombre") + "."); }
      return l.join("\n");
    }
    function listo() { return !!tipo() && !!valor("ciudad"); }
    function pintar() {
      carta.textContent = mensaje();
      cuenta.textContent = valor("descripcion").length;
      var ok = listo();
      boton.setAttribute("aria-disabled", ok ? "false" : "true");
      nota.textContent = ok ? "Se abre WhatsApp con el mensaje listo." : NOTA_FALTA;
    }
    f.addEventListener("input", pintar);
    f.addEventListener("change", pintar);
    f.addEventListener("submit", function (ev) {
      ev.preventDefault();
      if (!listo()) {
        nota.textContent = NOTA_FALTA;
        var primero = !tipo() ? f.querySelector('input[name="tipo"]') : f.elements.ciudad;
        if (primero) primero.focus();
        return;
      }
      var url = "https://wa.me/" + TEL + "?text=" + encodeURIComponent(mensaje());
      boton.setAttribute("aria-busy", "true");
      boton.querySelector("span").textContent = "Abriendo WhatsApp…";
      window.open(url, "_blank", "noopener");
      setTimeout(function () {
        boton.removeAttribute("aria-busy");
        boton.querySelector("span").textContent = "Enviar por WhatsApp";
      }, 1400);
    });
    window.franklinMensaje = mensaje; /* para la prueba automática */
    pintar();
  }

  function iniciar() {
    seguro(telon);
    seguro(hoja);
    seguro(archivo);
    seguro(visor);
    seguro(formulario);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar);
  else iniciar();
})();
