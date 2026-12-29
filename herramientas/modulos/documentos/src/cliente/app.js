/* Panel de documentos (/admin). Una sola página; el JS cambia de pantalla según el #.
   Todo lo que escribe la persona se pinta con textContent (nunca como HTML). */
(function () {
  "use strict";

  var CONF = JSON.parse(document.getElementById("conf").textContent);
  var E = CONF.etiquetas, DOCS = CONF.documentos, AG = CONF.agencia, M = CONF.moneda, L = CONF.listas;
  var CADENA = ["cotizacion", "proforma", "comprobante", "voucher"];
  var FACTURAS = ["factura_servicio", "factura_fee"].filter(function (t) { return DOCS[t]; });
  var TIPOS = CADENA.concat("recibo", FACTURAS);
  var CORTO = { cotizacion: "Cotización", proforma: "Proforma", comprobante: "Comprobante", voucher: "Voucher", recibo: "Recibo", factura_servicio: "Fact. servicio", factura_fee: "Fact. fee" };
  var VIAJE = { cotizado: "Cotizado", confirmado: "Confirmado", pagado: "Pagado", viajo: "Viajó", anulado: "Anulado" };
  var MASC = { comprobante: true, voucher: true, recibo: true };
  var NUEVO = { cotizacion: "Nueva cotización", proforma: "Nueva proforma", comprobante: "Nuevo comprobante o recibo", voucher: "Nuevo voucher", recibo: "Recibo de pago" };
  var PDFMAKE = "https://cdn.jsdelivr.net/npm/pdfmake@0.2.20/build/pdfmake.min.js";
  var PDFJS = "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs";
  var PDFJS_WORKER = "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs";
  var XLSX_URL = "https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js";
  var P = window.DocPDF;

  var app = document.getElementById("app");
  var yo = null, demo = false;

  /* ---------- utilidades ---------- */

  function el(tag, props) {
    var n = document.createElement(tag);
    if (props) for (var k in props) {
      var v = props[k];
      if (v == null || v === false) continue;
      if (k === "class") n.className = v;
      else if (k === "text") n.textContent = v;
      else if (k === "icono") n.insertAdjacentHTML("afterbegin", ICONOS[v] || "");
      else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), v);
      else if (k === "value") n.value = v;
      else if (k === "checked" || k === "disabled" || k === "selected") n[k] = !!v;
      else n.setAttribute(k, v === true ? "" : v);
    }
    for (var i = 2; i < arguments.length; i++) poner(n, arguments[i]);
    return n;
  }
  function poner(n, x) {
    if (x == null || x === false) return;
    if (Array.isArray(x)) { x.forEach(function (y) { poner(n, y); }); return; }
    n.append(x instanceof Node ? x : document.createTextNode(String(x)));
  }
  function vaciar(n) { while (n.firstChild) n.removeChild(n.firstChild); return n; }

  var ICONOS = {
    inicio: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20h14V9.5"/><path d="M10 20v-6h4v6"/></svg>',
    docs: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z"/><path d="M14 3v5h5"/><path d="M8.5 13h7M8.5 16.5h5"/></svg>',
    clientes: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5"/><path d="M15.5 4.8a3.3 3.3 0 0 1 0 6.4M18 14.8c2 .7 3.2 2.4 3.5 5.2"/></svg>',
    ajustes: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H9a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V9a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z"/></svg>',
    mas: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    menos: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/></svg>',
    buscar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/></svg>',
    wa: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1-.7-.3-1.4-.7-2-1.3-.6-.5-1-1.1-1.3-1.7-.1-.2 0-.4.1-.5l.4-.4.3-.5v-.5l-.8-1.9c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.3-.7.7-1 1.6-1 2.5.1 1.1.5 2.1 1.2 3 1.2 1.7 2.8 3.1 4.7 3.9.5.2 1 .4 1.5.5.6.2 1.2.1 1.7 0 .6-.2 1.1-.6 1.4-1.1.2-.4.2-.8.1-1.2l-.4-.1z"/></svg>',
    bajar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11"/><path d="m7 10.5 5 5 5-5"/><path d="M5 20h14"/></svg>',
    imprimir: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/></svg>',
    editar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/><path d="m13.5 6.5 4 4"/></svg>',
    atras: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg>',
    cerrar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    listo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
    avion: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21 15.5v-1.8l-8-5V3.4a1.4 1.4 0 0 0-2.8 0v5.3l-8 5v1.8l8-2.5v5.3l-2 1.5V21l3.4-1 3.4 1v-1.2l-2-1.5V13z"/></svg>',
    flecha: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg>',
  };

  var NUM = new Intl.NumberFormat("es-VE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  function din(n) { return M.simbolo + " " + NUM.format(Number(n) || 0); }
  function bs(n) { return "Bs. " + NUM.format(Number(n) || 0); }
  function esFactura(t) { return FACTURAS.indexOf(t) >= 0; }
  function cent(n) { return Math.round((Number(n) || 0) * 100) / 100; }
  function aNum(s) {
    if (typeof s === "number") return s;
    var t = String(s == null ? "" : s).trim().replace(/\s/g, "");
    if (!t) return null;
    // "1.234,56" o "1234,56" o "1234.56"
    if (t.indexOf(",") >= 0) t = t.replace(/\./g, "").replace(",", ".");
    var n = Number(t);
    return Number.isFinite(n) ? n : null;
  }
  function hoy() { return new Date(Date.now() - 4 * 3600 * 1000).toISOString().slice(0, 10); }
  function diasEntre(a, b) { return Math.round((new Date(b + "T12:00:00Z") - new Date(a + "T12:00:00Z")) / 864e5); }
  function norm(s) { return String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase(); }
  function telWa(t) {
    var d = String(t || "").replace(/\D/g, "");
    if (/^0\d{10}$/.test(d)) return "58" + d.slice(1);
    if (/^4\d{9}$/.test(d)) return "58" + d;
    return d.length >= 10 ? d : "";
  }
  function esTelefono() { return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent)); }
  function saludo() {
    var h = new Date(Date.now() - 4 * 3600 * 1000).getUTCHours();
    return h < 12 ? "Buenos días" : h < 19 ? "Buenas tardes" : "Buenas noches";
  }
  function primerNombre(s) { return String(s || "").split(" ")[0]; }

  /* ---------- quién está usando el panel ----------
     Varias personas entran con la misma cuenta: el nombre se pregunta y se recuerda en este equipo. */
  /* rastro:inicio — sin «Mantener mi sesión» (equipo prestado) ningún nombre queda guardado: solo dura lo que la pestaña. */
  var CLAVE_PERSONA = "panel-persona", CLAVE_PRESTADO = "panel-prestado";
  function prestado() { try { return localStorage.getItem(CLAVE_PRESTADO) === "1"; } catch (e) { return false; } }
  function almacen() { return prestado() ? sessionStorage : localStorage; }
  function quitar(clave) { [localStorage, sessionStorage].forEach(function (a) { try { a.removeItem(clave); } catch (e) { /* nada */ } }); }
  function persona() { try { return almacen().getItem(CLAVE_PERSONA) || ""; } catch (e) { return ""; } }
  function olvidarPersona() { quitar(CLAVE_PERSONA); }
  /* rastro:fin */
  function elegirPersona(nombre) {
    nombre = String(nombre || "").replace(/\s+/g, " ").trim().slice(0, 60);
    if (!nombre) return false;
    try { almacen().setItem(CLAVE_PERSONA, nombre); } catch (e) { return false; }
    recordarAsesor(asesorDe(nombre));
    return true;
  }
  // En el documento el asesor va como «Apellido, Nombre».
  function asesorDe(nombre) {
    var p = String(nombre || "").split(" ");
    return (CONF.panel.personas || []).indexOf(nombre) >= 0 && p.length === 2 ? p[1] + ", " + p[0] : String(nombre || "");
  }
  function preguntaPersona(listo) {
    var otro = el("input", { class: "entrada", id: "persona-otro", autocomplete: "name", autocapitalize: "words", maxlength: "60", enterkeyhint: "done" });
    var elegir = function (n) { if (elegirPersona(n)) listo(); else otro.focus(); };
    return el("section", { class: "bloque quien" }, el("h2", { class: "sub", text: "¿Quién está usando el panel?" }),
      el("div", { class: "inst-bot" }, (CONF.panel.personas || []).map(function (n) {
        return el("button", { type: "button", class: "btn btn-borde", text: n, onclick: function () { elegir(n); } });
      })),
      el("form", { class: "quien-otro", novalidate: true, onsubmit: function (e) { e.preventDefault(); elegir(otro.value); } },
        el("div", { class: "campo" }, el("label", { for: "persona-otro", text: "Otra persona: escriba su nombre" }), otro),
        el("button", { type: "submit", class: "btn btn-marca", text: "Continuar" })));
  }

  /* ---------- valores aceptados (99) ----------
     Solo la entrada: qué se puede escribir en cada casilla y qué se revisa antes de guardar. El servidor valida igual que siempre.
     inputmode="numeric" = número entero; inputmode="decimal" = monto. Ninguno acepta negativos ni letras. data-libre = no se toca.
     Fechas y rangos se revisan solo si la persona los tocó, para no trabar un documento viejo. */
  var FECHA_MIN = "2000-01-01", FECHA_MAX = "2099-12-31";
  function depurar(n) {
    var modo = n.getAttribute("inputmode"), v = n.value, x = v;
    if (n.type !== "text" || n.hasAttribute("data-libre")) return;
    if (modo === "numeric") x = v.replace(/\D/g, "");
    else if (modo === "decimal") {
      x = v.replace(/[^\d.,]/g, "");
      if (/^\d{1,3}(,\d{3})+\.\d{1,2}$/.test(x)) x = x.replace(/,/g, "").replace(".", ",");   // pegado como 1,234.50
      var c = x.indexOf(",");
      if (c >= 0) x = x.slice(0, c + 1) + x.slice(c + 1).replace(/[.,]/g, "");
    }
    if (x !== v) { var p = Math.max(0, (n.selectionStart || 0) - (v.length - x.length)); n.value = x; try { n.setSelectionRange(p, p); } catch (e) { /* nada */ } }
  }
  document.addEventListener("beforeinput", function (e) {
    if (e.target.type === "number" && e.data && /\D/.test(e.data)) e.preventDefault();
  }, true);
  document.addEventListener("input", function (e) {
    var n = e.target; if (n.tagName !== "INPUT") return;
    depurar(n); n._tocado = true; n.removeAttribute("aria-invalid");
  }, true);
  // Un monto con puntos de miles y sin decimales (1.234) queda como 1234. En las tasas no: ahí el punto puede ser el decimal.
  document.addEventListener("change", function (e) {
    var n = e.target;
    if (n.tagName !== "INPUT" || n.getAttribute("inputmode") !== "decimal" || n.hasAttribute("data-libre")) return;
    if (/^\d{1,3}(\.\d{3})+$/.test(n.value) && !(n.hasAttribute("data-tasa") && n.value.split(".").length === 2)) {
      n.value = n.value.replace(/\./g, ""); n.dispatchEvent(new Event("input", { bubbles: true }));
    }
  }, true);
  function nombreDeCampo(n) { return ((n.labels && n.labels[0] && n.labels[0].textContent) || n.getAttribute("aria-label") || "dato").trim(); }
  function fallaDe(n) {
    var v = n.value, min = n.getAttribute("min"), max = n.getAttribute("max");
    if (n.type === "date") {
      if (n.validity.badInput) return "la fecha está incompleta.";
      if (!v) return "";
      if (min && v < min && n.getAttribute("data-antes")) return n.getAttribute("data-antes");
      if (!n._tocado) return "";
      if (v < (min || FECHA_MIN)) return "la fecha no puede ser anterior al " + P.fecha(min || FECHA_MIN) + ".";
      if (max && max < FECHA_MAX && v > max) return "la fecha no puede ser posterior al " + P.fecha(max) + ".";
      return v > FECHA_MAX ? "revise el año de la fecha." : "";
    }
    if (!n._tocado || !v.trim()) return n.type === "number" && n.validity.badInput ? "escriba solo números." : "";
    if (n.type === "email") return n.validity.typeMismatch ? "el correo está incompleto. Ejemplo: nombre@correo.com." : "";
    if (n.type === "time" && n.validity.badInput) return "la hora está incompleta.";
    var modo = n.getAttribute("inputmode"), num = n.type === "number" || modo === "numeric" || modo === "decimal";
    if (!num || n.hasAttribute("data-libre")) return "";
    var x = aNum(v);
    if (x === null) return "ese número no se entiende. Escríbalo así: 1234,50.";
    min = min || n.getAttribute("data-min"); max = max || n.getAttribute("data-max");
    if (min && x < Number(min) || max && x > Number(max)) return max ? "tiene que estar entre " + (min || 0) + " y " + max + "." : "tiene que ser " + min + " o más.";
    return "";
  }
  /** La primera casilla mal llenada dentro de `cont`: [casilla, mensaje], o null. Los pasos ocultos del formulario también se revisan. */
  function malo(cont) {
    var ns = cont.querySelectorAll("input"), i, n, oculto, f;
    for (i = 0; i < ns.length; i++) {
      n = ns[i]; oculto = n.closest("[hidden]");
      if (n.disabled || (oculto && !oculto.hasAttribute("data-paso"))) continue;
      f = fallaDe(n);
      if (f) { n.setAttribute("aria-invalid", "true"); return [n, nombreDeCampo(n) + ": " + f]; }
    }
    return null;
  }
  /** Para los formularios cortos: si hay algo mal lo dice en `err`, lleva a la casilla y devuelve true. */
  function frenar(err, cont) {
    var f = cont && malo(cont);
    if (f) { err.append(error(f[1])); f[0].focus(); }
    return !!f;
  }
  function obligatorios(cont, ids) {
    ids.forEach(function (id) {
      var n = cont.querySelector("#" + id), l = cont.querySelector('label[for="' + id + '"]');
      if (n) n.setAttribute("aria-required", "true"); if (l) l.classList.add("oblig");
    });
  }

  /* ---------- red ---------- */

  function api(ruta, opc) {
    opc = opc || {};
    var init = { method: opc.method || "GET", credentials: "same-origin", headers: { "x-panel": "1" } };
    if (opc.body !== undefined) { init.headers["content-type"] = "application/json"; init.body = JSON.stringify(opc.body); }
    return fetch("/api/admin/" + ruta, init).then(function (r) {
      versionNueva(r);
      return r.json().catch(function () { return {}; }).then(function (d) {
        if (r.status === 401 && d.sesion === false) {
          if (!yo) throw new Error(d.error || "Su sesión venció.");
          bloquear(init.method === "GET");
          throw new Error("Su sesión venció. Entre de nuevo y vuelva a tocar el botón.");
        }
        if (!r.ok) { var e = new Error(d.error || "Algo falló. Intente de nuevo."); e.datos = d; e.estado = r.status; throw e; }
        return d;
      });
    }, function () { throw new Error("No hay conexión. Revise el internet e intente de nuevo."); });
  }

  /* ---------- catálogos de aerolíneas y ciudades (48zl) ----------
     Una lista compartida por todos los usuarios, guardada en el servidor (tabla ajustes). Se carga una vez por sesión;
     al agregar una entrada nueva desde un vuelo se guarda en el servidor y queda en esta copia. */
  var CATALOGO = null, catalogoPromesa = null;
  function cargarCatalogos(forzar) {
    if (forzar) { CATALOGO = null; catalogoPromesa = null; }
    if (CATALOGO) return Promise.resolve(CATALOGO);
    if (!catalogoPromesa) catalogoPromesa = api("catalogos").then(function (d) { CATALOGO = { aerolineas: d.aerolineas || [], ciudades: d.ciudades || [] }; return CATALOGO; })
      .catch(function () { catalogoPromesa = null; return { aerolineas: [], ciudades: [] }; });
    return catalogoPromesa;
  }
  var CAT_DEF = {
    aerolineas: { uno: "aerolínea", largo: 2, ejemplo: "QL", ayuda: "2 caracteres, por ejemplo QL" },
    ciudades: { uno: "ciudad", largo: 3, ejemplo: "CCS", ayuda: "3 letras, por ejemplo CCS" },
  };
  function catBuscarExacto(tipo, texto) {
    var n = norm(texto).trim();
    if (!n || !CATALOGO) return null;
    return CATALOGO[tipo].filter(function (x) { return norm(x.nombre).trim() === n; })[0] || null;
  }
  // Por sigla o por nombre: sigla exacta, sigla que empieza igual, nombre que empieza igual, palabra del nombre, contiene.
  function catCoincidencias(tipo, texto) {
    var q = norm(texto).trim(), qc = String(texto || "").trim().toUpperCase();
    if (!q || !CATALOGO) return [];
    return CATALOGO[tipo].map(function (x) {
      var n = norm(x.nombre);
      var p = x.codigo === qc ? 0 : x.codigo.indexOf(qc) === 0 ? 1 : n.indexOf(q) === 0 ? 2 : (" " + n).indexOf(" " + q) >= 0 ? 3 : n.indexOf(q) >= 0 ? 4 : 9;
      return { x: x, p: p };
    }).filter(function (r) { return r.p < 9; }).sort(function (a, b) { return a.p - b.p || a.x.nombre.localeCompare(b.x.nombre, "es"); }).slice(0, 6).map(function (r) { return r.x; });
  }
  // Nombre con su sigla para mostrar: "Caracas (CCS)". Sin sigla, el nombre solo.
  function conSigla(nombre, cod) { return nombre && cod ? nombre + " (" + cod + ")" : nombre || ""; }

  // Aerolínea, Desde y Hasta (48zl): sugerencias por nombre o sigla; al elegir se llena el nombre y se guarda la sigla (`<campo>_cod`).
  // Si el nombre no está en la lista aparece una casilla chica para su sigla y, al escribirla, se guarda en la lista compartida.
  // La usan el vuelo y, desde el 48zu, las rutas y el proveedor de la factura. `op.cambio` avisa de cada cambio;
  // con `op.porSigla`, escribir la sigla sola («CCS») y salir de la casilla pone el nombre.
  var nCombo = 0;
  function comboCatalogo(obj, key, cod, tipo, op) {
    op = op || {};
    var cambio = op.cambio || function () {};
    var D = CAT_DEF[tipo], deLista = false, activo = -1, opciones = [];
    var idl = "cat" + (++nCombo);
    var sug = el("div", { class: "sugerencias", role: "listbox", id: idl, hidden: true });
    var sig = el("input", { class: "llenar llenar-sigla", id: "sg" + nCombo, value: obj[cod] || "", maxlength: String(D.largo), autocomplete: "off", autocapitalize: "characters", spellcheck: "false",
      "aria-label": "Sigla de la " + D.uno, placeholder: "Ej. " + D.ejemplo });
    var msg = el("p", { class: "sigla-msg", role: "status" });
    var linea = el("div", { class: "sigla", hidden: true });
    var inp = el("input", { class: "llenar", value: obj[key] == null ? "" : String(obj[key]), autocomplete: "off", autocapitalize: "words", role: "combobox", "aria-autocomplete": "list", "aria-expanded": "false", "aria-controls": idl, enterkeyhint: "next" });
    inp.addEventListener("input", function () {
      obj[key] = inp.value;
      if (!catBuscarExacto(tipo, inp.value) && deLista) { deLista = false; obj[cod] = ""; sig.value = ""; }
      abrir(inp.value); linea_(); cambio();
    });
    function cerrar() { sug.hidden = true; inp.setAttribute("aria-expanded", "false"); activo = -1; }
    function abrir(t) {
      opciones = catCoincidencias(tipo, t);
      var e = catBuscarExacto(tipo, t);
      if (!opciones.length || (e && opciones.length === 1)) { cerrar(); return; }
      vaciar(sug); activo = -1;
      opciones.forEach(function (o) {
        sug.append(el("button", { type: "button", class: "sug sug-cat", role: "option", tabindex: "-1", onclick: function () { elegir(o); } },
          el("strong", { text: o.nombre }), el("span", { class: "sug-cod", text: o.codigo })));
      });
      sug.hidden = false; inp.setAttribute("aria-expanded", "true");
    }
    function elegir(o) {
      obj[key] = o.nombre; inp.value = o.nombre; obj[cod] = o.codigo; deLista = true; sig.value = o.codigo;
      cerrar(); linea_(); cambio();
    }
    // Debajo del campo: la sigla de la lista, o la casilla para escribir una nueva.
    function linea_() {
      var t = String(obj[key] || "").trim();
      vaciar(linea); msg.textContent = "";
      if (!t) { linea.hidden = true; return; }
      linea.hidden = false;
      var e = catBuscarExacto(tipo, t);
      if (e) {
        obj[cod] = e.codigo; deLista = true;
        linea.append(el("span", { class: "sigla-etq", text: "Sigla" }), el("strong", { class: "sigla-cod", text: e.codigo }));
      } else if (CATALOGO) {
        sig.value = obj[cod] || "";
        linea.append(el("label", { class: "sigla-etq", for: sig.id, text: "Sigla" }), sig,
          el("span", { class: "sigla-ayuda", text: op.ayudaSigla || "No está en la lista. Escriba su sigla (" + D.ayuda + ") y queda guardada para la próxima vez." }), msg);
      } else linea.hidden = true;
    }
    var guardando = false;
    function guardar() {
      var c = sig.value.trim().toUpperCase(), t = String(obj[key] || "").trim();
      if (!c || !t || guardando || catBuscarExacto(tipo, t)) return;
      if (c.length !== D.largo) { msg.textContent = "La sigla lleva " + D.ayuda.split(",")[0] + "."; msg.classList.add("mal"); return; }
      guardando = true; msg.classList.remove("mal"); msg.textContent = "Guardando…";
      api("catalogos", { method: "POST", body: { tipo: tipo, nombre: t, codigo: c } }).then(function (r) {
        guardando = false;
        if (CATALOGO && !catBuscarExacto(tipo, r.entrada.nombre)) CATALOGO[tipo].push(r.entrada);
        if (norm(obj[key]).trim() === norm(r.entrada.nombre).trim()) { obj[cod] = r.entrada.codigo; deLista = true; linea_(); cambio(); }
        aviso(r.entrada.nombre + " (" + r.entrada.codigo + ") quedó en la lista.");
      }).catch(function (e) { guardando = false; msg.classList.add("mal"); msg.textContent = e.message; });
    }
    sig.addEventListener("input", function () {
      sig.value = sig.value.toUpperCase().replace(/[^A-Z0-9]/g, ""); obj[cod] = sig.value; msg.textContent = ""; msg.classList.remove("mal"); cambio();
    });
    sig.addEventListener("change", guardar);
    sig.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); guardar(); } });
    inp.addEventListener("blur", function () {
      setTimeout(function () {
        var e = op.porSigla && document.activeElement !== inp ? porSigla(tipo, inp.value) : null;
        if (e) elegir(e); else cerrar();
      }, 200);
    });
    inp.addEventListener("keydown", function (e) {
      if (sug.hidden || !opciones.length) return;
      var bs = sug.querySelectorAll(".sug");
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault(); activo = (activo + (e.key === "ArrowDown" ? 1 : -1) + bs.length) % bs.length;
        bs.forEach(function (b, i) { b.classList.toggle("act", i === activo); });
      } else if (e.key === "Enter" && activo >= 0) { e.preventDefault(); elegir(opciones[activo]); }
      else if (e.key === "Escape") cerrar();
    });
    // Un documento viejo con el nombre ya en la lista: se muestra su sigla y se guarda al editar. Si la lista no ha llegado, se pinta al llegar.
    cargarCatalogos().then(function () { linea_(); });
    linea_();
    return el("div", { class: "cat" }, el("div", { class: "con-sug" }, inp, sug), linea);
  }
  // La entrada cuya sigla es justo lo escrito, si ese texto no es además el nombre de otra.
  function porSigla(tipo, texto) {
    var c = String(texto || "").trim().toUpperCase();
    if (!c || !CATALOGO || catBuscarExacto(tipo, texto)) return null;
    return CATALOGO[tipo].filter(function (x) { return x.codigo === c; })[0] || null;
  }

  /* Opciones para tocar en vez de escribir (48zu). `value` es el texto que se guarda: si no se toca, queda tal como estaba.
     Con `varias` se marcan varias y se unen con comas. Lo que no está en la lista se muestra en «Otra». */
  function paraElegir(cfg) {
    var opciones = cfg.opciones.map(function (o) { return typeof o === "string" ? [o, o] : o; });  // [lo que se guarda, lo que se lee]
    var valor = "", marcadas = [], otra = false;
    var grupo = el("div", { class: "segmento segmento-envuelve", role: cfg.varias ? "group" : "radiogroup", "aria-labelledby": cfg.id + "-l" });
    var txt = el("input", { class: "llenar", id: cfg.id, autocomplete: "off", autocapitalize: cfg.mayusculas || "sentences", maxlength: String(cfg.largo || 60), placeholder: cfg.ejemplo || "Escríbalo aquí", "aria-label": cfg.otraTexto + ": " + cfg.etiqueta });
    function pintar() {
      grupo.querySelectorAll("button").forEach(function (b) {
        var v = b.getAttribute("data-v");
        b.setAttribute("aria-checked", String(v === null ? otra : marcadas.indexOf(v) >= 0));
      });
      txt.hidden = !otra;
    }
    function armar() {
      var l = opciones.map(function (o) { return o[0]; }).filter(function (v) { return marcadas.indexOf(v) >= 0; });
      if (otra && txt.value.trim()) l.push(txt.value.trim());
      valor = l.join(", ");
    }
    function boton(valorOpcion, texto, tocar) {
      grupo.append(el("button", { type: "button", role: cfg.varias ? "checkbox" : "radio", "data-v": valorOpcion, text: texto, onclick: function () { tocar(); armar(); pintar(); } }));
    }
    opciones.forEach(function (o) {
      boton(o[0], o[1], function () {
        var i = marcadas.indexOf(o[0]);
        if (!cfg.varias) { marcadas = [o[0]]; otra = false; } else if (i >= 0) marcadas.splice(i, 1); else marcadas.push(o[0]);
      });
    });
    boton(null, cfg.otraTexto, function () {
      if (cfg.varias) otra = !otra; else { marcadas = []; otra = true; }
      if (otra) setTimeout(function () { txt.focus(); }, 0);
    });
    txt.addEventListener("input", armar);
    var api_ = {
      caja: el("div", { class: "campo elige" }, el("span", { class: "etq", id: cfg.id + "-l", text: cfg.etiqueta }), grupo, txt),
      get value() { return valor; },
      set value(t) {
        valor = String(t == null ? "" : t); marcadas = [];
        var resto = [];
        (cfg.varias ? valor.split(/\s*,\s*/) : [valor]).forEach(function (p) {
          p = p.trim(); if (!p) return;
          var o = opciones.filter(function (x) { return x[0] === p || x[1] === p; })[0];
          if (!o) resto.push(p); else if (marcadas.indexOf(o[0]) < 0) marcadas.push(o[0]);
        });
        otra = resto.length > 0; txt.value = resto.join(", ");
        pintar();
      },
    };
    api_.value = cfg.valor;
    return api_;
  }

  /* Clientes ya guardados: salen al escribir el nombre o el RIF y al elegir uno se llenan solos. La usan los documentos y las facturas. */
  function sugerirClientes(inp, caja, porDoc, elegir) {
    var t;
    function cerrar() { caja.hidden = true; if (!porDoc) inp.setAttribute("aria-expanded", "false"); }
    inp.addEventListener("input", function () {
      clearTimeout(t);
      var txt = porDoc ? inp.value.toUpperCase().replace(/[^A-Z0-9]/g, "") : inp.value.trim();
      if (txt.length < (porDoc ? 4 : 2)) { cerrar(); return; }
      t = setTimeout(function () {
        api("clientes?" + (porDoc ? "doc=" : "q=") + encodeURIComponent(txt)).then(function (d) {
          vaciar(caja);
          var lista = d.clientes.slice(0, 6);
          if (!lista.length) { cerrar(); return; }
          lista.forEach(function (c) {
            caja.append(el("button", { type: "button", class: "sug", role: "option", onclick: function () { cerrar(); elegir(c); } },
              el("strong", { text: c.nombre }), el("span", { text: [c.documento, c.telefono].filter(Boolean).join("   ") || "Sin cédula ni teléfono" })));
          });
          if (!porDoc) caja.append(el("p", { class: "sug-nuevo", text: "Si es un cliente nuevo, siga escribiendo: se guarda solo." }));
          caja.hidden = false; if (!porDoc) inp.setAttribute("aria-expanded", "true");
        }).catch(cerrar);
      }, 250);
    });
    // Con el teclado se puede bajar a la lista: solo se cierra cuando el foco sale de la casilla y de la lista.
    function salio() { setTimeout(function () { if (document.activeElement !== inp && !caja.contains(document.activeElement)) cerrar(); }, 200); }
    inp.addEventListener("blur", salio);
    caja.addEventListener("focusout", salio);
    inp.addEventListener("keydown", function (e) { if (e.key === "Escape") cerrar(); });
  }

  /* ---------- versión del panel (48zh) ----------
     Una pestaña o la app instalada puede quedar abierta días con el JS de antes de una actualización.
     Cada respuesta del servidor trae la versión vigente: si no es la de esta página, se recarga sola
     (los borradores están guardados en el equipo) o, si la persona está escribiendo, avisa con un botón. */
  var MIA = (document.querySelector('meta[name="panel-version"]') || {}).content || "";
  var desactualizada = false;
  function recargar() { try { sessionStorage.setItem("panel-recarga", String(Date.now())); } catch (e) { /* nada */ } location.reload(); }
  function versionNueva(r) {
    var v = r && r.headers && r.headers.get("x-panel-version");
    if (!MIA || !v || v === MIA || desactualizada) return;
    desactualizada = true;
    var h = location.hash || "#/", escribiendo = /^#\/(nuevo|doc\/\d+\/editar|nueva-factura)/.test(h);
    var ultima = 0; try { ultima = Number(sessionStorage.getItem("panel-recarga")) || 0; } catch (e) { /* nada */ }
    if (!escribiendo && Date.now() - ultima > 60000) { recargar(); return; }
    var b = document.getElementById("version-nueva");
    if (b) return;
    b = el("div", { id: "version-nueva", class: "version-nueva", role: "alert" },
      el("span", { text: "Hay una versión nueva del panel. Actualice para usar los cambios." }),
      el("button", { type: "button", class: "btn btn-marca", text: "Actualizar ahora", onclick: recargar }));
    document.body.prepend(b);
  }
  // Al volver a la pestaña o abrir la app del fondo, se pregunta por la versión.
  function revisarSesion() {
    if (!yo) return;
    api("yo").then(function (d) {
      if (!d.usuario) bloquear(false);
      else if (d.usuario.id !== yo.id) reiniciar();           // en otra pestaña entró otra cuenta
      else if (candado) desbloquear(d.usuario);               // la misma persona ya entró en otra pestaña
    }).catch(function () { /* nada */ });
  }
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible") revisarSesion(); });
  window.addEventListener("pageshow", function (e) { if (e.persisted) revisarSesion(); });

  var scripts = {};
  // Huellas SRI: si el archivo del CDN cambia o lo alteran, el navegador no lo ejecuta.
  var SRI = {};
  SRI[PDFMAKE] = "sha384-G23ofMOEI98f9UnroUBjDi6Ll55Y5E6bOX4VAMJo0nIbuQRIxzn0g4athUOb58zs";
  SRI[XLSX_URL] = "sha384-EnyY0/GSHQGSxSgMwaIPzSESbqoOLSexfnSMN2AP+39Ckmn92stwABZynq1JyzdT";
  function cargarScript(url) {
    if (!scripts[url]) scripts[url] = new Promise(function (ok, mal) {
      var s = document.createElement("script"); s.src = url; s.async = true; s.crossOrigin = "anonymous";
      if (SRI[url]) s.integrity = SRI[url];
      s.onload = ok; s.onerror = function () { delete scripts[url]; mal(new Error("No se pudo cargar una herramienta. Revise el internet.")); };
      document.head.appendChild(s);
    });
    return scripts[url];
  }

  /* ---------- avisos y diálogos ---------- */

  var tAviso;
  function aviso(msg) {
    var a = document.getElementById("aviso");
    a.textContent = msg; a.classList.add("ver");
    clearTimeout(tAviso); tAviso = setTimeout(function () { a.classList.remove("ver"); }, 3800);
  }

  function dialogo(titulo, contenido, botones) {
    var d = el("dialog", { class: "dlg", "aria-labelledby": "dlg-t" });
    var cerrar = function () { d.close(); };
    d.append(el("div", { class: "dlg-in" },
      el("div", { class: "dlg-cab" }, el("h2", { class: "dlg-tit", id: "dlg-t", text: titulo }),
        el("button", { class: "icono-btn", type: "button", "aria-label": "Cerrar", icono: "cerrar", onclick: cerrar })),
      contenido, el("div", { class: "dlg-acc" }, botones || [])));
    d.addEventListener("close", function () { d.remove(); });
    d.addEventListener("click", function (e) { if (e.target === d) cerrar(); });
    document.body.append(d);
    d.showModal();
    return d;
  }

  function confirmar(titulo, texto, si, peligro) {
    return new Promise(function (ok) {
      var d = dialogo(titulo, el("p", { class: "linea", text: texto }), [
        el("button", { class: "btn " + (peligro ? "btn-peligro" : "btn-marca"), type: "button", text: si, onclick: function () { ok(true); d.close(); } }),
        el("button", { class: "btn btn-suave", type: "button", text: "Cancelar", onclick: function () { ok(false); d.close(); } }),
      ]);
      d.addEventListener("close", function () { ok(false); });
    });
  }

  function error(msg) { return el("p", { class: "error", role: "alert", text: msg }); }

  /* ---------- navegación ---------- */

  function ir(h) { if (location.hash === h) pintar(); else location.hash = h; }

  var SECCIONES = [["#/", "Inicio", "inicio"], ["#/documentos", "Documentos", "docs"], ["#/clientes", "Clientes", "clientes"], ["#/ajustes", "Ajustes", "ajustes"]];
  function pintarNav(actual) {
    var nav = document.getElementById("nav");
    nav.hidden = !yo;
    vaciar(nav);
    if (!yo) return;
    SECCIONES.forEach(function (s) {
      var activa = actual === s[0];
      nav.append(el("a", { href: s[0], class: "nav-a" + (activa ? " activa" : ""), "aria-current": activa ? "page" : null, icono: s[2] }, el("span", { text: s[1] })));
    });
  }

  // Dos partes: la facturación (todo lo de siempre) y el panel de requisitos, que va entero en un marco.
  var tabs = null, marco = null, ultimaFacturacion = "#/";
  function pintarPartes() {
    var hay = !!(yo && yo.rol === "admin" && CONF.panel.requisitos), h = location.hash || "#/", req = hay && h === "#/requisitos";
    if (!req && h !== "#/entrar") ultimaFacturacion = h;
    if (hay && !tabs) {
      tabs = el("nav", { class: "partes", "aria-label": "Partes del panel" },
        el("a", { href: "#/", "data-parte": "fac", text: "Facturación", onclick: function (e) { e.preventDefault(); ir(ultimaFacturacion); } }),
        el("a", { href: "#/requisitos", "data-parte": "req", text: "Requisitos" }));
      app.parentNode.insertBefore(tabs, app);
    }
    if (tabs) {
      tabs.hidden = !hay;
      tabs.querySelectorAll("a").forEach(function (a) {
        if ((a.getAttribute("data-parte") === "req") === req) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
      });
    }
    // El marco se crea una vez y se esconde: lo que se estaba escribiendo allí no se pierde al cambiar de pestaña.
    if (req && !marco) {
      marco = el("iframe", { class: "marco-req", title: "Requisitos", src: CONF.panel.requisitos + "?dentro=1" });
      marco.addEventListener("load", function () {
        // Los enlaces a la web pública se abren aparte: dentro del marco no se ven.
        try { marco.contentDocument.addEventListener("click", function (e) { var a = e.target.closest && e.target.closest("a[href]"); if (a && a.getAttribute("href").charAt(0) !== "#") { a.target = "_blank"; a.rel = "noopener"; } }, true); } catch (e) { /* nada */ }
      });
      app.parentNode.insertBefore(marco, app);
    }
    if (marco && !yo) { marco.remove(); marco = null; }
    if (marco) marco.hidden = !req;
    document.body.classList.toggle("en-requisitos", req);
    return req;
  }

  function pantalla(titulo, atras) {
    vaciar(app);
    var v = el("section", { class: "vista" });
    if (atras) v.append(el("a", { class: "atras", href: atras[0], icono: "atras" }, el("span", { text: atras[1] })));
    if (titulo) v.append(el("h1", { class: "tit", text: titulo }));
    app.append(v);
    window.scrollTo(0, 0);
    return v;
  }

  // Pone algo al final de la pantalla, después de lo que la vista agregue.
  function alFinal(v, n) { setTimeout(function () { v.append(n); }, 0); }

  function cargando(v, txt) { var p = el("p", { class: "cargando", text: txt || "Cargando…" }); v.append(p); return p; }

  var limpiezas = [];
  function alSalir(f) { limpiezas.push(f); }

  function pintar() {
    if (candado) return;   // con la sesión vencida no se toca la pantalla que quedó detrás
    limpiezas.splice(0).forEach(function (f) { try { f(); } catch (e) { /* nada */ } });
    var h = location.hash || "#/";
    if (!yo && h !== "#/entrar") { location.replace("#/entrar"); return; }
    if (yo && h === "#/entrar") { location.replace("#/"); return; }
    if (pintarPartes()) { pintarNav("#/"); vaciar(app); return; }
    var m;
    if ((m = h.match(/^#\/facturas\/de\/(\d+)$/))) { pintarNav("#/documentos"); return vFacturasDe(Number(m[1])); }
    if ((m = h.match(/^#\/factura\/(servicio|fee)\/de\/(\d+)$/))) { pintarNav("#/documentos"); return vFacturaDe("factura_" + m[1], Number(m[2])); }
    if ((m = h.match(/^#\/factura\/otra\/de\/(\d+)$/))) { pintarNav("#/documentos"); return vFacturaOtra(Number(m[1])); }
    if (h === "#/nueva-factura" && FACTURAS.length) { pintarNav("#/documentos"); return vNuevaFactura(); }
    if ((m = h.match(/^#\/nueva-factura\/(servicio|fee)$/)) && FACTURAS.length) { pintarNav("#/documentos"); return vFacturaSola("factura_" + m[1]); }
    if ((m = h.match(/^#\/nuevo\/recibo\/de\/(\d+)$/))) { pintarNav("#/documentos"); return vReciboDe(Number(m[1])); }
    var base = (h.match(/^#\/[a-z]*/) || ["#/"])[0];
    pintarNav(base === "#/doc" || base === "#/nuevo" ? "#/documentos" : base === "#/cliente" ? "#/clientes" : base === "#/noticias" || base === "#/suscriptores" ? "#/" : base);
    if (h === "#/entrar") return vEntrar();
    if (h === "#/" || h === "#") return vInicio();
    if (h === "#/documentos") return vDocumentos();
    if ((m = h.match(/^#\/nuevo\/([a-z]+)(?:\/(\d+))?$/)) && TIPOS.indexOf(m[1]) >= 0) return vEditor(m[1], null, m[2] ? Number(m[2]) : null);
    if ((m = h.match(/^#\/doc\/(\d+)\/editar$/))) return vEditorDe(Number(m[1]));
    if ((m = h.match(/^#\/doc\/(\d+)$/))) return vDoc(Number(m[1]));
    if (h === "#/clientes") return vClientes();
    if (h === "#/ejemplos" && CONF.panel.separar_ejemplos) return vEjemplos();
    if ((m = h.match(/^#\/cliente\/(\d+)$/))) return vCliente(Number(m[1]));
    if (h === "#/ajustes") return vAjustes();
    var web = CONF.secciones || {};
    if (h === "#/noticias" && yo.rol === "admin" && web.noticias) return vNoticias();
    if (h === "#/suscriptores" && yo.rol === "admin" && web.boletin) return vSuscriptores();
    location.replace("#/");
  }

  /* ---------- la cuenta que se recuerda en este aparato ----------
     Solo el nombre y el usuario. Nunca la contraseña ni el rol. «No soy yo» la borra. */
  /* cuenta:inicio */
  var CLAVE_CUENTA = "panel-cuenta", CLAVE_SALIDA = "panel-salida";
  function cuenta() {
    try {
      var c = JSON.parse(localStorage.getItem(CLAVE_CUENTA) || "null");
      return c && typeof c.usuario === "string" && c.usuario && typeof c.nombre === "string" ? c : null;
    } catch (e) { return null; }
  }
  function guardarCuenta(u, nombre) {
    try { localStorage.setItem(CLAVE_CUENTA, JSON.stringify({ usuario: u.usuario, nombre: nombre || sinNota(u.nombre) })); } catch (e) { /* sin almacenamiento */ }
  }
  // Lo que dejó la persona anterior y saldría puesto a la siguiente. Los borradores no: van por usuario y no se borran.
  function olvidarRastro() { olvidarPersona(); quitar(CLAVE_ASESOR); }
  function recordarCuenta(u, mantener) {
    var antes = cuenta();
    if (antes && antes.usuario !== u.usuario) olvidarRastro();
    if (mantener) {
      quitar(CLAVE_PRESTADO);
      guardarCuenta(u, persona());
      return;
    }
    // Equipo prestado: nada de esta persona queda, ni lo que ya estaba guardado. La cuenta de otra persona no se toca.
    try {
      localStorage.setItem(CLAVE_PRESTADO, "1");
      localStorage.removeItem(CLAVE_PERSONA); localStorage.removeItem(CLAVE_ASESOR);
      if (antes && antes.usuario === u.usuario) localStorage.removeItem(CLAVE_CUENTA);
    } catch (e) { /* sin almacenamiento */ }
  }
  function olvidarCuenta() { olvidarRastro(); try { localStorage.removeItem(CLAVE_CUENTA); } catch (e) { /* nada */ } }
  /* cuenta:fin */

  // Cargar la página de nuevo es la forma segura de que no quede nada de la cuenta anterior ni a la vista ni en memoria.
  function reiniciar() { history.replaceState(null, "", location.pathname + "#/entrar"); location.reload(); }
  window.addEventListener("storage", function (e) { if (e.key === CLAVE_SALIDA && e.newValue && yo) reiniciar(); });

  function salirDelPanel(b) {
    b.disabled = true;
    api("salir", { method: "POST", body: {} }).then(function () {
      if (!prestado()) guardarCuenta(yo, persona());
      olvidarPersona();
      try { localStorage.setItem(CLAVE_SALIDA, String(Date.now())); } catch (e) { /* nada */ }
      reiniciar();
    }).catch(function (e) { b.disabled = false; aviso(e.message + " Su sesión sigue abierta."); });
  }

  /* ---------- entrar ---------- */

  // Selector iPhone / Android / Computadora del módulo «Instalar aplicación».
  function selectorApp() {
    var n = el("div");
    if (window.InstalarApp) window.InstalarApp.selector(n);
    return n;
  }

  var recordarElegido = true;   // «Mantener mi sesión» viene encendido

  // Avisa debajo de la casilla si las mayúsculas están activadas.
  function avisoMayusculas(campo) {
    var p = el("p", { class: "mayus", role: "status" });
    var mirar = function (e) { if (e.getModifierState) p.textContent = e.getModifierState("CapsLock") ? "Tiene las mayúsculas activadas." : ""; };
    ["keydown", "keyup", "mousedown"].forEach(function (n) { campo.addEventListener(n, mirar); });
    campo.addEventListener("blur", function () { p.textContent = ""; });
    return p;
  }
  function botonVer(campos, controla) {
    var b = el("button", { class: "clave-ver", type: "button", "aria-controls": controla, "aria-pressed": "false", text: "Mostrar", onclick: function () {
      var m = campos[0].type === "password";
      campos.forEach(function (c) { c.type = m ? "text" : "password"; });
      b.textContent = m ? "Ocultar" : "Mostrar"; b.setAttribute("aria-pressed", String(m));
    } });
    return b;
  }
  // El mensaje de error de una casilla va debajo de ella.
  function falloEn(campo, lugar, msg) {
    vaciar(lugar);
    if (!msg) { campo.removeAttribute("aria-invalid"); return; }
    campo.setAttribute("aria-invalid", "true");
    lugar.append(el("p", { class: "campo-error", role: "alert", text: msg }));
  }

  /** El formulario de entrada. `op.fija` = cuenta conocida (solo se escribe la contraseña). */
  function formEntrada(op) {
    var fija = op.fija;
    var usuario = el("input", { class: "entrada", id: "usuario", name: "username", type: "text", autocomplete: "username", autocapitalize: "off", autocorrect: "off", spellcheck: "false", enterkeyhint: "next", "aria-describedby": "e-usuario", value: fija ? fija.usuario : "", readonly: !!fija, tabindex: fija ? "-1" : null });
    var clave = el("input", { class: "entrada", id: "clave", name: "password", type: "password", autocomplete: "current-password", autocapitalize: "off", autocorrect: "off", spellcheck: "false", enterkeyhint: "go", "aria-describedby": "e-clave" });
    var recordar = el("input", { type: "checkbox", id: "recordar", checked: recordarElegido });
    var eUsuario = el("div", { id: "e-usuario" }), eClave = el("div", { id: "e-clave" }), err = el("div");
    var btn = el("button", { class: "btn btn-marca", type: "submit", text: "Entrar" });
    var enviando = false, reloj = 0, bloqueadoPara = "";

    usuario.addEventListener("input", function () {
      falloEn(usuario, eUsuario, "");
      if (reloj && usuario.value.trim().toLowerCase() !== bloqueadoPara) { clearInterval(reloj); reloj = 0; vaciar(err); }
    });
    clave.addEventListener("input", function () { falloEn(clave, eClave, ""); });

    // Bloqueo por muchos intentos: se dice cuánto falta y se va actualizando.
    function contar(segundos) {
      var hasta = Date.now() + segundos * 1000, p = error("");
      vaciar(err).append(p);
      bloqueadoPara = usuario.value.trim().toLowerCase();
      var paso = function () {
        var s = Math.ceil((hasta - Date.now()) / 1000);
        if (s <= 0) { clearInterval(reloj); reloj = 0; vaciar(err); return; }
        var min = Math.ceil(s / 60);
        var t = "Por seguridad, la entrada está en pausa. " + (s > 60 ? "Faltan " + min + " minutos." : "Falta menos de 1 minuto.");
        if (p.textContent !== t) p.textContent = t;
      };
      clearInterval(reloj); reloj = setInterval(paso, 1000); paso();
    }

    var quien = fija ? el("div", { class: "ent-cuenta" },
      el("span", { class: "ent-inicial", "aria-hidden": "true", text: (primerNombre(fija.nombre) || fija.usuario).charAt(0).toUpperCase() }),
      el("span", { class: "ent-quien" }, el("strong", { text: fija.nombre || fija.usuario }), el("span", { text: "Usuario: " + fija.usuario })),
      el("button", { type: "button", class: "btn-texto", text: "No soy yo", onclick: op.noSoyYo })) : null;

    var olvido = el("p", { class: "ayuda ent-olvido", id: "olvido", hidden: true, text: "El Administrador se la restablece en Ajustes, Usuarios, con «Nueva contraseña», y le pasa una nueva. Si el Administrador es usted, escriba a quien le instaló el panel." });
    var bOlvido = el("button", { type: "button", class: "btn-texto ent-olvide", "aria-expanded": "false", "aria-controls": "olvido", text: "¿Olvidó su contraseña?", onclick: function () {
      olvido.hidden = !olvido.hidden; bOlvido.setAttribute("aria-expanded", String(!olvido.hidden));
    } });

    var f = el("form", { class: "pila ent-form", novalidate: true, method: "post", action: "/admin", onsubmit: function (e) {
      e.preventDefault();
      if (enviando) return;
      vaciar(err);
      var u = usuario.value.trim(), c = clave.value;
      falloEn(usuario, eUsuario, u ? "" : "Escriba su usuario.");
      falloEn(clave, eClave, c ? "" : "Escriba su contraseña.");
      if (!u) { usuario.focus(); return; }
      if (!c) { clave.focus(); return; }
      enviando = true; recordarElegido = recordar.checked;
      btn.disabled = true; btn.textContent = "Entrando…"; btn.classList.add("cargando-btn"); f.setAttribute("aria-busy", "true");
      var libre = function () { enviando = false; btn.disabled = false; btn.textContent = "Entrar"; btn.classList.remove("cargando-btn"); f.removeAttribute("aria-busy"); };
      api("entrar", { method: "POST", body: { usuario: u, clave: c, recordar: recordar.checked } }).then(function (d) {
        return op.listo(d.usuario);
      }).catch(function (e2) {
        libre();
        if (e2.datos && e2.datos.espera) { contar(e2.datos.espera); return; }
        err.append(error(e2.message));
        if (e2.estado === 401) { clave.setAttribute("aria-invalid", "true"); if (!fija) usuario.setAttribute("aria-invalid", "true"); clave.focus(); clave.select(); }
      });
    } },
      quien,
      el("div", { class: "campo" + (fija ? " ent-oculto" : "") }, el("label", { for: "usuario", text: "Usuario" }), usuario, eUsuario),
      el("div", { class: "campo" }, el("label", { for: "clave", text: "Contraseña" }), el("div", { class: "clave-caja" }, clave, botonVer([clave], "clave")), avisoMayusculas(clave), eClave),
      el("label", { class: "ent-recordar", for: "recordar" }, recordar, el("span", null, el("strong", { text: "Mantener mi sesión en este dispositivo" }), el("span", { text: "Dura 30 días. Desmárquelo si el equipo es prestado: no se guarda su nombre." }))),
      err, btn, bOlvido, olvido);

    // Con el teclado del teléfono abierto, el botón «Entrar» queda a la vista.
    var vv = window.visualViewport;
    var aLaVista = function () {
      if (!vv || !f.isConnected) return;
      if (!f.contains(document.activeElement)) return;
      var sobra = btn.getBoundingClientRect().bottom + 12 - (vv.offsetTop + vv.height);
      if (sobra > 0) (f.closest("dialog") || window).scrollBy(0, sobra);
    };
    if (vv) vv.addEventListener("resize", aLaVista);
    return {
      nodo: f,
      enfocar: function () { (fija || usuario.value ? clave : usuario).focus({ preventScroll: true }); },
      limpiar: function () { if (vv) vv.removeEventListener("resize", aLaVista); clearInterval(reloj); },
    };
  }

  function marcaEntrada(etiqueta) {
    return el("div", { class: "ent-marca" },
      el(etiqueta, { class: "tit", text: CONF.panel.nombre }),
      el("div", { class: "mini-ruta", "aria-hidden": "true" }, CADENA.map(function (t, i) { return el("span", { class: "mr-p" + (i === 3 ? " mr-fin" : ""), icono: i === 3 ? "avion" : null }, el("b", { class: "mr-nom", text: CORTO[t] })); })),
      el("p", { class: "ent-desc", text: "Los documentos de " + AG.nombre_corto + ", con su formato y listos para enviar." }));
  }

  var destino = null;   // a dónde iba cuando la sesión ya estaba vencida al abrir: { hash, usuario }

  function vEntrar() {
    var v = pantalla();
    var c = cuenta(), nombre = c ? primerNombre(persona() || c.nombre) : "";
    var form = formEntrada({
      fija: c ? { usuario: c.usuario, nombre: persona() || c.nombre } : null,
      noSoyYo: function () { olvidarCuenta(); destino = null; pintar(); },
      listo: function (u) {
        recordarCuenta(u, recordarElegido);
        return iniciar(destino && destino.usuario === u.usuario ? destino.hash : "#/");
      },
    });
    alSalir(form.limpiar);
    v.classList.add("v-entrar");
    v.append(el("div", { class: "entrar-caja" },
      marcaEntrada("h1"),
      el("div", { class: "ent-cuerpo" },
        el("h2", { class: "ent-saludo", text: nombre ? "Hola, " + nombre : "Entre a su cuenta" }),
        form.nodo)),
      el("section", { class: "ent-inst" }, el("h2", { class: "sub", text: "Instalar el panel" }), selectorApp()));
    setTimeout(form.enfocar, 50);
  }

  /* ---------- la sesión venció con algo a medias ----------
     No se cambia de pantalla: se tapa lo que había (queda intacto detrás, sin verse) y se pide solo la contraseña.
     Si entra la misma persona, sigue donde estaba. Si es otra, la página carga de cero. */
  var candado = null;
  function bloquear(leyendo) {
    if (candado || !yo) return;
    var nombre = persona() || sinNota(yo.nombre);
    recordarElegido = !prestado();   // si entró sin mantener, sigue desmarcado
    var form = formEntrada({
      fija: { usuario: yo.usuario, nombre: nombre },
      noSoyYo: function () { olvidarCuenta(); reiniciar(); },
      listo: function (u) {
        if (u.id !== yo.id) { recordarCuenta(u, recordarElegido); reiniciar(); return; }
        recordarCuenta(u, recordarElegido); desbloquear(u);
      },
    });
    var d = el("dialog", { class: "candado", "aria-labelledby": "candado-t" },
      el("div", { class: "entrar-caja" },
        marcaEntrada("p"),
        el("div", { class: "ent-cuerpo" },
          el("h2", { class: "ent-saludo", id: "candado-t", text: "Su sesión venció" }),
          el("p", { class: "linea", text: "Escriba su contraseña para seguir donde estaba." }),
          form.nodo)));
    candado = { nodo: d, form: form, hash: location.hash, leyendo: leyendo };
    d.addEventListener("cancel", function (e) { e.preventDefault(); });
    d.addEventListener("close", function () { if (candado && candado.nodo === d && d.isConnected) d.showModal(); });
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    document.body.classList.add("bloqueado");
    document.body.append(d);
    d.showModal();
    setTimeout(form.enfocar, 50);
  }
  function desbloquear(u) {
    var c = candado;
    if (!c) return;
    candado = null;
    yo = u;
    c.form.limpiar(); c.nodo.close(); c.nodo.remove();
    document.body.classList.remove("bloqueado");
    // Se vuelve a pintar solo si lo que falló fue cargar la pantalla; lo escrito en un formulario no se toca.
    var h = location.hash || "#/", deEscribir = /^#\/(nuevo|nueva-factura|factura|facturas|doc\/\d+\/editar|ajustes)/.test(h);
    if (location.hash !== c.hash || (c.leyendo && (!deEscribir || !app.querySelector("input,textarea,select")))) pintar();
    aviso("Listo. Siga donde estaba.");
  }

  /* ---------- listas de documentos ---------- */

  function chipTipo(t) { return el("span", { class: "tipo tipo-" + t, text: CORTO[t] }); }

  function filaDoc(d) {
    var monto = esFactura(d.tipo) ? el("span", { class: "fd-total", text: bs(d.total) }) : d.tipo === "voucher" ? null : d.tipo === "recibo" ? el("span", { class: "fd-total", text: din(d.total) }) : d.tipo === "proforma" || d.tipo === "comprobante"
      ? (d.saldo > 0.004 ? el("span", { class: "fd-saldo", text: "Debe " + din(d.saldo) }) : el("span", { class: "fd-pagado", text: "Pagado" }))
      : el("span", { class: "fd-total", text: din(d.total) });
    return el("a", { class: "fd" + (d.estado === "anulado" ? " anulado" : ""), href: "#/doc/" + d.id },
      el("span", { class: "fd-arriba" }, chipTipo(d.tipo), el("span", { class: "fd-num", text: d.numero }), d.estado === "anulado" ? el("span", { class: "fd-anulado", text: "Anulado" }) : null,
        el("span", { class: "fd-fecha", text: P.fecha(d.emision) })),
      el("span", { class: "fd-cli", text: d.cliente }),
      el("span", { class: "fd-abajo" }, el("span", { class: "fd-dest", text: d.destino }), monto));
  }

  function listaDocs(cont, docs, vacio) {
    vaciar(cont);
    if (!docs.length) { cont.append(el("p", { class: "vacio", text: vacio })); return; }
    cont.append(el("div", { class: "lista" }, docs.map(filaDoc)));
  }

  function buscador(ph, alBuscar) {
    var t;
    var inp = el("input", { class: "entrada", type: "search", placeholder: ph, "aria-label": ph, enterkeyhint: "search", autocomplete: "off",
      oninput: function () { clearTimeout(t); t = setTimeout(function () { alBuscar(inp.value.trim()); }, 260); } });
    return el("div", { class: "buscar", icono: "buscar" }, inp);
  }

  /* ---------- inicio ---------- */

  // La aplicación que se les envía a los clientes es la de la web pública, no el panel.
  function enviarApp() {
    var enlace = new URL(CONF.panel.web_app, location.origin).href;
    var texto = "Lleve " + AG.nombre_corto + " en su teléfono. Se instala desde esta página:";
    var porWhatsApp = function () { window.open("https://wa.me/?text=" + encodeURIComponent(texto + " " + enlace), "_blank", "noopener"); };
    if (navigator.share) navigator.share({ title: AG.nombre_corto, text: texto, url: enlace }).catch(function (e) { if (e && e.name !== "AbortError") porWhatsApp(); });
    else porWhatsApp();
  }

  function vInicio() {
    var v = pantalla();
    var quien = CONF.panel.personas ? persona() : sinNota(yo.nombre);
    v.append(el("div", { class: "hola" }, el("h1", { class: "tit", text: saludo() + (quien ? ", " + primerNombre(quien) : "") }),
      el("p", { class: "linea", text: yo.rol === "admin" ? "Usted ve todos los documentos de la agencia." : "Aquí ve los documentos que usted hace." }),
      quien && CONF.panel.personas ? el("button", { type: "button", class: "btn-texto", text: "Cambiar de persona", onclick: function () { olvidarPersona(); pintar(); } }) : null));
    if (!quien) v.append(preguntaPersona(pintar));
    v.append(el("div", { class: "nuevos" },
      el("a", { class: "nuevo nuevo-cot", href: "#/nuevo/cotizacion" },
        el("span", { class: "nuevo-ico", icono: "mas" }), el("span", { class: "nuevo-txt" }, el("strong", { text: NUEVO.cotizacion }), el("span", { text: "Paquetes y boletos" }))),
      ["proforma", "comprobante", "voucher"].map(function (t) {
        return el("a", { class: "nuevo nuevo-" + t, href: "#/nuevo/" + t }, el("span", { class: "nuevo-ico", icono: "mas" }), el("strong", { text: NUEVO[t] }));
      }),
      FACTURAS.length ? el("a", { class: "nuevo nuevo-factura", href: "#/nueva-factura" }, el("span", { class: "nuevo-ico", icono: "mas" }), el("strong", { text: "Nueva factura" })) : null));
    var sec = CONF.secciones || {}, web = (CONF.panel || {}).web, admin = yo.rol === "admin";
    if (web || (admin && (sec.noticias || sec.boletin))) {
      v.append(el("section", { class: "bloque" }, el("h2", { class: "sub", text: "Su página web" }),
        el("div", { class: "inst-bot" },
          // En pestaña aparte: el panel queda abierto, y en la aplicación instalada la web sale con su botón para cerrar y volver.
          web ? el("a", { class: "btn btn-borde", href: web, target: "_blank", rel: "noopener", text: "Ver mi web" }) : null,
          web && CONF.panel.web_app ? el("button", { type: "button", class: "btn btn-borde", text: "Enviar la app a mis clientes", onclick: enviarApp }) : null,
          admin && sec.noticias && !CONF.panel.requisitos ? el("a", { class: "btn btn-borde", href: "#/noticias", text: "Noticias" }) : null,
          admin && sec.boletin ? el("a", { class: "btn btn-borde", href: "#/suscriptores", text: "Suscriptores" }) : null)));
    }
    var pend = el("div", { class: "pendientes" });
    v.append(pend);
    api("pendientes").then(function (p) {
      var total = p.cobrar.reduce(function (s, x) { return s + x.saldo; }, 0);
      var grupo = function (titulo, items, dato, vacio) {
        var cuerpo = items.length ? el("ul", null, items.slice(0, 30).map(function (x) {
          return el("li", null, el("a", { href: "#/doc/" + x.id },
            el("span", { class: "pd-cli", text: x.cliente }), el("span", { class: "pd-dato", text: dato(x) }),
            el("span", { class: "pd-det", text: [x.numero, x.destino].filter(Boolean).join("   ") })));
        })) : el("p", { class: "ayuda", text: vacio });
        return el("details", { class: "pd" }, el("summary", null, el("span", { text: titulo }), el("strong", { text: String(items.length) })), cuerpo);
      };
      pend.append(el("h2", { class: "sub", text: "Pendiente" }),
        grupo("Saldos por cobrar" + (total > 0 ? ": " + din(total) : ""), p.cobrar, function (x) { return din(x.saldo); }, "Nadie debe nada."),
        grupo("Cotizaciones por vencer", p.vencen, function (x) { return "Vence " + P.fecha(x.fecha); }, "Ninguna vence en los próximos 3 días."),
        grupo("Salidas en 15 días", p.salidas, function (x) { return "Sale " + P.fecha(x.fecha); }, "No hay salidas confirmadas en estos 15 días."));
    }).catch(function (e) { pend.append(error(e.message)); });
    var res = el("div");
    var tit = el("h2", { class: "sub", text: "Últimos documentos" });
    v.append(buscador("Cliente, número o destino", function (q) {
      tit.textContent = q ? "Resultados" : "Últimos documentos";
      cargar(q);
    }), tit, res);
    function cargar(q) {
      vaciar(res); cargando(res);
      api("documentos?limite=" + (q ? 40 : 8) + (q ? "&q=" + encodeURIComponent(q) : "")).then(function (d) {
        listaDocs(res, d.documentos, q ? "No hay documentos con «" + q + "»." : "Todavía no hay documentos. Empiece con una cotización.");
      }).catch(function (e) { vaciar(res).append(error(e.message)); });
    }
    cargar("");
  }

  /* ---------- ejemplos, aparte de lo real ---------- */

  function esEjemplo(nombre) { return !!CONF.panel.separar_ejemplos && /\(ejemplo\)/i.test(nombre || ""); }
  function enlaceEjemplos() {
    return CONF.panel.separar_ejemplos ? el("a", { class: "btn btn-suave ver-ejemplos", href: "#/ejemplos", text: "Ver ejemplos" }) : null;
  }
  function vEjemplos() {
    var v = pantalla("Ejemplos", ["#/documentos", "Documentos"]);
    var docs = el("div"), cli = el("div");
    v.append(el("p", { class: "aviso-ejemplo", text: "Datos inventados para aprender a usar el panel. Solo se miran: no suman en los saldos ni gastan numeración." }),
      el("h2", { class: "sub", text: "Documentos de ejemplo" }), docs, el("h2", { class: "sub", text: "Clientes de ejemplo" }), cli);
    cargando(docs); cargando(cli);
    api("documentos?ejemplos=1&limite=100").then(function (d) { listaDocs(docs, d.documentos, "No hay documentos de ejemplo."); }).catch(function (e) { vaciar(docs).append(error(e.message)); });
    api("clientes?ejemplos=1").then(function (d) {
      vaciar(cli);
      cli.append(el("div", { class: "lista" }, d.clientes.map(function (c) { return el("a", { class: "fd", href: "#/cliente/" + c.id }, el("span", { class: "fd-cli", text: c.nombre })); })));
    }).catch(function (e) { vaciar(cli).append(error(e.message)); });
  }

  /* ---------- todos los documentos ---------- */

  function vDocumentos() {
    var v = pantalla("Documentos");
    var tipo = "", q = "";
    var res = el("div");
    var filtros = el("div", { class: "filtros", role: "group", "aria-label": "Tipo de documento" });
    [["", "Todos"]].concat(TIPOS.map(function (t) { return [t, CORTO[t]]; })).forEach(function (f) {
      filtros.append(el("button", { type: "button", class: "filtro", "aria-pressed": String(f[0] === tipo), text: f[1], onclick: function (e) {
        tipo = f[0];
        filtros.querySelectorAll(".filtro").forEach(function (b) { b.setAttribute("aria-pressed", String(b === e.currentTarget)); });
        cargar();
      } }));
    });
    v.append(buscador("Cliente, número o destino", function (x) { q = x; cargar(); }), filtros, res);
    if (enlaceEjemplos()) v.append(enlaceEjemplos());
    function cargar() {
      vaciar(res); cargando(res);
      api("documentos?limite=100" + (tipo ? "&tipo=" + tipo : "") + (q ? "&q=" + encodeURIComponent(q) : "")).then(function (d) {
        listaDocs(res, d.documentos, "No hay documentos con ese filtro.");
      }).catch(function (e) { vaciar(res).append(error(e.message)); });
    }
    cargar();
  }

  /* ---------- editor ---------- */

  // Formato de la agencia: bloques del viaje. El voucher de hotel conserva su formulario y solo carga los bloques.
  function esAgencia(tipo) { return DOCS[tipo].formato === "agencia"; }
  var TITULOS = (DOCS.comprobante && DOCS.comprobante.titulos) || [];
  var CAMPOS_AG = ["forma_pago", "condicion_pago", "solicitado_por", "orden_compra", "titulo_doc"];
  var LISTAS_AG = ["pasajeros", "vuelos", "hospedajes", "traslados", "actividades", "seguros", "esims"];
  var coma = function (n) { return n ? String(n).replace(".", ",") : ""; };
  function ponerBloques(m) {
    m.formato = 2;
    LISTAS_AG.forEach(function (k) { m[k] = m[k] || []; });
    CAMPOS_AG.forEach(function (k) { m[k] = m[k] || ""; });
    m.cuotas = m.cuotas || { inicial: "", dias: "" };
    m.modo_montos = m.modo_montos || "desglose";
    return m;
  }
  function idPax() { return "p" + Math.random().toString(36).slice(2, 10).padEnd(8, "0"); }
  function nombreDe(doc) { return (doc.datos && doc.datos.titulo_doc) || DOCS[doc.tipo].nombre || DOCS[doc.tipo].titulo; }

  // Asesor: lo escribe quien hace el documento ("Apellido, Nombre"); se recuerda el último en este navegador.
  var CLAVE_ASESOR = "documentos-ultimo-asesor";
  function ultimoAsesor() { try { return almacen().getItem(CLAVE_ASESOR) || ""; } catch (e) { return ""; } }
  function recordarAsesor(t) { try { t = String(t || "").trim(); if (t) almacen().setItem(CLAVE_ASESOR, t); } catch (e) { /* sin almacenamiento */ } }
  function sinNota(t) { return String(t || "").replace(/\s*\([^)]*\)/g, "").trim(); }
  function campoAsesor(obj, k, id) {
    var i = el("input", { class: "llenar", id: id, value: obj[k] || "", autocomplete: "off", autocapitalize: "words", placeholder: "Apellido, Nombre" });
    i.addEventListener("input", function () { obj[k] = i.value; });
    return i;
  }

  // Edades según el hotel (48zj): las de siempre, para Margarita no hay que tocar nada.
  function edadesDeSiempre() { return { adulto: 11, nino_de: 4, nino_a: 10, inf_de: 0, inf_a: 3 }; }
  function edadFuera(t) { return Number(t) > 17; }

  function modeloVacio(tipo) {
    var cfg = DOCS[tipo];
    var m = {
      emision: hoy(),
      cliente: { id: null, nombre: "", documento: "", telefono: "", correo: "", direccion: "", contacto: "" },
      viaje: { clase: "paquete", destino: "", ida: "", vuelta: "", noches: 0, nochesAMano: false, adultos: 2, ninos: 0, infantes: 0, hotel: "", regimen: "", traslados: "", vuelos: "", confirmacion: "" },
      incluye: [], no_incluye: [],
      renglones: cfg.montos ? [{ descripcion: "Paquete por adulto", cantidad: 2, precio: "", auto: "adultos" }] : [],
      bs: { mostrar: false, tasa: "" },
      validez_dias: cfg.validez_dias || 3,
      notas: "", asesor: ultimoAsesor(),
    };
    if (tipo === "comprobante" || tipo === "recibo") m.pago = { monto: "", fecha: hoy(), metodo: "", referencia: "" };
    if (tipo === "recibo") { m.concepto = ""; m.saldo_pendiente = ""; }
    if (tipo === "voucher") {
      m.voucher = {
        clase: "hospedaje", estatus: cfg.estatus || "", localizador: "", asesor: ultimoAsesor(), descripcion: "", habitacion: "", acomodacion: "", plan: "", incluye_hotel: "", direccion: "",
        hora_entrada: cfg.hora_entrada || "", hora_salida: cfg.hora_salida || "", montos: { mostrar: false, total: "", anticipo: "", limite: "" },
        edades: edadesDeSiempre(),
      };
    }
    if (esAgencia(tipo)) {
      ponerBloques(m);
      m.renglones = [{ codigo: "HTL", descripcion: "Paquete", cantidad: 2, precio: "", cantidad_nino: 0, precio_nino: "", auto: "adultos" }];
      m.condicion_pago = "Contado";
      if (tipo === "comprobante") m.titulo_doc = TITULOS[0] || "";
    }
    return m;
  }

  function modeloDe(doc) {
    var d = JSON.parse(JSON.stringify(doc.datos));
    var m = modeloVacio(doc.tipo);
    m.emision = doc.emision;
    m.cliente = Object.assign(m.cliente, d.cliente);
    m.viaje = Object.assign(m.viaje, d.viaje, { nochesAMano: true });
    m.incluye = d.incluye || []; m.no_incluye = d.no_incluye || [];
    m.renglones = (d.renglones || []).map(function (r) {
      return { codigo: r.codigo || "", descripcion: r.descripcion, cantidad: r.cantidad, precio: String(r.precio).replace(".", ","), cantidad_nino: r.cantidad_nino || 0, precio_nino: coma(r.precio_nino), auto: null };
    });
    if (d.formato === 2) {
      ponerBloques(m);
      LISTAS_AG.forEach(function (k) { m[k] = d[k] || []; });
      m.pasajeros.forEach(function (p) { p.id = p.id || idPax(); });
      CAMPOS_AG.forEach(function (k) { m[k] = d[k] || ""; });
      if (doc.tipo === "comprobante" && !m.titulo_doc) m.titulo_doc = TITULOS[0] || "";
      var q = d.cuotas || {}; m.cuotas = { inicial: coma(q.inicial), dias: coma(q.dias) };
      m.modo_montos = d.modo_montos === "uno" ? "uno" : "desglose";
    } else { delete m.formato; m.renglones.forEach(function (r) { delete r.cantidad_nino; delete r.precio_nino; }); }
    m.bs = { mostrar: !!(d.bs && d.bs.mostrar), tasa: d.bs && d.bs.tasa ? String(d.bs.tasa).replace(".", ",") : "" };
    if (m.bs.tasa) { m.bs.fecha = d.bs.fecha || doc.emision; m.bs.guardada = m.bs.tasa; }
    m.validez_dias = d.validez_dias != null ? d.validez_dias : m.validez_dias;
    m.notas = d.notas || "";
    m.asesor = d.asesor != null ? d.asesor : sinNota(doc.asesor);
    if (doc.tipo === "recibo") {
      m.pago = Object.assign({}, d.pago, { monto: coma(d.pago.monto) });
      m.concepto = d.concepto; m.saldo_pendiente = coma(d.saldo_pendiente);
    }
    if (doc.tipo === "voucher") {
      var w = d.voucher || { plan: d.viaje.regimen };
      m.voucher = Object.assign(m.voucher, { clase: "paquete" }, w);
      m.voucher.asesor = d.asesor != null ? d.asesor : sinNota(w.asesor || doc.asesor);
      var mm = w.montos || {};
      m.voucher.montos = { mostrar: !!mm.mostrar, total: coma(mm.total), anticipo: coma(mm.anticipo), limite: mm.limite || "" };
    }
    if (doc.tipo === "comprobante") {
      m.pago = Object.assign({}, d.pago, { monto: d.pago ? String(d.pago.monto).replace(".", ",") : "" });
      m.abonos_previos = d.abonos_previos || [];
    }
    if (doc.tipo === "proforma") m.abonos = d.abonos || [];
    m.incluyeManual = !!d.boleto_manual;
    return m;
  }

  function contenidoDe(m) {
    var w = m.voucher, extra = {};
    if (m.formato === 2) {
      extra.formato = 2;
      LISTAS_AG.concat(CAMPOS_AG).forEach(function (k) { extra[k] = m[k]; });
      extra.cuotas = { inicial: aNum(m.cuotas.inicial) || 0, dias: aNum(m.cuotas.dias) || 0 };
      extra.modo_montos = m.modo_montos;
    }
    return Object.assign(extra, {
      concepto: m.concepto, saldo_pendiente: aNum(m.saldo_pendiente),
      voucher: w ? Object.assign({}, w, { montos: { mostrar: w.montos.mostrar, total: aNum(w.montos.total), anticipo: aNum(w.montos.anticipo), limite: w.montos.limite } }) : undefined,
      cliente: m.cliente, viaje: m.viaje, incluye: m.incluye, no_incluye: m.no_incluye, boleto_manual: !!m.incluyeManual,
      renglones: m.renglones.map(function (r) { return { codigo: r.codigo, descripcion: r.descripcion, cantidad: aNum(r.cantidad), precio: aNum(r.precio), cantidad_nino: aNum(r.cantidad_nino) || 0, precio_nino: aNum(r.precio_nino) || 0 }; }),
      bs: { mostrar: m.bs.mostrar, tasa: aNum(m.bs.tasa), fecha: !m.bs.guardada ? m.emision : m.bs.tasa === m.bs.guardada ? m.bs.fecha : hoy() },
      validez_dias: m.validez_dias, notas: m.notas, asesor: m.voucher ? m.voucher.asesor : m.asesor,
      pago: m.pago ? { monto: aNum(m.pago.monto), fecha: m.pago.fecha, metodo: m.pago.metodo, referencia: m.pago.referencia } : undefined,
    });
  }

  // Boletos: qué dice "Incluye" según los vuelos (misma regla que src/boletos.js).
  var INCLUYE_BOLETO = ["Boleto aéreo ida y vuelta", "Boleto aéreo solo ida", "Solo boleto aéreo (lo especificado arriba)"];
  function vuelosDe(vuelos, p) { return vuelos.filter(function (x) { return !x.pax || !x.pax.length || x.pax.indexOf(p.id) >= 0; }); }
  function regresa(tramos) {
    var ciudad = function (s) { return norm(s).trim(); };
    return tramos.some(function (b, j) { return tramos.slice(0, j).some(function (a) { return ciudad(a.origen) && ciudad(a.origen) === ciudad(b.destino); }); });
  }
  function incluyeDeVuelos(vuelos, pasajeros, vuelta) {
    var hay = (vuelos || []).filter(function (x) { return x.origen || x.destino; });
    if (!hay.length) return INCLUYE_BOLETO[vuelta ? 0 : 1];
    var grupos = (pasajeros && pasajeros.length ? pasajeros.map(function (p) { return vuelosDe(hay, p); }) : [hay]).filter(function (g) { return g.length; });
    var si = grupos.filter(regresa).length;
    return INCLUYE_BOLETO[si === grupos.length ? 0 : si === 0 ? 1 : 2];
  }
  function boletoEn(lista) { return lista.filter(function (x) { return INCLUYE_BOLETO.indexOf(x) >= 0; })[0]; }

  function importeDe(r) { return cent(cent((aNum(r.cantidad) || 0) * (aNum(r.precio) || 0)) + cent((aNum(r.cantidad_nino) || 0) * (aNum(r.precio_nino) || 0))); }
  function totalDe(m) { return cent(m.renglones.reduce(function (s, r) { return s + importeDe(r); }, 0)); }

  function claveBorrador(tipo, id) { return "doc-borrador:" + yo.id + ":" + (id ? "id:" + id : tipo); }

  // 48zw: «Editar y agregarla» deja aquí los números que deben quedar asociados; los usa el editor al abrir.
  var refsPendientes = null;
  function vEditorDe(id) {
    var v = pantalla(null, ["#/doc/" + id, "Volver al documento"]);
    var c = cargando(v);
    api("documentos/" + id).then(function (d) {
      c.remove();
      if (d.documento.estado === "anulado") { v.append(error("Este documento está anulado. No se puede editar.")); return; }
      if (esFactura(d.documento.tipo)) {
        var datos = d.documento.datos, pend = refsPendientes;
        refsPendientes = null;
        if (pend && pend.id === id) datos = Object.assign({}, datos, { factura: Object.assign({}, datos.factura, { fact_ref: pend.refs, fact_rel: datos.factura.fact_rel || "paga" }) });
        return vFactura(d.documento.tipo, datos, d.documento);
      }
      vEditor(d.documento.tipo, d.documento);
    }).catch(function (e) { c.remove(); v.append(error(e.message)); });
  }

  function vEditor(tipo, doc, clienteId) {
    var cfg = DOCS[tipo];
    var v = pantalla(null, doc ? ["#/doc/" + doc.id, "Volver al documento"] : ["#/", "Inicio"]);
    v.classList.add("v-editor");
    var clave = claveBorrador(tipo, doc && doc.id);
    var m = doc ? modeloDe(doc) : modeloVacio(tipo);
    var recuperado = false;
    try {
      var b = JSON.parse(localStorage.getItem(clave) || "null");
      if (b && b.m && (!doc || b.actualizado === doc.actualizado)) { m = b.m; recuperado = true; }
    } catch (e) { /* borrador dañado: se ignora */ }
    // Un borrador de antes del 48zg no trae el tipo de voucher.
    if (m.voucher && !m.voucher.clase) m.voucher.clase = doc ? (doc.datos.voucher && doc.datos.voucher.clase) || "paquete" : "hospedaje";

    if (m.voucher && !m.voucher.edades) m.voucher.edades = edadesDeSiempre();

    var tGuardar;
    function guardarBorrador() {
      clearTimeout(tGuardar);
      tGuardar = setTimeout(function () {
        try { localStorage.setItem(clave, JSON.stringify({ m: m, actualizado: doc ? doc.actualizado : null, cuando: Date.now() })); } catch (e) { /* sin espacio */ }
      }, 350);
    }
    function cambio() { ajustarIncluye(); calcular(); guardarBorrador(); }
    var dibujarIncluye = null;
    function ajustarIncluye() {
      if (m.formato !== 2 || m.viaje.clase !== "boletos" || tipo === "voucher" || tipo === "recibo") return;
      var actual = boletoEn(m.incluye);
      var nuevo = (m.incluyeManual && actual) || incluyeDeVuelos(m.vuelos, m.pasajeros, m.viaje.vuelta);
      if (nuevo === actual) return;
      m.incluye = [nuevo].concat(m.incluye.filter(function (x) { return INCLUYE_BOLETO.indexOf(x) < 0; }));
      if (dibujarIncluye) dibujarIncluye();
    }

    // Campos enlazados al modelo.
    function entrada(obj, k, props) {
      props = props || {};
      var tag = props.multi ? "textarea" : "input";
      var n = el(tag, Object.assign({ class: "llenar" + (props.clase ? " " + props.clase : ""), value: obj[k] == null ? "" : String(obj[k]) }, props.attrs || {}));
      n.addEventListener("input", function () { obj[k] = n.value; if (props.alCambiar) props.alCambiar(n.value); cambio(); });
      return n;
    }
    var nId = 0;
    // Tipo de habitación (48zc-b): selector con la lista de la agencia; "Otro" abre un campo de texto.
    // Un valor guardado que no está en la lista (categoría vieja) se muestra en "Otro" sin reescribirlo.
    function tipoHabitacion(obj, k, ops) {
      var OTRO = "Otro", base = (ops || []).filter(function (o) { return o !== OTRO; });
      var v = obj[k] == null ? "" : String(obj[k]);
      var esOtro = v !== "" && base.indexOf(v) < 0;
      var sel = el("select", { class: "llenar", "aria-label": "Tipo de habitación" }, el("option", { value: "", text: "Elija una opción" }),
        base.map(function (o) { return el("option", { value: o, text: o }); }), el("option", { value: OTRO, text: OTRO }));
      sel.value = esOtro ? OTRO : v;
      var txt = el("input", { class: "llenar", value: esOtro ? v : "", placeholder: "Escriba el tipo de habitación", autocomplete: "off", maxlength: "60", "aria-label": "Otro tipo de habitación", hidden: !esOtro });
      sel.addEventListener("change", function () {
        txt.hidden = sel.value !== OTRO;
        if (sel.value === OTRO) { obj[k] = txt.value; txt.focus(); } else obj[k] = sel.value;
        cambio();
      });
      txt.addEventListener("input", function () { obj[k] = txt.value; cambio(); });
      return el("div", { class: "tipo-hab" }, sel, txt);
    }
    function fila(etq, control, props) {
      props = props || {};
      var id = "c" + (++nId);
      var ctrl = control.tagName === "INPUT" || control.tagName === "TEXTAREA" || control.tagName === "SELECT" ? control : control.querySelector("input,textarea,select");
      if (ctrl && !ctrl.id) ctrl.id = id;
      if (ctrl && props.oblig) ctrl.setAttribute("aria-required", "true");
      return el("div", { class: "fila" + (props.ancha ? " ancha" : "") + (props.clase ? " " + props.clase : "") },
        el(ctrl ? "label" : "span", { class: "fijo" + (props.oblig ? " oblig" : ""), for: ctrl ? ctrl.id : null, text: etq }), control);
    }

    var nodos = {};
    function calcular() {
      if (nodos.total) {
        var t = totalDe(m);
        nodos.total.textContent = din(t);
        m.renglones.forEach(function (r, i) { if (nodos.imp && nodos.imp[i]) nodos.imp[i].textContent = NUM.format(importeDe(r)); });
        if (nodos.bs) {
          var tasa = aNum(m.bs.tasa);
          nodos.bs.textContent = m.bs.mostrar && tasa ? "Bs. " + NUM.format(t * tasa) : "";
        }
        if (nodos.saldo) {
          var ab = abonadoDe();
          nodos.abonado.textContent = din(ab);
          nodos.saldo.textContent = din(t - ab);
        }
      }
      if (nodos.cuotas) {
        var pct = aNum(m.cuotas.inicial) || 0, tt = totalDe(m);
        nodos.cuotas.textContent = pct > 0 && pct < 100 && tt > 0
          ? P.lineasCuotas(tt, pct, aNum(m.cuotas.dias) || 0, m.bs.mostrar ? aNum(m.bs.tasa) || 0 : 0, din, bs).join(" ")
          : "Escriba el porcentaje de la inicial y se calculan solos la inicial y el resto.";
      }
      if (nodos.valida) nodos.valida.textContent = m.emision ? P.fecha(P.sumarDias(m.emision, Number(m.validez_dias) || 0)) : "";
    }
    function abonadoDe() {
      if (tipo === "proforma") return (m.abonos || []).reduce(function (s, a) { return s + a.monto; }, 0);
      if (tipo === "comprobante") return (m.abonos_previos || []).reduce(function (s, a) { return s + a.monto; }, 0) + (aNum(m.pago.monto) || 0);
      return 0;
    }

    var ag = m.formato === 2 && esAgencia(tipo);
    var hoja = el("article", { class: "hoja hoja-" + tipo }), h1Hoja;
    // Cada sección va en un paso del formulario.
    var NOMBRES_PASO = ["Cliente", "Viaje", "Servicios", "Montos", "Revisar"], paso = 0, pasos = [];
    function enPaso(n, sec) { sec.setAttribute("data-paso", n); hoja.append(sec); return sec; }

    // Cabecera de la hoja: igual que el PDF.
    var emision = el("input", { class: "llenar llenar-chico", id: "f-emision", type: "date", value: m.emision, max: "2100-12-31" });
    emision.addEventListener("input", function () { m.emision = emision.value || hoy(); cambio(); });
    var meta = el("dl", { class: "hoja-meta" },
      el("div", null, el("dt", { text: tipo === "voucher" ? CONF.etiquetas_voucher.numero : E.numero }), doc ? el("dd", { class: "hoja-num", text: doc.numero }) : el("dd", { class: "hoja-num-nuevo", text: "Se asigna al guardar" })),
      el("div", null, el("dt", null, el("label", { for: "f-emision", text: E.emision })), el("dd", null, emision)));
    if (tipo !== "voucher") {
      var inAses = campoAsesor(m, "asesor", "f-asesor");
      inAses.addEventListener("input", cambio);
      meta.append(el("div", null, el("dt", null, el("label", { for: "f-asesor", text: E.asesor })), el("dd", null, inAses)));
    }
    if (tipo === "cotizacion") {
      var dias = el("input", { class: "llenar llenar-dias", type: "number", inputmode: "numeric", min: "0", max: "90", value: String(m.validez_dias), id: "f-validez" });
      dias.addEventListener("input", function () { m.validez_dias = Math.max(0, Math.min(90, Number(dias.value) || 0)); cambio(); });
      nodos.valida = el("span", { class: "hoja-valida" });
      meta.append(el("div", null, el("dt", null, el("label", { for: "f-validez", text: E.valida_hasta })),
        el("dd", { class: "dd-validez" }, dias, el("span", { class: "fijo-chico", text: "días" }), nodos.valida)));
    }
    hoja.append(el("header", { class: "hoja-cab" },
      el("div", { class: "hoja-ag" },
        el("img", { class: "hoja-logo", src: CONF.pdf.logo, alt: AG.nombre_corto, width: CONF.pdf.logo_ancho, height: CONF.pdf.logo_alto }),
        el("p", { class: "hoja-ag-txt" }, el("span", { text: AG.direccion }), el("span", { text: (AG.telefonos || []).join("   ") }))),
      el("div", { class: "hoja-tit" }, h1Hoja = el("h1", { text: ag ? cfg.nombre || cfg.titulo : tipo === "voucher" ? P.tituloVoucher(cfg, m.voucher) : cfg.titulo }), meta)));

    if (recuperado) {
      var nota = el("div", { class: "nota" }, el("p", { text: "Recuperamos lo que dejó a medio llenar en este equipo." }),
        el("button", { type: "button", class: "btn-texto", text: "Empezar de cero", onclick: function () {
          localStorage.removeItem(clave); doc ? vEditor(tipo, doc) : vEditor(tipo, null, clienteId);
        } }));
      v.append(nota);
    }
    v.append(el("p", { class: "ayuda ayuda-hoja", text: "Los textos en gris son fijos del formato. Usted solo llena los recuadros. Lo marcado con * es obligatorio." }));

    var propio = tipo === "voucher" || tipo === "recibo";
    var ligado = tipo === "recibo" && doc && doc.origen_id;

    // Cliente.
    var sug = el("div", { class: "sugerencias", role: "listbox", hidden: true });
    var sugDoc = el("div", { class: "sugerencias", role: "listbox", hidden: true });
    var cDoc = entrada(m.cliente, "documento", { attrs: { autocomplete: "off", autocapitalize: "characters" } });
    var cContacto = entrada(m.cliente, "contacto", { attrs: { autocomplete: "off", autocapitalize: "words", placeholder: "Si es distinta del titular" } });
    var cTel = entrada(m.cliente, "telefono", { attrs: { type: "tel", inputmode: "tel", autocomplete: "off" } });
    var cCorreo = entrada(m.cliente, "correo", { attrs: { type: "email", inputmode: "email", autocomplete: "off", autocapitalize: "off" } });
    var cNombre = entrada(m.cliente, "nombre", { attrs: { autocomplete: "off", autocapitalize: "words", "aria-autocomplete": "list", role: "combobox", "aria-expanded": "false" }, alCambiar: function () { m.cliente.id = null; } });
    sugerirClientes(cDoc, sugDoc, true, function (c) { elegir(c); });
    sugerirClientes(cNombre, sug, false, function (c) { elegir(c); });
    function elegir(c) {
      m.cliente = { id: c.id, nombre: c.nombre, documento: c.documento || "", telefono: c.telefono || "", correo: c.correo || "", contacto: c.contacto || "" };
      cContacto.value = m.cliente.contacto;
      m.cliente.direccion = c.direccion || ""; if (cDir) cDir.value = m.cliente.direccion;
      cNombre.value = m.cliente.nombre; cDoc.value = m.cliente.documento; cTel.value = m.cliente.telefono; cCorreo.value = m.cliente.correo;
      sug.hidden = true; sugDoc.hidden = true; cambio();
      aviso("Datos de " + c.nombre + " cargados.");
    }
    var secCliente = (el("section", { class: "hoja-sec" }, el("h2", { class: "sec-tit", text: E.seccion_cliente }),
      el("div", { class: "rejilla" },
        fila(tipo === "voucher" ? CONF.etiquetas_voucher.titular : E.cliente, el("div", { class: "con-sug" }, cNombre, sug), { ancha: true, oblig: true }),
        fila(E.documento, el("div", { class: "con-sug" }, cDoc, sugDoc)), fila(E.telefono, cTel), fila(E.correo, cCorreo, { ancha: true }),
        fila("Persona de contacto (opcional)", cContacto, { ancha: true }))));
    var cDir = null;
    if (!ligado) enPaso(0, secCliente);
    function lista(obj, k, ops) {
      var id = "dl" + (++nId);
      return el("div", null, entrada(obj, k, { attrs: { list: id, autocomplete: "off", placeholder: "Elija o escriba" } }), el("datalist", { id: id }, ops.map(function (o) { return el("option", { value: o }); })));
    }
    if (ag) {
      cDir = entrada(m.cliente, "direccion", { attrs: { autocomplete: "off" } });
      secCliente.querySelector(".rejilla").append(fila("Dirección", cDir, { ancha: true }));
      var rp = el("div", { class: "rejilla" });
      if (tipo === "comprobante" && TITULOS.length) {
        var seg = el("div", { class: "segmento segmento-envuelve", role: "radiogroup", "aria-label": "Título del documento" });
        TITULOS.forEach(function (o) {
          seg.append(el("button", { type: "button", role: "radio", "aria-checked": String(m.titulo_doc === o), text: o, onclick: function (e) {
            m.titulo_doc = o; seg.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-checked", String(b === e.currentTarget)); }); cambio();
          } }));
        });
        rp.append(fila("Título del documento", seg, { ancha: true }));
      }
      rp.append(fila("Forma de pago", lista(m, "forma_pago", L.metodos_pago)), fila("Condición de pago", lista(m, "condicion_pago", L.condicion_pago || [])),
        fila("Solicitado por (opcional)", entrada(m, "solicitado_por", { attrs: { autocomplete: "off" } })), fila("Orden de compra (opcional)", entrada(m, "orden_compra", { attrs: { autocomplete: "off" } })));
      enPaso(0, el("section", { class: "hoja-sec" }, el("h2", { class: "sec-tit", text: "Condiciones de pago" }), rp));
    }

    var V = m.viaje;
    function contador(k, etq) {
      var n = el("output", { class: "cont-n", text: String(V[k]) });
      var mover = function (d) {
        V[k] = Math.max(0, Math.min(99, (V[k] || 0) + d));
        n.textContent = String(V[k]);
        // Los renglones "por adulto" y "por niño" siguen a la cantidad de pasajeros mientras no se toquen a mano.
        m.renglones.forEach(function (r) { if (r.auto === k) r.cantidad = V[k]; });
        if (k === "ninos" && ag) m.renglones.forEach(function (r) { if (r.auto === "adultos") r.cantidad_nino = V.ninos; });
        if (k === "ninos" && V.ninos > 0 && cfg.montos && !ag && !m.renglones.some(function (r) { return r.auto === "ninos"; }) && m.renglones.some(function (r) { return r.auto === "adultos"; })) {
          m.renglones.push({ descripcion: "Paquete por niño", cantidad: V.ninos, precio: "", auto: "ninos" });
        }
        if (cfg.montos) pintarRenglones();
        cambio();
      };
      return el("div", { class: "contador" }, el("span", { class: "cont-etq", text: etq }),
        el("button", { type: "button", class: "cont-b", "aria-label": "Quitar " + etq.toLowerCase(), icono: "menos", onclick: function () { mover(-1); } }),
        n, el("button", { type: "button", class: "cont-b", "aria-label": "Sumar " + etq.toLowerCase(), icono: "mas", onclick: function () { mover(1); } }));
    }

    var destinoInp = null;
    if (!propio) {
    // Viaje.
    var clase = el("div", { class: "segmento", role: "radiogroup", "aria-label": E.tipo_viaje });
    [["paquete", "Paquete"], ["boletos", "Boletos"]].forEach(function (o) {
      clase.append(el("button", { type: "button", role: "radio", "aria-checked": String(V.clase === o[0]), text: o[1], onclick: function (e) {
        if (V.clase === "boletos" && o[0] !== "boletos") { m.incluye = m.incluye.filter(function (x) { return INCLUYE_BOLETO.indexOf(x) < 0; }); m.incluyeManual = false; }
        V.clase = o[0];
        clase.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-checked", String(b === e.currentTarget)); });
        segunClase(); cambio(); if (dibujarIncluye) dibujarIncluye();
      } }));
    });
    var noches = el("input", { class: "llenar llenar-chico", type: "number", inputmode: "numeric", min: "0", max: "365", value: V.noches ? String(V.noches) : "" });
    noches.addEventListener("input", function () { V.noches = Number(noches.value) || 0; V.nochesAMano = true; cambio(); });
    function fechasCambian() {
      if (!V.nochesAMano && V.ida && V.vuelta && V.vuelta >= V.ida) { V.noches = diasEntre(V.ida, V.vuelta); noches.value = String(V.noches); }
    }
    var ida = entrada(V, "ida", { attrs: { type: "date", max: "2100-12-31" }, clase: "llenar-chico", alCambiar: function () { if (vuelta.value && vuelta.value < ida.value) { vuelta.value = ""; V.vuelta = ""; } vuelta.min = ida.value; fechasCambian(); } });
    var vuelta = entrada(V, "vuelta", { attrs: { type: "date", max: "2100-12-31", min: V.ida || null, "data-antes": "la fecha de regreso no puede ser antes de la salida." }, clase: "llenar-chico", alCambiar: fechasCambian });

    function conLista(obj, k, opciones, ph) {
      var id = "dl" + (++nId);
      var inp = entrada(obj, k, { attrs: { list: id, autocomplete: "off", placeholder: ph || "" } });
      return el("div", null, inp, el("datalist", { id: id }, opciones.map(function (o) { return el("option", { value: o }); })));
    }

    var secViaje = el("section", { class: "hoja-sec" }, el("h2", { class: "sec-tit", text: E.seccion_viaje }));
    var rej = el("div", { class: "rejilla" });
    destinoInp = entrada(V, "destino", { attrs: { autocomplete: "off", autocapitalize: "words" } });
    var filaVuelta = fila(E.vuelta, vuelta), filaNoches = fila(E.noches, noches);
    // Boletos: sin noches y con el regreso opcional.
    function segunClase() {
      var b = V.clase === "boletos";
      filaNoches.hidden = b;
      filaVuelta.querySelector("label").textContent = E.vuelta + (b ? " (opcional)" : "");
    }
    segunClase();
    if (tipo === "voucher") rej.append(fila(E.confirmacion, entrada(V, "confirmacion", { attrs: { autocomplete: "off", autocapitalize: "characters" }, clase: "llenar-codigo" }), { ancha: true }));
    poner(rej, [
      fila(E.tipo_viaje, clase, { ancha: true }),
      fila(E.destino, destinoInp, { ancha: true, oblig: true }),
      fila(E.ida, ida), filaVuelta, filaNoches,
      fila(E.pasajeros, el("div", { class: "contadores" }, contador("adultos", "Adultos"), contador("ninos", "Niños"), contador("infantes", "Infantes")), { ancha: true }),
      ag ? null : [fila(E.hotel, entrada(V, "hotel", { attrs: { autocomplete: "off", autocapitalize: "words" } }), { ancha: true }),
        fila(E.regimen, conLista(V, "regimen", L.regimen, "Elija o escriba")),
        fila(E.traslados, conLista(V, "traslados", L.traslados, "Elija o escriba")),
        fila(E.vuelos, entrada(V, "vuelos", { multi: true, attrs: { rows: "3", placeholder: "Aerolínea, ruta, fechas y horas (si aplica)" } }), { ancha: true })]]);
    secViaje.append(rej);
    enPaso(1, secViaje);
    if (ag) seccionesViaje();

    // Incluye / no incluye: se arma con un toque.
    function opciones(k, base, titulo) {
      var caja = el("div", { class: "opciones" });
      function dibujar() {
        vaciar(caja);
        var todas = base.slice();
        m[k].forEach(function (x) { if (todas.indexOf(x) < 0) todas.push(x); });
        if (k === "incluye" && ag && V.clase === "boletos") {
          todas = todas.filter(function (x) { return INCLUYE_BOLETO.indexOf(x) < 0; });
          caja.append(el("div", { class: "segmento segmento-envuelve boleto-incluye", role: "radiogroup", "aria-label": "Boleto incluido" }, INCLUYE_BOLETO.map(function (o) {
            return el("button", { type: "button", role: "radio", "aria-checked": String(m.incluye.indexOf(o) >= 0), text: o, onclick: function () {
              m.incluyeManual = true;
              m.incluye = [o].concat(m.incluye.filter(function (x) { return INCLUYE_BOLETO.indexOf(x) < 0; }));
              dibujar(); cambio();
            } });
          })));
        }
        todas.forEach(function (o) {
          var on = m[k].indexOf(o) >= 0;
          caja.append(el("button", { type: "button", class: "opc", "aria-pressed": String(on), icono: on ? "listo" : null, onclick: function () {
            var i = m[k].indexOf(o);
            if (i >= 0) m[k].splice(i, 1); else m[k].push(o);
            dibujar(); cambio();
          } }, el("span", { text: o })));
        });
        var otro = el("input", { class: "llenar llenar-otro", placeholder: "Otro…", "aria-label": "Agregar otro a " + titulo, enterkeyhint: "done" });
        var agregar = function () { var t = otro.value.trim(); if (t && m[k].indexOf(t) < 0) { m[k].push(t); dibujar(); cambio(); } else otro.value = ""; };
        otro.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); agregar(); } });
        caja.append(el("span", { class: "otro" }, otro, el("button", { type: "button", class: "otro-b", "aria-label": "Agregar", icono: "mas", onclick: agregar })));
      }
      dibujar();
      if (k === "incluye") dibujarIncluye = dibujar;
      return el("div", { class: "opc-grupo" }, el("h3", { class: "fijo-sub", text: titulo }), caja);
    }
    enPaso(2, el("section", { class: "hoja-sec" }, el("div", { class: "dos" }, opciones("incluye", L.incluye, E.incluye), opciones("no_incluye", L.no_incluye, E.no_incluye))));

    }
    if (tipo === "voucher") seccionesVoucher();
    if (tipo === "recibo") seccionRecibo();

    // Pago recibido (comprobante).
    if (tipo === "comprobante") {
      var metodo = el("div", { class: "segmento segmento-envuelve", role: "radiogroup", "aria-label": "Método de pago" });
      L.metodos_pago.forEach(function (o) {
        metodo.append(el("button", { type: "button", role: "radio", "aria-checked": String(m.pago.metodo === o), text: o, onclick: function (e) {
          m.pago.metodo = o;
          metodo.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-checked", String(b === e.currentTarget)); });
          cambio();
        } }));
      });
      var secPago = el("section", { class: "hoja-sec" }, el("h2", { class: "sec-tit", text: E.recibimos }),
        el("div", { class: "rejilla" },
          fila("Monto recibido (" + M.simbolo + ")", entrada(m.pago, "monto", { attrs: { inputmode: "decimal", autocomplete: "off", placeholder: "0,00" }, clase: "llenar-monto" }), { oblig: true }),
          fila("Fecha del pago", entrada(m.pago, "fecha", { attrs: { type: "date", max: hoy() }, clase: "llenar-chico" })),
          fila("Método", metodo, { ancha: true }),
          fila("Referencia", entrada(m.pago, "referencia", { attrs: { autocomplete: "off" } }), { ancha: true })));
      if (m.abonos_previos && m.abonos_previos.length) {
        secPago.append(el("p", { class: "ayuda", text: "Pagos anteriores: " + m.abonos_previos.map(function (a) { return din(a.monto) + " (" + P.fecha(a.fecha) + ")"; }).join(", ") + "." }));
      }
      enPaso(3, secPago);
    }

    // Montos.
    var cajaRenglones = el("div", { class: "renglones" });
    function pintarRenglones() {
      vaciar(cajaRenglones);
      nodos.imp = [];
      m.renglones.forEach(function (r, i) {
        var desc = entrada(r, "descripcion", { attrs: { "aria-label": E.descripcion + " del renglón " + (i + 1), placeholder: E.descripcion, autocapitalize: "sentences" } });
        var cant = entrada(r, "cantidad", { attrs: { "aria-label": E.cantidad, inputmode: "numeric", "data-max": "999" }, clase: "llenar-cant", alCambiar: function () { r.auto = null; } });
        var prec = entrada(r, "precio", { attrs: { "aria-label": E.precio + " en " + M.simbolo, inputmode: "decimal", placeholder: "0,00" }, clase: "llenar-monto" });
        nodos.imp[i] = el("output", { class: "imp" });  // sin símbolo: la etiqueta ya dice la moneda
        var arriba = desc, nino = null;
        if (ag) {
          var cod = el("select", { class: "llenar llenar-cod", "aria-label": "Código del renglón " + (i + 1) },
            (L.codigos || []).map(function (k) { return el("option", { value: k, text: k + "  " + ((CONF.codigos || {})[k] || "") }); }));
          cod.value = r.codigo || (L.codigos || [""])[0]; r.codigo = cod.value;
          cod.addEventListener("change", function () { r.codigo = cod.value; cambio(); });
          arriba = el("div", { class: "renglon-arriba" }, cod, desc);
          nino = el("div", { class: "renglon-nino" },
            el("label", { class: "rn" }, el("span", { class: "fijo-chico", text: "Niños" }), entrada(r, "cantidad_nino", { attrs: { inputmode: "numeric", "data-max": "999" }, clase: "llenar-cant", alCambiar: function () { r.auto = null; } })),
            el("label", { class: "rn" }, el("span", { class: "fijo-chico", text: "Precio niño " + M.simbolo }), entrada(r, "precio_nino", { attrs: { inputmode: "decimal", placeholder: "0,00" }, clase: "llenar-monto" })));
          nino.hidden = m.modo_montos === "uno" || !(V.ninos > 0 || aNum(r.precio_nino) > 0);
        }
        cajaRenglones.append(el("div", { class: "renglon" }, arriba,
          el("div", { class: "renglon-nums" },
            el("label", { class: "rn" }, el("span", { class: "fijo-chico", text: E.cantidad }), cant),
            el("label", { class: "rn rn-precio" }, el("span", { class: "fijo-chico", text: E.precio + " " + M.simbolo }), prec),
            el("span", { class: "rn rn-imp" }, el("span", { class: "fijo-chico", text: E.importe + " " + M.simbolo }), nodos.imp[i]),
            el("button", { type: "button", class: "icono-btn quitar", "aria-label": "Quitar renglón " + (i + 1), icono: "cerrar", onclick: function () { m.renglones.splice(i, 1); pintarRenglones(); cambio(); } })), nino));
      });
      calcular();
    }
    // Dos modos: un solo renglón con el total, o un renglón por boleto o pasajero. Lo escrito en cada modo se conserva al pasar de uno a otro.
    function pasarA(modo) {
      if (m.modo_montos === modo) return;
      m["pila_" + m.modo_montos] = JSON.parse(JSON.stringify(m.renglones));
      var guardada = m["pila_" + modo];
      if (guardada && guardada.length) m.renglones = guardada;
      else if (modo === "uno") {
        var total = totalDe(m), primero = m.renglones[0] || {};
        var n = V.adultos + V.ninos + V.infantes;
        var txt = m.renglones.length === 1 && primero.descripcion ? primero.descripcion
          : (V.clase === "boletos" ? "Boletos aéreos" : "Paquete turístico") + (n > 1 ? ", " + n + " pasajeros" : "");
        m.renglones = [{ codigo: primero.codigo || "", descripcion: txt, cantidad: 1, precio: total > 0 ? String(total).replace(".", ",") : "", cantidad_nino: 0, precio_nino: "", auto: null }];
      }
      m.modo_montos = modo;
      pintarRenglones(); cambio();
    }
    if (cfg.montos) {
      pintarRenglones();
      nodos.total = el("output", { class: "tot-v" });
      var tot = el("dl", { class: "totales" }, el("div", { class: "tot-total" }, el("dt", { text: E.total }), el("dd", null, nodos.total)));
      if (cfg.pagos) {
        nodos.abonado = el("output"); nodos.saldo = el("output");
        tot.append(el("div", null, el("dt", { text: E.abonado }), el("dd", null, nodos.abonado)),
          el("div", { class: "tot-saldo" }, el("dt", { text: E.saldo }), el("dd", null, nodos.saldo)));
      }
      var bsCaja = el("div", { class: "bs" });
      var tasa = entrada(m.bs, "tasa", { attrs: { inputmode: "decimal", "data-tasa": "", placeholder: "0,00", "aria-label": "Tasa del día en bolívares por dólar" }, clase: "llenar-monto" });
      var tasaFila = el("div", { class: "bs-tasa", hidden: !m.bs.mostrar }, el("label", { class: "fijo", text: "Tasa del día (Bs. por dólar)" }), tasa,
        el("span", { class: "bs-eq" }, el("span", { class: "fijo-chico", text: E.equivalente }), (nodos.bs = el("output"))));
      var chk = el("input", { type: "checkbox", checked: m.bs.mostrar, id: "f-bs" });
      chk.addEventListener("change", function () { m.bs.mostrar = chk.checked; tasaFila.hidden = !chk.checked; if (chk.checked) tasa.focus(); cambio(); });
      bsCaja.append(el("label", { class: "interruptor", for: "f-bs" }, chk, el("span", { text: "Mostrar el equivalente en bolívares" })), tasaFila);
      var selModo = null;
      if (ag && tipo !== "comprobante") {
        selModo = el("div", { class: "segmento segmento-envuelve", role: "radiogroup", "aria-label": "Cómo se arman los montos" });
        [["uno", "Un solo renglón con el total"], ["desglose", "Desglosar"]].forEach(function (o) {
          selModo.append(el("button", { type: "button", role: "radio", "aria-checked": String(m.modo_montos === o[0]), text: o[1], onclick: function () {
            pasarA(o[0]);
            selModo.querySelectorAll("button").forEach(function (b, i) { b.setAttribute("aria-checked", String(["uno", "desglose"][i] === m.modo_montos)); });
          } }));
        });
      }
      enPaso(3, el("section", { class: "hoja-sec" }, el("h2", { class: "sec-tit", text: E.seccion_montos }), selModo, cajaRenglones,
        el("button", { type: "button", class: "btn-texto agregar", icono: "mas", onclick: function () {
          m.renglones.push({ codigo: "", descripcion: "", cantidad: 1, precio: "", cantidad_nino: 0, precio_nino: "", auto: null }); pintarRenglones(); cambio();
          var ult = cajaRenglones.querySelectorAll(".renglon"); ult = ult[ult.length - 1]; if (ult) ult.querySelector("input").focus();
        } }, el("span", { text: "Agregar renglón" })),
        tot, bsCaja));
      if (ag && tipo === "cotizacion") enPaso(3, el("section", { class: "hoja-sec" }, el("h2", { class: "sec-tit", text: "Plan de cuotas (opcional)" }), el("div", { class: "rejilla" },
        fila("Inicial (%)", entrada(m.cuotas, "inicial", { attrs: { inputmode: "numeric", "data-max": "100", placeholder: "Ej.: 60" }, clase: "llenar-chico" })),
        fila("Cancelar el resto (días antes)", entrada(m.cuotas, "dias", { attrs: { inputmode: "numeric", "data-max": "365", placeholder: "Ej.: 20" }, clase: "llenar-chico" })),
        el("div", { class: "fila ancha" }, el("span", { class: "fijo", text: "Desglose" }), (nodos.cuotas = el("p", { class: "cuotas-vivo", "aria-live": "polite" }))))));
    }

    // Pagos registrados (proforma): solo se muestran; se agregan con "Registrar pago".
    if (tipo === "proforma") {
      var ps = el("section", { class: "hoja-sec" }, el("h2", { class: "sec-tit", text: E.seccion_pagos }));
      if (m.abonos && m.abonos.length) {
        ps.append(el("ul", { class: "pagos" }, m.abonos.map(function (a) {
          return el("li", null, el("span", { text: P.fecha(a.fecha) + "  " + (a.metodo || "") + (a.referencia ? ", ref. " + a.referencia : "") }), el("strong", { text: din(a.monto) }));
        })));
      } else ps.append(el("p", { class: "ayuda", text: "Todavía no hay pagos. Después de guardar, use «Registrar pago» y sale el comprobante." }));
      enPaso(3, ps);
    }

    function metodos(obj) {
      var g = el("div", { class: "segmento segmento-envuelve", role: "radiogroup", "aria-label": "Forma de pago" });
      L.metodos_pago.forEach(function (o) {
        g.append(el("button", { type: "button", role: "radio", "aria-checked": String(obj.metodo === o), text: o, onclick: function (e) {
          obj.metodo = o;
          g.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-checked", String(b === e.currentTarget)); });
          cambio();
        } }));
      });
      return g;
    }

    // Pasajeros, vuelos, hoteles, traslados y actividades: cada bloque aparece solo si se agrega.
    var pintarVuelos = null;
    function seccionesViaje() {
      m.pasajeros.forEach(function (p) { p.id = p.id || idPax(); });
      var fecha = { type: "date", max: "2100-12-31" }, hora = { type: "time" };
      var fichas = [];
      var dl = el("datalist", { id: "dl-fichas" });
      api("hoteles").then(function (d) { fichas = d.hoteles; fichas.forEach(function (h) { dl.append(el("option", { value: h.nombre })); }); }).catch(function () { /* sin fichas */ });
      function bloque(n, k, titulo, uno, campos, nuevo) {
        var caja = el("div", { class: "bloques" });
        function pintar() {
          vaciar(caja);
          m[k].forEach(function (obj, i) {
            var rej = el("div", { class: "rejilla" }), puestos = {};
            var noches = el("output", { class: "hoja-valida" });
            var calc = function () {
              if (k !== "hospedajes") return;
              if (puestos.salida) { if (obj.entrada) puestos.salida.min = P.sumarDias(obj.entrada, 1); else puestos.salida.removeAttribute("min"); puestos.salida.setAttribute("data-antes", "la salida debe ser posterior a la entrada."); }
              var d = obj.entrada && obj.salida ? diasEntre(obj.entrada, obj.salida) : null;
              noches.textContent = d === null ? "Se calculan con las fechas" : d > 0 ? P.estadia(d) : "La salida debe ser posterior a la entrada";
              noches.classList.toggle("mal", d !== null && d <= 0);
            };
            campos.forEach(function (c) {
              var key = c[0], o = c[2] || {};
              if (o.cat) { var cc = comboCatalogo(obj, key, o.cod, o.cat, { cambio: cambio }); puestos[key] = cc.querySelector("input"); rej.append(fila(c[1], cc, { ancha: o.ancha })); return; }
              var inp = entrada(obj, key, { multi: o.multi, attrs: Object.assign({ autocomplete: "off" }, o.attrs || {}), alCambiar: function (t) {
                if (key === "hotel") {
                  var h = fichas.filter(function (x) { return norm(x.nombre).trim() === norm(t).trim(); })[0];
                  if (h) [["descripcion", h.descripcion], ["incluye", h.incluye], ["direccion", h.direccion], ["hora_entrada", h.entrada], ["hora_salida", h.salida]].forEach(function (p) {
                    if (p[1]) { obj[p[0]] = p[1]; puestos[p[0]].value = p[1]; }
                  });
                }
                calc();
              } });
              puestos[key] = inp;
              if (k === "actividades" && key === "nombre") inp.setAttribute("data-titulo-act", String(i));
              var ctrl = inp;
              if (o.tipoHab) ctrl = tipoHabitacion(obj, key, L.habitaciones);
              if (o.ops) { var id = "dl" + (++nId); inp.setAttribute("list", id); ctrl = el("div", null, inp, el("datalist", { id: id }, o.ops.map(function (x) { return el("option", { value: x }); }))); }
              rej.append(fila(c[1], ctrl, { ancha: o.ancha, oblig: ["hospedajes.hotel", "actividades.nombre", "seguros.aseguradora", "esims.proveedor"].indexOf(k + "." + key) >= 0 }));
            });
            if (k === "hospedajes") { rej.append(fila(E.noches, noches, { ancha: true })); calc(); }
            if (k === "vuelos" && m.pasajeros.length) rej.append(fila("Pasajeros de este vuelo", quienes(obj), { ancha: true }));
            if ((k === "seguros" || k === "esims") && m.pasajeros.length) rej.append(fila(k === "seguros" ? "Pasajeros cubiertos" : "Pasajeros con esta eSIM", quienes(obj, true), { ancha: true }));
            if (k === "seguros") {
              var dias = el("output", { class: "hoja-valida" });
              puestos.hasta.setAttribute("data-antes", "la fecha final no puede ser antes de la inicial.");
              var calcS = function () {
                if (obj.desde) puestos.hasta.min = obj.desde; else puestos.hasta.removeAttribute("min");
                var dd = obj.desde && obj.hasta ? diasEntre(obj.desde, obj.hasta) + 1 : null;
                dias.textContent = dd === null ? "Se calculan con las fechas" : dd > 0 ? dd + (dd === 1 ? " día" : " días") : "La fecha final debe ser posterior a la inicial";
                dias.classList.toggle("mal", dd !== null && dd <= 0);
              };
              puestos.desde.addEventListener("input", calcS); puestos.hasta.addEventListener("input", calcS);
              rej.append(fila("Días de cobertura", dias, { ancha: true })); calcS();
            }
            if ((k === "seguros" || k === "esims") && cfg.montos) {
              rej.append(el("div", { class: "fila ancha" }, el("button", { type: "button", class: "btn-texto agregar", icono: "mas", onclick: function () {
                var mt = aNum(obj.monto);
                if (!(mt > 0)) { aviso("Escriba primero el monto."); return; }
                var quien = k === "seguros" ? obj.aseguradora : obj.proveedor;
                m.renglones.push({ codigo: k === "seguros" ? "SEG" : "SIM", descripcion: (k === "seguros" ? "Seguro de viaje" : "eSIM") + (quien ? ", " + quien : ""), cantidad: 1, precio: String(mt).replace(".", ","), cantidad_nino: 0, precio_nino: "", auto: null });
                pintarRenglones(); cambio(); aviso("Quedó en los montos del documento.");
              } }, el("span", { text: "Pasar el monto al detalle de montos" }))));
            }
            caja.append(el("fieldset", { class: "bloque-item" }, el("legend", { text: uno + " " + (i + 1) }), rej,
              el("button", { type: "button", class: "btn-texto btn-rojo", text: "Quitar " + (uno === "eSIM" ? uno : uno.toLowerCase()), onclick: function () {
                var quitado = m[k].splice(i, 1)[0];
                if (k === "pasajeros") m.vuelos.forEach(function (x) { x.pax = (x.pax || []).filter(function (id) { return id !== quitado.id; }); });
                pintar(); cambio();
              } })));
          });
        }
        pintar();
        if (k === "vuelos") pintarVuelos = pintar;
        enPaso(n, el("section", { class: "hoja-sec" }, el("h2", { class: "sec-tit", text: titulo }), caja,
          el("button", { type: "button", class: "btn-texto agregar", icono: "mas", onclick: function () {
            m[k].push(nuevo ? nuevo() : {}); pintar(); cambio();
            var u = caja.lastElementChild; if (u) u.querySelector("input").focus();
          } }, el("span", { text: "Agregar " + (uno === "eSIM" ? uno : uno.toLowerCase()) }))));
      }
      // Quién va en cada vuelo. Sin marcar a nadie, es de todos.
      function quienes(vuelo, sinTickets) {
        var caja = el("div", { class: "quienes" });
        function dibujar() {
          var marcados = vuelo.pax || [];
          vaciar(caja).append(el("div", { class: "opciones" }, m.pasajeros.map(function (p, i) {
            var on = marcados.indexOf(p.id) >= 0;
            return el("button", { type: "button", class: "opc", "aria-pressed": String(on), icono: on ? "listo" : null, onclick: function () {
              vuelo.pax = on ? marcados.filter(function (id) { return id !== p.id; }) : marcados.concat(p.id);
              dibujar(); cambio();
            } }, el("span", { text: (p.nombre || "").trim() || "Pasajero " + (i + 1) }));
          })), el("p", { class: "ayuda", text: marcados.length ? "Solo para quienes están marcados." : "Sin marcar a nadie, es de todos." }),
          // El ticket electrónico se escribe aquí, después de recibir el pago. Es opcional y la cotización no lo muestra.
          sinTickets ? null : el("div", { class: "tickets" }, (marcados.length ? m.pasajeros.filter(function (p) { return marcados.indexOf(p.id) >= 0; }) : m.pasajeros).map(function (p, i) {
            vuelo.tickets = vuelo.tickets || {};
            var nom = (p.nombre || "").trim() || "Pasajero " + (m.pasajeros.indexOf(p) + 1);
            var inp = el("input", { class: "llenar", id: "tk-" + (++nId), value: vuelo.tickets[p.id] || "", autocomplete: "off", autocapitalize: "characters" });
            inp.addEventListener("input", function () { vuelo.tickets[p.id] = inp.value; cambio(); });
            return el("div", { class: "campo" }, el("label", { for: inp.id, text: "Ticket electrónico (opcional): " + nom }), inp);
          })));
        }
        dibujar();
        return caja;
      }
      v.append(dl);
      bloque(1, "pasajeros", "Pasajeros por nombre (opcional)", "Pasajero", [["nombre", "Nombre", { ancha: true }], ["documento", "Cédula o pasaporte"]], function () { return { id: idPax() }; });
      bloque(2, "vuelos", "Vuelos", "Vuelo", [["aerolinea", "Aerolínea", { cat: "aerolineas", cod: "aerolinea_cod" }], ["numero", "Número de vuelo"], ["origen", "Desde", { cat: "ciudades", cod: "origen_cod" }], ["destino", "Hasta", { cat: "ciudades", cod: "destino_cod" }], ["fecha", "Fecha", { attrs: fecha }],
        ["salida", "Salida", { attrs: hora }], ["llegada", "Llegada", { attrs: hora }], ["clase", "Clase", { ops: ["Clase económica", "Clase ejecutiva"] }], ["equipaje", "Equipaje", { ancha: true }]],
        function () { return { pax: [], tickets: {} }; });
      bloque(2, "hospedajes", "Hospedaje", "Hotel", [["hotel", E.hotel, { ancha: true, attrs: { list: "dl-fichas", placeholder: "Elija una ficha o escriba" } }],
        ["plan", "Categoría o plan", { ops: L.regimen }], ["habitacion", "Tipo de habitación", { tipoHab: true }], ["entrada", "Check-in", { attrs: fecha }], ["salida", "Check-out", { attrs: fecha }],
        ["hora_entrada", "Hora de entrada", { attrs: hora }], ["hora_salida", "Hora de salida", { attrs: hora }], ["descripcion", "Descripción", { multi: true, ancha: true }],
        ["incluye", "Incluye", { multi: true, ancha: true }], ["no_incluye", "No incluye", { multi: true, ancha: true }], ["direccion", "Dirección", { ancha: true }]],
        function () { return { entrada: V.ida, salida: V.vuelta, hora_entrada: DOCS.voucher.hora_entrada, hora_salida: DOCS.voucher.hora_salida }; });
      bloque(2, "traslados", "Traslados", "Traslado", [["ruta", "Ruta", { ancha: true }], ["vehiculo", "Vehículo (opcional)", { ancha: true }], ["fecha", "Fecha", { attrs: fecha }], ["hora", "Hora", { attrs: hora }], ["detalle", "Detalle", { multi: true, ancha: true }]]);
      bloque(2, "actividades", "Actividades por día", "Actividad", [["fecha", "Fecha", { attrs: fecha }], ["nombre", "Título (nombre del tour)", { ancha: true, attrs: { placeholder: "Ej.: Visita guiada al Palacio Real" } }], ["descripcion", "Descripción", { multi: true, ancha: true }]]);
      var SEC = CONF.secciones || {};
      var monto = { attrs: { inputmode: "decimal", placeholder: "0,00" } };
      if (SEC.seguro) bloque(2, "seguros", "Seguro de viaje", "Seguro", [["aseguradora", "Aseguradora"], ["plan", "Plan o cobertura", { attrs: { placeholder: "Ej.: Cobertura US$ 60.000" } }],
        ["destino", "Destino o región"], ["desde", "Desde", { attrs: fecha }], ["hasta", "Hasta", { attrs: fecha }],
        ["poliza", "Número de póliza o voucher (opcional)"], ["monto", "Monto (" + M.simbolo + ", opcional)", monto], ["notas", "Notas", { multi: true, ancha: true }]]);
      if (SEC.esim) bloque(2, "esims", "eSIM", "eSIM", [["proveedor", "Proveedor"], ["region", "País o región"], ["datos", "Datos incluidos", { attrs: { placeholder: "Ej.: 10 GB o Ilimitado" } }],
        ["dias", "Días de vigencia", { attrs: { inputmode: "numeric", "data-min": "1", "data-max": "365" } }], ["activacion", "Fecha de activación", { attrs: fecha }],
        ["codigo", "Código o número de la eSIM (opcional)"], ["monto", "Monto (" + M.simbolo + ", opcional)", monto], ["notas", "Notas", { multi: true, ancha: true }]]);
    }

    function seccionRecibo() {
      var fijo = ligado && !doc.datos.sumo;
      var rej = el("div", { class: "rejilla" },
        fila("Concepto", entrada(m, "concepto", { attrs: { autocomplete: "off", placeholder: "Ej.: Abono del paquete a Margarita" } }), { ancha: true, oblig: true }),
        fila("Monto (" + M.simbolo + ")", entrada(m.pago, "monto", { attrs: { inputmode: "decimal", autocomplete: "off", placeholder: "0,00", disabled: fijo ? "" : null }, clase: "llenar-monto" }), { oblig: true }),
        fila("Fecha", entrada(m.pago, "fecha", { attrs: { type: "date", max: hoy(), disabled: fijo ? "" : null }, clase: "llenar-chico" })));
      if (!fijo) poner(rej, [fila("Forma de pago", metodos(m.pago), { ancha: true }), fila("Referencia", entrada(m.pago, "referencia", { attrs: { autocomplete: "off" } }), { ancha: true })]);
      if (!ligado) rej.append(fila(E.saldo + " (" + M.simbolo + ")", entrada(m, "saldo_pendiente", { attrs: { inputmode: "decimal", autocomplete: "off", placeholder: "0,00" }, clase: "llenar-monto" })));
      var s = el("section", { class: "hoja-sec" }, el("h2", { class: "sec-tit", text: E.recibimos }), rej);
      if (ligado) s.append(el("p", { class: "ayuda", text: "Recibo ligado a " + (doc.datos.proforma || "un comprobante") + ": el cliente y el saldo salen de ahí." + (fijo ? " El pago ya estaba registrado y no se cambia desde aquí." : "") }));
      enPaso(3, s);
    }

    // Condiciones del voucher (48zg): se elige una plantilla, el texto se copia y se cambia solo para este voucher.
    function bloqueCondiciones(caja) {
      var w = m.voucher, plantillas = [];
      var buscar = function (id) { return plantillas.filter(function (p) { return p.id === id; })[0]; };
      var copia = function (p) { return { plantilla: p.id, titulo: p.titulo, notas: p.notas.slice(), texto: p.texto.slice() }; };
      var vacia = function (p) { return !p.notas.length && !p.texto.length; };
      var igual = function (a, b) { return a.notas.join("\n\n") === b.notas.join("\n\n") && a.texto.join("\n\n") === b.texto.join("\n\n"); };
      var sel = el("select", { class: "llenar", id: "f-plantilla", disabled: true });
      var sinTexto = el("p", { class: "plantilla-vacia", role: "status", hidden: true, text: cfg.aviso_plantilla_vacia || "Texto por cargar." });
      var tNotas = el("textarea", { class: "llenar", id: "f-cond-notas", rows: "4", disabled: true, placeholder: "Opcional" });
      var tTexto = el("textarea", { class: "llenar", id: "f-cond-texto", rows: "9", disabled: true });
      function marcar() { var p = buscar(sel.value); sinTexto.hidden = !(p && vacia(p)); }
      function pintar() { tNotas.value = w.condiciones.notas.join("\n\n"); tTexto.value = w.condiciones.texto.join("\n\n"); marcar(); }
      function escribir() { w.condiciones.notas = partes(tNotas.value); w.condiciones.texto = partes(tTexto.value); cambio(); }
      function llenarLista() {
        vaciar(sel);
        plantillas.forEach(function (p) { sel.append(el("option", { value: p.id, text: p.nombre })); });
        if (!buscar(w.condiciones.plantilla)) sel.append(el("option", { value: w.condiciones.plantilla, text: "Plantilla borrada" }));
        sel.value = w.condiciones.plantilla;
      }
      function aplicar(p) { w.condiciones = copia(p); sel.value = p.id; pintar(); cambio(); }
      tNotas.addEventListener("input", escribir);
      tTexto.addEventListener("input", escribir);
      sel.addEventListener("change", function () {
        var p = buscar(sel.value), antes = buscar(w.condiciones.plantilla);
        if (!p) return;
        if (!antes || igual(w.condiciones, antes)) { aplicar(p); return; }
        confirmar("¿Cambiar de plantilla?", "Se pierden los cambios que hizo en las condiciones de este voucher.", "Cambiar").then(function (si) {
          if (si) aplicar(p); else { sel.value = w.condiciones.plantilla; marcar(); }
        });
      });
      var bVolver = el("button", { type: "button", class: "btn-texto", text: "Volver al texto de la plantilla", disabled: true, onclick: function () {
        var p = buscar(sel.value);
        if (p) { aplicar(p); aviso("Quedó el texto de la plantilla " + p.nombre + "."); }
      } });
      var bGuardar = yo.rol !== "admin" ? null : el("button", { type: "button", class: "btn-texto", text: "Guardar como plantilla", disabled: true, onclick: function () {
        var p = buscar(sel.value);
        var f = areaDlg("p-nombre", "Nombre de la plantilla", p ? p.nombre : "");
        var err = el("div");
        var d = dialogo("Guardar como plantilla", el("div", { class: "pila" },
          el("p", { class: "ayuda", text: "Con el mismo nombre se reemplaza esa plantilla; con otro nombre se crea una nueva. Los vouchers ya hechos no cambian." }), f.caja, err), [
          el("button", { type: "button", class: "btn btn-marca", text: "Guardar plantilla", onclick: function () {
            var nombre = f.c.value.trim();
            vaciar(err);
            if (!nombre) { err.append(error("Póngale un nombre a la plantilla.")); return; }
            var ya = plantillas.filter(function (x) { return norm(x.nombre).trim() === norm(nombre).trim(); })[0];
            d.close();
            (ya ? confirmar("¿Reemplazar la plantilla?", "La plantilla " + ya.nombre + " pasará a tener este texto.", "Reemplazar") : Promise.resolve(true)).then(function (si) {
              if (!si) return;
              api("plantillas", { method: "PUT", body: { nombre: nombre, notas: w.condiciones.notas, texto: w.condiciones.texto } }).then(function (r) {
                return api("plantillas").then(function (l) {
                  plantillas = l.plantillas;
                  w.condiciones = copia(buscar(r.id));
                  llenarLista(); pintar(); cambio();
                  aviso("Plantilla guardada. Vale para los vouchers nuevos.");
                });
              }).catch(function (e) { aviso(e.message); });
            });
          } })]);
      } });
      poner(caja, [el("div", { class: "rejilla" },
        fila("Plantilla", sel, { ancha: true }),
        el("div", { class: "fila ancha" }, sinTexto),
        fila("Recuadros destacados (deje una línea en blanco entre uno y otro)", tNotas, { ancha: true }),
        fila("Texto de las condiciones (deje una línea en blanco entre párrafos)", tTexto, { ancha: true })),
        el("p", { class: "ayuda", text: "Lo que cambie aquí vale solo para este voucher. Si queda vacío, no se imprime." }),
        el("div", { class: "u-acc" }, bVolver, bGuardar)]);
      api("plantillas").then(function (r) {
        plantillas = r.plantillas;
        // Voucher nuevo: la primera plantilla (General). Guardado antes del 48zg: tenía la política completa de hotel.
        if (!w.condiciones) w.condiciones = copia(plantillas[0]);
        if (!w.condiciones.plantilla) w.condiciones.plantilla = (buscar("hotel") || plantillas[0]).id;
        llenarLista(); pintar();
        [sel, tNotas, tTexto, bVolver, bGuardar].forEach(function (n) { if (n) n.disabled = false; });
      }).catch(function (e) { caja.append(error(e.message)); });
    }

    function seccionesVoucher() {
      var EV = CONF.etiquetas_voucher, w = m.voucher, campos = {};
      function campo(obj, k, props) { return (campos[k] = entrada(obj, k, props)); }
      var noches = el("output", { class: "hoja-valida" });
      function calcNoches() {
        var n = V.ida && V.vuelta ? diasEntre(V.ida, V.vuelta) : 0;
        V.noches = Math.max(0, n);
        if (campos.vuelta) { if (V.ida) campos.vuelta.min = P.sumarDias(V.ida, 1); else campos.vuelta.removeAttribute("min"); }
        noches.textContent = V.ida && V.vuelta ? (n > 0 ? P.estadia(n) : "La salida debe ser posterior a la entrada") : "Se calculan con las fechas";
        noches.classList.toggle("mal", !!(V.ida && V.vuelta && n <= 0));
      }

      var fichas = [];
      var lista = el("datalist", { id: "dl-hoteles" });
      var bFicha = el("button", { type: "button", class: "btn-texto agregar", text: "Crear ficha de hotel", onclick: function () {
        dlgHotel(fichaDe(V.hotel) || { nombre: V.hotel, descripcion: w.descripcion, incluye: w.incluye_hotel, direccion: w.direccion, entrada: w.hora_entrada, salida: w.hora_salida }, function (h) {
          cargarFichas().then(function () { V.hotel = h.nombre; campos.hotel.value = h.nombre; usar(h); });
        });
      } });
      function fichaDe(n) { return fichas.filter(function (h) { return norm(h.nombre).trim() === norm(n).trim(); })[0]; }
      function rotulo() { bFicha.textContent = fichaDe(V.hotel) ? "Editar la ficha de este hotel" : "Crear ficha de hotel"; }
      function usar(h) {
        w.descripcion = h.descripcion; w.incluye_hotel = h.incluye; w.direccion = h.direccion;
        if (h.entrada) w.hora_entrada = h.entrada;
        if (h.salida) w.hora_salida = h.salida;
        ["descripcion", "incluye_hotel", "direccion", "hora_entrada", "hora_salida"].forEach(function (k) { campos[k].value = w[k]; });
        rotulo(); cambio();
      }
      function cargarFichas() {
        return api("hoteles").then(function (d) {
          fichas = d.hoteles; vaciar(lista);
          fichas.forEach(function (h) { lista.append(el("option", { value: h.nombre })); });
          rotulo();
        }).catch(function (e) { aviso(e.message); });
      }
      function conOpciones(obj, k, ops) {
        var id = "dl" + (++nId);
        return el("div", null, campo(obj, k, { attrs: { list: id, autocomplete: "off", placeholder: "Elija o escriba" } }), el("datalist", { id: id }, ops.map(function (o) { return el("option", { value: o }); })));
      }

      // Edades según el hotel (48zj). Solo cambian lo que se imprime: las cantidades no se recalculan.
      function grupoEdades() {
        var E = w.edades, entradas = [];
        var avisos = el("p", { class: "aviso-imp", role: "status" });
        function cruzan(a1, a2, b1, b2) {
          // Cada rango es [desde, hasta]; si falta un extremo queda abierto. En 0 o en blanco los dos, no se imprime y no cuenta.
          if ((!Number(a1) && !Number(a2)) || (!Number(b1) && !Number(b2))) return false;
          var hasta = function (t) { return Number(t) || 99; };
          return Number(a1) <= hasta(b2) && Number(b1) <= hasta(a2);
        }
        function revisar() {
          var t = [];
          if (entradas.some(function (i) { return edadFuera(i.value); })) t.push("Las edades van de 0 a 17 años.");
          if (cruzan(E.nino_de, E.nino_a, E.adulto, "")) t.push("Las edades de niños y adultos se cruzan. Revíselas antes de emitir.");
          if (cruzan(E.inf_de, E.inf_a, E.nino_de, E.nino_a)) t.push("Las edades de infantes y niños se cruzan. Revíselas antes de emitir.");
          if (cruzan(E.inf_de, E.inf_a, E.adulto, "")) t.push("Las edades de infantes y adultos se cruzan. Revíselas antes de emitir.");
          avisos.textContent = t.join(" ");
          avisos.hidden = !t.length;
        }
        function edad(k, etq) {
          var i = el("input", { class: "llenar edad-n", type: "text", inputmode: "numeric", pattern: "[0-9]*", maxlength: "2", autocomplete: "off", "aria-label": etq, value: E[k] == null ? "" : String(E[k]) });
          i.addEventListener("input", function () { i.value = i.value.replace(/\D/g, ""); E[k] = i.value; revisar(); cambio(); });
          entradas.push(i);
          return i;
        }
        function renglon(nombre, partes) { return el("div", { class: "edad-fila" }, [el("span", { class: "edad-quien", text: nombre })].concat(partes)); }
        function txt(t) { return el("span", { text: t }); }
        var caja = el("fieldset", { class: "edades" }, el("legend", { class: "fijo", text: "Edades según el hotel" }),
          el("p", { class: "ayuda", text: "Ponga 0 para no mostrar las edades." }),
          renglon("Adultos:", [txt("desde"), edad("adulto", "Adultos desde"), txt("años")]),
          renglon("Niños:", [txt("de"), edad("nino_de", "Niños desde"), txt("a"), edad("nino_a", "Niños hasta"), txt("años")]),
          renglon("Infantes:", [txt("de"), edad("inf_de", "Infantes desde"), txt("a"), edad("inf_a", "Infantes hasta"), txt("años")]),
          avisos);
        revisar();
        return caja;
      }

      var clase = el("div", { class: "segmento", role: "radiogroup", "aria-label": "Tipo de voucher" });
      [["hospedaje", "Hospedaje"], ["paquete", "Paquete"]].forEach(function (o) {
        clase.append(el("button", { type: "button", role: "radio", "aria-checked": String(w.clase === o[0]), text: o[1], onclick: function (e) {
          w.clase = o[0];
          clase.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-checked", String(b === e.currentTarget)); });
          h1Hoja.textContent = P.tituloVoucher(cfg, w); cambio();
        } }));
      });

      enPaso(1, el("section", { class: "hoja-sec" }, el("h2", { class: "sec-tit", text: "Datos del voucher" }), el("div", { class: "rejilla" },
        fila("Tipo de voucher", clase, { ancha: true }),
        fila(EV.estatus, conOpciones(w, "estatus", L.estatus || []), { ancha: true }),
        fila(EV.localizador, campo(w, "localizador", { attrs: { autocomplete: "off", autocapitalize: "characters" } })),
        fila(EV.asesor, campo(w, "asesor", { attrs: { autocomplete: "off", autocapitalize: "words", placeholder: "Apellido, Nombre" } })))));

      var hotel = campo(V, "hotel", { attrs: { list: "dl-hoteles", autocomplete: "off", autocapitalize: "characters", placeholder: "Elija una ficha o escriba" },
        alCambiar: function (t) { var h = fichaDe(t); if (h) usar(h); else rotulo(); } });
      destinoInp = hotel;
      var ida = campo(V, "ida", { attrs: { type: "date", max: "2100-12-31" }, clase: "llenar-chico", alCambiar: calcNoches });
      var vuelta = campo(V, "vuelta", { attrs: { type: "date", max: "2100-12-31" }, clase: "llenar-chico", alCambiar: calcNoches });
      enPaso(2, el("section", { class: "hoja-sec" }, el("h2", { class: "sec-tit", text: EV.hotel }), el("div", { class: "rejilla" },
        fila(EV.hotel, el("div", null, hotel, lista, bFicha), { ancha: true, oblig: true }),
        fila(EV.huespedes, el("div", { class: "contadores" }, contador("adultos", "Adultos"), contador("ninos", "Niños"), contador("infantes", "Infantes")), { ancha: true }),
        grupoEdades(),
        fila(EV.entrada, ida, { oblig: true }), fila(EV.hora_entrada, campo(w, "hora_entrada", { attrs: { type: "time" }, clase: "llenar-chico" })),
        fila(EV.salida, vuelta, { oblig: true }), fila(EV.hora_salida, campo(w, "hora_salida", { attrs: { type: "time" }, clase: "llenar-chico" })),
        fila(EV.noches, noches, { ancha: true }),
        fila(EV.habitacion, tipoHabitacion(w, "habitacion", L.habitaciones)),
        w.acomodacion ? fila("Acomodación (documento anterior)", campo(w, "acomodacion", { attrs: { autocomplete: "off" } })) : null,
        fila(EV.plan, conOpciones(w, "plan", L.regimen)),
        fila(EV.descripcion, campo(w, "descripcion", { multi: true, attrs: { rows: "5" } }), { ancha: true }),
        fila(EV.incluye, campo(w, "incluye_hotel", { multi: true, attrs: { rows: "9" } }), { ancha: true }),
        fila(EV.direccion, campo(w, "direccion", { multi: true, attrs: { rows: "2" } }), { ancha: true }))));

      var M2 = w.montos, resta = el("output", { class: "tot-v" });
      function calcResta() { resta.textContent = din((aNum(M2.total) || 0) - (aNum(M2.anticipo) || 0)); }
      var caja = el("div", { class: "rejilla", hidden: !M2.mostrar },
        fila(EV.total + " (" + M.simbolo + ")", entrada(M2, "total", { attrs: { inputmode: "decimal", placeholder: "0,00" }, clase: "llenar-monto", alCambiar: calcResta })),
        fila(EV.anticipo + " (" + M.simbolo + ")", entrada(M2, "anticipo", { attrs: { inputmode: "decimal", placeholder: "0,00" }, clase: "llenar-monto", alCambiar: calcResta })),
        fila(EV.resta, resta), fila("Fecha límite", entrada(M2, "limite", { attrs: { type: "date", max: "2100-12-31" }, clase: "llenar-chico" })));
      var chk = el("input", { type: "checkbox", id: "f-montos", checked: M2.mostrar });
      chk.addEventListener("change", function () { M2.mostrar = chk.checked; caja.hidden = !chk.checked; cambio(); });
      enPaso(3, el("section", { class: "hoja-sec" }, el("label", { class: "interruptor", for: "f-montos" }, chk, el("span", { text: "Mostrar montos" })), caja));
      calcNoches(); calcResta(); cargarFichas();
    }

    enPaso(4, el("section", { class: "hoja-sec" }, fila(E.notas, entrada(m, "notas", { multi: true, attrs: { rows: "3", placeholder: "Opcional" } }), { ancha: true })));
    if (tipo === "voucher") {
      var cond = el("div", { class: "cond-v" });
      enPaso(4, el("section", { class: "hoja-sec" }, el("h2", { class: "sec-tit", text: "Condiciones del servicio" }), cond));
      bloqueCondiciones(cond);
    } else if (!ag && cfg.condiciones && cfg.condiciones.length) {
      enPaso(4, el("section", { class: "hoja-sec hoja-cond" }, el("h2", { class: "sec-tit", text: E.condiciones }),
        el("ol", null, cfg.condiciones.map(function (c) { return el("li", { text: c }); }))));
    }
    // Vista previa: el mismo PDF que saldrá al guardar.
    var previa = el("div", { class: "paginas" });
    if (tipo !== "recibo") enPaso(4, el("section", { class: "hoja-sec" }, el("h2", { class: "sec-tit", text: "Vista previa" }), previa));
    var nPrevia = 0;
    function verPrevia() {
      if (tipo === "recibo") return;
      var n = ++nPrevia;
      vaciar(previa).append(el("p", { class: "cargando", text: "Preparando la vista previa…" }));
      api("previa", { method: "POST", body: { tipo: tipo, contenido: contenidoDe(m) } }).then(function (r) {
        return hacerPDF({ tipo: tipo, numero: doc ? doc.numero : tipo === "voucher" ? "Se asigna al guardar" : "(sin número)", emision: m.emision, asesor: "", estado: "activo", datos: r.datos });
      }).then(function (bytes) { if (n === nPrevia) return pintarPaginas(previa, bytes); })
        .catch(function (e) { if (n === nPrevia) vaciar(previa).append(el("p", { class: "nota", text: e.message || "No se pudo preparar la vista previa." })); });
    }
    hoja.append(el("footer", { class: "hoja-pie", text: CONF.pdf.pie }));
    v.append(hoja);
    calcular();

    var err = el("div", { class: "err-guardar" });
    var btn = el("button", { class: "btn btn-marca", type: "button", text: doc ? "Guardar cambios y ver PDF" : "Guardar y ver PDF", onclick: guardar });
    var bAtras = el("button", { type: "button", class: "btn btn-borde", text: "Atrás", onclick: function () { verPaso(pasos[pasos.indexOf(paso) - 1], true); } });
    var bSig = el("button", { type: "button", class: "btn btn-marca", text: "Siguiente", onclick: function () { verPaso(pasos[pasos.indexOf(paso) + 1], true); } });
    v.append(el("div", { class: "barra-guardar" }, err, el("div", { class: "barra-pasos" }, bAtras, bSig, btn)));
    pasos = [0, 1, 2, 3, 4].filter(function (n) { return hoja.querySelector('[data-paso="' + n + '"]'); });
    var guia = el("nav", { class: "pasos", "aria-label": "Pasos del documento" }, pasos.map(function (n) {
      return el("button", { type: "button", "data-ir": n, text: NOMBRES_PASO[n], onclick: function () { verPaso(n, true); } });
    }));
    v.insertBefore(guia, hoja);
    function verPaso(n, mover) {
      paso = n;
      hoja.querySelectorAll("[data-paso]").forEach(function (s) { s.hidden = Number(s.getAttribute("data-paso")) !== n; });
      if (n === 2 && pintarVuelos) pintarVuelos();
      guia.querySelectorAll("button").forEach(function (b) {
        if (Number(b.getAttribute("data-ir")) === n) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current");
      });
      var i = pasos.indexOf(n), ultimo = i === pasos.length - 1;
      hoja.querySelector(".hoja-cab").hidden = i > 0;
      bAtras.hidden = i === 0; bSig.hidden = ultimo; btn.hidden = !(ultimo || doc);
      if (mover) { guia.scrollIntoView({ block: "start" }); if (ultimo) verPrevia(); }
    }
    verPaso(pasos[0]);
    ajustarIncluye();

    if (clienteId && !recuperado) {
      api("clientes/" + clienteId).then(function (d) { elegir(d.cliente); }).catch(function () { /* sin cliente */ });
    }

    function guardar() {
      vaciar(err);
      var falta = !ligado && !m.cliente.nombre.trim() ? [cNombre, "Falta el nombre del cliente."]
        : !propio && !V.destino.trim() ? [destinoInp, "Falta el destino."]
        : tipo === "voucher" && !V.hotel.trim() ? [destinoInp, "Falta el hotel."]
        : tipo === "voucher" && !(V.ida && V.vuelta) ? [destinoInp, "Faltan las fechas de entrada y de salida."]
        : tipo === "voucher" && !(V.vuelta > V.ida) ? [destinoInp, "La fecha de salida debe ser posterior a la de entrada."] : null;
      if (!falta && tipo === "voucher" && m.voucher.edades && Object.keys(m.voucher.edades).some(function (k) { return edadFuera(m.voucher.edades[k]); })) falta = [document.querySelector(".edad-n"), "Las edades van de 0 a 17 años."];
      if (!falta && tipo === "recibo" && !(aNum(m.pago.monto) > 0)) falta = [null, "Escriba el monto recibido."];
      if (!falta && tipo === "recibo" && !m.concepto.trim()) falta = [null, "Escriba el concepto del pago."];
      if (!falta) (m.actividades || []).some(function (a, i) {
        if (String(a.nombre || "").trim() || !(String(a.fecha || "").trim() || String(a.descripcion || "").trim())) return false;
        falta = [document.querySelector("[data-titulo-act=\"" + i + "\"]"), "Falta el título de la actividad " + (i + 1) + ". Escriba el nombre del tour."]; return true;
      });
      if (!falta) falta = malo(hoja);
      if (falta) {
        err.append(error(falta[1]));
        if (falta[0]) { var s = falta[0].closest("[data-paso]"); if (s) verPaso(Number(s.getAttribute("data-paso"))); falta[0].focus(); falta[0].scrollIntoView({ block: "center" }); }
        return;
      }
      if (tipo === "comprobante" && !(aNum(m.pago.monto) > 0)) { err.append(error("Escriba el monto del pago recibido.")); return; }
      btn.disabled = true; btn.textContent = "Guardando…";
      var cuerpo = { tipo: tipo, emision: m.emision, contenido: contenidoDe(m) };
      recordarAsesor(cuerpo.contenido.asesor);
      (doc ? api("documentos/" + doc.id, { method: "PUT", body: cuerpo }) : api("documentos", { method: "POST", body: cuerpo })).then(function (r) {
        clearTimeout(tGuardar);
        localStorage.removeItem(clave);
        aviso(doc ? "Cambios guardados en " + r.numero + "." : CORTO[tipo] + " " + r.numero + (MASC[tipo] ? " guardado." : " guardada."));
        ir("#/doc/" + r.id);
      }).catch(function (e) {
        btn.disabled = false; btn.textContent = doc ? "Guardar cambios y ver PDF" : "Guardar y ver PDF";
        err.append(error(e.message + (e.estado >= 500 || !e.estado ? " Lo que escribió sigue guardado en este equipo." : "")));
      });
    }
  }

  /* ---------- recibo desde una proforma ---------- */

  function vReciboDe(id) {
    var v = pantalla("Recibo de pago", ["#/doc/" + id, "Volver a la proforma"]);
    var c = cargando(v);
    api("documentos/" + id).then(function (r) {
      c.remove();
      var p = r.documento, abonos = p.datos.abonos || [];
      var elegido = abonos.length ? abonos[abonos.length - 1].id : "";
      var concepto = el("input", { class: "llenar", id: "r-concepto", value: "Abono de su viaje" + (p.destino ? " a " + p.destino : ""), autocomplete: "off" });
      var monto = el("input", { class: "llenar llenar-monto", id: "r-monto", inputmode: "decimal", placeholder: "0,00", autocomplete: "off" });
      var fecha = el("input", { class: "llenar llenar-chico", id: "r-fecha", type: "date", value: hoy(), max: hoy() });
      var ref = el("input", { class: "llenar", id: "r-ref", autocomplete: "off" });
      var met = "";
      var metodo = el("div", { class: "segmento segmento-envuelve", role: "radiogroup", "aria-label": "Forma de pago" });
      L.metodos_pago.forEach(function (o) {
        metodo.append(el("button", { type: "button", role: "radio", "aria-checked": "false", text: o, onclick: function (e) {
          met = o; metodo.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-checked", String(x === e.currentTarget)); });
        } }));
      });
      var campo = function (para, etq, ctrl) { return el("div", { class: "campo" }, el(para ? "label" : "span", { class: para ? null : "etq", for: para, text: etq }), ctrl); };
      var formNuevo = el("div", { class: "pila", hidden: !!elegido },
        el("p", { class: "ayuda", text: "Se suma a la proforma. Saldo pendiente hoy: " + din(p.saldo) + "." }),
        campo("r-monto", "Monto recibido (" + M.simbolo + ")", monto), campo("r-fecha", "Fecha del pago", fecha),
        campo(null, "Forma de pago", metodo), campo("r-ref", "Referencia (opcional)", ref));
      var cuales = el("div", { class: "elegir-pago", role: "radiogroup", "aria-label": "Pago del recibo" });
      abonos.map(function (a) { return [a.id, din(a.monto), P.fecha(a.fecha) + (a.metodo ? ", " + a.metodo : "")]; })
        .concat(p.saldo > 0.004 ? [["", "Un pago nuevo", "Que todavía no está registrado"]] : [])
        .forEach(function (o) {
          cuales.append(el("button", { type: "button", role: "radio", "aria-checked": String(o[0] === elegido), onclick: function (e) {
            elegido = o[0]; formNuevo.hidden = !!elegido;
            cuales.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-checked", String(x === e.currentTarget)); });
          } }, el("strong", { text: o[1] }), el("span", { text: o[2] })));
        });
      var err = el("div");
      var btn = el("button", { type: "button", class: "btn btn-marca", text: "Guardar y ver PDF", onclick: function () {
        vaciar(err);
        if (!concepto.value.trim()) { err.append(error("Escriba el concepto del pago.")); return; }
        if (!elegido && !(aNum(monto.value) > 0)) { err.append(error("Escriba el monto recibido.")); return; }
        if (!elegido && !fecha.value && !fecha.validity.badInput) { err.append(error("Escriba la fecha del pago.")); fecha.focus(); return; }
        if (frenar(err, formNuevo)) return;
        btn.disabled = true;
        var cont = { concepto: concepto.value };
        if (!elegido) cont.pago = { monto: aNum(monto.value), fecha: fecha.value, metodo: met, referencia: ref.value };
        api("documentos", { method: "POST", body: { tipo: "recibo", origen_id: id, pago_id: elegido, contenido: cont } }).then(function (x) {
          aviso(x.existia ? "Ese pago ya tenía el recibo " + x.numero + "." : x.numero + " quedó listo."); ir("#/doc/" + x.id);
        }).catch(function (e) { btn.disabled = false; err.append(error(e.message)); });
      } });
      v.append(el("p", { class: "linea", text: p.numero + ", " + p.cliente + ". Un pago ya registrado no se descuenta otra vez." }),
        el("section", { class: "bloque" }, el("h2", { class: "sub", text: "¿De cuál pago es?" }), cuales, formNuevo, campo("r-concepto", "Concepto", concepto), err, btn));
      obligatorios(v, ["r-monto", "r-fecha", "r-concepto"]);
    }).catch(function (e) { c.remove(); v.append(error(e.message)); });
  }

  /* ---------- facturas internas ---------- */

  function vFacturaDe(tipo, origenId) {
    var v = pantalla(null, ["#/doc/" + origenId, "Volver al documento"]);
    var c = cargando(v);
    api("documentos/" + origenId + "/factura?tipo=" + tipo).then(function (r) { vFactura(tipo, r.contenido, null, origenId); })
      .catch(function (e) { c.remove(); v.append(error(e.message)); });
  }

  // 48zw: la Factura 1 de otra aerolínea en el mismo expediente. Llega con receptor, asesor, condición, forma de pago,
  // tasa y pasajeros; la aerolínea, las rutas, los boletos y los montos se escriben.
  function vFacturaOtra(id) {
    var v = pantalla(null, ["#/doc/" + id, "Volver al documento"]);
    var c = cargando(v);
    api("documentos/" + id).then(function (r) {
      var origen = r.documento, d = origen.datos, of = d.factura || {}, cfg = DOCS.factura_servicio;
      if (origen.tipo !== "factura_servicio" || origen.estado !== "activo") { c.remove(); v.append(error("Ábrala desde una Factura 1 activa.")); return; }
      var pasajeros = String(of.pasajeros || "").split("\n").map(function (t) {
        return t.trim().split(/\s{2,}/).filter(function (x) { return !/^Boleto /i.test(x); }).join("  ");
      }).filter(Boolean).join("\n");
      vFactura("factura_servicio", {
        asesor: d.asesor || null, cliente: d.cliente, viaje: { destino: (d.viaje && d.viaje.destino) || "" },
        factura: { tasa: of.tasa, tasa_fecha: of.tasa_fecha, condicion: of.condicion, forma_pago: of.forma_pago, pasajeros: pasajeros,
          ruta: "", itinerario: "", proveedor: "", proveedor_rif: "", fact_ref: "",
          renglones: (cfg.renglones || []).map(function (x) { return { codigo: x.codigo, descripcion: x.descripcion, alicuota: x.alicuota != null ? x.alicuota : cfg.iva, cantidad: 1, precio_usd: 0 }; }) },
      }, null, id, origen.numero);
    }).catch(function (e) { c.remove(); v.append(error(e.message)); });
  }

  // Nueva factura desde el inicio: Factura 1 (servicio del proveedor) o Factura 2 (cargos por fee), cada una con su formato.
  function vNuevaFactura() {
    var v = pantalla("Nueva factura", ["#/", "Inicio"]);
    v.append(el("p", { class: "linea", text: "Si la factura es de un viaje ya hecho, ábrala desde ese viaje y salen los datos puestos." }),
      el("div", { class: "nuevos" },
        el("a", { class: "nuevo nuevo-factura", href: "#/nueva-factura/servicio" }, el("span", { class: "nuevo-ico", icono: "mas" }),
          el("span", { class: "nuevo-txt" }, el("strong", { text: "Factura 1" }), el("span", { text: "Servicio del proveedor" }))),
        el("a", { class: "nuevo nuevo-factura", href: "#/nueva-factura/fee" }, el("span", { class: "nuevo-ico", icono: "mas" }),
          el("span", { class: "nuevo-txt" }, el("strong", { text: "Factura 2" }), el("span", { text: "Cargos por fee de la agencia" })))));
  }
  function vFacturaSola(tipo) {
    var cfg = DOCS[tipo];
    vFactura(tipo, {
      cliente: { id: null, nombre: "", documento: "", telefono: "", correo: "", direccion: "" }, viaje: { destino: "" },
      factura: { tasa: "", tasa_fecha: hoy(), condicion: "Contado", forma_pago: "", pasajeros: "", ruta: "", itinerario: "", proveedor: "", proveedor_rif: "", fact_ref: "",
        renglones: (cfg.renglones || []).map(function (r) { return { codigo: r.codigo, descripcion: r.descripcion, alicuota: r.alicuota != null ? r.alicuota : cfg.iva, cantidad: 1, precio_usd: 0 }; }) },
    }, null, null);
  }

  // `otraDe`: número de la factura desde la que se agrega otra aerolínea (48zw).
  function vFactura(tipo, datos, doc, origenId, otraDe) {
    var cfg = DOCS[tipo], F = CONF.etiquetas_factura, f = datos.factura;
    var atras = doc || origenId ? ["#/doc/" + (doc ? doc.id : origenId), "Volver al documento"] : ["#/nueva-factura", "Nueva factura"];
    var v = pantalla(cfg.nombre + (doc ? " " + doc.numero : ""), atras);
    var coma = function (n) { return n || n === 0 ? String(n).replace(".", ",") : ""; };
    var campos = {};
    function campo(k, etq, valor, filas, extra) {
      var a = areaDlg("f-" + k, etq, valor, filas);
      if (extra) for (var p in extra) a.c.setAttribute(p, extra[p]);
      if (valor) a.c.value = valor;
      campos[k] = a.c; return a.caja;
    }
    // Se elige en vez de escribir (48zu). Viene marcado quien usa el panel; cambiarlo aquí no cambia quién lo usa.
    var personas = CONF.panel.personas || [];
    var asesorIni = datos.asesor != null ? datos.asesor : (doc ? sinNota(doc.asesor) : asesorDe(persona()) || ultimoAsesor());
    function elegible(k, c) { var o = paraElegir(c); campos[k] = o; return o.caja; }
    var asesorF = personas.length ? elegible("asesor", { id: "f-asesor", etiqueta: "Asesor", opciones: personas.map(function (n) { return [asesorDe(n), n]; }), otraTexto: "Otra persona", ejemplo: "Apellido, Nombre", mayusculas: "words", valor: asesorIni })
      : campo("asesor", "Asesor (Apellido, Nombre)", asesorIni, 0, { autocapitalize: "words", placeholder: "Apellido, Nombre" });
    var emision = campo("emision", F.emision, "", 0, { type: "date" });
    campos.emision.value = doc ? doc.emision : hoy();
    var tasa = campo("tasa", "Tasa BCV (Bs. por dólar)", coma(f.tasa), 0, { inputmode: "decimal", "data-tasa": "" });
    var tasaF = campo("tasa_fecha", "Fecha de la tasa", "", 0, { type: "date" });
    campos.tasa_fecha.value = f.tasa_fecha || hoy();

    var lineas = el("div", { class: "pila" }), resumen = el("p", { class: "fact-total", "aria-live": "polite" });
    var filas = [];
    var CARGOS = { tipos: [], cargos: [] };
    var totalActual = 0, pintarSuma = function () {};
    var pedirCargos = api("cargos").then(function (r) { CARGOS = r; }).catch(function () { /* sin la lista quedan los renglones libres */ });
    function ponerLinea(r) {
      var n = filas.length + 1, o = {};
      var mini = function (k, etq, valor, modo) {
        var i = el("input", { class: "llenar", id: "l" + n + "-" + k, value: valor, inputmode: modo || null, autocomplete: "off", oninput: calcular });
        if (k === "alicuota") i.setAttribute("data-max", "100");
        o[k] = i;
        return el("div", { class: "campo fl-" + k }, el("label", { for: i.id, text: etq }), i);
      };
      var caja = el("fieldset", { class: "fact-linea" }, el("legend", { text: "Renglón " + n }),
        mini("codigo", F.codigo, r.codigo || ""), mini("descripcion", "Concepto", r.descripcion || ""),
        mini("alicuota", "IVA %", coma(r.alicuota || 0), "decimal"), mini("cantidad", F.cantidad, coma(r.cantidad), "numeric"),
        mini("precio_usd", "Precio " + M.simbolo, r.precio_usd ? coma(r.precio_usd) : "", "decimal"));
      o.caja = caja; filas.push(o); lineas.append(caja);
      // Elegir del catálogo (48ze): tipo de servicio y código rellenan el renglón. «Renglón libre» lo deja como estaba.
      var sTipo = el("select", { class: "llenar", id: "l" + n + "-tipo" }), sCod = el("select", { class: "llenar", id: "l" + n + "-cat" });
      var pintarCodigos = function () {
        vaciar(sCod).append(el("option", { value: "", text: "Renglón libre" }));
        CARGOS.cargos.forEach(function (c, i) { if (c.tipo === sTipo.value) sCod.append(el("option", { value: String(i), text: c.codigo + " · " + c.descripcion })); });
      };
      sTipo.addEventListener("change", pintarCodigos);
      sCod.addEventListener("change", function () {
        var c = CARGOS.cargos[Number(sCod.value)];
        if (sCod.value === "" || !c) return;
        o.codigo.value = c.codigo; o.descripcion.value = c.descripcion; o.alicuota.value = coma(c.alicuota);
        if (!o.cantidad.value) o.cantidad.value = "1";
        if (c.precio_usd) o.precio_usd.value = coma(c.precio_usd);
        calcular();
      });
      var eligeCaja = el("div", { class: "fl-elige", hidden: true }, campoDe("Tipo de servicio", sTipo), campoDe("Código de la lista", sCod));
      caja.querySelector("legend").after(eligeCaja);
      pedirCargos.then(function () {
        if (!CARGOS.cargos.length) return;
        vaciar(sTipo).append.apply(sTipo, CARGOS.tipos.map(function (t) { return el("option", { value: t, text: t }); }));
        var suyo = CARGOS.cargos.filter(function (c) { return c.codigo === o.codigo.value.trim().toUpperCase(); })[0];
        sTipo.value = suyo ? suyo.tipo : ultimoTipo(); pintarCodigos();
        if (suyo) sCod.value = String(CARGOS.cargos.indexOf(suyo));
        eligeCaja.hidden = false;
      });
      sTipo.addEventListener("change", function () { try { localStorage.setItem("yt_tipo_cargo", sTipo.value); } catch (e) { /* sin almacenamiento */ } });
    }
    function ultimoTipo() { var t = ""; try { t = localStorage.getItem("yt_tipo_cargo") || ""; } catch (e) { /* sin almacenamiento */ } return CARGOS.tipos.indexOf(t) >= 0 ? t : CARGOS.tipos[0]; }
    function renglones() {
      return filas.map(function (o) {
        return { codigo: o.codigo.value, descripcion: o.descripcion.value, alicuota: aNum(o.alicuota.value) || 0, cantidad: aNum(o.cantidad.value), precio_usd: aNum(o.precio_usd.value) };
      });
    }
    function calcular() {
      var t = aNum(campos.tasa.value) || 0, total = 0, bases = {};
      renglones().forEach(function (r) {
        var m = cent((r.cantidad == null ? 1 : r.cantidad) * cent((r.precio_usd || 0) * t));
        total = cent(total + m); if (r.alicuota) bases[r.alicuota] = cent((bases[r.alicuota] || 0) + m);
      });
      Object.keys(bases).forEach(function (a) { total = cent(total + cent(bases[a] * a / 100)); });
      resumen.textContent = F.total + " " + NUM.format(total);
      totalActual = total; pintarSuma();
    }
    f.renglones.forEach(ponerLinea);
    campos.tasa.addEventListener("input", calcular);

    /* ---- pasajeros (48ze): una fila por persona; se guardan como antes, una línea de texto por pasajero ---- */
    var esBoleteria = tipo === "factura_servicio";
    var paxCaja = el("div", { class: "pila" }), paxFilas = [], conMontos = false;
    function leerPax(texto) {
      return String(texto || "").split("\n").map(function (t) { return t.trim(); }).filter(Boolean).map(function (t) {
        var partes = t.split(/\s{2,}/), o = { nombre: partes.shift() || "", documento: "", boleto: "" }, resto = [];
        partes.forEach(function (x) { if (/^Boleto /i.test(x)) o.boleto = x.slice(7).trim(); else resto.push(x); });
        o.documento = resto.join(" ");
        return o;
      });
    }
    function textoPax() {
      return paxFilas.map(function (p) {
        return [p.nombre.value.trim(), p.documento.value.trim(), p.boleto.value.trim() ? "Boleto " + p.boleto.value.trim() : ""].filter(Boolean).join("  ");
      }).filter(Boolean).join("\n");
    }
    // Montos ya escritos en la factura, para mostrarlos al lado de cada pasajero. Si no casan uno a uno, se cambian en los renglones.
    function paresDe(lista) {
      var pares = [], sirven = true;
      lista.forEach(function (r) {
        var c = String(r.codigo || "").trim().toUpperCase();
        if (!(r.precio_usd > 0) || (c !== "NAC" && c !== "TAX")) return;
        if (c === "NAC") { pares.push({ boleto: r.precio_usd, tasas: "" }); if (r.cantidad != null && r.cantidad !== 1) sirven = false; }
        else { var u = pares[pares.length - 1]; if (u && !u.tasas) u.tasas = r.precio_usd; else sirven = false; }
      });
      return { pares: pares, sirven: sirven };
    }
    function armarBoletos() {
      if (!paxFilas.some(function (p) { return p.usd && (p.usd.value || p.tasas.value); }) && !armado) return;
      armado = true;
      var antes = renglones(), es = function (r, c) { return String(r.codigo || "").trim().toUpperCase() === c; };
      var nac = antes.filter(function (r) { return es(r, "NAC"); })[0], tax = antes.filter(function (r) { return es(r, "TAX"); })[0];
      var molde = cfg.renglones || [], gen = [];
      paxFilas.forEach(function (p) {
        var b = aNum(p.usd.value), t = aNum(p.tasas.value);
        if (b > 0) gen.push({ codigo: "NAC", descripcion: "Boleto Nº " + p.boleto.value.trim() + "  " + p.nombre.value.trim(), alicuota: nac ? nac.alicuota : cfg.iva, cantidad: 1, precio_usd: b });
        if (t > 0) gen.push({ codigo: "TAX", descripcion: (tax && tax.descripcion) || (molde[1] && molde[1].descripcion) || "Tasas y otros impuestos aéreos", alicuota: 0, cantidad: 1, precio_usd: t });
      });
      vaciar(lineas); filas = [];
      gen.concat(antes.filter(function (r) { return !es(r, "NAC") && !es(r, "TAX"); })).forEach(ponerLinea);
      calcular();
    }
    var armado = false;
    function ponerPax(p, par) {
      var id = "px" + (++nPax), o = {};
      var mini = function (k, etq, valor, clase, modo) {
        var i = el("input", { class: "llenar", id: id + "-" + k, value: valor, inputmode: modo || null, autocomplete: "off", oninput: armarBoletos });
        o[k] = i;
        return el("div", { class: "campo " + clase }, el("label", { for: i.id, text: etq }), i);
      };
      var caja = el("fieldset", { class: "fact-linea fact-pax" }, el("legend", { text: "Pasajero" }),
        mini("nombre", "Nombre", p.nombre, "px-nom"), mini("documento", "Cédula o pasaporte", p.documento, "px-doc"), mini("boleto", "N° de boleto", p.boleto, "px-bol"),
        conMontos ? [mini("usd", "Boleto " + M.simbolo, par && par.boleto ? coma(par.boleto) : "", "px-usd", "decimal"), mini("tasas", "Tasas " + M.simbolo, par && par.tasas ? coma(par.tasas) : "", "px-usd", "decimal")] : null,
        el("button", { type: "button", class: "btn-texto btn-rojo px-quitar", text: "Quitar pasajero", onclick: function () {
          paxFilas.splice(paxFilas.indexOf(o), 1); caja.remove(); armarBoletos();
        } }));
      paxFilas.push(o); paxCaja.append(caja);
    }
    var nPax = 0;
    function cargarPax(texto) {
      var lista = leerPax(texto), m = paresDe(renglones());
      var casan = m.sirven && (!m.pares.length || m.pares.length === lista.length);
      // Solo en boletería: la factura tiene renglones NAC o TAX (aunque sea vacíos).
      conMontos = esBoleteria && (casan || !doc) && renglones().some(function (r) { return /^(NAC|TAX)$/i.test(String(r.codigo || "").trim()); });
      armado = conMontos && casan && m.pares.length > 0;
      vaciar(paxCaja); paxFilas = [];
      lista.forEach(function (p, i) { ponerPax(p, casan ? m.pares[i] : null); });
    }
    cargarPax(f.pasajeros);
    campos.pasajeros = { get value() { return textoPax(); }, set value(t) { if (t !== textoPax()) cargarPax(t); } };
    var bloquePax = [el("p", { class: "ayuda", text: conMontos ? "Escriba el monto del boleto y de las tasas de cada pasajero: con esos montos se arman los renglones NAC y TAX de arriba, en lugar de los que haya." : "Cada pasajero sale en la factura como Pax 1, Pax 2…" }), paxCaja,
      el("button", { type: "button", class: "btn btn-borde", text: "Agregar pasajero", onclick: function () { ponerPax({ nombre: "", documento: "", boleto: "" }); } })];

    /* ---- factura relacionada (48ze) ---- */
    var campoRef = campo("fact_ref", "N.º de la factura relacionada (una o varias, separadas por coma)", f.fact_ref, 0, { placeholder: "Vacío: no se muestra nada" });
    var sRel = selector("f-fact_rel", [["paga", "Factura asociada a Nro…"], ["anula", "Anula la factura N.º…"]], f.fact_rel || "paga");
    campos.fact_rel = sRel;
    var campoFrase = campo("fact_frase", "Frase que se imprime (puede cambiarla)", f.fact_frase);
    var campoObs = campo("fact_obs", "Observación (opcional)", f.fact_obs);
    var hechas = [], elegir = el("div", { class: "pila fact-elegir" }), sumaP = el("p", { class: "fact-total" }), avisoSuma = el("p", { class: "aviso-imp", role: "alert", hidden: true });
    var cobrado = areaDlg("f-cobrado", "Monto cobrado al cliente en Bs. (opcional, no se imprime)", "");
    cobrado.c.inputMode = "decimal";
    var refs = function () { return campos.fact_ref.value.split(/\s*(?:,|;| y )\s*/).filter(Boolean); };
    var frasePorDefecto = function () {
      var l = refs(); if (!l.length) return "";
      var varias = l.length > 1 || /^\d+\s*-\s*\d+$/.test(l[0]);
      // La misma frase que arma fraseRelacion en el servidor (src/factura.js).
      if (sRel.value !== "anula") return "Factura asociada a " + (varias ? "Nros" : "Nro") + ": " + l.slice().sort(function (a, b) { return a.localeCompare(b, "es", { numeric: true }); }).join(", ");
      return "Anula" + (varias ? " las facturas" : " la factura") + " N.º " + (l.length > 1 ? l.slice(0, -1).join(", ") + " y " + l[l.length - 1] : l[0]);
    };
    pintarSuma = function () {
      var l = refs();
      campos.fact_frase.placeholder = frasePorDefecto();
      sumaP.hidden = !l.length; cobrado.caja.hidden = !l.length; avisoSuma.hidden = true;
      if (!l.length) return;
      var suma = totalActual, faltan = [];
      l.forEach(function (n) {
        var d = hechas.filter(function (x) { return x.numero.toLowerCase() === n.toLowerCase(); })[0];
        if (d) suma = cent(suma + d.total); else faltan.push(n);
      });
      sumaP.textContent = "Suma de las facturas (esta y las relacionadas) Bs. " + NUM.format(suma) + (faltan.length ? ". Sin contar " + faltan.join(", ") + " (no está en el panel)" : "");
      var c = aNum(cobrado.c.value);
      if (cobrado.c.value.trim() && c != null && Math.abs(c - suma) > 0.009) {
        avisoSuma.textContent = "No coincide: lo cobrado es Bs. " + NUM.format(c) + " y las facturas suman Bs. " + NUM.format(suma) + ".";
        avisoSuma.hidden = false;
      }
    };
    // Al elegir la relacionada, trae su receptor, pasajeros, ruta e itinerario (en una factura ya guardada, solo lo que esté vacío).
    function traerDe(id) {
      api("documentos/" + id).then(function (r) {
        var d = r.documento.datos, oc = d.cliente || {}, of = d.factura || {};
        var poner = function (k, valor) { if (campos[k] && String(valor || "").trim() && (!doc || !campos[k].value.trim())) campos[k].value = valor; };
        ["nombre", "documento", "direccion", "telefono"].forEach(function (k) { poner(k, oc[k]); });
        ["condicion", "forma_pago", "pasajeros"].forEach(function (k) { poner(k, of[k]); });
        var traidas = conRutas ? leerRutas(of) : [];
        if (traidas.length && (!doc || rutas.every(rutaVacia))) { rutas = traidas; pintarRutas(); }
        if (of.tasa && !campos.tasa.value) { campos.tasa.value = coma(of.tasa); calcular(); }
      }).catch(function (e) { aviso(e.message); });
    }
    var detElegir = el("details", { class: "cat-det" }, el("summary", { text: "Elegir de las facturas ya hechas" }), elegir);
    Promise.all(FACTURAS.map(function (t) { return api("documentos?tipo=" + t + "&limite=40"); })).then(function (rs) {
      rs.forEach(function (r) { r.documentos.forEach(function (x) { if (x.estado !== "anulado" && !(doc && x.id === doc.id)) hechas.push(x); }); });
      hechas.sort(function (a, b) { return b.creado - a.creado; });
      if (!hechas.length) elegir.append(el("p", { class: "ayuda", text: "Todavía no hay otras facturas." }));
      hechas.forEach(function (x) {
        var c = el("input", { type: "checkbox", checked: refs().indexOf(x.numero) >= 0, onchange: function () {
          var l = refs().filter(function (n) { return n !== x.numero; });
          if (c.checked) l.push(x.numero);
          campos.fact_ref.value = l.join(", "); pintarSuma();
          if (c.checked) traerDe(x.id);
        } });
        elegir.append(el("label", { class: "fact-op" }, c, el("span", null, el("strong", { text: x.numero }), "  " + (x.cliente || "") + "  " + bs(x.total))));
      });
      pintarSuma();
    }).catch(function () { elegir.append(el("p", { class: "ayuda", text: "No se pudo traer la lista. Escriba el número arriba." })); });
    campos.fact_ref.addEventListener("input", pintarSuma);
    sRel.addEventListener("change", pintarSuma);
    cobrado.c.addEventListener("input", pintarSuma);
    var bloqueRel = [campoRef, detElegir, campoDe("Tipo de relación", sRel), campoFrase, campoObs, sumaP, cobrado.caja, avisoSuma];

    /* ---- rutas (48zu): origen y llegada por separado. Una factura de antes se muestra tal como se escribió ---- */
    var conRutas = !cfg.sin_viaje, rutas = [], rutaCaja = el("div", { class: "pila" }), nRuta = 0;
    function leerRutas(x) {
      if (x.rutas && x.rutas.length) return x.rutas.map(function (r) {
        return r.texto ? { vieja: true, texto: r.texto, itinerario: r.itinerario || "" }
          : { origen: r.origen || "", origen_cod: r.origen_cod || "", destino: r.destino || "", destino_cod: r.destino_cod || "", itinerario: r.itinerario || "" };
      });
      return x.ruta || x.itinerario ? [{ vieja: true, texto: x.ruta || "", itinerario: x.itinerario || "" }] : [];
    }
    function rutaNueva() { return { origen: "", origen_cod: "", destino: "", destino_cod: "", itinerario: "" }; }
    function rutaVacia(r) { return !String(r.vieja ? r.texto : r.origen + r.destino).trim() && !String(r.itinerario).trim(); }
    // Al estar las dos ciudades, un itinerario vacío empieza solo con «CCS - PZO ». Lo escrito a mano no se toca.
    function empezarItinerario(r, area) {
      if (r.origen_cod.length !== 3 || r.destino_cod.length !== 3) return;
      var auto = r.origen_cod + " - " + r.destino_cod + " ";
      if (auto === r.auto || (area.value.trim() && area.value !== r.auto)) return;
      r.auto = auto; r.itinerario = area.value = auto;
    }
    var bRuta = el("button", { type: "button", class: "btn btn-borde", onclick: function () {
      var r = rutaNueva(), ult = rutas[rutas.length - 1], primera = rutas[0];
      // La siguiente se propone de regreso: sale de la última llegada y llega al primer origen. Se puede cambiar.
      if (ult && !ult.vieja) {
        r.origen = ult.destino; r.origen_cod = ult.destino_cod;
        if (!primera.vieja) { r.destino = primera.origen; r.destino_cod = primera.origen_cod; }
        if (r.origen_cod.length === 3 && r.destino_cod.length === 3) r.auto = r.itinerario = r.origen_cod + " - " + r.destino_cod + " ";
      }
      rutas.push(r); pintarRutas();
      var n = rutaCaja.lastChild.querySelector("input"); if (n) n.focus();
    } });
    function pintarRutas() {
      vaciar(rutaCaja);
      rutas.forEach(function (r, i) {
        var id = "rt" + (++nRuta), cabeza;
        var area = el("textarea", { class: "llenar", id: id + "-it", rows: "2", autocomplete: "off" });
        area.value = r.itinerario;
        area.addEventListener("input", function () { r.itinerario = area.value; });
        if (r.vieja) {
          var t = el("input", { class: "llenar", id: id + "-t", value: r.texto, autocomplete: "off" });
          t.addEventListener("input", function () { r.texto = t.value; });
          cabeza = campoDe("Ruta, como está escrita", t);
        } else {
          var ciudad = function (k, etq) {
            var c = comboCatalogo(r, k, k + "_cod", "ciudades", { porSigla: true, cambio: function () { empezarItinerario(r, area); } });
            var inp = c.querySelector("input"); inp.id = id + "-" + k;
            return el("div", { class: "campo" }, el("label", { for: inp.id, text: etq }), c);
          };
          cabeza = el("div", { class: "ruta-dos" }, ciudad("origen", "Origen"), ciudad("destino", "Llegada"));
        }
        // Con una sola ruta basta el título «Rutas» del bloque (la leyenda queda para el lector de pantalla); con varias, «Ruta 1», «Ruta 2».
        var varias = rutas.length > 1;
        rutaCaja.append(el("fieldset", { class: "fact-bloque" }, el("legend", { class: varias ? "" : "solo-voz", text: varias ? "Ruta " + (i + 1) : F.ruta }), cabeza, campoDe(F.itinerario, area),
          el("button", { type: "button", class: "btn-texto btn-rojo", text: "Quitar ruta", "aria-label": varias ? "Quitar ruta " + (i + 1) : "Quitar ruta", onclick: function () { rutas.splice(i, 1); pintarRutas(); bRuta.focus(); } })));
      });
      bRuta.textContent = rutas.length ? "Agregar otra ruta" : "Agregar ruta";
    }
    // Lo que se guarda: una ruta vieja sola queda como estaba (sin lista); si no, la lista de rutas.
    function rutasParaGuardar() {
      var l = rutas.filter(function (r) { return !rutaVacia(r); });
      if (l.length === 1 && l[0].vieja) return { ruta: l[0].texto, itinerario: l[0].itinerario };
      return { ruta: "", itinerario: "", rutas: l.map(function (r) {
        if (r.vieja) return { texto: r.texto, itinerario: r.itinerario };
        var o = { itinerario: r.itinerario };
        ["origen", "destino"].forEach(function (k) {
          var e = porSigla("ciudades", r[k]) || catBuscarExacto("ciudades", r[k]);
          o[k] = e ? e.nombre : r[k]; o[k + "_cod"] = e ? e.codigo : r[k + "_cod"];
        });
        return o;
      }) };
    }
    if (conRutas) {
      rutas = leerRutas(f);
      if (!rutas.length) rutas = [rutaNueva()];
      pintarRutas();
    }

    /* ---- proveedor (48zu): aerolínea de la lista con su razón social y RIF, o cualquier otro proveedor escrito ---- */
    var bloqueProv = null, datosProveedor = function () { return { proveedor: "", proveedor_rif: "" }; };
    if (cfg.terceros) (function () {
      var p = { nombre: f.aerolinea || f.proveedor || "", cod: "" };
      var razon = areaDlg("f-razon", "Razón social para facturar", f.aerolinea && norm(f.proveedor) !== norm(f.aerolinea) ? f.proveedor : "");
      var rif = areaDlg("f-proveedor_rif", "Rif del proveedor", f.proveedor_rif);
      razon.c.maxLength = 120; rif.c.maxLength = 30;
      var aero = f.aerolinea || "", tocado = false, escrito = {};
      var ayuda = el("p", { class: "ayuda", role: "status" });
      var combo = comboCatalogo(p, "nombre", "cod", "aerolineas", { porSigla: true, cambio: alElegir,
        ayudaSigla: "Si es una aerolínea nueva, escriba su sigla (2 caracteres) y queda en la lista. Si es otro proveedor, déjela vacía." });
      var inp = combo.querySelector("input"); inp.id = "f-proveedor";
      function vista() {
        var e = catBuscarExacto("aerolineas", p.nombre);
        razon.caja.hidden = !e; ayuda.hidden = !e;
        if (e) ayuda.textContent = e.razon_social && e.rif ? "Lo que cambie aquí vale solo para esta factura."
          : "Lo que falte escríbalo una vez: queda guardado para la próxima factura de " + e.nombre + ".";
      }
      function alElegir() {
        tocado = true;
        var e = catBuscarExacto("aerolineas", p.nombre), nueva = e ? e.nombre : "";
        if (nueva !== aero) {
          [["razon_social", razon.c], ["rif", rif.c]].forEach(function (k) {
            // Los datos de la aerolínea anterior no se le quedan a la nueva.
            if (e && e[k[0]]) { k[1].value = e[k[0]]; escrito[k[0]] = false; }
            else if (aero || (e && !escrito[k[0]])) { k[1].value = ""; escrito[k[0]] = false; }
          });
          aero = nueva;
        }
        vista();
      }
      razon.c.addEventListener("input", function () { tocado = true; escrito.razon_social = true; });
      rif.c.addEventListener("input", function () { tocado = true; escrito.rif = true; });
      vista();
      cargarCatalogos().then(function () {
        var e = catBuscarExacto("aerolineas", p.nombre);
        if (!tocado && e) aero = e.nombre;
        vista();
      });
      bloqueProv = [el("div", { class: "campo" }, el("label", { for: inp.id, text: F.terceros }), combo), razon.caja, rif.caja, ayuda];
      datosProveedor = function () {
        var e = porSigla("aerolineas", p.nombre) || catBuscarExacto("aerolineas", p.nombre);
        var nombre = e && porSigla("aerolineas", p.nombre) ? e.nombre : p.nombre.trim();
        var suyo = e || (f.aerolinea && p.nombre === f.aerolinea);
        return { proveedor: (suyo && razon.c.value.trim()) || nombre, proveedor_rif: rif.c.value,
          aerolinea: tocado ? (e ? e.nombre : p.nombre === f.aerolinea ? f.aerolinea : "") : f.aerolinea || "" };
      };
    })();

    var err = el("div");
    // Identifica este formulario: dos toques seguidos no crean dos facturas (48zw).
    var envioId = otraDe ? Date.now().toString(36) + Math.random().toString(36).slice(2, 10) : "";
    var btn = el("button", { type: "button", class: "btn btn-marca", text: "Guardar y ver PDF", onclick: function () {
      vaciar(err);
      if (!(aNum(campos.tasa.value) > 0)) { err.append(error("Escriba la tasa BCV.")); campos.tasa.focus(); return; }
      if (!campos.nombre.value.trim()) { err.append(error("Falta el nombre del cliente.")); campos.nombre.focus(); return; }
      if (frenar(err, v)) return;
      btn.disabled = true;
      var val = function (k) { return campos[k] ? campos[k].value : ""; };
      var contenido = {
        asesor: val("asesor"),
        cliente: { id: cli.id, nombre: val("nombre"), documento: val("documento"), telefono: val("telefono"), correo: cli.correo, direccion: val("direccion"), contacto: cli.contacto },
        viaje: { destino: datos.viaje.destino },
        factura: { tasa: aNum(val("tasa")), tasa_fecha: val("tasa_fecha"), condicion: val("condicion"), forma_pago: val("forma_pago"), renglones: renglones(),
          pasajeros: val("pasajeros"), fact_ref: val("fact_ref"),
          fact_rel: val("fact_rel"), fact_frase: val("fact_frase"), fact_obs: val("fact_obs") },
      };
      Object.assign(contenido.factura, conRutas ? rutasParaGuardar() : { ruta: "", itinerario: "" }, datosProveedor());
      // Con personas en el panel, elegir otro asesor en una factura no cambia el de los demás documentos.
      if (!personas.length) recordarAsesor(contenido.asesor);
      var listo = function (r) { CATALOGO = catalogoPromesa = null; aviso(r.numero + (r.existia ? " ya existía." : " quedó lista.")); ir("#/doc/" + r.id); };
      var fallo = function (e) { btn.disabled = false; err.append(error(e.message)); };
      var crear = function (confirmada) {
        var body = { tipo: tipo, origen_id: origenId, emision: val("emision"), contenido: contenido };
        if (otraDe) { body.otra = true; body.envio = envioId; body.confirmada = confirmada; }
        return api("documentos", { method: "POST", body: body }).then(function (r) {
          if (!r.repetida) return listo(r);
          // Ya hay una de esa aerolínea en el expediente: se pregunta, no se bloquea.
          return confirmar("¿Otra factura de " + r.repetida.aerolinea + "?", "En este expediente ya está la " + r.repetida.numero + " de esa aerolínea. Guarde otra solo si es a propósito.", "Sí, guardar otra")
            .then(function (si) { if (si) return crear(true); btn.disabled = false; });
        });
      };
      var envio = doc ? api("documentos/" + doc.id, { method: "PUT", body: { emision: val("emision"), contenido: contenido } }).then(listo) : crear(false);
      envio.catch(fallo);
    } });

    var bloque = function (titulo, hijos) { return el("section", { class: "bloque bloque-fact" }, el("h2", { class: "sub", text: titulo }), hijos); };
    // El cliente guardado que se elige (o ninguno, si se escribe otro nombre: se registra solo al guardar).
    var cli = { id: datos.cliente.id, correo: datos.cliente.correo || "", contacto: datos.cliente.contacto || "" };
    var receptor = bloque("Datos del receptor", [emision, asesorF, campo("nombre", F.nombre, datos.cliente.nombre), campo("documento", F.documento, datos.cliente.documento),
      campo("direccion", F.direccion, datos.cliente.direccion, 2), campo("telefono", F.telefono, datos.cliente.telefono),
      elegible("condicion", { id: "f-condicion", etiqueta: F.condicion, opciones: L.factura_condicion || L.condicion_pago || [], otraTexto: "Otra", largo: 40, valor: f.condicion }),
      elegible("forma_pago", { id: "f-forma_pago", etiqueta: F.forma_pago + " (puede marcar varias)", opciones: L.factura_forma_pago || L.metodos_pago || [], varias: true, otraTexto: "Otra", valor: f.forma_pago })]);
    function elegirCliente(c) {
      cli = { id: c.id, correo: c.correo || "", contacto: c.contacto || "" };
      ["nombre", "documento", "direccion", "telefono"].forEach(function (k) { campos[k].value = c[k] || ""; });
      aviso("Datos de " + c.nombre + " cargados.");
    }
    [["nombre", false], ["documento", true]].forEach(function (par) {
      var inp = campos[par[0]], sug = el("div", { class: "sugerencias", role: "listbox", hidden: true }), con = el("div", { class: "con-sug" });
      inp.before(con); con.append(inp, sug);
      sugerirClientes(inp, sug, par[1], elegirCliente);
    });
    campos.nombre.setAttribute("role", "combobox"); campos.nombre.setAttribute("aria-autocomplete", "list"); campos.nombre.setAttribute("aria-expanded", "false");
    campos.nombre.autocapitalize = "words"; campos.documento.autocapitalize = "characters";
    campos.nombre.addEventListener("input", function () { cli.id = null; });
    v.append(el("p", { class: "linea", text: otraDe ? "Va en el mismo expediente que la " + otraDe + ". Elija la aerolínea y complete los boletos, las rutas y los montos." : "Revise lo que trajimos del viaje y complete los montos." }),
      receptor,
      bloque("Montos", [tasa, tasaF, el("p", { class: "ayuda", text: "IVA 0 sale como exento ( E ). Los renglones sin precio no salen." }), lineas,
        el("button", { type: "button", class: "btn btn-borde", text: "Agregar renglón", onclick: function () { ponerLinea({ alicuota: cfg.iva, cantidad: 1 }); } }), resumen]),
      bloque("Pasajeros", bloquePax),
      conRutas ? bloque("Rutas", [el("p", { class: "ayuda", text: "Todas las rutas van con la misma aerolínea y los mismos pasajeros." }), rutaCaja, bRuta]) : null,
      bloqueProv ? bloque("Detalle", bloqueProv) : null,
      bloque("Factura relacionada", bloqueRel),
      err, btn);
    obligatorios(v, ["f-nombre", "f-tasa"]);
    calcular();
  }

  /* ---------- facturas por aerolínea ---------- */

  function vFacturasDe(id) {
    var v = pantalla("Generar facturas", ["#/doc/" + id, "Volver al documento"]);
    var c = cargando(v);
    api("documentos/" + id + "/facturas").then(function (r) { c.remove(); pintarBloques(v, id, r); })
      .catch(function (e) { c.remove(); v.append(error(e.message)); });
  }

  function pintarBloques(v, id, r) {
    var coma = function (n) { return n ? String(n).replace(".", ",") : ""; };
    var bloques = r.bloques;
    bloques.forEach(function (b) { b.pax.forEach(function (p) { p.precio_usd = coma(p.precio_usd); p.tasas_usd = coma(p.tasas_usd); }); });
    var deProforma = bloques.reduce(function (s, b) { return s + b.pax.reduce(function (t, p) { return t + (aNum(p.precio_usd) || 0); }, 0); }, 0);
    var n = 0;
    function campo(obj, k, etq, extra) {
      var i = el("input", Object.assign({ class: "llenar", id: "fb" + (++n), value: obj[k] == null ? "" : String(obj[k]), autocomplete: "off" }, extra || {}));
      i.addEventListener("input", function () { obj[k] = i.value; resumir(); });
      return el("div", { class: "campo" }, el("label", { for: i.id, text: etq }), i);
    }
    var tasa = { tasa: coma(r.tasa), tasa_fecha: r.tasa_fecha, asesor: ultimoAsesor() };
    var fee = r.fee.map(function (x) { return Object.assign({}, x, { precio_usd: "" }); });
    var caja = el("div", { class: "pila" }), resumen = el("p", { class: "fact-total", "aria-live": "polite" }), cuenta = el("p", { class: "ayuda" });
    var titulo = function (b, i) { return b.aerolinea.trim() || "Aerolínea " + (i + 1); };

    // Pasa un pasajero a otro bloque (o a uno nuevo). Si ya estaba allí, se suman sus montos.
    function mover(desde, p, hacia) {
      var destino = hacia === "nuevo" ? { aerolinea: "", razon_social: "", proveedor_rif: "", iva: desde.iva, pax: [], hecha: null } : bloques[Number(hacia)];
      if (hacia === "nuevo") bloques.push(destino);
      desde.pax.splice(desde.pax.indexOf(p), 1);
      var ya = destino.pax.filter(function (x) { return x.id === p.id; })[0];
      if (ya) ["precio_usd", "tasas_usd"].forEach(function (k) { ya[k] = coma(cent((aNum(ya[k]) || 0) + (aNum(p[k]) || 0))); });
      else destino.pax.push(p);
      if (!desde.pax.length) bloques.splice(bloques.indexOf(desde), 1);
      dibujar();
    }

    function dibujar() {
      vaciar(caja);
      bloques.forEach(function (b, i) {
        if (b.hecha) {
          caja.append(el("fieldset", { class: "fact-bloque" }, el("legend", { text: titulo(b, i) }),
            el("p", { class: "linea" }, "Ya facturada: ", el("a", { class: "p-num", href: "#/doc/" + b.hecha.id, text: b.hecha.numero }), ". Para rehacerla, anúlela."),
            el("p", { class: "ayuda", text: b.pax.map(function (p) { return p.nombre; }).join(", ") })));
          return;
        }
        var filas = b.pax.map(function (p) {
          var sel = el("select", { class: "llenar", id: "fb" + (++n) },
            bloques.map(function (o, j) { return o.hecha ? null : el("option", { value: String(j), text: titulo(o, j) }); }),
            el("option", { value: "nuevo", text: "Otro bloque nuevo" }));
          sel.value = String(i);
          sel.addEventListener("change", function () { mover(b, p, sel.value); });
          return el("div", { class: "fact-pax" }, el("p", { class: "fact-pax-nom", text: p.nombre || "Pasajero sin nombre" }),
            campo(p, "precio_usd", "Boleto " + M.simbolo, { inputmode: "decimal", placeholder: "0,00" }),
            campo(p, "tasas_usd", "Tasas " + M.simbolo, { inputmode: "decimal", placeholder: "0,00" }),
            el("div", { class: "campo fact-mover" }, el("label", { for: sel.id, text: "Va en la factura de" }), sel));
        });
        caja.append(el("fieldset", { class: "fact-bloque" }, el("legend", { text: titulo(b, i) }),
          campo(b, "aerolinea", "Aerolínea (proveedor)"), campo(b, "razon_social", "Razón social para facturar (opcional)"), el("div", { class: "fact-dos" }, campo(b, "proveedor_rif", "Rif del proveedor"), campo(b, "iva", "IVA % del boleto", { inputmode: "decimal", "data-max": "100" })),
          filas));
      });
      resumir();
    }

    function resumir() {
      var total = 0, gente = {}, prov = 0, t = aNum(tasa.tasa) || 0;
      bloques.forEach(function (b) {
        var suma = 0;
        b.pax.forEach(function (p) {
          var x = (aNum(p.precio_usd) || 0) + (aNum(p.tasas_usd) || 0);
          suma += x; total += aNum(p.precio_usd) || 0;
          if (x > 0) gente[p.id] = true;
        });
        if (suma > 0 && !b.hecha) prov++;
      });
      var cuantos = Object.keys(gente).length;
      var porPax = fee.reduce(function (s, x) { return s + (aNum(x.precio_usd) || 0); }, 0);
      var hayFee = !r.fee_hecha && porPax > 0 && cuantos > 0;
      resumen.textContent = prov + (prov === 1 ? " factura de proveedor" : " facturas de proveedor") + (hayFee ? " y 1 del fee" : "");
      cuenta.textContent = "Boletos en la proforma: " + din(deProforma) + ". En los bloques: " + din(total) + "." +
        (hayFee ? " Fee: " + din(porPax) + " por " + cuantos + (cuantos === 1 ? " pasajero" : " pasajeros") + (t ? ", sin IVA " + bs(porPax * cuantos * t) : "") + "." : "") +
        (!r.fee_hecha && !porPax ? " Sin precio en el fee, no se crea su factura." : "");
    }

    var err = el("div");
    var btn = el("button", { type: "button", class: "btn btn-marca", text: "Generar facturas", onclick: function () {
      vaciar(err);
      if (!(aNum(tasa.tasa) > 0)) { err.append(error("Escriba la tasa BCV.")); return; }
      if (frenar(err, v)) return;
      btn.disabled = true; recordarAsesor(tasa.asesor);
      api("documentos/" + id + "/facturas", { method: "POST", body: {
        tasa: aNum(tasa.tasa), tasa_fecha: tasa.tasa_fecha, emision: hoy(), asesor: tasa.asesor || "",
        bloques: bloques.map(function (b) {
          return { aerolinea: b.aerolinea, razon_social: b.razon_social, proveedor_rif: b.proveedor_rif, iva: aNum(b.iva), pax: b.pax.map(function (p) {
            return { id: p.id, nombre: p.nombre, documento: p.documento, ticket: p.ticket, precio_usd: aNum(p.precio_usd) || 0, tasas_usd: aNum(p.tasas_usd) || 0 };
          }) };
        }),
        fee: fee.map(function (x) { return { codigo: x.codigo, descripcion: x.descripcion, alicuota: x.alicuota, precio_usd: aNum(x.precio_usd) || 0 }; }),
      } }).then(function (x) {
        CATALOGO = catalogoPromesa = null;
        aviso(x.creadas.length ? "Listo: " + x.creadas.map(function (f) { return f.numero; }).join(", ") + ". Ábralas desde «Ya hechas»." : "Esas facturas ya existían.");
        ir("#/doc/" + id);
      }).catch(function (e) { btn.disabled = false; err.append(error(e.message)); });
    } });

    var cajaFee = el("fieldset", { class: "fact-bloque" }, el("legend", { text: "Fee de la agencia (una sola factura)" }));
    if (r.fee_hecha) {
      cajaFee.append(el("p", { class: "linea" }, "Ya facturado: ", el("a", { class: "p-num", href: "#/doc/" + r.fee_hecha.id, text: r.fee_hecha.numero }), "."));
    } else {
      cajaFee.append(el("p", { class: "ayuda", text: "Precio por pasajero. Se multiplica por todos los pasajeros." }));
      fee.forEach(function (x) { cajaFee.append(campo(x, "precio_usd", x.descripcion + " (" + M.simbolo + ")", { inputmode: "decimal", placeholder: "0,00" })); });
    }
    v.append(el("p", { class: "linea", text: r.cliente + ". Una factura por aerolínea y una del fee." }),
      el("section", { class: "bloque bloque-fact" }, el("div", { class: "fact-dos" }, campo(tasa, "tasa", "Tasa BCV (Bs. por dólar)", { inputmode: "decimal", "data-tasa": "" }), campo(tasa, "tasa_fecha", "Fecha de la tasa", { type: "date" })), campo(tasa, "asesor", "Asesor (Apellido, Nombre)", { placeholder: "Apellido, Nombre", autocapitalize: "words" })),
      caja, cajaFee, el("section", { class: "bloque" }, resumen, cuenta, err, btn));
    dibujar();
  }

  /* ---------- fichas de hotel y condiciones ---------- */

  function areaDlg(id, etq, valor, filas) {
    var c = el(filas ? "textarea" : "input", { class: "llenar", id: id, rows: filas || null, autocomplete: "off" });
    c.value = valor || "";
    return { c: c, caja: el("div", { class: "campo" }, el("label", { for: id, text: etq }), c) };
  }

  function dlgHotel(h, despues) {
    var EV = CONF.etiquetas_voucher;
    var f = {
      nombre: areaDlg("h-nombre", EV.hotel, h.nombre), descripcion: areaDlg("h-desc", EV.descripcion, h.descripcion, 4),
      incluye: areaDlg("h-inc", EV.incluye, h.incluye, 6), direccion: areaDlg("h-dir", EV.direccion, h.direccion, 2),
      entrada: areaDlg("h-ent", EV.hora_entrada, ""), salida: areaDlg("h-sal", EV.hora_salida, ""),
    };
    f.entrada.c.type = f.salida.c.type = "time";
    f.entrada.c.value = h.entrada || DOCS.voucher.hora_entrada || "";
    f.salida.c.value = h.salida || DOCS.voucher.hora_salida || "";
    var err = el("div");
    var btn = el("button", { type: "button", class: "btn btn-marca", text: "Guardar ficha", onclick: function () {
      vaciar(err);
      if (!f.nombre.c.value.trim()) { err.append(error("Falta el nombre del hotel.")); f.nombre.c.focus(); return; }
      btn.disabled = true;
      var body = { id: h.id }; for (var k in f) body[k] = f[k].c.value;
      api("hoteles", { method: "POST", body: body }).then(function () { d.close(); aviso("Ficha de " + body.nombre + " guardada."); despues(body); })
        .catch(function (e) { btn.disabled = false; err.append(error(e.message)); });
    } });
    var d = dialogo(h.id ? "Editar ficha de hotel" : "Nueva ficha de hotel", el("div", { class: "pila" }, Object.keys(f).map(function (k) { return f[k].caja; }), err), [btn]);
    obligatorios(d, ["h-nombre"]);
  }

  // Párrafos de una caja de texto: se separan con una línea en blanco.
  function partes(s) { return s.split(/\n\s*\n/).map(function (x) { return x.trim(); }).filter(Boolean); }

  function dlgPlantilla(p, despues) {
    var n = areaDlg("p-notas", "Recuadros destacados (una línea en blanco entre uno y otro)", p.notas.join("\n\n"), 5);
    var t = areaDlg("p-texto", "Texto de las condiciones (una línea en blanco entre párrafos)", p.texto.join("\n\n"), 14);
    var err = el("div");
    var btn = el("button", { type: "button", class: "btn btn-marca", text: "Guardar plantilla", onclick: function () {
      vaciar(err); btn.disabled = true;
      api("plantillas", { method: "PUT", body: { id: p.id, nombre: p.nombre, notas: partes(n.c.value), texto: partes(t.c.value) } })
        .then(function () { d.close(); aviso("Plantilla guardada. Vale para los vouchers nuevos."); despues(); })
        .catch(function (e) { btn.disabled = false; err.append(error(e.message)); });
    } });
    var d = dialogo(p.nombre, el("div", { class: "pila" }, n.caja, t.caja, err), [btn]);
  }

  function dlgCondiciones(tipo) {
    api("condiciones?tipo=" + tipo).then(function (r) {
      var v = tipo === "voucher";
      var n = v ? areaDlg("k-notas", "Notas destacadas (una por párrafo)", r.condiciones.notas.join("\n\n"), 5) : null;
      var t = areaDlg("k-texto", v ? "Condiciones completas (deje una línea en blanco entre párrafos)" : "Condiciones, forma de pago y datos bancarios (una línea en blanco entre párrafos)", r.condiciones.texto.join("\n\n"), 14);
      var err = el("div");
      var btn = el("button", { type: "button", class: "btn btn-marca", text: "Guardar condiciones", onclick: function () {
        vaciar(err); btn.disabled = true;
        api("condiciones", { method: "PUT", body: { tipo: tipo, notas: n ? partes(n.c.value) : [], texto: partes(t.c.value) } }).then(function () { d.close(); aviso("Condiciones guardadas. Valen para los documentos nuevos."); })
          .catch(function (e) { btn.disabled = false; err.append(error(e.message)); });
      } });
      var d = dialogo("Condiciones: " + CORTO[tipo].toLowerCase(), el("div", { class: "pila" }, n ? n.caja : null, t.caja, err), [btn]);
    }).catch(function (e) { aviso(e.message); });
  }

  // El número del voucher sale solo. Cambiarlo a mano pide confirmación.
  function dlgNumero(doc) {
    var f = areaDlg("v-numero", CONF.etiquetas_voucher.numero, doc.numero);
    f.c.autocapitalize = "characters";
    var err = el("div");
    var d = dialogo("Cambiar el número", el("div", { class: "pila" },
      el("p", { class: "ayuda", text: "El número sale solo. Cámbielo únicamente si tiene que coincidir con otro registro." }), f.caja, err), [
      el("button", { type: "button", class: "btn btn-marca", text: "Continuar", onclick: function () {
        var nuevo = f.c.value.trim().toUpperCase();
        vaciar(err);
        if (!nuevo || nuevo === doc.numero) { err.append(error("Escriba un número distinto.")); return; }
        d.close();
        confirmar("¿Cambiar el número?", "El voucher " + doc.numero + " pasará a ser " + nuevo + ". El número anterior no se vuelve a usar.", "Sí, cambiarlo").then(function (si) {
          if (!si) return;
          api("documentos/" + doc.id + "/numero", { method: "POST", body: { numero: nuevo, confirmado: true } })
            .then(function (r) { aviso("Ahora es el voucher " + r.numero + "."); vDoc(doc.id); })
            .catch(function (e) { aviso(e.message); });
        });
      } })]);
  }

  /* ---------- ver documento ---------- */

  var pdfmakeListo = null;
  function cargarPdfmake() {
    if (!pdfmakeListo) pdfmakeListo = cargarScript(PDFMAKE).then(function () { window.pdfMake.fonts = P.fuentes(CONF); return window.pdfMake; });
    pdfmakeListo.catch(function () { pdfmakeListo = null; });
    return pdfmakeListo;
  }
  var pdfjsListo = null;
  function cargarPdfjs() {
    if (!pdfjsListo) pdfjsListo = import(PDFJS).then(function (mod) { mod.GlobalWorkerOptions.workerSrc = PDFJS_WORKER; return mod; });
    pdfjsListo.catch(function () { pdfjsListo = null; });
    return pdfjsListo;
  }

  // Presupuesto, proforma y comprobante: si se pasan de una hoja, se prueba más compacto
  // y queda la versión de menos hojas (a igualdad, la menos apretada).
  var ultimasHojas = 1;
  function hacerPDF(doc) {
    // Con el panel desactualizado el PDF saldría con el diseño anterior (48zh).
    if (desactualizada) return Promise.reject(new Error("Hay una versión nueva del panel. Toque «Actualizar ahora» (arriba) y vuelva a generar el PDF."));
    return cargarPdfmake().then(function (pm) {
      function intento(nivel) {
        return new Promise(function (ok, mal) {
          try {
            var dd = P.armar(doc, CONF, nivel), hojas = 1, pie = dd.footer;
            dd.footer = function (p, total) { hojas = total; return pie(p, total); };
            pm.createPdf(dd).getBuffer(function (b) { ultimasHojas = hojas; ok({ bytes: new Uint8Array(b), hojas: hojas }); });
          } catch (e) { mal(e); }
        });
      }
      return intento(0).then(function (normal) {
        // Papel preimpreso: si con la frase completa no cabe en una hoja, se prueba la forma corta de la factura relacionada (48ze).
        // Solo las guardadas antes del 48zw: las nuevas llevan la nota en su renglón y no tienen forma corta.
        if (normal.hojas > 1 && doc._pre && !doc._corta && doc.datos.factura && doc.datos.factura.fact_texto && doc.datos.factura.fact_v !== 2) {
          return hacerPDF(Object.assign({}, doc, { _corta: true }));
        }
        if (normal.hojas === 1 || !(doc.tipo === "voucher" || (doc.datos.formato === 2 && ["cotizacion", "proforma", "comprobante"].indexOf(doc.tipo) >= 0))) return normal.bytes;
        return intento(1).then(function (a) {
          var mejor = a.hojas < normal.hojas ? a : normal;
          if (mejor.hojas === 1) return mejor.bytes;
          return intento(2).then(function (b) { return b.hojas < mejor.hojas ? b.bytes : mejor.bytes; });
        });
      });
    });
  }

  function pintarPaginas(caja, bytes) {
    return cargarPdfjs().then(function (pdfjs) {
      return pdfjs.getDocument({ data: bytes.slice(), isEvalSupported: false }).promise.then(function (pdf) {
        vaciar(caja);
        var cadena = Promise.resolve();
        for (var i = 1; i <= pdf.numPages; i++) (function (n) {
          cadena = cadena.then(function () {
            return pdf.getPage(n).then(function (pag) {
              var ancho = Math.max(280, caja.clientWidth);
              var base = pag.getViewport({ scale: 1 });
              var esc = (ancho / base.width) * Math.min(2.5, window.devicePixelRatio || 1);
              var vp = pag.getViewport({ scale: esc });
              var cv = el("canvas", { class: "pagina", width: String(Math.floor(vp.width)), height: String(Math.floor(vp.height)), "aria-label": "Página " + n + " de " + pdf.numPages });
              caja.append(cv);
              return pag.render({ canvasContext: cv.getContext("2d"), viewport: vp }).promise;
            });
          });
        })(i);
        return cadena;
      });
    });
  }

  function vDoc(id) {
    var v = pantalla(null, ["#/documentos", "Documentos"]);
    v.classList.add("v-doc");
    var c = cargando(v);
    api("documentos/" + id).then(function (r) {
      c.remove();
      dibujarDoc(v, r.documento, r.cadena, r.viaje, r.versiones || []);
    }).catch(function (e) { c.remove(); v.append(error(e.message)); });
  }

  function ruta(doc, cadena) {
    var caja = el("ol", { class: "ruta", "aria-label": "Ruta del documento" });
    var hasta = -1;
    CADENA.forEach(function (t, i) { if (cadena.some(function (x) { return x.tipo === t && x.estado === "activo"; })) hasta = i; });
    CADENA.forEach(function (t, i) {
      var docs = cadena.filter(function (x) { return x.tipo === t; });
      var actual = doc.tipo === t;
      var li = el("li", { class: "parada" + (i <= hasta ? " hecha" : "") + (actual ? " actual" : ""), "aria-current": actual ? "step" : null },
        el("span", { class: "punto", "aria-hidden": "true", icono: actual ? "avion" : null }),
        el("span", { class: "p-tipo", text: CORTO[t] }));
      var nums = el("span", { class: "p-nums" });
      if (!docs.length) nums.append(el("span", { class: "p-falta", text: "Pendiente" }));
      docs.forEach(function (x) {
        nums.append(x.id === doc.id ? el("span", { class: "p-num esta", text: x.numero })
          : el("a", { class: "p-num" + (x.estado === "anulado" ? " anulado" : ""), href: "#/doc/" + x.id, text: x.numero }));
      });
      li.append(nums);
      caja.append(li);
    });
    return caja;
  }

  // 48zw: todas las facturas del expediente, con su aerolínea o «Fee» y el total; tocar una la abre.
  function expediente(doc, facturas) {
    var lista = FACTURAS.reduce(function (s, t) { return s.concat(facturas.filter(function (x) { return x.tipo === t; })); }, []);
    return el("section", { class: "expediente", "aria-label": "Expediente" }, el("h2", { class: "sec-tit", text: "Expediente" }),
      el("ul", null, lista.map(function (x) {
        var anulada = x.estado === "anulado";
        var dentro = [el("span", { class: "ex-num", text: x.numero }),
          el("span", { class: "ex-que" }, x.tipo === "factura_fee" ? "Fee" : x.aerolinea || x.proveedor || "Sin aerolínea", anulada ? el("span", { class: "fd-anulado", text: "Anulada" }) : null),
          el("span", { class: "ex-total", text: bs(x.total) })];
        return el("li", { class: anulada ? "anulada" : null }, x.id === doc.id ? el("div", { class: "ex-fila esta", "aria-current": "page" }, dentro)
          : el("a", { class: "ex-fila", href: "#/doc/" + x.id }, dentro));
      })));
  }

  // 48zw: la del fee no cambia sola. Si falta asociarle una Factura 1, o una asociada se anuló, se avisa.
  function avisoAsociadas(doc, cadena, puede) {
    var f = doc.datos.factura;
    if (doc.tipo !== "factura_fee" || doc.estado !== "activo" || !f || f.fact_rel === "anula") return null;
    var refs = String(f.fact_ref || "").split(/\s*(?:,|;| y )\s*/).filter(Boolean);
    var tiene = function (l, n) { return l.some(function (x) { return x.toLowerCase() === n.toLowerCase(); }); };
    var delProveedor = cadena.filter(function (x) { return x.tipo === "factura_servicio"; });
    var faltan = delProveedor.filter(function (x) { return x.estado === "activo" && !tiene(refs, x.numero); }).map(function (x) { return x.numero; });
    var anuladas = delProveedor.filter(function (x) { return x.estado === "anulado" && tiene(refs, x.numero); }).map(function (x) { return x.numero; });
    if (!faltan.length && !anuladas.length) return null;
    var lista = function (l) { return l.length > 1 ? l.slice(0, -1).join(", ") + " y " + l[l.length - 1] : l[0]; };
    var deben = refs.filter(function (n) { return !tiene(anuladas, n); }).concat(faltan);
    return el("div", { class: "avisos-imp aviso-asociadas" },
      faltan.length ? el("p", { class: "aviso-imp", role: "alert", text: "Falta asociar " + (faltan.length > 1 ? "las " : "la ") + lista(faltan) + "." }) : null,
      anuladas.length ? el("p", { class: "aviso-imp", role: "alert", text: (anuladas.length > 1 ? "Las " + lista(anuladas) + " están anuladas y siguen asociadas." : "La " + anuladas[0] + " está anulada y sigue asociada.") }) : null,
      puede ? el("button", { type: "button", class: "btn btn-borde", text: faltan.length && anuladas.length ? "Editar y corregir" : faltan.length ? (faltan.length > 1 ? "Editar y agregarlas" : "Editar y agregarla") : (anuladas.length > 1 ? "Editar y quitarlas" : "Editar y quitarla"),
        onclick: function () { refsPendientes = { id: doc.id, refs: deben.join(", ") }; ir("#/doc/" + doc.id + "/editar"); } }) : null);
  }

  function dibujarDoc(v, doc, cadena, viaje, versiones) {
    var cfg = DOCS[doc.tipo];
    var d = doc.datos;
    var puede = yo.rol === "admin" || doc.usuario_id === yo.id;
    var activo = doc.estado === "activo";

    var cab = el("div", { class: "doc-cab" },
      activo ? null : el("div", { class: "doc-cab-arriba" }, el("span", { class: "fd-anulado", text: "Anulado" })),
      el("h1", { class: "tit" }, nombreDe(doc) + " ", el("span", { class: "tit-num", text: doc.numero })),
      doc.tipo === "voucher" && d.voucher ? el("p", { class: "doc-linea doc-titulo-v", text: P.tituloVoucher(cfg, d.voucher).toUpperCase() }) : null,
      el("p", { class: "doc-linea" }, el("a", { href: "#/cliente/" + doc.cliente_id, text: d.cliente.nombre }), d.viaje.destino ? ", " + d.viaje.destino : ""),
      doc.tipo === "voucher" && activo && puede ? el("button", { type: "button", class: "btn-texto", text: "Cambiar el número", onclick: function () { dlgNumero(doc); } }) : null);
    var suelto = doc.tipo === "recibo" || esFactura(doc.tipo);
    // 48zw: con dos o más facturas, el bloque «Expediente» las muestra y la línea solo lleva lo demás del viaje.
    var facturas = esFactura(doc.tipo) ? cadena.filter(function (x) { return esFactura(x.tipo); }) : [];
    var conExpediente = facturas.length > 1;
    var otros = cadena.filter(function (x) { return x.id !== doc.id && (suelto || x.tipo === "recibo" || esFactura(x.tipo)) && !(conExpediente && esFactura(x.tipo)); });
    v.append(cab);
    if (!suelto) v.append(ruta(doc, cadena));
    if (conExpediente) v.append(expediente(doc, facturas));
    var asociadas = avisoAsociadas(doc, cadena, puede);
    if (asociadas) v.append(asociadas);
    if (otros.length) {
      v.append(el("p", { class: "ligados" }, suelto && !conExpediente ? "Del mismo viaje: " : "También en este viaje: ",
        otros.map(function (x) { return el("a", { class: "p-num" + (x.estado === "anulado" ? " anulado" : ""), href: "#/doc/" + x.id, text: x.numero }); })));
    }

    if (viaje) {
      var sel = el("select", { class: "llenar viaje-sel", id: "viaje-estado", disabled: !puede, onchange: function () {
        api("documentos/" + doc.id + "/viaje", { method: "PUT", body: { estado: sel.value } }).then(function (r) { aviso("Viaje: " + VIAJE[r.viaje.estado] + "."); })
          .catch(function (e) { aviso(e.message); });
      } }, el("option", { value: "", text: "Automático (" + VIAJE[viaje.auto] + ")" }),
        Object.keys(VIAJE).map(function (k) { return el("option", { value: k, text: VIAJE[k] }); }));
      sel.value = viaje.manual;
      v.append(el("div", { class: "viaje-estado" }, el("label", { for: "viaje-estado", text: "Estado del viaje" }), sel));
    }

    var lado = el("div", { class: "doc-lado" });
    var mas = el("div", { class: "doc-mas" });
    var hojaPdf = el("div", { class: "pdf-marco" });
    var paginas = el("div", { class: "paginas" }, el("p", { class: "cargando", text: "Preparando el PDF…" }));
    hojaPdf.append(paginas);
    v.append(el("div", { class: "doc-cuerpo" }, lado, el("div", { class: "doc-pdf" }, hojaPdf), mas));

    // Del mismo viaje salen los demás documentos sin volver a escribir nada.
    var sig = el("div", { class: "siguiente" });
    if (activo && puede && doc.tipo !== "recibo" && !esFactura(doc.tipo)) {
      var hay = function (t) { return cadena.some(function (x) { return x.tipo === t && x.estado === "activo"; }); };
      var otro = function (texto, pedido) { sig.append(el("button", { type: "button", class: "btn btn-borde", text: texto, onclick: function (e) { convertir(doc, e.currentTarget, pedido); } })); };
      if (doc.tipo === "cotizacion" && !hay("proforma")) sig.append(botonPaso("Hacer la proforma", "Sale lista con los mismos datos.", function (b) { convertir(doc, b, { a: "proforma" }); }));
      if (doc.tipo === "proforma" || (doc.tipo === "comprobante" && doc.saldo > 0.004)) {
        sig.append(botonPaso("Registrar pago", doc.saldo > 0.004 ? "Saldo pendiente " + din(doc.saldo) + ". Sale el comprobante o recibo." : "Ya está pagada completa.", function () { dlgPago(doc); }, !(doc.saldo > 0.004)));
      }
      var hoteles = (d.hospedajes || []).length > 1 ? d.hospedajes : [null];
      if (doc.tipo !== "voucher") hoteles.forEach(function (h, i) { otro(h ? "Voucher de " + h.hotel : "Hacer el voucher", { a: "voucher", hotel: i }); });
      if (doc.tipo !== "cotizacion" && !hay("cotizacion")) otro("Hacer la cotización", { a: "cotizacion" });
      if (doc.tipo !== "proforma" && doc.tipo !== "cotizacion" && !hay("proforma")) otro("Hacer la proforma", { a: "proforma" });
    }

    if (activo && puede && !esFactura(doc.tipo) && FACTURAS.length && (d.vuelos || []).length) {
      // Con vuelos: una factura por aerolínea y una del fee, todas desde un botón.
      var hechas = cadena.filter(function (x) { return esFactura(x.tipo) && x.estado === "activo"; });
      sig.append(el("div", { class: "fact-botones" }, el("span", { class: "etq", text: "Facturas internas" }),
        el("a", { class: "btn btn-borde", href: "#/facturas/de/" + doc.id, text: "Generar facturas" }),
        hechas.length ? el("p", { class: "ligados" }, "Ya hechas: ", hechas.map(function (x) { return el("a", { class: "p-num", href: "#/doc/" + x.id, text: x.numero }); })) : null));
    } else if (activo && puede && !esFactura(doc.tipo) && FACTURAS.length) {
      sig.append(el("div", { class: "fact-botones" }, el("span", { class: "etq", text: "Facturas internas" }), el("div", { class: "acc-dos" }, FACTURAS.map(function (t) {
        var ya = cadena.filter(function (x) { return x.tipo === t && x.estado === "activo"; })[0];
        return el("a", { class: "btn btn-borde", href: ya ? "#/doc/" + ya.id : "#/factura/" + t.slice(8) + "/de/" + doc.id, text: ya ? "Ver " + ya.numero : DOCS[t].nombre });
      }))));
    }

    // De una factura sale la otra con el receptor y los pasajeros ya puestos (48zi).
    if (activo && puede && esFactura(doc.tipo) && FACTURAS.length > 1) {
      var otroT = FACTURAS.filter(function (t) { return t !== doc.tipo; })[0];
      var yaO = cadena.filter(function (x) { return x.tipo === otroT && x.estado === "activo"; })[0];
      sig.append(el("div", { class: "fact-botones" }, el("span", { class: "etq", text: "Facturas internas" }),
        el("a", { class: "btn btn-borde", href: yaO ? "#/doc/" + yaO.id : "#/factura/" + otroT.slice(8) + "/de/" + doc.id,
          text: yaO ? "Ver " + yaO.numero : "Hacer: " + DOCS[otroT].nombre + ", con estos datos" }),
        doc.tipo === "factura_servicio" ? el("a", { class: "btn btn-borde", href: "#/factura/otra/de/" + doc.id, text: "Agregar factura de otra aerolínea" }) : null));
    }

    var estadoPdf = { bytes: null, url: null, archivo: null };
    var bDesc = el("button", { type: "button", class: "btn btn-borde", icono: "bajar", disabled: true, onclick: descargar }, el("span", { text: "Descargar PDF" }));
    var bWa = el("button", { type: "button", class: "btn btn-wa", icono: "wa", disabled: true, onclick: compartir }, el("span", { text: "Compartir por WhatsApp" }));
    var bImp = el("button", { type: "button", class: "btn btn-borde", icono: "imprimir", disabled: true, onclick: imprimir }, el("span", { text: "Imprimir" }));
    var acciones = el("div", { class: "acciones" }, bWa, el("div", { class: "acc-dos" }, bDesc, bImp));

    var otras = el("div", { class: "otras" });
    if (activo && puede && doc.tipo === "proforma") otras.append(el("button", { type: "button", class: "btn btn-suave", text: "Actualizar tasa", onclick: function () { dlgTasa(doc); } }));
    if (activo && puede) otras.append(el("a", { class: "btn btn-suave", href: "#/doc/" + doc.id + "/editar", icono: "editar" }, el("span", { text: "Editar" })));
    if (doc.tipo !== "recibo" && !esFactura(doc.tipo)) otras.append(el("button", { type: "button", class: "btn btn-suave", text: "Duplicar viaje", onclick: function () { duplicar(doc); } }));
    otras.append(el("a", { class: "btn btn-suave", href: "#/cliente/" + doc.cliente_id, icono: "clientes" }, el("span", { text: "Ficha del cliente" })));
    if (activo && puede) otras.append(el("button", { type: "button", class: "btn btn-suave btn-rojo", text: "Anular", onclick: function () {
      confirmar("¿Anular " + doc.numero + "?", "El documento queda guardado con la marca «Anulado» y su número no se vuelve a usar." + (doc.tipo === "comprobante" ? " El pago sale de la proforma y el saldo vuelve a subir." : ""), "Anular documento", true).then(function (si) {
        if (!si) return;
        api("documentos/" + doc.id + "/anular", { method: "POST", body: {} }).then(function () { aviso(doc.numero + " quedó anulado."); vDoc(doc.id); }).catch(function (e) { aviso(e.message); });
      });
    } }));

    var info = el("dl", { class: "doc-info" },
      (doc.datos && doc.datos.asesor != null ? doc.datos.asesor : String(doc.asesor || "").replace(/\s*\([^)]*\)/g, "").trim()) ? el("div", null, el("dt", { text: "Asesor" }), el("dd", { text: doc.datos && doc.datos.asesor != null ? doc.datos.asesor : String(doc.asesor || "").replace(/\s*\([^)]*\)/g, "").trim() })) : null,
      el("div", null, el("dt", { text: E.emision }), el("dd", { text: P.fecha(doc.emision) })),
      esFactura(doc.tipo) ? el("div", null, el("dt", { text: "Total" }), el("dd", { text: bs(doc.total) })) : null,
      cfg.montos || doc.tipo === "recibo" ? el("div", null, el("dt", { text: doc.tipo === "recibo" ? "Monto" : E.total }), el("dd", { text: din(doc.total) })) : null,
      doc.tipo === "recibo" ? el("div", null, el("dt", { text: E.saldo }), el("dd", { text: din(doc.saldo) })) : null,
      cfg.pagos ? el("div", null, el("dt", { text: E.saldo }), el("dd", { class: doc.saldo > 0.004 ? "debe" : "", text: din(doc.saldo) })) : null);
    lado.append(sig, acciones);
    mas.append(info, otras);
    if (versiones.length) {
      mas.append(el("section", { class: "versiones" }, el("h2", { class: "sec-tit", text: "Versiones anteriores" }),
        el("ul", null, versiones.map(function (x) {
          var cuando = P.fecha(new Date(x.creado - 4 * 3600 * 1000).toISOString().slice(0, 10));
          return el("li", null,
            el("span", { text: "Antes del " + cuando + (x.tasa_anterior ? ", tasa " + NUM.format(x.tasa_anterior) : ", sin bolívares") + ". Cambió a " + NUM.format(x.tasa_nueva) + (x.quien ? " (" + x.quien + ")" : "") + "." }),
            el("button", { type: "button", class: "btn-texto", text: "Ver ese PDF", onclick: function () { dlgVersion(doc, x); } }));
        }))));
    }

    // Papel preimpreso (48zi): solo para las facturas. La elección y los ajustes quedan en este equipo.
    var esFact = esFactura(doc.tipo);
    var modo = esFact && leerPre().modo === "pre" ? "pre" : "completo";
    var avisos = el("div", { class: "avisos-imp" });
    var generacion = 0;
    function generar() {
      var mia = ++generacion;
      bDesc.disabled = bWa.disabled = bImp.disabled = true;
      if (estadoPdf.url) URL.revokeObjectURL(estadoPdf.url);
      vaciar(paginas).append(el("p", { class: "cargando", text: "Preparando el PDF…" }));
      var d2 = modo === "pre" ? Object.assign({}, doc, { _pre: Object.assign(ajustesPre(), numerosPre(doc)) }) : doc;
      // La vista en pantalla se arma aparte y sin el corrimiento de impresión: se ve centrada, como la hoja original.
      var dVista = modo === "pre" ? Object.assign({}, doc, { _pre: Object.assign(ajustesPre(), numerosPre(doc), { vista: true }) }) : null;
      var paso = (dVista ? hacerPDF(dVista) : Promise.resolve(null)).then(function (bytesVista) {
        return hacerPDF(d2).then(function (bytes) { return { bytes: bytes, vista: bytesVista }; });
      }).then(function (r) {
        var bytes = r.bytes;
        if (mia !== generacion) return;
        estadoPdf.bytes = bytes;
        var blob = new Blob([bytes], { type: "application/pdf" });
        estadoPdf.url = URL.createObjectURL(blob);
        estadoPdf.archivo = new File([blob], P.nombreArchivo(d2), { type: "application/pdf" });
        bDesc.disabled = bWa.disabled = bImp.disabled = false;
        estadoPdf.hojas = ultimasHojas;
        return avisarImpresion(d2).then(function () {
          return pintarPaginas(paginas, r.vista || bytes).catch(function (e) {
            console.error(e);
            vaciar(paginas).append(el("p", { class: "nota", text: "La vista previa no se pudo mostrar en este navegador, pero el PDF está listo: use Descargar o Compartir." }));
          });
        });
      }).catch(function (e) {
        console.error(e);
        vaciar(paginas).append(error("No se pudo preparar el PDF. Revise el internet y vuelva a abrir el documento."));
      });
      return paso;
    }
    alSalir(function () { if (estadoPdf.url) URL.revokeObjectURL(estadoPdf.url); });

    // Avisos antes de imprimir: en papel preimpreso, si no cabe en el área; en facturas, si los pasajeros ya no coinciden con la otra factura del viaje.
    function paxDe(x) { return ((x.datos.factura || {}).pasajeros || "").split("\n").map(function (t) { return t.trim(); }).filter(Boolean); }
    function avisosPax() {
      if (!esFact || !activo) return Promise.resolve("");
      var otras = cadena.filter(function (x) { return esFactura(x.tipo) && x.tipo !== doc.tipo && x.estado === "activo"; });
      // 48zw: con varias de un mismo tipo en el expediente, las listas de pasajeros no tienen por qué ser iguales.
      var delTipo = cadena.filter(function (x) { return x.tipo === doc.tipo && x.estado === "activo"; });
      if (otras.length !== 1 || delTipo.length > 1 || otras[0].id > doc.id) return Promise.resolve("");
      var o = otras[0];
      return api("documentos/" + o.id).then(function (r) {
        var mia = paxDe(doc), suya = paxDe(r.documento);
        if (mia.join("|") === suya.join("|")) return "";
        return "Los pasajeros de esta factura no coinciden con los de la " + o.numero + " (" + mia.length + " aquí y " + suya.length + " allá, o con otro orden o datos). Revíselos antes de imprimir.";
      }).catch(function () { return ""; });
    }
    var textoAvisos = [];
    function avisarImpresion(d2) {
      vaciar(avisos); textoAvisos = [];
      return avisosPax().then(function (px) {
        if (px) textoAvisos.push(px);
        if (d2._pre && estadoPdf.hojas > 1) return cuantosCaben(d2).then(function (t) { textoAvisos.push(t); });
      }).then(function () {
        textoAvisos.forEach(function (t) { avisos.append(el("p", { class: "aviso-imp", role: "alert", text: t })); });
      });
    }
    // Si no entra todo en el área: primero cuántas rutas caben (48zu); si ni con una, cuántos renglones (pasajeros y cargos).
    function cuantosCaben(d2) {
      var f = d2.datos.factura, pax = String(f.pasajeros || "").split("\n").filter(Boolean), ren = f.renglones.slice(), rutas = f.rutas || [];
      var total = pax.length + ren.length, m = P.medidasPre(CONF, d2._pre);
      var cmt = function (n) { return String(Math.round(n * 10) / 10).replace(".", ","); };
      var area = "No cabe en el área de " + cmt(m.area) + " × " + cmt(m.ancho - 2 * m.lados) + " cm";
      var normal = " También puede imprimirla en una hoja normal con el PDF completo.";
      var cuantas = function (n) { return n + (n === 1 ? " ruta" : " rutas"); };
      function probar(np, nr, nRutas) {
        var c = JSON.parse(JSON.stringify(d2));
        c.datos.factura.pasajeros = pax.slice(0, np).join("\n"); c.datos.factura.renglones = ren.slice(0, nr);
        if (rutas.length) c.datos.factura.rutas = rutas.slice(0, nRutas);
        return hacerPDF(c).then(function () { return ultimasHojas === 1; });
      }
      function porRutas(n) {
        if (n < 1) return Promise.resolve(0);
        return probar(pax.length, ren.length, n).then(function (cabe) { return cabe ? n : porRutas(n - 1); });
      }
      var np = pax.length, nr = ren.length;
      function paso() {
        if (np + nr <= 1) return Promise.resolve(0);
        if (np > 0) np--; else nr--;
        return probar(np, nr, 1).then(function (cabe) { return cabe ? np + nr : paso(); });
      }
      return porRutas(rutas.length - 1).then(function (n) {
        if (n) return area + ": con " + (pax.length === 1 ? "este pasajero" : "estos pasajeros") + " y cargos " + (n === 1 ? "cabe " : "caben ") + cuantas(n) + " y hay " + rutas.length + ". Quite " + cuantas(rutas.length - n) + " o haga dos facturas." + normal;
        return paso().then(function (caben) {
          return area + ": caben " + caben + " renglones de " + total + " (pasajeros y cargos juntos)" + (rutas.length > 1 ? " dejando una sola ruta" : "") + ". Quite pasajeros o cargos" + (rutas.length > 1 ? " y rutas" : "") + ", o haga dos facturas." + normal;
        });
      }).then(function (texto) { ultimasHojas = 2; return texto; });
    }

    if (esFact) {
      var bCompleto = el("button", { type: "button", class: "seg-b", text: "PDF completo", "aria-pressed": String(modo === "completo") });
      var bPre = el("button", { type: "button", class: "seg-b", text: "Papel preimpreso", "aria-pressed": String(modo === "pre") });
      var bAjustes = el("button", { type: "button", class: "btn btn-suave", text: "Ajustes de impresión", hidden: modo !== "pre", onclick: function () { dlgAjustesPre(function () { generar(); }); } });
      var poner = function (m) {
        if (m === modo) return;
        modo = m; guardarPre({ modo: m });
        bCompleto.setAttribute("aria-pressed", String(m === "completo")); bPre.setAttribute("aria-pressed", String(m === "pre"));
        bAjustes.hidden = m !== "pre"; cajaNums.hidden = m !== "pre";
        generar();
      };
      // Números que van junto a «FACTURA N°» y «Control N° 00-» de la hoja: se escriben aquí, se recuerdan por factura y, vacíos, no se imprime nada.
      var nums = numerosPre(doc);
      var iFact = areaDlg("pre-num-f", "N° de factura", nums.num_factura), iCtrl = areaDlg("pre-num-c", "N° de control (lo que va después de «00-»)", nums.num_control);
      var guardaNums = function () { guardarNumerosPre(doc, { num_factura: iFact.c.value.trim(), num_control: iCtrl.c.value.trim() }); generar(); };
      [iFact.c, iCtrl.c].forEach(function (c) { c.setAttribute("inputmode", "numeric"); c.setAttribute("data-libre", ""); c.setAttribute("maxlength", "14"); c.addEventListener("change", guardaNums); });
      var cajaNums = el("div", { class: "num-pre", hidden: modo !== "pre" }, iFact.caja, iCtrl.caja);
      bCompleto.onclick = function () { poner("completo"); }; bPre.onclick = function () { poner("pre"); };
      acciones.before(el("div", { class: "modo-imp" }, el("span", { class: "etq", text: "Imprimir en" }), el("div", { class: "seg", role: "group", "aria-label": "Tipo de hoja" }, bCompleto, bPre), bAjustes, cajaNums,
        el("p", { class: "ayuda", text: "«Papel preimpreso» imprime solo los datos de la factura, sin membrete, logo ni pie (ya vienen impresos en la hoja de media carta (139,7 × 215,9 mm)). Al imprimir elija papel Carta y escala 100 %, aunque ponga la hoja de media carta: los datos salen en el sitio por donde entra la hoja. Si deja vacíos los números, no se imprimen. Si sale corrida, use «Ajustes de impresión»." })));
    }
    hojaPdf.before(avisos);
    generar();

    function bajarArchivo() {
      var a = el("a", { href: estadoPdf.url, download: estadoPdf.archivo.name });
      document.body.append(a); a.click(); a.remove();
    }
    function descargar() { bajarArchivo(); aviso("Se descargó " + estadoPdf.archivo.name + "."); }
    function mensaje(nombre) {
      return "Buen día, " + nombre + ". Le envío su " + nombreDe(doc).toLowerCase() + " " + doc.numero +
        (d.viaje.destino ? " (" + d.viaje.destino + ")" : "") + ". " + AG.nombre_corto + ".";
    }
    // Antes de abrir WhatsApp, ella confirma a quién se saluda, a qué número va y qué dice el mensaje. Nada se envía solo.
    function compartir() {
      var f = estadoPdf.archivo;
      var saludoPor = primerNombre(d.cliente.contacto) || primerNombre(d.cliente.nombre);
      var iNombre = el("input", { class: "llenar", id: "wa-nombre", value: saludoPor, autocomplete: "off", autocapitalize: "words" });
      var iTel = el("input", { class: "llenar", id: "wa-tel", value: d.cliente.telefono || "", type: "tel", inputmode: "tel", autocomplete: "off", placeholder: "Ej.: 0414 123 4567" });
      var iMsg = el("textarea", { class: "llenar", id: "wa-msg", rows: "4" });
      iMsg.value = mensaje(saludoPor);
      var editado = false;
      iMsg.addEventListener("input", function () { editado = true; });
      iNombre.addEventListener("input", function () { if (!editado) iMsg.value = mensaje(iNombre.value.trim()); });
      var err = el("div");
      var celular = esTelefono() && navigator.canShare && navigator.canShare({ files: [f] });
      function compartirPdf(d2) {
        navigator.share({ files: [f], title: nombreDe(doc) + " " + doc.numero, text: iMsg.value }).then(function () { d2.close(); }).catch(function (e) {
          if (e && e.name !== "AbortError") aviso("No se pudo abrir la hoja de compartir. Use Descargar PDF.");
        });
      }
      function enviar(aEste, d2) {
        vaciar(err);
        var texto = iMsg.value.trim();
        if (!texto) { err.append(error("Escriba el mensaje.")); return; }
        var tel = telWa(iTel.value);
        if (aEste && !tel) { err.append(error("Revise el número: debe tener código de área, por ejemplo 0414 123 4567.")); return; }
        // En el teléfono se comparte el PDF con la hoja del sistema y ella escoge el chat.
        if (celular) { compartirPdf(d2); return; }
        // Computadora: se baja el PDF y WhatsApp Web abre con el mensaje listo para adjuntarlo.
        window.open("https://wa.me/" + (aEste ? tel : "") + "?text=" + encodeURIComponent(texto), "_blank", "noopener");
        bajarArchivo();
        aviso("Se descargó el PDF. Adjúntelo en el chat de WhatsApp que se abrió.");
        d2.close();
      }
      var bEste = el("button", { type: "button", class: "btn btn-wa", text: "Enviar a este número", onclick: function () { enviar(true, dlg); } });
      var bOtro = el("button", { type: "button", class: "btn btn-borde", text: "Elegir otro contacto", onclick: function () { enviar(false, dlg); } });
      var dlg = dialogo("Antes de enviar", el("div", { class: "pila wa-hoja" },
        el("p", { class: "linea", text: "Revise a quién va y qué dice. Nada se envía hasta que usted toque un botón y confirme en WhatsApp." }),
        el("div", { class: "campo" }, el("label", { for: "wa-nombre", text: "Nombre al que se saluda" }), iNombre),
        el("div", { class: "campo" }, el("label", { for: "wa-tel", text: "Número de WhatsApp" }), iTel),
        el("div", { class: "campo" }, el("label", { for: "wa-msg", text: "Mensaje" }), iMsg),
        celular ? el("p", { class: "ayuda", text: "En el teléfono se abre la hoja de compartir con el PDF adjunto: escoja WhatsApp y el chat." }) : null,
        err), [bEste, bOtro]);
    }
    function imprimir() {
      if (textoAvisos.length) {
        confirmar("Antes de imprimir", textoAvisos.join(" "), "Imprimir de todos modos").then(function (si) { if (si) abrirImpresion(estadoPdf.url, alSalir); });
        return;
      }
      abrirImpresion(estadoPdf.url, alSalir);
    }
  }

  function abrirImpresion(url, alSalir) {
    if (esTelefono()) { window.open(url, "_blank"); return; }
    var fr = el("iframe", { class: "imprimir-marco", src: url, title: "Imprimir" });
    fr.onload = function () {
      try { fr.contentWindow.focus(); fr.contentWindow.print(); } catch (e) { window.open(url, "_blank"); }
    };
    document.body.append(fr);
    alSalir(function () { fr.remove(); });
  }

  /* ---------- papel preimpreso: ajustes y hoja de calibración (48zi) ---------- */

  var CLAVE_PRE = "yt_preimpresa";
  // Los desplazamientos guardados antes del 48zs corregían un PDF de otro tamaño: ya no sirven y se ponen en 0 una sola vez.
  // 48zv: la agencia puede fijar un desplazamiento vertical para todos los equipos. Un 0 guardado antes de eso cede el paso al de la agencia;
  // un 0 puesto a propósito después (v 3) se respeta, igual que cualquier otro valor.
  function leerPre() { try { var a = JSON.parse(localStorage.getItem(CLAVE_PRE) || "{}") || {}; if (a.v !== 3) { if (a.v !== 2) { delete a.dx; delete a.dy; } else if (Number(a.dy) === 0) delete a.dy; } return a; } catch (e) { return {}; } }
  function guardarPre(cambios) {
    try { var a = leerPre(); for (var k in cambios) { if (cambios[k] == null) delete a[k]; else a[k] = cambios[k]; } a.v = 3; localStorage.setItem(CLAVE_PRE, JSON.stringify(a)); } catch (e) { /* sin almacenamiento */ }
  }
  function ajustesPre() { var a = leerPre(); return { arriba: a.arriba, alto: a.alto, lados: a.lados, dx: a.dx, dy: a.dy, entrada: a.entrada }; }
  // Números de factura y de control de cada documento (solo en este equipo).
  function numerosPre(doc) {
    try { var o = JSON.parse(localStorage.getItem("yt_pre_num_" + doc.id) || "{}") || {}; return { num_factura: o.num_factura || "", num_control: o.num_control || "" }; } catch (e) { return { num_factura: "", num_control: "" }; }
  }
  function guardarNumerosPre(doc, o) { try { localStorage.setItem("yt_pre_num_" + doc.id, JSON.stringify(o)); } catch (e) { /* sin almacenamiento */ } }
  var cm = function (n) { return String(Math.round(n * 100) / 100).replace(".", ","); };

  function dlgAjustesPre(despues) {
    var m = P.medidasPre(CONF, ajustesPre()), base = P.medidasPre(CONF, {});
    var mmTxt = function (n) { return n ? String(n).replace(".", ",") : "0"; };
    var f = {
      dx: areaDlg("pi-dx", "Desplazamiento horizontal (mm): + a la derecha, − a la izquierda", mmTxt(m.dx)),
      dy: areaDlg("pi-dy", "Desplazamiento vertical (mm): + hacia abajo, − hacia arriba", mmTxt(m.dy)),
      arriba: areaDlg("pi-arriba", "Margen superior (cm desde el borde de arriba)", cm(m.arriba)),
      alto: areaDlg("pi-alto", "Alto disponible (cm)", cm(m.area)),
      lados: areaDlg("pi-lados", "Márgenes laterales (cm)", cm(m.lados)),
    };
    Object.keys(f).forEach(function (k) { f[k].c.setAttribute("inputmode", k === "dx" || k === "dy" ? "text" : "decimal"); });  // los desplazamientos llevan signo y el teclado de montos del iPhone no lo trae
    var entrada = el("select", { class: "llenar", id: "pi-entrada" }, [["centro", "Al centro de la bandeja"], ["izquierda", "Pegada a la izquierda"], ["derecha", "Pegada a la derecha"]].map(function (o) { return el("option", { value: o[0], text: o[1] }); }));
    entrada.value = m.entrada;
    var err = el("div");
    var leer = function () {
      var o = { entrada: entrada.value, arriba: aNum(f.arriba.c.value), alto: aNum(f.alto.c.value), lados: aNum(f.lados.c.value), dx: aNum(f.dx.c.value) || 0, dy: aNum(f.dy.c.value) || 0 };
      if (!(o.arriba >= 0 && o.arriba < 10) || !(o.alto >= 5 && o.alto <= 18) || !(o.lados >= 0 && o.lados < 3)) return null;
      if (Math.abs(o.dx) > 15 || Math.abs(o.dy) > 15) return null;
      if (o.arriba + o.alto > m.alto - 0.2) return null;
      return o;
    };
    var dlg = dialogo("Ajustes de impresión", el("div", { class: "pila" },
      el("p", { class: "linea", text: "Hoja preimpresa de " + cm(m.ancho) + " × " + cm(m.alto) + " cm. El área de impresión es el espacio en blanco entre el membrete (arriba) y el recuadro de la imprenta (abajo). Cada impresora corre un poco: imprima la hoja de calibración en papel normal, póngala contra la luz sobre una hoja preimpresa y corrija con los dos desplazamientos." }),
      el("div", { class: "campo" }, el("label", { for: "pi-entrada", text: "Por dónde entra la hoja en la impresora" }), entrada)
      , f.dx.caja, f.dy.caja,
      el("details", { class: "ajuste-fino" }, el("summary", { text: "Medidas de la hoja (casi nunca se tocan)" }), el("div", { class: "pila" }, f.arriba.caja, f.alto.caja, f.lados.caja)),
      err,
      el("button", { type: "button", class: "btn btn-borde", text: "Imprimir hoja de calibración", onclick: function () {
        var o = leer(); vaciar(err);
        if (!o) { err.append(error("Revise las medidas: el área tiene que caber en la hoja y el desplazamiento no pasar de 15 mm.")); return; }
        hojaCalibracion(o);
      } }),
      el("p", { class: "ayuda", text: "Al imprimir deje el diálogo así: escala 100 % (nunca «ajustar a la página»), márgenes ninguno, sin encabezados y pies de página, tamaño de papel CARTA (aunque la hoja que ponga sea de media carta) y orientación vertical." })), [
      el("button", { class: "btn btn-marca", type: "button", text: "Guardar", onclick: function () {
        var o = leer(); vaciar(err);
        if (!o) { err.append(error("Revise las medidas: el área tiene que caber en la hoja (arriba + alto menos que " + cm(m.alto) + " cm) y el desplazamiento no pasar de 15 mm.")); return; }
        guardarPre(o); dlg.close(); aviso("Ajustes guardados en este equipo."); despues();
      } }),
      el("button", { class: "btn btn-suave", type: "button", text: "Volver a los valores de la hoja", onclick: function () {
        guardarPre({ arriba: null, alto: null, lados: null, dx: null, dy: null, entrada: null }); dlg.close(); aviso("Quedaron los valores de la hoja."); despues();
      } }),
    ]);
  }

  // Hoja de calibración (media carta): rejilla en milímetros, reglas en cm, las zonas de la hoja preimpresa y dónde caerá lo que se imprime.
  // Azul = lo que ya viene impreso en la hoja (no se mueve). Negro y rojo = lo que imprime el panel, con el desplazamiento puesto.
  // Se imprime en papel normal y se superpone, contra la luz, a una hoja preimpresa.
  function hojaCalibracion(aj) {
    cargarPdfmake().then(function (pm) {
      var m = P.medidasPre(CONF, aj), K = 72 / 2.54, W = m.ancho * K, H = m.alto * K, mm = K / 10, OX = m.ox * K;  // OX: dónde empieza la media carta dentro del papel de la impresora
      var AZ = "#1f4fbf", RJ = "#d02020", cv = [], marcas = [];
      var linea = function (x1, y1, x2, y2, w, c, dash) { var o = { type: "line", x1: x1 + OX, y1: y1, x2: x2 + OX, y2: y2, lineWidth: w, lineColor: c }; if (dash) o.dash = { length: dash }; cv.push(o); };
      var caja = function (x, y, w, h, lw, c, dash) { var o = { type: "rect", x: x + OX, y: y, w: w, h: h, lineWidth: lw, lineColor: c }; if (dash) o.dash = { length: dash }; cv.push(o); };
      var rotulo = function (t, x, y, o) { var r = { text: t, fontSize: 5.5, absolutePosition: { x: x + OX, y: y } }; if (o) for (var k in o) r[k] = o[k]; marcas.push(r); };
      // Rejilla: cada milímetro muy suave, cada 5 mm suave, cada centímetro marcada con su número.
      var nx = Math.round(m.ancho * 10), ny = Math.round(m.alto * 10);
      for (var i = 0; i <= nx; i++) { var cx = i * mm; linea(cx, 0, cx, H, i % 10 === 0 ? 0.55 : i % 5 === 0 ? 0.3 : 0.1, i % 10 === 0 ? "#808080" : i % 5 === 0 ? "#a8a8a8" : "#d6d6d6"); }
      for (var j = 0; j <= ny; j++) { var cy = j * mm; linea(0, cy, W, cy, j % 10 === 0 ? 0.55 : j % 5 === 0 ? 0.3 : 0.1, j % 10 === 0 ? "#808080" : j % 5 === 0 ? "#a8a8a8" : "#d6d6d6"); }
      for (var a = 1; a < m.ancho; a++) { rotulo(String(a), a * K + 1.5, 2, { bold: true }); rotulo(String(a), a * K + 1.5, H - 8, { bold: true }); }
      for (var b = 1; b < m.alto; b++) { rotulo(String(b), 2, b * K + 1, { bold: true }); rotulo(String(b), W - 8, b * K + 1, { bold: true }); }
      caja(0.3, 0.3, W - 0.6, H - 0.6, 0.8, "#000000");

      // Lo que ya viene impreso en la hoja (azul, sin desplazamiento): el membrete llega hasta arriba, el recuadro de la imprenta ocupa su franja.
      var yMemb = m.arriba * K;
      caja(m.lados * K, 0, (m.ancho - 2 * m.lados) * K, yMemb, 0.6, AZ, 3);
      rotulo("MEMBRETE Y LOGO (ya impresos)", m.lados * K + 4, yMemb - 8, { color: AZ, fontSize: 5 });
      var yPie = m.pieArriba * K, hPie = (m.pieAbajo - m.pieArriba) * K;
      caja(m.lados * K, yPie, (m.ancho - 2 * m.lados) * K, hPie, 0.6, AZ, 3);
      rotulo("RECUADRO DE LA IMPRENTA (ya impreso)", m.lados * K + 4, yPie - 7, { color: AZ, fontSize: 5 });

      // Lo que imprime el panel, con el desplazamiento: el área del cuerpo y los dos números.
      var ox = m.dx * mm, oy = m.dy * mm;
      var x0 = m.lados * K + ox, y0 = m.arriba * K + oy, w = (m.ancho - 2 * m.lados) * K, h = m.area * K;
      caja(x0, y0, w, h, 1, "#000000");
      linea(x0 + w / 2, y0, x0 + w / 2, y0 + h, 0.4, "#808080", 3); linea(x0, y0 + h / 2, x0 + w, y0 + h / 2, 0.4, "#808080", 3);
      var num = function (pos, texto, etq) {
        var nx0 = pos.x * K + ox, ny0 = pos.y * K + oy;
        linea(nx0 - 8, ny0, nx0 + 8, ny0, 0.6, RJ); linea(nx0, ny0 - 8, nx0, ny0 + 8, 0.6, RJ);
        caja(nx0, ny0 - 7.5, (m.ancho - 0.4) * K - nx0 + ox, 15, 0.6, RJ, 2);
        marcas.push({ text: texto, font: "Txt", bold: true, fontSize: 11, color: RJ, absolutePosition: { x: nx0 + 2 + OX, y: ny0 - 6.2 } });
        rotulo(etq, nx0 + 1, ny0 + 8.5, { color: RJ, fontSize: 5 });
      };
      num(m.numControl, "002351", "control");
      num(m.numFactura, "2201", "factura");
      var txt = function (t, y, extra) { var o = { text: t, fontSize: 7, color: "#000000" }; if (extra) for (var k in extra) o[k] = extra[k]; return { columns: [Object.assign({ width: w - 14 }, o)], absolutePosition: { x: x0 + 7 + OX, y: y } }; };
      var cuerpo = [
        txt("HOJA DE CALIBRACIÓN", y0 + 8, { bold: true, fontSize: 9 }),
        txt("Se imprime en papel normal (escala 100 %, sin márgenes) y se pone contra la luz sobre una hoja preimpresa.", y0 + 24),
        txt("1) El recuadro negro debe quedar dentro del espacio en blanco, sin tocar lo azul.", y0 + 46),
        txt("2) «002351» y «2201» (rojo) deben caer sobre los espacios de «Control N° 00-» y «FACTURA N°».", y0 + 58),
        txt("3) Si todo está corrido, mida cuántos milímetros con la rejilla y póngalos en «Ajustes de impresión»: horizontal + a la derecha, vertical + hacia abajo.", y0 + 70, { width: w - 14 }),
        txt("Desplazamiento puesto ahora: horizontal " + String(m.dx).replace(".", ",") + " mm, vertical " + String(m.dy).replace(".", ",") + " mm.", y0 + 98, { bold: true }),
        txt("Área: " + cm(m.ancho - 2 * m.lados) + " × " + cm(m.area) + " cm, a " + cm(m.arriba) + " cm del borde de arriba. Rejilla: 1 mm, 5 mm y 1 cm (números en cm).", y0 + 110),
        txt("Texto de prueba, igual al de la factura (7,6 pt): Nombre o Razón Social — CLIENTE DE EJEMPLO, Nº de Rif ó Cédula ó Pasaporte V-00000000.", y0 + 134, { fontSize: 7.6 }),
      ];
      var dd = {
        pageSize: { width: m.papelAncho * K, height: m.papelAlto * K }, pageMargins: [0, 0, 0, 0],
        defaultStyle: { font: "Txt", fontSize: 7.5 },
        content: [{ canvas: cv, absolutePosition: { x: 0, y: 0 } }].concat(marcas, cuerpo),
      };
      pm.createPdf(dd).getBuffer(function (b) {
        var url = URL.createObjectURL(new Blob([new Uint8Array(b)], { type: "application/pdf" }));
        abrirImpresion(url, function (fn) { setTimeout(fn, 600000); });
      });
    }).catch(function (e) { console.error(e); aviso("No se pudo preparar la hoja de calibración. Revise el internet."); });
  }

  function dlgTasa(doc) {
    var antes = doc.datos.bs || {};
    var tasa = el("input", { class: "llenar llenar-monto", id: "t-tasa", inputmode: "decimal", "data-tasa": "", placeholder: "0,00", autocomplete: "off" });
    var queda = el("p", { class: "ayuda", "aria-live": "polite" });
    var err = el("div");
    tasa.addEventListener("input", function () { var n = aNum(tasa.value); queda.textContent = n ? "Monto total: " + bs(doc.total * n) : ""; });
    var btn = el("button", { type: "button", class: "btn btn-marca", text: "Actualizar y ver PDF", onclick: function () {
      vaciar(err);
      var n = aNum(tasa.value);
      if (!(n > 0)) { err.append(error("Escriba la tasa BCV de hoy.")); tasa.focus(); return; }
      btn.disabled = true;
      api("documentos/" + doc.id + "/tasa", { method: "POST", body: { tasa: n } }).then(function (r) {
        d.close(); aviso(r.igual ? "Ya tenía esa tasa con fecha de hoy." : "Tasa actualizada en " + doc.numero + "."); vDoc(doc.id);
      }).catch(function (e) { btn.disabled = false; err.append(error(e.message)); });
    } });
    var d = dialogo("Actualizar tasa", el("div", { class: "pila" },
      el("p", { class: "linea", text: doc.numero + " conserva su número y su fecha de emisión." + (antes.mostrar && antes.tasa ? " Tasa actual: " + NUM.format(antes.tasa) + "." : "") }),
      el("div", { class: "campo" }, el("label", { for: "t-tasa", text: "Tasa BCV de hoy (Bs. por dólar)" }), tasa), queda, err), [btn]);
    setTimeout(function () { tasa.focus(); }, 60);
  }

  // El PDF como estaba antes de un cambio de tasa.
  function dlgVersion(doc, x) {
    var paginas = el("div", { class: "paginas" }, el("p", { class: "cargando", text: "Preparando el PDF…" }));
    var archivo = null;
    var btn = el("button", { type: "button", class: "btn btn-marca", text: "Descargar PDF", disabled: true, onclick: function () {
      var url = URL.createObjectURL(archivo), a = el("a", { href: url, download: archivo.name });
      document.body.append(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    } });
    dialogo(doc.numero + ", versión anterior", paginas, [btn]);
    var viejo = Object.assign({}, doc, { datos: x.datos });
    hacerPDF(viejo).then(function (bytes) {
      archivo = new File([bytes], P.nombreArchivo(viejo).replace(/\.pdf$/, " (version anterior).pdf"), { type: "application/pdf" });
      btn.disabled = false;
      return pintarPaginas(paginas, bytes);
    }).catch(function (e) { console.error(e); if (!archivo) vaciar(paginas).append(error("No se pudo preparar el PDF.")); });
  }

  function botonPaso(txt, sub, accion, apagado) {
    var b = el("button", { type: "button", class: "paso", disabled: apagado, onclick: function () { accion(b); } },
      el("span", { class: "paso-txt" }, el("strong", { text: txt }), el("span", { text: sub })), el("span", { class: "paso-ico", icono: "flecha" }));
    return b;
  }

  function convertir(doc, b, pedido) {
    b.disabled = true;
    api("documentos/" + doc.id + "/convertir", { method: "POST", body: pedido }).then(function (r) {
      aviso(r.existia ? "Ya existía " + r.numero + ". Se lo mostramos." : CORTO[pedido.a] + " " + r.numero + (MASC[pedido.a] ? " quedó listo" : " quedó lista") + " con los mismos datos.");
      ir("#/doc/" + r.id);
    }).catch(function (e) { b.disabled = false; aviso(e.message); });
  }

  // Copia un viaje anterior como cotización nueva: mismos servicios, sin fechas, pagos ni número.
  function duplicar(doc) {
    var m = modeloDe(doc), base = modeloVacio("cotizacion");
    if (m.formato !== 2) { ponerBloques(m); m.condicion_pago = "Contado"; }
    delete m.pago; delete m.abonos; delete m.abonos_previos; delete m.voucher; delete m.concepto; delete m.saldo_pendiente; m.titulo_doc = "";
    m.emision = hoy(); m.validez_dias = base.validez_dias; delete m.bs.guardada; delete m.bs.fecha;
    if (!m.renglones.length) m.renglones = base.renglones;
    m.viaje.ida = ""; m.viaje.vuelta = ""; m.viaje.noches = 0; m.viaje.nochesAMano = false;
    m.vuelos.forEach(function (x) { x.fecha = ""; }); m.traslados.forEach(function (x) { x.fecha = ""; }); m.actividades.forEach(function (x) { x.fecha = ""; });
    m.seguros.forEach(function (x) { x.desde = ""; x.hasta = ""; x.poliza = ""; }); m.esims.forEach(function (x) { x.activacion = ""; x.codigo = ""; });
    m.hospedajes.forEach(function (x) { x.entrada = ""; x.salida = ""; });
    try { localStorage.setItem(claveBorrador("cotizacion"), JSON.stringify({ m: m, actualizado: null, cuando: Date.now() })); } catch (e) { aviso("No hay espacio en este equipo para copiarlo."); return; }
    ir("#/nuevo/cotizacion");
    aviso("Copiado de " + doc.numero + ". Ponga las fechas nuevas.");
  }

  function dlgPago(doc) {
    var saldo = doc.saldo;
    var monto = el("input", { class: "llenar llenar-monto", id: "p-monto", inputmode: "decimal", value: NUM.format(saldo), autocomplete: "off" });
    var fecha = el("input", { class: "llenar llenar-chico", id: "p-fecha", type: "date", value: hoy(), max: hoy() });
    var ref = el("input", { class: "llenar", id: "p-ref", autocomplete: "off" });
    var met = "";
    var metodo = el("div", { class: "segmento segmento-envuelve", role: "radiogroup", "aria-label": "Método de pago" });
    L.metodos_pago.forEach(function (o) {
      metodo.append(el("button", { type: "button", role: "radio", "aria-checked": "false", text: o, onclick: function (e) {
        met = o; metodo.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-checked", String(x === e.currentTarget)); });
      } }));
    });
    var titulo = TITULOS[0] || "";
    var segT = el("div", { class: "segmento segmento-envuelve", role: "radiogroup", "aria-label": "Título del documento" });
    TITULOS.forEach(function (o) {
      segT.append(el("button", { type: "button", role: "radio", "aria-checked": String(o === titulo), text: o, onclick: function (e) {
        titulo = o; segT.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-checked", String(x === e.currentTarget)); });
      } }));
    });
    var queda = el("p", { class: "ayuda" });
    var err = el("div");
    function calc() { var n = aNum(monto.value) || 0; queda.textContent = "Después de este pago queda debiendo " + din(Math.max(0, saldo - n)) + "."; }
    monto.addEventListener("input", calc); calc();
    var btn = el("button", { type: "button", class: "btn btn-marca", text: "Registrar pago y ver el documento", onclick: function () {
      vaciar(err);
      var n = aNum(monto.value);
      if (!(n > 0)) { err.append(error("Escriba el monto recibido.")); monto.focus(); return; }
      if (n > saldo + 0.004) { err.append(error("El monto pasa del saldo pendiente (" + din(saldo) + ").")); monto.focus(); return; }
      if (!fecha.value && !fecha.validity.badInput) { err.append(error("Escriba la fecha del pago.")); fecha.focus(); return; }
      if (frenar(err, d)) return;
      btn.disabled = true; btn.textContent = "Registrando…";
      api("documentos/" + doc.id + "/pago", { method: "POST", body: { titulo_doc: titulo, pago: { monto: n, fecha: fecha.value, metodo: met, referencia: ref.value } } }).then(function (r) {
        d.close(); aviso("Pago registrado. Comprobante " + r.numero + "."); ir("#/doc/" + r.id);
      }).catch(function (e) { btn.disabled = false; btn.textContent = "Registrar pago y ver el documento"; err.append(error(e.message)); });
    } });
    var d = dialogo("Registrar pago", el("div", { class: "pila" },
      el("p", { class: "linea", text: "Saldo pendiente de " + doc.numero + ": " + din(saldo) + "." }),
      el("div", { class: "campo" }, el("label", { for: "p-monto", text: "Monto recibido (" + M.simbolo + ")" }), monto),
      el("div", { class: "campo" }, el("label", { for: "p-fecha", text: "Fecha del pago" }), fecha),
      el("div", { class: "campo" }, el("span", { class: "etq", text: "Método" }), metodo),
      el("div", { class: "campo" }, el("label", { for: "p-ref", text: "Referencia (opcional)" }), ref),
      TITULOS.length ? el("div", { class: "campo" }, el("span", { class: "etq", text: "Título del documento" }), segT) : null,
      queda, err), [btn]);
    obligatorios(d, ["p-monto", "p-fecha"]);
    setTimeout(function () { monto.select(); }, 60);
  }

  /* ---------- clientes ---------- */

  function vClientes() {
    var v = pantalla("Clientes");
    var res = el("div");
    if (enlaceEjemplos()) alFinal(v, enlaceEjemplos());
    v.append(el("p", { class: "linea", text: "Se guardan solos al hacer un documento." }),
      yo.rol === "admin" ? el("button", { type: "button", class: "btn btn-borde", onclick: function () { dlgImportar(function () { cargar(""); }); } }, el("span", { text: "Importar desde Excel o CSV" })) : null,
      buscador("Nombre, cédula o teléfono", cargar), res);
    function cargar(q) {
      vaciar(res); cargando(res);
      api("clientes" + (q ? "?q=" + encodeURIComponent(q) : "")).then(function (d) {
        vaciar(res);
        if (!d.clientes.length) { res.append(el("p", { class: "vacio", text: q ? "No hay clientes con «" + q + "»." : "Todavía no hay clientes. Aparecen aquí al hacer el primer documento." })); return; }
        res.append(el("div", { class: "lista" }, d.clientes.map(function (c) {
          return el("a", { class: "fc", href: "#/cliente/" + c.id },
            el("span", { class: "fc-nom", text: c.nombre }),
            el("span", { class: "fc-datos", text: [c.documento, c.telefono].filter(Boolean).join("   ") || "Sin cédula ni teléfono" }),
            el("span", { class: "fc-abajo" }, el("span", { text: c.documentos === 1 ? "1 documento" : c.documentos + " documentos" }),
              c.saldo > 0.004 ? el("span", { class: "fd-saldo", text: "Debe " + din(c.saldo) }) : null));
        })));
      }).catch(function (e) { vaciar(res).append(error(e.message)); });
    }
    cargar("");
  }

  // Importar clientes desde Excel o CSV. El archivo se lee en este equipo; solo los clientes viajan a la base del panel.
  function dlgImportar(alTerminar) {
    var CAMPOS = [["documento", "RIF o cédula", /rif|c[eé]dula|documento|identidad|ci\b/i], ["nombre", "Nombre o razón social", /nombre|raz[oó]n|cliente|empresa/i],
      ["direccion", "Dirección", /direcci/i], ["telefono", "Teléfono", /tel[eé]f|celular|whats|m[oó]vil|movil/i], ["correo", "Correo", /correo|mail/i], ["contacto", "Persona de contacto", /contacto/i]];
    var filas = [], cabeza = [], plan = [];
    var cuerpo = el("div", { class: "pila imp-caja" });
    var archivo = el("input", { type: "file", id: "imp-archivo", class: "llenar", accept: ".xlsx,.xls,.csv,text/csv" });
    var zona = el("div", { class: "pila" }), err = el("div");
    cuerpo.append(el("p", { class: "linea", text: "Suba su archivo de clientes. Se lee aquí, en su equipo; solo se guardan los clientes en el panel." }),
      el("div", { class: "campo" }, el("label", { for: "imp-archivo", text: "Archivo (.xlsx o .csv)" }), archivo), zona, err);
    var dlg = dialogo("Importar clientes", cuerpo, []);
    var plano = function (x) { return String(x || "").toUpperCase().replace(/[^A-Z0-9]/g, ""); };

    archivo.addEventListener("change", function () {
      var f = archivo.files[0]; vaciar(zona); vaciar(err);
      if (!f) return;
      if (f.size > 8 * 1024 * 1024) { err.append(error("El archivo pesa demasiado. Use uno de menos de 8 MB.")); return; }
      zona.append(el("p", { class: "cargando", text: "Leyendo el archivo…" }));
      cargarScript(XLSX_URL).then(function () {
        var lee = /\.csv$/i.test(f.name) ? f.text().then(function (t) { return window.XLSX.read(t.replace(/^\uFEFF/, ""), { type: "string" }); })
          : f.arrayBuffer().then(function (b) { return window.XLSX.read(b, { type: "array" }); });
        return lee;
      }).then(function (libro) {
        var hoja = libro.Sheets[libro.SheetNames[0]];
        var datos = window.XLSX.utils.sheet_to_json(hoja, { header: 1, raw: false, defval: "" });
        datos = datos.filter(function (r) { return r.some(function (c) { return String(c).trim(); }); });
        if (datos.length < 2) throw new Error("No encontré clientes en el archivo. La primera fila debe tener los títulos de las columnas.");
        if (datos.length > 5001) throw new Error("El archivo tiene más de 5.000 clientes. Divídalo en dos y súbalos por separado.");
        cabeza = datos[0].map(function (c, i) { return String(c).trim() || "Columna " + (i + 1); }).slice(0, 40);
        filas = datos.slice(1);
        mapear();
      }).catch(function (e) { vaciar(zona); err.append(error(e.message || "No se pudo leer el archivo.")); });
    });

    function mapear() {
      vaciar(zona);
      var sel = {}, previa = el("div", { class: "imp-previa" });
      var rej = el("div", { class: "pila" });
      CAMPOS.forEach(function (c) {
        var s = el("select", { class: "llenar", id: "imp-" + c[0] }, el("option", { value: "-1", text: "No importar" }), cabeza.map(function (h, i) { return el("option", { value: String(i), text: h }); }));
        var g = cabeza.findIndex(function (h) { return c[2].test(h); });
        s.value = String(g);
        s.addEventListener("change", pintarPrevia);
        sel[c[0]] = s;
        rej.append(el("div", { class: "campo" }, el("label", { for: s.id, text: c[1] }), s));
      });
      var modo = "omitir";
      var radios = el("div", { class: "segmento segmento-envuelve", role: "radiogroup", "aria-label": "Si el RIF o la cédula ya existe" });
      [["omitir", "Omitir los que ya existen"], ["actualizar", "Actualizar los que ya existen"]].forEach(function (o) {
        radios.append(el("button", { type: "button", role: "radio", "aria-checked": String(modo === o[0]), text: o[1], onclick: function () {
          modo = o[0]; radios.querySelectorAll("button").forEach(function (b, i) { b.setAttribute("aria-checked", String(["omitir", "actualizar"][i] === modo)); });
        } }));
      });
      zona.append(el("p", { class: "linea", text: filas.length + " filas. Diga qué columna va en cada dato." }), rej,
        el("p", { class: "fijo", text: "Si un RIF o cédula ya está guardado" }), radios, previa);
      function valoresDe(r) {
        var o = {};
        CAMPOS.forEach(function (c) { var i = Number(sel[c[0]].value); o[c[0]] = i >= 0 ? String(r[i] == null ? "" : r[i]).trim() : ""; });
        return o;
      }
      function pintarPrevia() {
        vaciar(previa);
        var cols = CAMPOS.filter(function (c) { return Number(sel[c[0]].value) >= 0; });
        var t = el("table", { class: "imp-tabla" }, el("thead", null, el("tr", null, cols.map(function (c) { return el("th", { text: c[1] }); }))),
          el("tbody", null, filas.slice(0, 5).map(function (r) { var o = valoresDe(r); return el("tr", null, cols.map(function (c) { return el("td", { text: o[c[0]] }); })); })));
        previa.append(el("p", { class: "fijo", text: "Vista previa de las primeras 5 filas" }), el("div", { class: "imp-scroll" }, t));
      }
      pintarPrevia();

      var res = el("div", { class: "pila" });
      var bRev = el("button", { type: "button", class: "btn btn-borde", text: "Revisar antes de importar", onclick: function () { correr(true); } });
      var bImp = el("button", { type: "button", class: "btn btn-marca", text: "Importar ahora", onclick: function () { correr(false); } });
      zona.append(el("div", { class: "acc-dos" }, bRev, bImp), res);

      function correr(simular) {
        vaciar(res); vaciar(err);
        if (Number(sel.documento.value) < 0 || Number(sel.nombre.value) < 0) { err.append(error("Asigne al menos la columna del RIF o cédula y la del nombre.")); return; }
        bRev.disabled = bImp.disabled = true;
        res.append(el("p", { class: "cargando", text: simular ? "Revisando…" : "Importando…" }));
        var resultado = filas.map(function () { return null; });
        var visto = {}, envio = [];
        filas.forEach(function (r, i) {
          var o = valoresDe(r), k = plano(o.documento);
          if (!k) resultado[i] = { estado: "omitido", motivo: "Sin RIF ni cédula" };
          else if (!o.nombre) resultado[i] = { estado: "omitido", motivo: "Sin nombre" };
          else if (visto[k]) resultado[i] = { estado: "omitido", motivo: "Repetido en el archivo (fila " + (visto[k] + 1) + ")" };
          else { visto[k] = i + 2; envio.push([i, o]); }
        });
        // Las filas van por tandas para no pasar el límite del servidor.
        var tandas = [];
        for (var j = 0; j < envio.length; j += 100) tandas.push(envio.slice(j, j + 100));
        var seguir = tandas.reduce(function (p, tanda) {
          return p.then(function () {
            return api("clientes/importar", { method: "POST", body: { filas: tanda.map(function (x) { return x[1]; }), modo: modo, simular: simular } }).then(function (r) {
              r.filas.forEach(function (x, n) { resultado[tanda[n][0]] = x; });
            });
          });
        }, Promise.resolve());
        seguir.then(function () {
          vaciar(res);
          var cuenta = { creado: 0, actualizado: 0, omitido: 0 };
          resultado.forEach(function (x) { cuenta[x.estado]++; });
          res.append(el("p", { class: "imp-resumen", text: (simular ? "Si importa ahora: " : "Listo: ") + cuenta.creado + " nuevos, " + cuenta.actualizado + " actualizados, " + cuenta.omitido + " omitidos." }));
          var omitidos = [];
          resultado.forEach(function (x, i) { if (x.estado === "omitido") { var o = valoresDe(filas[i]); omitidos.push([i + 2, o.nombre || o.documento || "(sin datos)", x.motivo]); } });
          if (omitidos.length) {
            res.append(el("p", { class: "fijo", text: "Omitidos (el número es la fila del archivo, para que los corrija)" }),
              el("ul", { class: "imp-omitidos" }, omitidos.slice(0, 200).map(function (o) { return el("li", { text: "Fila " + o[0] + ": " + o[1] + ". " + o[2] + "." }); })));
          }
          bRev.disabled = false; bImp.disabled = simular ? false : true;
          if (!simular) { bRev.hidden = true; bImp.hidden = true; aviso("Importación terminada."); if (alTerminar) alTerminar(); }
        }).catch(function (e) { vaciar(res); bRev.disabled = bImp.disabled = false; err.append(error(e.message)); });
      }
    }
  }

  function vCliente(id) {
    var v = pantalla(null, ["#/clientes", "Clientes"]);
    var c0 = cargando(v);
    api("clientes/" + id).then(function (r) {
      c0.remove();
      var c = r.cliente;
      v.append(el("div", { class: "cli-cab" },
        el("h1", { class: "tit", text: c.nombre }),
        el("dl", { class: "cli-datos" },
          el("div", null, el("dt", { text: E.documento }), el("dd", { text: c.documento || "Sin registrar" })),
          el("div", null, el("dt", { text: E.telefono }), el("dd", null, c.telefono ? el("a", { href: "https://wa.me/" + telWa(c.telefono), target: "_blank", rel: "noopener", text: c.telefono }) : "Sin registrar")),
          el("div", null, el("dt", { text: E.correo }), el("dd", { text: c.correo || "Sin registrar" })),
          c.contacto ? el("div", null, el("dt", { text: "Persona de contacto" }), el("dd", { text: c.contacto })) : null),
        el("button", { type: "button", class: "btn-texto", icono: "editar", onclick: function () { dlgCliente(c); } }, el("span", { text: "Editar datos" }))));
      v.append(el("div", { class: "cli-saldo" + (c.saldo > 0.004 ? " debe" : "") },
        el("span", { class: "fijo", text: c.saldo > 0.004 ? "Debe" : "Saldo" }), el("strong", { text: c.saldo > 0.004 ? din(c.saldo) : "Al día" })));
      v.append(el("a", { class: "btn btn-marca", href: "#/nuevo/cotizacion/" + c.id, icono: "mas" }, el("span", { text: "Nueva cotización para " + primerNombre(c.nombre) })));

      // Sus documentos en orden, agrupados por viaje (cada cadena es un viaje).
      v.append(el("h2", { class: "sub", text: "Sus documentos" }));
      if (!r.documentos.length) { v.append(el("p", { class: "vacio", text: "Todavía no tiene documentos" + (yo.rol === "admin" ? "." : " suyos.") })); return; }
      var grupos = [], porCadena = {};
      r.documentos.slice().sort(function (a, b) { return a.creado - b.creado; }).forEach(function (d) {
        var k = d.cadena_id || d.id;
        if (!porCadena[k]) { porCadena[k] = { docs: [], ultimo: 0 }; grupos.push(porCadena[k]); }
        porCadena[k].docs.push(d); porCadena[k].ultimo = Math.max(porCadena[k].ultimo, d.creado);
      });
      grupos.sort(function (a, b) { return b.ultimo - a.ultimo; });
      v.append(el("div", { class: "viajes" }, grupos.map(function (g) {
        return el("div", { class: "viaje" }, el("p", { class: "viaje-tit", text: g.docs[0].destino || "Viaje" }),
          el("ol", { class: "viaje-docs" }, g.docs.map(function (d) { return el("li", null, filaDoc(d)); })));
      })));
    }).catch(function (e) { c0.remove(); v.append(error(e.message)); });
  }

  function dlgCliente(c) {
    var campos = {};
    var cuerpo = el("div", { class: "pila" });
    [["nombre", E.cliente], ["documento", E.documento], ["telefono", E.telefono], ["correo", E.correo], ["direccion", "Dirección"], ["contacto", "Persona de contacto (opcional)"]].forEach(function (f) {
      campos[f[0]] = el("input", { class: "llenar", id: "dc-" + f[0], value: c[f[0]] || "", autocomplete: "off", type: f[0] === "correo" ? "email" : f[0] === "telefono" ? "tel" : "text" });
      cuerpo.append(el("div", { class: "campo" }, el("label", { for: "dc-" + f[0], text: f[1] }), campos[f[0]]));
    });
    var err = el("div"); cuerpo.append(err);
    var btn = el("button", { type: "button", class: "btn btn-marca", text: "Guardar datos", onclick: function () {
      vaciar(err);
      if (!campos.nombre.value.trim()) { err.append(error("Falta el nombre del cliente.")); campos.nombre.focus(); return; }
      if (frenar(err, d)) return;
      btn.disabled = true;
      var body = {}; for (var k in campos) body[k] = campos[k].value;
      api("clientes/" + c.id, { method: "PUT", body: body }).then(function () { d.close(); aviso("Datos guardados."); vCliente(c.id); })
        .catch(function (e) { btn.disabled = false; err.append(error(e.message)); });
    } });
    var d = dialogo("Datos del cliente", cuerpo, [btn]);
    obligatorios(d, ["dc-nombre"]);
  }

  /* ---------- ajustes ---------- */


  /* ---------- noticias de la web (solo Administrador) ---------- */

  function estadoNoticia(n, hoy) {
    if (!n.visible) return "Oculta";
    if (n.hasta && n.hasta < hoy) return "Terminó el " + P.fecha(n.hasta);
    if (n.desde && n.desde > hoy) return "Sale el " + P.fecha(n.desde);
    return "En la página" + (n.hasta ? " hasta el " + P.fecha(n.hasta) : "");
  }

  function vNoticias() {
    var v = pantalla("Noticias", ["#/", "Inicio"]);
    var res = el("div");
    v.append(el("p", { class: "linea", text: "Avisos cortos que salen en la portada de su página. Se muestran los 3 más recientes que estén activos. Si no hay ninguno, el espacio no aparece." }),
      el("button", { type: "button", class: "btn btn-marca", icono: "mas", onclick: function () { dlgNoticia(null, cargar); } }, el("span", { text: "Nueva noticia" })), res);
    function cargar() {
      vaciar(res); cargando(res);
      api("noticias").then(function (d) {
        vaciar(res);
        if (!d.noticias.length) { res.append(el("p", { class: "vacio", text: "Todavía no hay noticias. La portada se ve igual que siempre." })); return; }
        var activas = 0;
        res.append(el("div", { class: "lista" }, d.noticias.map(function (n) {
          var estado = estadoNoticia(n, d.hoy);
          if (estado.indexOf("En la página") === 0 && ++activas > 3) estado = "Activa, pero no sale: ya hay 3 más recientes";
          return el("div", { class: "u u-web" + (n.visible ? "" : " inactivo") },
            el("div", { class: "u-txt" }, el("strong", { text: n.titulo }), el("span", { text: n.texto }), el("span", { class: "rol", text: estado })),
            el("div", { class: "u-acc" },
              el("button", { type: "button", class: "btn-texto", text: "Editar", onclick: function () { dlgNoticia(n, cargar); } }),
              el("button", { type: "button", class: "btn-texto", text: n.visible ? "Ocultar" : "Mostrar", onclick: function () {
                var copia = Object.assign({}, n, { visible: !n.visible });
                api("noticias/" + n.id, { method: "PUT", body: copia }).then(function () { aviso(n.visible ? "Noticia oculta." : "Noticia visible."); cargar(); }).catch(function (e) { aviso(e.message); });
              } }),
              el("button", { type: "button", class: "btn-texto btn-rojo", text: "Borrar", onclick: function () {
                confirmar("¿Borrar la noticia?", "«" + n.titulo + "» se borra para siempre.", "Borrar", true).then(function (si) {
                  if (si) api("noticias/" + n.id, { method: "DELETE" }).then(function () { aviso("Noticia borrada."); cargar(); }).catch(function (e) { aviso(e.message); });
                });
              } })));
        })));
      }).catch(function (e) { vaciar(res).append(error(e.message)); });
    }
    cargar();
  }

  function dlgNoticia(n, despues) {
    n = n || { titulo: "", texto: "", enlace: "", desde: "", hasta: "", visible: 1 };
    var titulo = el("input", { class: "llenar", id: "nt-titulo", maxlength: "80", autocomplete: "off", value: n.titulo });
    var texto = el("textarea", { class: "llenar", id: "nt-texto", maxlength: "240", rows: "3", value: n.texto });
    var enlace = el("input", { class: "llenar", id: "nt-enlace", maxlength: "400", autocomplete: "off", autocapitalize: "off", spellcheck: "false", value: n.enlace });
    var desde = el("input", { class: "llenar", id: "nt-desde", type: "date", value: n.desde });
    var hasta = el("input", { class: "llenar", id: "nt-hasta", type: "date", value: n.hasta, min: n.desde || null, "data-antes": "la fecha en que se quita no puede ser antes de la fecha en que sale." });
    var err = el("div");
    var campo = function (etq, c, ayuda) { return el("div", { class: "campo" }, el("label", { for: c.id, text: etq }), c, ayuda ? el("p", { class: "ayuda", text: ayuda }) : null); };
    var btn = el("button", { type: "button", class: "btn btn-marca", text: "Guardar noticia", onclick: function () {
      vaciar(err);
      if (!titulo.value.trim()) { err.append(error("Falta el título.")); titulo.focus(); return; }
      if (frenar(err, d)) return;
      btn.disabled = true;
      var body = { titulo: titulo.value, texto: texto.value, enlace: enlace.value, desde: desde.value, hasta: hasta.value, visible: !!n.visible };
      api(n.id ? "noticias/" + n.id : "noticias", { method: n.id ? "PUT" : "POST", body: body }).then(function () {
        d.close(); aviso("Noticia guardada."); despues();
      }).catch(function (e) { btn.disabled = false; err.append(error(e.message)); });
    } });
    var d = dialogo(n.id ? "Editar noticia" : "Nueva noticia", el("div", { class: "pila" },
      campo("Título", titulo), campo("Texto corto", texto),
      campo("Enlace (opcional)", enlace, "Una dirección https://, una página como paquetes.html o un número de WhatsApp."),
      campo("Sale desde (opcional)", desde), campo("Se quita después del (opcional)", hasta), err), [btn]);
    desde.addEventListener("input", function () { if (desde.value) hasta.min = desde.value; else hasta.removeAttribute("min"); });
    obligatorios(d, ["nt-titulo"]);
  }

  /* ---------- suscriptores del boletín (solo Administrador) ---------- */

  function descargarSuscriptores(b) {
    b.disabled = true;
    fetch("/api/admin/suscriptores.csv", { credentials: "same-origin" }).then(function (r) {
      if (!r.ok) throw new Error("No se pudo exportar. Entre de nuevo e intente otra vez.");
      var nombre = (/filename="([^"]+)"/.exec(r.headers.get("content-disposition") || "") || [])[1] || "suscriptores.csv";
      return r.blob().then(function (blob) {
        var u = URL.createObjectURL(blob), a = el("a", { href: u, download: nombre });
        document.body.append(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(u); }, 4000);
      });
    }).catch(function (e) { aviso(e.message); }).then(function () { b.disabled = false; });
  }

  function vSuscriptores() {
    var v = pantalla("Suscriptores", ["#/", "Inicio"]);
    var res = el("div");
    var exportar = el("button", { type: "button", class: "btn btn-marca", icono: "bajar", disabled: true, onclick: function () { descargarSuscriptores(exportar); } }, el("span", { text: "Exportar a Excel (CSV)" }));
    v.append(el("p", { class: "linea", text: "Las personas que dejaron sus datos en la ventana de suscripción de la página. Desde aquí no se envían correos ni mensajes." }), exportar, res);
    function cargar() {
      vaciar(res); cargando(res);
      api("suscriptores").then(function (d) {
        vaciar(res);
        exportar.disabled = !d.total;
        if (!d.total) { res.append(el("p", { class: "vacio", text: "Todavía no hay suscriptores." })); return; }
        res.append(el("h2", { class: "sub", text: d.total === 1 ? "1 suscriptor" : d.total + " suscriptores" }),
          el("div", { class: "lista" }, d.suscriptores.map(function (s) {
            return el("div", { class: "u u-web" },
              el("div", { class: "u-txt" }, el("strong", { text: s.nombre }), el("span", { text: s.correo }), s.telefono ? el("span", { text: s.telefono }) : null,
                el("span", { text: "Desde el " + P.fecha(new Date(s.creado - 4 * 3600 * 1000).toISOString().slice(0, 10)) })),
              el("div", { class: "u-acc" }, el("button", { type: "button", class: "btn-texto btn-rojo", text: "Borrar", onclick: function () {
                confirmar("¿Borrar a " + s.nombre + "?", "Sus datos se borran para siempre.", "Borrar", true).then(function (si) {
                  if (si) api("suscriptores/" + s.id, { method: "DELETE" }).then(function () { aviso("Borrado."); cargar(); }).catch(function (e) { aviso(e.message); });
                });
              } })));
          })));
      }).catch(function (e) { vaciar(res).append(error(e.message)); });
    }
    cargar();
  }

  function vAjustes() {
    var v = pantalla("Ajustes");
    v.append(el("section", { class: "bloque" }, el("h2", { class: "sub", text: "Su cuenta" }),
      el("p", { class: "linea" }, el("strong", { text: persona() || sinNota(yo.nombre) }), "  ", el("span", { class: "rol", text: yo.rol === "admin" ? "Administrador" : "Asesor" })),
      el("p", { class: "ayuda", text: "Usuario: " + yo.usuario }),
      el("button", { type: "button", class: "btn btn-borde", text: "Cambiar mi contraseña", onclick: dlgClave })));

    if (yo.rol === "admin") {
      var lista = el("div", { class: "usuarios" });
      v.append(el("section", { class: "bloque" }, el("h2", { class: "sub", text: "Usuarios" }),
        el("p", { class: "ayuda", text: "El Asesor hace documentos y ve solo los suyos. El Administrador ve todo y crea usuarios." }),
        lista, el("button", { type: "button", class: "btn btn-borde", icono: "mas", onclick: function () { dlgUsuario(cargarUsuarios); } }, el("span", { text: "Crear usuario" }))));
      var cargarUsuarios = function () {
        vaciar(lista); cargando(lista);
        api("usuarios").then(function (d) {
          vaciar(lista);
          d.usuarios.forEach(function (u) {
            var acc = el("div", { class: "u-acc" });
            if (u.id !== yo.id) {
              acc.append(el("button", { type: "button", class: "btn-texto", text: "Nueva contraseña", onclick: function () {
                confirmar("¿Nueva contraseña para " + u.nombre + "?", "Se le cierra la sesión en todos sus equipos y le damos una contraseña nueva para que se la pase.", "Generar contraseña").then(function (si) {
                  if (!si) return;
                  api("usuarios/" + u.id, { method: "POST", body: { nueva_clave: true } }).then(function (r) { mostrarClave(u.usuario, r.clave); }).catch(function (e) { aviso(e.message); });
                });
              } }), el("button", { type: "button", class: "btn-texto" + (u.activo ? " btn-rojo" : ""), text: u.activo ? "Desactivar" : "Activar", onclick: function () {
                api("usuarios/" + u.id, { method: "POST", body: { activo: !u.activo } }).then(function () { aviso(u.activo ? u.nombre + " ya no puede entrar." : u.nombre + " puede entrar de nuevo."); cargarUsuarios(); }).catch(function (e) { aviso(e.message); });
              } }));
            }
            lista.append(el("div", { class: "u" + (u.activo ? "" : " inactivo") },
              el("div", { class: "u-txt" }, el("strong", { text: u.nombre }), el("span", { text: u.usuario + "   " + (u.rol === "admin" ? "Administrador" : "Asesor") + (u.activo ? "" : "   Desactivado") + "   " + (u.documentos === 1 ? "1 documento" : u.documentos + " documentos") })), acc));
          });
        }).catch(function (e) { vaciar(lista).append(error(e.message)); });
      };
      cargarUsuarios();

      var bResp = el("button", { type: "button", class: "btn btn-borde", icono: "bajar", onclick: function () { respaldo(bResp); } }, el("span", { text: "Descargar respaldo" }));
      v.append(el("section", { class: "bloque" }, el("h2", { class: "sub", text: "Respaldo" }),
        el("p", { class: "ayuda", text: "Un archivo de Excel con todos los clientes, viajes, documentos, renglones y pagos. Guárdelo en su computadora o en su correo de vez en cuando." }), bResp));
    }

    if (yo.rol === "admin" && FACTURAS.length) {
      var nums = el("div", { class: "pila" });
      v.append(el("section", { class: "bloque" }, el("h2", { class: "sub", text: "Numeración de facturas" }),
        el("p", { class: "ayuda", text: "El número con el que sale la próxima factura de cada tipo." }), nums));
      api("numeracion").then(function (d) {
        d.numeracion.forEach(function (x) {
          var i = el("input", { class: "llenar llenar-chico", id: "n-" + x.tipo, inputmode: "numeric", value: String(x.siguiente) });
          nums.append(el("div", { class: "campo" }, el("label", { for: i.id, text: DOCS[x.tipo].nombre }), i,
            el("button", { type: "button", class: "btn-texto", text: "Guardar número", onclick: function () {
              if (!(Number(i.value) >= 1)) { aviso("Escriba el número de la próxima factura."); i.focus(); return; }
              api("numeracion", { method: "PUT", body: { tipo: x.tipo, siguiente: Number(i.value) } }).then(function () { aviso("Número guardado."); }).catch(function (e) { aviso(e.message); });
            } })));
        });
      }).catch(function (e) { nums.append(error(e.message)); });
    }

    var hoteles = el("div", { class: "usuarios" });
    var cargarHoteles = function () {
      vaciar(hoteles); cargando(hoteles);
      api("hoteles").then(function (d) {
        vaciar(hoteles);
        d.hoteles.forEach(function (h) {
          hoteles.append(el("div", { class: "u" }, el("div", { class: "u-txt" }, el("strong", { text: h.nombre }), el("span", { text: h.direccion })),
            el("div", { class: "u-acc" }, el("button", { type: "button", class: "btn-texto", text: "Editar", onclick: function () { dlgHotel(h, cargarHoteles); } }))));
        });
      }).catch(function (e) { vaciar(hoteles).append(error(e.message)); });
    };
    cargarHoteles();
    v.append(el("section", { class: "bloque" }, el("h2", { class: "sub", text: "Fichas de hotel" }),
      el("p", { class: "ayuda", text: "Al elegir el hotel en un voucher se llenan solos la descripción, lo que incluye, la dirección y las horas." }),
      hoteles, el("button", { type: "button", class: "btn btn-borde", icono: "mas", onclick: function () { dlgHotel({}, cargarHoteles); } }, el("span", { text: "Crear ficha de hotel" }))));
    if (yo.rol === "admin") {
      v.append(el("section", { class: "bloque" }, el("h2", { class: "sub", text: "Condiciones de los documentos" }),
        el("p", { class: "ayuda", text: "Se cambian solo aquí. Los documentos ya hechos conservan las que tenían." }),
        el("div", { class: "pila" }, CADENA.filter(function (t) { return t !== "voucher"; }).map(function (t) { return el("button", { type: "button", class: "btn btn-borde", text: CORTO[t], onclick: function () { dlgCondiciones(t); } }); }))));

      // Aerolíneas y ciudades con sus siglas (48zl): las usan todos al llenar un vuelo; aquí solo el Administrador las edita o las borra.
      v.append(seccionCatalogos());
      if (FACTURAS.length) v.append(seccionCargos());

      // Catálogo de plantillas de condiciones del voucher.
      var lp = el("div", { class: "usuarios" });
      var cargarPlantillas = function () {
        vaciar(lp); cargando(lp);
        api("plantillas").then(function (d) {
          vaciar(lp);
          d.plantillas.forEach(function (p) {
            var vacia = !p.notas.length && !p.texto.length;
            var texto = vacia ? DOCS.voucher.aviso_plantilla_vacia || "Texto por cargar." : (p.texto[0] || p.notas[0]).slice(0, 90) + "…";
            lp.append(el("div", { class: "u" }, el("div", { class: "u-txt" }, el("strong", { text: p.nombre }), el("span", { class: vacia ? "plantilla-vacia" : null, text: texto })),
              el("div", { class: "u-acc" },
                el("button", { type: "button", class: "btn-texto", text: "Editar", onclick: function () { dlgPlantilla(p, cargarPlantillas); } }),
                p.base ? null : el("button", { type: "button", class: "btn-texto btn-rojo", text: "Borrar", onclick: function () {
                  confirmar("¿Borrar la plantilla " + p.nombre + "?", "Los vouchers ya hechos conservan su texto.", "Borrar", true).then(function (si) {
                    if (si) api("plantillas?id=" + encodeURIComponent(p.id), { method: "DELETE" }).then(cargarPlantillas).catch(function (e) { aviso(e.message); });
                  });
                } }))));
          });
        }).catch(function (e) { vaciar(lp).append(error(e.message)); });
      };
      v.append(el("section", { class: "bloque" }, el("h2", { class: "sub", text: "Plantillas de condiciones del voucher" }),
        el("p", { class: "ayuda", text: "La primera es la que sale en un voucher nuevo. Los vouchers ya hechos conservan su texto." }), lp));
      cargarPlantillas();
    }

    var inst = el("section", { class: "bloque" }, el("h2", { class: "sub", text: "Tenerlo en la pantalla de inicio" }));
    inst.append(selectorApp());
    // En el teléfono solo va el botón de instalar; compartir queda para la computadora.
    if (!/Android|iPhone|iPad|iPod/.test(navigator.userAgent)) inst.append(el("div", { class: "inst-bot" },
      el("button", { type: "button", class: "btn btn-suave", "data-app-compartir": true, text: "Compartir esta aplicación" })));
    v.append(inst);

    v.append(el("button", { type: "button", class: "btn btn-suave", text: "Salir del panel", onclick: function (e) { salirDelPanel(e.currentTarget); } }));
  }

  /* ---------- catálogos de aerolíneas y ciudades en Ajustes (48zl) ---------- */

  function dlgCatalogo(tipo, e, despues) {
    var D = CAT_DEF[tipo], nuevo = !e;
    var n = areaDlg("k-nombre", "Nombre", e ? e.nombre : ""), c = areaDlg("k-cod", "Sigla (" + D.ayuda + ")", e ? e.codigo : "");
    n.c.maxLength = 60; n.c.autocapitalize = "words";
    c.c.maxLength = D.largo; c.c.autocapitalize = "characters"; c.c.spellcheck = false;
    c.c.addEventListener("input", function () { c.c.value = c.c.value.toUpperCase().replace(/[^A-Z0-9]/g, ""); });
    var aero = tipo === "aerolineas";
    var rs = areaDlg("k-razon", "Razón social para facturar (opcional)", e ? e.razon_social : ""), rf = areaDlg("k-rif", "Rif (opcional)", e ? e.rif : "");
    rs.c.maxLength = 120; rf.c.maxLength = 30;
    var err = el("div");
    var btn = el("button", { type: "button", class: "btn btn-marca", text: "Guardar", onclick: function () {
      vaciar(err); btn.disabled = true;
      var cuerpo = { tipo: tipo, nombre: n.c.value, codigo: c.c.value };
      if (aero) { cuerpo.razon_social = rs.c.value; cuerpo.rif = rf.c.value; }
      if (!nuevo) cuerpo.codigo_anterior = e.codigo;
      var req = api("catalogos", { method: nuevo ? "POST" : "PUT", body: cuerpo });
      req.then(function () { d.close(); aviso("Lista guardada. Los documentos ya hechos no cambian."); despues(); })
        .catch(function (x) { btn.disabled = false; err.append(error(x.message)); });
    } });
    var d = dialogo((nuevo ? "Agregar " : "Editar ") + D.uno, el("div", { class: "pila" }, n.caja, c.caja, aero ? [rs.caja, rf.caja] : null, err), [btn]);
  }

  /* ---------- catálogo de cargos de las facturas (48ze) ---------- */

  var ALICUOTAS = [["16", "16 %"], ["8", "8 %"], ["0", "Exento ( E )"]];
  function selector(id, opciones, valor) {
    var s = el("select", { class: "llenar", id: id }, opciones.map(function (o) { return el("option", { value: o[0], text: o[1] }); }));
    s.value = valor || opciones[0][0];
    return s;
  }
  function campoDe(etq, control) { return el("div", { class: "campo" }, el("label", { for: control.id, text: etq }), control); }

  function dlgCargo(tipos, x, despues) {
    var t = areaDlg("g-tipo", "Tipo de servicio (o escriba uno nuevo)", x ? x.tipo : tipos[0]);
    t.c.setAttribute("list", "g-tipos"); t.c.maxLength = 40;
    t.caja.append(el("datalist", { id: "g-tipos" }, tipos.map(function (n) { return el("option", { value: n }); })));
    var c = areaDlg("g-cod", "Código", x ? x.codigo : ""); c.c.maxLength = 10; c.c.autocapitalize = "characters"; c.c.spellcheck = false;
    var d_ = areaDlg("g-desc", "Descripción", x ? x.descripcion : "", 2); d_.c.maxLength = 160;
    var al = selector("g-alic", ALICUOTAS, x ? String(x.alicuota) : "16");
    var p = areaDlg("g-precio", "Precio en dólares (opcional)", x && x.precio_usd ? String(x.precio_usd).replace(".", ",") : "");
    p.c.inputMode = "decimal";
    var err = el("div");
    var btn = el("button", { type: "button", class: "btn btn-marca", text: "Guardar", onclick: function () {
      vaciar(err); btn.disabled = true;
      var cargo = { tipo: t.c.value, codigo: c.c.value, descripcion: d_.c.value, alicuota: Number(al.value), precio_usd: aNum(p.c.value) || "" };
      api("cargos", { method: x ? "PUT" : "POST", body: x ? { cargo: cargo, anterior: { tipo: x.tipo, codigo: x.codigo } } : { cargo: cargo } })
        .then(function () { d.close(); aviso("Cargo guardado. Las facturas ya hechas no cambian."); despues(); })
        .catch(function (e) { btn.disabled = false; err.append(error(e.message)); });
    } });
    var d = dialogo(x ? "Editar cargo" : "Agregar cargo", el("div", { class: "pila" }, t.caja, c.caja, d_.caja, campoDe("Alícuota", al), p.caja, err), [btn]);
  }

  function seccionCargos() {
    var caja = el("div", { class: "pila" }), tipos = [];
    var cargar = function () {
      api("cargos").then(function (r) {
        tipos = r.tipos;
        var abiertos = Array.prototype.map.call(caja.querySelectorAll("details[open]"), function (n) { return n.getAttribute("data-t"); });
        vaciar(caja);
        r.tipos.forEach(function (t) {
          var suyos = r.cargos.filter(function (x) { return x.tipo === t; });
          var lista = el("div", { class: "usuarios" }, suyos.length ? suyos.map(function (x) {
            return el("div", { class: "u u-cat" }, el("div", { class: "u-txt" }, el("strong", { text: x.codigo + "  " + (x.alicuota ? x.alicuota + " %" : "( E )") + (x.precio_usd ? "  " + din(x.precio_usd) : "") }), el("span", { text: x.descripcion })),
              el("div", { class: "u-acc" },
                el("button", { type: "button", class: "btn-texto", text: "Editar", "aria-label": "Editar " + x.codigo, onclick: function () { dlgCargo(tipos, x, cargar); } }),
                el("button", { type: "button", class: "btn-texto btn-rojo", text: "Borrar", "aria-label": "Borrar " + x.codigo, onclick: function () {
                  confirmar("¿Borrar " + x.codigo + " de " + x.tipo + "?", "Las facturas ya hechas no cambian.", "Borrar", true).then(function (si) {
                    if (si) api("cargos?tipo=" + encodeURIComponent(x.tipo) + "&codigo=" + encodeURIComponent(x.codigo), { method: "DELETE" }).then(cargar).catch(function (e) { aviso(e.message); });
                  });
                } })));
          }) : el("p", { class: "ayuda", text: "Sin cargos todavía." }));
          caja.append(el("details", { class: "cat-det", "data-t": t, open: abiertos.indexOf(t) >= 0 }, el("summary", { text: t + " (" + suyos.length + ")" }), el("div", { class: "pila" }, lista)));
        });
      }).catch(function (e) { vaciar(caja).append(error(e.message)); });
    };
    cargar();
    return el("section", { class: "bloque" }, el("h2", { class: "sub", text: "Cargos de las facturas" }),
      el("p", { class: "ayuda", text: "Lo que se elige al agregar un renglón en una factura, por tipo de servicio. Cambiar o borrar un cargo no altera las facturas ya hechas." }), caja,
      el("button", { type: "button", class: "btn btn-borde", icono: "mas", onclick: function () { dlgCargo(tipos.length ? tipos : ["Boletería"], null, cargar); } }, el("span", { text: "Agregar cargo" })));
  }

  function seccionCatalogos() {
    var caja = el("div", { class: "pila" });
    function una(tipo, titulo) {
      var D = CAT_DEF[tipo];
      var lista = el("div", { class: "usuarios" }), cuenta = el("span", { class: "cat-cuenta" });
      var buscar = el("input", { class: "llenar", type: "search", placeholder: "Buscar por nombre o sigla", autocomplete: "off", "aria-label": "Buscar en " + titulo.toLowerCase() });
      var todo = [];
      var pintar = function () {
        var q = norm(buscar.value).trim(), qc = buscar.value.trim().toUpperCase();
        vaciar(lista);
        var vistas = todo.filter(function (x) { return !q || norm(x.nombre).indexOf(q) >= 0 || x.codigo.indexOf(qc) === 0; });
        cuenta.textContent = " (" + todo.length + ")";
        if (!vistas.length) { lista.append(el("p", { class: "ayuda", text: todo.length ? "Nada coincide con lo que escribió." : "La lista está vacía." })); return; }
        vistas.forEach(function (x) {
          lista.append(el("div", { class: "u u-cat" }, el("div", { class: "u-txt" }, el("strong", { text: x.nombre }), el("span", { class: "sug-cod", text: x.codigo }),
              tipo === "aerolineas" ? el("span", { text: [x.razon_social, x.rif].filter(Boolean).join(", ") || "Sin razón social ni RIF" }) : null),
            el("div", { class: "u-acc" },
              el("button", { type: "button", class: "btn-texto", text: "Editar", "aria-label": "Editar " + x.nombre, onclick: function () { dlgCatalogo(tipo, x, cargar); } }),
              el("button", { type: "button", class: "btn-texto btn-rojo", text: "Borrar", "aria-label": "Borrar " + x.nombre, onclick: function () {
                confirmar("¿Borrar " + x.nombre + " (" + x.codigo + ")?", "Los documentos ya hechos conservan su nombre y su sigla. Solo deja de salir en las sugerencias.", "Borrar", true).then(function (si) {
                  if (si) api("catalogos?tipo=" + tipo + "&codigo=" + encodeURIComponent(x.codigo), { method: "DELETE" }).then(cargar).catch(function (e) { aviso(e.message); });
                });
              } }))));
        });
      };
      var cargar = function () {
        cargarCatalogos(true).then(function (c) { todo = c[tipo].slice(); pintar(); });
      };
      buscar.addEventListener("input", pintar);
      var det = el("details", { class: "cat-det" }, el("summary", null, titulo, cuenta),
        el("div", { class: "pila" }, buscar, lista,
          el("button", { type: "button", class: "btn btn-borde", icono: "mas", onclick: function () { dlgCatalogo(tipo, null, cargar); } }, el("span", { text: "Agregar " + D.uno }))));
      det.addEventListener("toggle", function () { if (det.open) cargar(); });
      cargarCatalogos().then(function (c) { todo = c[tipo].slice(); cuenta.textContent = " (" + todo.length + ")"; });
      return det;
    }
    caja.append(una("aerolineas", "Aerolíneas"), una("ciudades", "Ciudades y aeropuertos"));
    return el("section", { class: "bloque" }, el("h2", { class: "sub", text: "Aerolíneas y ciudades (siglas)" }),
      el("p", { class: "ayuda", text: "Al llenar un vuelo salen como sugerencias, por nombre o por sigla. Si alguien escribe una nueva, el panel le pide la sigla y la guarda aquí. Cambiar o borrar una no altera los documentos ya hechos." }), caja);
  }

  function mostrarClave(usuario, clave) {
    var d = dialogo("Contraseña lista", el("div", { class: "pila" },
      el("p", { class: "linea", text: "Pásele estos datos a la persona. La contraseña no se vuelve a mostrar." }),
      el("dl", { class: "clave-lista" }, el("div", null, el("dt", { text: "Usuario" }), el("dd", { text: usuario })),
        el("div", null, el("dt", { text: "Contraseña" }), el("dd", { class: "clave-txt", text: clave })))), [
      el("button", { type: "button", class: "btn btn-marca", text: "Copiar los datos", onclick: function () {
        var t = "Panel: " + location.origin + "/admin\nUsuario: " + usuario + "\nContraseña: " + clave;
        (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { aviso("Datos copiados."); }, function () { aviso("Cópielos a mano, por favor."); });
      } }),
      el("button", { type: "button", class: "btn btn-suave", text: "Listo", onclick: function () { d.close(); } })]);
  }

  function dlgUsuario(despues) {
    var nombre = el("input", { class: "llenar", id: "u-nombre", autocomplete: "off", autocapitalize: "words" });
    var usuario = el("input", { class: "llenar", id: "u-usuario", autocomplete: "off", autocapitalize: "off", spellcheck: "false" });
    var tocado = false;
    var reglas = listaReglas("u-reglas");
    function revisarUsuario() {
      var t = usuario.value.trim().toLowerCase();
      reglas.pintar([["De 3 a 30 caracteres", t.length >= 3 && t.length <= 30], ["Sin espacios ni tildes (letras, números, punto o guion)", /^[a-z0-9._-]+$/.test(t)]]);
    }
    usuario.addEventListener("input", function () { tocado = true; revisarUsuario(); });
    nombre.addEventListener("input", function () { if (!tocado) usuario.value = norm(nombre.value).replace(/[^a-z0-9]+/g, ".").replace(/^\.|\.$/g, "").slice(0, 30); revisarUsuario(); });
    usuario.setAttribute("aria-describedby", "u-reglas");
    revisarUsuario();
    var rol = "asesor";
    var seg = el("div", { class: "segmento", role: "radiogroup", "aria-label": "Rol" });
    [["asesor", "Asesor"], ["admin", "Administrador"]].forEach(function (o) {
      seg.append(el("button", { type: "button", role: "radio", "aria-checked": String(o[0] === rol), text: o[1], onclick: function (e) {
        rol = o[0]; seg.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-checked", String(b === e.currentTarget)); });
      } }));
    });
    var err = el("div");
    var btn = el("button", { type: "button", class: "btn btn-marca", text: "Crear usuario", onclick: function () {
      vaciar(err); btn.disabled = true;
      api("usuarios", { method: "POST", body: { nombre: nombre.value, usuario: usuario.value, rol: rol } }).then(function (r) {
        d.close(); despues(); mostrarClave(r.usuario, r.clave);
      }).catch(function (e) { btn.disabled = false; err.append(error(e.message)); });
    } });
    var d = dialogo("Crear usuario", el("div", { class: "pila" },
      el("div", { class: "campo" }, el("label", { for: "u-nombre", text: "Nombre" }), nombre),
      el("div", { class: "campo" }, el("label", { for: "u-usuario", text: "Usuario para entrar" }), usuario, reglas.nodo),
      el("div", { class: "campo" }, el("span", { class: "etq", text: "Rol" }), seg),
      el("p", { class: "ayuda", text: "La contraseña la generamos al crear el usuario." }), err), [btn]);
    setTimeout(function () { nombre.focus(); }, 60);
  }

  /* reglas-clave:inicio — las mismas de util.js (problemaClave): se cambian juntas. */
  var CLAVES_OBVIAS = ["password", "contrasena", "clave", "qwerty", "qwertyuiop", "asdfghjkl", "youtravel", "admin", "administrador", "agencia", "venezuela", "abc", "abcdefgh"];
  function soloLetras(t) { return String(t).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z]/g, ""); }
  function reglasClave(nueva, repetir, usuario) {
    var c = String(nueva || ""), t = c.toLowerCase(), u = String(usuario || "").toLowerCase(), largo = Array.from(c).length;
    var serie = /^\d+$/.test(t) && ("01234567890123456789".indexOf(t) >= 0 || "98765432109876543210".indexOf(t) >= 0 || /^(\d{1,4})\1+$/.test(t));
    var obvia = /^(.)\1+$/.test(t) || serie || CLAVES_OBVIAS.indexOf(soloLetras(t)) >= 0;
    var conUsuario = !!u && (t === u || (u.length >= 5 && t.indexOf(u) >= 0) || (!!soloLetras(u) && soloLetras(t) === soloLetras(u)));
    return [
      ["Al menos 8 caracteres", largo >= 8 && c.length <= 100],
      ["No es de las fáciles (12345678, password)", largo > 0 && !obvia],
      ["No lleva su usuario", largo > 0 && !conUsuario],
      ["Las dos contraseñas nuevas coinciden", largo > 0 && c === repetir],
    ];
  }
  /* reglas-clave:fin */

  // Lista de requisitos que se va marcando mientras se escribe (con marca y texto, no solo color).
  function listaReglas(id) {
    var ul = el("ul", { class: "reglas", id: id });
    return { nodo: ul, pintar: function (reglas) {
      if (ul.children.length !== reglas.length) { vaciar(ul); reglas.forEach(function () { ul.append(el("li", null, el("span", { class: "regla-marca", "aria-hidden": "true" }), el("span"), el("span", { class: "solo-voz" }))); }); }
      reglas.forEach(function (r, i) {
        var li = ul.children[i];
        li.classList.toggle("ok", r[1]); li.children[1].textContent = r[0]; li.children[2].textContent = r[1] ? " (cumplido)" : " (falta)";
      });
    } };
  }

  function dlgClave() {
    var caja = function (id, auto) { return el("input", { class: "llenar", id: id, name: id, type: "password", autocomplete: auto, autocapitalize: "off", autocorrect: "off", spellcheck: "false" }); };
    var actual = caja("k-actual", "current-password"), nueva = caja("k-nueva", "new-password"), repetir = caja("k-repetir", "new-password");
    var eActual = el("div"), eNueva = el("div"), eRepetir = el("div"), err = el("div");
    var reglas = listaReglas("k-reglas");
    var revisar = function () { reglas.pintar(reglasClave(nueva.value, repetir.value, yo.usuario)); };
    nueva.setAttribute("aria-describedby", "k-reglas");
    actual.addEventListener("input", function () { falloEn(actual, eActual, ""); });
    nueva.addEventListener("input", function () { falloEn(nueva, eNueva, ""); revisar(); });
    repetir.addEventListener("input", function () { falloEn(repetir, eRepetir, ""); revisar(); });
    revisar();
    var btn = el("button", { type: "button", class: "btn btn-marca", text: "Cambiar contraseña", onclick: enviar });
    function enviar() {
      if (btn.disabled) return;
      vaciar(err);
      var r = reglasClave(nueva.value, repetir.value, yo.usuario);
      var fallaNueva = !r[0][1] ? "La contraseña nueva lleva al menos 8 caracteres." : !r[1][1] ? "Esa contraseña es muy fácil de adivinar. Elija otra." : !r[2][1] ? "La contraseña no puede llevar su usuario." : "";
      falloEn(actual, eActual, actual.value ? "" : "Escriba su contraseña actual.");
      falloEn(nueva, eNueva, fallaNueva);
      falloEn(repetir, eRepetir, !fallaNueva && !r[3][1] ? "Las dos contraseñas nuevas no coinciden." : "");
      var mala = !actual.value ? actual : fallaNueva ? nueva : !r[3][1] ? repetir : null;
      if (mala) { mala.focus(); return; }
      btn.disabled = true; btn.textContent = "Cambiando…";
      api("clave", { method: "POST", body: { actual: actual.value, nueva: nueva.value, repetir: repetir.value } }).then(function () { d.close(); aviso("Contraseña cambiada. Se cerró la sesión en sus otros equipos."); })
        .catch(function (e) { btn.disabled = false; btn.textContent = "Cambiar contraseña"; err.append(error(e.message)); });
    }
    var f = el("form", { class: "pila", novalidate: true, onsubmit: function (e) { e.preventDefault(); enviar(); } },
      el("input", { class: "solo-voz", type: "text", name: "username", autocomplete: "username", value: yo.usuario, readonly: true, tabindex: "-1", "aria-hidden": "true" }),
      el("div", { class: "campo" }, el("label", { for: "k-actual", text: "Contraseña actual" }), el("div", { class: "clave-caja" }, actual, botonVer([actual, nueva, repetir], "k-actual k-nueva k-repetir")), eActual),
      el("div", { class: "campo" }, el("label", { for: "k-nueva", text: "Contraseña nueva" }), nueva, avisoMayusculas(nueva), reglas.nodo, eNueva),
      el("div", { class: "campo" }, el("label", { for: "k-repetir", text: "Repita la contraseña nueva" }), repetir, eRepetir),
      el("button", { type: "submit", hidden: true, tabindex: "-1" }), err);
    var d = dialogo("Cambiar mi contraseña", f, [btn]);
  }

  function respaldo(b) {
    b.disabled = true;
    Promise.all([api("respaldo"), cargarScript(XLSX_URL)]).then(function (r) {
      var d = r[0], X = window.XLSX;
      var tipoTxt = function (t) { return DOCS[t].nombre || DOCS[t].titulo; };
      var clientes = d.clientes.map(function (c) { return { "N.º": c.id, Nombre: c.nombre, "Cédula o RIF": c.documento, "Teléfono": c.telefono, Correo: c.correo, "Dirección": c.direccion }; });
      var docs = [], renglones = [], pagos = [];
      d.documentos.forEach(function (x) {
        var v = x.datos.viaje;
        ((x.datos.factura || {}).renglones || []).forEach(function (rr) { renglones.push({ "Número": x.numero, "Descripción": rr.descripcion, Cantidad: rr.cantidad, Precio: rr.precio, Importe: rr.monto, Moneda: "Bs." }); });
        docs.push({ "Número": x.numero, Tipo: tipoTxt(x.tipo), Estado: x.estado === "anulado" ? "Anulado" : "Activo", "Emisión": x.emision, Cliente: x.cliente,
          "Cédula o RIF": x.datos.cliente.documento, Destino: v.destino, Salida: v.ida, Regreso: v.vuelta, Adultos: v.adultos, "Niños": v.ninos, Infantes: v.infantes,
          Hotel: v.hotel, "Régimen": v.regimen, Moneda: x.datos.factura ? "Bs." : M.simbolo, Total: x.total, Abonado: x.abonado, Saldo: x.saldo, Asesor: x.asesor });
        (x.datos.renglones || []).forEach(function (rr) { renglones.push({ "Número": x.numero, "Descripción": rr.descripcion, "Código": rr.codigo || "", Cantidad: rr.cantidad, Precio: rr.precio, "Niños": rr.cantidad_nino || 0, "Precio niño": rr.precio_nino || 0, Importe: importeDe(rr) }); });
        if (x.tipo === "comprobante" && x.datos.pago) {
          var p = x.datos.pago;
          pagos.push({ Comprobante: x.numero, Estado: x.estado === "anulado" ? "Anulado" : "Activo", Cliente: x.cliente, Fecha: p.fecha, "Método": p.metodo, Referencia: p.referencia, Monto: p.monto });
        }
      });
      var libro = X.utils.book_new();
      X.utils.book_append_sheet(libro, X.utils.json_to_sheet(clientes), "Clientes");
      X.utils.book_append_sheet(libro, X.utils.json_to_sheet(d.viajes.map(function (t) { return { Viaje: t.viaje, Cliente: t.cliente, Destino: t.destino, Salida: t.ida, Regreso: t.vuelta, Estado: VIAJE[t.estado], Documentos: t.documentos, Asesor: t.asesor }; })), "Viajes");
      X.utils.book_append_sheet(libro, X.utils.json_to_sheet(docs), "Documentos");
      X.utils.book_append_sheet(libro, X.utils.json_to_sheet(renglones), "Renglones");
      X.utils.book_append_sheet(libro, X.utils.json_to_sheet(pagos), "Pagos");
      X.utils.book_append_sheet(libro, X.utils.json_to_sheet((d.tasas || []).map(function (t) { return { Proforma: t.numero, Fecha: new Date(t.creado - 4 * 3600 * 1000).toISOString().slice(0, 10), "Tasa anterior": t.tasa_anterior, "Tasa nueva": t.tasa_nueva, Quien: t.quien }; })), "Tasas");
      X.writeFile(libro, "respaldo-" + norm(AG.nombre_corto).replace(/[^a-z0-9]+/g, "") + "-" + hoy() + ".xlsx");
      aviso("Respaldo descargado.");
    }).catch(function (e) { aviso(e.message); }).then(function () { b.disabled = false; });
  }

  /* ---------- arranque ---------- */

  function iniciar(hash) {
    return api("yo").then(function (d) {
      if (!d.usuario) throw new Error("No se pudo abrir la sesión. Revise que el navegador permita cookies.");
      yo = d.usuario; demo = !!d.demo; destino = null;
      document.getElementById("demo").hidden = !demo || !!CONF.panel.sin_aviso_demo;
      if (location.hash === hash) pintar(); else location.replace(hash || "#/");
    });
  }

  window.addEventListener("hashchange", pintar);
  fetch("/api/admin/yo", { credentials: "same-origin", headers: { "x-panel": "1" } }).then(function (r) { versionNueva(r); return r.ok ? r.json() : null; }).then(function (d) {
    if (d && d.usuario) { yo = d.usuario; demo = !!d.demo; document.getElementById("demo").hidden = !demo || !!CONF.panel.sin_aviso_demo; if (!prestado() && (!cuenta() || cuenta().usuario !== yo.usuario)) recordarCuenta(yo, true); }
    else if (!prestado() && cuenta() && location.hash.length > 2 && location.hash !== "#/entrar") destino = { hash: location.hash, usuario: cuenta().usuario };
    pintar();
  }, function () {
    vaciar(app).append(error("Sin conexión. Vuelva a intentarlo."), el("button", { type: "button", class: "btn btn-marca reintentar", text: "Reintentar", onclick: function () { location.reload(); } }));
  });
})();
