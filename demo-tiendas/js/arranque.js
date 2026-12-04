// Enrutador de las dos caras, selector de arriba y arranque.
'use strict';

const SECCIONES = [['inicio', 'Inicio', 'inicio'], ['pedidos', 'Pedidos', 'pedidos'], ['inventario', 'Inventario', 'inventario'], ['clientes', 'Clientes', 'clientes'], ['mas', 'Más', 'mas']];
const ultimaRuta = { tienda: '#/t', panel: '#/p/inicio' };

function leerRuta() {
  const partes = location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
  const lado = partes[0] === 'p' ? 'panel' : 'tienda';
  const vista = partes[1] || (lado === 'panel' ? 'inicio' : 'portada');
  return { lado, vista, arg: partes[2] || '' };
}

function cabTienda() {
  const n = suma(E.carrito, (x) => x.cant);
  const R = RUBROS[NEG.rubro];
  const actual = leerRuta().vista;
  const enlaces = [['portada', 'Inicio', '#/t'], ['catalogo', 'Catálogo', '#/t/catalogo']].concat(E.evento ? [['eventos', 'Eventos', '#/t/eventos']] : []).concat([['carrito', 'Mi pedido', '#/t/carrito']]);
  return `<header class="t-cab">
    <div class="t-cab-in">
      <a class="t-marca" href="#/t"><span class="mono" aria-hidden="true">${esc(iniciales(NEG.nombre))}</span>
        <span class="t-marca-txt"><strong>${esc(NEG.nombre)}</strong><small>${esc(mayus(R.nombre))}${NEG.ciudad ? ' · ' + esc(NEG.ciudad) : ''}</small></span></a>
      <a class="t-carro-cab" href="#/t/carrito" aria-label="Mi pedido, ${n} artículos">${icono('carrito')}${n ? `<span class="cuenta">${n}</span>` : ''}</a>
    </div>
    <nav class="t-nav" aria-label="Secciones de la tienda">${enlaces.map(([k, t, h]) => `<a href="${h}" ${k === actual || (k === 'catalogo' && actual === 'p') || (k === 'carrito' && actual === 'datos') ? 'aria-current="page"' : ''}>${t}</a>`).join('')}</nav>
  </header>
  ${E.mayor ? `<div class="franja-mayor">Está viendo precios al mayor <button type="button" data-a="mayor-off">Ver al detal</button></div>` : ''}`;
}
function cabPanel() {
  const t = tasa();
  return `<header class="cab"><div class="cab-in">
    <div class="marca"><span class="mono" aria-hidden="true">${esc(iniciales(NEG.nombre))}</span>
      <div class="marca-txt"><strong>${esc(NEG.nombre)}</strong><small>Panel del negocio</small></div></div>
    <button class="chip-tasa" type="button" data-a="tasa" aria-label="Tasa del día">${t ? `<small>Tasa del día</small><b>Bs ${fmt(t, 2)}</b>` : '<small>Tasa del día</small><b>Escribir</b>'}</button>
  </div></header>`;
}
function seccionPanel(v) {
  if (v === 'pedido') return 'pedidos';
  if (v === 'cliente') return 'clientes';
  if (['productos', 'evento', 'ajustes', 'categorias'].includes(v)) return 'mas';
  return SECCIONES.some(([k]) => k === v) ? v : 'inicio';
}
function pintarBarra(sec) {
  const nuevos = E.pedidos.filter((p) => p.estado === 'nuevo').length;
  document.getElementById('barra').innerHTML = SECCIONES.map(([k, t, ic]) =>
    `<a href="#/p/${k}" class="${k === sec ? 'activa' : ''}" ${k === sec ? 'aria-current="page"' : ''}>${icono(ic)}<span>${t}</span>${k === 'pedidos' && nuevos ? `<span class="cuenta">${nuevos}</span>` : ''}</a>`).join('');
}
function pintarFlota(vista) {
  const f = document.getElementById('flota');
  const n = suma(E.carrito, (x) => x.cant);
  const ocultar = !n || ['carrito', 'datos', 'listo', 'comprobante'].includes(vista);
  f.classList.toggle('oculto', ocultar);
  if (ocultar) return;
  const t = totalCarrito();
  f.innerHTML = `<span class="f-txt"><b>${n} ${n === 1 ? 'artículo' : 'artículos'} · ${usd(t)}</b><small>${tasa() ? bs(aBs(t)) : 'Total del pedido'}</small></span><span class="f-ir">Ver pedido ${icono('sig')}</span>`;
}
function pintarCambio(lado) {
  const c = document.getElementById('cambio');
  c.dataset.lado = lado;
  c.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lado === lado)));
  const nuevos = E.pedidos.filter((p) => p.estado === 'nuevo').length;
  const cu = document.getElementById('cuenta-nuevos');
  cu.textContent = nuevos; cu.classList.toggle('oculto', !nuevos);
}

let rutaPrevia = '';
function pintar() {
  const { lado, vista, arg } = leerRuta();
  const clave = (lado === 'panel' ? 'p/' : 't/') + vista;
  const v = VISTAS[clave] || (lado === 'panel' ? VISTAS['p/inicio'] : VISTAS['t/portada']);
  ultimaRuta[lado] = location.hash || '#/t';
  document.body.classList.toggle('lado-tienda', lado === 'tienda');
  document.body.classList.toggle('lado-panel', lado === 'panel');
  const cambio = location.hash !== rutaPrevia;
  const y = window.scrollY;
  const cuerpo = v(arg);
  document.getElementById('lado').innerHTML = lado === 'panel'
    ? `${cabPanel()}<main class="p-main${cambio ? ' entrar' : ''}" id="vista" tabindex="-1">${cuerpo}</main>`
    : `${cabTienda()}<main class="t-main${cambio ? ' entrar' : ''}" id="vista" tabindex="-1">${cuerpo}</main>`;
  document.getElementById('barra').classList.toggle('oculto', lado !== 'panel');
  if (lado === 'panel') pintarBarra(seccionPanel(vista)); else document.getElementById('flota').classList.add('oculto');
  if (lado === 'tienda') pintarFlota(vista);
  pintarCambio(lado);
  rutaPrevia = location.hash;
  if (cambio) window.scrollTo(0, 0); else window.scrollTo(0, y);
  if (VISTAS[clave + ':despues']) VISTAS[clave + ':despues'](arg);
}
const refrescar = () => pintar();

/* ================= Eventos de la página ================= */
document.addEventListener('click', (ev) => {
  const lado = ev.target.closest('#cambio [data-lado]');
  if (lado) { const l = lado.dataset.lado; ir(ultimaRuta[l] || (l === 'panel' ? '#/p/inicio' : '#/t')); return; }
  const el = ev.target.closest('[data-a]');
  if (el && ACC[el.dataset.a]) { ev.preventDefault(); ACC[el.dataset.a](el, ev); }
});
document.addEventListener('change', (ev) => { const el = ev.target.closest('[data-c]'); if (el && CAMBIOS[el.dataset.c]) CAMBIOS[el.dataset.c](el, ev); });
document.addEventListener('input', (ev) => { const el = ev.target.closest('[data-i]'); if (el && CAMBIOS[el.dataset.i]) CAMBIOS[el.dataset.i](el, ev); });
window.addEventListener('hashchange', pintar);
ACC.tasa = () => hojaTasa();

async function arrancar() {
  document.documentElement.dataset.tema = NEG.tema;
  document.title = NEG.nombre;
  const corto = NEG.nombre.replace(/^(tienda|inversiones|comercial)\s+/i, '').slice(0, 24);
  document.querySelector('meta[name="apple-mobile-web-app-title"]').setAttribute('content', corto);
  if (!TASA) await actualizarTasa();
  await cargar();
  pintar();
  if (TASA && TASA.fecha !== hoy()) actualizarTasa().then((ok) => { if (ok) refrescar(); });
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
}
arrancar().catch((err) => {
  document.getElementById('lado').innerHTML = `<p class="vacio">No se pudo abrir la demostración en este navegador (${esc(err && err.message || err)}). Pruebe con Chrome o Safari.</p>`;
});
