/* Agencia «la ventanilla» (82b). JS clásico: todo el contenido ya está en el HTML; esto solo lo hace tocable. */
(function () {
  "use strict";
  var raiz = document.documentElement;
  var NUM = raiz.getAttribute("data-wa") || "";
  var NOMBRE = raiz.getAttribute("data-nombre") || "";
  var TZ0 = raiz.getAttribute("data-tz") || "America/Caracas";
  var CIUDAD = raiz.getAttribute("data-ciudad") || "";
  var quieto = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  function seguro(fn) { try { fn(); } catch (e) { if (window.console) console.warn(e); } }
  function wa(t) { return "https://wa.me/" + NUM + "?text=" + encodeURIComponent(t); }

  /* Hora de un lugar y diferencia con la ciudad de la agencia */
  function partes(tz, d) {
    var f = new Intl.DateTimeFormat("en-US", { timeZone: tz, hour12: false, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
    var o = {};
    f.formatToParts(d).forEach(function (p) { o[p.type] = p.value; });
    return o;
  }
  function desfase(tz, d) {
    var o = partes(tz, d);
    var h = o.hour === "24" ? 0 : +o.hour;
    return Math.round((Date.UTC(+o.year, +o.month - 1, +o.day, h, +o.minute) - (d.getTime() - d.getSeconds() * 1000 - d.getMilliseconds())) / 900000) * 15;
  }
  function hora(tz, d) {
    try {
      return new Intl.DateTimeFormat("es-VE", { timeZone: tz, hour: "numeric", minute: "2-digit", hour12: true }).format(d).replace(/\s?a\.\s?m\./, " am").replace(/\s?p\.\s?m\./, " pm");
    } catch (e) { return ""; }
  }
  function diferencia(tz, lugar, d) {
    var m = desfase(tz, d) - desfase(TZ0, d);
    if (m === 0) return "En " + lugar + " es la misma hora que en " + CIUDAD + ".";
    var h = Math.abs(m) / 60, txt = (h % 1 ? h.toFixed(1).replace(".", ",") : h) + (h === 1 ? " hora" : " horas");
    return lugar + " está " + txt + (m > 0 ? " adelante" : " atrás") + " de " + CIUDAD + ".";
  }
  function relojes() {
    var d = new Date();
    $$("[data-hora-tz]").forEach(function (el) { el.textContent = hora(el.getAttribute("data-hora-tz"), d); });
    $$("[data-dif-tz]").forEach(function (el) { el.textContent = diferencia(el.getAttribute("data-dif-tz"), el.getAttribute("data-lugar"), d); });
  }
  seguro(function () { relojes(); setInterval(relojes, 30000); });

  /* Portada: una foto grande que rota, con pausa */
  seguro(function () {
    var caja = $("[data-rotar]");
    if (!caja) return;
    var fotos = $$(".pf", caja), i = 0, t = null, pausado = quieto;
    var ahora = $("[data-ahora]"), barra = $(".progreso i"), btn = $(".pausa");
    function mostrar(n) {
      fotos[i].classList.remove("activa");
      i = (n + fotos.length) % fotos.length;
      fotos[i].classList.add("activa");
      if (ahora) ahora.textContent = fotos[i].getAttribute("data-lugar");
      correr();
    }
    function correr() {
      clearTimeout(t);
      if (barra) { barra.classList.remove("corre"); void barra.offsetWidth; }
      if (pausado || document.hidden) return;
      if (barra) barra.classList.add("corre");
      t = setTimeout(function () { mostrar(i + 1); }, 6000);
    }
    if (btn) btn.addEventListener("click", function () {
      pausado = !pausado;
      btn.setAttribute("aria-pressed", pausado ? "true" : "false");
      btn.setAttribute("aria-label", pausado ? "Seguir pasando las fotos" : "Pausar las fotos");
      btn.innerHTML = pausado ? btn.getAttribute("data-play") : btn.getAttribute("data-pausa");
      correr();
    });
    document.addEventListener("visibilitychange", correr);
    correr();
  });

  /* Contadores de personas */
  seguro(function () {
    $$(".contador").forEach(function (c) {
      var out = $("output", c), inp = $("input[type=hidden]", c);
      $$("button", c).forEach(function (b) {
        b.addEventListener("click", function () {
          var v = Math.max(1, Math.min(20, (+out.textContent || 1) + (+b.getAttribute("data-paso"))));
          out.textContent = v; if (inp) inp.value = v;
        });
      });
    });
  });

  /* Formularios que arman el mensaje de WhatsApp (el buscador y el de contacto) */
  seguro(function () {
    $$("form[data-wa-form]").forEach(function (f) {
      f.addEventListener("submit", function (e) {
        var partesMsg = ["Hola, " + NOMBRE + "."];
        $$("[data-msg]", f).forEach(function (el) {
          var v = (el.value || el.textContent || "").trim();
          if (!v || v === "_") return;
          partesMsg.push(el.getAttribute("data-msg").replace("{v}", v));
        });
        partesMsg.push("¿Me pueden enviar opciones?");
        var oculto = $("input[name=text]", f);
        if (oculto) oculto.value = partesMsg.join(" ");
        else { e.preventDefault(); window.location.href = wa(partesMsg.join(" ")); }
      });
    });
  });

  /* La ventanilla: la cortina baja, cambia el paisaje y vuelve a subir */
  seguro(function () {
    var esc = $("[data-ventanilla]");
    if (!esc) return;
    var datos = JSON.parse($("#datos-ventanilla").textContent);
    var filas = $$(".v-fila", esc), fotos = $$(".v-foto", esc), cortina = $(".v-cortina", esc);
    var flap = $(".flap", esc), linea = $(".v-linea", esc), ruta = $(".ruta", esc), notaRuta = $(".nota-ruta", esc);
    var hDest = $("[data-v-hora]", esc), lDest = $("[data-v-lugar]", esc), dif = $(".reloj-dif", esc);
    var verP = $("[data-v-paquete]", esc), waB = $("[data-v-wa]", esc), waT = $("[data-v-wa] span", esc);
    var actual = 0, ocupado = false, LET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

    function pintarFlap(nombre) {
      var letras = nombre.toUpperCase().split("");
      flap.setAttribute("aria-label", nombre);
      flap.innerHTML = letras.map(function (c) { return c === " " ? '<span class="esp"></span>' : "<span>" + c + "</span>"; }).join("");
      if (quieto) return;
      $$("span:not(.esp)", flap).forEach(function (s, k) {
        var fin = s.textContent, vueltas = 3 + (k % 3), n = 0;
        var tic = setInterval(function () {
          if (n >= vueltas) { s.textContent = fin; clearInterval(tic); return; }
          s.textContent = LET.charAt(Math.floor(Math.random() * LET.length)); n++;
        }, 55 + k * 4);
      });
    }
    function pintarRuta(r) {
      var h = [];
      r.forEach(function (p, k) {
        if (k) h.push('<span class="tramo" aria-hidden="true">' + (k === 1 ? esc.getAttribute("data-avion") : "") + "</span>");
        h.push('<span class="parada"><b>' + p[0] + "</b><small>" + p[1] + "</small></span>");
      });
      ruta.innerHTML = h.join("");
    }
    function aplicar(i) {
      var d = datos[i];
      fotos.forEach(function (f, k) { f.classList.toggle("activa", k === i); });
      pintarFlap(d.nombre);
      linea.textContent = d.linea;
      pintarRuta(d.ruta);
      notaRuta.textContent = d.nota;
      lDest.textContent = d.corto;
      hDest.setAttribute("data-hora-tz", d.tz);
      dif.setAttribute("data-dif-tz", d.tz); dif.setAttribute("data-lugar", d.corto);
      verP.href = d.href;
      waB.href = d.wa; waT.textContent = "Preguntar por " + d.corto;
      relojes();
    }
    function elegir(i) {
      if (i === actual || ocupado) return;
      filas.forEach(function (f, k) { f.setAttribute("aria-selected", k === i ? "true" : "false"); f.tabIndex = k === i ? 0 : -1; });
      actual = i;
      if (quieto) { aplicar(i); return; }
      ocupado = true;
      cortina.classList.add("baja");
      setTimeout(function () {
        aplicar(i);
        cortina.classList.remove("baja");
        setTimeout(function () { ocupado = false; }, 380);
      }, 230);
    }
    filas.forEach(function (f, k) {
      f.addEventListener("click", function (e) { e.preventDefault(); elegir(k); });
      f.addEventListener("keydown", function (e) {
        var n = null;
        if (e.key === "ArrowDown" || e.key === "ArrowRight") n = (k + 1) % filas.length;
        if (e.key === "ArrowUp" || e.key === "ArrowLeft") n = (k - 1 + filas.length) % filas.length;
        if (n !== null) { e.preventDefault(); filas[n].focus(); elegir(n); }
      });
    });
    pintarRuta(datos[0].ruta);
  });

  /* Pestañas (destinos del inicio) */
  seguro(function () {
    $$("[data-pestanas]").forEach(function (g) {
      var bs = $$("[role=tab]", g);
      bs.forEach(function (b) {
        b.addEventListener("click", function () {
          bs.forEach(function (x) {
            var on = x === b;
            x.setAttribute("aria-selected", on ? "true" : "false");
            var p = document.getElementById(x.getAttribute("aria-controls"));
            if (p) p.hidden = !on;
          });
        });
      });
    });
  });

  /* Filtros de destinos y paquetes */
  seguro(function () {
    var cont = $("[data-filtrar]");
    if (!cont) return;
    var items = $$("[data-tipo],[data-destino]", cont), conteo = $(".conteo");
    var estado = { tipo: "todos", destino: "todos", dur: "todos" };
    var q = new URLSearchParams(location.search);
    if (q.get("destino")) estado.destino = q.get("destino");
    if (q.get("tipo")) estado.tipo = q.get("tipo");
    function aplicar() {
      var n = 0;
      items.forEach(function (it) {
        var ok = (estado.tipo === "todos" || it.getAttribute("data-tipo") === estado.tipo) &&
          (estado.destino === "todos" || it.getAttribute("data-destino") === estado.destino) &&
          (estado.dur === "todos" || it.getAttribute("data-dur") === estado.dur);
        it.hidden = !ok; if (ok) n++;
      });
      if (conteo) conteo.textContent = n + (n === 1 ? conteo.getAttribute("data-uno") : conteo.getAttribute("data-varios"));
      $$("[data-filtro]").forEach(function (b) {
        b.setAttribute("aria-pressed", estado[b.getAttribute("data-filtro")] === b.getAttribute("data-valor") ? "true" : "false");
      });
      var sel = $("select[data-filtro-sel]"); if (sel) sel.value = estado.destino;
    }
    $$("[data-filtro]").forEach(function (b) {
      b.addEventListener("click", function () { estado[b.getAttribute("data-filtro")] = b.getAttribute("data-valor"); aplicar(); });
    });
    var sel = $("select[data-filtro-sel]");
    if (sel) sel.addEventListener("change", function () { estado.destino = sel.value; aplicar(); });
    aplicar();
  });

  /* Botón Más de la barra de abajo */
  seguro(function () {
    var b = $("[data-mas]"), p = $(".mas-panel");
    if (!b || !p) return;
    function cerrar() { p.hidden = true; b.setAttribute("aria-expanded", "false"); }
    b.addEventListener("click", function (e) {
      e.preventDefault();
      var abrir = p.hidden; p.hidden = !abrir; b.setAttribute("aria-expanded", abrir ? "true" : "false");
    });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") cerrar(); });
    document.addEventListener("click", function (e) { if (!p.hidden && !p.contains(e.target) && !b.contains(e.target)) cerrar(); });
  });
})();
