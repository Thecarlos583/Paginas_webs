/* Agroinversiones El Labrador C.A. — interacción. JS clásico, sin librerías. */
(function () {
  'use strict';

  var WA = 'https://wa.me/584247632008';
  var raiz = document.documentElement;
  var quieto = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var mouse = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  function wa(texto) { return WA + '?text=' + encodeURIComponent(texto); }
  function seguro(nombre, fn) { try { fn(); } catch (e) { if (window.console) console.warn('[' + nombre + ']', e); } }
  function esc(t) {
    return String(t).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function normal(t) {
    return String(t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  }

  /* 1. Entrada de la portada (una vez) */
  seguro('entrada', function () {
    if (!quieto) raiz.classList.add('entra');
  });

  /* 2. Menú del teléfono */
  seguro('menu', function () {
    var boton = $('#abrirMenu');
    var panel = $('#panelMenu');
    if (!boton || !panel) return;
    function cerrar() {
      boton.setAttribute('aria-expanded', 'false');
      panel.hidden = true;
      panel.classList.remove('abre');
    }
    boton.addEventListener('click', function () {
      var abierto = boton.getAttribute('aria-expanded') === 'true';
      if (abierto) { cerrar(); return; }
      boton.setAttribute('aria-expanded', 'true');
      panel.hidden = false;
      panel.classList.add('abre');
    });
    $$('a', panel).forEach(function (a) { a.addEventListener('click', cerrar); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && boton.getAttribute('aria-expanded') === 'true') { cerrar(); boton.focus(); }
    });
    document.addEventListener('click', function (e) {
      if (boton.getAttribute('aria-expanded') === 'true' && !panel.contains(e.target) && !boton.contains(e.target)) cerrar();
    });
  });

  /* 3. Abierto o cerrado (hora de Venezuela, UTC-4) */
  seguro('estado', function () {
    function revisar() {
      var d = new Date(Date.now() - 4 * 3600 * 1000);
      var dia = d.getUTCDay();
      var min = d.getUTCHours() * 60 + d.getUTCMinutes();
      var abre = 9 * 60;
      var cierra = dia === 0 ? 13 * 60 : 19 * 60;
      var texto, abierto;
      if (min >= abre && min < cierra) {
        abierto = true;
        texto = 'Abierto ahora · hasta ' + (dia === 0 ? 'la 1:00 p. m.' : 'las 7:00 p. m.');
      } else if (min < abre) {
        abierto = false;
        texto = 'Cerrado · abre hoy a las 9:00 a. m.';
      } else {
        abierto = false;
        texto = 'Cerrado · abre mañana a las 9:00 a. m.';
      }
      $$('[data-estado]').forEach(function (el) {
        el.classList.toggle('abierto', abierto);
        el.classList.toggle('cerrado', !abierto);
        var t = $('.estado__txt', el);
        if (t) t.textContent = texto;
      });
      $$('[data-dias]').forEach(function (li) {
        var dias = li.getAttribute('data-dias').split(',');
        li.classList.toggle('hoy', dias.indexOf(String(dia)) !== -1);
      });
    }
    revisar();
    setInterval(revisar, 60 * 1000);
  });

  /* 4. Cinta de marcas en bucle */
  seguro('cinta', function () {
    var cinta = $('#cinta');
    if (!cinta) return;
    var lista = $('.cinta__lista', cinta);
    $$('li', lista).forEach(function (li) {
      var copia = li.cloneNode(true);
      copia.setAttribute('aria-hidden', 'true');
      lista.appendChild(copia);
    });
    if (quieto) return;
    cinta.classList.add('corre');
    var visible = true;
    function actualizar() { cinta.classList.toggle('pausada', !visible || document.hidden); }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (e) { visible = e[0].isIntersecting; actualizar(); }).observe(cinta);
    }
    document.addEventListener('visibilitychange', actualizar);
  });

  /* 5. Catálogo, filtros, buscador y mi lista */
  seguro('catalogo', function () {
    var productos = window.PRODUCTOS || [];
    var rejilla = $('#rejilla');
    if (!rejilla || !productos.length) return;

    var estado = { cat: 'Todos', q: '' };
    var miLista = [];
    try { miLista = JSON.parse(localStorage.getItem('labrador-lista') || '[]') || []; } catch (e) { miLista = []; }
    miLista = miLista.filter(function (n) { return productos.some(function (p) { return p.nombre === n; }); });

    // Pintar tarjetas
    rejilla.innerHTML = productos.map(function (p, i) {
      var marca = p.marca ? '<p class="tarjeta__marca">Marca: <b>' + esc(p.marca) + '</b></p>' : '';
      var datos = (p.datos || []).slice(0, 3).map(function (d) { return '<li>' + esc(d) + '</li>'; }).join('');
      var enLista = miLista.indexOf(p.nombre) !== -1;
      return '<li class="tarjeta" data-i="' + i + '">' +
        '<button type="button" class="tarjeta__foto" data-ver aria-label="Ver detalles de ' + esc(p.nombre) + '"><img src="' + esc(p.foto) + '" alt="Envase de ' + esc(p.nombre) + '" loading="lazy" decoding="async"></button>' +
        '<div class="tarjeta__cuerpo">' +
          '<p class="tarjeta__cat">' + esc(p.categoria) + '</p>' +
          '<h3 class="tarjeta__nombre">' + esc(p.nombre) + '</h3>' +
          '<p class="tarjeta__tipo">' + esc(p.tipo) + '</p>' + marca +
          (datos ? '<ul class="tarjeta__datos">' + datos + '</ul>' : '') +
          (p.descripcion ? '<button type="button" class="tarjeta__ver" data-ver>Ver detalles<svg class="ico" aria-hidden="true" viewBox="0 0 24 24"><use href="#i-flecha"/></svg></button>' : '') +
        '</div>' +
        '<a class="btn btn--wa tarjeta__boton" href="' + esc(wa('Hola, quiero información sobre ' + p.nombre)) + '" target="_blank" rel="noopener">' +
          '<svg class="ico" aria-hidden="true" viewBox="0 0 24 24"><use href="#i-wa"/></svg>Consultar por WhatsApp</a>' +
        '<button type="button" class="tarjeta__mas" aria-pressed="' + enLista + '" aria-label="' + (enLista ? 'Quitar ' : 'Añadir ') + esc(p.nombre) + (enLista ? ' de mi lista' : ' a mi lista') + '">' +
          '<svg class="ico" aria-hidden="true" viewBox="0 0 24 24"><use href="' + (enLista ? '#i-listo' : '#i-mas') + '"/></svg></button>' +
      '</li>';
    }).join('');

    var tarjetas = $$('.tarjeta', rejilla);
    var textos = productos.map(function (p) {
      return normal([p.nombre, p.categoria, p.tipo, p.marca, (p.datos || []).join(' ')].join(' '));
    });

    // Totales
    $$('[data-total]').forEach(function (el) { el.textContent = productos.length; });
    var filtros = $$('.filtro');
    filtros.forEach(function (f) {
      var cat = f.getAttribute('data-cat');
      var n = cat === 'Todos' ? productos.length : productos.filter(function (p) { return p.categoria === cat; }).length;
      var span = $('.filtro__n', f);
      if (span) span.textContent = n;
    });

    var vacio = $('#vacio'), vacioWa = $('#vacioWa');
    var aviso = $('#busquedaActiva'), avisoTxt = $('#busquedaTexto');

    function coincide(i) {
      var p = productos[i];
      if (estado.cat !== 'Todos' && p.categoria !== estado.cat) return false;
      if (!estado.q) return true;
      var palabras = normal(estado.q).split(/\s+/).filter(Boolean);
      return palabras.every(function (w) { return textos[i].indexOf(w) !== -1; });
    }

    function aplicar() {
      var antes = new Map();
      if (!quieto) tarjetas.forEach(function (t) { if (!t.hidden) antes.set(t, t.getBoundingClientRect()); });

      var visibles = 0;
      tarjetas.forEach(function (t) {
        var si = coincide(+t.getAttribute('data-i'));
        t.hidden = !si;
        if (si) visibles++;
      });

      filtros.forEach(function (f) { f.setAttribute('aria-pressed', String(f.getAttribute('data-cat') === estado.cat)); });
      aviso.hidden = !estado.q;
      avisoTxt.textContent = estado.q;
      vacio.hidden = visibles > 0;
      if (!visibles) vacioWa.href = wa(estado.q ? 'Hola, ¿tienen ' + estado.q + '?' : 'Hola, quisiera información sobre sus productos.');

      if (quieto) return;
      tarjetas.forEach(function (t) {
        if (t.hidden) return;
        var r0 = antes.get(t);
        t.classList.remove('mueve', 'nace');
        if (!r0) { void t.offsetWidth; t.classList.add('nace'); return; }
        var r1 = t.getBoundingClientRect();
        var dx = r0.left - r1.left, dy = r0.top - r1.top;
        if (!dx && !dy) return;
        t.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
        void t.offsetWidth;
        t.classList.add('mueve');
        t.style.transform = '';
      });
    }

    rejilla.addEventListener('transitionend', function (e) {
      if (e.target.classList && e.target.classList.contains('tarjeta')) e.target.classList.remove('mueve');
    });
    rejilla.addEventListener('animationend', function (e) {
      if (e.target.classList && e.target.classList.contains('tarjeta')) e.target.classList.remove('nace');
    });

    filtros.forEach(function (f) {
      f.addEventListener('click', function () { estado.cat = f.getAttribute('data-cat'); aplicar(); });
    });

    // Buscador de la portada
    var form = $('#buscador'), campo = $('#busqueda');
    if (form) form.addEventListener('submit', function (e) {
      e.preventDefault();
      estado.q = (campo.value || '').trim().slice(0, 60);
      estado.cat = 'Todos';
      aplicar();
      campo.blur();
      $('#productos').scrollIntoView({ behavior: quieto ? 'auto' : 'smooth', block: 'start' });
    });
    $$('[data-ir]').forEach(function (a) {
      a.addEventListener('click', function () {
        estado.cat = a.getAttribute('data-ir');
        estado.q = '';
        if (campo) campo.value = '';
        aplicar();
      });
    });
    var limpiar = $('#limpiarBusqueda');
    if (limpiar) limpiar.addEventListener('click', function () {
      estado.q = '';
      if (campo) campo.value = '';
      aplicar();
    });

    // Mi lista
    var caja = $('#lista'), pastilla = $('#listaAbrir'), hoja = $('#listaHoja');
    var nEl = $('#listaN'), items = $('#listaItems'), enviar = $('#listaEnviar'), cerrarHoja = $('#listaCerrar');

    function guardar() { try { localStorage.setItem('labrador-lista', JSON.stringify(miLista)); } catch (e) {} }
    function abrirHoja(si) {
      pastilla.setAttribute('aria-expanded', String(si));
      hoja.hidden = !si;
      hoja.classList.toggle('abre', si);
    }
    function pintarLista(nueva) {
      var n = miLista.length;
      var estabaOculta = caja.hidden;
      caja.hidden = n === 0;
      if (n === 0) abrirHoja(false);
      if (n && estabaOculta && nueva && !quieto) { caja.classList.remove('entra-lista'); void caja.offsetWidth; caja.classList.add('entra-lista'); }
      nEl.textContent = n;
      items.innerHTML = miLista.map(function (nombre) {
        return '<li><span>' + esc(nombre) + '</span><button type="button" data-quitar="' + esc(nombre) + '" aria-label="Quitar ' + esc(nombre) + ' de la lista"><svg class="ico" aria-hidden="true" viewBox="0 0 24 24"><use href="#i-x"/></svg></button></li>';
      }).join('');
      enviar.href = wa('Hola, quiero información sobre estos productos:\n' + miLista.map(function (x) { return '- ' + x; }).join('\n'));
      tarjetas.forEach(function (t) {
        var p = productos[+t.getAttribute('data-i')];
        var si = miLista.indexOf(p.nombre) !== -1;
        var b = $('.tarjeta__mas', t);
        b.setAttribute('aria-pressed', String(si));
        b.setAttribute('aria-label', (si ? 'Quitar ' : 'Añadir ') + p.nombre + (si ? ' de mi lista' : ' a mi lista'));
        $('use', b).setAttribute('href', si ? '#i-listo' : '#i-mas');
      });
      if (typeof botonListaFicha === 'function') botonListaFicha();
    }

    function alternarEnLista(nombre) {
      var k = miLista.indexOf(nombre);
      if (k === -1) miLista.push(nombre); else miLista.splice(k, 1);
      guardar();
      pintarLista(true);
    }

    rejilla.addEventListener('click', function (e) {
      var ver = e.target.closest('[data-ver]');
      if (ver) { abrirFicha(+ver.closest('.tarjeta').getAttribute('data-i'), ver); return; }
      var b = e.target.closest('.tarjeta__mas');
      if (!b) return;
      alternarEnLista(productos[+b.closest('.tarjeta').getAttribute('data-i')].nombre);
    });

    // Ficha de cada producto (con enlace propio: #p-nombre-del-archivo)
    var ficha = $('#ficha');
    var fichaActual = -1, volverA = null;
    function slug(p) { return p.foto.split('/').pop().replace(/\.[a-z]+$/i, ''); }
    function enlaceDe(p) { return location.href.split('#')[0] + '#p-' + slug(p); }
    function botonListaFicha() {
      if (!(fichaActual >= 0)) return;
      var b = $('#fichaLista');
      var si = miLista.indexOf(productos[fichaActual].nombre) !== -1;
      b.setAttribute('aria-pressed', String(si));
      $('span', b).textContent = si ? 'En mi lista' : 'Añadir a mi lista';
      $('use', b).setAttribute('href', si ? '#i-listo' : '#i-mas');
    }
    function abrirFicha(i, origen) {
      if (!ficha || typeof ficha.showModal !== 'function') {
        window.open(wa('Hola, quiero información sobre ' + productos[i].nombre), '_blank');
        return;
      }
      var p = productos[i];
      fichaActual = i;
      if (origen) volverA = origen;
      var img = $('#fichaImg');
      img.src = p.foto;
      img.alt = 'Envase de ' + p.nombre;
      $('#fichaCat').textContent = p.categoria;
      $('#fichaNombre').textContent = p.nombre;
      $('#fichaTipo').textContent = p.tipo;
      $('#fichaMarca').innerHTML = p.marca ? 'Marca: <b>' + esc(p.marca) + '</b>' : '';
      $('#fichaDesc').textContent = p.descripcion || p.tipo;
      $('#fichaUsos').innerHTML = (p.usos || []).map(function (u) { return '<li>' + esc(u) + '</li>'; }).join('');
      $('#fichaDatos').innerHTML = (p.datos || []).map(function (d) { return '<li>' + esc(d) + '</li>'; }).join('');
      $('#fichaWa').href = wa('Hola, quiero información sobre ' + p.nombre);
      $('#fichaCompartir span').textContent = 'Compartir';
      botonListaFicha();
      var caja = $('.ficha__caja', ficha);
      if (ficha.open) {
        caja.classList.remove('cambia'); void caja.offsetWidth; caja.classList.add('cambia');
      } else {
        caja.classList.remove('cambia');
        ficha.showModal();
      }
      $('.ficha__info', ficha).scrollTop = 0;
      try { history.replaceState(null, '', '#p-' + slug(p)); } catch (e) {}
    }
    if (ficha && typeof ficha.showModal === 'function') {
      ficha.addEventListener('close', function () {
        fichaActual = -1;
        try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
        if (volverA && document.contains(volverA)) volverA.focus();
      });
      ficha.addEventListener('click', function (e) { if (e.target === ficha) ficha.close(); });
      $('#fichaCerrar').addEventListener('click', function () { ficha.close(); });
      $('#fichaAnt').addEventListener('click', function () { abrirFicha((fichaActual - 1 + productos.length) % productos.length); });
      $('#fichaSig').addEventListener('click', function () { abrirFicha((fichaActual + 1) % productos.length); });
      $('#fichaLista').addEventListener('click', function () { alternarEnLista(productos[fichaActual].nombre); });
      $('#fichaCompartir').addEventListener('click', function () {
        var p = productos[fichaActual], url = enlaceDe(p), txt = $('#fichaCompartir span');
        if (navigator.share) {
          navigator.share({ title: p.nombre + ' | El Labrador', text: p.nombre + ' en Agroinversiones El Labrador, Lagunillas:', url: url }).catch(function () {});
        } else if (navigator.clipboard) {
          navigator.clipboard.writeText(url).then(function () {
            txt.textContent = 'Enlace copiado';
            setTimeout(function () { txt.textContent = 'Compartir'; }, 2200);
          });
        }
      });
      // Si llegan con el enlace de un producto, se abre su ficha
      var m = /^#p-(.+)$/.exec(location.hash);
      if (m) {
        for (var i = 0; i < productos.length; i++) {
          if (slug(productos[i]) === decodeURIComponent(m[1])) {
            var t = tarjetas[i];
            setTimeout(function () { t.scrollIntoView({ block: 'center' }); abrirFicha(+t.getAttribute('data-i'), $('[data-ver]', t)); }, 60);
            break;
          }
        }
      }
    }
    items.addEventListener('click', function (e) {
      var b = e.target.closest('[data-quitar]');
      if (!b) return;
      var k = miLista.indexOf(b.getAttribute('data-quitar'));
      if (k !== -1) miLista.splice(k, 1);
      guardar();
      pintarLista(false);
      if (miLista.length) pastilla.focus();
    });
    pastilla.addEventListener('click', function () { abrirHoja(hoja.hidden); });
    cerrarHoja.addEventListener('click', function () { abrirHoja(false); pastilla.focus(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !hoja.hidden) { abrirHoja(false); pastilla.focus(); } });
    document.addEventListener('click', function (e) { if (!hoja.hidden && !caja.contains(e.target)) abrirHoja(false); });

    aplicar();
    pintarLista(false);
  });

  /* 6. Flechas de la tira del galpón */
  seguro('galpon', function () {
    var tira = $('#tira');
    if (!tira) return;
    var flechas = $$('[data-mover]');
    function paso() { var li = $('li', tira); return li ? li.getBoundingClientRect().width + 20 : 300; }
    function estadoFlechas() {
      var max = tira.scrollWidth - tira.clientWidth - 2;
      flechas.forEach(function (f) {
        f.disabled = f.getAttribute('data-mover') === '-1' ? tira.scrollLeft <= 2 : tira.scrollLeft >= max;
      });
    }
    flechas.forEach(function (f) {
      f.addEventListener('click', function () {
        tira.scrollBy({ left: +f.getAttribute('data-mover') * paso() * 2, behavior: quieto ? 'auto' : 'smooth' });
      });
    });
    tira.addEventListener('scroll', function () { window.requestAnimationFrame(estadoFlechas); }, { passive: true });
    window.addEventListener('resize', estadoFlechas);
    estadoFlechas();
  });

  /* 7. WhatsApp flotante: aparece al pasar la portada */
  seguro('flotante', function () {
    var f = $('#flotante'), portada = $('#inicio');
    if (!f) return;
    if (!portada || !('IntersectionObserver' in window)) { f.classList.add('ver'); return; }
    new IntersectionObserver(function (e) {
      f.classList.toggle('ver', !e[0].isIntersecting);
    }, { rootMargin: '-40% 0px 0px 0px' }).observe(portada);
  });

  /* 8. Profundidad de los productos al mover el mouse (solo computadora) */
  seguro('profundidad', function () {
    if (quieto || !mouse) return;
    var portada = $('#inicio'), escena = $('#escena');
    if (!portada || !escena) return;
    var capas = $$('[data-prof]', escena);
    var sol = $('.escena__sol', escena);
    var x = 0, y = 0, cx = 0, cy = 0, corriendo = false;
    function cuadro() {
      cx += (x - cx) * 0.08;
      cy += (y - cy) * 0.08;
      capas.forEach(function (c) {
        var k = +c.getAttribute('data-prof');
        c.style.transform = 'translate3d(' + (cx * k).toFixed(2) + 'px,' + (cy * k * 0.6).toFixed(2) + 'px,0)';
      });
      if (sol) sol.style.translate = (cx * -6).toFixed(2) + 'px ' + (cy * -4).toFixed(2) + 'px';
      if (Math.abs(x - cx) > 0.001 || Math.abs(y - cy) > 0.001) window.requestAnimationFrame(cuadro);
      else corriendo = false;
    }
    function pedir() { if (!corriendo) { corriendo = true; window.requestAnimationFrame(cuadro); } }
    portada.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      x = e.clientX / window.innerWidth - 0.5;
      y = e.clientY / window.innerHeight - 0.5;
      pedir();
    });
    portada.addEventListener('pointerleave', function () { x = 0; y = 0; pedir(); });
  });

  /* 9. Año del pie */
  seguro('anio', function () {
    $$('[data-anio]').forEach(function (el) { el.textContent = new Date().getFullYear(); });
  });
})();
