/* Arma el PDF de un documento con pdfmake (texto real, se puede copiar, pesa poco).
   El mismo formato para los cuatro tipos: solo cambia el título y lo que cada tipo muestra (montos, pagos).
   Todo lo que escribe la persona va como texto de pdfmake, nunca como HTML. */
(function () {
  "use strict";

  var NUM = new Intl.NumberFormat("es-VE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  var ALTO_CABECERA = 134;
  var MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

  var PT = 72 / 2.54; // puntos por centímetro
  // Hoja preimpresa de la factura (48zi): media carta vertical 139,7 x 215,9 mm; el área de impresión es el espacio en blanco entre el encabezado y el pie del talonario.
  // Los valores salen de config.factura_pagina.preimpresa y se pueden ajustar por equipo (doc._pre trae lo guardado en el navegador).
  // dx y dy son el desplazamiento de la impresora en milímetros (positivo: a la derecha y hacia abajo); mueven todo lo que se imprime.
  function medidasPre(conf, aj) {
    var c = (conf.factura_pagina && conf.factura_pagina.preimpresa) || {}, a = aj || {};
    var n = function (x, def) { x = Number(x); return isFinite(x) && x > 0 ? x : def; };
    var mm = function (x) { x = Number(x); return isFinite(x) ? Math.max(-15, Math.min(15, x)) : 0; };
    var m = { ancho: n(c.ancho_cm, 13.97), alto: n(c.alto_cm, 21.59), arriba: n(a.arriba, n(c.arriba_cm, 4.2)), area: n(a.alto, n(c.area_alto_cm, 14)), lados: n(a.lados, n(c.lados_cm, 0.5)), dx: mm(a.dx), dy: mm(a.dy != null ? a.dy : c.desplazamiento_vertical_mm) };
    // 48zs: la impresora trabaja con papel carta aunque se le ponga la hoja de media carta. Por eso el PDF que se imprime es de tamaño
    // carta (papel_impresora) y la media carta va adentro, en el sitio por donde entra: al centro, pegada a la izquierda o a la derecha.
    // El ancho del contenido es siempre el mismo (ancho - 2 * lados): lo que se ve en pantalla es lo que se imprime. Nada lo angosta.
    // a.vista (vista previa en pantalla): solo la media carta, sin desplazamiento.
    if (a.vista) { m.dx = 0; m.dy = 0; }
    var pi = c.papel_impresora;
    m.entrada = ["izquierda", "centro", "derecha"].indexOf(a.entrada || c.entrada) >= 0 ? a.entrada || c.entrada : "centro";
    m.papelAncho = pi && !a.vista ? Math.max(m.ancho, n(pi.ancho_cm, 21.59)) : m.ancho;
    m.papelAlto = pi && !a.vista ? Math.max(m.alto, n(pi.alto_cm, 27.94)) : m.alto;
    m.ox = m.entrada === "izquierda" ? 0 : (m.papelAncho - m.ancho) / (m.entrada === "derecha" ? 1 : 2);
    m.izq = Math.max(0, m.ox + m.lados + m.dx / 10);
    m.der = Math.max(0, m.papelAncho - m.izq - (m.ancho - 2 * m.lados));
    m.sup = Math.max(0, m.arriba + m.dy / 10);
    m.inf = Math.max(0.2, m.papelAlto - m.sup - m.area);
    // Zonas de la hoja que ya vienen impresas y los lugares de los números (para la hoja de calibración y para imprimirlos).
    m.pieArriba = n(c.pie_arriba_cm, 19); m.pieAbajo = n(c.pie_abajo_cm, 19.85);
    var nu = c.numeros || {}, pos = function (o, x, y) { o = o || {}; return { x: n(o.x_cm, x), y: n(o.y_cm, y) }; };
    m.numControl = pos(nu.control, 12.1, 3.05); m.numFactura = pos(nu.factura, 11.6, 3.76);
    return m;
  }

  function num(n) { return NUM.format(Number(n) || 0); }
  function fecha(s) { if (!s) return ""; var p = String(s).split("-"); return p[2] + "/" + p[1] + "/" + p[0]; }
  function fechaLarga(s) { if (!s) return ""; var p = String(s).split("-"); return Number(p[2]) + " de " + MESES[Number(p[1]) - 1] + " de " + p[0]; }
  function sumarDias(s, n) {
    var d = new Date(s + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + (Number(n) || 0));
    return d.toISOString().slice(0, 10);
  }
  // Asesor que se muestra: el escrito en el documento; en los viejos, el nombre guardado sin la nota entre paréntesis.
  function asesorDe(doc, d) {
    var a = d && d.asesor != null ? d.asesor : doc.asesor;
    return quitaNota(a);
  }
  // Un campo con solo espacios cuenta como vacío (48zh).
  function hay(t) { return String(t == null ? "" : t).trim() !== ""; }
  function quitaNota(t) { return String(t || "").replace(/\s*\([^)]*\)/g, "").trim(); }
  // Nombre con su sigla del catálogo (48zl): "Caracas (CCS)". Los documentos sin sigla salen igual que antes.
  function conSigla(nombre, cod) { return hay(nombre) && hay(cod) ? String(nombre).trim() + " (" + String(cod).trim() + ")" : nombre || ""; }
  function plural(n, uno, varios) { return n + " " + (n === 1 ? uno : varios); }
  function unir(partes) {
    partes = partes.filter(Boolean);
    if (partes.length < 2) return partes.join("");
    return partes.slice(0, -1).join(", ") + " y " + partes[partes.length - 1];
  }
  function pasajeros(v) {
    return unir([
      v.adultos ? plural(v.adultos, "adulto", "adultos") : "",
      v.ninos ? plural(v.ninos, "niño", "niños") : "",
      v.infantes ? plural(v.infantes, "infante", "infantes") : "",
    ]);
  }
  // "(02) adultos (a partir de 11 años), (01) niño (de 4 a 10 años)"
  // Las edades las pone cada voucher (48zj); los de antes usan las de siempre. En blanco no se imprimen.
  var EDADES = { adulto: 11, nino_de: 4, nino_a: 10, inf_de: 0, inf_a: 3 };
  // En 0 o en blanco (los dos extremos) no se imprime el paréntesis; "de 0 a 3" sí es un rango.
  function sinEdad(t) { return !Number(t); }
  function rangoEdad(de, a) {
    if (sinEdad(de) && sinEdad(a)) return "";
    if (sinEdad(a)) a = "";
    var anos = function (n) { return n + (Number(n) === 1 ? " año" : " años"); };
    if (hay(de) && hay(a)) return " (de " + de + " a " + anos(a) + ")";
    return hay(de) ? " (a partir de " + anos(de) + ")" : hay(a) ? " (hasta " + anos(a) + ")" : "";
  }
  function huespedes(v, edades) {
    var ed = edades || EDADES;
    var d = function (n) { return "(" + (n < 10 ? "0" : "") + n + ") "; };
    return [
      v.adultos ? d(v.adultos) + (v.adultos === 1 ? "adulto" : "adultos") + rangoEdad(ed.adulto) : "",
      v.ninos ? d(v.ninos) + (v.ninos === 1 ? "niño" : "niños") + rangoEdad(ed.nino_de, ed.nino_a) : "",
      v.infantes ? d(v.infantes) + (v.infantes === 1 ? "infante gratis" : "infantes gratis") + rangoEdad(ed.inf_de, ed.inf_a) : "",
    ].filter(Boolean).join(", ");
  }
  function estadia(n) { return n > 0 ? plural(n + 1, "día", "días") + " y " + plural(n, "noche", "noches") : ""; }
  function hora12(h) {
    if (!h) return "";
    var p = h.split(":"), n = Number(p[0]);
    return (n % 12 || 12) + ":" + p[1] + (n < 12 ? " a. m." : " p. m.");
  }
  function importe(r) { return Math.round((Number(r.cantidad) || 0) * (Number(r.precio) || 0) * 100) / 100; }

  // El itinerario ordenado por pasajero. Quienes vuelan lo mismo comparten encabezado;
  // si todos vuelan lo mismo (o no hay pasajeros por nombre), sale una sola vez y sin encabezado.
  function porPasajero(vuelos, pax) {
    var grupos = [], porClave = {};
    (pax || []).forEach(function (p, i) {
      var suyos = vuelos.filter(function (x) { return !x.pax || !x.pax.length || x.pax.indexOf(p.id) >= 0; });
      if (!suyos.length) return;
      var clave = suyos.map(function (x) { return vuelos.indexOf(x); }).join(",");
      if (!porClave[clave]) grupos.push(porClave[clave] = { nombres: [], vuelos: suyos });
      porClave[clave].nombres.push(p.nombre || "Pasajero " + (i + 1));
    });
    if (grupos.length < 2) return [{ nombres: "", vuelos: vuelos }];
    return grupos.map(function (g) { return { nombres: g.nombres.join(", "), vuelos: g.vuelos }; });
  }

  // Plan de cuotas: la inicial se redondea a centavos y el resto es lo que falta, así suman el total exacto (en dólares y en bolívares).
  function cuotas(total, pct, tasa) {
    var c = function (n) { return Math.round(n * 100) / 100; };
    var inicial = c(total * pct / 100), resto = c(total - inicial);
    var bsTotal = tasa ? c(total * tasa) : 0, bsInicial = tasa ? c(inicial * tasa) : 0;
    return { inicial: inicial, resto: resto, bsInicial: bsInicial, bsResto: tasa ? c(bsTotal - bsInicial) : 0, bsTotal: bsTotal };
  }

  // Las dos líneas del plan de cuotas, iguales en el panel y en el PDF.
  function lineasCuotas(total, pct, dias, tasa, fd, fb) {
    var cu = cuotas(total, pct, tasa);
    var enBs = function (x) { return tasa ? " (" + fb(x) + ")" : ""; };
    return ["Inicial (" + String(pct).replace(".", ",") + " %): " + fd(cu.inicial) + enBs(cu.bsInicial) + ".",
      "Resto: " + fd(cu.resto) + enBs(cu.bsResto) + (dias ? ", a cancelar " + dias + (dias === 1 ? " día" : " días") + " antes de la salida" : "") + "."];
  }

  function nombreArchivo(doc) {
    var c = String((doc.datos && doc.datos.cliente && doc.datos.cliente.nombre) || "").normalize("NFD").replace(/[̀-ͯ]/g, "")
      .replace(/[^A-Za-z0-9 ]+/g, "").trim().replace(/\s+/g, " ").slice(0, 40);
    return (doc.tipo === "voucher" && /^(\d|V-)/.test(doc.numero) ? "Voucher " : "") + doc.numero + (c ? " " + c : "") + (doc._pre ? " (papel preimpreso)" : "") + ".pdf";
  }

  // Título del voucher según su tipo. Los guardados antes no lo tienen y conservan el de paquetes.
  function tituloVoucher(cfg, w) { return w && w.clase === "hospedaje" && cfg.titulo_hospedaje ? cfg.titulo_hospedaje : cfg.titulo; }

  function fuentes(conf) {
    var f = conf.pdf.fuentes;
    return {
      Tit: { normal: f.titulo.normal, bold: f.titulo.bold, italics: f.titulo.normal, bolditalics: f.titulo.bold },
      Txt: { normal: f.texto.normal, bold: f.texto.bold, italics: f.texto.normal, bolditalics: f.texto.bold },
    };
  }

  // nivel: cuánto se aprieta una proforma o cotización para que quepa en una hoja (0 normal, 1 y 2 compactos).
  // Seguro de viaje y eSIM (48zd). El número de póliza y el código de la eSIM se tratan como el ticket: solo salen si el tipo de documento lo permite.
  function nombresPax(x, pax) {
    if (!x.pax || !x.pax.length) return "";
    return (pax || []).filter(function (p) { return x.pax.indexOf(p.id) >= 0; }).map(function (p) { return (p.nombre || "").trim(); }).filter(Boolean).join(", ");
  }
  function paresSeguro(x, pax, verClave) {
    return [["Aseguradora", x.aseguradora], ["Plan o cobertura", x.plan], ["Destino o región", x.destino],
      ["Vigencia", x.desde && x.hasta ? fecha(x.desde) + " al " + fecha(x.hasta) + (x.dias ? " (" + plural(x.dias, "día", "días") + ")" : "") : fecha(x.desde || x.hasta)],
      ["Pasajeros", nombresPax(x, pax)], ["Póliza o voucher", verClave ? x.poliza : ""], ["Notas", x.notas]];
  }
  function paresEsim(x, pax, verClave) {
    return [["Proveedor", x.proveedor], ["País o región", x.region], ["Datos incluidos", x.datos], ["Vigencia", x.dias ? plural(x.dias, "día", "días") : ""],
      ["Activación", fecha(x.activacion)], ["Pasajeros", nombresPax(x, pax)], ["Código de la eSIM", verClave ? x.codigo : ""], ["Notas", x.notas]];
  }

  // Actividad: fecha y título (el nombre del tour) en negrita arriba de la descripción. Sin título ni fecha no sale línea vacía.
  // 48zi: el título va siempre pegado al primer párrafo; una actividad corta no se parte entre hojas y una larga solo se corta entre párrafos.
  function actividadPartes(a) {
    var cab = [fecha(a.fecha), a.nombre].filter(Boolean).join("  ");
    var parrafos = String(a.descripcion || "").split(/\n\s*\n/).map(function (t) { return t.replace(/^\n+|\n+$/g, ""); }).filter(Boolean);
    var largo = String(a.descripcion || "").length > 700 && parrafos.length > 1;
    var cabeza = [];
    if (cab) cabeza.push({ text: cab, style: "subTit", margin: [0, 4, 0, 2] });
    if (!largo) {
      if (a.descripcion) cabeza.push({ text: a.descripcion, style: "val" });
      return { cabeza: { stack: cabeza.length ? cabeza : [{ text: "" }], unbreakable: true }, cola: [] };
    }
    cabeza.push({ text: parrafos[0], style: "val" });
    return {
      cabeza: { stack: cabeza, unbreakable: true },
      cola: parrafos.slice(1).map(function (t) { return { text: t, style: "val", margin: [0, 8, 0, 0] }; }),
    };
  }
  function actividadPdf(a) {
    var p = actividadPartes(a);
    return p.cola.length ? { stack: p.cabeza.stack.concat(p.cola) } : p.cabeza;
  }

  // Flechas, avioncitos y otros símbolos pegados de un boleto: la letra del PDF no los trae y salían como un cuadro con una X (48zs).
  function sinSimbolos(x) {
    if (typeof x === "string") return x.replace(/[\u2190-\u21FF\u2300-\u23FF\u2500-\u27BF\u2900-\u2BFF\uE000-\uF8FF]/g, "-").replace(/[\uD83C-\uD83E][\uDC00-\uDFFF]/g, "-").replace(/[\uFE0E\uFE0F\u200B-\u200D]/g, "").replace(/\t/g, " ");
    if (Array.isArray(x)) return x.map(sinSimbolos);
    if (x && typeof x === "object") { var o = {}; for (var k in x) o[k] = sinSimbolos(x[k]); return o; }
    return x;
  }

  function armar(doc, conf, nivel) {
    nivel = nivel || 0;
    doc = sinSimbolos(doc);
    var tipo = conf.documentos[doc.tipo];
    var E = conf.etiquetas, A = conf.agencia, col = conf.panel.colores, M = conf.moneda;
    var d = doc.datos, v = d.viaje, c = d.cliente;
    var din = function (n) { return M.simbolo + " " + num(n); };
    var CARTA = doc.tipo === "voucher" && tipo.pagina === "LETTER";
    var ANCHO = CARTA ? 532 : 515;
    // Factura en papel preimpreso: sin encabezado, sin título ni número, empieza en la fecha de emisión y cabe en el área del talonario (48zi).
    var PRE = !!doc._pre && !!d.factura;
    var MP = PRE ? medidasPre(conf, doc._pre) : null;

    var lineas = {
      hLineWidth: function (i, node) { return i === 0 || i === node.table.body.length ? 0 : 0.6; },
      vLineWidth: function () { return 0; },
      hLineColor: function () { return col.linea; },
      paddingLeft: function () { return 0; },
      paddingRight: function (i) { return i === 0 ? 10 : 0; },
      paddingTop: function () { return 3; },
      paddingBottom: function () { return 3; },
    };
    // Aire vertical según el nivel de compactado: [normal, apretado, muy apretado].
    var aire = function (a, b, c) { return [a, b, c][nivel]; };

    function pares(lista) {
      lista = lista.filter(function (p) { return p && (p[2] || p[1] !== ""); });
      if (!lista.length) return { text: "" };
      return {
        table: { widths: [78, "*"], body: lista.map(function (p) { return [{ text: p[0], style: "etq" }, { text: String(p[1] || " "), style: "val" }]; }) },
        layout: lineas,
      };
    }
    function seccion(titulo, cuerpo, extra) {
      var s = { stack: [{ text: titulo, style: "secTit" }, cuerpo], margin: [0, aire(11, 7, 5), 0, 0] };
      if (extra) for (var k in extra) s[k] = extra[k];
      return s;
    }

    var contenido = [];
    // Documentos con el formato de la agencia (los anteriores conservan el suyo).
    var AGENCIA = d.formato === 2 && tipo.formato === "agencia";
    if (AGENCIA) { CARTA = true; ANCHO = 532; }

    if (AGENCIA) return agencia();

    // Encabezado único de la agencia (48zi): el mismo en todos los documentos, menos la factura en papel preimpreso.
    // Es función porque pdfmake no deja repetir los mismos objetos.
    function cabecera() {
      var t = function (x, estilo) { return { text: x, style: estilo }; };
      return [{
        columns: [
          { image: "logo", fit: [170, 48], width: 180 },
          { width: "*", alignment: "right", style: "agDatos", stack: [t(A.razon_social || A.nombre, "agNombre"), A.registros || (A.rif ? "RIF " + A.rif : ""), A.direccion_fiscal || A.direccion,
            "Teléfonos: " + (A.telefonos_texto || (A.telefonos || []).join(" - ")), "E-mail: " + A.correo].filter(function (x) { return x && x !== "Teléfonos: " && x !== "E-mail: "; }) },
        ],
        columnGap: 14,
      }, { canvas: [{ type: "rect", x: 0, y: 0, w: ANCHO, h: 3, linearGradient: [col.c1, col.c2, col.c3] }], margin: [0, aire(8, 6, 4), 0, aire(10, 7, 5)] }];
    }
    contenido = cabecera();

    if (doc.tipo === "voucher" && d.voucher) return voucher();
    if (doc.tipo === "recibo") return recibo();
    if (d.factura) return factura();

    // Título y datos del documento.
    var meta = [[E.numero, doc.numero], [E.emision, fecha(doc.emision)]];
    if (doc.tipo === "cotizacion" && d.validez_dias) meta.push([E.valida_hasta, fecha(sumarDias(doc.emision, d.validez_dias))]);
    if (asesorDe(doc, d)) meta.push([E.asesor, asesorDe(doc, d)]);
    contenido.push({
      columns: [
        { width: "*", stack: [{ text: tipo.titulo, style: "titulo", fontSize: tipo.titulo.length > 14 ? 20 : 24 }, v.destino ? { text: v.destino, style: "bajada" } : { text: "" }] },
        {
          width: 200,
          table: { widths: [86, "*"], body: meta.map(function (p, i) { return [{ text: p[0], style: "etq" }, { text: p[1], style: i === 0 ? "numero" : "val", alignment: "right" }]; }) },
          layout: lineas,
        },
      ],
      columnGap: 24,
    });

    // Cliente.
    contenido.push(seccion(E.seccion_cliente, {
      columns: [
        pares([[E.cliente, c.nombre, true], [E.documento, c.documento, true]]),
        pares([[E.telefono, c.telefono, true], [E.correo, c.correo]]),
      ],
      columnGap: 24,
    }));

    // Viaje.
    var izq = [[E.tipo_viaje, v.clase === "boletos" ? "Boletos" : "Paquete", true], [E.destino, v.destino, true], [E.ida, fecha(v.ida), true], [E.vuelta, fecha(v.vuelta), true]];
    if (v.noches) izq.push([E.noches, String(v.noches)]);
    var der = [[E.pasajeros, pasajeros(v), true], [E.hotel, v.hotel], [E.regimen, v.regimen], [E.traslados, v.traslados]];
    var viaje = [{ columns: [pares(izq), pares(der)], columnGap: 24 }];
    if (v.vuelos) viaje.push({ margin: [0, 3, 0, 0], table: { widths: [78, "*"], body: [[{ text: E.vuelos, style: "etq" }, { text: v.vuelos, style: "val" }]] }, layout: lineas });
    if (doc.tipo === "voucher") {
      viaje.unshift({
        table: { widths: ["*"], body: [[{ stack: [{ text: E.confirmacion, style: "etq" }, { text: v.confirmacion || " ", style: "codigo" }], margin: [12, 8, 12, 8] }]] },
        layout: { hLineWidth: function () { return 0; }, vLineWidth: function () { return 0; }, fillColor: function () { return col.campo; } },
        margin: [0, 0, 0, 8],
      });
    }
    contenido.push(seccion(E.seccion_viaje, { stack: viaje }));

    // Incluye y no incluye.
    if ((d.incluye && d.incluye.length) || (d.no_incluye && d.no_incluye.length)) {
      var lista = function (titulo, items, color) {
        return {
          width: "*",
          stack: [{ text: titulo, style: "subTit" }, items && items.length ? { ul: items, markerColor: color, style: "val", lineHeight: 1.1, margin: [0, 1, 0, 0] } : { text: "Nada indicado.", style: "etq" }],
        };
      };
      contenido.push({
        columns: [lista(E.incluye, d.incluye, col.c1), lista(E.no_incluye, d.no_incluye, col.suave)],
        columnGap: 24, margin: [0, 11, 0, 0],
      });
    }

    // Pago recibido (comprobante).
    if (doc.tipo === "comprobante" && d.pago) {
      var p = d.pago;
      var frase = "Recibimos de " + c.nombre + (p.fecha ? " el " + fechaLarga(p.fecha) : "") + (p.metodo ? " por " + p.metodo : "") +
        (p.referencia ? ", referencia " + p.referencia : "") + ".";
      contenido.push(seccion(E.recibimos, {
        table: {
          widths: ["*", 150],
          body: [[{ text: frase, style: "val", margin: [12, 8, 0, 8] }, { text: din(p.monto), style: "pagoMonto", margin: [0, 6, 12, 6], alignment: "right", noWrap: true }]],
        },
        layout: { hLineWidth: function () { return 0; }, vLineWidth: function () { return 0; }, fillColor: function () { return col.campo; } },
      }));
    }

    // Montos.
    if (tipo.montos) {
      var filas = [[
        { text: E.descripcion, style: "th" }, { text: E.cantidad, style: "th", alignment: "right" },
        { text: E.precio, style: "th", alignment: "right" }, { text: E.importe, style: "th", alignment: "right" },
      ]];
      (d.renglones || []).forEach(function (r) {
        filas.push([{ text: r.descripcion, style: "val" }, { text: String(r.cantidad).replace(".", ","), style: "val", alignment: "right" },
          { text: din(r.precio), style: "val", alignment: "right" }, { text: din(importe(r)), style: "val", alignment: "right" }]);
      });
      if (filas.length === 1) filas.push([{ text: "Sin renglones.", style: "etq", colSpan: 4 }, {}, {}, {}]);
      var total = (d.renglones || []).reduce(function (s, r) { return s + importe(r); }, 0);
      var tot = [[{ text: E.total, style: "totEtq" }, { text: din(total), style: "totVal", alignment: "right" }]];
      if (tipo.pagos) {
        var abonado = doc.tipo === "proforma"
          ? (d.abonos || []).reduce(function (s, a) { return s + a.monto; }, 0)
          : (d.abonos_previos || []).reduce(function (s, a) { return s + a.monto; }, 0) + (d.pago ? d.pago.monto : 0);
        tot.push([{ text: E.abonado, style: "etq" }, { text: din(abonado), style: "val", alignment: "right" }]);
        tot.push([{ text: E.saldo, style: "saldoEtq" }, { text: din(total - abonado), style: "saldoVal", alignment: "right" }]);
      }
      var montos = [
        {
          table: { headerRows: 1, widths: ["*", 40, 82, 88], body: filas },
          layout: {
            hLineWidth: function (i, node) { return i === 0 ? 0 : i === node.table.body.length ? 1 : 0.6; },
            vLineWidth: function () { return 0; },
            hLineColor: function (i, node) { return i === node.table.body.length ? col.tinta : col.linea; },
            fillColor: function (i) { return i === 0 ? col.campo : null; },
            paddingLeft: function (i) { return i === 0 ? 8 : 4; }, paddingRight: function (i, node) { return i === node.table.widths.length - 1 ? 8 : 4; },
            paddingTop: function () { return 3.5; }, paddingBottom: function () { return 3.5; },
          },
        },
        {
          columns: [{ width: "*", text: "" }, {
            width: 220,
            table: { widths: ["*", "auto"], body: tot },
            layout: { hLineWidth: function () { return 0; }, vLineWidth: function () { return 0; }, paddingLeft: function () { return 0; }, paddingRight: function (i) { return i === 1 ? 8 : 0; }, paddingTop: function () { return 2; }, paddingBottom: function () { return 2; } },
          }],
          margin: [0, 4, 0, 0],
        },
      ];
      if (d.bs && d.bs.mostrar && d.bs.tasa) {
        var t = Number(d.bs.tasa);
        var txt = E.equivalente + ": Bs. " + num(total * t);
        if (tipo.pagos) txt += ". Saldo: Bs. " + num((total - abonado) * t);
        txt += ". Tasa: Bs. " + num(t) + " por dólar" + (d.bs.fecha || doc.emision ? ", del " + fecha(d.bs.fecha || doc.emision) : "") + ".";
        montos.push({ text: txt, style: "etq", alignment: "right", margin: [0, 4, 8, 0] });
      }
      contenido.push(seccion(E.seccion_montos, { stack: montos }));
    }

    // Pagos registrados.
    if (tipo.pagos) {
      var pagos = doc.tipo === "proforma" ? (d.abonos || []) : (d.abonos_previos || []).concat(d.pago ? [d.pago] : []);
      if (pagos.length && !(doc.tipo === "comprobante" && pagos.length === 1)) {
        var fp = [[{ text: "Fecha", style: "th" }, { text: "Método", style: "th" }, { text: "Referencia", style: "th" }, { text: "Monto", style: "th", alignment: "right" }]];
        pagos.forEach(function (a) {
          var este = doc.tipo === "comprobante" && d.pago && a.id === d.pago.id;
          fp.push([{ text: fecha(a.fecha), style: este ? "valB" : "val" }, { text: a.metodo || "", style: este ? "valB" : "val" },
            { text: a.referencia || "", style: este ? "valB" : "val" }, { text: din(a.monto), style: este ? "valB" : "val", alignment: "right" }]);
        });
        contenido.push(seccion(E.seccion_pagos, {
          table: { headerRows: 1, widths: [70, "*", "*", 88], body: fp },
          layout: {
            hLineWidth: function (i) { return i === 0 ? 0 : 0.6; }, vLineWidth: function () { return 0; }, hLineColor: function () { return col.linea; },
            fillColor: function (i) { return i === 0 ? col.campo : null; },
            paddingLeft: function (i) { return i === 0 ? 8 : 4; }, paddingRight: function (i, node) { return i === node.table.widths.length - 1 ? 8 : 4; },
            paddingTop: function () { return 3.5; }, paddingBottom: function () { return 3.5; },
          },
        }));
      }
    }

    if (d.notas) contenido.push(seccion(E.notas, { text: d.notas, style: "val" }));

    if (tipo.condiciones && tipo.condiciones.length) {
      contenido.push(seccion(E.condiciones, { ol: tipo.condiciones, style: "cond", markerColor: col.suave }, { unbreakable: true }));
    }

    return pagina();

    // Presupuesto, proforma y comprobante o recibo, en el orden de los modelos de la agencia.
    function agencia() {
      var nombre = d.titulo_doc ? d.titulo_doc + " N°" : tipo.titulo_agencia;
      var K = conf.codigos || {};
      var t = function (x, estilo, extra) { var o = { text: String(x == null || x === "" ? " " : x), style: estilo || "val" }; if (extra) for (var k in extra) o[k] = extra[k]; return o; };
      var der = { alignment: "right" };
      var sinBorde = function () { return 0; };
      var franja = function () { return { hLineWidth: sinBorde, vLineWidth: sinBorde, fillColor: function () { return col.campo; } }; };

      contenido = cabecera();

      var meta = [t("Fecha de emisión: " + fecha(doc.emision), "val", der)];
      if (doc.tipo === "cotizacion" && d.validez_dias) meta.push(t(E.valida_hasta + ": " + fecha(sumarDias(doc.emision, d.validez_dias)), "etq", der));
      if (asesorDe(doc, d)) meta.push(t(E.asesor + ": " + asesorDe(doc, d), "etq", der));
      contenido.push({ columns: [{ width: "*", stack: [t(nombre.toUpperCase() + " " + doc.numero, "titulo", { fontSize: 15 }), v.destino ? t(v.destino, "bajada") : { text: "" }] }, { width: 170, stack: meta }] });

      var datos = [["Nombre o razón social", c.nombre], ["N° de RIF, cédula o pasaporte", c.documento], ["Dirección", c.direccion], ["Teléfono", c.telefono], ["Correo", c.correo],
        ["Forma de pago", d.forma_pago], ["Condición de pago", d.condicion_pago], ["Condición de cotización", tipo.condicion_cotizacion], ["Solicitado por", d.solicitado_por], ["Orden de compra", d.orden_compra]]
        .filter(function (p) { return p[1]; });
      var fichaDatos = function (lista, ancho) { return { table: { widths: [ancho, "*"], body: lista.map(function (p) { return [t(p[0], "etq"), t(p[1])]; }) }, layout: filetes() }; };
      var mitad = Math.ceil(datos.length / 2);
      // En lo más apretado, los datos del receptor van en dos columnas.
      contenido.push(seccion(tipo.receptor, nivel < 2 || datos.length < 2 ? fichaDatos(datos, 132)
        : { columns: [fichaDatos(datos.slice(0, mitad), 96), fichaDatos(datos.slice(mitad), 96)], columnGap: 16 }, { unbreakable: true }));

      var tabla = function (widths, body, cabeza) {
        return {
          table: { headerRows: cabeza ? 1 : 0, widths: widths, body: body, dontBreakRows: true },
          layout: {
            hLineWidth: function (i) { return i === 0 ? 0 : 0.6; }, vLineWidth: sinBorde, hLineColor: function () { return col.linea; },
            fillColor: function (i) { return cabeza && i === 0 ? col.campo : null; },
            paddingLeft: function (i) { return i === 0 ? 6 : 4; }, paddingRight: function (i) { return 4; }, paddingTop: function () { return aire(3, 2, 1.2); }, paddingBottom: function () { return aire(3, 2, 1.2); },
          },
        };
      };
      var th = function (x, extra) { return t(x, "th", extra); };

      var pax = d.pasajeros || [];
      if (pax.length) {
        // El ticket electrónico sale solo donde la configuración lo permite (la cotización no lo lleva) y solo si hay alguno escrito.
        var ticketDe = function (p) {
          var l = [];
          (d.vuelos || []).forEach(function (x) { var k = x.tickets && x.tickets[p.id]; if (k && l.indexOf(k) < 0) l.push(k); });
          return l.join(", ") || p.ticket || "";
        };
        var conTicket = tipo.mostrarTicket !== false && pax.some(function (p) { return ticketDe(p); });
        contenido.push(seccion(E.pasajeros, tabla(conTicket ? [34, "*", 130, 120] : [34, "*", 150],
          [conTicket ? [th("Pax"), th("Nombre"), th("Cédula o pasaporte"), th("Ticket")] : [th("Pax"), th("Nombre"), th("Cédula o pasaporte")]].concat(pax.map(function (p, i) {
            return conTicket ? [t(i + 1), t(p.nombre), t(p.documento), t(ticketDe(p))] : [t(i + 1), t(p.nombre), t(p.documento)];
          })), true)));
      }

      // Detalle de cada código.
      var detalle = {};
      var ficha = function (pares) { return { table: { widths: [86, "*"], dontBreakRows: true, body: pares.filter(function (p) { return p[1]; }).map(function (p) { return [t(p[0], "etq"), t(p[1])]; }) }, layout: filetes() }; };
      var filasVuelo = 0;
      if ((d.vuelos || []).length) {
        var fv = [[th("Itinerario"), th("Ruta"), th("Fecha"), th("Salida"), th("Llegada")]];
        var poner = function (x, i) {
          var linea = [conSigla(x.aerolinea, x.aerolinea_cod), x.numero].filter(Boolean).join(" ");
          var abajo = [x.clase, x.equipaje ? "Equipaje: " + x.equipaje : ""].filter(Boolean).join(". ");
          var resto = nivel ? [[linea, abajo].filter(Boolean).join(". ")] : [linea, abajo];
          fv.push([t(i + 1), { stack: [t([conSigla(x.origen, x.origen_cod), conSigla(x.destino, x.destino_cod)].filter(Boolean).join(" - "), "valB")].concat(resto.filter(Boolean).map(function (r) { return t(r, "etq"); })) },
            t(fecha(x.fecha)), t(hora12(x.salida)), t(hora12(x.llegada))]);
        };
        var grupos = porPasajero(d.vuelos, pax);
        grupos.forEach(function (g) {
          if (g.nombres) fv.push([{ text: g.nombres, style: "subTit", colSpan: 5, margin: [0, 1, 0, 0] }, {}, {}, {}, {}]);
          g.vuelos.forEach(poner);
        });
        filasVuelo = fv.length;
        detalle.NAC = [{ stack: [tabla([44, "*", 60, 56, 56], fv, true), t("Horario referencial.", "etq", { margin: [6, 2, 0, 0] })] }];
      }
      // Cada detalle se parte en cabeza (lo que viaja pegado al título del código y no se corta) y cola (lo que puede seguir en la otra hoja).
      detalle.HTL = (d.hospedajes || []).map(function (h) {
        var arriba = ficha([["Categoría o plan", h.plan], ["Check-in", [fecha(h.entrada), hora12(h.hora_entrada)].filter(Boolean).join(", ")],
          ["Check-out", [fecha(h.salida), hora12(h.hora_salida)].filter(Boolean).join(", ")], ["Estadía", estadia(h.noches)], ["Tipo de habitación", h.habitacion], ["Acomodación", h.acomodacion]]);
        var abajo = ficha([["Descripción", h.descripcion], ["Incluye", h.incluye], ["No incluye", h.no_incluye], ["Dirección", h.direccion]]);
        var hayAbajo = abajo.table.body.length > 0;
        return { cabeza: { unbreakable: true, stack: [t(h.hotel, "subTit", { margin: [0, 4, 0, 2] }), arriba] }, cola: hayAbajo ? [abajo] : [] };
      });
      detalle.ACT = (d.actividades || []).map(function (a) { return actividadPartes(a); });
      detalle.TRS = (d.traslados || []).map(function (x) {
        return { margin: [0, 3, 0, 0], unbreakable: true, stack: [ficha([["Ruta", x.ruta], ["Vehículo", x.vehiculo], ["Fecha y hora", [fecha(x.fecha), hora12(x.hora)].filter(Boolean).join(", ")], ["Detalle", x.detalle]])] };
      });

      var verClave = tipo.mostrarTicket !== false;
      detalle.SEG = (d.seguros || []).map(function (x) { return { margin: [0, 3, 0, 0], unbreakable: true, stack: [ficha(paresSeguro(x, pax, verClave))] }; });
      detalle.SIM = (d.esims || []).map(function (x) { return { margin: [0, 3, 0, 0], unbreakable: true, stack: [ficha(paresEsim(x, pax, verClave))] }; });

      var R = d.renglones || [];
      var hayNino = R.some(function (r) { return r.cantidad_nino || r.precio_nino; });
      var imp = function (r) { return Math.round(((r.cantidad || 0) * (r.precio || 0) + (r.cantidad_nino || 0) * (r.precio_nino || 0)) * 100) / 100; };
      var cant = function (n) { return String(n || 0).replace(".", ","); };
      var codigos = ["NAC", "INT", "HTL", "ACT", "TRS", "SEG", "SIM", ""];
      R.forEach(function (r) { if (codigos.indexOf(r.codigo || "") < 0) codigos.push(r.codigo); });
      // Los vuelos van con la boletería que exista (nacional o internacional).
      if (detalle.NAC && !R.some(function (r) { return r.codigo === "NAC"; }) && R.some(function (r) { return r.codigo === "INT"; })) { detalle.INT = detalle.NAC; delete detalle.NAC; }
      var primero = true;
      codigos.forEach(function (k) {
        var filas = R.filter(function (r) { return (r.codigo || "") === k; });
        var det = detalle[k] || [];
        if (!filas.length && !det.length) return;
        var barra = { table: { widths: [34, "*"], body: [[t(k || " ", "numero", { fontSize: 9 }), t(K[k] || "Servicios", "subTit", { margin: [0, 0, 0, 0] })]] }, layout: franja(), margin: [0, primero ? aire(12, 8, 6) : aire(10, 7, 5), 0, 2] };
        if (primero) contenido.push(t("Concepto o descripción de los servicios turísticos", "secTit", { margin: [0, aire(12, 7, 5), 0, -aire(8, 4, 3)] }));
        primero = false;
        // Piezas del código en orden: cada detalle en su cabeza y su cola, y al final la tabla de montos.
        var bloques = [];
        det.forEach(function (x) {
          if (x && x.cabeza) { bloques.push(x.cabeza); x.cola.forEach(function (y) { bloques.push(y); }); } else bloques.push(x);
        });
        if (filas.length) {
          var cab = hayNino ? [th("Concepto"), th("Pax", der), th("Adulto", der), th("Pax", der), th("Niño", der), th("Total", der)] : [th("Concepto"), th("Cant.", der), th("Unitario", der), th("Total", der)];
          var cuerpo = filas.map(function (r) {
            var base = [t(r.descripcion), t(cant(r.cantidad), "val", der), t(num(r.precio), "val", der)];
            if (hayNino) base.push(t(cant(r.cantidad_nino), "val", der), t(num(r.precio_nino), "val", der));
            base.push(t(num(imp(r)), "val", der));
            return base;
          });
          bloques.push({ unbreakable: filas.length < 20, margin: [0, 4, 0, 0], stack: [tabla(hayNino ? ["*", 28, 66, 28, 62, 74] : ["*", 40, 82, 88], [cab].concat(cuerpo), true),
            t("Sub-total " + (K[k] || "servicios").toLowerCase() + ": " + din(filas.reduce(function (s, r) { return s + imp(r); }, 0)), "valB", { alignment: "right", margin: [0, 3, 4, 0] })] });
        }
        // La franja del código nunca queda sola al final de una hoja: va pegada a la primera pieza (cabeza del detalle, no el detalle entero).
        // Un itinerario más largo que la hoja es la excepción: ahí la tabla sigue en la otra hoja con su encabezado repetido.
        if (det.length && (k === "NAC" || k === "INT") && filasVuelo > 14) { contenido.push(barra); bloques.forEach(function (b) { contenido.push(b); }); return; }
        // (Sin unbreakable anidado: pdfmake mide mal un bloque que no se parte dentro de otro.)
        var primera = bloques.slice(0, 1).map(function (b) { var c = {}; for (var q in b) if (q !== "unbreakable") c[q] = b[q]; return c; });
        contenido.push({ unbreakable: true, stack: [barra].concat(primera) });
        bloques.slice(1).forEach(function (b) { contenido.push(b); });
      });

      var total = R.reduce(function (s, r) { return s + imp(r); }, 0);
      var pagos = doc.tipo === "proforma" ? (d.abonos || []) : doc.tipo === "comprobante" ? (d.abonos_previos || []).concat(d.pago ? [d.pago] : []) : [];
      var abonado = pagos.reduce(function (s, a) { return s + a.monto; }, 0);
      var bsT = d.bs && d.bs.mostrar && d.bs.tasa ? Number(d.bs.tasa) : 0;
      var linea = function (etq, val, fuerte) { return [t(etq, fuerte ? "saldoEtq" : "totEtq"), t(val, fuerte ? "saldoVal" : "totVal", der)]; };
      var tot = [linea("Monto total " + M.simbolo, din(total), doc.tipo === "cotizacion")];
      if (bsT) tot.push(linea("Monto total Bs.", "Bs. " + num(total * bsT)));
      if (doc.tipo === "comprobante" && d.pago) {
        tot.push(linea("Monto pagado", din(d.pago.monto), true));
        if (total - abonado > 0.004) tot.push(linea(E.saldo, din(total - abonado)));
      }
      if (doc.tipo === "proforma" && abonado > 0) tot.push(linea(E.abonado, din(abonado)), linea(E.saldo, din(total - abonado), true));
      var cierre = [{ columns: [{ width: "*", text: bsT ? "Conversión en bolívares del " + fecha(d.bs.fecha || doc.emision) + ". Tasa de cambio BCV: " + num(bsT) + "." : "", style: "etq" },
        { width: 280, table: { widths: ["*", "auto"], body: tot }, layout: filetes() }], columnGap: 14 }];
      if (doc.tipo === "comprobante" && d.pago) {
        var p = d.pago;
        cierre.push(t("Recibimos de " + c.nombre + (p.fecha ? " el " + fechaLarga(p.fecha) : "") + (p.metodo ? " por " + p.metodo : "") + (p.referencia ? ", referencia " + p.referencia : "") + ".", "val", { margin: [0, 6, 0, 0] }));
      }
      var q = d.cuotas || {};
      if (doc.tipo === "cotizacion" && q.inicial > 0 && q.inicial < 100 && total > 0) {
        var lc = lineasCuotas(total, q.inicial, q.dias, bsT, din, function (n) { return "Bs. " + num(n); });
        cierre.push(t("Plan de cuotas", "subTit", { margin: [0, 8, 0, 2] }), t(lc[0], "val"), t(lc[1], "val"));
      }
      var final = [{ margin: [0, aire(10, 6, 4), 0, 0], stack: cierre }];

      if (doc.tipo === "comprobante" ? pagos.length > 1 : pagos.length) {
        final.push(seccion(E.seccion_pagos, tabla([70, "*", "*", 88], [[th("Fecha"), th("Método"), th("Referencia"), th("Monto", der)]].concat(pagos.map(function (a) {
          return [t(fecha(a.fecha)), t(a.metodo), t(a.referencia), t(din(a.monto), "val", der)];
        })), true)));
      }
      var lista = function (titulo, items) { return { width: "*", stack: items && items.length ? [t(titulo, "subTit"), { ul: items, style: "val" }] : [] }; };
      if ((d.incluye || []).length || (d.no_incluye || []).length) final.push({ columns: [lista(E.incluye, d.incluye), lista(E.no_incluye, d.no_incluye)], columnGap: 24, margin: [0, aire(10, 6, 4), 0, 0] });
      if (d.notas) final.push(seccion(E.notas, { text: d.notas, style: "val" }));
      if (tipo.aviso) final.push(t(tipo.aviso, "nota", { margin: [0, aire(10, 6, 4), 0, 0] }));
      var cond = d.condiciones || tipo.condiciones_agencia || [];
      var largo = cond.join("").length + String(d.notas || "").length;
      if (cond.length) final.push(seccion(tipo.titulo_condiciones_agencia, cond.length > 1 ? { ul: cond, style: "cond" } : { text: cond[0], style: "cond" }));
      // 48zi: los totales (con pagos e incluye) van enteros; las notas, el aviso y las condiciones van aparte, cada uno entero.
      // Así, lo que no cabe ya no arrastra todo el cierre a la hoja siguiente y deja un hueco grande.
      var tail = final.length - (cond.length ? 1 : 0) - (tipo.aviso ? 1 : 0) - (d.notas ? 1 : 0);
      if (largo < 1500 && pagos.length <= 8) {
        contenido.push({ unbreakable: true, stack: final.slice(0, tail) });
        final.slice(tail).forEach(function (b) { b.unbreakable = true; contenido.push(b); });
      } else {
        // Condiciones largas (con datos bancarios): pueden seguir en otra hoja, pero los totales van enteros.
        final[0].unbreakable = true;
        contenido = contenido.concat(final);
      }
      return pagina();
    }

    function filetes() {
      return {
        hLineWidth: function () { return 0.6; }, vLineWidth: function () { return 0; }, hLineColor: function () { return col.linea; },
        paddingLeft: function () { return 0; }, paddingRight: function () { return 6; }, paddingTop: function () { return PRE ? 1.5 : aire(4, 2.4, 1.4); }, paddingBottom: function () { return PRE ? 1.5 : aire(4, 2.4, 1.4); },
      };
    }
    function sinLineas() {
      return { hLineWidth: function () { return 0; }, vLineWidth: function () { return 0; }, fillColor: function () { return col.campo; } };
    }

    // Voucher de hotel: mismo orden que el formato de la agencia.
    function voucher() {
      var V = conf.etiquetas_voucher, w = d.voucher, k = w.condiciones || { notas: tipo.notas_destacadas || [], texto: tipo.condiciones || [] };
      var e = function (t) { return { text: t, style: "etq" }; };
      var x = function (t, estilo) { return { text: String(t || " "), style: estilo || "val" }; };
      contenido = []; // la cabecera va como encabezado de página, para que se repita si hay segunda hoja
      contenido.push({ text: tituloVoucher(tipo, w).toUpperCase(), style: "titulo", fontSize: 15, alignment: "center", margin: [0, 0, 0, 10] });
      // Cabecera en dos columnas. Lo opcional que esté en blanco no se imprime y lo que sigue sube (48zg).
      var par = function (etq, valor, estilo) { return [e(etq), x(valor, estilo)]; };
      var colIzq = [par(V.titular, c.nombre, "valB"), par(V.huespedes, huespedes(v, w.edades)), par(V.noches, estadia(v.noches)), par(V.hotel, v.hotel, "valB")];
      var colDer = [par(V.emision, fecha(doc.emision)), par(V.numero, doc.numero, "numero")];
      if (hay(w.localizador)) colDer.push(par(V.localizador, String(w.localizador).trim(), "valB"));
      if (quitaNota(w.asesor)) colDer.push(par(V.asesor, quitaNota(w.asesor)));
      // El estatus va solo en la primera línea, arriba de la fecha.
      if (hay(w.estatus)) { colIzq.unshift(null); colDer.unshift(par(V.estatus, String(w.estatus).trim(), "valB")); }
      var cabV = [];
      for (var f = 0; f < Math.max(colIzq.length, colDer.length); f++) {
        cabV.push((colIzq[f] || [{ text: "", colSpan: 2 }, {}]).concat(colDer[f] || [{ text: "", colSpan: 2 }, {}]));
      }
      contenido.push({ table: { widths: [92, "*", 82, 104], dontBreakRows: true, body: cabV }, layout: filetes() });
      var filas = [];
      var ancha = function (etq, valor) { if (hay(valor)) filas.push([e(etq), { text: valor, style: "val", colSpan: 3 }, {}, {}]); };
      ancha(V.descripcion, w.descripcion);
      var conHora = function (etqF, dia, etqH, h) { filas.push([e(etqF), x(fecha(dia), "valB")].concat(h ? [e(etqH), x(hora12(h))] : [{ text: "", colSpan: 2 }, {}])); };
      conHora(V.entrada, v.ida, V.hora_entrada, w.hora_entrada);
      conHora(V.salida, v.vuelta, V.hora_salida, w.hora_salida);
      ancha(V.habitacion, w.habitacion);
      ancha("Acomodación", w.acomodacion);
      ancha(V.plan, w.plan);
      ancha(V.incluye, w.incluye_hotel);
      ancha(V.direccion, w.direccion);
      contenido.push({ table: { widths: [92, "*", 82, 104], dontBreakRows: true, body: filas }, layout: filetes(), margin: [0, 10, 0, 0] });

      var extras = [];
      (d.seguros || []).forEach(function (x) { extras.push(["Seguro de viaje", paresSeguro(x, d.pasajeros, tipo.mostrarTicket !== false)]); });
      (d.esims || []).forEach(function (x) { extras.push(["eSIM", paresEsim(x, d.pasajeros, tipo.mostrarTicket !== false)]); });
      extras.forEach(function (ex) {
        var f = ex[1].filter(function (p) { return p[1]; });
        if (f.length) contenido.push({ unbreakable: true, margin: [0, 10, 0, 0], stack: [{ text: ex[0], style: "secTit" },
          { table: { widths: [92, "*"], body: f.map(function (p) { return [e(p[0]), x(p[1])]; }) }, layout: filetes() }] });
      });

      var acts = (d.actividades || []).map(actividadPdf).filter(function (a) { return a.stack[0].text !== ""; });
      // El título va pegado a la primera actividad; cada actividad corta no se parte entre hojas (48zi).
      if (acts.length) {
        var primeraAct = {}; for (var qa in acts[0]) if (qa !== "unbreakable") primeraAct[qa] = acts[0][qa];
        contenido.push({ margin: [0, 10, 0, 0], unbreakable: true, stack: [{ text: "Actividades por día", style: "secTit" }, primeraAct] });
        acts.slice(1).forEach(function (a) { contenido.push(a); });
      }

      var m = w.montos || {};
      if (m.mostrar) {
        var pax = (v.adultos || 0) + (v.ninos || 0);
        var tm = [
          [e(V.total + ": " + pax + " pax"), { text: din(m.total), style: "totVal", alignment: "right" }],
          [e(V.anticipo), { text: din(m.anticipo), style: "val", alignment: "right" }],
          [{ text: V.resta + (m.limite && m.total > m.anticipo ? " (" + V.limite + " " + fecha(m.limite) + ")" : ""), style: "saldoEtq" }, { text: din(m.total - m.anticipo), style: "saldoVal", alignment: "right" }],
        ];
        contenido.push({ unbreakable: true, margin: [0, 10, 0, 0], columns: [{ width: "*", text: "" }, { width: 290, table: { widths: ["*", "auto"], body: tm }, layout: filetes() }] });
      }
      if (d.notas) contenido.push(seccion(E.notas, { text: d.notas, style: "val" }));

      // Una plantilla vacía no imprime nada, ni el título.
      var notas = (k.notas || []).map(function (n) {
        return { table: { widths: ["*"], body: [[{ text: n, style: "nota", margin: [8, 5, 8, 5] }]] }, layout: sinLineas(), margin: [0, 0, 0, 5] };
      });
      var texto = (k.texto || []).map(function (t) { return { text: t, style: "cond", alignment: "justify", margin: [0, 0, 0, 5] }; });
      // El título nunca queda solo al final de una hoja: va pegado a las notas y al primer párrafo (si no es larguísimo).
      if (notas.length || texto.length) {
        var pegados = texto.length && texto[0].text.length < 2500 ? 1 : 0;
        contenido.push({ unbreakable: true, margin: [0, 14, 0, 0], stack: [{ text: k.titulo || tipo.titulo_condiciones, style: "secTit" }].concat(notas, texto.slice(0, pegados)) });
        texto.slice(pegados).forEach(function (t) { contenido.push(t); });
      }
      var dd = pagina();
      // Margen de arriba del alto de la cabecera: queda igual en la primera hoja y en las que sigan.
      dd.pageMargins = [40, ALTO_CABECERA, 40, 50];
      dd.header = function () { return { margin: [40, 34, 40, 0], stack: cabecera() }; };
      return dd;
    }

    function recibo() {
      var p = d.pago;
      var meta = [[E.numero, doc.numero], [E.emision, fecha(doc.emision)]].concat(asesorDe(doc, d) ? [[E.asesor, asesorDe(doc, d)]] : []);
      contenido.push({
        columns: [
          { width: "*", text: tipo.titulo, style: "titulo", fontSize: 24 },
          {
            width: 200,
            table: { widths: [86, "*"], body: meta.map(function (q, i) { return [{ text: q[0], style: "etq" }, { text: q[1], style: i === 0 ? "numero" : "val", alignment: "right" }]; }) },
            layout: lineas,
          },
        ],
        columnGap: 24,
      });
      contenido.push(seccion(E.seccion_cliente, { columns: [pares([[E.cliente, c.nombre, true], [E.documento, c.documento, true]]), pares([[E.telefono, c.telefono, true], [E.correo, c.correo]])], columnGap: 24 }));
      contenido.push(seccion(E.recibimos, {
        table: { widths: ["*", 160], body: [[{ text: "Recibimos de " + c.nombre + " el " + fechaLarga(p.fecha) + " la cantidad indicada.", style: "val", margin: [12, 10, 0, 10] }, { text: din(p.monto), style: "pagoMonto", alignment: "right", margin: [0, 8, 12, 8], noWrap: true }]] },
        layout: sinLineas(),
      }));
      contenido.push({ margin: [0, 8, 0, 0], stack: [pares([
        ["Concepto", d.concepto, true], ["Forma de pago", p.metodo, true], ["Referencia", p.referencia, true], ["Fecha", fecha(p.fecha), true],
        ["Proforma", d.proforma], [E.saldo, din(d.saldo_pendiente), true],
      ])] });
      if (d.notas) contenido.push(seccion(E.notas, { text: d.notas, style: "val" }));
      if (tipo.condiciones && tipo.condiciones.length) contenido.push(seccion(E.condiciones, { ol: tipo.condiciones, style: "cond", markerColor: col.suave }, { unbreakable: true }));
      return pagina();
    }

    // Factura interna: mismos campos, orden y textos que el formato de la agencia.
    function factura() {
      var F = conf.etiquetas_factura, f = d.factura, HOJA = conf.factura_pagina;
      if (PRE) contenido = []; else contenido[1].canvas[0].w = 523;
      var e = function (t) { return { text: t, style: "etq" }; };
      var x = function (t, estilo) { return { text: String(t || " "), style: estilo || "val" }; };
      var der = function (t) { return { text: t, style: "val", alignment: "right" }; };
      var coma = function (n) { return String(n).replace(".", ","); };
      if (PRE) contenido.push({ text: [{ text: F.emision + ": ", style: "etq" }, { text: fecha(doc.emision), style: "val" }], alignment: "right" });
      else contenido.push({ columns: [{ width: "*", text: tipo.titulo, style: "titulo", fontSize: 15 },
        { width: 200, alignment: "right", stack: [{ text: [{ text: E.numero + " ", style: "etq" }, { text: doc.numero, style: "numero" }] }, { text: [{ text: F.emision + ": ", style: "etq" }, { text: fecha(doc.emision), style: "val" }] }] }] });
      contenido.push({ text: F.receptor, style: "secTit", alignment: "center", margin: [0, PRE ? 5 : 12, 0, PRE ? 2 : 4] });
      contenido.push({ table: { widths: PRE ? [46, "*", 54, 78] : [88, "*", 82, 112], body: [
        [e(F.nombre), x(c.nombre, "valB"), e(F.documento), x(c.documento)],
        [e(F.direccion), x(c.direccion), e(F.condicion), x(f.condicion)],
        [e(F.telefono), x(c.telefono), e(F.forma_pago), x(f.forma_pago)],
      ] }, layout: filetes() });

      var th = function (t, al) { return { text: t, style: "th", alignment: al || "left" }; };
      var filas = [[th(F.codigo), th(F.concepto), th(F.alicuota, "center"), th(F.cantidad, "right"), th(F.precio, "right"), th(F.monto, "right")]];
      f.renglones.forEach(function (r, i) {
        // Facturas guardadas antes del 48zw: la nota de la relacionada sigue en el primer cargo, completa o corta si no cabe la hoja.
        var nota = "";
        if (i === 0 && f.fact_v !== 2) {
          var corta = f.fact_ref ? (f.fact_rel === "anula" ? "ANULA " : "") + F.fact_ref + " " + f.fact_ref : "";
          nota = doc._corta ? corta : f.fact_texto || corta;
        }
        var texto = r.descripcion + (nota ? "   " + nota : "");
        filas.push([x(r.codigo), x(texto), { text: r.alicuota ? coma(r.alicuota) + " %" : "( E )", style: "val", alignment: "center" }, der(coma(r.cantidad)), der(num(r.precio)), der(num(r.monto))]);
      });
      var libre = function (etq, valor) { if (valor) filas.push([e(etq), { text: valor, style: "val", colSpan: 5 }, {}, {}, {}, {}]); };
      String(f.pasajeros || "").split("\n").filter(Boolean).forEach(function (p, i) { libre(F.pax + " " + (i + 1), p); });
      // El modelo de la factura del fee no lleva ruta, itinerario ni domicilio: solo cargos, pasajeros y tasa.
      if (!tipo.sin_viaje) {
        // 48zu: cada ruta con su itinerario debajo, en orden. Las facturas de antes no traen lista y salen igual.
        // 48zv: con una sola ruta la etiqueta es «Rutas»; con varias, «Ruta 1», «Ruta 2». El renglón va sin siglas.
        if (f.rutas && f.rutas.length) f.rutas.forEach(function (r, i) {
          var ciudades = [r.origen, r.destino].filter(Boolean).join(" - ").toLocaleUpperCase("es");
          libre(f.rutas.length > 1 ? "Ruta " + (i + 1) : F.ruta, r.texto || ciudades || r.linea); libre(F.itinerario, r.itinerario);
        });
        else { libre(F.ruta, f.ruta); libre(F.itinerario, f.itinerario); }
        libre(F.domicilio, [c.direccion, c.telefono].filter(Boolean).join("     "));
      }
      libre(F.tasa, fecha(f.tasa_fecha) + "     Bs. " + num(f.tasa));
      // 48zw: la factura relacionada, en renglón propio a todo el ancho de la tabla.
      if (f.fact_v === 2 && f.fact_texto) filas.push([{ text: f.fact_texto, style: "val", colSpan: 6 }, {}, {}, {}, {}, {}]);
      contenido.push({ margin: [0, PRE ? 5 : 10, 0, 0], table: { headerRows: 1, dontBreakRows: true, widths: PRE ? [34, "*", 32, 36, 48, 54] : [40, "*", 40, 40, 62, 68], body: filas }, layout: filetes() });

      // Tres columnas como el Excel de la agencia: etiqueta, «Montos» (base gravada y exento) y «Total» (la que suma).
      var tot = [[{ text: " ", style: "th" }, th("Montos", "right"), th("Total", "right")]];
      tot.push([e(F.subtotal), der(" "), der(num(f.subtotal))]);
      f.iva.forEach(function (i) { tot.push([e(F.iva + " " + coma(i.alicuota) + " %   " + F.base), der(num(i.base)), der(num(i.monto))]); });
      tot.push([e(F.exento), der(num(f.exento)), der(num(0))]);
      tot.push([{ text: F.total, style: "totEtq" }, der(" "), { text: num(f.total), style: "saldoVal", alignment: "right" }]);
      var izq = [];
      if (tipo.terceros && f.proveedor) izq.push(e(F.terceros + ":"), x(f.proveedor, "valB"), x(f.proveedor_rif ? F.rif + ": " + f.proveedor_rif : ""));
      if (tipo.nota_legal) izq.push({ text: tipo.nota_legal, style: "cond", margin: [0, 8, 0, 0] });
      contenido.push({ unbreakable: true, margin: [0, PRE ? 6 : 14, 0, 0], columnGap: PRE ? 10 : 18, columns: [
        { width: PRE ? 112 : 170, stack: izq.length ? izq : [{ text: " " }] },
        { width: "*", table: { headerRows: 1, widths: PRE ? ["*", 52, 58] : ["*", 66, 74], body: tot }, layout: filetes() },
      ] });
      var dd = pagina();
      if (PRE) {
        // Papel de la impresora con la media carta adentro, sin pie de página (ya viene impreso en el talonario) y sin salirse del área.
        dd.pageSize = { width: MP.papelAncho * PT, height: MP.papelAlto * PT };
        dd.pageOrientation = "portrait";
        dd.pageMargins = [MP.izq * PT, MP.sup * PT, MP.der * PT, MP.inf * PT];
        dd.footer = function () { return { text: "" }; };
        // Número de factura y de control en los espacios ya impresos de la hoja (a la derecha de «FACTURA N°» y de «Control N° 00-»). Si no se escribieron, no se imprime nada.
        var numPre = function (t, pos) {
          t = String(t == null ? "" : t).trim();
          if (t) dd.content.unshift({ text: t, noWrap: true, font: "Txt", bold: true, fontSize: 11, color: "#000000", absolutePosition: { x: (MP.ox + pos.x + MP.dx / 10) * PT, y: (pos.y + MP.dy / 10) * PT - 6.2 } });
        };
        numPre(doc._pre.num_factura, MP.numFactura); numPre(doc._pre.num_control, MP.numControl);
        var st = dd.styles;
        dd.defaultStyle.fontSize = 7.6; dd.defaultStyle.lineHeight = 1.1;
        st.etq.fontSize = 6.8; st.val.fontSize = 7.6; st.valB.fontSize = 7.6; st.th.fontSize = 6.8; st.secTit.fontSize = 7.8; st.secTit.margin = [0, 0, 0, 2];
        st.numero.fontSize = 7.6; st.totEtq.fontSize = 7.8; st.totVal.fontSize = 7.8; st.saldoVal.fontSize = 9; st.cond.fontSize = 6.6; st.cond.lineHeight = 1.15;
      } else { dd.pageSize = HOJA.tamano; dd.pageOrientation = HOJA.orientacion; dd.pageMargins = HOJA.margenes; }
      return dd;
    }

    function pagina() {
    var dd = {
      pageSize: CARTA ? "LETTER" : "A4",
      pageMargins: [40, aire(34, 26, 20), 40, aire(50, 40, 34)],
      info: { title: (d.titulo_doc || tipo.nombre || tipo.titulo) + " " + doc.numero, author: A.nombre, subject: (doc.tipo === "voucher" ? tituloVoucher(tipo, d.voucher) : tipo.titulo) + (v.destino ? ", " + v.destino : ""), creator: A.nombre, producer: A.nombre },
      content: contenido,
      images: { logo: location.origin + conf.pdf.logo },
      footer: function (pag, total) {
        return {
          margin: [40, aire(16, 12, 10), 40, 0],
          columns: [
            { text: "", style: "pie" },
            { text: doc.numero + ", página " + pag + " de " + total, style: "pie", alignment: "right", width: 160 },
          ],
        };
      },
      defaultStyle: { font: "Txt", fontSize: aire(9.2, 9.2, 8.8), color: col.tinta, lineHeight: aire(1.18, 1.1, 1.04) },
      styles: {
        agNombre: { font: "Tit", bold: true, fontSize: 11, color: col.tinta, margin: [0, 0, 0, 2] },
        agDatos: { fontSize: 8, color: col.suave, lineHeight: 1.3 },
        titulo: { font: "Tit", bold: true, fontSize: 26, color: col.tinta, lineHeight: 1 },
        bajada: { font: "Tit", fontSize: 11, color: col.acento, margin: [0, 6, 0, 0] },
        numero: { font: "Tit", bold: true, fontSize: 10.5, color: col.tinta },
        secTit: { font: "Tit", bold: true, fontSize: 9, color: col.acento, margin: [0, 0, 0, 4], characterSpacing: 0.3 },
        subTit: { font: "Tit", bold: true, fontSize: 9, color: col.tinta, margin: [0, 0, 0, 2] },
        etq: { fontSize: 8.5, color: col.suave },
        val: { fontSize: aire(9.2, 9.2, 8.8), color: col.tinta },
        valB: { fontSize: aire(9.2, 9.2, 8.8), color: col.tinta, bold: true },
        th: { font: "Tit", bold: false, fontSize: 8, color: col.suave },
        totEtq: { font: "Tit", bold: true, fontSize: 10 },
        totVal: { font: "Tit", bold: true, fontSize: 10 },
        saldoEtq: { font: "Tit", bold: true, fontSize: 10, color: col.acento },
        saldoVal: { font: "Tit", bold: true, fontSize: 12, color: col.acento },
        pagoMonto: { font: "Tit", bold: true, fontSize: 16, color: col.acento },
        codigo: { font: "Tit", bold: true, fontSize: 15, color: col.tinta, characterSpacing: 0.5 },
        cond: { fontSize: 8, color: col.suave, lineHeight: 1.3 },
        pie: { fontSize: 7.5, color: col.suave },
        nota: { font: "Tit", bold: true, fontSize: 8.4, color: col.tinta, lineHeight: 1.3 },
      },
    };
    if (doc.estado === "anulado") dd.watermark = { text: "Anulado", font: "Tit", bold: true, color: "#B42323", opacity: 0.14, angle: -40 };
    return dd;
    }
  }

  window.DocPDF = { armar: armar, medidasPre: medidasPre, cuotas: cuotas, lineasCuotas: lineasCuotas, fuentes: fuentes, nombreArchivo: nombreArchivo, tituloVoucher: tituloVoucher, fecha: fecha, fechaLarga: fechaLarga, sumarDias: sumarDias, pasajeros: pasajeros, num: num, estadia: estadia };
})();
