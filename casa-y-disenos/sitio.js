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

  /* Muestrario: pared, sofá y cojines cambian en la misma foto, cada uno con su máscara */
  var quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function luma(hex) { var n = parseInt(hex.slice(1), 16); return (0.3 * (n >> 16) + 0.59 * (n >> 8 & 255) + 0.11 * (n & 255)) / 255; }
  todos('.muestrario').forEach(function (m) {
    var lienzo = m.querySelector('.mu-lienzo');
    var foto = lienzo.querySelector('img'), textura = lienzo.querySelector('.c-textura');
    var lum = {};
    (lienzo.dataset.lum || '').split(' ').forEach(function (p) { var a = p.split(':'); lum[a[0]] = Number(a[1]); });
    var elegido = { pared: 'Original', acabado: 'Pintura lisa', tapiz: 'Original', cojin: 'Original' };
    var color = { pared: 'none', tapiz: 'none', cojin: 'none' };
    var acabado = 'lisa', capas = {};
    function soltar(k) {
      (capas[k] || []).forEach(function (x) {
        x.classList.remove('ve');
        setTimeout(function () { if (x.parentNode) x.parentNode.removeChild(x); }, quieto ? 0 : 480);
      });
      capas[k] = [];
    }
    function mostrar(k, nuevas) {
      nuevas.forEach(function (x) { lienzo.insertBefore(x, textura); });
      capas[k] = nuevas;
      requestAnimationFrame(function () { requestAnimationFrame(function () { nuevas.forEach(function (x) { x.classList.add('ve'); }); }); });
    }
    /* Pared: dos capas (color y multiplicar) que entran juntas */
    function pared(hex) {
      if ((capas.pared && capas.pared[0] && capas.pared[0].dataset.c) === hex) return;
      soltar('pared');
      if (hex === 'none') return;
      mostrar('pared', ['c-color', 'c-mult'].map(function (c) {
        var s = d.createElement('span'); s.className = 'capa ' + c; s.dataset.c = hex; s.style.background = hex; return s;
      }));
    }
    /* Telas: copia en gris de la foto, llevada al brillo de la tela, y encima el color */
    function tela(obj, hex) {
      if ((capas[obj] && capas[obj][0] && capas[obj][0].dataset.c) === hex) return;
      soltar(obj);
      if (!hex || hex === 'none') return;
      var Ls = lum[obj] || 0.4, Lt = luma(hex);
      var k = Math.max(0.45, Math.min(1.5, Lt / Ls));
      var b = Math.max(0.05, 2 * (Lt - (Ls - 0.5) * k)), c = k / b;
      var s = d.createElement('span'); s.className = 'obj o-' + obj; s.dataset.c = hex;
      var img = d.createElement('img'); img.alt = ''; img.src = foto.currentSrc || foto.src;
      img.style.filter = 'grayscale(1) contrast(' + c.toFixed(3) + ') brightness(' + b.toFixed(3) + ')';
      var i = d.createElement('i'); i.style.background = hex;
      s.appendChild(img); s.appendChild(i);
      mostrar(obj, [s]);
    }
    function pintar() {
      pared(acabado === 'listones' ? 'none' : color.pared);
      tela('sofa', color.tapiz);
      var cj = color.cojin === 'none' ? [] : color.cojin.split(',');
      ['vino', 'tweed', 'terracota'].forEach(function (o, n) { tela(o, cj[n] || 'none'); });
      lienzo.setAttribute('data-acabado-act', acabado);
      todos('.paleta i', m).forEach(function (i) {
        var b = m.querySelector('[data-capa=' + i.dataset.p + '][aria-pressed=true]');
        var cs = [b.style.getPropertyValue('--c'), b.style.getPropertyValue('--c2'), b.style.getPropertyValue('--c3')].filter(Boolean);
        if (i.dataset.p === 'pared' && acabado === 'listones') cs = ['#B98B5C'];
        i.style.setProperty('--c', cs.length > 1 ? 'linear-gradient(90deg,' + cs[0] + ' 0 34%,' + cs[1] + ' 0 67%,' + cs[2] + ' 0)' : cs[0]);
      });
    }
    function resumir() {
      var o = function (v, f) { return v === 'Original' ? f : v.toLowerCase(); };
      var pared = acabado === 'listones' ? 'con listones de madera' : o(elegido.pared, 'original') + ' con ' + elegido.acabado.toLowerCase();
      var t = 'Pared ' + pared + ', sofá ' + o(elegido.tapiz, 'original') + ' y cojines ' + o(elegido.cojin, 'originales') + '.';
      m.querySelector('[data-resumen]').textContent = t;
      m.querySelector('[data-enviar]').href = wa('Hola, Casa & Diseños. Probé el muestrario de su página (colores referenciales) y me gustó esta combinación: ' + t + ' ¿Podemos cotizarla?');
    }
    var combos = todos('[data-combo]', m);
    function escoger(b, desdeCombo) {
      var capa = b.dataset.capa;
      marcar(todos('[data-capa=' + capa + ']', m), b);
      elegido[capa] = b.dataset.nombre; color[capa] = b.dataset.color;
      m.querySelector('[data-eleccion=' + capa + ']').textContent = b.dataset.nombre;
      if (!desdeCombo && capa === 'pared' && acabado === 'listones') ponerAcabado(m.querySelector('[data-acabado=lisa]'));
      if (!desdeCombo) marcar(combos, null);
    }
    function ponerAcabado(b) { marcar(todos('[data-acabado]', m), b); acabado = b.dataset.acabado; elegido.acabado = b.dataset.nombre; }
    todos('[data-capa]', m).forEach(function (b) {
      b.addEventListener('click', function () { escoger(b); pintar(); resumir(); });
    });
    todos('[data-acabado]', m).forEach(function (b) {
      b.addEventListener('click', function () { ponerAcabado(b); marcar(combos, null); pintar(); resumir(); });
    });
    /* Combinaciones sugeridas: pared | acabado | sofá | cojines */
    combos.forEach(function (b) {
      b.addEventListener('click', function () {
        var v = b.dataset.combo.split('|');
        ponerAcabado(m.querySelector('[data-acabado=' + v[1] + ']'));
        [['pared', v[0]], ['tapiz', v[2]], ['cojin', v[3]]].forEach(function (p) {
          var f = todos('[data-capa=' + p[0] + ']', m).filter(function (x) { return x.dataset.nombre === p[1]; })[0];
          if (f) escoger(f, true);
        });
        marcar(combos, b); pintar(); resumir();
      });
    });
    /* Puntos sobre la foto: cada toque pasa a la siguiente opción */
    todos('[data-ciclo]', m).forEach(function (p) {
      p.addEventListener('click', function () {
        var ops = todos('[data-capa=' + p.dataset.ciclo + ']', m);
        var i = ops.indexOf(m.querySelector('[data-capa=' + p.dataset.ciclo + '][aria-pressed=true]'));
        var sig = ops[(i + 1) % ops.length];
        escoger(sig); pintar(); resumir();
        var fila = sig.parentNode, r = sig.getBoundingClientRect(), rf = fila.getBoundingClientRect();
        if (fila.scrollTo) fila.scrollTo({ left: fila.scrollLeft + r.left - rf.left - 20, behavior: quieto ? 'auto' : 'smooth' });
      });
    });
    var comparar = m.querySelector('.comparar');
    if (comparar) comparar.addEventListener('click', function () {
      var on = comparar.getAttribute('aria-pressed') !== 'true';
      comparar.setAttribute('aria-pressed', String(on));
      comparar.textContent = on ? 'Ver mi combinación' : 'Ver la original';
      lienzo.classList.toggle('original', on);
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

  /* Cinta de servicios y clientes: se puede pausar */
  todos('.cinta-pausa').forEach(function (b) {
    b.addEventListener('click', function () {
      var on = b.getAttribute('aria-pressed') !== 'true';
      b.setAttribute('aria-pressed', String(on));
      b.setAttribute('aria-label', on ? 'Reanudar el movimiento de la cinta' : 'Pausar el movimiento de la cinta');
      b.closest('.cinta').classList.toggle('quieta', on);
    });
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
      img.classList.remove('cambia'); void img.offsetWidth; img.classList.add('cambia');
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
    var anterior = '', mostrado = 0, giro = 0, salida = f.querySelector('[data-total]');
    /* El total sube o baja contando hasta el nuevo valor */
    var contar = function (total) {
      cancelAnimationFrame(giro);
      if (!total) { mostrado = 0; salida.textContent = 'A cotizar'; return; }
      if (quieto || !mostrado || mostrado === total) { mostrado = total; salida.textContent = dinero(total); return; }
      var desde = mostrado, t0 = performance.now();
      salida.classList.remove('cuenta'); void salida.offsetWidth; salida.classList.add('cuenta');
      var paso = function (t) {
        var p = Math.min(1, (t - t0) / 450), e = 1 - Math.pow(1 - p, 3);
        mostrado = desde + (total - desde) * e; salida.textContent = dinero(mostrado);
        if (p < 1) giro = requestAnimationFrame(paso); else mostrado = total;
      };
      giro = requestAnimationFrame(paso);
    };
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
      contar(total);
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
