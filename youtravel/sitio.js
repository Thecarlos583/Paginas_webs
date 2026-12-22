/* Agencias de viajes · JS común. Todo el contenido ya viene escrito en el HTML:
   esto solo arma mensajes de WhatsApp, filtra y mueve. Nada retiene el scroll. Cada parte va protegida. */
(function () {
  "use strict";
  function safe(fn, n) { try { fn(); } catch (err) { if (window.console) console.warn("[" + n + "]", err); } }
  // las páginas que arma el Worker de Novedades (/novedades/<slug>) marcan la raíz del sitio: data-raiz="/"
  var RAIZ = document.documentElement.getAttribute("data-raiz") || "";
  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  var D = {};
  try { D = JSON.parse(($("#datos-agencia") || {}).textContent || "{}"); } catch (e) { D = {}; }
  var reducido = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  function paquete(id) { for (var i = 0; i < (D.paquetes || []).length; i++) if (D.paquetes[i].id === id) return D.paquetes[i]; return null; }
  function destinoNombre(id) { var x = (D.destinos || []).filter(function (d) { return d.id === id; })[0]; return x ? x.nombre : id; }
  function destinoId(nombre) { var x = (D.destinos || []).filter(function (d) { return d.nombre === nombre || d.id === nombre; })[0]; return x ? x.id : ""; }
  function waUrl(t) { return "https://wa.me/" + D.wa + "?text=" + encodeURIComponent(t).replace(/'/g, "%27"); }
  function abrirWa(t) { var u = waUrl(t); var w = window.open(u, "_blank"); if (w) { try { w.opener = null; } catch (e) {} } else { location.href = u; } }
  function dinero(n) { return (D.moneda || "US$") + " " + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, "."); }
  function hoyISO() { var d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); }
  function fecha(iso) { if (!iso) return null; var p = iso.split("-"); return new Date(+p[0], +p[1] - 1, +(p[2] || 1)); }
  function mas(d, n) { var x = new Date(d.getTime()); x.setDate(x.getDate() + n); return x; }
  function diaMes(d, conAnio) { return d.getDate() + " de " + MESES[d.getMonth()] + (conAnio ? " de " + d.getFullYear() : ""); }
  function rango(a, b) {
    var este = new Date().getFullYear();
    if (a.getFullYear() !== b.getFullYear()) return "del " + diaMes(a, true) + " al " + diaMes(b, true);
    var anio = a.getFullYear() !== este;
    if (a.getMonth() === b.getMonth()) return "del " + a.getDate() + " al " + diaMes(b, anio);
    return "del " + diaMes(a, false) + " al " + diaMes(b, anio);
  }
  function unDia(d) { return "el " + diaMes(d, d.getFullYear() !== new Date().getFullYear()); }
  function personas(ad, ni) {
    var t = ad + (ad === 1 ? " adulto" : " adultos");
    if (ni > 0) t += " y " + ni + (ni === 1 ? " niño" : " niños");
    return t;
  }

  /* ---------- listas de meses (los próximos 12) ---------- */
  function initMeses() {
    $$("select[data-meses]").forEach(function (sel) {
      if (sel.options.length > 1) return;
      var d = new Date(); d.setDate(1);
      for (var i = 0; i < 12; i++) {
        var o = document.createElement("option"), m = d.getMonth() + 1;
        o.value = d.getFullYear() + "-" + (m < 10 ? "0" + m : m);
        o.textContent = MESES[d.getMonth()].charAt(0).toUpperCase() + MESES[d.getMonth()].substring(1) + " " + d.getFullYear();
        sel.appendChild(o); d.setMonth(d.getMonth() + 1);
      }
    });
  }

  /* ---------- menú del teléfono ---------- */
  function initMenu() {
    var mas = $("[data-mas]");
    if (mas) {
      document.addEventListener("click", function (ev) { if (mas.open && !mas.contains(ev.target)) mas.open = false; });
      document.addEventListener("keydown", function (ev) { if (ev.key === "Escape" && mas.open) { mas.open = false; $("summary", mas).focus(); } });
    }
    var m = $("#menu-movil"), b = $("[data-menu]"); if (!m || !b) return;
    function abrir() { m.hidden = false; document.documentElement.classList.add("menu-abierto", "hoja-abierta"); b.setAttribute("aria-expanded", "true"); var c = $("[data-menu-cerrar]", m); if (c) c.focus(); }
    function cerrar() { m.hidden = true; document.documentElement.classList.remove("menu-abierto", "hoja-abierta"); b.setAttribute("aria-expanded", "false"); b.focus(); }
    b.addEventListener("click", abrir);
    $$("[data-menu-cerrar]", m).forEach(function (x) { x.addEventListener("click", cerrar); });
    document.addEventListener("keydown", function (ev) { if (ev.key === "Escape" && !m.hidden) cerrar(); });
  }

  /* ---------- cotizadores ---------- */
  function initCotizador(f) {
    var hoy = hoyISO();
    $$("[data-fecha]", f).forEach(function (i) { i.min = hoy; });
    $$("[data-mes]", f).forEach(function (i) { i.min = hoy.slice(0, 7); });
    function val(n) { var el = f.elements[n]; if (!el) return ""; if (el.length && !el.tagName) { for (var i = 0; i < el.length; i++) if (el[i].checked) return el[i].value; return ""; } return (el.value || "").trim(); }
    function servicio() { return val("servicio") || "paquete"; }
    function mostrar() {
      var s = servicio();
      $$("[data-para]", f).forEach(function (b) { b.hidden = b.getAttribute("data-para") !== s; });
      var pe = $("[data-personas]", f); if (pe) pe.hidden = s === "grupo";
      estimar(); limpiarAviso();
    }
    function num(n) { var x = parseInt(val(n), 10); return isNaN(x) ? 0 : x; }
    function estimar() {
      var box = $("[data-estimado]", f); if (!box) return;
      var p = paquete(val("paquete"));
      if (servicio() !== "paquete" || !p || !D.precios) { box.hidden = true; return; }
      var gente = Math.max(1, num("adultos") + num("ninos"));
      $("[data-est-monto]", box).textContent = dinero(p.precio * gente) + (gente > 1 ? " para " + gente : " para 1 persona");
      box.hidden = false;
    }
    function limpiarAviso() { var a = $("[data-aviso]", f); if (a) a.textContent = ""; $$(".campo.error", f).forEach(function (c) { c.classList.remove("error"); }); }
    function falta(nombre, texto) {
      var el = f.elements[nombre], a = $("[data-aviso]", f);
      if (a) a.textContent = texto;
      if (el && el.closest) { var c = el.closest(".campo"); if (c) c.classList.add("error"); try { el.focus({ preventScroll: false }); } catch (e) { el.focus(); } }
      return null;
    }
    /* steppers */
    $$("[data-stepper]", f).forEach(function (s) {
      var inp = $("input", s), min = +inp.min || 0, max = +inp.max || 60;
      function poner(v) { inp.value = Math.max(min, Math.min(max, v)); inp.dispatchEvent(new Event("input", { bubbles: true })); }
      $("[data-menos]", s).addEventListener("click", function () { poner((+inp.value || 0) - 1); });
      $("[data-mas]", s).addEventListener("click", function () { poner((+inp.value || 0) + 1); });
      inp.addEventListener("change", function () { poner(+inp.value || min); });
    });
    /* fechas encadenadas */
    function cadena(a, b) {
      var A = f.elements[a], B = f.elements[b]; if (!A || !B) return;
      B.min = A.value || hoy;
      A.addEventListener("change", function () { B.min = A.value || hoy; if (B.value && A.value && B.value < A.value) { B.value = ""; pintarFecha(B); } });
      B.addEventListener("change", function () {
        if (!(B.value && A.value && B.value < A.value)) return;
        B.value = ""; pintarFecha(B);
        setTimeout(function () { // después de mostrar(), que limpia el aviso; sin foco para no reabrir el calendario
          var av = $("[data-aviso]", f); if (av) av.textContent = b === "b_vuelta" ? "El regreso no puede ser antes de la ida." : "La salida no puede ser antes de la entrada.";
          var c = B.closest(".campo"); if (c) c.classList.add("error");
        }, 0);
      });
    }
    initFechas(f);
    cadena("b_ida", "b_vuelta"); cadena("h_entrada", "h_salida");
    initTipoViaje(f, function () { estimar(); limpiarAviso(); });
    f.addEventListener("change", mostrar);
    f.addEventListener("input", function () { estimar(); });
    f.addEventListener("submit", function (ev) {
      ev.preventDefault(); limpiarAviso();
      var m = mensaje(); if (m) abrirWa(m);
    });
    function cola(t) { var n = val("nota"); return t + (n ? "\n\nAlgo más: " + n : ""); }
    function mensaje() {
      var s = servicio(), S = D.saludo || "Hola", ad = num("adultos"), ni = num("ninos"), gente = personas(ad, ni), hoyD = fecha(hoy);
      if (s !== "grupo" && ad < 1) return falta("adultos", "Indica al menos un adulto.");
      if (s === "paquete") {
        var p = paquete(val("paquete"));
        if (!p) return falta("paquete", "Elige el paquete que quieres cotizar.");
        if (!val("p_salida")) return falta("p_salida", "Elige la fecha de salida, aunque sea aproximada.");
        var a = fecha(val("p_salida")); if (a < hoyD) return falta("p_salida", "Esa fecha ya pasó. Elige una fecha próxima.");
        var pos = val("posada");
        return cola(S + ", quiero cotizar un paquete: " + p.nombre + ", " + rango(a, mas(a, p.noches)) + ", " + gente + "." + (pos ? " " + pos : ""));
      }
      if (s === "boletos") {
        var o = val("b_origen"), de = val("b_destino"), tipo = val("b_tipo") || "ida y vuelta";
        if (!o) return falta("b_origen", "Escribe desde dónde sales.");
        if (!de) return falta("b_destino", "Escribe a dónde quieres volar.");
        if (!val("b_ida")) return falta("b_ida", "Elige la fecha de ida.");
        var ida = fecha(val("b_ida")); if (ida < hoyD) return falta("b_ida", "Esa fecha ya pasó. Elige una fecha próxima.");
        if (tipo === "solo ida") return cola(S + ", quiero cotizar boletos aéreos: de " + o + " a " + de + ", solo ida, " + unDia(ida) + ", " + gente + ".");
        if (!val("b_vuelta")) return falta("b_vuelta", "Elige la fecha de regreso, o marca solo ida.");
        var vu = fecha(val("b_vuelta")); if (vu < ida) return falta("b_vuelta", "El regreso no puede ser antes de la ida.");
        return cola(S + ", quiero cotizar boletos aéreos: de " + o + " a " + de + ", ida y vuelta, " + rango(ida, vu) + ", " + gente + ".");
      }
      if (s === "hotel") {
        var hd = val("h_destino");
        if (!hd) return falta("h_destino", "Escribe la ciudad o la playa donde quieres el hotel.");
        if (!val("h_entrada")) return falta("h_entrada", "Elige la fecha de entrada.");
        if (!val("h_salida")) return falta("h_salida", "Elige la fecha de salida.");
        var en = fecha(val("h_entrada")), sa = fecha(val("h_salida"));
        if (en < hoyD) return falta("h_entrada", "Esa fecha ya pasó. Elige una fecha próxima.");
        if (sa <= en) return falta("h_salida", "La salida debe ser después de la entrada.");
        var noches = Math.round((sa - en) / 864e5);
        return cola(S + ", quiero cotizar hotel en " + hd + ": " + rango(en, sa) + " (" + noches + (noches === 1 ? " noche" : " noches") + "), " + gente + ".");
      }
      if (s === "traslado") {
        if (!val("t_desde")) return falta("t_desde", "Escribe desde dónde te buscamos.");
        if (!val("t_hasta")) return falta("t_hasta", "Escribe a dónde te llevamos.");
        if (!val("t_fecha")) return falta("t_fecha", "Elige la fecha del traslado.");
        var tf = fecha(val("t_fecha")); if (tf < hoyD) return falta("t_fecha", "Esa fecha ya pasó. Elige una fecha próxima.");
        return cola(S + ", quiero cotizar un traslado: desde " + val("t_desde") + " hasta " + val("t_hasta") + ", " + unDia(tf) + ", " + gente + ".");
      }
      if (s === "grupo") {
        var gd = val("g_destino"), gp = num("g_personas"), gm = val("g_mes"), gt = (val("g_tipo") || "grupo").toLowerCase();
        if (!gd) return falta("g_destino", "Escribe a dónde quiere ir el grupo.");
        if (gp < 6) return falta("g_personas", "Los viajes de grupo son desde 6 personas.");
        var cuando = "fecha por definir";
        if (gm) { var md = fecha(gm + "-01"); cuando = "en " + MESES[md.getMonth()] + " de " + md.getFullYear(); }
        return cola(S + ", quiero cotizar un viaje de grupo (" + gt + "): " + gd + ", " + cuando + ", " + gp + " personas.");
      }
      return null;
    }
    f._preparar = function (o) {
      o = o || {};
      if (o.servicio && f.elements.servicio && f.elements.servicio.length) {
        $$('input[name="servicio"]', f).forEach(function (r) { r.checked = r.value === o.servicio; });
      }
      if (o.paquete && f.elements.paquete && f.elements.paquete.tagName === "SELECT") f.elements.paquete.value = o.paquete;
      if (o.destinoNombre) ["b_destino", "h_destino", "g_destino"].forEach(function (n) { if (f.elements[n]) f.elements[n].value = o.destinoNombre; });
      if (o.personas && f.elements.adultos) f.elements.adultos.value = Math.max(1, Math.min(60, o.personas));
      if (o.personas && f.elements.g_personas && o.personas >= 6) f.elements.g_personas.value = o.personas;
      if (o.tipoGrupo && f.elements.g_tipo) f.elements.g_tipo.value = o.tipoGrupo;
      mostrar();
    };
    mostrar();
  }
  function initCotizadores() { $$("form[data-cot]").forEach(initCotizador); }

  /* Ida y vuelta / Solo ida: la barrita, el mismo componente en la hoja, cotizar.html y Servicios.
     Con "Solo ida" la tarjeta de Regreso queda atenuada y desactivada (sin borrarla del diseño).
     Se arma una sola vez por formulario (la hoja se reabre sin sumar escuchadores). */
  function initTipoViaje(f, alCambiar) {
    var g = $("[data-tipo-viaje]", f); if (!g || g._listo) return; g._listo = true;
    var inp = $('input[name="b_tipo"]', g), ops = $$('[role="radio"]', g);
    var caja = $("[data-vuelta]", f), vuelta = f.elements.b_vuelta;
    function poner(valor, foco) {
      inp.value = valor;
      ops.forEach(function (b) {
        var on = b.getAttribute("data-valor") === valor;
        b.setAttribute("aria-checked", on ? "true" : "false"); b.tabIndex = on ? 0 : -1;
        if (on && foco) b.focus();
      });
      var solo = valor === "solo ida";
      if (caja) { caja.classList.toggle("apagada", solo); caja.classList.remove("error"); caja.setAttribute("aria-disabled", solo ? "true" : "false"); }
      if (vuelta) { vuelta.disabled = solo; vuelta.required = !solo; pintarFecha(vuelta); }
      if (alCambiar) alCambiar();
    }
    ops.forEach(function (b, i) {
      b.addEventListener("click", function () { poner(b.getAttribute("data-valor")); });
      b.addEventListener("keydown", function (ev) {
        var n = null, k = ev.key;
        if (k === "ArrowRight" || k === "ArrowDown") n = ops[(i + 1) % ops.length];
        if (k === "ArrowLeft" || k === "ArrowUp") n = ops[(i - 1 + ops.length) % ops.length];
        if (n) { ev.preventDefault(); poner(n.getAttribute("data-valor"), true); }
      });
    });
    f._tipoViaje = poner;
    f.addEventListener("reset", function () { setTimeout(function () { poner("ida y vuelta"); }, 0); });
    poner(inp.value || "ida y vuelta");
  }

  /* Tarjetas de fecha: el input[type=date] es transparente; este texto es lo que se ve ("8 dic 2026"). */
  var MES_CORTO = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
  /* Selector de posada: marca la elegida, la pasa al cotizador de la ficha y lleva hasta él. */
  function initPosadas() {
    var caja = $("[data-posadas]"), f = $("#cotizar-paquete form[data-cot]");
    if (!caja || !f || !f.elements.posada) return;
    var ver = $("[data-posada-ver]", f), ops = $$("[data-pos]", caja);
    function ir() {
      var r = f.getBoundingClientRect();
      if (r.top > innerHeight * 0.5 || r.bottom < 160) $("#cotizar-paquete").scrollIntoView({ behavior: reducido ? "auto" : "smooth", block: "start" });
    }
    ops.forEach(function (b) {
      b.addEventListener("click", function () {
        ops.forEach(function (o) { o.setAttribute("aria-pressed", o === b ? "true" : "false"); });
        f.elements.posada.value = b.getAttribute("data-pos-wa");
        var aparte = b.hasAttribute("data-sin-incluye"), inc = $("[data-inc-paquete]"), av = $("[data-inc-aparte]");
        if (inc && av) { inc.hidden = aparte; av.hidden = !aparte; }
        $("span", ver).textContent = b.getAttribute("data-pos-ver"); ver.hidden = false;
        var det = null;
        $$("[data-pos-det]", caja).forEach(function (x) { x.hidden = x.getAttribute("data-pos-det") !== b.getAttribute("data-pos"); if (!x.hidden) det = x; });
        if (!det) ir();
        else det.scrollIntoView({ behavior: reducido ? "auto" : "smooth", block: "nearest" });
      });
    });
  }

  function pintarFecha(i) {
    var c = i.closest(".fecha"), t = c && $("[data-fecha-txt]", c); if (!t) return;
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(i.value || "");
    if (i.disabled) { t.textContent = "Sin regreso"; t.classList.add("vacia"); return; }
    t.textContent = m ? (+m[3]) + " " + MES_CORTO[+m[2] - 1] + " " + m[1] : "Elegir fecha";
    t.classList.toggle("vacia", !m);
  }
  function initFechas(f) {
    var fino = window.matchMedia && matchMedia("(pointer: fine)").matches;
    $$("[data-fecha]", f).forEach(function (i) {
      if (i._fechaLista) return; i._fechaLista = true;
      i.addEventListener("input", function () { pintarFecha(i); });
      i.addEventListener("change", function () { pintarFecha(i); });
      // con mouse, el clic sobre el input invisible abre el calendario (en el teléfono lo abre el toque solo)
      if (fino) i.addEventListener("click", function () { if (i.showPicker && !i.disabled) { try { i.showPicker(); } catch (e) {} } });
      pintarFecha(i);
    });
    f.addEventListener("reset", function () { setTimeout(function () { $$("[data-fecha]", f).forEach(pintarFecha); }, 0); });
    window.addEventListener("pageshow", function () { $$("[data-fecha]", f).forEach(pintarFecha); });
  }

  /* «Arma tu ruta» (paquetes a la medida): cuenta los destinos marcados, activa el botón y arma el WhatsApp.
     "Hola YouTravel, quiero cotizar un viaje a la medida por China: Pekín, Shanghái y Xi'an. Somos 2 personas,
     aproximadamente 12 días, saliendo en marzo de 2027." Lo que quede vacío no sale en el mensaje. */
  function initRuta() {
    $$("form[data-ruta]").forEach(function (f) {
      var cajas = $$('input[name="ruta"]', f), btn = $("[data-ruta-btn]", f), cont = $("[data-ruta-cont]", f), hoy = hoyISO();
      $$("[data-fecha]", f).forEach(function (i) { i.min = hoy; });
      initFechas(f);
      function elegidos() { return cajas.filter(function (c) { return c.checked; }).map(function (c) { return c.value; }); }
      function lista(a) { return a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " y " + a[a.length - 1]; }
      function entero(x) { var n = parseInt(x, 10); return n > 0 ? n : 0; }
      function pintar() {
        var n = elegidos().length;
        if (!cont) return;
        cont.textContent = n === 0 ? "Marca al menos un destino" : n === 1 ? "1 destino elegido" : n + " destinos elegidos";
        cont.classList.toggle("vacio", n === 0);
        btn.disabled = n === 0;
      }
      function mensaje() {
        var el = elegidos(), t = f.getAttribute("data-inicio") + (el.length ? ": " + lista(el) : "") + ".", partes = [];
        var pe = entero(f.elements.r_personas.value), di = entero(f.elements.r_dias.value), sa = fecha(f.elements.r_salida.value);
        if (pe) partes.push(pe === 1 ? "es para 1 persona" : "somos " + pe + " personas");
        if (di) partes.push("aproximadamente " + di + (di === 1 ? " día" : " días"));
        if (sa) partes.push("saliendo " + (f.hasAttribute("data-fecha-dia") ? "el " + sa.getDate() + " de " : "en ") + MESES[sa.getMonth()] + " de " + sa.getFullYear());
        var al = f.querySelector('input[name="r_aloja"]:checked');
        if (partes.length) { var x = partes.join(", "); t += " " + x.charAt(0).toUpperCase() + x.slice(1) + "."; }
        if (al) t += " Alojamiento: " + al.value.replace("Hotel", "hotel").replace("Apartamento", "apartamento").replace("Aún", "aún") + ".";
        return t;
      }
      f._mensajeRuta = mensaje;
      cajas.forEach(function (c) { c.addEventListener("change", pintar); });
      f.addEventListener("submit", function (ev) { ev.preventDefault(); if (!cajas.length || elegidos().length) abrirWa(mensaje()); });
      window.addEventListener("pageshow", pintar);
      pintar();
    });
  }

  /* opciones a partir de un botón o de la URL */
  function opciones(desde) {
    var o = {};
    var get = desde.get ? function (k) { return desde.get(k); } : function (k) { return desde.getAttribute("data-" + k); };
    var s = get("servicio"), d = get("destino"), p = get("paquete"), n = get("personas");
    if (s) o.servicio = s;
    if (p) { o.paquete = p; o.servicio = o.servicio || "paquete"; }
    if (d) {
      var id = destinoId(d) || d; o.destinoNombre = destinoNombre(id);
      if (!p && (!s || s === "paquete")) {
        var px = (D.paquetes || []).filter(function (x) { return x.destino === id; })[0];
        if (px) { o.servicio = "paquete"; o.paquete = px.id; } else { o.servicio = o.servicio || "boletos"; }
      }
    }
    if (n) o.personas = parseInt(n, 10) || 0;
    return o;
  }

  /* ---------- hoja del cotizador ---------- */
  function initHoja() {
    var dlg = $("[data-hoja]");
    $$("[data-cotizar]").forEach(function (b) {
      b.addEventListener("click", function (ev) {
        if (!dlg || typeof dlg.showModal !== "function") return; // sigue el enlace a cotizar.html
        ev.preventDefault();
        var f = $("form[data-cot]", dlg); if (f && f._preparar) f._preparar(opciones(b));
        dlg.showModal(); document.documentElement.classList.add("hoja-abierta");
        var m = $("#menu-movil"); if (m && !m.hidden) { m.hidden = true; document.documentElement.classList.remove("menu-abierto"); }
      });
    });
    if (!dlg) return;
    function cerrar() { dlg.close(); }
    $$("[data-hoja-cerrar]", dlg).forEach(function (x) { x.addEventListener("click", cerrar); });
    dlg.addEventListener("click", function (ev) { if (ev.target === dlg) cerrar(); });
    dlg.addEventListener("close", function () { document.documentElement.classList.remove("hoja-abierta"); });
  }
  function initCotizarURL() {
    if (!document.body.classList.contains("p-cotizar")) return;
    var q = new URLSearchParams(location.search), f = $(".cot-pagina form[data-cot]");
    if (f && f._preparar && (q.get("servicio") || q.get("destino") || q.get("paquete") || q.get("personas"))) f._preparar(opciones(q));
  }
  function initGrupos() {
    var f = $("#form-grupo form[data-cot]"); if (!f) return;
    $$("[data-tipo-grupo]").forEach(function (a) {
      a.addEventListener("click", function () { if (f._preparar) f._preparar({ tipoGrupo: a.getAttribute("data-tipo-grupo") }); });
    });
  }

  /* ---------- buscador rápido ---------- */
  function initBuscador() {
    var f = $("[data-buscador]"); if (!f) return;
    f.addEventListener("submit", function (ev) {
      var amb = f.elements.ambito.value, de = f.elements.destino.value, pe = f.elements.personas.value;
      ev.preventDefault();
      var q = new URLSearchParams();
      if (amb === "boletos") { q.set("servicio", "boletos"); if (de) q.set("destino", de); if (pe) q.set("personas", pe); location.href = RAIZ + "cotizar.html?" + q.toString(); return; }
      if (amb) q.set("ambito", amb); if (de) q.set("destino", de); if (pe && +pe > 1) q.set("personas", pe);
      location.href = RAIZ + "paquetes.html" + (q.toString() ? "?" + q.toString() : "");
    });
  }

  /* ---------- filtros del catálogo ---------- */
  function initFiltros() {
    var f = $("[data-filtros]"), lista = $("[data-lista]"); if (!f || !lista) return;
    var tarj = $$(".tp", lista), vacio = $("[data-vacio]"), velo = null, btnAbrir = $("[data-filtros-abrir]");
    var q = new URLSearchParams(location.search);
    ["ambito", "duracion"].forEach(function (k) { var v = q.get(k) || ""; $$('input[name="' + k + '"]', f).forEach(function (r) { r.checked = r.value === v; }); });
    if (q.get("destino")) f.elements.destino.value = q.get("destino");
    if (q.get("personas")) f.elements.personas.value = Math.min(10, parseInt(q.get("personas"), 10) || 0) || "";
    /* destinos como filtros arriba de la lista (y la dirección vieja destinos.html#canaima) */
    var lug = $("[data-lugares]"), infos = $$("[data-dst-info]");
    var h = (location.hash || "").replace(/^#(destino-)?/, "");
    if (h && /^[a-z0-9-]+$/.test(h) && !q.get("destino")) {
      var op = $$("option", f.elements.destino).filter(function (o) { return o.value === h; })[0];
      if (op) f.elements.destino.value = h;
    }
    function v(n) { var el = f.elements[n]; if (el.length && !el.tagName) { for (var i = 0; i < el.length; i++) if (el[i].checked) return el[i].value; return ""; } return el.value; }
    function marcarLugar(amb, de) {
      if (lug) {
        var clave = de ? "d:" + de : (amb ? "a:" + amb : "");
        $$("[data-lugar]", lug).forEach(function (a) { if (a.getAttribute("data-lugar") === clave) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
      }
      infos.forEach(function (x) { x.hidden = x.getAttribute("data-dst-info") !== de; });
      if (ciu) $$("[data-ciudad]", ciu).forEach(function (a) { if (de && a.getAttribute("data-ciudad") === de) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
    }
    /* Principales destinos: tocar una ciudad aplica su filtro y lleva la vista al resultado (un solo desplazamiento, pedido por el toque) */
    var ciu = $("[data-ciudades]");
    if (ciu) {
      ciu.addEventListener("click", function (ev) {
        var a = ev.target.closest ? ev.target.closest("[data-ciudad]") : null; if (!a) return;
        var de = a.getAttribute("data-ciudad");
        if (!$$("option", f.elements.destino).some(function (o) { return o.value === de; })) return; // sin filtro: que siga el enlace
        ev.preventDefault();
        $$('input[name="ambito"]', f).forEach(function (r) { r.checked = r.value === ""; });
        f.elements.destino.value = de;
        aplicar(true);
        var meta = $$("[data-dst-info]").filter(function (x) { return !x.hidden; })[0] || $(".cat-barra");
        if (meta && meta.scrollIntoView) meta.scrollIntoView({ behavior: reducido ? "auto" : "smooth", block: "start" });
      });
    }
    if (lug) {
      lug.addEventListener("click", function (ev) {
        var a = ev.target.closest ? ev.target.closest("[data-lugar]") : null; if (!a) return;
        ev.preventDefault();
        var c = a.getAttribute("data-lugar"), amb = c.indexOf("a:") === 0 ? c.slice(2) : "", de = c.indexOf("d:") === 0 ? c.slice(2) : "";
        $$('input[name="ambito"]', f).forEach(function (r) { r.checked = r.value === amb; });
        f.elements.destino.value = de;
        aplicar(true);
      });
    }
    function aplicar(guardar) {
      var amb = v("ambito"), de = v("destino"), du = v("duracion"), pe = parseInt(v("personas"), 10) || 0, n = 0, nx = 0, nc = 0;
      marcarLugar(amb, de);
      tarj.forEach(function (t) {
        var dias = +t.getAttribute("data-dias"), ok = true;
        if (amb && t.getAttribute("data-ambito") !== amb) ok = false;
        if (de && (" " + t.getAttribute("data-destino") + " ").indexOf(" " + de + " ") < 0) ok = false;
        if (t.hasAttribute("data-solo-destino") && t.getAttribute("data-destino") !== de) ok = false; // Viaje a la medida de una ciudad: solo con su filtro
        if (du && t.hasAttribute("data-medida")) ok = false; // a la medida: no tiene duración fija
        if (du === "corta" && dias > 4) ok = false;
        if (du === "media" && (dias < 5 || dias > 7)) ok = false;
        if (du === "larga" && dias < 8) ok = false;
        if (pe && +t.getAttribute("data-personas") < pe) ok = false;
        t.classList.toggle("oculto", !ok);
        if (ok) { n++; if (t.getAttribute("data-tipo") === "excursion") nx++; if (t.getAttribute("data-tipo") === "ciudad") nc++; }
      });
      $$("[data-contador]").forEach(function (c) { c.textContent = n; });
      $$("[data-contador-btn]").forEach(function (c) { c.textContent = n; });
      /* paquetes, excursiones, viaje a la medida u opciones (si se ven cosas distintas) */
      var palabra = nx + nc === 0 ? (n === 1 ? "paquete" : "paquetes")
        : nx === n ? (n === 1 ? "excursión" : "excursiones")
        : nc === n ? (n === 1 ? "viaje a la medida" : "viajes a la medida") : "opciones";
      $$("[data-contador-txt]").forEach(function (c) { c.textContent = palabra; });
      if (vacio) vacio.hidden = n > 0;
      var activos = [amb, de, du, pe ? "x" : ""].filter(Boolean).length, nb = $("[data-filtros-n]");
      if (nb) { nb.textContent = activos; nb.hidden = !activos; }
      if (guardar) {
        var u = new URLSearchParams(location.search);
        [["ambito", amb], ["destino", de], ["duracion", du], ["personas", pe || ""]].forEach(function (x) { if (x[1]) u.set(x[0], x[1]); else u.delete(x[0]); });
        u.delete("fecha");
        history.replaceState(null, "", location.pathname + (u.toString() ? "?" + u.toString() : ""));
      }
    }
    f.addEventListener("change", function () { aplicar(true); });
    f.addEventListener("reset", function () { setTimeout(function () { aplicar(true); }, 0); });
    $$("[data-limpiar]").forEach(function (b) { if (b.type !== "reset") b.addEventListener("click", function () { f.reset(); }); });
    function abrir() { f.classList.add("abierto"); velo = document.createElement("div"); velo.className = "velo-filtros"; velo.addEventListener("click", cerrar); document.body.appendChild(velo); document.documentElement.classList.add("hoja-abierta"); if (btnAbrir) btnAbrir.setAttribute("aria-expanded", "true"); }
    function cerrar() { f.classList.remove("abierto"); if (velo) velo.remove(); velo = null; document.documentElement.classList.remove("hoja-abierta"); if (btnAbrir) { btnAbrir.setAttribute("aria-expanded", "false"); } }
    if (btnAbrir) btnAbrir.addEventListener("click", abrir);
    $$("[data-filtros-cerrar]", f).forEach(function (b) { b.addEventListener("click", cerrar); });
    document.addEventListener("keydown", function (ev) { if (ev.key === "Escape" && f.classList.contains("abierto")) cerrar(); });
    aplicar(!!h);
    /* el filtro elegido queda a la vista dentro de la fila (sin mover la página) */
    var act = lug && $('[aria-current="true"]', lug);
    if (act && lug.scrollWidth > lug.clientWidth) lug.scrollLeft = act.offsetLeft - (lug.clientWidth - act.offsetWidth) / 2;
  }

    /* ---------- visor de fotos ---------- */
  function initVisor() {
    var v = $("[data-visor]"), botones = $$("[data-visor-abrir]"); if (!v || !botones.length) return;
    var caja = $("[data-visor-foto]", v), grupo = [], i = 0, ultimo = null;
    function url(b) { return (b.getAttribute("data-foto") || "").replace("{w}", innerWidth > 1000 ? "1280" : "960"); }
    function mostrar() {
      var b = grupo[i]; caja.innerHTML = "";
      var im = document.createElement("img"); im.src = url(b); im.alt = b.getAttribute("data-alt") || ""; caja.appendChild(im);
      $("[data-visor-tit]", v).textContent = b.getAttribute("data-tit") || "";
      $("[data-visor-num]", v).textContent = (i + 1) + " / " + grupo.length;
    }
    function abrir(b) {
      var g = b.getAttribute("data-grupo");
      grupo = botones.filter(function (x) { return x.getAttribute("data-grupo") === g && !(x.closest(".oculto")); });
      i = Math.max(0, grupo.indexOf(b)); ultimo = b; v.hidden = false; document.documentElement.classList.add("hoja-abierta"); mostrar();
      $("[data-visor-cerrar]", v).focus();
    }
    function cerrar() { v.hidden = true; caja.innerHTML = ""; document.documentElement.classList.remove("hoja-abierta"); if (ultimo) ultimo.focus(); }
    function paso(n) { i = (i + n + grupo.length) % grupo.length; mostrar(); }
    botones.forEach(function (b) { b.addEventListener("click", function () { abrir(b); }); });
    $("[data-visor-cerrar]", v).addEventListener("click", cerrar);
    $("[data-visor-ant]", v).addEventListener("click", function () { paso(-1); });
    $("[data-visor-sig]", v).addEventListener("click", function () { paso(1); });
    caja.addEventListener("click", function (ev) { if (ev.target === caja) cerrar(); });
    document.addEventListener("keydown", function (ev) {
      if (v.hidden) return;
      if (ev.key === "Escape") cerrar(); if (ev.key === "ArrowLeft") paso(-1); if (ev.key === "ArrowRight") paso(1);
    });
    var x0 = null;
    caja.addEventListener("touchstart", function (ev) { x0 = ev.touches[0].clientX; }, { passive: true });
    caja.addEventListener("touchend", function (ev) { if (x0 === null) return; var dx = ev.changedTouches[0].clientX - x0; if (Math.abs(dx) > 45) paso(dx < 0 ? 1 : -1); x0 = null; });
  }

    /* ---------- destinos: cinta que avanza sola y despacio, sin fin (nunca retiene el scroll) ---------- */
  /* ---------- franja de destinos del Inicio ----------
     Pasa sola a velocidad constante y no se frena con el mouse. Con mouse, el lugar y el país salen al pasar
     por encima (CSS). Con el dedo: el primer toque los muestra unos segundos y el segundo abre el paquete.
     Con el teclado se detiene mientras el foco está dentro, para poder leer. Con "reducir movimiento" no se mueve. */
  function initRiel() {
    var sec = $("[data-riel]"); if (!sec) return;
    var pista = $("[data-riel-pista]", sec); if (!pista) return;
    var tipo = "mouse", reloj = 0;
    pista.addEventListener("pointerdown", function (ev) { tipo = ev.pointerType || "mouse"; });
    pista.addEventListener("click", function (ev) {
      var a = ev.target.closest ? ev.target.closest(".riel-tarjeta") : null; if (!a) return;
      if (tipo !== "touch" || a.classList.contains("ver")) return; // mouse o segundo toque: abre el paquete
      ev.preventDefault();
      $$(".riel-tarjeta.ver", pista).forEach(function (x) { x.classList.remove("ver"); });
      a.classList.add("ver");
      clearTimeout(reloj); reloj = setTimeout(function () { a.classList.remove("ver"); }, 3500);
    });
    var originales = [].slice.call(pista.children);
    if (reducido || originales.length < 2) return;
    /* copias decorativas para que la franja no se acabe nunca */
    function copiar() {
      originales.forEach(function (li) {
        var c = li.cloneNode(true); c.setAttribute("aria-hidden", "true"); c.classList.add("riel-copia");
        [].forEach.call(c.querySelectorAll("a"), function (a) { a.setAttribute("tabindex", "-1"); });
        [].forEach.call(c.querySelectorAll("img"), function (im) { im.alt = ""; });
        pista.appendChild(c);
      });
    }
    copiar();
    var ancho = 0, x = 0, t0 = 0, visible = true, quieta = false;
    function medir() {
      var c = $(".riel-copia", pista); ancho = c ? c.offsetLeft - originales[0].offsetLeft : 0;
      var vueltas = 0;
      while (ancho && pista.scrollWidth < ancho + window.innerWidth + 40 && vueltas++ < 3) copiar();
    }
    medir();
    window.addEventListener("resize", function () { medir(); });
    if ("IntersectionObserver" in window) {
      /* se guarda en sec: Safari descarta un observador sin referencia y la franja se quedaría quieta */
      sec._obs = new IntersectionObserver(function (es) { visible = es[es.length - 1].isIntersecting; }, { rootMargin: "100px 0px" });
      sec._obs.observe(sec);
    }
    /* teclado: quieta mientras el foco está dentro y la tarjeta enfocada a la vista */
    sec.addEventListener("focusin", function (ev) {
      var it = ev.target.closest ? ev.target.closest(".riel-item") : null; if (!it) return;
      /* solo el foco del teclado la detiene; el toque o el clic nunca la frenan */
      var tecla = false; try { tecla = ev.target.matches(":focus-visible"); } catch (e) { tecla = tipo !== "touch" && tipo !== "mouse"; }
      if (!tecla) return;
      quieta = true; sec.scrollLeft = 0;
      x = Math.max(0, it.offsetLeft - originales[0].offsetLeft); if (ancho && x >= ancho) x -= ancho;
      pista.style.transform = "translate3d(" + (-x) + "px,0,0)";
    });
    sec.addEventListener("focusout", function () { quieta = false; });
    function cuadro(t) {
      var dt = t0 ? Math.min(t - t0, 64) : 0; t0 = t;
      if (!ancho && visible) medir(); /* Safari a veces aún no tiene medidas al arrancar */
      if (ancho && visible && !quieta && !document.hidden) {
        var vel = window.innerWidth >= 900 ? 40 : 30; /* px por segundo */
        x += vel * dt / 1000; if (x >= ancho) x -= ancho;
        pista.style.transform = "translate3d(" + (-x).toFixed(2) + "px,0,0)";
      }
      requestAnimationFrame(cuadro);
    }
    requestAnimationFrame(cuadro);
  }
  function initCarrusel() {
    var sec = $("[data-carrusel]"); if (!sec) return;
    var pista = $("[data-pista]", sec), ant = $("[data-carr-ant]", sec), sig = $("[data-carr-sig]", sec);
    var VEL = 24; /* px por segundo: despacio, para leer cada destino */
    var encima = false, visible = false, pausaHasta = 0, pos = 0, ultimo = -1, t0 = 0, ancho = 0;
    var originales = [].slice.call(pista.children);
    /* copia decorativa al final para que la cinta no se acabe; solo con movimiento */
    if (!reducido && originales.length > 1) {
      originales.forEach(function (li) {
        var c = li.cloneNode(true); c.setAttribute("aria-hidden", "true"); c.classList.add("des-copia");
        [].forEach.call(c.querySelectorAll("a, button"), function (a) { a.setAttribute("tabindex", "-1"); });
        pista.appendChild(c);
      });
      pista.classList.add("deriva");
    }
    function medir() { var c = $(".des-copia", pista); ancho = c ? c.offsetLeft - originales[0].offsetLeft : 0; }
    function paso() { var it = $(".des-item", pista); return it ? it.offsetWidth + (parseFloat(getComputedStyle(pista).columnGap) || 14) : 300; }
    function pausar(ms) { pausaHasta = Date.now() + (ms || 4000); }
    function ir(n) {
      pausar(5000);
      if (ancho) {
        if (n < 0 && pista.scrollLeft < paso()) pista.scrollLeft += ancho;
        pista.scrollBy({ left: n * paso(), behavior: "smooth" });
        return;
      }
      var max = pista.scrollWidth - pista.clientWidth - 4;
      if (n > 0 && pista.scrollLeft >= max) pista.scrollTo({ left: 0, behavior: reducido ? "auto" : "smooth" });
      else if (n < 0 && pista.scrollLeft <= 4) pista.scrollTo({ left: max + 4, behavior: reducido ? "auto" : "smooth" });
      else pista.scrollBy({ left: n * paso(), behavior: reducido ? "auto" : "smooth" });
    }
    function cuadro(t) {
      var dt = t0 ? Math.min(t - t0, 64) : 0; t0 = t;
      if (ancho && visible && !encima && !document.hidden && Date.now() > pausaHasta) {
        /* si la persona la movió, seguir desde donde la dejó */
        if (ultimo < 0 || Math.abs(pista.scrollLeft - ultimo) > 2) pos = pista.scrollLeft;
        pos += VEL * dt / 1000;
        if (pos >= ancho) pos -= ancho;
        pista.scrollLeft = pos; ultimo = pista.scrollLeft;
      } else ultimo = -1;
      requestAnimationFrame(cuadro);
    }
    /* se pausa mientras la tocan, la arrastran o usan las flechas, y sigue sola a los 4 segundos */
    ["pointerdown", "touchstart", "touchmove", "wheel", "keydown"].forEach(function (t) { pista.addEventListener(t, function () { pausar(); }, { passive: true }); });
    pista.addEventListener("focusin", function () { pausar(8000); });
    pista.addEventListener("mouseenter", function () { encima = true; });
    pista.addEventListener("mouseleave", function () { encima = false; pausar(1200); });
    if (ant) ant.addEventListener("click", function () { ir(-1); });
    if (sig) sig.addEventListener("click", function () { ir(1); });
    if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }, { threshold: 0.2 }).observe(pista);
    else visible = true;
    if (!reducido && originales.length > 1) {
      medir(); addEventListener("resize", medir); addEventListener("load", medir);
      requestAnimationFrame(cuadro);
    }
    /* arrastre con el mouse en la computadora */
    var x0 = null, s0 = 0, movio = false;
    pista.addEventListener("pointerdown", function (ev) { if (ev.pointerType !== "mouse") return; x0 = ev.clientX; s0 = pista.scrollLeft; movio = false; });
    addEventListener("pointermove", function (ev) { if (x0 === null) return; pausar(); var dx = ev.clientX - x0; if (Math.abs(dx) > 5) { movio = true; pista.classList.add("arrastrando"); pista.scrollLeft = s0 - dx; } });
    addEventListener("pointerup", function () { x0 = null; setTimeout(function () { pista.classList.remove("arrastrando"); }, 0); });
    pista.addEventListener("click", function (ev) { if (movio) { ev.preventDefault(); movio = false; } }, true);
  }

  /* ---------- avioncito de "Así de sencillo": recorre su ruta solo, una vez, al aparecer ---------- */
  function initAvion() {
    var sec = $("[data-ruta-avion]"); if (!sec) return;
    var caja = $(".como-ruta", sec), avion = $("[data-avion]", sec), p = reducido ? 1 : 0, hecho = false;
    function svgVisible() { return $$(".como-svg", sec).filter(function (s) { return getComputedStyle(s).display !== "none"; })[0]; }
    function poner() {
      var svg = svgVisible(); if (!svg) return;
      var path = $("[data-trazo]", svg), L = path.getTotalLength(), vb = svg.viewBox.baseVal;
      path.style.strokeDasharray = L + " " + L; path.style.strokeDashoffset = (L * (1 - p)).toFixed(1);
      var sx = svg.clientWidth / vb.width, sy = svg.clientHeight / vb.height;
      var a = path.getPointAtLength(L * p), b = path.getPointAtLength(Math.min(L, L * p + 2)), c = path.getPointAtLength(Math.max(0, L * p - 2));
      var ang = Math.atan2((b.y - c.y) * sy, (b.x - c.x) * sx) * 180 / Math.PI;
      var so = svg.getBoundingClientRect(), co = caja.getBoundingClientRect();
      avion.style.transform = "translate(" + (so.left - co.left + a.x * sx - 20).toFixed(1) + "px," + (so.top - co.top + a.y * sy - 20).toFixed(1) + "px) rotate(" + ang.toFixed(1) + "deg)";
    }
    function volar() {
      if (hecho) return; hecho = true;
      var t0 = null, dur = 900;
      function cuadro(t) { if (t0 === null) t0 = t; var k = Math.min(1, (t - t0) / dur); p = 1 - Math.pow(1 - k, 3); poner(); if (k < 1) requestAnimationFrame(cuadro); }
      requestAnimationFrame(cuadro);
    }
    addEventListener("resize", poner);
    poner();
    if (reducido || !("IntersectionObserver" in window)) { p = 1; poner(); return; }
    var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { volar(); io.disconnect(); } }, { threshold: 0.45 });
    io.observe(caja);
  }

  /* ---------- video de la portada: vertical en el teléfono, 16:9 en la computadora ---------- */
  function initVideo() {
    var v = $(".por-video"); if (!v) return;
    var c = navigator.connection || {};
    if (reducido || c.saveData || /2g/.test(c.effectiveType || "")) return;
    var tel = innerWidth < 900, src = v.getAttribute(tel ? "data-video-tel" : "data-video-pc") || v.getAttribute("data-video-pc") || "";
    if (!src) return;
    var pos = v.getAttribute(tel ? "data-poster-tel" : "data-poster-pc"); if (pos) v.poster = pos;
    v.src = src;
    v.addEventListener("canplay", function () { v.classList.add("lista"); var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); }, { once: true });
    if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); } else v.pause(); }); }).observe(v);
  }

  /* ---------- la maleta: el aro se llena ---------- */
  function initMaleta() {
    var m = $("[data-maleta]"); if (!m) return;
    var clave = "maleta-" + m.getAttribute("data-maleta"), items = $$("[data-mal-item]", m);
    var aro = $("[data-mal-aro]", m), cuenta = $("[data-mal-cuenta]", m), fin = $("[data-mal-fin]", m);
    var guardado = []; try { guardado = JSON.parse(localStorage.getItem(clave) || "[]"); } catch (e) {}
    items.forEach(function (i) { i.checked = guardado.indexOf(i.value) >= 0; });
    function pintar(guardar) {
      var marcados = items.filter(function (i) { return i.checked; }), pct = items.length ? marcados.length / items.length : 0;
      aro.style.strokeDashoffset = (100 - pct * 100).toFixed(1);
      cuenta.textContent = marcados.length + "/" + items.length;
      if (fin) fin.hidden = pct < 1;
      if (guardar) try { localStorage.setItem(clave, JSON.stringify(marcados.map(function (i) { return i.value; }))); } catch (e) {}
    }
    items.forEach(function (i) { i.addEventListener("change", function () { pintar(true); }); });
    pintar(false);
  }

  /* ---------- pestañas ---------- */
  function initTabs() {
    $$("[data-tabs]").forEach(function (t) {
      var tabs = $$('[role="tab"]', t);
      function elegir(tab, foco) {
        tabs.forEach(function (x) { var on = x === tab; x.setAttribute("aria-selected", on); x.tabIndex = on ? 0 : -1; document.getElementById(x.getAttribute("aria-controls")).hidden = !on; });
        if (foco) tab.focus();
      }
      tabs.forEach(function (tab, i) {
        tab.addEventListener("click", function () { elegir(tab); });
        tab.addEventListener("keydown", function (ev) {
          if (ev.key === "ArrowRight") { ev.preventDefault(); elegir(tabs[(i + 1) % tabs.length], true); }
          if (ev.key === "ArrowLeft") { ev.preventDefault(); elegir(tabs[(i - 1 + tabs.length) % tabs.length], true); }
        });
      });
    });
  }

  
  /* [novedades] */
  /* ---------- compartir un artículo de Novedades: menú del teléfono si existe; si no, WhatsApp ---------- */
  function initCompartir() {
    Array.prototype.forEach.call(document.querySelectorAll("[data-compartir]"), function (b) {
      if (!navigator.share) return;
      b.addEventListener("click", function (ev) {
        ev.preventDefault();
        navigator.share({ title: b.getAttribute("data-titulo"), url: b.getAttribute("data-url") }).catch(function () {});
      });
    });
  }
  /* ---------- sección por país: busca sin tildes ni mayúsculas ---------- */
  function initBuscarPais() {
    var caja = $("[data-buscar-pais]"); if (!caja) return;
    var campo = $("input", caja), vacio = $("[data-sin-pais]"), tarjetas = $$("[data-pais]");
    function llano(s) { return (s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim(); }
    function filtrar() {
      var q = llano(campo.value), n = 0;
      tarjetas.forEach(function (t) { var si = !q || llano(t.getAttribute("data-pais")).indexOf(q) !== -1; t.hidden = !si; if (si) n++; });
      if (vacio) vacio.hidden = n > 0;
    }
    caja.hidden = false;
    campo.addEventListener("input", filtrar);
    filtrar();
  }
  /* [/novedades] */

  /* ---------- compartir la ficha de un hotel: menú del teléfono; si no existe, copia el enlace ---------- */
  function initCompartirHotel() {
    $$("[data-compartir-hotel]").forEach(function (b) {
      var av = b.parentNode.querySelector("[data-compartir-aviso]");
      function aviso(m) { if (!av) return; av.textContent = m; clearTimeout(b._t); b._t = setTimeout(function () { av.textContent = ""; }, 2600); }
      b.addEventListener("click", function () {
        var url = b.getAttribute("data-url") || location.href.split("#")[0], t = b.getAttribute("data-titulo") || document.title;
        if (navigator.share) { navigator.share({ title: t, url: url }).catch(function () {}); return; }
        function aMano() {
          var ta = document.createElement("textarea"); ta.value = url; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
          document.body.appendChild(ta); ta.select(); var ok = false; try { ok = document.execCommand("copy"); } catch (e) {} ta.remove();
          aviso(ok ? "Enlace copiado" : url);
        }
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(function () { aviso("Enlace copiado"); }, aMano);
        else aMano();
      });
    });
  }

  function initPausa() {
    document.addEventListener("visibilitychange", function () { document.body.classList.toggle("pausado", document.hidden); });
  }

  /* [avisos] */
  /* Lo que la agencia publica en su panel, una noticia a la vez. Sin noticias (o sin servidor) la franja sigue escondida.
     Salen los artículos publicados (api/publicadas) y las noticias vigentes (api/noticias). */
  function initAvisos() {
    var sec = $("[data-avisos]"); if (!sec || !window.fetch) return;
    function pedir(ruta, clave) {
      return fetch(RAIZ + ruta, { headers: { accept: "application/json" } }).then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) { return (d && d[clave]) || []; }).catch(function () { return []; });
    }
    Promise.all([pedir("api/publicadas", "publicadas"), pedir("api/noticias", "noticias")]).then(function (r) {
      var todas = r[0].concat(r[1]).slice(0, 8); if (!todas.length) return;
      var ul = $(".banner-lista", sec), puntos = $(".banner-puntos", sec), items = [], botones = [], actual = 0;
      function crear(t, clase, texto) { var x = document.createElement(t); if (clase) x.className = clase; if (texto) x.textContent = texto; return x; }
      todas.forEach(function (n, i) {
        var li = crear("li", "banner-nov-item"), txt = crear("div", "banner-txt");
        if (n.foto) { var img = crear("img", "banner-foto"); img.src = n.foto; img.alt = ""; img.width = 160; img.height = 120; li.appendChild(img); }
        if (n.pais) txt.appendChild(crear("p", "banner-pais", n.pais));
        txt.appendChild(crear("h3", "banner-tit", n.titulo));
        if (n.texto) txt.appendChild(crear("p", "banner-bajada", n.texto));
        li.appendChild(txt);
        if (n.enlace && !/^\s*(javascript|data|vbscript):/i.test(n.enlace)) {
          var wa = /^https:\/\/(wa\.me|api\.whatsapp\.com)\//i.test(n.enlace);
          var a = crear("a", "btn btn-borde btn-sobre-foto", wa ? "Escribir por WhatsApp" : "Ver más");
          a.href = n.enlace; a.setAttribute("aria-label", a.textContent + ": " + n.titulo);
          if (/^https:/i.test(n.enlace)) { a.target = "_blank"; a.rel = "noopener"; }
          li.appendChild(a);
        }
        ul.appendChild(li); items.push(li);
        if (todas.length > 1) {
          var b = crear("button"); b.type = "button"; b.setAttribute("aria-label", "Noticia " + (i + 1) + " de " + todas.length);
          b.addEventListener("click", function () { ver(i); });
          puntos.appendChild(b); botones.push(b);
        }
      });
      function ver(i) {
        actual = i;
        items.forEach(function (x, k) { x.classList.toggle("activa", k === i); });
        botones.forEach(function (x, k) { x.setAttribute("aria-current", k === i ? "true" : "false"); });
      }
      ver(0); sec.hidden = false;
      if (items.length < 2 || (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches)) return;
      // Se detiene con el cursor encima, con el foco dentro y al tocarla (sigue al tocar fuera).
      var raton = false, tocada = false;
      var caja = $(".banner-nov", sec);
      caja.addEventListener("pointerenter", function (ev) { if (ev.pointerType === "mouse") raton = true; });
      caja.addEventListener("pointerleave", function (ev) { if (ev.pointerType === "mouse") raton = false; });
      document.addEventListener("pointerdown", function (ev) { tocada = ev.pointerType !== "mouse" && caja.contains(ev.target); });
      setInterval(function () {
        if (!raton && !tocada && !document.hidden && !caja.contains(document.activeElement)) ver((actual + 1) % items.length);
      }, 6000);
    });
  }
  /* [/avisos] */
  /* [boletin] */
  /* Ventana de suscripción: sale sola una sola vez por visitante y nunca encima de otra cosa; el botón del pie la abre cuando se quiera. */
  function initBoletin() {
    var dlg = $("[data-boletin]"); if (!dlg || typeof dlg.showModal !== "function") { $$("[data-boletin-abrir]").forEach(function (b) { b.hidden = true; }); return; }
    var CLAVE = "boletin-visto", form = $("form", dlg), listo = $(".bol-listo", dlg), err = $(".bol-error", dlg), tocado = false;
    function visto() { try { return localStorage.getItem(CLAVE) === "1"; } catch (e) { return true; } }
    function marcar() { try { localStorage.setItem(CLAVE, "1"); } catch (e) {} }
    function abrir() { if (dlg.open) return; marcar(); dlg.showModal(); document.documentElement.classList.add("hoja-abierta"); }
    dlg.addEventListener("close", function () { document.documentElement.classList.remove("hoja-abierta"); });
    dlg.addEventListener("click", function (ev) { if (ev.target === dlg) dlg.close(); });
    $$("[data-bol-cerrar]", dlg).forEach(function (b) { b.addEventListener("click", function () { dlg.close(); }); });
    $$("[data-boletin-abrir]").forEach(function (b) {
      b.addEventListener("click", function (ev) {
        ev.preventDefault();
        if (b.tagName !== "A") return abrir();
        var m = $("#menu-movil"); if (m && !m.hidden) $("[data-menu-cerrar]", m).click();
        abrir(); if (!form.hidden) form.elements.correo.focus();
      });
    });
    // quien ya está llenando algo (la reserva, el buscador, la maleta) no se interrumpe
    document.addEventListener("input", function (ev) { if (!dlg.contains(ev.target)) tocado = true; }, true);
    document.addEventListener("change", function (ev) { if (!dlg.contains(ev.target)) tocado = true; }, true);

    function fallo(t) { err.textContent = t; err.hidden = false; }
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var f = form.elements, b = $(".bol-enviar", form);
      var d = { nombre: f.nombre.value.trim(), correo: f.correo.value.trim(), telefono: f.telefono.value.trim(), acepta: f.acepta.checked, empresa_web: f.empresa_web.value };
      err.hidden = true;
      if (d.nombre.length < 2) { f.nombre.focus(); return fallo("Escriba su nombre."); }
      if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(d.correo)) { f.correo.focus(); return fallo("Revise el correo: debe verse como nombre@correo.com."); }
      if (!d.acepta) { f.acepta.focus(); return fallo("Para suscribirse, marque la casilla de uso de sus datos."); }
      b.disabled = true;
      fetch(RAIZ + "api/suscribir", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(d) })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || !j.ok) throw new Error(j.error || ""); }); })
        .then(function () { marcar(); form.reset(); form.hidden = true; listo.hidden = false; $("button", listo).focus(); })
        .catch(function (e) { fallo(e && e.message && !/fetch|network|load failed/i.test(e.message) ? e.message : "No pudimos guardar sus datos. Revise su conexión e intente de nuevo."); })
        .then(function () { b.disabled = false; });
    });

    if (visto() || document.body.classList.contains("p-cotizar")) return;
    var espera = (Number(dlg.getAttribute("data-espera")) || 12) * 1000;
    setTimeout(function intentar() {
      if (visto() || tocado) return;
      var a = document.activeElement;
      var ocupado = document.hidden || document.documentElement.classList.contains("hoja-abierta") || $("dialog[open]") || (a && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName));
      if (ocupado) setTimeout(intentar, 4000); else abrir();
    }, espera);
  }
  /* [/boletin] */

  safe(initMeses, "meses");
  /* [avisos] */
  safe(initAvisos, "avisos");
  /* [/avisos] */
  /* [boletin] */
  safe(initBoletin, "boletin");
  /* [/boletin] */
  safe(initMenu, "menu");
  safe(initCotizadores, "cotizadores");
  safe(initHoja, "hoja");
  safe(initCotizarURL, "cotizar-url");
  safe(initGrupos, "grupos");
  safe(initBuscador, "buscador");
  safe(initFiltros, "filtros");
    safe(initVisor, "visor");
    safe(initCarrusel, "carrusel");
  safe(initRiel, "riel");
  safe(initAvion, "avion");
  safe(initVideo, "video");
  safe(initMaleta, "maleta");
  safe(initPosadas, "posadas");
  safe(initRuta, "ruta");
  safe(initTabs, "tabs");
    /* [novedades] */
  safe(initCompartir, "compartir");
  safe(initBuscarPais, "buscar-pais");
  /* [/novedades] */
  safe(initCompartirHotel, "compartir-hotel");
  safe(initPausa, "pausa");
})();
