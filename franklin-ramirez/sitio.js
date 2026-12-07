/* Franklin Ramírez & Asociados · prompt 62. JS clásico: solo adorna, el contenido está en el HTML. */
(function () {
  'use strict';
  var WA = '584147445040';
  var reducido = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  function seguro(f) { try { f(); } catch (e) { if (window.console) console.warn(e); } }
  function abrirWA(t) { window.open('https://wa.me/' + WA + '?text=' + encodeURIComponent(t), '_blank', 'noopener'); }
  function oculto(el, si) { if (!el) return; if (si) el.setAttribute('data-oculto', ''); else el.removeAttribute('data-oculto'); }
  function textoOpcion(sel) { var o = sel.options[sel.selectedIndex]; return o && sel.value ? o.text : ''; }

  /* ---------- Escena firma: plano → maqueta → obra ---------- */
  seguro(function () {
    var mesa = document.querySelector('.mesa');
    if (!mesa) return;
    var esc = mesa.querySelector('[data-escena]'), rango = document.getElementById('frente');
    var fm = mesa.querySelector('.f-m'), fo = mesa.querySelector('.f-o');
    var eo = mesa.querySelector('.e-obra'), em = mesa.querySelector('.e-maq'), ep = mesa.querySelector('.e-pla');
    var botones = mesa.querySelectorAll('[data-v]');
    var anim = 0, v = 50;

    function poner(x) {
      v = Math.max(0, Math.min(100, x));
      var m = Math.min(100, v * 1.8), o = Math.max(0, v * 1.8 - 80);
      mesa.style.setProperty('--m', m + '%');
      mesa.style.setProperty('--o', o + '%');
      rango.value = Math.round(v);
      rango.setAttribute('aria-valuetext', v < 15 ? 'Plano' : v > 85 ? 'Obra construida' : 'Maqueta');
      oculto(fm, m <= .5 || m >= 99.5); oculto(fo, o <= .5 || o >= 99.5);
      oculto(eo, o < 14); oculto(em, m - o < 18); oculto(ep, m > 84);
      for (var i = 0; i < botones.length; i++) {
        botones[i].setAttribute('aria-pressed', String(Math.abs(+botones[i].getAttribute('data-v') - v) < 1));
      }
    }
    function parar() { cancelAnimationFrame(anim); }
    function ir(destino, ms) {
      parar();
      if (reducido) { poner(destino); return; }
      var desde = v, t0 = null;
      anim = requestAnimationFrame(function paso(t) {
        if (t0 === null) t0 = t;
        var k = Math.min(1, (t - t0) / ms), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
        poner(desde + (destino - desde) * e);
        if (k < 1) anim = requestAnimationFrame(paso);
      });
    }
    function tocar() { mesa.classList.add('tocada'); }

    rango.addEventListener('input', function () { parar(); tocar(); poner(+rango.value); });
    for (var i = 0; i < botones.length; i++) {
      botones[i].addEventListener('click', function () { tocar(); ir(+this.getAttribute('data-v'), 750); });
    }
    /* arrastrar sobre el dibujo: avanza según cuánto se mueve el dedo */
    var x0 = null, v0 = 0;
    esc.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      parar(); tocar(); x0 = e.clientX; v0 = v;
      if (esc.setPointerCapture) esc.setPointerCapture(e.pointerId);
    });
    esc.addEventListener('pointermove', function (e) {
      if (x0 === null) return;
      poner(v0 + (e.clientX - x0) / esc.clientWidth * 110);
    });
    function soltar() { x0 = null; }
    esc.addEventListener('pointerup', soltar);
    esc.addEventListener('pointercancel', soltar);

    /* presentación al cargar, una sola vez: del plano a la maqueta */
    if (reducido) poner(50);
    else { poner(0); setTimeout(function () { if (!mesa.classList.contains('tocada')) ir(50, 1900); }, 450); }
  });

  /* ---------- Regla de escalas del inicio ---------- */
  seguro(function () {
    var botones = document.querySelectorAll('.esc-b');
    if (!botones.length) return;
    function elegir(b) {
      for (var i = 0; i < botones.length; i++) botones[i].setAttribute('aria-pressed', String(botones[i] === b));
      var fichas = document.querySelectorAll('.esc-f'), f = null;
      for (var j = 0; j < fichas.length; j++) {
        var on = fichas[j].id === 'ver-' + b.getAttribute('data-area');
        fichas[j].classList.toggle('on', on);
        if (on) f = fichas[j];
      }
      if (f) {
        var r = f.getBoundingClientRect();
        if (r.top > innerHeight * .7) f.scrollIntoView({ behavior: reducido ? 'auto' : 'smooth', block: 'nearest' });
      }
    }
    for (var i = 0; i < botones.length; i++) botones[i].addEventListener('click', function () { elegir(this); });
  });

  /* ---------- Índice (teléfono) ---------- */
  seguro(function () {
    var d = document.getElementById('indice');
    if (!d || typeof d.showModal !== 'function') return;
    var abrir = document.querySelectorAll('[data-abrir-indice]');
    for (var i = 0; i < abrir.length; i++) abrir[i].addEventListener('click', function () { d.showModal(); });
    d.addEventListener('click', function (e) {
      if (e.target === d || e.target.closest('[data-cerrar-indice]') || e.target.closest('a')) d.close();
    });
  });

  /* ---------- Mapa de zonas: se enciende el punto ---------- */
  seguro(function () {
    var enlaces = document.querySelectorAll('.zonas-l a');
    for (var i = 0; i < enlaces.length; i++) (function (a) {
      var g = a.closest('.zonas-g'), p = g && g.querySelector('.punto[data-p="' + a.getAttribute('data-p') + '"]');
      if (!p) return;
      ['pointerenter', 'focus', 'pointerdown'].forEach(function (ev) { a.addEventListener(ev, function () { p.classList.add('on'); }); });
      ['pointerleave', 'blur'].forEach(function (ev) { a.addEventListener(ev, function () { p.classList.remove('on'); }); });
    })(enlaces[i]);
  });

  /* ---------- Consulta rápida del rótulo ---------- */
  seguro(function () {
    var f = document.querySelector('form[data-wa="consulta"]');
    if (!f) return;
    var err = f.querySelector('.rp-error');
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var tipo = f.elements.tipo, zona = f.elements.zona, ok = true;
      [tipo, zona].forEach(function (s) { var mal = !s.value; s.setAttribute('aria-invalid', String(mal)); if (mal) ok = false; });
      err.hidden = ok;
      if (!ok) { (tipo.value ? zona : tipo).focus(); return; }
      abrirWA('Hola, quiero consultar un proyecto.\nTipo de proyecto: ' + textoOpcion(tipo) + '\nLugar: ' + textoOpcion(zona));
    });
    f.addEventListener('change', function (e) { if (e.target.value) e.target.setAttribute('aria-invalid', 'false'); });
  });

  /* ---------- Cuéntenos su proyecto: la lámina se arma en vivo ---------- */
  seguro(function () {
    var f = document.querySelector('form[data-wa="proyecto"]');
    if (!f) return;
    var el = f.elements, otro = f.querySelector('.otro'), err = f.querySelector('.rp-error');
    var sq = document.querySelector('.pl-sq'), cota = document.querySelectorAll('.pl-cota line'),
        ct = document.querySelector('.pl-t'), at = document.querySelector('.pl-area');
    function dd(k) { return document.querySelector('[data-l="' + k + '"]'); }
    function fijar(k, texto, vacio) {
      var d = dd(k); if (!d) return;
      var antes = d.textContent;
      d.textContent = texto || vacio;
      d.classList.toggle('vacio', !texto);
      if (texto && texto !== antes) { d.classList.remove('lleno'); void d.offsetWidth; d.classList.add('lleno'); }
    }
    function num(n, dec) { return n.toLocaleString('es-VE', { maximumFractionDigits: dec }); }
    function lugar() {
      if (el.zona.value === 'otro') return el.lugar.value.trim() || 'Otro lugar';
      return textoOpcion(el.zona);
    }
    function dibujar(m2) {
      var cx = 150, cy = 104, lado = 120;
      if (m2 > 0) lado = 44 + 126 * Math.min(1, Math.log(Math.max(m2, 1)) / Math.log(20000));
      var x = cx - lado / 2, y = cy - lado / 2, yc = y + lado + 16;
      sq.setAttribute('x', x); sq.setAttribute('y', y); sq.setAttribute('width', lado); sq.setAttribute('height', lado);
      cota[0].setAttribute('x1', x); cota[0].setAttribute('x2', x + lado); cota[0].setAttribute('y1', yc); cota[0].setAttribute('y2', yc);
      cota[1].setAttribute('x1', x - 4); cota[1].setAttribute('x2', x + 4); cota[1].setAttribute('y1', yc + 4); cota[1].setAttribute('y2', yc - 4);
      cota[2].setAttribute('x1', x + lado - 4); cota[2].setAttribute('x2', x + lado + 4); cota[2].setAttribute('y1', yc + 4); cota[2].setAttribute('y2', yc - 4);
      ct.setAttribute('y', yc + 18);
      ct.textContent = m2 > 0 ? '≈ ' + num(Math.sqrt(m2), 1) + ' m por lado' : 'lado aprox.';
      at.textContent = m2 > 0 ? num(m2, 0) + ' m²' : 'Área por definir';
    }
    function actualizar() {
      otro.hidden = el.zona.value !== 'otro';
      fijar('tipo', textoOpcion(el.tipo), 'Por definir');
      fijar('zona', el.zona.value ? lugar() : '', 'Por definir');
      var m2 = parseFloat(el.m2.value);
      fijar('m2', m2 > 0 ? num(m2, 0) + ' m²' : '', 'S/D');
      var idea = el.idea.value.trim();
      fijar('idea', idea.length > 140 ? idea.slice(0, 140) + '…' : idea, 'Sin descripción todavía');
      el.cuenta.value = el.idea.value.length;
      dibujar(m2 > 0 ? m2 : 0);
    }
    /* datos que llegan desde Áreas o Zonas (?tipo=... o ?zona=...) */
    var q = new URLSearchParams(location.search);
    ['tipo', 'zona'].forEach(function (k) {
      var v = q.get(k);
      if (v && el[k].querySelector('option[value="' + v.replace(/[^a-z-]/g, '') + '"]')) el[k].value = v;
    });
    f.addEventListener('input', actualizar);
    f.addEventListener('change', function (e) { actualizar(); if (e.target.value) e.target.setAttribute('aria-invalid', 'false'); });
    actualizar();

    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var ok = true;
      [el.tipo, el.zona].forEach(function (s) { var mal = !s.value; s.setAttribute('aria-invalid', String(mal)); if (mal) ok = false; });
      err.hidden = ok;
      if (!ok) { (el.tipo.value ? el.zona : el.tipo).focus(); return; }
      var t = 'Hola, quiero contarles un proyecto.\nTipo de espacio: ' + textoOpcion(el.tipo) + '\nCiudad: ' + lugar();
      var m2 = parseFloat(el.m2.value);
      if (m2 > 0) t += '\nMetros cuadrados aproximados: ' + num(m2, 0) + ' m²';
      if (el.idea.value.trim()) t += '\nDescripción: ' + el.idea.value.trim();
      abrirWA(t);
    });
  });
})();
