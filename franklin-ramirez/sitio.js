(function () {
  var mesa = document.querySelector('.mesa'), rango = document.getElementById('corte'), anim = 0;
  var vistas = document.querySelectorAll('[data-ver]');
  function poner(v) {
    mesa.style.setProperty('--corte', v + '%');
    rango.value = Math.round(v);
    rango.setAttribute('aria-valuetext', Math.round(v) + ' por ciento construido');
    vistas.forEach(function (b) { b.setAttribute('aria-pressed', String(Math.abs(+b.dataset.ver - v) < 1)); });
  }
  function parar() { cancelAnimationFrame(anim); }
  function ir(destino, ms) {
    parar();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return poner(destino);
    var desde = +rango.value, t0 = null;
    anim = requestAnimationFrame(function paso(t) {
      if (t0 === null) t0 = t;
      var k = Math.min(1, (t - t0) / ms), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      poner(desde + (destino - desde) * e);
      if (k < 1) anim = requestAnimationFrame(paso);
    });
  }
  rango.addEventListener('input', function () { parar(); poner(+rango.value); });
  vistas.forEach(function (b) { b.addEventListener('click', function () { ir(+b.dataset.ver, 700); }); });
  /* presentación al cargar, una sola vez: parte del plano y llega a la mitad */
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) { poner(0); setTimeout(function () { ir(58, 1500); }, 350); }
  else poner(50);

  var botones = document.querySelectorAll('.area-b');
  botones.forEach(function (b) {
    b.addEventListener('click', function () {
      botones.forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });
      document.querySelectorAll('.area').forEach(function (a) { a.classList.toggle('on', a.id === 'area-' + b.dataset.area); });
      var v = document.querySelector('.area-vista'), r = v.getBoundingClientRect();
      if (r.top > innerHeight * .6) v.scrollIntoView({ block: 'nearest' });
    });
  });

  document.querySelectorAll('.zonas-l a').forEach(function (a) {
    var p = document.querySelector('.punto[data-p="' + a.dataset.p + '"]');
    ['pointerenter', 'focus', 'pointerdown'].forEach(function (ev) { a.addEventListener(ev, function () { p.classList.add('on'); }); });
    ['pointerleave', 'blur'].forEach(function (ev) { a.addEventListener(ev, function () { p.classList.remove('on'); }); });
  });

  document.querySelectorAll('form[data-wa]').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var d = new FormData(f), t = 'Hola, quiero consultar un proyecto.';
      if (d.get('nombre')) t += '\nMi nombre: ' + d.get('nombre');
      t += '\nÁrea: ' + d.get('area') + '\nLugar: ' + d.get('zona');
      if (d.get('idea')) t += '\nIdea: ' + d.get('idea');
      window.open('https://wa.me/584147445040?text=' + encodeURIComponent(t), '_blank', 'noopener');
    });
  });
})();
