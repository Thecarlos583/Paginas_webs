// Piezas pequeñas que comparten todas las pantallas.
const MAPA = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => MAPA[c]);
class Html { constructor(t) { this.t = t; } toString() { return this.t; } }
const parte = (v) => (v instanceof Html ? v.t : Array.isArray(v) ? v.map(parte).join('') : v === false || v === null || v === undefined ? '' : esc(v));
// html`...` escapa TODO lo que se le mete, menos otro html`...`. Nadie escribe innerHTML con texto suelto.
export const html = (p, ...v) => new Html(p.reduce((s, x, i) => s + x + (i < v.length ? parte(v[i]) : ''), ''));
export function pintar(el, h) { if (!(h instanceof Html)) throw new Error('Falta html``'); el.innerHTML = h.t; return el; }
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
export const reducido = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const sinTildes = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

const I = {
  inicio: '<path d="M3.5 11 12 4l8.5 7"/><path d="M6 9.5V20h12V9.5"/>',
  menu: '<path d="M5 4.5h11.5a2 2 0 0 1 2 2V20H7a2 2 0 0 1-2-2z"/><path d="M8.5 9h6.5M8.5 13h6.5"/>',
  bolsa: '<path d="M5.5 8h13l1 12h-15z"/><path d="M9 10.5V7a3 3 0 0 1 6 0v3.5"/>',
  promo: '<path d="M4 12.5V5h7.5L20 13.5 13 20.5z"/><circle cx="8.3" cy="9" r="1.2"/>',
  lugar: '<path d="M12 21s7-6.3 7-11.7a7 7 0 0 0-14 0C5 14.7 12 21 12 21z"/><circle cx="12" cy="9.3" r="2.4"/>',
  hoy: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.3V12l3.2 2"/>',
  pedidos: '<path d="M6 3.5h12v17l-3-1.8-3 1.8-3-1.8-3 1.8z"/><path d="M9 8.5h6M9 12.5h6"/>',
  clientes: '<circle cx="12" cy="8" r="3.6"/><path d="M5 20c.7-4 3.5-5.7 7-5.7s6.3 1.7 7 5.7"/>',
  mas: '<path d="M4.5 7h15M4.5 12h15M4.5 17h15"/>',
  sumar: '<path d="M12 5v14M5 12h14"/>', restar: '<path d="M5 12h14"/>', cerrar: '<path d="M6 6l12 12M18 6 6 18"/>',
  ok: '<path d="M5 12.5 10 17.5 19 7"/>', atras: '<path d="M14.5 5 7.5 12l7 7"/>', sig: '<path d="M9.5 5l7 7-7 7"/>',
  buscar: '<circle cx="11" cy="11" r="6.3"/><path d="m20 20-4.4-4.4"/>', editar: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  basura: '<path d="M5 7h14M10 7V4.5h4V7M7 7l1 13h8l1-13"/>', camara: '<path d="M4 8h4l1.5-2.5h5L16 8h4v11H4z"/><circle cx="12" cy="13" r="3.3"/>',
  wa: '<path d="M4 20l1.2-3.9A8 8 0 1 1 8 19z"/><path d="M9.2 8.6c.3 2.9 2.3 5 5.2 5.6l1.2-1.3-1.9-1-.9.8c-1-.5-1.8-1.3-2.3-2.3l.8-.9-1-1.9z"/>',
  moto: '<circle cx="6" cy="17" r="2.5"/><circle cx="18" cy="17" r="2.5"/><path d="M8.5 17h7l-2-8h-3M4 12h6l3 5M14 9l1-3h2.5"/>',
  tienda: '<path d="M4.5 10V20h15V10"/><path d="M3.5 9.5 5.5 4h13l2 5.5z"/><path d="M10 20v-5h4v5"/>',
  tasa: '<path d="M4 8h13l-3-3M20 16H7l3 3"/>', barras: '<path d="M5 20v-7M12 20V5M19 20v-10"/>', volver: '<path d="M4.5 12a7.5 7.5 0 1 0 2.3-5.4L4.5 9M4.5 4.5V9H9"/>',
  mitad: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17"/>', descargar: '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19.5h14"/>',
};
export const icono = (n) => new Html(`<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${I[n] || ''}</svg>`);

/* ---------- Origen de los datos: lo no confirmado se ve ---------- */
export const marcaOrigen = (o) => (o === 'ejemplo' ? html`<span class="marca-dato">Ejemplo</span>` : o === 'por confirmar' ? html`<span class="marca-dato">Por confirmar</span>` : '');

/* ---------- Horas y fechas ---------- */
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
export const fechaTexto = (dia) => { const [, m, d] = dia.split('-').map(Number); return `${d} de ${MESES[m - 1]}`; };
export const hora12 = (h) => { const [a, m] = h.split(':').map(Number); return `${a % 12 || 12}:${String(m).padStart(2, '0')} ${a < 12 ? 'a.m.' : 'p.m.'}`; };
export const horaDe = (iso) => { const d = new Date(iso); return hora12(`${d.getHours()}:${d.getMinutes()}`); };
export function hace(iso) {
  const m = Math.max(0, Math.round((Date.now() - new Date(iso)) / 60000));
  if (m < 1) return 'ahora mismo'; if (m < 60) return `hace ${m} min`;
  if (m < 1440) return `hace ${plural(Math.floor(m / 60), 'hora', 'horas')}`;
  return `hace ${plural(Math.floor(m / 1440), 'día', 'días')}`;
}
export function horarioResumido(dias) {
  const orden = [1, 2, 3, 4, 5, 6, 0].map((d) => dias.find((x) => x.dia === d)).filter(Boolean), grupos = [];
  for (const d of orden) {
    const t = d.cerrado ? 'Cerrado' : `${hora12(d.abre)} a ${hora12(d.cierra)}`, u = grupos.at(-1);
    if (u && u.t === t) u.hasta = d.dia; else grupos.push({ desde: d.dia, hasta: d.dia, t });
  }
  return grupos.map((g) => ({ dias: g.desde === g.hasta ? DIAS[g.desde] : `${DIAS[g.desde]} a ${DIAS[g.hasta].toLowerCase()}`, horas: g.t }));
}
export function abiertoAhora(dias) {
  const n = new Date(), hoy = dias.find((d) => d.dia === n.getDay());
  if (!hoy) return null;
  const m = n.getHours() * 60 + n.getMinutes(), aMin = (h) => { const [a, b] = h.split(':').map(Number); return a * 60 + b; };
  if (hoy.cerrado) return { abierto: false, texto: 'Hoy no abre' };
  if (m < aMin(hoy.abre)) return { abierto: false, texto: `Hoy abre a las ${hora12(hoy.abre)}` };
  if (m >= aMin(hoy.cierra)) return { abierto: false, texto: 'Ya cerró por hoy' };
  return { abierto: true, texto: `Abierto hasta las ${hora12(hoy.cierra)}` };
}

/* ---------- Fotos ---------- */
// Las de internet piden el ancho justo. Con crossorigin quedan guardadas para abrir sin señal.
export function fuenteFoto(src, ancho) {
  if (src.includes('images.unsplash.com')) return `${src}?w=${ancho}&q=70&auto=format&fit=max`;
  return src.replace('{w}', ancho > 960 ? 1280 : 960);
}
// Foto recortada en círculo: circulo = [centro x, centro y, radio] en anchos de la foto original.
// Con previa (el tamaño en que ya se vio en la lista) la foto chica queda debajo mientras llega la grande.
export const EN_FILA = 100, EN_TIRA = 60;
export function redonda(foto, px, alt = '', perezosa = true, previa = 0) {
  if (!foto) return html`<span class="redonda sin-foto" aria-hidden="true"></span>`;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  if (!foto.circulo) return html`<span class="redonda"><img class="llena" src="${foto.src}" alt="${alt}"></span>`;
  const [x, y, r] = foto.circulo, w = 50 / r;
  const ancho = (p) => [160, 320, 480, 800, 1200, 1600].find((a) => a >= (p * dpr) / (2 * r)) || 1600;
  const lugar = `width:${w.toFixed(2)}%;left:${(50 - x * w).toFixed(2)}%;top:${(50 - y * w).toFixed(2)}%`, chica = previa && ancho(previa) < ancho(px);
  return html`<span class="redonda">${chica ? html`<img src="${fuenteFoto(foto.src, ancho(previa))}" crossorigin="anonymous" alt="" decoding="sync" style="${lugar}">` : ''}<img src="${fuenteFoto(foto.src, ancho(px))}" crossorigin="anonymous" alt="${alt}" ${perezosa ? new Html('loading="lazy"') : new Html('fetchpriority="high"')} decoding="async" style="${lugar}"></span>`;
}

/* ---------- Tiempos: los únicos están en css/base.css ---------- */
const fichas = getComputedStyle(document.documentElement);
export const dur = (n) => (reducido() ? 0 : parseFloat(fichas.getPropertyValue('--' + n)) || 0);
export const cur = (n) => fichas.getPropertyValue('--' + n).trim() || 'ease';

/* ---------- Hojas, avisos y confirmaciones ---------- */
// Al irse una hoja, el segundo toque de un doble toque caería en lo que estaba debajo. Se ignora solo ese, en ese punto
function segundoToque(p) {
  if (!p) return;
  const f = (e) => { if (Math.hypot(e.clientX - p[0], e.clientY - p[1]) < 24) { e.preventDefault(); e.stopImmediatePropagation(); } };
  document.addEventListener('click', f, true); setTimeout(() => document.removeEventListener('click', f, true), 350);
}
let toque = null;
document.addEventListener('click', (e) => { if (e.clientX || e.clientY) toque = { p: [e.clientX, e.clientY], t: performance.now() }; }, true);
// Lo mismo al cambiar de pantalla: el doble toque en «Revisar» no puede caer en «Enviar», que queda en el mismo sitio
export const soltarToque = () => { if (toque && performance.now() - toque.t < 600) segundoToque(toque.p); };
// Las pantallas se pintan de a una y en orden. Si llegan varias a la vez, las del medio se saltan
export function enTurno(pinta) {
  let fila = Promise.resolve(), turno = 0;
  return () => { const yo = ++turno, r = fila.then(() => (yo === turno ? pinta() : null)); fila = r.catch(() => {}); return r; };
}
export function hoja(titulo, cuerpo, { pie = null, clase = '', alCerrar = null, etiqueta = '' } = {}) {
  const d = document.createElement('dialog');
  d.className = 'hoja ' + clase; d.setAttribute('aria-label', etiqueta || titulo);
  pintar(d, html`<div class="hoja-cab"><h2 tabindex="-1">${titulo}</h2><button type="button" class="redondo" data-cerrar aria-label="Cerrar">${icono('cerrar')}</button></div><div class="hoja-cuerpo">${cuerpo}</div>${pie ? html`<div class="hoja-pie">${pie}</div>` : ''}`);
  document.body.append(d);
  const abierta = performance.now(); let ultimo = null, cuando = 0, donde = null;
  // Al cerrar deja de estorbar en el acto: baja sola, sin bloquear la pantalla, desde donde vaya
  const cerrar = () => {
    if (!d.open) return;
    const velo = document.createElement('div'); velo.className = 'velo';
    segundoToque(donde); d.classList.add('sale'); d.close(); // en ese orden: al revés desaparece de golpe
    d.inert = true; d.before(velo);
    velo.animate?.([{ opacity: 1 }, { opacity: 0 }], { duration: dur('normal'), fill: 'forwards' });
    setTimeout(() => { d.remove(); velo.remove(); }, dur('normal') + 30);
  };
  // El segundo toque de un doble toque no cuenta: ni cierra la hoja recién abierta ni guarda dos veces
  d.addEventListener('click', (e) => {
    const b = e.target.closest('.btn'), ya = performance.now();
    if ((b && b === ultimo && ya - cuando < 350) || (e.target === d && ya - abierta < 350)) { e.preventDefault(); e.stopImmediatePropagation(); return; }
    ultimo = b; cuando = ya; donde = e.clientX ? [e.clientX, e.clientY] : null;
  }, true);
  d.addEventListener('input', () => { ultimo = null; }, true);
  d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-cerrar]')) d.cerrar(); });
  d.addEventListener('cancel', (e) => { e.preventDefault(); d.cerrar(); });
  d.addEventListener('close', () => alCerrar?.());
  d.showModal(); d.querySelector('h2').focus({ preventScroll: true });
  d.cerrar = () => { const a = $('.aviso', d); cerrar(); if (a) { a.style.removeProperty('--sobre'); document.body.append(a); a.showPopover?.(); } };
  return d;
}
export const cerrarHojas = () => $$('dialog[open]').forEach((d) => d.cerrar?.());
export function confirmar(titulo, texto, boton) {
  return new Promise((ok) => {
    let si = false;
    const d = hoja(titulo, html`<p>${texto}</p>`, { clase: 'chica', pie: html`<button type="button" class="btn suave" data-cerrar>No, volver</button><button type="button" class="btn peligro" data-si>${boton}</button>`, alCerrar: () => ok(si) });
    $('[data-si]', d).onclick = () => { si = true; d.cerrar(); };
  });
}
let tAviso;
export function quitarAviso(a = $('.aviso')) { if (!a || a.classList.contains('sale')) return; a.classList.add('sale'); setTimeout(() => a.remove(), dur('rapido') + 20); }
export function aviso(texto, { boton = '', accion = null } = {}) {
  // Con una hoja abierta el aviso va dentro de ella: afuera se ve pero no se puede tocar
  const d = $$('dialog[open]').at(-1), casa = d || document.body, otro = $('.aviso'), a = document.createElement('div');
  a.className = 'aviso' + (otro ? ' quieto' : ''); a.setAttribute('role', 'status'); a.setAttribute('popover', 'manual');
  pintar(a, html`<span>${texto}</span>${boton ? html`<button type="button">${boton}</button>` : ''}`);
  otro?.remove(); if (d) a.style.setProperty('--sobre', ($('.hoja-pie', d)?.offsetHeight || 0) + 'px');
  casa.append(a); a.showPopover?.();
  if (boton) a.querySelector('button').onclick = (e) => { e.stopPropagation(); quitarAviso(a); accion(); };
  clearTimeout(tAviso); tAviso = setTimeout(() => quitarAviso(a), boton ? 5200 : 2800);
}
// Un botón que trabaja queda bloqueado en el acto y lo dice solo si de verdad tarda. Devuelve cómo soltarlo, o null si ya estaba trabajando.
export function ocupar(b, texto) {
  if (b.getAttribute('aria-busy') === 'true') return null;
  const antes = [...b.childNodes]; b.setAttribute('aria-busy', 'true');
  const t = setTimeout(() => { pintar(b, html`<i class="gira" aria-hidden="true"></i><span>${texto}</span>`); }, 300);
  return () => { clearTimeout(t); b.removeAttribute('aria-busy'); b.replaceChildren(...antes); };
}
export const contador = (n, etiqueta) => html`<span class="contador" role="group" aria-label="${etiqueta}"><button type="button" data-menos aria-label="Quitar uno">${icono('restar')}</button><output data-cifra>${n}</output><button type="button" data-mas aria-label="Agregar uno">${icono('sumar')}</button></span>`;
export const enlaceWa = (t) => 'https://wa.me/?text=' + encodeURIComponent(t);
