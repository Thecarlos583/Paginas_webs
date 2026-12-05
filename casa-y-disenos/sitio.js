(function () {
  var d = document, raiz = d.documentElement;
  var TEL = '584248241470';
  raiz.classList.add('js');
  function todos(s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); }
  function wa(t) { return 'https://wa.me/' + TEL + '?text=' + encodeURIComponent(t); }
  function marcar(lista, b) { lista.forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); }
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) d.body.classList.add('entra');

  /* Portada: su video solo en pantallas grandes y sin ahorro de datos */
  var v = d.querySelector('.portada video');
  var ahorro = navigator.connection && navigator.connection.saveData;
  if (v && matchMedia('(min-width: 1060px)').matches && !ahorro && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    v.src = v.dataset.src;
    v.addEventListener('playing', function () { v.classList.add('listo'); }, { once: true });
    var p = v.play(); if (p && p.catch) p.catch(function () {});
    d.addEventListener('visibilitychange', function () { if (d.hidden) v.pause(); else v.play().catch(function () {}); });
  }

  /* Muestrario: la pared cambia en la foto; las telas se escogen en el tablero */
  todos('.muestrario').forEach(function (m) {
    var lienzo = m.querySelector('.mu-lienzo');
    var elegido = { pared: 'Original', acabado: 'Pintura lisa', tapiz: 'Lino arena', cojin: 'Vino y tweed' };
    var color = { pared: 'none', tapiz: '#CDBFA9', cojin: '#7A2430' };
    var acabado = 'lisa';
    function pintar() {
      var c = color.pared, tinta = c !== 'none' && acabado !== 'listones';
      lienzo.classList.toggle('tinta', tinta);
      todos('[data-tinte]', lienzo).forEach(function (x) { x.style.background = tinta ? c : 'transparent'; });
      lienzo.setAttribute('data-acabado-act', acabado);
      todos('.paleta i', m).forEach(function (i) {
        var k = i.dataset.p, val = color[k];
        i.style.setProperty('--c', k === 'pared' && acabado === 'listones' ? '#B98B5C' : (val === 'none' ? '#D8D2C8' : val));
      });
    }
    function resumir() {
      var pared = acabado === 'listones' ? 'con listones de madera' :
        (elegido.pared === 'Original' ? 'original' : elegido.pared.toLowerCase()) + ' con ' + elegido.acabado.toLowerCase();
      var t = 'Pared ' + pared + ', sofá ' + elegido.tapiz.toLowerCase() + ' y cojines ' + elegido.cojin.toLowerCase() + '.';
      m.querySelector('[data-resumen]').textContent = t;
      m.querySelector('[data-enviar]').href = wa('Hola, Casa & Diseños. Probé el muestrario de su página (colores referenciales) y me gustó esta combinación: ' + t + ' ¿Podemos cotizarla?');
    }
    todos('[data-capa]', m).forEach(function (b) {
      b.addEventListener('click', function () {
        var capa = b.dataset.capa;
        marcar(todos('[data-capa=' + capa + ']', m), b);
        elegido[capa] = b.dataset.nombre; color[capa] = b.dataset.color;
        m.querySelector('[data-eleccion=' + capa + ']').textContent = b.dataset.nombre;
        if (capa === 'pared' && acabado === 'listones') { acabado = 'lisa'; elegido.acabado = 'Pintura lisa'; marcar(todos('[data-acabado]', m), m.querySelector('[data-acabado=lisa]')); }
        pintar(); resumir();
      });
    });
    todos('[data-acabado]', m).forEach(function (b) {
      b.addEventListener('click', function () {
        marcar(todos('[data-acabado]', m), b);
        acabado = b.dataset.acabado; elegido.acabado = b.dataset.nombre; pintar(); resumir();
      });
    });
    todos('[data-luz]', m).forEach(function (b) {
      b.addEventListener('click', function () {
        marcar(todos('[data-luz]', m), b);
        lienzo.setAttribute('data-hora', b.dataset.luz);
      });
    });
    pintar(); resumir();
  });

  /* Pestañas */
  todos('[data-pestanas]').forEach(function (c) {
    var tabs = todos('[role=tab]', c);
    function abrir(t) {
      tabs.forEach(function (x) {
        var si = x === t;
        x.setAttribute('aria-selected', String(si)); x.tabIndex = si ? 0 : -1;
        d.getElementById(x.getAttribute('aria-controls')).hidden = !si;
      });
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { abrir(t); });
      t.addEventListener('keydown', function (e) {
        var p = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (!p) return;
        var s = tabs[(i + p + tabs.length) % tabs.length]; abrir(s); s.focus();
      });
    });
    abrir(tabs[0]);
  });

  todos('[data-pasos] button').forEach(function (b) {
    b.addEventListener('click', function () { marcar(todos('[data-pasos] button'), b); });
  });

  /* Menú: se cierra al tocar fuera */
  d.addEventListener('click', function (e) {
    var m = d.querySelector('.menu[open]');
    if (m && !m.contains(e.target)) m.open = false;
  });

  /* Galería */
  var visor = d.querySelector('.visor');
  if (visor) {
    var minis = todos('[data-visor]'), actual = 0;
    var visibles = function () { return minis.filter(function (m) { return !m.hidden; }); };
    var ver = function (i) {
      var v = visibles(); actual = (i + v.length) % v.length;
      var img = visor.querySelector('img');
      img.src = v[actual].dataset.visor; img.alt = v[actual].querySelector('img').alt;
      visor.querySelector('span').textContent = (actual + 1) + ' de ' + v.length;
    };
    minis.forEach(function (m) { m.addEventListener('click', function () { ver(visibles().indexOf(m)); visor.showModal(); }); });
    visor.querySelector('[data-cerrar]').addEventListener('click', function () { visor.close(); });
    todos('[data-paso]', visor).forEach(function (b) { b.addEventListener('click', function () { ver(actual + Number(b.dataset.paso)); }); });
    visor.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') ver(actual + 1); if (e.key === 'ArrowLeft') ver(actual - 1); });
    todos('[data-filtro]').forEach(function (b) {
      b.addEventListener('click', function () {
        marcar(todos('[data-filtro]'), b);
        minis.forEach(function (m) { m.hidden = b.dataset.filtro !== 'todo' && m.dataset.grupo !== b.dataset.filtro; });
      });
    });
  }

  /* Presupuesto */
  var f = d.querySelector('[data-cotiza]');
  if (f) {
    var q = new URLSearchParams(location.search);
    todos('input[name=tipo]', f).forEach(function (r) { if (r.value === q.get('tipo')) r.checked = true; });
    if (q.get('zona')) f.elements.zona.value = q.get('zona');
    if (!f.elements.zona.value) f.elements.zona.selectedIndex = 0;
    var nombres = { cocina: 'Cocinas', remodelacion: 'Remodelaciones', comercial: 'Comercial', industrial: 'Industrial' };
    var dinero = function (n) { return 'US$ ' + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); };
    var anterior = '';
    var calcular = function () {
      var tipo = f.querySelector('input[name=tipo]:checked').value;
      var conPrecio = tipo === 'cocina' || tipo === 'remodelacion';
      todos('[data-solo]', f).forEach(function (x) { x.hidden = x.dataset.solo.split(' ').indexOf(tipo) < 0; });
      var unidad = tipo === 'remodelacion' ? 'metros cuadrados' : 'metros lineales';
      f.querySelector('[data-unidad]').textContent = tipo === 'remodelacion' ? 'Metros cuadrados del espacio' : 'Metros lineales de mobiliario';
      if (anterior && anterior !== tipo && conPrecio) f.elements.medida.value = 3;
      anterior = tipo;
      var medida = Math.min(500, Math.max(0, parseFloat(f.elements.medida.value) || 0));
      var nivel = conPrecio ? f.querySelector('input[name=nivel-' + tipo + ']:checked') : null;
      var total = nivel ? nivel.value * medida : 0;
      var r = {
        tipo: nombres[tipo], nivel: nivel ? nivel.dataset.n : 'Según alcance',
        medida: conPrecio ? (medida ? String(medida).replace('.', ',') + ' ' + unidad : 'Por indicar') : 'Por levantar',
        zona: f.elements.zona.value
      };
      Object.keys(r).forEach(function (k) { f.querySelector('[data-r=' + k + ']').textContent = r[k]; });
      f.querySelector('[data-total]').textContent = total ? dinero(total) : 'A cotizar';
      f.querySelector('[data-rango]').textContent = total ? 'Rango referencial: ' + dinero(total * 0.85) + ' a ' + dinero(total * 1.15) :
        conPrecio ? 'Indique la medida para ver el estimado' : 'El equipo la revisa con usted';
      var nombre = f.elements.nombre.value.trim(), det = f.elements.detalle.value.trim();
      f.querySelector('[data-enviar]').href = wa('Hola, Casa & Diseños.' + (nombre ? ' Soy ' + nombre + '.' : '') +
        ' Quisiera un presupuesto.\nTrabajo: ' + r.tipo + '\nAcabado: ' + r.nivel + '\nMedida: ' + r.medida + '\nZona: ' + r.zona +
        (total ? '\nEstimado orientativo visto en la página: ' + dinero(total) : '') + (det ? '\nDetalles: ' + det : ''));
    };
    f.addEventListener('input', calcular);
    f.addEventListener('change', calcular);
    f.addEventListener('submit', function (e) { e.preventDefault(); });
    calcular();
  }
})();
