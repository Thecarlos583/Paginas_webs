// Menú con pedido: lista, carrito, datos, resumen y salida por WhatsApp. Pensado para una sola mano.
import * as D from './datos.js';
import { bs, decimal, leerCentavos, usd } from './dinero.js';
import { $, $$, EN_TIRA, abiertoAhora, aviso, cerrarHojas, contador, dur, enTurno, enlaceWa, fechaTexto, hoja, html, icono, marcaOrigen, ocupar, pintar, plural, quitarAviso, redonda, reducido, soltarToque } from './util.js';
import { enlace, montar } from './marco.js';
import { acomodar, anima, entra, marcador, renovar, tomar } from './mover.js';
import { escalaDe, pizza } from './pizza.js';
import { armarMitades, buscarEn, escucharFilas, filaProducto } from './piezas.js';

const main = $('#main');
let n, m, sedes, busca = '', catActiva = '';
const paso = () => ({ '#datos': 'datos', '#resumen': 'resumen', '#listo': 'listo' }[location.hash] || 'menu');
const avisoPrecios = () => html`<p class="aviso-precios">${n.avisoPrecios}</p>`;

/* ================= Menú ================= */
function verMenu() {
  pintar(main, html`<section class="titulo-pag menu-cab"><div class="ancho"><h1>Menú</h1>${avisoPrecios()}</div></section>
  <div class="herramientas"><div class="ancho"><label class="buscador">${icono('buscar')}<span class="oculto-vista">Buscar en el menú</span><input type="search" placeholder="Busque por nombre o ingrediente" autocomplete="off" enterkeyhint="search" value="${busca}"></label><nav class="cats" aria-label="Categorías"><span class="cats-in"></span><i class="marca-cat" aria-hidden="true"></i></nav></div></div>
  <div class="ancho menu-dos"><div class="lista" data-lista></div><aside class="lateral" aria-label="Mi pedido"><div data-lateral></div></aside></div>`);
  lista(); lateral(); saltos();
}
function lista() {
  const cats = m.categorias, el = $('[data-lista]'); if (!el) return;
  renovar($('.cats-in'), html`${cats.map((c) => html`<a href="#c-${c.id}" data-cat="${c.id}">${c.nombre}</a>`)}`);
  if (busca.trim()) {
    const r = buscarEn(m.productos, busca);
    renovar(el, r.length ? html`<h2 class="cat-titulo">${plural(r.length, 'resultado', 'resultados')} para «${busca.trim()}»</h2><ul class="filas">${r.map((p) => filaProducto(p, m))}</ul>` : html`<div class="vacio"><p>No hay nada con «${busca.trim()}» en el menú.</p><button type="button" class="btn suave" data-limpiar>Ver todo el menú</button></div>`);
    return;
  }
  renovar(el, html`${cats.map((c) => { const ps = m.productos.filter((p) => p.categoria === c.id); return html`<section id="c-${c.id}" class="cat"><h2 class="cat-titulo">${c.nombre}</h2>${c.mitad && ps.filter((p) => !p.agotado && p.foto?.circulo).length > 1 ? html`<button type="button" class="entrada-mitad" data-mitades>${icono('mitad')}<span><strong>Pida mitad y mitad</strong><span>Dos sabores en una sola pizza ${marcaOrigen(n.mitadYMitad.origen)}</span></span>${icono('sig')}</button>` : ''}<ul class="filas">${ps.map((p) => filaProducto(p, m))}</ul></section>`; })}`);
}
let mira;
function saltos() {
  mira?.disconnect();
  mira = new IntersectionObserver((es) => { es.forEach((e) => { if (e.isIntersecting) { catActiva = e.target.id.slice(2); $$('.cats a').forEach((a) => (a.dataset.cat === catActiva ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'))); marcador($('.marca-cat'), $('.cats [aria-current]')); } }); }, { rootMargin: '-25% 0px -65% 0px' });
  $$('.cat').forEach((s) => mira.observe(s));
}

/* ================= Carrito ================= */
const fotosDe = (l) => { const f = (l.fotos || []).filter(Boolean); return f.length ? html`<span class="carro-foto ${f.length > 1 ? 'dos' : ''}">${f.map((x) => redonda(x, EN_TIRA))}</span>` : html`<span class="carro-foto"></span>`; };
const detalle = (l) => html`${l.tamano ? html`<span>${l.tamano}</span>` : ''}${l.mitades ? html`<span>${l.mitades[0]} y ${l.mitades[1]}</span>` : ''}${l.extras.length ? html`<span>Con ${l.extras.map((x) => x.nombre.toLowerCase()).join(', ')}</span>` : ''}`;
function lineasCarrito(c) {
  return html`<ul class="carro">${c.lineas.map((l) => html`<li data-item="${l.id}" class="${l.problema ? 'mal' : ''}">${fotosDe(l)}<div class="carro-txt"><strong>${l.nombre}</strong>${detalle(l)}${l.promo ? html`<em class="etiqueta-promo">${l.promo}</em>` : ''}${l.problema ? html`<p class="bloqueo">${l.problema}. Quítela para seguir.</p>` : ''}</div><b class="monto" data-cifra>${usd(l.total)}</b>
    <div class="carro-pie">${l.problema ? '' : contador(l.cantidad, `Cantidad de ${l.nombre}`)}<button type="button" class="enlace" data-nota>${l.nota ? 'Cambiar nota' : 'Agregar nota'}</button><button type="button" class="redondo" data-quitar aria-label="Quitar ${l.nombre}">${icono('basura')}</button></div>
    ${l.nota ? html`<p class="nota-item">Nota: ${l.nota}</p>` : ''}</li>`)}</ul>`;
}
const totalHtml = (c) => html`<p class="total"><span>${c.envio ? 'Total' : 'Subtotal'}</span><b data-cifra>${usd(c.envio ? c.total : c.subtotal)}</b>${c.totalBs !== null ? html`<small data-cifra>${bs(c.totalBs)}</small>` : ''}</p>`;
// La lista cambia en su sitio: lo que se va deja el espacio y los demás lo cierran a la vez
function cambiarLista(el, h) { const antes = tomar(el, '[data-item]'), ya = el.childElementCount; renovar(el, h); if (ya) acomodar(antes, el, '[data-item]'); }
async function lateral() {
  const el = $('[data-lateral]'); if (!el) return;
  const c = await D.cuenta();
  cambiarLista(el, html`<h2>Mi pedido</h2>${c.lineas.length ? html`${lineasCarrito(c)}${totalHtml(c)}<button type="button" class="btn" data-continuar ${c.hayProblemas ? html`disabled` : ''}>${c.hayProblemas ? 'Quite lo agotado para seguir' : 'Continuar'}</button>` : html`<p class="vacio-chico">Toque el precio de una pizza y aparece aquí.</p>`}`);
}
let hojaCarro = null;
async function abrirCarro() {
  if (hojaCarro) return;
  // En computadora el pedido ya está a la vista, al lado del menú
  if (matchMedia('(min-width:900px)').matches) { history.replaceState(null, '', location.pathname + location.search); $('[data-lateral]')?.scrollIntoView({ block: 'nearest' }); return; }
  const c = await D.cuenta();
  if (!c.lineas.length) { aviso('Su pedido está vacío. Toque un precio para empezar'); return; }
  hojaCarro = hoja('Mi pedido', html`<div data-carro></div>`, { clase: 'alta', pie: html`<div data-carro-pie></div>`, alCerrar: () => { hojaCarro = null; if (location.hash === '#pedido') history.replaceState(null, '', location.pathname + location.search); } });
  escucharCarro(hojaCarro); pintarCarro();
}
async function pintarCarro() {
  if (!hojaCarro) return;
  const c = await D.cuenta(); if (!hojaCarro) return;
  if (!c.lineas.length) { hojaCarro.cerrar(); return; }
  cambiarLista($('[data-carro]', hojaCarro), lineasCarrito(c));
  renovar($('[data-carro-pie]', hojaCarro), html`${totalHtml(c)}<button type="button" class="btn" data-continuar ${c.hayProblemas ? html`disabled` : ''}>${c.hayProblemas ? 'Quite lo agotado para seguir' : 'Continuar'}</button>`);
  // Mientras está abierta la hoja no encoge: al quitar algo nada salta y «Deshacer» cabe en ese espacio
  hojaCarro.style.minHeight = `min(${Math.max(parseFloat(hojaCarro.dataset.alto) || 0, hojaCarro.offsetHeight)}px,92dvh)`; hojaCarro.dataset.alto = hojaCarro.offsetHeight;
}
let cola = Promise.resolve(), quitado = 0; // un toque detrás de otro: ninguno se pierde
function escucharCarro(raiz) {
  raiz.addEventListener('click', (e) => {
    if (e.target.closest('[data-continuar]')) { location.hash = '#datos'; return; }
    // Al quitar, el siguiente sube bajo el dedo: el segundo toque de un doble toque no es para él
    if (e.target.closest('[data-item] button') && performance.now() - quitado > 350) cola = cola.then(() => tocarCarro(e), () => tocarCarro(e));
  });
}
async function tocarCarro(e) {
  const li = e.target.closest('[data-item]'); if (!li) return;
  const iid = li.dataset.item, antes = await D.carrito(), item = antes.find((x) => x.id === iid); if (!item) return;
  if (e.target.closest('[data-mas]')) await D.cantidadCarrito(iid, item.cantidad + 1);
  else if (e.target.closest('[data-menos]') && item.cantidad > 1) await D.cantidadCarrito(iid, item.cantidad - 1);
  else if (e.target.closest('[data-quitar]') || e.target.closest('[data-menos]')) { quitado = performance.now(); await D.cantidadCarrito(iid, 0); aviso('Quitado de su pedido', { boton: 'Deshacer', accion: () => D.reponerCarrito(antes) }); } else if (e.target.closest('[data-nota]')) {
    const d = hoja('Nota para la cocina', html`<form><label class="campo"><span>¿Cómo la quiere?</span><input name="nota" maxlength="160" value="${item.nota}" autocomplete="off" placeholder="Ej.: sin orégano"></label></form>`, { clase: 'chica', pie: html`<button type="button" class="btn" data-ok>Guardar nota</button>` });
    const ok = async () => { await D.notaCarrito(iid, $('input', d).value); d.cerrar(); };
    $('[data-ok]', d).onclick = ok; $('form', d).onsubmit = (x) => { x.preventDefault(); ok(); }; $('input', d).focus();
  }
}

/* ================= Datos ================= */
let b = {};
const opcion = (nombre, valor, sel, titulo, sub = '') => html`<label class="opcion"><input type="radio" name="${nombre}" value="${valor}" ${sel === valor ? html`checked` : ''}><span><strong>${titulo}</strong>${sub ? html`<small>${sub}</small>` : ''}</span></label>`;
const campo = (nombre, etiqueta, extra = {}) => html`<label class="campo" data-campo="${nombre}"><span>${etiqueta}</span><input name="${nombre}" value="${b[nombre] || ''}" type="${extra.tipo || 'text'}" ${extra.modo ? html`inputmode="${extra.modo}"` : ''} autocomplete="${extra.auto || 'off'}" maxlength="${extra.max || 80}" placeholder="${extra.ej || ''}"><em class="error" role="alert"></em></label>`;
const sedeActual = () => sedes.find((s) => s.id === b.sede) || (sedes.length === 1 ? sedes[0] : null);
async function costoZona() { if (b.entrega !== 'delivery' || !b.zona) return 0; const z = (await D.zonas(sedeActual()?.id)).find((x) => x.id === b.zona); return z ? z.costo : 0; }
async function verDatos() {
  b = await D.borrador(); b.entrega ||= 'retiro'; b.pago ||= n.pagos[0].id;
  if (sedes.length === 1) b.sede = sedes[0].id;
  const c = await D.cuenta();
  if (paso() !== 'datos') return;
  if (!c.lineas.length) { location.replace('#'); return; }
  if (c.hayProblemas) { aviso('Hay algo agotado en su pedido'); location.replace('#pedido'); return; }
  pintar(main, html`<div class="paso"><a class="volver" href="#">${icono('atras')} Volver al menú</a><h1>¿Cómo lo quiere?</h1><form data-form novalidate>
    ${sedes.length > 1 ? html`<fieldset data-campo="sede"><legend>¿A qué sede le pide?</legend><div class="opciones">${sedes.map((s) => opcion('sede', s.id, b.sede, s.nombre, abiertoAhora(s.horario.dias)?.texto || 'Horario por confirmar'))}</div><em class="error" role="alert"></em></fieldset>` : ''}
    <div data-nota-sede></div>
    <fieldset><legend>¿Retira o se lo llevan?</legend><div class="opciones">${opcion('entrega', 'retiro', b.entrega, 'Retiro en el local')}${opcion('entrega', 'delivery', b.entrega, 'Delivery')}</div></fieldset>
    <div data-delivery></div>
    <fieldset class="juntos"><legend>Sus datos</legend>${campo('nombre', 'Nombre', { auto: 'name', max: 60 })}${campo('telefono', 'Teléfono', { tipo: 'tel', auto: 'tel', max: 20, ej: '0414 123 4567' })}</fieldset>
    <fieldset><legend>¿Cómo paga?</legend><div class="opciones tres">${n.pagos.map((p) => opcion('pago', p.id, b.pago, p.nombre))}</div>${n.pagos.some((p) => p.origen !== 'confirmado') ? html`<p class="ayuda">Formas de pago ${marcaOrigen(n.pagos[0].origen)}</p>` : ''}</fieldset>
    <div data-pago></div>
    <div class="paso-pie"><p class="total" data-total></p><button class="btn" type="submit">Revisar mi pedido</button></div></form></div>`);
  await parteDelivery(); partePago(); totalDatos();
  const f = $('[data-form]');
  f.addEventListener('input', (e) => { b[e.target.name] = e.target.value; const c0 = e.target.closest('[data-campo]'); if (c0?.classList.contains('con-error')) marcar(c0, ''); clearTimeout(f.t); f.t = setTimeout(() => D.guardarBorrador(b), 250); });
  f.addEventListener('change', async (e) => {
    const k = e.target.name;
    if (k === 'sede') { b.zona = ''; await parteDelivery(); }
    if (k === 'entrega') await parteDelivery();
    if (k === 'pago') partePago();
    if (['sede', 'entrega', 'zona'].includes(k)) totalDatos();
  });
  f.addEventListener('focusout', (e) => { if (e.target.matches('input:not([type=radio])') && e.target.value) validar([e.target.name]); });
  f.addEventListener('submit', async (e) => { e.preventDefault(); clearTimeout(f.t); const mal = validar(); if (mal) { mal.scrollIntoView({ block: 'center' }); mal.querySelector('input')?.focus({ preventScroll: true }); return; } if (!ocupar(e.submitter || $('[type=submit]', f), 'Preparando su pedido')) return; await D.guardarBorrador(b); if (paso() === 'datos') location.hash = '#resumen'; });
}
async function parteDelivery() {
  const s = sedeActual(), el = $('[data-delivery]'), zs = s ? await D.zonas(s.id) : [];
  pintar($('[data-nota-sede]'), s?.nota ? html`<p class="nota">${s.nota}</p>` : html``);
  if (b.entrega !== 'delivery') { pintar(el, s && s.direccion.valor ? html`<p class="ayuda">Retira en ${s.direccion.valor}. ${marcaOrigen(s.direccion.origen)}</p>` : html``); return; }
  pintar(el, html`<fieldset data-campo="zona"><legend>¿A qué zona? ${zs.some((z) => z.origen === 'ejemplo') ? marcaOrigen('ejemplo') : ''}</legend>${!s ? html`<p class="ayuda">Escoja primero la sede.</p>` : zs.length ? html`<div class="opciones lista-op">${zs.map((z) => opcion('zona', z.id, b.zona, z.nombre, usd(z.costo)))}</div>` : html`<p class="ayuda">Esta sede no tiene zonas de delivery. Puede retirar en el local.</p>`}<em class="error" role="alert"></em></fieldset>
    <fieldset class="juntos"><legend>¿Dónde lo entregan?</legend>${campo('direccion', 'Dirección', { auto: 'street-address', max: 160 })}${campo('referencia', 'Punto de referencia', { max: 120, ej: 'Ej.: portón verde, frente a la panadería' })}</fieldset>`);
}
function partePago() {
  pintar($('[data-pago]'), b.pago === 'movil' ? campo('refPago', 'Últimos dígitos de la referencia', { modo: 'numeric', max: 12, ej: 'Puede dejarlo vacío y mandarlo después' }) : b.pago === 'efectivo' ? campo('pagaCon', '¿Con cuánto paga? En dólares, para llevarle el vuelto', { modo: 'decimal', max: 10, ej: 'Ej.: 20' }) : html`<p class="ayuda">El negocio le pasa los datos de Zelle por WhatsApp.</p>`);
}
async function totalDatos() { const c = await D.cuenta(await costoZona()); const t = $('[data-total]'); if (t) { renovar(t, html`<span>Total${c.envio ? ' con delivery' : ''}</span><b data-cifra>${usd(c.total)}</b>${c.totalBs !== null ? html`<small data-cifra>${bs(c.totalBs)}</small>` : ''}`); t.dataset.c = c.total; } }
function marcar(c, msg) { c.classList.toggle('con-error', !!msg); $('.error', c).textContent = msg; c.querySelectorAll('input').forEach((i) => (msg ? i.setAttribute('aria-invalid', 'true') : i.removeAttribute('aria-invalid'))); }
function validar(solo) {
  const total = Number($('[data-total]')?.dataset.c || 0), paga = leerCentavos(b.pagaCon);
  const reglas = {
    sede: () => (sedeActual() ? '' : 'Escoja la sede'), zona: () => (b.zona ? '' : 'Escoja la zona'),
    direccion: () => ((b.direccion || '').trim().length > 4 ? '' : 'Escriba la dirección de entrega'), referencia: () => ((b.referencia || '').trim() ? '' : 'Escriba un punto de referencia'),
    nombre: () => ((b.nombre || '').trim().length > 1 ? '' : 'Escriba su nombre'),
    telefono: () => { const d = String(b.telefono || '').replace(/\D/g, '').replace(/^58/, '').replace(/^0/, ''); return d.length === 10 ? '' : 'Escriba los 11 números, por ejemplo 0414 123 4567'; },
    pagaCon: () => (!String(b.pagaCon || '').trim() ? '' : paga === null ? 'Escriba solo el monto, por ejemplo 20' : paga < total ? `No alcanza: el total es ${usd(total)}` : ''),
  };
  let primero = null;
  for (const k of Object.keys(reglas)) { if (solo && !solo.includes(k)) continue; const c = $(`[data-campo="${k}"]`); if (!c) continue; const msg = reglas[k](); marcar(c, msg); if (msg && !primero) primero = c; }
  return primero;
}

/* ================= Resumen y WhatsApp ================= */
async function armarPedido() {
  b = await D.borrador();
  const s = sedeActual(), z = b.entrega === 'delivery' && s ? (await D.zonas(s.id)).find((x) => x.id === b.zona) : null;
  const c = await D.cuenta(z ? z.costo : 0);
  if (!c.lineas.length || c.hayProblemas || !s || !b.nombre || (b.entrega === 'delivery' && !z)) return null;
  const pg = n.pagos.find((p) => p.id === b.pago) || n.pagos[0], paga = pg.id === 'efectivo' ? leerCentavos(b.pagaCon) : null;
  return {
    numero: await D.apartarNumero(), sede: { id: s.id, nombre: s.nombre }, cliente: { nombre: b.nombre.trim(), telefono: b.telefono.trim() },
    entrega: b.entrega, zona: z ? { id: z.id, nombre: z.nombre, costo: z.costo } : null, direccion: z ? b.direccion.trim() : '', referencia: z ? b.referencia.trim() : '',
    pago: { id: pg.id, nombre: pg.nombre, referencia: pg.id === 'movil' ? (b.refPago || '').trim() : '', pagaCon: paga, vuelto: paga !== null ? paga - c.total : null },
    lineas: c.lineas.map(({ nombre, tamano, mitades, extras, nota, cantidad, unidad, total }) => ({ nombre, tamano, mitades, extras, nota, cantidad, unidad, total })),
    subtotal: c.subtotal, envio: c.envio, total: c.total, tasaE4: c.tasa?.e4 || 0, tasaDia: c.tasa?.dia || '', totalBs: c.totalBs || 0,
  };
}
export function mensajePedido(p) {
  const l = [`Hola, quiero hacer el pedido #${p.numero}.`];
  if (sedes.length > 1) l.push(`*Sede:* ${p.sede.nombre}`);
  l.push('');
  p.lineas.forEach((x) => {
    l.push(`${x.cantidad} x ${x.nombre}${x.tamano ? ` (${x.tamano})` : ''}: ${usd(x.total)}`);
    if (x.mitades) l.push(`   Mitad ${x.mitades[0]}, mitad ${x.mitades[1]}`);
    if (x.extras.length) l.push(`   Con: ${x.extras.map((e) => `${e.nombre} (${usd(e.precio)})`).join(', ')}`);
    if (x.nota) l.push(`   Nota: ${x.nota}`);
  });
  l.push('', `Subtotal: ${usd(p.subtotal)}`);
  if (p.entrega === 'delivery') l.push(`Delivery a ${p.zona.nombre}: ${usd(p.envio)}`);
  l.push(`*Total: ${usd(p.total)}*${p.totalBs ? ` (${bs(p.totalBs)})` : ''}`, '');
  l.push(p.entrega === 'delivery' ? `*Delivery:* ${p.direccion}. Referencia: ${p.referencia}` : '*Retiro en el local*');
  l.push(`*Pago:* ${p.pago.nombre}${p.pago.referencia ? `, referencia ${p.pago.referencia}` : ''}${p.pago.pagaCon !== null ? `, paga con ${usd(p.pago.pagaCon)}${p.pago.vuelto ? ` (vuelto ${usd(p.pago.vuelto)})` : ''}` : ''}`);
  l.push(`*Nombre:* ${p.cliente.nombre}`, `*Teléfono:* ${p.cliente.telefono}`, '', '(Demostración, no es un pedido real)');
  return l.join('\n');
}
async function verResumen() {
  const p = await armarPedido();
  if (!p) { location.replace('#datos'); return; }
  const t = await D.tasa(); if (paso() !== 'resumen') return;
  pintar(main, html`<div class="paso"><a class="volver" href="#datos">${icono('atras')} Cambiar mis datos</a><h1>Revise su pedido</h1>${avisoPrecios()}
    <div class="comanda"><header><strong>Pedido #${p.numero}</strong>${sedes.length > 1 ? html`<span>Sede ${p.sede.nombre}</span>` : ''}</header>
      <ul>${p.lineas.map((l) => html`<li><span class="cant">${l.cantidad}</span><div><strong>${l.nombre}</strong>${detalle(l)}${l.nota ? html`<span>Nota: ${l.nota}</span>` : ''}</div><b>${usd(l.total)}</b></li>`)}</ul>
      <dl><div><dt>Subtotal</dt><dd>${usd(p.subtotal)}</dd></div>${p.zona ? html`<div><dt>Delivery, ${p.zona.nombre}</dt><dd>${usd(p.envio)}</dd></div>` : ''}<div class="gran"><dt>Total</dt><dd data-total-usd>${usd(p.total)}</dd></div>${p.totalBs ? html`<div><dt>En bolívares</dt><dd data-total-bs>${bs(p.totalBs)}</dd></div>` : ''}</dl>
      <p class="ayuda" data-tasa>${t ? `Tasa: ${bs(Math.round(t.e4 / 100))} por dólar, ${t.fuente === 'bcv' ? 'oficial' : 'escrita a mano'}, del ${fechaTexto(t.dia)}.` : 'Sin internet no hay tasa todavía. El total va en dólares.'} <button type="button" class="enlace" data-cambiar-tasa>${t ? 'Cambiar' : 'Escribir la tasa'}</button></p>
      <p>${p.entrega === 'delivery' ? html`<strong>Delivery:</strong> ${p.direccion}. ${p.referencia}` : html`<strong>Retiro en el local</strong>`}</p>
      <p><strong>Pago:</strong> ${p.pago.nombre}${p.pago.referencia ? `, referencia ${p.pago.referencia}` : ''}${p.pago.pagaCon !== null ? `. Paga con ${usd(p.pago.pagaCon)}, vuelto ${usd(p.pago.vuelto)}` : ''}</p>
      <p><strong>${p.cliente.nombre}</strong>, ${p.cliente.telefono}</p></div>
    <div class="paso-pie"><a class="btn wa" data-enviar href="${enlaceWa(mensajePedido(p))}" target="_blank" rel="noopener noreferrer">${icono('wa')} Enviar pedido por WhatsApp</a></div></div>`);
  let ya = false;
  $('[data-enviar]').addEventListener('click', async (e) => {
    if (ya) { e.preventDefault(); return; }
    ya = true;
    const q = await D.crearPedido(p);
    sessionStorage.setItem('dr-listo-' + D.CLAVE, q.id); location.replace('#listo');
  });
  $('[data-cambiar-tasa]').onclick = async () => { await hojaTasa(); };
}
function hojaTasa() {
  const d = hoja('Tasa del día', html`<form><label class="campo"><span>Bolívares por dólar</span><input name="t" inputmode="decimal" autocomplete="off" placeholder="Ej.: 298,14"><em class="error" role="alert"></em></label></form>`, { clase: 'chica', pie: html`<button type="button" class="btn suave" data-bcv>Buscar la oficial</button><button type="button" class="btn" data-ok>Usar esta</button>` });
  const ok = async () => { const { leerTasa } = await import('./dinero.js'); const v = leerTasa($('input', d).value); if (!v) { $('.error', d).textContent = 'Escriba un número, por ejemplo 298,14'; return; } await D.tasaManual(v); d.cerrar(); };
  $('[data-ok]', d).onclick = ok; $('form', d).onsubmit = (e) => { e.preventDefault(); ok(); };
  $('[data-bcv]', d).onclick = async (e) => { const suelta = ocupar(e.currentTarget, 'Buscando la tasa'); if (!suelta) return; const ok = await D.buscarTasa(); suelta(); if (ok) { d.cerrar(); aviso('Tasa oficial actualizada'); } else $('.error', d).textContent = 'Sin internet. Escríbala a mano'; };
  $('input', d).focus();
}
async function verListo() {
  const pid = sessionStorage.getItem('dr-listo-' + D.CLAVE), p = pid && (await D.pedido(pid));
  if (paso() !== 'listo') return;
  if (!p) { location.replace('#'); return; }
  const mesa = enLaMesa(p);
  pintar(main, html`${mesa.length ? html`<div class="mesa" aria-hidden="true">${mesa.map(() => html`<div class="mesa-pz"><div></div></div>`)}</div>` : ''}<div class="paso listo"><p class="listo-num">Pedido #${p.numero}</p><h1>Su pedido está listo. Falta tocar Enviar en WhatsApp</h1><p class="bajada">Total: <strong>${usd(p.total)}</strong>${p.totalBs ? ` (${bs(p.totalBs)})` : ''}. En la demostración WhatsApp abre sin número, así no se le escribe a nadie.</p>
    <a class="btn wa" href="${enlaceWa(mensajePedido(p))}" target="_blank" rel="noopener noreferrer">${icono('wa')} Abrir WhatsApp otra vez</a>
    <a class="btn suave" href="${enlace('panel.html', '#/pedidos/' + p.id)}">Verlo como lo ve el dueño</a><a class="enlace" href="#">Volver al menú</a>
    <p class="ayuda">El pedido queda guardado en este mismo aparato. No llega a otro teléfono.</p></div>`);
  servir(mesa, pid);
}
// El único momento que se celebra: entran las pizzas de este pedido, a escala, y se cortan. Una sola vez por pedido.
function enLaMesa(p) {
  const de = (x) => m.productos.find((y) => y.nombre === x && y.foto?.circulo);
  return p.lineas.map((l) => { const [a, b] = l.mitades ? l.mitades.map(de) : [de(l.nombre)]; const cm = Number(/(\d+) cm/.exec(l.tamano)?.[1]) || 0, t = a?.tamanos.find((x) => x.cm === cm) || a?.tamanos.at(-1); return a && (!l.mitades || b) ? { a: a.foto, b: b?.foto || null, ...escalaDe(a, t.id) } : null; }).filter(Boolean).sort((x, y) => y.escala - x.escala).slice(0, 3);
}
function servir(mesa, pid) {
  const k = 'dr-servido-' + pid, quieta = reducido() || sessionStorage.getItem(k);
  const l = $$('.mesa-pz > div').map((el, i) => { const pz = pizza(el, { px: 220, perezosa: false, previa: EN_TIRA }); pz.tam(mesa[i].escala, !!quieta && mesa[i].cortada); pz.poner(mesa[i], { animar: false }); return pz; });
  if (quieta) return;
  const va = () => { // si WhatsApp quedó encima, espera a que la persona vuelva
    if (document.hidden) { document.addEventListener('visibilitychange', va, { once: true }); return; }
    sessionStorage.setItem(k, '1');
    $$('.mesa-pz').forEach((x, i) => { anima(x, [{ transform: 'translateY(46%)' }, { transform: 'none' }], { ms: 'panel', curva: 'hoja', espera: i * 80 }); if (mesa[i].b) l[i].juntar(); });
    setTimeout(() => l.forEach((pz, i) => pz.tam(mesa[i].escala, mesa[i].cortada)), dur('panel'));
  };
  va();
}

/* ================= Arranque ================= */
const VISTAS = { menu: verMenu, datos: verDatos, resumen: verResumen, listo: verListo };
const FILA = Object.keys(VISTAS);
let vista = '', altoMenu = 0;
function ver() {
  if (location.hash !== '#pedido') cerrarHojas();
  if (vista === 'menu' && paso() !== 'menu') altoMenu = scrollY;
  return cambiar();
}
const cambiar = enTurno(async () => {
  const v = paso(), de = vista; document.body.dataset.paso = v;
  if (v === 'menu' && de === 'menu') { if (location.hash === '#pedido') abrirCarro(); return; }
  if (de && $('.aviso button')) quitarAviso(); // un «Deshacer» de la pantalla anterior ya no va
  if (de) soltarToque();
  vista = v; await VISTAS[v](); if (paso() !== v) return;
  scrollTo(0, v === 'menu' && de !== 'listo' ? altoMenu : 0);
  if (de && v !== 'listo') entra(main, FILA.indexOf(v) > FILA.indexOf(de) ? 1 : -1);
  if (location.hash === '#pedido') abrirCarro();
  if (de) soltarToque();
});
(async () => {
  try { n = await montar({ titulo: 'Menú' }); [m, sedes] = await Promise.all([D.menu(), D.sedes()]); await ver(); } catch (e) { console.error(e); pintar(main, html`<div class="vacio"><p>No se pudo abrir la demostración en este navegador. Cierre las otras pestañas y vuelva a entrar.</p></div>`); return; }
  addEventListener('hashchange', ver);
  escucharFilas(main, () => m); escucharCarro(main);
  main.addEventListener('input', (e) => { if (e.target.matches('.buscador input')) { busca = e.target.value; lista(); saltos(); } });
  main.addEventListener('click', (e) => {
    const c = e.target.closest('[data-cat]');
    if (c) { e.preventDefault(); if (busca) { busca = ''; $('.buscador input').value = ''; lista(); saltos(); } $('#c-' + CSS.escape(c.dataset.cat))?.scrollIntoView({ behavior: 'smooth' }); }
    if (e.target.closest('[data-limpiar]')) { busca = ''; $('.buscador input').value = ''; lista(); saltos(); }
    if (e.target.closest('[data-mitades]')) { const d = hoja('Mitad y mitad', html`<div class="armador en-hoja" data-m></div>`, { clase: 'alta' }); armarMitades($('[data-m]', d), m, n, { conExtras: true, alAgregar: () => d.cerrar() }); }
  });
  D.alCambiar(async (q) => {
    if (['menu', 'promociones', 'todo'].includes(q)) { m = await D.menu(); if (vista === 'menu') { lista(); saltos(); } if (vista === 'resumen') verResumen(); }
    if (q === 'horario' || q === 'todo') sedes = await D.sedes();
    if (['carrito', 'menu', 'promociones', 'tasa', 'todo'].includes(q)) { lateral(); pintarCarro(); }
    if (q === 'tasa') { if (vista === 'resumen') verResumen(); if (vista === 'datos') totalDatos(); }
  });
})();
