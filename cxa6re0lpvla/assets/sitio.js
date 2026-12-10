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

  /* ---------- escena: capas con profundidad y frase que se arma con el scroll ---------- */
  function escena() {
    var sec = document.querySelector("[data-escena]");
    if (!sec || quieto) return;
    var frase = sec.querySelector(".escena__frase");
    var capas = sec.querySelectorAll("[data-prof]");
    // partir la frase en palabras (el texto sigue completo en el HTML)
    var palabras = [];
    var texto = frase.textContent.trim().split(/\s+/);
    frase.setAttribute("aria-label", texto.join(" "));
    frase.textContent = "";
    texto.forEach(function (t, i) {
      var s = document.createElement("span");
      s.className = "p"; s.textContent = t; s.setAttribute("aria-hidden", "true");
      frase.appendChild(s);
      var a = Math.sin((i + 1) * 12.9898) * 43758.5453; a = a - Math.floor(a);
      palabras.push({ el: s, dx: 0, dy: 0, r: (a - .5) * 6 });
      if (i < texto.length - 1) frase.appendChild(document.createTextNode(" "));
    });
    // cada palabra empieza separada del centro de la frase y un poco más abajo; al avanzar se juntan
    function medir() {
      var ancho = frase.clientWidth, tops = [];
      palabras.forEach(function (q) { if (tops.indexOf(q.el.offsetTop) < 0) tops.push(q.el.offsetTop); });
      palabras.forEach(function (q) {
        var c = q.el.offsetLeft + q.el.offsetWidth / 2;
        var linea = tops.indexOf(q.el.offsetTop);
        q.dx = (c - ancho / 2) * 0.3;
        q.dy = 16 + linea * 8;
      });
    }
    medir();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { medir(); pedir(); });
    window.addEventListener("resize", function () { medir(); });
    var activa = false, pedido = false;
    function lim(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
    function suave(x) { return 1 - Math.pow(1 - x, 3); }
    function pintar() {
      pedido = false;
      var r = sec.getBoundingClientRect(), vh = window.innerHeight;
      var p = lim((vh - r.top) / (vh + r.height)); // 0 entrando, 1 saliendo
      for (var i = 0; i < capas.length; i++) {
        var d = parseFloat(capas[i].getAttribute("data-prof"));
        var y = (0.5 - p) * d * 340, esc = 1 + (p - 0.5) * d * 0.12;
        capas[i].style.transform = "translate3d(0," + y.toFixed(1) + "px,0) scale(" + esc.toFixed(4) + ")";
      }
      var arma = lim((p - 0.12) / 0.36); // armada cuando la sección va por la mitad
      var n = palabras.length;
      for (var j = 0; j < n; j++) {
        var w = suave(lim(arma * 1.6 - (j / n) * 0.6));
        var q = palabras[j], k = 1 - w;
        q.el.style.transform = "translate3d(" + (q.dx * k).toFixed(1) + "px," + (q.dy * k).toFixed(1) + "px,0) rotate(" + (q.r * k).toFixed(2) + "deg)";
        q.el.style.opacity = (0.28 + 0.72 * w).toFixed(3);
      }
    }
    function pedir() { if (activa && !pedido) { pedido = true; requestAnimationFrame(pintar); } }
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (e) { activa = e[0].isIntersecting; pedir(); }, { rootMargin: "100px 0px" }).observe(sec);
    } else { activa = true; }
    window.addEventListener("scroll", pedir, { passive: true });
    window.addEventListener("resize", pedir);
    activa = true; pintar();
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
  function iniciar() { seguro(clips); seguro(escena); seguro(carta); seguro(luz); seguro(visor); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar); else iniciar();
})();
