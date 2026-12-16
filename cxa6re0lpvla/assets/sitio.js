(function () {
  "use strict";
  var quieto = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var con = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  var ahorro = !!(con && (con.saveData || /(^|-)2g$/.test(con.effectiveType || "")));
  document.documentElement.classList.add("js");
  if (quieto) document.documentElement.classList.add("quieto");
  if (ahorro) document.documentElement.classList.add("ahorro");

  /* ---------- clips de fondo: solo si se puede mover y no se ahorran datos ---------- */
  function clips() {
    var lista = document.querySelectorAll("video[data-clip]");
    if (!lista.length || quieto || ahorro) return;
    var pausadoPorPersona = false;
    try { pausadoPorPersona = sessionStorage.getItem("clip-pausa") === "1"; } catch (e) {}
    Array.prototype.forEach.call(lista, function (v) {
      var fuentes = (v.getAttribute("data-clip") || "").split(",");
      fuentes.forEach(function (f) {
        f = f.trim(); if (!f) return;
        var s = document.createElement("source");
        s.src = f; s.type = /\.webm$/.test(f) ? "video/webm" : "video/mp4";
        v.appendChild(s);
      });
      v.muted = true; v.loop = true; v.playsInline = true; v.preload = "auto";
      v.load();
      var visible = false;
      var boton = v.id ? document.querySelector('.pausa[data-para="' + v.id + '"]') : null;
      function tocar() {
        if (visible && !pausadoPorPersona && !document.hidden) {
          var p = v.play(); if (p && p.catch) p.catch(function () {});
        } else { v.pause(); }
      }
      if (boton) {
        boton.hidden = false;
        boton.setAttribute("aria-pressed", pausadoPorPersona ? "true" : "false");
        boton.querySelector(".pausa__t").textContent = pausadoPorPersona ? "Reanudar" : "Pausar";
        boton.addEventListener("click", function () {
          pausadoPorPersona = !pausadoPorPersona;
          try { sessionStorage.setItem("clip-pausa", pausadoPorPersona ? "1" : "0"); } catch (e) {}
          boton.setAttribute("aria-pressed", pausadoPorPersona ? "true" : "false");
          boton.querySelector(".pausa__t").textContent = pausadoPorPersona ? "Reanudar" : "Pausar";
          tocar();
        });
      }
      if ("IntersectionObserver" in window) {
        new IntersectionObserver(function (e) { visible = e[0].isIntersecting; tocar(); }, { threshold: 0.05 }).observe(v);
      } else { visible = true; tocar(); }
      document.addEventListener("visibilitychange", tocar);
    });
  }

  /* ---------- historias: fotos que se turnan solas, con su mensaje ---------- */
  function historias() {
    var c = document.querySelector("[data-cuento]");
    if (!c) return;
    var hojas = c.querySelectorAll(".cuento__hoja");
    var barras = c.querySelector(".cuento__barras");
    var n = hojas.length, i = 0, pausado = quieto, visible = false, pausaPersona = false;
    var spans = [];
    for (var k = 0; k < n; k++) {
      var sp = document.createElement("span"); sp.appendChild(document.createElement("i"));
      barras.appendChild(sp); spans.push(sp);
      // tiempo de lectura: (palabras / 3) + 1 s, mínimo 3,5 s
      var msj = hojas[k].querySelector(".cuento__msj");
      var pal = msj ? msj.textContent.trim().split(/\s+/).length : 0;
      hojas[k].setAttribute("data-t", Math.max(3.5, pal / 3 + 1.6).toFixed(1));
    }
    var ant = c.querySelector(".cuento__zona--ant"), sig = c.querySelector(".cuento__zona--sig"), bp = c.querySelector(".cuento__pausa");
    ant.hidden = false; sig.hidden = false; bp.hidden = false;
    function cargar(j) { var im = hojas[j] && hojas[j].querySelector("img"); if (im) im.loading = "eager"; }
    function ir(j) {
      i = (j + n) % n;
      for (var k = 0; k < n; k++) {
        var activa = k === i;
        hojas[k].classList.toggle("activa", activa);
        hojas[k].setAttribute("aria-hidden", activa ? "false" : "true");
        spans[k].classList.remove("ahora");
        spans[k].classList.toggle("hecha", k < i || (quieto && k === i));
        var b = spans[k].querySelector("i"); b.style.animation = "none"; void b.offsetWidth; b.style.animation = "";
      }
      if (!quieto) { spans[i].style.setProperty("--t", hojas[i].getAttribute("data-t") + "s"); spans[i].classList.add("ahora"); }
      cargar(i + 1);
      estado();
    }
    function estado() { c.classList.toggle("pausado", pausado || pausaPersona || !visible || document.hidden); }
    barras.addEventListener("animationend", function (e) { if (e.target.parentNode === spans[i]) ir(i + 1); });
    ant.addEventListener("click", function () { ir(i - 1); });
    sig.addEventListener("click", function () { ir(i + 1); });
    bp.addEventListener("click", function () {
      pausaPersona = !pausaPersona;
      bp.setAttribute("aria-pressed", pausaPersona ? "true" : "false");
      bp.setAttribute("aria-label", pausaPersona ? "Seguir con las historias" : "Pausar las historias");
      estado();
    });
    // dejar el dedo encima pausa, como en las historias de verdad
    var t0 = 0, sosten = null;
    c.addEventListener("pointerdown", function (e) { if (e.target === bp) return; t0 = Date.now(); sosten = setTimeout(function () { pausado = true; estado(); }, 220); });
    function soltar() { clearTimeout(sosten); if (pausado && !quieto) { pausado = false; estado(); } }
    c.addEventListener("pointerup", soltar); c.addEventListener("pointercancel", soltar); c.addEventListener("pointerleave", soltar);
    c.addEventListener("click", function (e) { if (Date.now() - t0 > 260 && e.target.closest(".cuento__zona")) { e.stopPropagation(); e.preventDefault(); } }, true);
    c.addEventListener("keydown", function (e) { if (e.key === "ArrowRight") ir(i + 1); if (e.key === "ArrowLeft") ir(i - 1); });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (e) { visible = e[0].isIntersecting; if (visible) cargar(i); estado(); }, { threshold: 0.35 }).observe(c);
    } else { visible = true; }
    document.addEventListener("visibilitychange", estado);
    ir(0);
  }

  /* ---------- el video: botón grande y luego los controles normales ---------- */
  function peli() {
    var b = document.querySelector(".peli__play");
    if (!b) return;
    var v = document.getElementById(b.getAttribute("data-video"));
    if (!v) return;
    v.removeAttribute("controls"); b.hidden = false;
    function quitar() { b.hidden = true; v.setAttribute("controls", ""); }
    b.addEventListener("click", function () {
      quitar();
      var p = v.play(); if (p && p.catch) p.catch(function () {});
    });
    v.addEventListener("play", quitar);
  }

  /* ---------- respira: tres respiraciones guiadas ---------- */
  function respira() {
    var r = document.querySelector("[data-respira]");
    if (!r) return;
    var boton = r.querySelector(".respira .boton");
    var fase = r.querySelector(".respira__fase"), cuenta = r.querySelector(".respira__cuenta");
    var aro = r.querySelector(".respira__aro i");
    var pasos = [["inhala", "Inhala", 4], ["aguanta", "Aguanta", 2], ["suelta", "Suéltalo despacio", 6]];
    var veces = 3, tiempo = null, corriendo = false;
    function poner(f, texto, seg) {
      aro.style.setProperty("--dur", seg + "s");
      r.setAttribute("data-fase", f); fase.textContent = texto;
    }
    function parar(final) {
      clearTimeout(tiempo); corriendo = false;
      r.setAttribute("data-fase", "");
      fase.textContent = final ? "Listo." : "";
      cuenta.textContent = final ? "Vuelve aquí cuando lo necesites." : "";
      boton.textContent = final ? "Otra vez" : "Empezar";
    }
    function ciclo(v, p) {
      if (v > veces) { parar(true); return; }
      var paso = pasos[p];
      cuenta.textContent = "Respiración " + v + " de " + veces;
      poner(paso[0], paso[1], paso[2]);
      tiempo = setTimeout(function () { p + 1 < pasos.length ? ciclo(v, p + 1) : ciclo(v + 1, 0); }, paso[2] * 1000);
    }
    boton.addEventListener("click", function () {
      if (corriendo) { parar(false); return; }
      corriendo = true; boton.textContent = "Parar"; ciclo(1, 0);
    });
  }

  /* ---------- carta: cada frase se enciende al llegar ---------- */
  function carta() {
    // párrafos largos (si la carta nueva los trae) con letra más chica
    Array.prototype.forEach.call(document.querySelectorAll(".carta-texto > p"), function (p) {
      if (p.textContent.trim().length > 200) p.classList.add("largo");
    });
    var tramos = document.querySelectorAll(".encendido");
    if (!tramos.length || quieto || !("IntersectionObserver" in window)) return;
    Array.prototype.forEach.call(tramos, function (t) {
      var ps = t.querySelectorAll("p:not(.tenue)");
      Array.prototype.forEach.call(ps, function (p) { p.classList.add("pal"); });
      var io = new IntersectionObserver(function (e) {
        e.forEach(function (x) {
          if (x.isIntersecting) { x.target.classList.add("on"); io.unobserve(x.target); }
        });
      }, { rootMargin: "0px 0px -28% 0px" });
      Array.prototype.forEach.call(ps, function (p) { io.observe(p); });
    });
    document.documentElement.classList.add("carta-viva");
  }

  /* ---------- fotos: la luz que devuelve el color ---------- */
  function luz() {
    var fotos = document.querySelectorAll(".foto");
    Array.prototype.forEach.call(fotos, function (f) {
      var duo = f.querySelector(".foto__duo");
      if (!duo) return;
      var r = 0, meta = 0, anim = null, encendida = false, lleno = 0;
      function radioLleno() { var b = f.getBoundingClientRect(); return Math.hypot(b.width, b.height) * 1.1; }
      function poner(x, y) { duo.style.setProperty("--x", x + "px"); duo.style.setProperty("--y", y + "px"); }
      function ir(m) {
        meta = m;
        if (quieto) { r = m; duo.style.setProperty("--r", r + "px"); return; }
        if (anim) return;
        (function paso() {
          r += (meta - r) * 0.14;
          if (Math.abs(meta - r) < 0.6) r = meta;
          duo.style.setProperty("--r", r.toFixed(1) + "px");
          anim = r !== meta ? requestAnimationFrame(paso) : null;
        })();
      }
      function punto(ev) { var b = f.getBoundingClientRect(); return [ev.clientX - b.left, ev.clientY - b.top]; }
      f.addEventListener("pointermove", function (ev) {
        if (ev.pointerType !== "mouse" || encendida) return;
        var p = punto(ev); poner(p[0], p[1]); ir(Math.min(150, f.clientWidth * 0.42));
      });
      f.addEventListener("pointerleave", function (ev) { if (ev.pointerType === "mouse" && !encendida) ir(0); });
      var boton = f.querySelector(".foto__luz");
      f.addEventListener("click", function (ev) {
        if (ev.target.closest(".foto__ampliar")) return;
        var b = f.getBoundingClientRect();
        var p = ev.detail === 0 ? [b.width / 2, b.height / 2] : punto(ev);
        if (!encendida) { poner(p[0], p[1]); lleno = radioLleno(); }
        encendida = !encendida;
        if (boton) boton.setAttribute("aria-pressed", encendida ? "true" : "false");
        ir(encendida ? lleno : 0);
      });
    });
  }

  /* ---------- visor ---------- */
  function visor() {
    var dlg = document.querySelector(".visor");
    if (!dlg || typeof dlg.showModal !== "function") return;
    var img = dlg.querySelector("img");
    var botones = Array.prototype.slice.call(document.querySelectorAll(".foto__ampliar"));
    var actual = 0, origen = null;
    function mostrar(i) {
      actual = (i + botones.length) % botones.length;
      var b = botones[actual];
      img.src = b.getAttribute("data-grande"); img.alt = b.getAttribute("data-alt") || "";
    }
    botones.forEach(function (b, i) {
      b.addEventListener("click", function () { origen = b; mostrar(i); dlg.showModal(); });
    });
    dlg.querySelector(".visor__cerrar").addEventListener("click", function () { dlg.close(); });
    dlg.querySelector(".visor__ant").addEventListener("click", function () { mostrar(actual - 1); });
    dlg.querySelector(".visor__sig").addEventListener("click", function () { mostrar(actual + 1); });
    dlg.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") mostrar(actual - 1);
      if (e.key === "ArrowRight") mostrar(actual + 1);
    });
    dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener("close", function () { if (origen) origen.focus(); });
    var x0 = null;
    dlg.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    dlg.addEventListener("touchend", function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(dx) > 50) mostrar(actual + (dx < 0 ? 1 : -1));
    }, { passive: true });
  }

  function seguro(fn) { try { fn(); } catch (e) {} }
  function iniciar() { seguro(clips); seguro(historias); seguro(peli); seguro(respira); seguro(carta); seguro(luz); seguro(visor); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar); else iniciar();
})();
