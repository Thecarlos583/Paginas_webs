/* Panel de seguimiento de contactos: base reutilizable (sin librerías).
   Todo lo del negocio viene de window.SEGUIMIENTO_CONFIG (config.js). */
(function () {
  'use strict';
  var C = window.SEGUIMIENTO_CONFIG;
  if (!C) return;

  var CLAVE = 'seguimiento:' + C.id + ':v1';
  var REDUCIDO = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  var DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  var COLOR_ESTADO = { nuevo: 'var(--e-nuevo)', contestado: 'var(--e-contestado)', cotizado: 'var(--e-cotizado)', seguimiento: 'var(--e-seguimiento)', confirmado: 'var(--e-confirmado)', nosiguio: 'var(--e-nosiguio)' };

  /* ---------- utilidades ---------- */
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function hoyD() { var d = new Date(); d.setHours(0, 0, 0, 0); return d; }
  function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function deIso(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function sumar(d, n) { var r = new Date(d.getTime()); r.setDate(r.getDate() + n); return r; }
  function dias(a, b) { return Math.round((deIso(b) - deIso(a)) / 864e5); }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function fechaLarga(d) { return DIAS[d.getDay()] + ' ' + d.getDate() + ' de ' + MESES[d.getMonth()]; }
  function fechaCorta(s) { var d = deIso(s); return d.getDate() + ' de ' + MESES[d.getMonth()]; }
  function mesClave(s) { return s.slice(0, 7); }
  function nombreMes(clave) { var p = clave.split('-'); return cap(MESES[+p[1] - 1]) + ' ' + p[0]; }
  function porId(lista, id) { for (var i = 0; i < lista.length; i++) if (lista[i].id === id) return lista[i]; return null; }
  function iniciales(n) { var p = n.trim().split(/\s+/); return ((p[0] || '').charAt(0) + (p.length > 1 ? p[p.length - 1].charAt(0) : '')).toUpperCase(); }
  function normal(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }

  var HOY = iso(hoyD());

  function tipo(id) { return porId(C.tiposEvento, id) || C.tiposEvento[C.tiposEvento.length - 1]; }
  function origen(id) { return porId(C.origenes, id) || C.origenes[0]; }
  function estado(id) { return porId(C.estados, id) || C.estados[0]; }
  function abierto(c) { return estado(c.estado).abierto; }

  function relativo(s) {
    var n = dias(s, HOY);
    if (n <= 0) return 'hoy';
    if (n === 1) return 'ayer';
    if (n < 7) return 'hace ' + n + ' días';
    if (n < 14) return 'hace una semana';
    if (n < 60) return 'hace ' + Math.floor(n / 7) + ' semanas';
    return 'hace ' + Math.floor(n / 30) + ' meses';
  }
  function cuando(n) { return n === 1 ? fechaLarga(sumar(hoyD(), 1)) : fechaLarga(sumar(hoyD(), n)); }

  /* ---------- almacenamiento (si falla, la página sigue igual) ---------- */
  function leer() { try { var t = window.localStorage.getItem(CLAVE); return t ? JSON.parse(t) : null; } catch (e) { return null; } }
  function guardar() { try { window.localStorage.setItem(CLAVE, JSON.stringify(S)); } catch (e) { /* sin almacenamiento: solo en esta sesión */ } }
  function borrar() { try { window.localStorage.removeItem(CLAVE); } catch (e) { } }

  /* ---------- datos de ejemplo, siempre relativos a hoy ---------- */
  function semilla(t) { var h = 2166136261; for (var i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function azar(seed) { var a = seed; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function elegir(r, lista) { return lista[Math.floor(r() * lista.length)]; }
  function pesado(r, lista) { var tot = 0, i; for (i = 0; i < lista.length; i++) tot += lista[i].peso || 1; var x = r() * tot; for (i = 0; i < lista.length; i++) { x -= lista[i].peso || 1; if (x <= 0) return lista[i]; } return lista[lista.length - 1]; }
  function repartir(r, tabla) { var tot = 0, k0; for (k0 in tabla) tot += tabla[k0]; var x = r() * tot; for (var k in tabla) { x -= tabla[k]; if (x <= 0) return k; } return Object.keys(tabla).pop(); }

  function fechaEventoTexto(r, desde) {
    if (r() < .14) return 'Por definir';
    var d = new Date(desde.getFullYear(), desde.getMonth() + 1 + Math.floor(r() * 7), 1);
    var mes = MESES[d.getMonth()];
    var forma = r();
    if (forma < .3) return 'Finales de ' + mes;
    if (forma < .55) return 'Primera quincena de ' + mes;
    if (forma < .75) return cap(mes) + ' ' + d.getFullYear() + ', sin día fijo';
    var sab = new Date(d.getTime()); while (sab.getDay() !== 6) sab.setDate(sab.getDate() + 1);
    sab.setDate(sab.getDate() + 7 * Math.floor(r() * 4));
    if (sab.getMonth() !== d.getMonth()) sab.setDate(sab.getDate() - 7);
    return 'Sábado ' + sab.getDate() + ' de ' + mes;
  }

  function generar() {
    var E = C.ejemplo, r = azar(semilla(C.id + HOY.slice(0, 7))), hoy = hoyD();
    var contactos = [], llamadas = [], n = 0, k;
    for (k = 0; k <= E.mesesAnteriores.length; k++) {
      var ini = new Date(hoy.getFullYear(), hoy.getMonth() - k, 1);
      var finMes = new Date(hoy.getFullYear(), hoy.getMonth() - k + 1, 0).getDate();
      var tope = k === 0 ? hoy.getDate() : finMes;
      var cuantos = k === 0 ? Math.max(6, Math.round(E.ritmoMes * hoy.getDate() / finMes)) : E.mesesAnteriores[k - 1];
      for (var j = 0; j < cuantos; j++) {
        var dia = 1 + Math.floor(r() * tope);
        var f = new Date(ini.getFullYear(), ini.getMonth(), dia);
        var edad = dias(iso(f), HOY);
        var tablaEstado = edad <= 2 ? { nuevo: 55, contestado: 35, cotizado: 10 }
          : edad <= 10 ? { nuevo: 8, contestado: 30, cotizado: 30, seguimiento: 22, confirmado: 4, nosiguio: 6 }
          : edad <= 30 ? { nuevo: 3, contestado: 10, cotizado: 18, seguimiento: 22, confirmado: 12, nosiguio: 38 }
          : { nuevo: 2, cotizado: 6, seguimiento: 8, confirmado: 14, nosiguio: 72 };
        var t = pesado(r, C.tiposEvento), o = pesado(r, C.origenes);
        // en los datos de ejemplo cada tipo y cada origen confirma distinto, para que la analítica tenga qué mostrar
        if (tablaEstado.confirmado && edad > 10) tablaEstado.confirmado *= (t.confirmaEjemplo || 1) * (o.confirmaEjemplo || 1);
        var est = repartir(r, tablaEstado);
        var etapa = { nuevo: 0, contestado: 1, cotizado: 2, seguimiento: 3, confirmado: 4 }[est];
        if (est === 'nosiguio') etapa = repartir(r, { 0: 12, 1: 36, 2: 37, 3: 15 }) * 1;
        var lento = 1 + 0.14 * k, u = r(), resp;
        if (o.id === 'llamada') resp = 0;
        else if (etapa === 0) resp = null;
        else resp = Math.round((u < .6 ? 3 + r() * 47 : u < .86 ? 60 + r() * 240 : u < .96 ? 360 + r() * 840 : 1440 + r() * 600) * lento);
        var ult = est === 'nuevo' ? f : sumar(f, Math.min(edad, Math.floor(r() * Math.min(edad + 1, 15))));
        if (ult > hoy) ult = hoy;
        var nota = r() < .78 ? elegir(r, E.notas[t.id] || E.notas.otro) : '';
        if (o.id === 'referido' && r() < .6) nota = (E.notaReferido + ' ' + nota).trim();
        n++;
        contactos.push({
          id: 'c' + n,
          nombre: elegir(r, E.nombres) + ' ' + elegir(r, E.apellidos),
          telefono: '0000-000-' + ('000' + n).slice(-4),
          tipo: t.id, origen: o.id, estado: est, etapa: etapa, respuestaMin: resp, cotizo: etapa >= 2,
          fechaEvento: fechaEventoTexto(r, f),
          creado: iso(f), ultimo: iso(ult), proximo: null, nota: nota
        });
      }
    }
    // próximos seguimientos: todo lo abierto queda a futuro, salvo un 12 % que se queda sin seguimiento
    contactos.forEach(function (c) {
      if (!estado(c.estado).abierto) return;
      if (r() < .12) return;
      c.proximo = iso(sumar(hoy, 1 + Math.floor(r() * 6)));
    });
    // la mesa de hoy: 5 para hoy y 2 que quedaron de ayer
    var candidatos = contactos.filter(function (c) { return estado(c.estado).abierto && dias(c.creado, HOY) <= 40 && c.proximo; });
    candidatos.sort(function (a, b) { return b.creado < a.creado ? -1 : 1; });
    var elegidos = [], usados = {}, idx = [1, 3, 5, 8, 11, 14, 18];
    idx.forEach(function (i) { var c = candidatos[i] || candidatos[elegidos.length]; if (c && !usados[c.id]) { usados[c.id] = 1; elegidos.push(c); } });
    elegidos.forEach(function (c, i) {
      c.proximo = i < 2 ? iso(sumar(hoy, -1)) : HOY;
      if (dias(c.ultimo, c.proximo) < 1) c.ultimo = iso(sumar(deIso(c.proximo), -(2 + Math.floor(r() * 4))));
      if (dias(c.creado, c.ultimo) < 0) c.creado = c.ultimo;
    });
    // llamadas de ejemplo de los últimos meses
    var desde = new Date(hoy.getFullYear(), hoy.getMonth() - E.mesesAnteriores.length, 1);
    var lid = 0;
    for (var d = new Date(desde.getTime()); d <= hoy; d = sumar(d, 1)) {
      var diaIso = iso(d), cuantas = Math.floor(r() * 4.4);
      var posibles = contactos.filter(function (c) { return c.creado <= diaIso; });
      if (!posibles.length) continue;
      for (var q = 0; q < cuantas; q++) {
        var c2 = posibles[Math.floor(r() * posibles.length)];
        var h = 9 + Math.floor(r() * 10), m = Math.floor(r() * 4) * 15;
        if (diaIso === HOY && h >= new Date().getHours()) continue;
        lid++;
        var dir = r() < .58 ? 'recibida' : 'hecha';
        var res = dir === 'hecha' && r() < .22 ? 'No contestó' : elegir(r, C.resultadosLlamada.slice(0, -1));
        llamadas.push({ id: 'l' + lid, contacto: c2.id, fecha: diaIso, hora: pad(h) + ':' + pad(m), direccion: dir, resultado: res, nota: r() < .55 ? elegir(r, E.notasLlamada) : '' });
      }
    }
    return {
      fecha: HOY, version: 2, contactos: contactos, llamadas: llamadas, hechos: [],
      mensajes: C.mensajesRapidos.map(function (m, i) { return { id: 'm' + (i + 1), titulo: m.titulo, texto: m.texto, ejemplo: !!m.ejemplo }; })
    };
  }

  var guardado = leer();
  var S = guardado && guardado.fecha === HOY && guardado.version === 2 ? guardado : generar();

  /* ---------- WhatsApp ---------- */
  function saludo() { var h = new Date().getHours(); return h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches'; }
  function primerNombre(n) { return n.trim().split(/\s+/)[0]; }
  function rellenar(texto, c) {
    return texto.replace(/\{saludo\}/g, saludo()).replace(/\{negocio\}/g, C.negocio)
      .replace(/\{nombre\}/g, c ? primerNombre(c.nombre) : '').replace(/\{evento\}/g, c ? tipo(c.tipo).enMensaje : 'evento');
  }
  function numeroWa(c) {
    if (C.whatsappEjemplo) return C.whatsappEjemplo;
    var d = String(c && c.telefono || '').replace(/\D/g, '');
    if (d.charAt(0) === '0') d = '58' + d.slice(1);
    return d;
  }
  function enlaceWa(texto, c) { return 'https://wa.me/' + numeroWa(c) + '?text=' + encodeURIComponent(texto); }
  function mensajeSeguimiento(c) { return rellenar(C.mensajesSeguimiento[c.estado] || C.mensajesSeguimiento.seguimiento, c); }

  /* ---------- último contacto (dato simple, sin etiquetas) ---------- */
  function ultimoTexto(c) {
    return '<p class="ultimo"><svg class="ico" aria-hidden="true"><use href="#i-reloj"/></svg>Último contacto: ' + relativo(c.ultimo) + '</p>';
  }
  function chipEstado(id) { return '<span class="estado" style="--c:' + COLOR_ESTADO[id] + '">' + esc(estado(id).nombre) + '</span>'; }
  function lineaEvento(c) { return '<b>' + esc(tipo(c.tipo).nombre) + '</b> · ' + esc(c.fechaEvento || 'Fecha por definir'); }

  /* ---------- aviso flotante con deshacer ---------- */
  var avisoT = null, deshacerFn = null;
  function avisar(texto, deshacer) {
    var a = $('#aviso'); $('#aviso-texto').textContent = texto;
    deshacerFn = deshacer || null;
    $('#aviso-deshacer').hidden = !deshacer;
    a.classList.add('visible');
    clearTimeout(avisoT);
    avisoT = setTimeout(function () { a.classList.remove('visible'); deshacerFn = null; }, deshacer ? 5200 : 2600);
  }
  function copiaDe(o) { return JSON.parse(JSON.stringify(o)); }
  function conDeshacer(texto, cambio) {
    var antes = copiaDe(S);
    cambio(); guardar(); pintarTodo();
    avisar(texto, function () { S = antes; guardar(); pintarTodo(); avisar('Listo, se deshizo.'); });
  }

  /* ---------- HOY y la mesa del día ---------- */
  function deHoy() {
    return S.contactos.filter(function (c) { return c.proximo && c.proximo <= HOY && abierto(c) || (c.proximo && c.proximo <= HOY && c.estado === 'confirmado'); })
      .sort(function (a, b) { return a.proximo === b.proximo ? (a.nombre < b.nombre ? -1 : 1) : (a.proximo < b.proximo ? -1 : 1); });
  }
  function hechosHoy() { return S.hechos.map(function (h) { return { h: h, c: porId(S.contactos, h.id) }; }).filter(function (x) { return x.c; }); }

  function pintarMesa() {
    var pend = deHoy(), hechos = hechosHoy();
    var puestos = pend.map(function (c) { return { c: c, servido: false, tarde: c.proximo < HOY }; })
      .concat(hechos.map(function (x) { return { c: x.c, servido: true, tarde: false }; }));
    puestos.sort(function (a, b) { return a.c.id < b.c.id ? -1 : 1; });
    puestos = puestos.slice(0, 10);
    var total = puestos.length, listos = puestos.filter(function (p) { return p.servido; }).length;
    var cont = $('#mesa');
    cont.classList.toggle('mesa-llena', total > 8);
    var cab = '<div class="mesa-cabeza"><h2>La mesa del día</h2><p>' + (total ? 'Un puesto por persona' : '') + '</p></div>';
    var svg = cont.querySelector('svg');
    if (!svg) {
      cont.innerHTML = cab + '<svg class="mesa-svg" viewBox="-170 -170 340 340" role="group" aria-label="Seguimientos de hoy"></svg><div class="mesa-pie"></div>';
      svg = cont.querySelector('svg');
      var petalos = '';
      for (var pe = 0; pe < 8; pe++) petalos += '<ellipse class="centro-petalo" cx="0" cy="-47" rx="4.2" ry="8" transform="rotate(' + (pe * 45 + 22.5) + ')"/>';
      svg.innerHTML =
        '<defs><radialGradient id="mantel-luz" cx="50%" cy="42%" r="60%"><stop offset="0" stop-color="var(--acento)" stop-opacity=".16"/><stop offset="1" stop-color="var(--acento)" stop-opacity="0"/></radialGradient></defs>' +
        '<circle class="mesa-encaje" r="108"/>' +
        '<circle class="mesa-mantel" r="102"/>' +
        '<circle r="102" fill="url(#mantel-luz)"/>' +
        '<circle class="mesa-greca" r="95"/>' +
        '<circle class="mesa-anillo" r="114" transform="rotate(-90)"/>' +
        '<g class="centro">' + petalos + '<circle class="centro-flor" r="38"/>' +
        '<text class="centro-cuenta" y="-9"></text><text class="centro-etiqueta" y="19"></text></g>' +
        '<g class="puestos"></g>';
      var anillo = svg.querySelector('.mesa-anillo'), largo = (2 * Math.PI * 114).toFixed(1);
      anillo.style.strokeDasharray = largo; anillo.style.setProperty('--largo', largo);
    } else {
      cont.querySelector('.mesa-cabeza p').textContent = total ? 'Un puesto por persona' : '';
    }
    svg.querySelector('.centro-cuenta').textContent = total ? (listos + ' de ' + total) : '0';
    svg.querySelector('.centro-etiqueta').textContent = !total ? 'Sin pendientes' : listos === total ? 'Mesa completa' : 'hechos hoy';
    var completa = total > 0 && listos === total;
    var estaba = cont.classList.contains('mesa-completa');
    cont.classList.toggle('mesa-completa', completa);
    if (completa && !estaba && !REDUCIDO) { var an = svg.querySelector('.mesa-anillo'); an.style.animation = 'none'; void an.getBoundingClientRect(); an.style.animation = ''; }

    var g = svg.querySelector('.puestos');
    var existentes = {};
    $$('.puesto', g).forEach(function (el) { existentes[el.getAttribute('data-id')] = el; });
    var vivos = {};
    puestos.forEach(function (p, i) {
      var ang = (i / Math.max(total, 1)) * 360 - 90;
      var el = existentes[p.c.id];
      if (!el) {
        el = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        el.setAttribute('class', 'puesto');
        el.setAttribute('data-id', p.c.id);
        el.setAttribute('tabindex', '0');
        el.setAttribute('role', 'button');
        el.innerHTML =
          '<g class="giro"><rect class="silla" x="115" y="-16" width="21" height="32" rx="6"/><rect class="silla-respaldo" x="139" y="-18" width="5" height="36" rx="2.5"/>' +
          '<line class="cubierto" x1="62" y1="-25" x2="86" y2="-25"/><path class="cubierto" d="M62 25h17m0-3v6"/>' +
          '<circle class="plato" cx="74" cy="0" r="17"/><circle class="plato-borde" cx="74" cy="0" r="17"/><circle class="plato-servido" cx="74" cy="0" r="12.5"/></g>' +
          '<text class="iniciales"></text>';
        if (!REDUCIDO) { el.style.opacity = '0'; }
        g.appendChild(el);
        el.style.transform = 'rotate(' + ang + 'deg)';
        if (!REDUCIDO) requestAnimationFrame(function () { el.style.opacity = ''; });
      }
      el.style.transform = 'rotate(' + ang + 'deg)';
      var tx = el.querySelector('.iniciales');
      tx.textContent = iniciales(p.c.nombre);
      // las iniciales quedan derechas: se ubican sobre el plato y se contrarrota
      tx.setAttribute('transform', 'translate(74 0) rotate(' + (-ang) + ')');
      el.classList.toggle('servido', p.servido);
      el.classList.toggle('atrasado', p.tarde);
      el.setAttribute('aria-label', p.c.nombre + ', ' + tipo(p.c.tipo).nombre + (p.servido ? ', hecho' : p.tarde ? ', pendiente desde ayer' : ', pendiente'));
      vivos[p.c.id] = 1;
    });
    Object.keys(existentes).forEach(function (id) {
      if (vivos[id]) return;
      var el = existentes[id];
      if (REDUCIDO) { el.remove(); return; }
      el.classList.add('saliendo'); setTimeout(function () { el.remove(); }, 380);
    });
    var pie = cont.querySelector('.mesa-pie');
    pie.innerHTML = total
      ? '<span><i></i>Por atender</span><span><i class="lleno"></i>Hecho</span>' + (puestos.some(function (p) { return p.tarde; }) ? '<span><i class="tarde"></i>Quedó de ayer</span>' : '')
      : '<p class="mesa-vacia">No le queda nadie por escribir hoy.</p>';
  }

  function tarjetaHoy(c) {
    var tarde = c.proximo < HOY;
    return '<article class="tarjeta" data-id="' + c.id + '"">' +
      '<div class="t-cabeza"><h3 class="t-nombre"><button type="button" data-ficha="' + c.id + '">' + esc(c.nombre) + '</button></h3>' + chipEstado(c.estado) + '</div>' +
      '<p class="t-linea">' + lineaEvento(c) + '</p>' +
      '<p class="t-toca"><span>' + esc(estado(c.estado).toca) + (tarde ? ' <span class="t-tarde">· quedó de ayer</span>' : '') + '</span></p>' +
      ultimoTexto(c) +
      '<div class="t-acciones">' +
      '<a class="boton boton-principal" href="' + esc(enlaceWa(mensajeSeguimiento(c), c)) + '" target="_blank" rel="noopener" data-wa="' + c.id + '"><svg class="ico" aria-hidden="true"><use href="#i-wa"/></svg>WhatsApp</a>' +
      '<button class="boton boton-suave" type="button" data-hecho="' + c.id + '"><svg class="ico" aria-hidden="true"><use href="#i-hecho"/></svg>Hecho</button>' +
      '<button class="boton boton-suave" type="button" data-posponer="' + c.id + '"><svg class="ico" aria-hidden="true"><use href="#i-reloj"/></svg>Posponer</button>' +
      '</div></article>';
  }

  function pintarHoy() {
    var d = hoyD();
    $('[data-fecha-hoy]').textContent = fechaLarga(d);
    var pend = deHoy();
    $('#lista-hoy').innerHTML = pend.length ? pend.map(tarjetaHoy).join('')
      : '<div class="vacio"><strong>Todo al día</strong>No le queda nadie por escribir o llamar hoy. En Contactos puede ordenar por quién lleva más tiempo sin hablar.</div>';
    var h = hechosHoy();
    $('[data-cuenta="hechos"]').textContent = h.length;
    $('#hechos-hoy').hidden = !h.length;
    $('#lista-hechos').innerHTML = h.map(function (x) {
      return '<div class="hecho-fila"><svg class="ico" aria-hidden="true"><use href="#i-hecho"/></svg><p>' + esc(x.c.nombre) +
        '<small>' + (x.h.proximo ? 'Próximo seguimiento: ' + fechaLarga(deIso(x.h.proximo)) : 'Sin próximo seguimiento') + '</small></p>' +
        '<button class="boton boton-texto" type="button" data-deshacer-hecho="' + x.c.id + '">Deshacer</button></div>';
    }).join('');
    $('[data-cuenta="hoy"]').textContent = pend.length || '';
    pintarMesa();
  }

  function marcarHecho(id) {
    var c = porId(S.contactos, id); if (!c) return;
    var antes = copiaDe(S);
    var tarjeta = $('#lista-hoy [data-id="' + id + '"]');
    var aplicar = function () {
      if (c.estado === 'nuevo') tocarEtapa(c, 'contestado');
      var prox = abierto(c) ? iso(sumar(hoyD(), C.diasEntreSeguimientos || 3)) : null;
      S.hechos.push({ id: id, previo: c.proximo, previoUltimo: c.ultimo, proximo: prox });
      c.ultimo = HOY; c.proximo = prox;
      guardar(); pintarTodo();
      avisar(prox ? 'Hecho. Le toca de nuevo el ' + fechaLarga(deIso(prox)) + '.' : 'Hecho.', function () { S = antes; guardar(); pintarTodo(); avisar('Listo, se deshizo.'); });
    };
    if (tarjeta && !REDUCIDO) { tarjeta.classList.add('sale'); setTimeout(aplicar, 280); } else aplicar();
  }
  // al pasar de etapa se anota hasta dónde llegó y, si era la primera respuesta, cuánto tardó
  function tocarEtapa(c, est) {
    var idx = { nuevo: 0, contestado: 1, cotizado: 2, seguimiento: 3, confirmado: 4 }[est];
    if (idx != null && (c.etapa == null || idx > c.etapa)) c.etapa = idx;
    if (est !== 'nuevo' && c.respuestaMin == null) c.respuestaMin = c.origen === 'llamada' ? 0 : Math.max(1, Math.round((Date.now() - deIso(c.creado).getTime()) / 60000));
    if (c.etapa >= 2) c.cotizo = true;
  }
  function deshacerHecho(id) {
    var i = S.hechos.map(function (h) { return h.id; }).indexOf(id); if (i < 0) return;
    var h = S.hechos[i], c = porId(S.contactos, id);
    if (c) { c.proximo = h.previo; c.ultimo = h.previoUltimo; }
    S.hechos.splice(i, 1); guardar(); pintarTodo(); avisar('Volvió a la lista de hoy.');
  }

  var posponerId = null;
  function abrirPosponer(id) {
    var c = porId(S.contactos, id); if (!c) return;
    posponerId = id;
    $('#hp-quien').textContent = '¿Cuándo le toca de nuevo a ' + c.nombre + '?';
    $$('[data-cuando]').forEach(function (s) { s.textContent = cap(cuando(+s.getAttribute('data-cuando'))); });
    abrir('hoja-posponer');
  }
  function posponer(n) {
    var c = porId(S.contactos, posponerId); if (!c) return;
    cerrar('hoja-posponer');
    var tarjeta = $('#lista-hoy [data-id="' + c.id + '"]');
    var hacer = function () { conDeshacer('Pasó para el ' + fechaLarga(sumar(hoyD(), n)) + '.', function () { c.proximo = iso(sumar(hoyD(), n)); }); };
    if (tarjeta && !REDUCIDO) { tarjeta.classList.add('sale'); setTimeout(hacer, 280); } else hacer();
  }

  /* ---------- CONTACTOS ---------- */
  var filtro = { estado: 'todos', tipo: 'todos', q: '', orden: 'recientes', mes: null, sin: false, sinResp: false, ver: 24 };
  function sinSeguimiento(c) { return abierto(c) && (!c.proximo || dias(c.proximo, HOY) > 3); }
  function filtrados() {
    var q = normal(filtro.q);
    var l = S.contactos.filter(function (c) {
      if (filtro.estado !== 'todos' && c.estado !== filtro.estado) return false;
      if (filtro.tipo !== 'todos' && c.tipo !== filtro.tipo) return false;
      if (filtro.mes && mesClave(c.creado) !== filtro.mes) return false;
      if (filtro.sin && !sinSeguimiento(c)) return false;
      if (filtro.sinResp && !sinRespuesta(c)) return false;
      if (q && normal(c.nombre + ' ' + c.telefono + ' ' + c.nota + ' ' + c.fechaEvento).indexOf(q) < 0) return false;
      return true;
    });
    l.sort(function (a, b) {
      if (filtro.orden === 'nombre') return a.nombre.localeCompare(b.nombre, 'es');
      if (filtro.orden === 'antiguos') return a.ultimo < b.ultimo ? -1 : a.ultimo > b.ultimo ? 1 : 0;
      return a.creado > b.creado ? -1 : a.creado < b.creado ? 1 : (a.id < b.id ? 1 : -1);
    });
    return l;
  }
  function pintarFiltros() {
    var base = S.contactos.filter(function (c) { return (!filtro.mes || mesClave(c.creado) === filtro.mes) && (!filtro.sin || sinSeguimiento(c)) && (!filtro.sinResp || sinRespuesta(c)); });
    var cuenta = function (campo, v) { return base.filter(function (c) { return c[campo] === v; }).length; };
    $('#filtro-estado').innerHTML = '<button type="button" class="filtro" data-f-estado="todos" aria-pressed="' + (filtro.estado === 'todos') + '">Todos <small>' + base.length + '</small></button>' +
      C.estados.map(function (e) { return '<button type="button" class="filtro" data-f-estado="' + e.id + '" aria-pressed="' + (filtro.estado === e.id) + '">' + esc(e.nombre) + ' <small>' + cuenta('estado', e.id) + '</small></button>'; }).join('');
    $('#filtro-tipo').innerHTML = '<button type="button" class="filtro" data-f-tipo="todos" aria-pressed="' + (filtro.tipo === 'todos') + '">Todo evento</button>' +
      C.tiposEvento.map(function (t) { return '<button type="button" class="filtro" data-f-tipo="' + t.id + '" aria-pressed="' + (filtro.tipo === t.id) + '">' + esc(t.nombre) + '</button>'; }).join('');
  }
  function filaContacto(c) {
    return '<button type="button" class="fila" data-ficha="' + c.id + '"">' +
      '<span class="fila-cuerpo"><span class="t-nombre" style="display:block">' + esc(c.nombre) + '</span>' +
      '<span class="t-linea" style="display:block">' + lineaEvento(c) + '</span>' + ultimoTexto(c) + '</span>' +
      '<span class="fila-der">' + chipEstado(c.estado) + '<small style="color:var(--texto-2);font-size:12.5px">' + esc(origen(c.origen).nombre) + '</small></span></button>';
  }
  function pintarContactos() {
    pintarFiltros();
    var l = filtrados();
    var extra = [];
    if (filtro.mes) extra.push('de ' + nombreMes(filtro.mes).toLowerCase());
    if (filtro.sin) extra.push('sin seguimiento');
    if (filtro.sinResp) extra.push('sin respuesta');
    $('#conteo-contactos').innerHTML = '<b>' + l.length + '</b> ' + (l.length === 1 ? 'contacto' : 'contactos') + (extra.length ? ' ' + esc(extra.join(', ')) + ' · <button type="button" class="enlace" data-quitar-extra>Quitar</button>' : '');
    $('#lista-contactos').innerHTML = l.length ? l.slice(0, filtro.ver).map(filaContacto).join('')
      : '<div class="vacio"><strong>Sin resultados</strong>Pruebe con otro nombre o quite algún filtro.</div>';
    $('#ver-mas').hidden = l.length <= filtro.ver;
    $('#ver-mas').textContent = 'Ver más contactos (' + (l.length - filtro.ver) + ')';
  }

  /* ---------- Ficha ---------- */
  var fichaId = null;
  function pintarFicha(id) {
    var c = porId(S.contactos, id); if (!c) return;
    fichaId = id;
    var llam = S.llamadas.filter(function (l) { return l.contacto === id; }).sort(function (a, b) { return (b.fecha + b.hora) < (a.fecha + a.hora) ? -1 : 1; }).slice(0, 4);
    var proxOpc = [{ v: 0, t: 'Hoy' }, { v: 1, t: 'Mañana' }, { v: 3, t: 'En 3 días' }, { v: 7, t: 'En una semana' }, { v: -1, t: 'Ninguno' }];
    var proxActual = c.proximo ? dias(HOY, c.proximo) : -1;
    $('#ficha').innerHTML =
      '<div class="hoja-cabeza"><h2 id="hf-nombre">' + esc(c.nombre) + '</h2><button class="cerrar" type="button" data-cerrar aria-label="Cerrar"><svg class="ico" aria-hidden="true"><use href="#i-cerrar"/></svg></button></div>' +
      '<p class="ficha-telefono"><b>' + esc(c.telefono) + '</b><span>· teléfono de ejemplo</span></p>' +
      ultimoTexto(c) +
      '<dl class="ficha-datos">' +
      '<div><dt>Tipo de evento</dt><dd>' + esc(tipo(c.tipo).nombre) + '</dd></div>' +
      '<div><dt>Fecha tentativa</dt><dd>' + esc(c.fechaEvento || 'Por definir') + '</dd></div>' +
      '<div><dt>Llegó por</dt><dd>' + esc(origen(c.origen).nombre) + '</dd></div>' +
      '<div><dt>Escribió por primera vez</dt><dd>' + fechaCorta(c.creado) + '</dd></div>' +
      '</dl>' +
      '<div class="ficha-acciones">' +
      '<a class="boton boton-principal" href="' + esc(enlaceWa(mensajeSeguimiento(c), c)) + '" target="_blank" rel="noopener"><svg class="ico" aria-hidden="true"><use href="#i-wa"/></svg>Escribir por WhatsApp</a>' +
      '<button class="boton boton-suave" type="button" data-llamada-de="' + c.id + '"><svg class="ico" aria-hidden="true"><use href="#i-llamadas"/></svg>Anotar llamada</button>' +
      '<button class="boton boton-suave" type="button" data-editar="' + c.id + '"><svg class="ico" aria-hidden="true"><use href="#i-editar"/></svg>Editar datos</button>' +
      '</div>' +
      '<fieldset class="campo"><legend>Estado</legend><div class="opciones">' + C.estados.map(function (e) { return '<button type="button" class="opcion" data-f-cambiar-estado="' + e.id + '" aria-pressed="' + (c.estado === e.id) + '">' + esc(e.nombre) + '</button>'; }).join('') + '</div></fieldset>' +
      '<fieldset class="campo"><legend>Próximo seguimiento' + (c.proximo ? ': ' + fechaLarga(deIso(c.proximo)) : '') + '</legend><div class="opciones">' + proxOpc.map(function (o) { return '<button type="button" class="opcion" data-f-proximo="' + o.v + '" aria-pressed="' + (proxActual === o.v || (o.v === -1 && !c.proximo)) + '">' + o.t + '</button>'; }).join('') + '</div></fieldset>' +
      '<label class="campo"><span>Notas</span><textarea id="ficha-nota" rows="3" placeholder="Lo que conviene recordar de esta persona">' + esc(c.nota) + '</textarea></label>' +
      '<p class="guardado" id="ficha-guardado" aria-live="polite"></p>' +
      '<label class="campo"><span>Enviar un mensaje rápido</span><select id="ficha-rapido"><option value="">Elegir mensaje…</option>' + S.mensajes.map(function (m) { return '<option value="' + m.id + '">' + esc(m.titulo) + '</option>'; }).join('') + '</select></label>' +
      (llam.length ? '<div class="campo"><span>Últimas llamadas</span><ul class="historial">' + llam.map(function (l) { return '<li><b>' + fechaCorta(l.fecha) + '</b>' + (l.direccion === 'recibida' ? 'Recibida' : 'Hecha') + ' · ' + esc(l.resultado) + '</li>'; }).join('') + '</ul></div>' : '');
  }
  function abrirFicha(id) { pintarFicha(id); abrir('hoja-ficha'); }
  function marcaGuardado() { var g = $('#ficha-guardado'); if (g) { g.textContent = 'Cambios guardados'; clearTimeout(marcaGuardado.t); marcaGuardado.t = setTimeout(function () { g.textContent = ''; }, 1800); } }

  /* ---------- Formulario de contacto + cronómetro de carga (novedad) ---------- */
  var formModo = { editar: null };
  var crono = { inicio: 0, t: null };
  function cronoIniciar() {
    var el = $('#hc-crono'); if (!el) return;
    crono.inicio = Date.now(); el.hidden = false; el.classList.remove('largo');
    var pintar = function () {
      var s = Math.floor((Date.now() - crono.inicio) / 1000);
      $('#hc-crono-s').textContent = s;
      el.classList.toggle('largo', s >= 15);
      el.style.setProperty('--p', Math.min(1, s / 15));
    };
    pintar(); clearInterval(crono.t); crono.t = setInterval(pintar, 250);
  }
  function cronoParar() { clearInterval(crono.t); crono.t = null; return Math.max(1, Math.round((Date.now() - crono.inicio) / 1000)); }
  function opciones(cont, lista, sel) {
    cont.innerHTML = lista.map(function (o) { return '<button type="button" class="opcion" data-v="' + esc(o.v) + '" aria-pressed="' + (o.v === sel) + '">' + esc(o.t) + '</button>'; }).join('');
  }
  function valorGrupo(form, g) { var b = form.querySelector('[data-grupo="' + g + '"] [aria-pressed="true"]'); return b ? b.getAttribute('data-v') : null; }
  function abrirFormContacto(id) {
    var f = $('#form-contacto'), c = id ? porId(S.contactos, id) : null;
    formModo.editar = c ? id : null;
    f.reset();
    $('#hc-titulo').textContent = c ? 'Editar contacto' : 'Nuevo contacto';
    $('#hc-guardar').textContent = c ? 'Guardar cambios' : 'Guardar contacto';
    $('#hc-nota').hidden = !!c;
    $('#hc-error').textContent = '';
    $$('[aria-invalid]', f).forEach(function (i) { i.removeAttribute('aria-invalid'); });
    opciones(f.querySelector('[data-grupo="tipo"]'), C.tiposEvento.map(function (t) { return { v: t.id, t: t.nombre }; }), c ? c.tipo : null);
    opciones(f.querySelector('[data-grupo="origen"]'), C.origenes.map(function (o) { return { v: o.id, t: o.nombre }; }), c ? c.origen : C.origenes[0].id);
    opciones(f.querySelector('[data-grupo="proximo"]'), [{ v: '0', t: 'Hoy' }, { v: '1', t: 'Mañana' }, { v: '3', t: 'En 3 días' }], '1');
    f.querySelector('[data-solo-nuevo]').hidden = !!c;
    if (c) { f.nombre.value = c.nombre; f.telefono.value = c.telefono; f.fechaEvento.value = c.fechaEvento === 'Por definir' ? '' : c.fechaEvento; f.nota.value = c.nota; }
    if ($('#hoja-ficha').open) cerrar('hoja-ficha');
    abrir('hoja-contacto');
    if (c) { $('#hc-crono').hidden = true; clearInterval(crono.t); } else cronoIniciar();
    if (!c && window.matchMedia('(pointer:fine)').matches) setTimeout(function () { f.nombre.focus(); }, 60);
  }
  function guardarContacto(e) {
    e.preventDefault();
    var f = $('#form-contacto'), err = [];
    var nombre = f.nombre.value.trim(), tel = f.telefono.value.trim(), t = valorGrupo(f, 'tipo');
    f.nombre.toggleAttribute('aria-invalid', !nombre); f.telefono.toggleAttribute('aria-invalid', !tel);
    if (!nombre) err.push('el nombre'); if (!tel) err.push('el teléfono'); if (!t) err.push('el tipo de evento');
    if (err.length) { $('#hc-error').textContent = 'Falta ' + err.join(', ').replace(/, ([^,]*)$/, ' y $1') + '.'; return; }
    var datos = { nombre: nombre, telefono: tel, tipo: t, origen: valorGrupo(f, 'origen') || C.origenes[0].id, fechaEvento: f.fechaEvento.value.trim() || 'Por definir', nota: f.nota.value.trim() };
    if (formModo.editar) {
      var c = porId(S.contactos, formModo.editar);
      Object.keys(datos).forEach(function (k) { c[k] = datos[k]; });
      guardar(); cerrar('hoja-contacto'); pintarTodo(); avisar('Datos actualizados.');
      return;
    }
    var prox = +(valorGrupo(f, 'proximo') || 1);
    var nuevo = Object.assign({ id: 'n' + Date.now().toString(36), estado: 'nuevo', etapa: 0, respuestaMin: null, cotizo: false, creado: HOY, ultimo: HOY, proximo: iso(sumar(hoyD(), prox)) }, datos);
    var seg = cronoParar();
    cerrar('hoja-contacto');
    conDeshacer(primerNombre(nombre) + ' ya está en sus contactos. Lo guardó en ' + seg + (seg === 1 ? ' segundo.' : ' segundos.') + (prox === 0 ? ' También está en la mesa de hoy.' : ''), function () { S.contactos.unshift(nuevo); });
  }

  /* ---------- LLAMADAS ---------- */
  var filtroLlamadas = 'todas', diasLlamadas = 7;
  function pintarLlamadas() {
    var l = S.llamadas.filter(function (x) { return filtroLlamadas === 'todas' || x.direccion === filtroLlamadas; })
      .sort(function (a, b) { return (b.fecha + b.hora) < (a.fecha + a.hora) ? -1 : (b.fecha + b.hora) > (a.fecha + a.hora) ? 1 : 0; });
    var semana = S.llamadas.filter(function (x) { return dias(x.fecha, HOY) < 7; });
    var rec = semana.filter(function (x) { return x.direccion === 'recibida'; }).length;
    $('#semana-llamadas').innerHTML = 'Últimos 7 días: <b>' + rec + '</b> recibidas y <b>' + (semana.length - rec) + '</b> hechas.';
    var grupos = [], porDia = {};
    l.forEach(function (x) { if (!porDia[x.fecha]) { porDia[x.fecha] = []; grupos.push(x.fecha); } porDia[x.fecha].push(x); });
    var visibles = grupos.filter(function (f) { return dias(f, HOY) < diasLlamadas; });
    if (!visibles.length && grupos.length) visibles = grupos.slice(0, 3);
    $('#lista-llamadas').innerHTML = visibles.map(function (f) {
      var n = dias(f, HOY), titulo = n === 0 ? 'Hoy' : n === 1 ? 'Ayer' : cap(fechaLarga(deIso(f)));
      return '<h2 class="dia">' + titulo + '<small>' + porDia[f].length + (porDia[f].length === 1 ? ' llamada' : ' llamadas') + '</small></h2>' + porDia[f].map(function (x) {
        var c = porId(S.contactos, x.contacto);
        var h = +x.hora.slice(0, 2), hora = (h % 12 || 12) + ':' + x.hora.slice(3) + (h < 12 ? ' a. m.' : ' p. m.');
        return '<div class="llamada"><span class="llamada-ico ' + x.direccion + '" title="' + (x.direccion === 'recibida' ? 'Recibida' : 'Hecha') + '"><svg class="ico" aria-hidden="true"><use href="#i-' + (x.direccion === 'recibida' ? 'entra' : 'sale') + '"/></svg></span>' +
          '<div class="llamada-cuerpo">' + (c ? '<button type="button" data-ficha="' + c.id + '">' + esc(c.nombre) + '</button>' : '<b>Contacto</b>') +
          '<p><span class="oculto">' + (x.direccion === 'recibida' ? 'Recibida. ' : 'Hecha. ') + '</span><span class="resultado">' + esc(x.resultado) + '</span>' + (x.nota ? ' · ' + esc(x.nota) : '') + '</p></div>' +
          '<time datetime="' + x.fecha + 'T' + x.hora + '">' + hora + '</time></div>';
      }).join('');
    }).join('') || '<div class="vacio"><strong>Sin llamadas</strong>Cuando anote una llamada, aparece aquí.</div>';
    $('#ver-mas-llamadas').hidden = visibles.length >= grupos.length;
    $$('#filtro-llamadas button').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-tipo') === filtroLlamadas); });
  }
  function abrirFormLlamada(id) {
    var f = $('#form-llamada'), c = id ? porId(S.contactos, id) : null;
    f.reset(); $('#hl-error').textContent = ''; $('#hl-nuevo').hidden = true;
    $('#lista-nombres').innerHTML = S.contactos.slice(0, 400).map(function (x) { return '<option value="' + esc(x.nombre) + '">'; }).join('');
    opciones(f.querySelector('[data-grupo="direccion"]'), [{ v: 'recibida', t: 'Recibida' }, { v: 'hecha', t: 'Hecha por mí' }], 'recibida');
    opciones(f.querySelector('[data-grupo="resultado"]'), C.resultadosLlamada.map(function (r) { return { v: r, t: r }; }), C.resultadosLlamada[0]);
    if (c) f.quien.value = c.nombre;
    if ($('#hoja-ficha').open) cerrar('hoja-ficha');
    abrir('hoja-llamada');
  }
  function buscarPorNombre(n) { var k = normal(n.trim()); for (var i = 0; i < S.contactos.length; i++) if (normal(S.contactos[i].nombre) === k) return S.contactos[i]; return null; }
  function guardarLlamada(e) {
    e.preventDefault();
    var f = $('#form-llamada'), quien = f.quien.value.trim();
    if (!quien) { $('#hl-error').textContent = 'Escriba con quién habló.'; f.quien.setAttribute('aria-invalid', 'true'); return; }
    var c = buscarPorNombre(quien), ahora = new Date();
    var res = valorGrupo(f, 'resultado') || C.resultadosLlamada[0];
    cerrar('hoja-llamada');
    conDeshacer('Llamada anotada' + (c ? '.' : ' y contacto nuevo creado.'), function () {
      if (!c) { c = { id: 'n' + Date.now().toString(36), nombre: quien, telefono: 'Por anotar', tipo: C.tiposEvento[C.tiposEvento.length - 1].id, origen: 'llamada', estado: 'nuevo', etapa: 1, respuestaMin: 0, cotizo: false, fechaEvento: 'Por definir', creado: HOY, ultimo: HOY, proximo: iso(sumar(hoyD(), 1)), nota: '' }; S.contactos.unshift(c); }
      if (res !== 'No contestó') c.ultimo = HOY;
      if (res === 'Confirmó su evento') { c.estado = 'confirmado'; c.cotizo = true; c.etapa = 4; }
      S.llamadas.push({ id: 'l' + Date.now().toString(36), contacto: c.id, fecha: HOY, hora: pad(ahora.getHours()) + ':' + pad(ahora.getMinutes()), direccion: valorGrupo(f, 'direccion') || 'recibida', resultado: res, nota: f.nota.value.trim() });
    });
    filtroLlamadas = 'todas';
  }

  /* ---------- ANALÍTICA DE CONTACTOS ---------- */
  var mesVista = null;
  function mesesDisponibles() { var m = {}; S.contactos.forEach(function (c) { m[mesClave(c.creado)] = 1; }); return Object.keys(m).sort(); }
  function delMes(clave) { return S.contactos.filter(function (c) { return mesClave(c.creado) === clave; }); }
  function fmtMin(m) {
    if (m == null || isNaN(m)) return 'Sin datos';
    m = Math.round(m);
    if (m < 60) return m + ' min';
    if (m < 1440) { var h = Math.floor(m / 60), r = m % 60; return h + ' h' + (r ? ' ' + r + ' min' : ''); }
    var d = Math.round(m / 1440); return d + (d === 1 ? ' día' : ' días');
  }
  function sinRespuesta(c) { return c.respuestaMin == null && c.estado === 'nuevo' && dias(c.creado, HOY) > 3; }
  function respuestas(lista) { return lista.filter(function (c) { return c.origen !== 'llamada' && c.respuestaMin != null; }).map(function (c) { return c.respuestaMin; }); }
  function promedio(a) { if (!a.length) return null; var s = 0; a.forEach(function (x) { s += x; }); return s / a.length; }
  function porc(a, b) { return b ? Math.round(a * 100 / b) : 0; }
  function grupos(lista, campo, catalogo) {
    return catalogo.map(function (g) {
      var del = lista.filter(function (c) { return c[campo] === g.id; });
      var conf = del.filter(function (c) { return c.estado === 'confirmado'; }).length;
      return { g: g, n: del.length, conf: conf, tasa: del.length ? conf / del.length : 0, pocos: del.length < 10 };
    });
  }
  function masContactos(gs) { var o = gs.slice().sort(function (a, b) { return b.n - a.n; }); return o[0] && o[0].n ? o[0] : null; }
  function confirmaMas(gs) { var o = gs.filter(function (x) { return !x.pocos && x.conf > 0; }).sort(function (a, b) { return b.tasa - a.tasa || b.n - a.n; }); return o[0] || null; }
  function lista(nombres) { return nombres.length > 1 ? nombres.slice(0, -1).join(', ') + ' y ' + nombres[nombres.length - 1] : nombres[0]; }

  /* La lectura sale de reglas fijas: nunca de IA ni de predicciones */
  function lectura(total, tipos, origenes) {
    if (total < 10) return ['Este mes hay menos de 10 contactos: con tan pocos todavía no se saca ninguna conclusión.'];
    var f = [], pct = function (x) { return Math.round(x * 100); };
    var confTotal = 0; tipos.forEach(function (x) { confTotal += x.conf; });
    var comparar = confTotal >= 5;
    var topT = masContactos(tipos), mejT = comparar ? confirmaMas(tipos) : null;
    if (topT && !topT.pocos) {
      var s = cap(topT.g.plural) + ' son el ' + porc(topT.n, total) + ' % de sus contactos';
      if (mejT && mejT.g.id !== topT.g.id && mejT.tasa - topT.tasa >= .05) s += ', pero ' + mejT.g.plural + ' confirman más (' + pct(mejT.tasa) + ' % contra ' + pct(topT.tasa) + ' %).';
      else if (mejT && mejT.g.id !== topT.g.id) s += ', y confirman parecido a ' + mejT.g.plural + ' (' + pct(topT.tasa) + ' % y ' + pct(mejT.tasa) + ' %).';
      else if (comparar && topT.conf > 0) s += ' y también son los que más confirman (' + pct(topT.tasa) + ' %).';
      else s += '.';
      f.push(s);
    }
    var topO = masContactos(origenes), mejO = comparar ? confirmaMas(origenes) : null;
    if (topO && !topO.pocos) {
      var o = 'Le llegan más personas ' + topO.g.por + ' (' + porc(topO.n, total) + ' %)';
      if (mejO && mejO.g.id !== topO.g.id && mejO.tasa - topO.tasa >= .05) o += ', pero las que llegan ' + mejO.g.por + ' confirman más (' + pct(mejO.tasa) + ' % contra ' + pct(topO.tasa) + ' %).';
      else if (mejO && mejO.g.id !== topO.g.id) o += ', y confirman parecido a las que llegan ' + mejO.g.por + ' (' + pct(topO.tasa) + ' % y ' + pct(mejO.tasa) + ' %).';
      else if (comparar && topO.conf > 0) o += ', y ese origen también es el que más confirma (' + pct(topO.tasa) + ' %).';
      else o += '.';
      f.push(o);
    }
    if (!comparar) f.push('Hay ' + (confTotal === 1 ? 'una sola confirmación' : confTotal + ' confirmaciones') + ' en este mes: todavía son pocas para decir qué tipo de evento u origen confirma más.');
    var chicos = tipos.filter(function (x) { return x.pocos; }).map(function (x) { return x.g.plural; })
      .concat(origenes.filter(function (x) { return x.pocos; }).map(function (x) { return 'los que llegaron ' + x.g.por; }));
    if (chicos.length) f.push('Con menos de 10 contactos no se saca conclusión de ' + lista(chicos) + '.');
    return f;
  }

  function filasGrupo(gs, total) {
    var confTot = 0; gs.forEach(function (x) { confTot += x.conf; });
    var top = masContactos(gs), mej = confTot >= 5 ? confirmaMas(gs) : null;
    var max = Math.max.apply(null, gs.map(function (x) { return x.n; }).concat([1]));
    return '<ul class="grupos">' + gs.slice().sort(function (a, b) { return b.n - a.n; }).map(function (x, k) {
      var marcas = '';
      if (top && x.g.id === top.g.id) marcas += '<em class="marca-g">Más contactos</em>';
      if (mej && x.g.id === mej.g.id) marcas += '<em class="marca-g oro">Confirma más</em>';
      if (x.pocos) marcas += '<em class="marca-g tenue">Menos de 10</em>';
      return '<li class="grupo' + (x.pocos ? ' pocos' : '') + '">' +
        '<div class="grupo-cabeza"><span class="grupo-nombre">' + esc(x.g.nombre) + '</span>' + marcas + '</div>' +
        '<div class="grupo-datos"><span class="barra" aria-hidden="true"><i style="--v:' + (x.n * 100 / max).toFixed(1) + '%;--d:' + (k * 0.05) + 's"></i></span>' +
        '<b>' + x.n + '<small>' + porc(x.n, total) + ' %</small></b></div>' +
        '<p class="grupo-conf">' + (x.pocos ? 'Confirmaron ' + x.conf + ' · pocos datos para comparar' : 'Confirmaron <strong>' + x.conf + '</strong> de ' + x.n + ' · <strong>' + Math.round(x.tasa * 100) + ' %</strong>') + '</p></li>';
    }).join('') + '</ul>';
  }

  function pintarResumen() {
    var meses = mesesDisponibles();
    if (!mesVista || meses.indexOf(mesVista) < 0) mesVista = meses.length > 1 ? meses[meses.length - 2] : meses[meses.length - 1];
    var i = meses.indexOf(mesVista);
    $('#mes-antes').disabled = i <= 0; $('#mes-despues').disabled = i >= meses.length - 1;
    $('#mes-nombre').textContent = nombreMes(mesVista);
    var esActual = mesVista === HOY.slice(0, 7);
    $('#mes-nota').textContent = esActual ? 'En curso, hasta hoy ' + fechaCorta(HOY) : 'Mes completo';
    var del = delMes(mesVista), total = del.length;
    var antClave = i > 0 ? meses[i - 1] : null, ant = antClave ? delMes(antClave) : null;
    var antNombre = antClave ? MESES[+antClave.slice(5) - 1] : '';
    var cuenta = function (l, fn) { return l.filter(fn).length; };
    var paso = [
      { t: 'Contactaron', n: total },
      { t: 'Contestadas', n: cuenta(del, function (c) { return c.etapa >= 1; }) },
      { t: 'Cotizadas', n: cuenta(del, function (c) { return c.etapa >= 2; }) },
      { t: 'En seguimiento', n: cuenta(del, function (c) { return c.etapa >= 3; }) },
      { t: 'Confirmadas', n: cuenta(del, function (c) { return c.estado === 'confirmado'; }) }
    ];
    var noSig = cuenta(del, function (c) { return c.estado === 'nosiguio'; });
    var conf = paso[4].n, confAnt = ant ? cuenta(ant, function (c) { return c.estado === 'confirmado'; }) : null;
    var tipos = grupos(del, 'tipo', C.tiposEvento), origenes = grupos(del, 'origen', C.origenes);
    var resp = respuestas(del), prom = promedio(resp), promAnt = ant ? promedio(respuestas(ant)) : null;
    var tramos = [
      { t: 'Menos de 1 hora', n: resp.filter(function (m) { return m < 60; }).length },
      { t: '1 a 6 horas', n: resp.filter(function (m) { return m >= 60 && m < 360; }).length },
      { t: '6 a 24 horas', n: resp.filter(function (m) { return m >= 360 && m < 1440; }).length },
      { t: 'Más de un día', n: resp.filter(function (m) { return m >= 1440; }).length }
    ];
    var sinResp = cuenta(del, sinRespuesta), sinSeg = cuenta(del, sinSeguimiento);
    var llam = S.llamadas.filter(function (l) { return mesClave(l.fecha) === mesVista; });
    var rec = llam.filter(function (l) { return l.direccion === 'recibida'; }).length;

    // historia corta para la cifra principal (meses con datos, sin proyectar nada)
    var hist = meses.slice(Math.max(0, meses.length - 6));
    var hmax = Math.max.apply(null, hist.map(function (m) { return delMes(m).length; }).concat([1]));
    var historia = '<div class="historia" aria-hidden="true">' + hist.map(function (m) {
      var n = delMes(m).length;
      return '<span class="' + (m === mesVista ? 'actual' : '') + (m === HOY.slice(0, 7) ? ' curso' : '') + '"><i style="--h:' + (n * 100 / hmax).toFixed(1) + '%"></i><small>' + MESES[+m.slice(5) - 1].slice(0, 3) + '</small></span>';
    }).join('') + '</div>';
    var dif = ant ? total - ant.length : null;
    var comparar = ant ? (esActual ? 'En ' + antNombre + ' fueron <b>' + ant.length + '</b> en el mes completo.' :
      dif === 0 ? 'Igual que en ' + antNombre + '.' : '<b>' + Math.abs(dif) + (dif > 0 ? ' más' : ' menos') + '</b> que en ' + antNombre + ' (' + ant.length + ').') : 'Es el primer mes con datos.';

    var maxPaso = Math.max(total, 1);
    var frases = lectura(total, tipos, origenes);

    $('#resumen').innerHTML =
      '<section class="caja caja-ancha lectura"><p class="lectura-etiqueta">Lectura del mes</p>' +
      frases.map(function (x, k) { return '<p class="' + (k < 2 && x.indexOf('menos de 10') < 0 && x.indexOf('todavía son pocas') < 0 ? 'lectura-frase' : 'lectura-nota') + '">' + esc(x) + '</p>'; }).join('') +
      '<p class="lectura-pie">Sale de reglas fijas sobre sus propios contactos, no de una adivinanza. Con datos de ejemplo.</p></section>' +

      '<section class="caja"><h2>Personas que contactaron</h2><div class="cifra"><strong>' + total + '</strong><span>' + (esActual ? 'en lo que va de mes' : 'en todo el mes') + '</span></div>' +
      '<p class="comparar">' + comparar + '</p>' + historia + '</section>' +

      '<section class="caja caja-doble"><h2>Embudo</h2><ol class="embudo">' + paso.map(function (p, k) {
        var dePaso = k === 0 ? '' : porc(p.n, paso[k - 1].n) + ' % del paso anterior';
        return '<li class="escalon"><span>' + p.t + '</span><b>' + p.n + (k ? '<small>' + porc(p.n, total) + ' %</small>' : '') + '</b>' +
          '<span class="pista" aria-hidden="true"><i style="--v:' + (p.n * 100 / maxPaso).toFixed(1) + '%;--a:' + (100 - k * 14) + '%;--d:' + (k * 0.06) + 's"></i></span>' +
          (dePaso ? '<small class="paso">' + dePaso + '</small>' : '') + '</li>';
      }).join('') +
      '<li class="escalon salida"><span>No siguieron</span><b>' + noSig + '<small>' + porc(noSig, total) + ' %</small></b>' +
      '<span class="pista" aria-hidden="true"><i style="--v:' + (noSig * 100 / maxPaso).toFixed(1) + '%;--d:.36s"></i></span><small class="paso">del total que contactó</small></li></ol>' +
      '<p class="caja-nota">' + (confAnt !== null ? 'Confirmaron el ' + porc(conf, total) + ' % (en ' + antNombre + ', el ' + porc(confAnt, ant.length) + ' %). ' : '') +
      (esActual ? 'El mes en curso todavía tiene conversaciones abiertas.' : 'Cada paso cuenta a quienes llegaron hasta ahí, aunque después no siguieran.') + '</p></section>' +

      '<section class="caja"><h2>Por tipo de evento</h2><p class="caja-sub">Para cuál le escriben más y de cuál se confirman más.</p>' + filasGrupo(tipos, total) + '</section>' +
      '<section class="caja"><h2>Por origen</h2><p class="caja-sub">De dónde llegan más y cuál termina en más confirmados.</p>' + filasGrupo(origenes, total) + '</section>' +

      '<section class="caja"><h2>Tiempo de respuesta</h2><div class="cifra cifra-media"><strong>' + fmtMin(prom) + '</strong><span>en promedio para contestar el primer mensaje</span></div>' +
      (promAnt != null ? '<p class="comparar">En ' + antNombre + ': <b>' + fmtMin(promAnt) + '</b>.</p>' : '') +
      '<div class="tramos" aria-hidden="true">' + tramos.map(function (t, k) { return '<i class="t' + k + '" style="--v:' + porc(t.n, resp.length || 1) + '"></i>'; }).join('') + '</div>' +
      '<ul class="tramos-leyenda">' + tramos.map(function (t, k) { return '<li><i class="t' + k + '"></i>' + t.t + '<b>' + t.n + '</b></li>'; }).join('') + '</ul>' +
      '<p class="caja-nota">Sin contar a quienes llegaron por llamada, que se atienden en el momento.</p></section>' +

      '<section class="caja"><h2>Más de 3 días sin atender</h2><div class="dos-cifras">' +
      '<div><strong>' + sinResp + '</strong><span>sin respuesta al primer mensaje</span>' + (sinResp ? '<button class="boton boton-suave" type="button" data-ver-sinresp="' + mesVista + '">Ver quiénes</button>' : '') + '</div>' +
      '<div><strong>' + sinSeg + '</strong><span>abiertas y sin seguimiento</span>' + (sinSeg ? '<button class="boton boton-suave" type="button" data-ver-sin="' + mesVista + '">Ver quiénes</button>' : '') + '</div>' +
      '</div><p class="caja-nota">Personas de este mes que siguen abiertas y no tienen próximo seguimiento, o lo tienen vencido hace más de 3 días.</p></section>' +

      '<section class="caja"><h2>Llamadas del mes</h2><div class="llamadas-mes"><div><b>' + rec + '</b><span>recibidas</span></div><div><b>' + (llam.length - rec) + '</b><span>hechas</span></div></div>' +
      '<p class="caja-nota">Solo las que se anotaron en el panel.</p></section>';
  }

  /* ---------- MENSAJES ---------- */
  var mensajeEditar = null;
  function pintarMensajes() {
    $('#lista-mensajes').innerHTML = S.mensajes.length ? S.mensajes.map(function (m) {
      var texto = rellenar(m.texto, null);
      return '<article class="mensaje" data-id="' + m.id + '"><div class="mensaje-cabeza"><h3>' + esc(m.titulo) + '</h3>' + (m.ejemplo ? '<span class="marca-ejemplo">Montos de ejemplo</span>' : '') + '</div>' +
        '<p class="mensaje-texto">' + esc(texto) + '</p>' +
        (texto.length > 170 ? '<button type="button" class="enlace leer-mas" data-leer="' + m.id + '">Leer completo</button>' : '') +
        '<div class="mensaje-acciones">' +
        '<button class="boton boton-suave" type="button" data-copiar="' + m.id + '"><svg class="ico" aria-hidden="true"><use href="#i-copiar"/></svg>Copiar</button>' +
        '<a class="boton boton-principal" href="' + esc('https://wa.me/' + (C.whatsappEjemplo || '') + '?text=' + encodeURIComponent(texto)) + '" target="_blank" rel="noopener"><svg class="ico" aria-hidden="true"><use href="#i-wa"/></svg>WhatsApp</a>' +
        '<button class="boton boton-suave" type="button" data-editar-msj="' + m.id + '"><svg class="ico" aria-hidden="true"><use href="#i-editar"/></svg>Editar</button>' +
        '</div></article>';
    }).join('') : '<div class="vacio"><strong>Sin mensajes guardados</strong>Agregue su primera respuesta con el botón de arriba.</div>';
  }
  function copiar(texto) {
    var hecho = function () { avisar('Mensaje copiado. Péguelo en el chat.'); };
    try {
      if (navigator.clipboard && window.isSecureContext) { navigator.clipboard.writeText(texto).then(hecho, function () { copiarViejo(texto); hecho(); }); return; }
    } catch (e) { }
    copiarViejo(texto); hecho();
  }
  function copiarViejo(texto) {
    try { var t = document.createElement('textarea'); t.value = texto; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove(); } catch (e) { }
  }
  function abrirFormMensaje(id) {
    var f = $('#form-mensaje'), m = id ? porId(S.mensajes, id) : null;
    mensajeEditar = id || null;
    f.reset(); $('#hm-error').textContent = '';
    $('#hm-titulo').textContent = m ? 'Editar mensaje' : 'Nuevo mensaje';
    $('#hm-borrar').hidden = !m;
    if (m) { f.titulo.value = m.titulo; f.texto.value = m.texto; }
    abrir('hoja-mensaje');
  }
  function guardarMensaje(e) {
    e.preventDefault();
    var f = $('#form-mensaje'), t = f.titulo.value.trim(), x = f.texto.value.trim();
    if (!t || !x) { $('#hm-error').textContent = 'Escriba el título y el mensaje.'; return; }
    cerrar('hoja-mensaje');
    if (mensajeEditar) {
      conDeshacer('Mensaje guardado.', function () { var m = porId(S.mensajes, mensajeEditar); m.titulo = t; m.texto = x; });
    } else {
      conDeshacer('Mensaje agregado.', function () { S.mensajes.unshift({ id: 'm' + Date.now().toString(36), titulo: t, texto: x, ejemplo: false }); });
    }
  }

  /* ---------- hojas ---------- */
  function abrir(id) {
    var d = document.getElementById(id); if (!d) return;
    if (typeof d.showModal === 'function') { if (!d.open) d.showModal(); } else d.setAttribute('open', '');
  }
  function cerrar(id) { var d = document.getElementById(id); if (!d) return; if (typeof d.close === 'function') { if (d.open) d.close(); } else d.removeAttribute('open'); }

  /* ---------- navegación ---------- */
  var PANTALLAS = ['hoy', 'contactos', 'llamadas', 'resumen', 'mensajes'];
  var actual = null;
  function leerRuta() {
    var h = (location.hash || '').replace(/^#/, ''), partes = h.split('/');
    var p = PANTALLAS.indexOf(partes[0]) >= 0 ? partes[0] : 'hoy', params = {};
    (partes[1] || '').split('&').forEach(function (kv) { if (!kv) return; var x = kv.split('='); params[decodeURIComponent(x[0])] = decodeURIComponent(x[1] || ''); });
    return { p: p, params: params };
  }
  function irA(ruta, desdeHash) {
    var r = ruta || leerRuta();
    if (r.p === 'contactos') {
      if (r.params.estado) filtro.estado = r.params.estado;
      if (r.params.tipo) filtro.tipo = r.params.tipo;
      if (r.params.mes) filtro.mes = r.params.mes;
      if (r.params.sin) filtro.sin = r.params.sin === '1';
      if (r.params.sinresp) filtro.sinResp = r.params.sinresp === '1';
    }
    var cambio = actual !== r.p;
    actual = r.p;
    PANTALLAS.forEach(function (p) {
      var sec = document.getElementById('p-' + p);
      sec.hidden = p !== r.p;
      if (p === r.p && cambio && !REDUCIDO) { sec.classList.remove('entrando'); void sec.offsetWidth; sec.classList.add('entrando'); }
    });
    $$('.nav a').forEach(function (a) { if (a.getAttribute('data-ir') === r.p) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    var marc = $('.nav-marcador'); if (marc) marc.style.setProperty('--i', PANTALLAS.indexOf(r.p));
    $('#fab').hidden = !(r.p === 'hoy' || r.p === 'contactos');
    pintarPantalla(r.p);
    if (cambio && desdeHash) window.scrollTo(0, 0);
  }
  function pintarPantalla(p) {
    try {
      if (p === 'hoy') pintarHoy();
      else if (p === 'contactos') pintarContactos();
      else if (p === 'llamadas') pintarLlamadas();
      else if (p === 'resumen') pintarResumen();
      else if (p === 'mensajes') pintarMensajes();
    } catch (e) { if (window.console) console.error('[panel]', e); }
  }
  function pintarTodo() {
    try { $('[data-cuenta="hoy"]').textContent = deHoy().length || ''; } catch (e) { }
    pintarPantalla(actual || 'hoy');
    if (actual !== 'hoy') { try { pintarMesa(); } catch (e) { } }
    if ($('#hoja-ficha').open && fichaId) pintarFicha(fichaId);
  }
  function rutaContactos() {
    var p = [];
    if (filtro.estado !== 'todos') p.push('estado=' + filtro.estado);
    if (filtro.tipo !== 'todos') p.push('tipo=' + filtro.tipo);
    if (filtro.mes) p.push('mes=' + filtro.mes);
    if (filtro.sin) p.push('sin=1');
    if (filtro.sinResp) p.push('sinresp=1');
    var h = '#contactos' + (p.length ? '/' + p.join('&') : '');
    if (location.hash !== h) history.replaceState(null, '', h);
  }

  /* ---------- eventos ---------- */
  function al(sel, ev, fn) { var el = typeof sel === 'string' ? $(sel) : sel; if (el) el.addEventListener(ev, fn); }

  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('button, a, [data-id].puesto') : null;
    if (!t) {
      var dlg = e.target;
      if (dlg && dlg.tagName === 'DIALOG') { var r = dlg.getBoundingClientRect(); if (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right) dlg.close(); }
      return;
    }
    var a;
    if (t.classList.contains('puesto')) {
      var id = t.getAttribute('data-id'), card = $('#lista-hoy [data-id="' + id + '"]');
      if (card) { card.scrollIntoView({ behavior: REDUCIDO ? 'auto' : 'smooth', block: 'center' }); card.classList.remove('resaltar'); void card.offsetWidth; card.classList.add('resaltar'); }
      else abrirFicha(id);
      return;
    }
    if (t.hasAttribute('data-cerrar')) { var d = t.closest('dialog'); if (d) d.close(); return; }
    if ((a = t.getAttribute('data-abrir'))) { abrir(a); return; }
    if (t.hasAttribute('data-abrir-contacto')) { abrirFormContacto(null); return; }
    if (t.hasAttribute('data-abrir-llamada')) { abrirFormLlamada(null); return; }
    if ((a = t.getAttribute('data-hecho'))) { marcarHecho(a); return; }
    if ((a = t.getAttribute('data-deshacer-hecho'))) { deshacerHecho(a); return; }
    if ((a = t.getAttribute('data-posponer'))) { abrirPosponer(a); return; }
    if ((a = t.getAttribute('data-dias'))) { posponer(+a); return; }
    if ((a = t.getAttribute('data-ficha'))) { abrirFicha(a); return; }
    if ((a = t.getAttribute('data-editar'))) { abrirFormContacto(a); return; }
    if ((a = t.getAttribute('data-llamada-de'))) { abrirFormLlamada(a); return; }
    if ((a = t.getAttribute('data-f-estado'))) { filtro.estado = a; filtro.ver = 24; rutaContactos(); pintarContactos(); return; }
    if ((a = t.getAttribute('data-f-tipo'))) { filtro.tipo = a; filtro.ver = 24; rutaContactos(); pintarContactos(); return; }
    if (t.hasAttribute('data-quitar-extra')) { filtro.mes = null; filtro.sin = false; filtro.sinResp = false; rutaContactos(); pintarContactos(); return; }
    if ((a = t.getAttribute('data-ver-sinresp'))) { filtro.estado = 'todos'; filtro.tipo = 'todos'; filtro.q = ''; $('#buscar').value = ''; filtro.mes = a; filtro.sin = false; filtro.sinResp = true; location.hash = '#contactos/mes=' + a + '&sinresp=1'; return; }
    if ((a = t.getAttribute('data-ver-sin'))) { filtro.sinResp = false; filtro.estado = 'todos'; filtro.tipo = 'todos'; filtro.q = ''; $('#buscar').value = ''; filtro.mes = a; filtro.sin = true; location.hash = '#contactos/mes=' + a + '&sin=1'; return; }
    if ((a = t.getAttribute('data-f-cambiar-estado'))) {
      var c = porId(S.contactos, fichaId); if (!c) return;
      c.estado = a; if (a === 'cotizado' || a === 'seguimiento' || a === 'confirmado') c.cotizo = true; tocarEtapa(c, a);
      if (!estado(a).abierto && a !== 'confirmado') c.proximo = null;
      guardar(); pintarTodo(); marcaGuardado(); return;
    }
    if (t.hasAttribute('data-f-proximo')) {
      var c2 = porId(S.contactos, fichaId); if (!c2) return;
      var v = +t.getAttribute('data-f-proximo');
      c2.proximo = v < 0 ? null : iso(sumar(hoyD(), v));
      guardar(); pintarTodo(); marcaGuardado(); return;
    }
    if ((a = t.getAttribute('data-copiar'))) { var m = porId(S.mensajes, a); if (m) copiar(rellenar(m.texto, null)); return; }
    if ((a = t.getAttribute('data-editar-msj'))) { abrirFormMensaje(a); return; }
    if ((a = t.getAttribute('data-leer'))) { var art = t.closest('.mensaje'); var ab = art.classList.toggle('abierto'); t.textContent = ab ? 'Leer menos' : 'Leer completo'; return; }
    if (t.classList.contains('opcion') && t.closest('[data-grupo]')) {
      $$('.opcion', t.closest('[data-grupo]')).forEach(function (b) { b.setAttribute('aria-pressed', b === t); });
      return;
    }
  });

  document.addEventListener('keydown', function (e) {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('puesto')) { e.preventDefault(); e.target.dispatchEvent(new MouseEvent('click', { bubbles: true })); }
  });

  al('#buscar', 'input', function (e) { filtro.q = e.target.value; filtro.ver = 24; pintarContactos(); });
  al('#orden', 'change', function (e) { filtro.orden = e.target.value; pintarContactos(); });
  al('#ver-mas', 'click', function () { filtro.ver += 24; pintarContactos(); });
  al('#ver-mas-llamadas', 'click', function () { diasLlamadas += 14; pintarLlamadas(); });
  al('#filtro-llamadas', 'click', function (e) { var b = e.target.closest('button'); if (!b) return; filtroLlamadas = b.getAttribute('data-tipo'); pintarLlamadas(); });
  al('#mes-antes', 'click', function () { var m = mesesDisponibles(), i = m.indexOf(mesVista); if (i > 0) { mesVista = m[i - 1]; pintarResumen(); } });
  al('#mes-despues', 'click', function () { var m = mesesDisponibles(), i = m.indexOf(mesVista); if (i < m.length - 1) { mesVista = m[i + 1]; pintarResumen(); } });
  al('#nuevo-mensaje', 'click', function () { abrirFormMensaje(null); });
  al('#form-contacto', 'submit', guardarContacto);
  al('#hoja-contacto', 'close', function () { clearInterval(crono.t); crono.t = null; });
  al('#form-llamada', 'submit', guardarLlamada);
  al('#form-mensaje', 'submit', guardarMensaje);
  al('#hm-borrar', 'click', function () { var id = mensajeEditar; cerrar('hoja-mensaje'); conDeshacer('Mensaje borrado.', function () { S.mensajes = S.mensajes.filter(function (m) { return m.id !== id; }); }); });
  al('#form-llamada [name="quien"]', 'input', function (e) { var v = e.target.value.trim(); e.target.removeAttribute('aria-invalid'); $('#hl-nuevo').hidden = !v || !!buscarPorNombre(v) || v.length < 3; });
  al('#aviso-deshacer', 'click', function () { var f = deshacerFn; deshacerFn = null; $('#aviso').classList.remove('visible'); if (f) f(); });
  al('#restaurar', 'click', function () { var antes = copiaDe(S); borrar(); S = generar(); guardar(); pintarTodo(); avisar('Datos de ejemplo restaurados.', function () { S = antes; guardar(); pintarTodo(); }); });
  al(document.getElementById('hoja-ficha'), 'input', function (e) {
    if (e.target.id === 'ficha-nota') { var c = porId(S.contactos, fichaId); if (c) { c.nota = e.target.value; guardar(); clearTimeout(this._t); this._t = setTimeout(marcaGuardado, 400); } }
  });
  al(document.getElementById('hoja-ficha'), 'change', function (e) {
    if (e.target.id === 'ficha-rapido' && e.target.value) {
      var c = porId(S.contactos, fichaId), m = porId(S.mensajes, e.target.value);
      if (c && m) window.open(enlaceWa(rellenar(m.texto, c), c), '_blank', 'noopener');
      e.target.value = '';
    }
  });
  window.addEventListener('hashchange', function () { irA(null, true); });

  try { irA(null, false); } catch (e) { if (window.console) console.error('[panel]', e); }
  guardar();
})();
