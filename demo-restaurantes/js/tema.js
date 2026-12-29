// Clásico y en el <head>: pone los colores guardados del negocio antes de pintar, para que no parpadee.
(function () {
  'use strict';
  function luz(h) { var c = [1, 3, 5].map(function (i) { var v = parseInt(h.substr(i, 2), 16) / 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; }
  function contraste(a, b) { var x = luz(a), y = luz(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  function sobre(h) { return contraste(h, '#FFFFFF') >= 4.5 || contraste(h, '#FFFFFF') >= contraste(h, '#000000') ? '#FFFFFF' : '#000000'; }
  window.ponerTema = function (c) {
    var s = document.documentElement.style, ok = /^#[0-9a-f]{6}$/i;
    if (!c || !ok.test(c.fondo) || !ok.test(c.marca) || !ok.test(c.acento) || !ok.test(c.dorado)) return;
    var tinta = sobre(c.fondo);
    s.setProperty('--fondo', c.fondo); s.setProperty('--tinta', tinta);
    s.setProperty('--marca', c.marca); s.setProperty('--sobre-marca', sobre(c.marca));
    s.setProperty('--acento', c.acento); s.setProperty('--sobre-acento', contraste(c.acento, '#000000') >= 4.5 ? '#000000' : '#FFFFFF');
    // Acento como letra: solo si se lee sobre el fondo
    s.setProperty('--dorado', contraste(c.dorado, c.fondo) >= 4.5 ? c.dorado : tinta);
    document.documentElement.style.colorScheme = tinta === '#FFFFFF' ? 'dark' : 'light';
    var m = document.querySelector('meta[name=theme-color]'); if (m) m.content = c.fondo;
  };
  try {
    var q = new URLSearchParams(location.search), clave = q.get('n') ? '' : q.get('negocio') || 'ejemplo';
    var g = clave && localStorage.getItem('dr-tema-' + clave);
    if (g) window.ponerTema(JSON.parse(g));
  } catch (e) { /* sin guardado */ }
})();
