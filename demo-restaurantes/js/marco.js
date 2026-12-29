// Lo que rodea a todas las páginas: aviso, selector de vista, encabezado, barra de abajo, pie e instalación.
import * as D from './datos.js';
import { usd } from './dinero.js';
import { $, aviso, hoja, html, icono, pintar } from './util.js';
import { cifra } from './mover.js';

const PAGINAS = [['index.html', 'Inicio', 'inicio'], ['menu.html', 'Menú', 'menu'], ['promociones.html', 'Promociones', 'promo'], ['nosotros.html', 'Nosotros', ''], ['ubicacion.html', 'Ubicación y horario', 'lugar']];
const archivo = () => location.pathname.split('/').pop() || 'index.html';
export const enlace = D.conNegocio;

export function franja(lado) {
  const guardada = sessionStorage.getItem('dr-pagina');
  const cliente = guardada && PAGINAS.some((p) => p[0] === guardada) ? guardada : 'index.html';
  return html`<div class="franja"><p>Demostración. No es la página oficial del negocio</p>
    <nav class="lados" aria-label="Cambiar de vista"><a href="${enlace(cliente)}" ${lado === 'cliente' ? html`aria-current="true"` : ''}>Lo que ve su cliente</a><a href="${enlace('panel.html')}" ${lado === 'dueno' ? html`aria-current="true"` : ''}>Lo que ve usted</a></nav></div>`;
}
const marca = (n) => html`<a class="marca" href="${enlace('index.html')}">${n.logo ? html`<img src="${n.logo.src}" width="52" height="52" alt="">` : ''}<span>${n.nombre}</span></a>`;

export async function montar({ titulo }) {
  const n = await D.negocio();
  window.ponerTema(n.colores);
  document.title = titulo ? `${titulo}. ${n.nombre}, demostración` : `${n.nombre}, demostración`;
  const yo = archivo();
  sessionStorage.setItem('dr-pagina', yo);
  const cab = document.createElement('div'); cab.className = 'arriba';
  pintar(cab, html`${franja('cliente')}<header class="cabecera">${marca(n)}<nav aria-label="Principal">${PAGINAS.map(([u, t]) => html`<a href="${enlace(u)}" ${u === yo ? html`aria-current="page"` : ''}>${t}</a>`)}</nav><a class="btn pedir" href="${enlace('menu.html')}" data-pedir><span data-barra-txt>Pedir</span></a></header>`);
  document.body.prepend(cab);
  const pie = document.createElement('footer'); pie.className = 'pie';
  pintar(pie, html`<div class="pie-in"><p class="pie-nombre">${n.nombre}</p><nav aria-label="Pie">${PAGINAS.map(([u, t]) => html`<a href="${enlace(u)}">${t}</a>`)}<a href="${enlace('recorrido.html')}">Recorrido de la demostración</a></nav>
    <p>Demostración. No es la página oficial del negocio. Los pedidos y los cambios se guardan en este aparato y no llegan a otro teléfono.</p>
    <p>Las fotos de pizzas son de referencia, no son platos del negocio. ${n.fotoCine?.credito || ''}. ${n.fotoLugar?.credito || ''}</p>
    <button type="button" class="btn suave" data-instalar hidden>${icono('descargar')} Instalar aplicación</button></div>`);
  document.body.append(pie);
  const barra = document.createElement('nav'); barra.className = 'barra'; barra.setAttribute('aria-label', 'Accesos');
  const b = (u, t, i) => html`<a href="${enlace(u)}" ${u === yo ? html`aria-current="page"` : ''}>${icono(i)}<span>${t}</span></a>`;
  pintar(barra, html`${b('index.html', 'Inicio', 'inicio')}${b('menu.html', 'Menú', 'menu')}<a class="barra-pedido" href="${enlace('menu.html')}" data-pedir>${icono('bolsa')}<span data-barra-txt>Pedir</span></a>${b('promociones.html', 'Promos', 'promo')}${b('ubicacion.html', 'Ubicación', 'lugar')}`);
  document.body.append(barra);
  const contar = async () => {
    const c = await D.cuenta();
    document.body.classList.toggle('con-pedido', c.unidades > 0);
    document.querySelectorAll('[data-pedir]').forEach((a) => {
      a.href = enlace('menu.html', c.unidades ? '#pedido' : '');
      cifra(a.querySelector('[data-barra-txt]'), c.unidades ? (a.matches('.pedir') ? 'Mi pedido, ' : '') + usd(c.subtotal) : 'Pedir');
      a.dataset.n = c.unidades || '';
      a.setAttribute('aria-label', c.unidades ? `Ver mi pedido, ${c.unidades} en total, ${usd(c.subtotal)}` : 'Pedir');
    });
  };
  await D.abrir(); await contar();
  D.alCambiar((q) => { if (q !== 'pedidos') contar(); });
  D.tasaAlDia();
  instalable(); servicio();
  return n;
}

/* ---------- Instalar ---------- */
let pedirInstalar = null;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); pedirInstalar = e; });
export function instalable() {
  const b = $('[data-instalar]'); if (!b) return;
  if (matchMedia('(display-mode: standalone)').matches || navigator.standalone) return;
  b.hidden = false;
  b.onclick = async () => {
    if (pedirInstalar) { pedirInstalar.prompt(); await pedirInstalar.userChoice; pedirInstalar = null; return; }
    const ios = /iphone|ipad/i.test(navigator.userAgent);
    hoja('Instalar aplicación', ios ? html`<ol class="pasos"><li>Abra esta página en Safari.</li><li>Toque el botón de compartir.</li><li>Elija «Agregar a pantalla de inicio».</li></ol>` : html`<ol class="pasos"><li>Abra el menú del navegador, arriba a la derecha.</li><li>Elija «Instalar aplicación» o «Agregar a pantalla de inicio».</li></ol>`, { clase: 'chica' });
  };
}
/* ---------- Funciona sin internet y avisa si hay versión nueva ---------- */
export function servicio() {
  if (!('serviceWorker' in navigator)) return;
  navigator.serviceWorker.register('sw.js').then((r) => {
    r.addEventListener('updatefound', () => {
      const w = r.installing, habia = !!navigator.serviceWorker.controller;
      w?.addEventListener('statechange', () => { if (w.state === 'installed' && habia) aviso('Hay una versión nueva', { boton: 'Actualizar', accion: () => { navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true }); w.postMessage('ya'); } }); });
    });
  }).catch(() => {});
}
