/* Restaurant Yaneth J&H · vista previa · JS clásico, cada parte protegida */
(function () {
  "use strict";
  var WA = "584266869939";
  var NOMBRE = "Restaurant Yaneth J&H";
  var quieto = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var doc = document.documentElement;
  doc.classList.add("js");

  function safe(fn, n) { try { fn(); } catch (e) { if (window.console) console.warn("[" + n + "]", e); } }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function wa(msg) { return "https://wa.me/" + WA + "?text=" + encodeURIComponent(msg); }
  function leer(k) { try { return JSON.parse(sessionStorage.getItem(k) || "null"); } catch (e) { return null; } }
  function guardar(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function coma(n, d) { return n.toFixed(d === undefined ? 2 : d).replace(".", ","); }
  function reflow(el) { return el.offsetWidth; }

  /* Hora de Caracas */
  function ahoraCaracas() {
    var p = {};
    new Intl.DateTimeFormat("en-US", { timeZone: "America/Caracas", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false })
      .formatToParts(new Date()).forEach(function (x) { p[x.type] = x.value; });
    var h = parseInt(p.hour, 10) % 24;
    return { fecha: new Date(+p.year, +p.month - 1, +p.day), min: h * 60 + parseInt(p.minute, 10) };
  }
  var DIAS_LARGOS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
  var MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  function fechaTexto(d) { return DIAS_LARGOS[d.getDay()] + " " + d.getDate() + " de " + MESES[d.getMonth()]; }

  /* ---------- Abierto ahora ---------- */
  function initEstado() {
    var a = ahoraCaracas(), abre = 11 * 60 + 30, cierra = 21 * 60 + 30, txt, cerrado = false;
    if (a.min >= abre && a.min < cierra) txt = "Abierto · hasta 9:30 p. m.";
    else if (a.min < abre) { txt = "Abre hoy 11:30 a. m."; cerrado = true; }
    else { txt = "Cerrado · abre 11:30 a. m."; cerrado = true; }
    $$("[data-estado]").forEach(function (el) {
      el.classList.toggle("cerrado", cerrado);
      var t = el.querySelector("[data-estado-txt]"); if (t) t.textContent = txt;
    });
  }

  /* ---------- Entrada de la portada (una vez por visita) ---------- */
  function initEntrada() {
    if (!document.querySelector(".portada")) return;
    try { sessionStorage.setItem("servido", "1"); } catch (e) {}
    setTimeout(function () { doc.classList.remove("entra"); }, 2600);
  }

  /* ---------- Telón entre páginas (X02) ---------- */
  function initTelon() {
    var telon = document.querySelector(".telon");
    window.addEventListener("pageshow", function () { if (telon) telon.classList.remove("sube"); });
    setTimeout(function () { doc.classList.remove("telon-sale"); }, 700);
    if (quieto || !telon) return;
    document.addEventListener("click", function (ev) {
      var a = ev.target.closest && ev.target.closest("a[href]");
      if (!a || ev.defaultPrevented || ev.button !== 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
      var href = a.getAttribute("href");
      if (a.target || !/^[a-z-]+\.html(#.*)?$/.test(href)) return;
      if (a.hasAttribute("data-llevar")) return;
      ev.preventDefault();
      irCon(href);
    });
  }
  function irCon(href) {
    var telon = document.querySelector(".telon");
    if (quieto || !telon) { location.href = href; return; }
    try { sessionStorage.setItem("telon", "1"); } catch (e) {}
    telon.classList.add("sube");
    setTimeout(function () { location.href = href; }, 280);
  }

  /* ---------- Barra inferior y hoja Más ---------- */
  function initBarra() {
    var barra = document.querySelector(".barra"); if (!barra) return;
    var links = $$("a", barra), ind = barra.querySelector(".indicador");
    var cur = -1;
    links.forEach(function (a, i) { if (a.getAttribute("aria-current") === "page") cur = i; });
    if (cur >= 0 && ind) { ind.style.setProperty("--x", cur); barra.classList.add("lista"); }
    links.forEach(function (a, i) {
      a.addEventListener("click", function () { if (ind) { ind.style.setProperty("--x", i); barra.classList.add("lista"); } });
    });
    var mas = document.getElementById("mas"); if (!mas) return;
    var origen = null;
    function abrir(ev) {
      if (ev) ev.preventDefault();
      origen = document.activeElement;
      mas.hidden = false; reflow(mas); mas.classList.add("abierta");
      var p = mas.querySelector(".mas-item"); if (p) p.focus();
      document.addEventListener("keydown", tecla);
    }
    function cerrar() {
      mas.classList.remove("abierta");
      document.removeEventListener("keydown", tecla);
      setTimeout(function () { mas.hidden = true; }, quieto ? 0 : 320);
      if (origen && origen.focus) origen.focus();
      if (ind) { links.forEach(function (a, i) { if (a.getAttribute("aria-current") === "page") ind.style.setProperty("--x", i); }); }
    }
    function tecla(ev) {
      if (ev.key === "Escape") cerrar();
      if (ev.key === "Tab") {
        var f = $$("a,button", mas.querySelector(".mas-hoja")); if (!f.length) return;
        if (ev.shiftKey && document.activeElement === f[0]) { ev.preventDefault(); f[f.length - 1].focus(); }
        else if (!ev.shiftKey && document.activeElement === f[f.length - 1]) { ev.preventDefault(); f[0].focus(); }
      }
    }
    $$("[data-abrir-mas]").forEach(function (b) { b.addEventListener("click", abrir); });
    $$("[data-cerrar-mas]", mas).forEach(function (b) { b.addEventListener("click", cerrar); });
  }

  /* ---------- Comanda de reserva ---------- */
  function mesaSugerida(n) {
    if (n <= 2) return "de dos (sugerida)";
    if (n <= 4) return "de cuatro (sugerida)";
    if (n <= 6) return "de seis (sugerida)";
    if (n <= 12) return "la mesa grande (sugerida)";
    return "salón para grupo";
  }
  function proximoSabado(hoy) {
    var d = new Date(hoy); var faltan = (6 - d.getDay() + 7) % 7 || 7; d.setDate(d.getDate() + faltan); return d;
  }
  function pintarPalitos(cont, n) {
    if (!cont) return;
    var m = Math.min(n, 20);
    while (cont.children.length > m) cont.removeChild(cont.lastChild);
    while (cont.children.length < m) { var i = document.createElement("i"); i.className = "pal"; cont.appendChild(i); }
  }
  function initComandas() {
    $$("[data-comanda]").forEach(function (f) {
      var completa = f.classList.contains("completa");
      var out = f.querySelector("[data-personas]"), menos = f.querySelector("[data-menos]"), mas = f.querySelector("[data-mas]");
      var palitos = f.querySelector("[data-palitos]"), mesa = f.querySelector("[data-mesa-sugerida]");
      var otra = f.querySelector(".c-otra"), enviar = f.querySelector("[data-enviar]"), error = f.querySelector("[data-error]");
      var apartadoBox = f.querySelector("[data-apartado]");
      var n = 4, hoy = ahoraCaracas().fecha;
      var ymd = function (d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
      if (otra) otra.min = ymd(hoy);

      var previo = leer("yaneth-reserva");
      if (previo) {
        if (previo.personas) n = previo.personas;
        if (previo.nombre) f.nombre.value = previo.nombre;
        if (previo.hora) f.hora.value = previo.hora;
        if (previo.dia) { var r = f.querySelector('input[name="dia"][value="' + previo.dia + '"]'); if (r) r.checked = true; }
        if (previo.fecha && otra) otra.value = previo.fecha;
      }

      function fechaElegida() {
        var dia = (f.querySelector('input[name="dia"]:checked') || {}).value;
        if (dia === "hoy") return hoy;
        if (dia === "manana") { var m = new Date(hoy); m.setDate(m.getDate() + 1); return m; }
        if (dia === "sabado") return proximoSabado(hoy);
        if (otra && otra.value) { var p = otra.value.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }
        return null;
      }
      function apartado() { var a = leer("yaneth-pescado"); return a && a.texto ? a : null; }
      function mensaje() {
        var d = fechaElegida(), nom = f.nombre.value.trim();
        var l = ["Hola, " + NOMBRE + ". Quisiera reservar una mesa."];
        if (nom) l.push("A nombre de: " + nom);
        l.push("Fecha: " + (d ? fechaTexto(d) : "por definir"));
        l.push("Hora: " + f.hora.value);
        l.push("Personas: " + n);
        if (completa) {
          var z = f.querySelector('input[name="zona"]:checked'), o = f.querySelector('input[name="ocasion"]:checked');
          if (z && z.value !== "Donde haya puesto") l.push("Zona: " + z.value);
          if (o) l.push("Ocasión: " + o.value);
          if (f.nota && f.nota.value.trim()) l.push("Nota: " + f.nota.value.trim());
        }
        var ap = apartado();
        if (ap && (completa || f.id === "comanda-inicio")) l.push("Pescado apartado: " + ap.texto);
        l.push("¿Me confirman, por favor?");
        return l.join("\n");
      }
      function pintar() {
        out.textContent = n; out.value = n;
        menos.disabled = n <= 1; mas.disabled = n >= 20;
        pintarPalitos(palitos, n);
        if (mesa) mesa.textContent = mesaSugerida(n);
        var dia = (f.querySelector('input[name="dia"]:checked') || {}).value;
        if (otra) otra.hidden = dia !== "otra";
        if (apartadoBox) {
          var ap = apartado();
          apartadoBox.hidden = !ap;
          if (ap) apartadoBox.querySelector("[data-apartado-txt]").textContent = ap.texto;
        }
        enviar.href = wa(mensaje());
        guardar("yaneth-reserva", { personas: n, nombre: f.nombre.value.trim(), hora: f.hora.value, dia: dia, fecha: otra ? otra.value : "" });
      }
      menos.addEventListener("click", function () { if (n > 1) { n--; pintar(); } });
      mas.addEventListener("click", function () { if (n < 20) { n++; pintar(); } });
      f.addEventListener("input", function () { if (error) error.textContent = ""; pintar(); });
      f.addEventListener("change", pintar);
      f.addEventListener("submit", function (ev) { ev.preventDefault(); enviar.click(); });
      var quitar = f.querySelector("[data-quitar-apartado]");
      if (quitar) quitar.addEventListener("click", function () { try { sessionStorage.removeItem("yaneth-pescado"); } catch (e) {} pintar(); });
      enviar.addEventListener("click", function (ev) {
        var falta = "";
        if (!f.nombre.value.trim()) falta = "Escriba su nombre para la reserva.";
        else if (!fechaElegida()) falta = "Elija la fecha en el calendario.";
        if (falta) {
          ev.preventDefault();
          if (error) error.textContent = falta;
          (f.nombre.value.trim() ? otra : f.nombre).focus();
          return;
        }
        enviar.href = wa(mensaje());
        enviar.setAttribute("aria-busy", "true");
        setTimeout(function () { enviar.removeAttribute("aria-busy"); }, 1500);
      });
      pintar();
    });
  }

  /* ---------- Plato del día (hoy marcado) ---------- */
  function initPlatoDia() {
    $$("[data-plato-dia]").forEach(function (box) {
      var tabs = $$('[role="tab"]', box), panes = $$('[role="tabpanel"]', box);
      var hoy = (ahoraCaracas().fecha.getDay() + 6) % 7;
      function elegir(i, foco) {
        tabs.forEach(function (t, j) { t.setAttribute("aria-selected", j === i ? "true" : "false"); t.tabIndex = j === i ? 0 : -1; });
        panes.forEach(function (p, j) {
          p.hidden = j !== i;
          if (j === i && !quieto) { p.classList.remove("cambia"); reflow(p); p.classList.add("cambia"); }
        });
        if (foco) tabs[i].focus();
      }
      if (tabs[hoy]) { var b = tabs[hoy].querySelector(".hoy"); if (b) b.hidden = false; }
      tabs.forEach(function (t, i) {
        t.addEventListener("click", function () { elegir(i); });
        t.addEventListener("keydown", function (ev) {
          var k = ev.key, n = tabs.length;
          if (k === "ArrowRight" || k === "ArrowDown") { ev.preventDefault(); elegir((i + 1) % n, true); }
          if (k === "ArrowLeft" || k === "ArrowUp") { ev.preventDefault(); elegir((i - 1 + n) % n, true); }
        });
      });
      panes.forEach(function (p) { p.classList.remove("cambia"); });
      tabs.forEach(function (t, j) { t.setAttribute("aria-selected", j === hoy ? "true" : "false"); t.tabIndex = j === hoy ? 0 : -1; });
      panes.forEach(function (p, j) { p.hidden = j !== hoy; });
    });
  }

  /* ---------- Pestañas de la carta ---------- */
  function initPestanas() {
    $$("[data-pestanas]").forEach(function (box) {
      var tabs = $$('[role="tab"]', box);
      function panel(t) { return document.getElementById(t.getAttribute("aria-controls")); }
      function elegir(i, foco) {
        tabs.forEach(function (t, j) { t.setAttribute("aria-selected", j === i ? "true" : "false"); t.tabIndex = j === i ? 0 : -1; panel(t).hidden = j !== i; });
        if (foco) tabs[i].focus();
      }
      tabs.forEach(function (t, i) {
        t.addEventListener("click", function () { elegir(i); });
        t.addEventListener("keydown", function (ev) {
          var n = tabs.length;
          if (ev.key === "ArrowRight") { ev.preventDefault(); elegir((i + 1) % n, true); }
          if (ev.key === "ArrowLeft") { ev.preventDefault(); elegir((i - 1 + n) % n, true); }
        });
      });
      elegir(0);
    });
  }

  /* ---------- Balanza de la pescadería (escena firma) ---------- */
  function initBalanza() {
    $$("[data-balanza]").forEach(function (box) {
      var form = box.querySelector(".pesa-controles");
      var out = box.querySelector("[data-personas]"), menos = box.querySelector("[data-menos]"), mas = box.querySelector("[data-mas]");
      var objeto = box.querySelector(".pesa-objeto"), estable = box.querySelector("[data-estable]");
      var caja = box.querySelector(".etiqueta-caja"), apartar = box.querySelector("[data-apartar]"), llevar = box.querySelector("[data-llevar]");
      var lectura = box.querySelector("[data-lectura]");
      form.addEventListener("submit", function (ev) { ev.preventDefault(); });
      var n = 4, orden = [], timer = null, primera = true;
      $$('input[name="cont"]', form).forEach(function (c) { if (c.checked) orden.push(c.value); });

      function campo(nombre, texto) {
        var dg = $$('[data-campo="' + nombre + '"] .dg', box), chars = texto.replace(".", "").split("");
        dg.forEach(function (d, i) { d.setAttribute("data-v", chars[i] === " " ? "" : (chars[i] || "")); });
      }
      function pad(s, l) { while (s.length < l) s = " " + s; return s; }
      function datos() {
        var p = form.querySelector('input[name="pez"]:checked');
        var prep = form.querySelector('input[name="prep"]:checked').value;
        var peso = Math.max(0.6, Math.round(n * 0.45 * 20) / 20);
        var precio = parseFloat(p.getAttribute("data-precio"));
        return { k: p.value, nombre: p.getAttribute("data-nombre"), art: p.getAttribute("data-art"), precio: precio, peso: peso, total: peso * precio, prep: prep, conts: orden.slice() };
      }
      function contTxt(c) { return c.length ? c.join(" y ").toLowerCase() : "sin contornos"; }
      function textoApartado(d) {
        return d.art + " " + d.nombre.toLowerCase() + " de unos " + coma(d.peso) + " kg, " + d.prep.toLowerCase() + ", con " + contTxt(d.conts) + " (mesa para " + n + ")";
      }
      function pintar(animar) {
        var d = datos();
        out.textContent = n; menos.disabled = n <= 1; mas.disabled = n >= 12;
        $$(".pez-foto", box).forEach(function (im) { im.classList.toggle("activa", im.getAttribute("data-pez") === d.k); });
        campo("precio", pad(d.precio.toFixed(2), 5));
        var fin = function () {
          campo("peso", d.peso.toFixed(2));
          campo("total", pad(d.total.toFixed(2), 6));
          if (estable) estable.classList.add("on");
          objeto.classList.remove("pesando");
          box.querySelector("[data-e-pez]").textContent = d.nombre;
          box.querySelector("[data-e-peso]").textContent = coma(d.peso) + " kg";
          box.querySelector("[data-e-precio]").textContent = "$" + coma(d.precio);
          box.querySelector("[data-e-prep]").textContent = d.prep + " · " + (d.conts.length ? d.conts.join(" y ") : "Sin contornos");
          box.querySelector("[data-e-mesa]").textContent = "Mesa para " + n;
          box.querySelector("[data-e-total]").textContent = "$" + coma(d.total);
          var rs = box.querySelector("[data-resumen]"), rt = box.querySelector("[data-resumen-total]");
          if (rs) rs.textContent = d.nombre + " · " + coma(d.peso) + " kg";
          if (rt) rt.textContent = "$" + coma(d.total);
          if (lectura) lectura.textContent = d.nombre + ", " + coma(d.peso) + " kilos, total " + coma(d.total) + " dólares.";
          if (animar && !quieto && caja) { caja.classList.remove("imprime"); reflow(caja); caja.classList.add("imprime"); }
        };
        apartar.href = wa("Hola, " + NOMBRE + ". Quisiera reservar mesa para " + n + (n === 1 ? " persona" : " personas") + " y apartar " +
          d.art + " " + d.nombre.toLowerCase() + " de unos " + coma(d.peso) + " kg, " + d.prep.toLowerCase() + ", con " + contTxt(d.conts) + ". ¿Para qué hora tienen disponible?");
        clearTimeout(timer);
        if (!animar || quieto) { fin(); return; }
        objeto.classList.remove("asienta"); reflow(objeto); objeto.classList.add("asienta");
        objeto.classList.add("pesando");
        if (estable) estable.classList.remove("on");
        var pasos = 7;
        (function vuelta() {
          if (pasos-- <= 0) { fin(); return; }
          var falso = d.peso + (Math.random() - 0.5) * 0.6 * (pasos / 7);
          campo("peso", Math.max(0, Math.min(9.99, falso)).toFixed(2));
          timer = setTimeout(vuelta, 60);
        })();
      }
      menos.addEventListener("click", function () { if (n > 1) { n--; pintar(true); } });
      mas.addEventListener("click", function () { if (n < 12) { n++; pintar(true); } });
      form.addEventListener("change", function (ev) {
        var t = ev.target;
        if (t.name === "cont") {
          if (t.checked) { orden.push(t.value); if (orden.length > 2) { var viejo = orden.shift(); var c = form.querySelector('input[name="cont"][value="' + viejo + '"]'); if (c) c.checked = false; } }
          else orden = orden.filter(function (v) { return v !== t.value; });
        }
        pintar(true);
      });
      llevar.addEventListener("click", function (ev) {
        ev.preventDefault();
        var d = datos();
        guardar("yaneth-pescado", { texto: textoApartado(d) });
        var r = leer("yaneth-reserva") || {}; r.personas = n; guardar("yaneth-reserva", r);
        irCon("reservar.html");
      });
      pintar(false);
      primera = false;
    });
  }

  /* ---------- Rotador de fotos (cada 3,5 s) ---------- */
  function initRotador() {
    $$("[data-rotador]").forEach(function (r) {
      var imgs = $$(".rot-fotos img", r), i = 0, t = null, visible = false, pausa = quieto;
      var num = r.querySelector("[data-n]"), barra = r.querySelector(".rot-barra i"), bp = r.querySelector("[data-pausa]");
      if (quieto && bp) bp.setAttribute("aria-pressed", "true");
      function ir(j) {
        imgs[i].classList.remove("activa"); i = (j + imgs.length) % imgs.length; imgs[i].classList.add("activa");
        var sig = imgs[(i + 1) % imgs.length]; if (sig.loading === "lazy") sig.loading = "eager";
        num.textContent = i + 1; programar();
      }
      function programar() {
        clearTimeout(t);
        if (barra) { barra.classList.remove("corre"); reflow(barra); }
        if (pausa || !visible || document.hidden) return;
        if (barra) barra.classList.add("corre");
        t = setTimeout(function () { ir(i + 1); }, 3500);
      }
      r.querySelector("[data-ant]").addEventListener("click", function () { ir(i - 1); });
      r.querySelector("[data-sig]").addEventListener("click", function () { ir(i + 1); });
      if (bp) bp.addEventListener("click", function () {
        pausa = !pausa; bp.setAttribute("aria-pressed", pausa ? "true" : "false");
        bp.setAttribute("aria-label", pausa ? "Seguir pasando las fotos" : "Pausar las fotos"); programar();
      });
      if ("IntersectionObserver" in window) {
        new IntersectionObserver(function (en) { visible = en[0].isIntersecting; programar(); }, { threshold: 0.2 }).observe(r);
      } else { visible = true; programar(); }
      document.addEventListener("visibilitychange", programar);
    });
  }

  /* ---------- Galería con filtros y visor ---------- */
  function initGaleria() {
    var gal = document.querySelector("[data-galeria]"); if (!gal) return;
    var items = $$("li", gal), botones = $$("[data-filtro]");
    function filtrar(f, push) {
      botones.forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-filtro") === f ? "true" : "false"); });
      items.forEach(function (li) { li.hidden = f !== "todas" && li.getAttribute("data-cat") !== f; });
      if (push && history.replaceState) history.replaceState(null, "", f === "todas" ? location.pathname : "?ver=" + f);
    }
    botones.forEach(function (b) { b.addEventListener("click", function () { filtrar(b.getAttribute("data-filtro"), true); }); });
    var m = /[?&]ver=([a-z]+)/.exec(location.search);
    if (m && botones.some(function (b) { return b.getAttribute("data-filtro") === m[1]; })) filtrar(m[1], false);

    var visor = document.querySelector("[data-visor]"), vImg = visor.querySelector("[data-v-img]"), vCont = visor.querySelector("[data-v-cont]");
    var lista = [], pos = 0, origen = null, x0 = null;
    function mostrar() {
      var b = lista[pos], im = b.querySelector("img"), sec = b.getAttribute("data-seccion");
      var mismas = lista.filter(function (x) { return x.getAttribute("data-seccion") === sec; });
      vImg.srcset = im.getAttribute("srcset"); vImg.sizes = "92vw"; vImg.src = im.getAttribute("src"); vImg.alt = im.alt;
      vCont.textContent = sec + " · " + (mismas.indexOf(b) + 1) + " de " + mismas.length;
      if (!quieto) { visor.classList.remove("abre"); reflow(visor); visor.classList.add("abre"); }
    }
    function abrir(b) {
      lista = items.filter(function (li) { return !li.hidden; }).map(function (li) { return li.querySelector(".g-item"); });
      pos = lista.indexOf(b); origen = b; visor.hidden = false; doc.style.overflow = "hidden"; mostrar();
      visor.querySelector("[data-v-cerrar]").focus();
    }
    function cerrar() { visor.hidden = true; doc.style.overflow = ""; if (origen) origen.focus(); }
    function mover(d) { pos = (pos + d + lista.length) % lista.length; mostrar(); }
    items.forEach(function (li) { var b = li.querySelector(".g-item"); b.addEventListener("click", function () { abrir(b); }); });
    visor.querySelector("[data-v-ant]").addEventListener("click", function () { mover(-1); });
    visor.querySelector("[data-v-sig]").addEventListener("click", function () { mover(1); });
    visor.querySelector("[data-v-cerrar]").addEventListener("click", cerrar);
    visor.addEventListener("click", function (ev) { if (ev.target === visor || ev.target.classList.contains("v-marco")) cerrar(); });
    document.addEventListener("keydown", function (ev) {
      if (visor.hidden) return;
      if (ev.key === "Escape") cerrar();
      if (ev.key === "ArrowLeft") mover(-1);
      if (ev.key === "ArrowRight") mover(1);
      if (ev.key === "Tab") {
        var f = $$("button", visor);
        if (ev.shiftKey && document.activeElement === f[0]) { ev.preventDefault(); f[f.length - 1].focus(); }
        else if (!ev.shiftKey && document.activeElement === f[f.length - 1]) { ev.preventDefault(); f[0].focus(); }
      }
    });
    visor.addEventListener("touchstart", function (ev) { x0 = ev.touches[0].clientX; }, { passive: true });
    visor.addEventListener("touchend", function (ev) {
      if (x0 === null) return; var dx = ev.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(dx) > 45) mover(dx < 0 ? 1 : -1);
    });
  }

  /* ---------- Armar evento ---------- */
  function initEvento() {
    var f = document.querySelector("[data-evento]"); if (!f) return;
    var outP = f.querySelector("[data-ev-personas]"), tot = f.querySelector("[data-ev-total]"), cuenta = f.querySelector("[data-ev-cuenta]");
    var enviar = f.querySelector("[data-ev-enviar]"), error = f.querySelector("[data-error]");
    var hoy = ahoraCaracas().fecha;
    f.fecha.min = hoy.getFullYear() + "-" + String(hoy.getMonth() + 1).padStart(2, "0") + "-" + String(hoy.getDate()).padStart(2, "0");
    function mensaje() {
      var m = f.querySelector('input[name="menu"]:checked'), n = +f.personas.value, p = +m.getAttribute("data-precio");
      var fe = f.fecha.value ? (function (s) { var q = s.split("-"); return fechaTexto(new Date(+q[0], +q[1] - 1, +q[2])); })(f.fecha.value) : "por definir";
      var l = ["Hola, " + NOMBRE + ". Quisiera cotizar un evento.", "Tipo: " + f.tipo.value, "Fecha: " + fe, "Personas: " + n,
        "Menú: " + m.value + " ($" + p + " por persona, unos $" + n * p + " en total)"];
      if (f.nombre.value.trim()) l.push("A nombre de: " + f.nombre.value.trim());
      l.push("¿Me confirman disponibilidad?");
      return l.join("\n");
    }
    function pintar() {
      var m = f.querySelector('input[name="menu"]:checked'), n = +f.personas.value, p = +m.getAttribute("data-precio");
      outP.textContent = n; tot.textContent = "$" + (n * p); cuenta.textContent = n + " × $" + p;
      enviar.href = wa(mensaje());
    }
    f.addEventListener("input", function () { if (error) error.textContent = ""; pintar(); });
    f.addEventListener("change", pintar);
    enviar.addEventListener("click", function (ev) {
      var falta = !f.fecha.value ? "Elija la fecha del evento." : (!f.nombre.value.trim() ? "Escriba su nombre para la cotización." : "");
      if (falta) { ev.preventDefault(); error.textContent = falta; (!f.fecha.value ? f.fecha : f.nombre).focus(); return; }
      enviar.href = wa(mensaje());
    });
    pintar();
  }

  function initPausa() {
    document.addEventListener("visibilitychange", function () { document.body.classList.toggle("pausado", document.hidden); });
  }

  safe(initEstado, "estado");
  safe(initEntrada, "entrada");
  safe(initTelon, "telon");
  safe(initBarra, "barra");
  safe(initComandas, "comanda");
  safe(initPlatoDia, "plato-dia");
  safe(initPestanas, "pestanas");
  safe(initBalanza, "balanza");
  safe(initRotador, "rotador");
  safe(initGaleria, "galeria");
  safe(initEvento, "evento");
  safe(initPausa, "pausa");
})();
