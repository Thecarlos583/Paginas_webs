/* Franklin Ramírez & Asociados · plano nocturno (prompt 69). JS clásico; la página se lee completa sin él. */
(function () {
  "use strict";
  var TEL = document.documentElement.getAttribute("data-tel") || "";
  var quieto = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  function wa(t) { return "https://wa.me/" + TEL + "?text=" + encodeURIComponent(t); }
  function abrir(url) { var w = window.open(url, "_blank", "noopener"); if (!w) location.href = url; }
  function seguro(f) { try { f(); } catch (e) { if (window.console) console.warn(e); } }

  /* ---------- Menú a pantalla completa ---------- */
  seguro(function () {
    var menu = $("#menu"); if (!menu) return;
    var ultimo = null;
    function abre(e) {
      if (e) e.preventDefault();
      ultimo = document.activeElement;
      menu.hidden = false;
      requestAnimationFrame(function () { menu.classList.add("abierto"); });
      document.body.style.overflow = "hidden";
      $$("[data-abre-menu]").forEach(function (b) { b.setAttribute("aria-expanded", "true"); });
      var c = $(".cerrar-menu", menu); if (c) c.focus();
    }
    function cierra() {
      menu.classList.remove("abierto");
      document.body.style.overflow = "";
      $$("[data-abre-menu]").forEach(function (b) { b.setAttribute("aria-expanded", "false"); });
      setTimeout(function () { if (!menu.classList.contains("abierto")) menu.hidden = true; }, 340);
      if (ultimo && ultimo.focus) ultimo.focus();
    }
    $$("[data-abre-menu]").forEach(function (b) { b.addEventListener("click", abre); });
    $$(".cerrar-menu", menu).forEach(function (b) { b.addEventListener("click", cierra); });
    $$("a", menu).forEach(function (a) { a.addEventListener("click", function () { if (a.getAttribute("href").indexOf("#") > -1) cierra(); }); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && menu.classList.contains("abierto")) cierra(); });
    /* foto que cambia al pasar (computadora) */
    var fotos = $$(".menu-foto img", menu);
    $$(".menu-lista>li>a", menu).forEach(function (a, i) {
      a.addEventListener("mouseenter", function () { fotos.forEach(function (f, j) { f.classList.toggle("ve", j === i); }); });
      a.addEventListener("focus", function () { fotos.forEach(function (f, j) { f.classList.toggle("ve", j === i); }); });
    });
  });

  /* ---------- La plomada: del plano a la obra ---------- */
  seguro(function () {
    var esc = $("[data-escena]"); if (!esc) return;
    var pl = $(".plomada", esc), lect = $(".plomada .lectura", esc), agarre = $(".agarre", esc);
    var botones = $$(".estados button");
    var DEF = window.matchMedia("(min-width: 1000px)").matches ? 80 : 66, p = DEF;
    var bg = $(".estados [data-estado='Obra gris']"); if (bg) bg.setAttribute("data-p", DEF);
    function nombre(v) { return v < 8 ? "Plano" : v > 92 ? "Obra terminada" : "Obra gris"; }
    function pon(v, animado) {
      p = Math.max(0, Math.min(100, v));
      var banda = 30 * Math.sin(Math.PI * p / 100);
      var q = Math.max(0, p - banda);
      if (animado && !quieto) { esc.classList.add("anim"); clearTimeout(pon.t); pon.t = setTimeout(function () { esc.classList.remove("anim"); }, 760); }
      esc.style.setProperty("--p", p + "%");
      esc.style.setProperty("--q", q + "%");
      esc.style.setProperty("--pn", (p / 100).toFixed(4));
      esc.classList.toggle("lado-izq", p > 70);
      var n = nombre(p);
      if (lect) lect.textContent = Math.round(p) + " % · " + n;
      if (agarre) { agarre.setAttribute("aria-valuenow", Math.round(p)); agarre.setAttribute("aria-valuetext", Math.round(p) + " por ciento, " + n); }
      botones.forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-estado") === n)); });
    }
    function x2p(x) { var r = esc.getBoundingClientRect(); return (x - r.left) / r.width * 100; }
    var arrastra = false, ini = null, movio = false;
    esc.addEventListener("pointerdown", function (e) {
      if (e.button && e.button !== 0) return;
      if (e.target.closest("button:not(.agarre),a,select,input")) return;
      ini = { x: e.clientX, y: e.clientY }; movio = false;
      arrastra = e.target.closest(".agarre") || e.pointerType === "mouse";
      if (arrastra) { try { esc.setPointerCapture(e.pointerId); } catch (er) {} }
    });
    esc.addEventListener("pointermove", function (e) {
      if (!ini) return;
      var dx = e.clientX - ini.x, dy = e.clientY - ini.y;
      if (!arrastra && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) { arrastra = true; try { esc.setPointerCapture(e.pointerId); } catch (er) {} }
      if (arrastra && (Math.abs(dx) > 3 || movio)) { movio = true; pon(x2p(e.clientX), false); }
    });
    function suelta(e) {
      if (ini && !movio && e && e.type === "pointerup" && !e.target.closest(".agarre")) pon(x2p(e.clientX), true);
      ini = null; arrastra = false;
    }
    esc.addEventListener("pointerup", suelta);
    esc.addEventListener("pointercancel", function () { ini = null; arrastra = false; });
    if (agarre) agarre.addEventListener("keydown", function (e) {
      var k = e.key, v = null;
      if (k === "ArrowRight" || k === "ArrowUp") v = p + 5;
      else if (k === "ArrowLeft" || k === "ArrowDown") v = p - 5;
      else if (k === "Home") v = 0; else if (k === "End") v = 100;
      else if (k === "PageUp") v = p + 20; else if (k === "PageDown") v = p - 20;
      if (v !== null) { e.preventDefault(); pon(v, true); }
    });
    botones.forEach(function (b) { b.addEventListener("click", function () { pon(parseFloat(b.getAttribute("data-p")), true); }); });
    /* entrada: el plano se traza y la plomada levanta la obra, una sola vez */
    if (!quieto) {
      pon(0, false);
      esc.classList.add("js-trazo");
      setTimeout(function () { pon(DEF, true); }, 1250);
      setTimeout(function () { esc.classList.remove("js-trazo"); }, 2500);
    } else pon(DEF, false);
  });

  /* ---------- Escalímetro de la portada ---------- */
  seguro(function () {
    var f = $("#consulta"); if (!f) return;
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var t = f.tipo.value, c = f.ciudad.value;
      var m = "Hola, Franklin Ramírez & Asociados. Vi su página y tengo un proyecto";
      m += t ? " de " + t.toLowerCase() : "";
      m += c ? " en " + c : "";
      m += ". ¿Podemos conversar?";
      abrir(wa(m));
    });
  });

  /* ---------- Áreas: foto al pasar (computadora) ---------- */
  seguro(function () {
    var fotos = $$(".areas-foto img"), rot = $(".areas-foto .rot");
    if (!fotos.length) return;
    $$(".areas-lista a").forEach(function (a, i) {
      function ve() { fotos.forEach(function (f, j) { f.classList.toggle("ve", j === i); }); if (rot) rot.textContent = a.getAttribute("data-esc"); }
      a.addEventListener("mouseenter", ve); a.addEventListener("focus", ve);
    });
  });

  /* ---------- Mapa de zonas ---------- */
  seguro(function () {
    $$("[data-mapa]").forEach(function (cont) {
      var puntos = $$(".punto", cont), bots = $$("[data-zona]", cont), ir = $("[data-zona-wa]", cont), nom = $("[data-zona-nom]", cont);
      function marca(z) {
        puntos.forEach(function (pt) { pt.classList.toggle("activo", pt.getAttribute("data-z") === z); });
        bots.forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-zona") === z)); });
        var b = bots.filter(function (x) { return x.getAttribute("data-zona") === z; })[0];
        if (b && ir) { ir.href = wa("Hola, Franklin Ramírez & Asociados. Tengo un proyecto en " + b.getAttribute("data-donde") + ". ¿Podemos conversar?"); }
        if (b && nom) nom.textContent = b.getAttribute("data-donde");
      }
      puntos.forEach(function (pt) {
        pt.addEventListener("click", function () { marca(pt.getAttribute("data-z")); });
        pt.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); marca(pt.getAttribute("data-z")); } });
      });
      bots.forEach(function (b) { b.addEventListener("click", function () { marca(b.getAttribute("data-zona")); }); });
    });
  });

  /* ---------- Galería de obra (visor con miniaturas) ---------- */
  seguro(function () {
    var g = $("[data-galeria]"); if (!g) return;
    var mins = $$(".miniaturas button", g), cuenta = $(".cuenta", g), grande = $(".grande", g);
    mins.forEach(function (b, i) {
      b.addEventListener("click", function () {
        mins.forEach(function (x) { x.removeAttribute("aria-current"); });
        b.setAttribute("aria-current", "true");
        if (cuenta) cuenta.textContent = (i + 1) + " de " + mins.length;
        var src = b.getAttribute("data-src"), img = $("img", grande);
        if (src && img) img.src = src;
      });
    });
  });

  /* ---------- Desplazamiento suave con el puntero (solo computadora, nunca con el scroll) ---------- */
  seguro(function () {
    if (quieto || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    $$("[data-deriva]").forEach(function (zona) {
      var obj = $(zona.getAttribute("data-deriva"), zona) || zona; var fx = 0, fy = 0, pend = false;
      zona.addEventListener("pointermove", function (e) {
        var r = zona.getBoundingClientRect();
        fx = ((e.clientX - r.left) / r.width - .5) * -12; fy = ((e.clientY - r.top) / r.height - .5) * -8;
        if (!pend) { pend = true; requestAnimationFrame(function () { pend = false; obj.style.transform = "translate3d(" + fx.toFixed(1) + "px," + fy.toFixed(1) + "px,0) scale(1.02)"; }); }
      });
      zona.addEventListener("pointerleave", function () { obj.style.transform = ""; });
    });
  });

  /* ---------- Cuéntenos su proyecto ---------- */
  seguro(function () {
    var f = $("#proyecto"); if (!f) return;
    var hoja = $("#hoja"), enviar = $("#enviar"), guardar = $("#guardar"), motivo = $("#motivo");
    var otra = $(".otra", f), desc = f.descripcion, cont = $("#cont");
    function val() {
      var tipo = (f.querySelector("input[name=tipo]:checked") || {}).value || "";
      var ciudad = (f.querySelector("input[name=ciudad]:checked") || {}).value || "";
      if (ciudad === "Otra localidad") ciudad = (f.localidad.value || "").trim() ? f.localidad.value.trim() : "";
      var m2 = (f.m2.value || "").trim();
      return { tipo: tipo, ciudad: ciudad, m2: m2, desc: (desc.value || "").trim(), nombre: (f.nombre.value || "").trim() };
    }
    function msg(v) {
      var l = ["Hola, Franklin Ramírez & Asociados. Les escribo desde su página para contarles mi proyecto.", ""];
      l.push("Tipo de espacio: " + v.tipo);
      l.push("Ciudad: " + v.ciudad);
      if (v.m2) l.push("Metros cuadrados aproximados: " + v.m2 + " m²");
      if (v.desc) l.push("Descripción: " + v.desc);
      if (v.nombre) l.push("Mi nombre: " + v.nombre);
      return l.join("\n");
    }
    function pinta() {
      var v = val();
      var sel = (f.querySelector("input[name=ciudad]:checked") || {}).value;
      if (otra) otra.hidden = sel !== "Otra localidad";
      if (cont) cont.textContent = (desc.value || "").length + " / 400";
      function dd(id, t, vac) { var e = $("#" + id); if (!e) return; e.textContent = t || vac; e.classList.toggle("vacio", !t); }
      dd("h-tipo", v.tipo, "Por elegir"); dd("h-ciudad", v.ciudad, "Por elegir");
      dd("h-m2", v.m2 ? v.m2 + " m²" : "", "Sin indicar"); dd("h-desc", v.desc, "Sin descripción todavía");
      dd("h-nombre", v.nombre, "Opcional");
      var listo = v.tipo && v.ciudad;
      [enviar, guardar].forEach(function (b) { if (b) b.setAttribute("aria-disabled", listo ? "false" : "true"); });
      if (motivo) motivo.textContent = listo ? "" : (!v.tipo ? "Elija el tipo de espacio para continuar." : "Elija la ciudad para continuar.");
      return v;
    }
    f.addEventListener("input", pinta); f.addEventListener("change", pinta);
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var v = pinta(); if (!v.tipo || !v.ciudad) { if (motivo) motivo.focus && motivo.focus(); return; }
      enviar.setAttribute("aria-busy", "true"); $(".txt", enviar).textContent = "Abriendo WhatsApp";
      abrir(wa(msg(v)));
      setTimeout(function () { enviar.removeAttribute("aria-busy"); $(".txt", enviar).textContent = "Enviar por WhatsApp"; }, 1800);
    });
    /* Guarde su lámina: imagen PNG con el cajetín del estudio */
    if (guardar) guardar.addEventListener("click", function () {
      var v = pinta(); if (!v.tipo || !v.ciudad) return;
      var c = document.createElement("canvas"), W = 1080, H = 1350; c.width = W; c.height = H;
      var x = c.getContext("2d"); if (!x) return;
      var AM = "#FFCD11", CA = "#131311", BL = "#F2EEE6", GR = "#B9B4A8";
      var tit = "700 44px Panchang, 'Arial Black', sans-serif", txt = "500 30px Switzer, 'Segoe UI', sans-serif", eti = "600 20px Switzer, 'Segoe UI', sans-serif";
      x.fillStyle = CA; x.fillRect(0, 0, W, H);
      x.strokeStyle = "rgba(255,205,17,.07)"; x.lineWidth = 1;
      for (var i = 0; i <= W; i += 30) { x.beginPath(); x.moveTo(i + .5, 0); x.lineTo(i + .5, H); x.stroke(); }
      for (var j = 0; j <= H; j += 30) { x.beginPath(); x.moveTo(0, j + .5); x.lineTo(W, j + .5); x.stroke(); }
      x.strokeStyle = AM; x.lineWidth = 3; x.strokeRect(40, 40, W - 80, H - 80);
      x.fillStyle = AM; x.font = eti; x.fillText("CUÉNTENOS SU PROYECTO · LÁMINA DEL CLIENTE", 80, 112);
      x.fillStyle = BL; x.font = tit; x.fillText("Mi proyecto", 80, 186);
      function partir(t, ancho) {
        var pal = t.split(/\s+/), r = [], l = "";
        pal.forEach(function (w) { var p2 = l ? l + " " + w : w; if (x.measureText(p2).width > ancho && l) { r.push(l); l = w; } else l = p2; });
        if (l) r.push(l); return r;
      }
      var y = 250;
      [["TIPO DE ESPACIO", v.tipo], ["CIUDAD", v.ciudad], ["METROS CUADRADOS APROX.", v.m2 ? v.m2 + " m²" : "Sin indicar"], ["DESCRIPCIÓN", v.desc || "Sin descripción"], ["NOMBRE", v.nombre || "Sin indicar"]].forEach(function (f2) {
        x.strokeStyle = "rgba(255,205,17,.45)"; x.lineWidth = 1; x.beginPath(); x.moveTo(80, y); x.lineTo(W - 80, y); x.stroke();
        x.fillStyle = AM; x.font = eti; x.fillText(f2[0], 80, y + 40);
        x.fillStyle = BL; x.font = txt;
        var ls = partir(f2[1], W - 160).slice(0, f2[0] === "DESCRIPCIÓN" ? 7 : 2);
        ls.forEach(function (l, k) { x.fillText(l, 80, y + 86 + k * 40); });
        y += 86 + ls.length * 40 + 18;
      });
      /* cajetín */
      var cy = H - 230; x.strokeStyle = AM; x.lineWidth = 2; x.strokeRect(80, cy, W - 160, 150);
      x.beginPath(); x.moveTo(600, cy); x.lineTo(600, cy + 150); x.moveTo(800, cy); x.lineTo(800, cy + 150); x.stroke();
      x.fillStyle = AM; x.font = eti; x.fillText("ESTUDIO", 100, cy + 36); x.fillText("ZONAS", 620, cy + 36); x.fillText("FECHA", 820, cy + 36);
      x.fillStyle = BL; x.font = "700 26px Panchang, 'Arial Black', sans-serif"; x.fillText("Franklin Ramírez", 100, cy + 84); x.fillText("& Asociados", 100, cy + 122);
      x.font = "500 22px Switzer, 'Segoe UI', sans-serif"; x.fillStyle = GR; x.fillText("Mérida", 620, cy + 80); x.fillText("La Grita", 620, cy + 108); x.fillText("Táchira", 620, cy + 136);
      var d = new Date(); x.fillText(("0" + d.getDate()).slice(-2) + "/" + ("0" + (d.getMonth() + 1)).slice(-2) + "/" + d.getFullYear(), 820, cy + 80);
      x.fillStyle = GR; x.font = "500 20px Switzer, 'Segoe UI', sans-serif"; x.fillText("WhatsApp " + (document.documentElement.getAttribute("data-tel-ver") || ""), 80, H - 52);
      c.toBlob(function (blob) {
        if (!blob) return;
        var nombre = "mi-proyecto-franklin-ramirez.png";
        var archivo = null; try { archivo = new File([blob], nombre, { type: "image/png" }); } catch (er) {}
        function baja() {
          var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = nombre;
          document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 800);
        }
        var tactil = window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
        if (tactil && archivo && navigator.canShare && navigator.canShare({ files: [archivo] })) {
          navigator.share({ files: [archivo], title: "Mi proyecto" }).catch(function (er) { if (!er || er.name !== "AbortError") baja(); });
        } else baja();
      }, "image/png");
    });
    pinta();
  });
})();
