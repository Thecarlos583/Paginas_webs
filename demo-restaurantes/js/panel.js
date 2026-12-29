// Panel del dueño: para usarlo de pie, con apuro y una sola mano. Cada pantalla tiene una acción principal.
import * as D from './datos.js';
import { bs, decimal, leerCentavos, leerTasa, tasaTexto, usd } from './dinero.js';
import { $, $$, DIAS, EN_TIRA, aviso, cerrarHojas, confirmar, enTurno, enlaceWa, fechaTexto, hace, hoja, hora12, horaDe, horarioResumido, html, icono, marcaOrigen, ocupar, pintar, plural, redonda, sinTildes, soltarToque } from './util.js';
import { enlace, franja, instalable, servicio } from './marco.js';
import { aSuLista, acomodar, entra, renovar, tomar } from './mover.js';

let n, sedes, main;
const TABS = [['hoy', 'Hoy', 'hoy'], ['pedidos', 'Pedidos', 'pedidos'], ['menu', 'Menú', 'menu'], ['clientes', 'Clientes', 'clientes'], ['mas', 'Más', 'mas']];
const ruta = () => { const [, a = 'hoy', b = '', c = ''] = location.hash.split('/'); return { a: TABS.some((t) => t[0] === a) ? a : 'hoy', b: decodeURIComponent(b), c: decodeURIComponent(c) }; };
// La misma pantalla se actualiza en su sitio; una distinta se pinta entera
let misma = false;
const pon = (h) => (misma ? renovar : pintar)(main, h);
const ir = (h) => { location.hash = h; };
const FS = 'dr-sede-' + D.CLAVE;
const sede = () => { const s = sessionStorage.getItem(FS) || ''; return sedes.some((x) => x.id === s) ? s : ''; };
const deSede = (l) => (sede() ? l.filter((p) => p.sede.id === sede()) : l);
const esHoy = (p) => D.diaTexto(new Date(p.creado)) === D.diaTexto();
const vendido = (p) => !['confirmar', 'cancelado'].includes(p.estado);
const ORDEN = ['confirmar', 'preparacion', 'listo', 'camino', 'entregado', 'cancelado'];
const filtroSedes = () => (sedes.length > 1 ? html`<div class="filtro" role="group" aria-label="Ver pedidos de">${[{ id: '', nombre: 'Todas las sedes' }, ...sedes].map((s) => html`<button type="button" data-sede="${s.id}" aria-pressed="${String(s.id === sede())}">${s.nombre}</button>`)}</div>` : '');
const cabeza = (t, extra = '', volver = '') => html`<header class="p-cab">${volver ? html`<a class="volver" href="${volver}">${icono('atras')} Volver</a>` : ''}<div><h1>${t}</h1>${extra}</div></header>`;

/* ================= Estados del pedido ================= */
const PASO = { preparacion: 'Confirmar', listo: 'Marcar listo', camino: 'Ya salió', entregado: 'Marcar entregado', cancelado: 'Cancelar' };
function mensajeEstado(p, estado, motivo = '') {
  const h = `Hola, ${p.cliente.nombre}. `, num = `su pedido #${p.numero}`, donde = sedes.length > 1 ? ` en la sede ${p.sede.nombre}` : '';
  return h + ({
    preparacion: `Confirmamos ${num} por ${usd(p.total)}. Ya lo estamos preparando.`,
    listo: p.entrega === 'delivery' ? `Ya está listo ${num}. Sale en un momento.` : `Ya está listo ${num}. Puede pasar a retirarlo${donde}.`,
    camino: `Ya va en camino ${num}. ${p.pago.id === 'efectivo' && p.pago.pagaCon ? `Le llevamos el vuelto de ${usd(p.pago.vuelto)}.` : `Total: ${usd(p.total)}.`}`,
    entregado: `Gracias por su compra. ${num[0].toUpperCase() + num.slice(1)} quedó entregado.`,
    cancelado: `Tuvimos que cancelar ${num}. Motivo: ${motivo || 'escriba el motivo'}.`,
  })[estado];
}
const botonPaso = (p) => { const s = D.siguiente(p); return s ? html`<a class="btn paso-btn" data-avanza="${p.id}" data-a="${s}" href="${enlaceWa(mensajeEstado(p, s))}" target="_blank" rel="noopener noreferrer">${icono('wa')} ${PASO[s]} y avisar</a>` : ''; };
let viaje = null, movido = 0; // el pedido que va camino a su nueva lista
async function mover(pid, estado, motivo = '') {
  viaje = { pid, estado }; movido = performance.now();
  const antes = await D.moverPedido(pid, estado, motivo);
  aviso(`Pedido #${antes.numero}: ${D.ESTADOS[estado].toLowerCase()}`, { boton: 'Deshacer', accion: () => D.reponerPedido(antes) });
}
const resumenLineas = (p) => p.lineas.map((l) => `${l.cantidad} ${l.nombre}${l.mitades ? ` (${l.mitades.join(' y ')})` : ''}${l.tamano ? ', ' + l.tamano.split(',')[0].toLowerCase() : ''}`).join(' + ');
const filaPedido = (p, activo) => html`<li class="ped" data-ped="${p.id}" data-estado="${p.estado}"><a class="ped-abre" href="#/pedidos/${p.id}" ${activo ? html`aria-current="true"` : ''}>
    <span class="ped-1"><strong>#${p.numero} ${p.cliente.nombre}</strong><b>${usd(p.total)}</b></span>
    <span class="ped-2">${resumenLineas(p)}</span>
    <span class="ped-3"><span>${esHoy(p) ? hace(p.creado) : fechaTexto(D.diaTexto(new Date(p.creado)))}</span>${sedes.length > 1 ? html`<span>${p.sede.nombre}</span>` : ''}<span>${p.entrega === 'delivery' ? 'Delivery' : 'Retira'}</span>${p.ejemplo ? html`<span class="marca-dato">Ejemplo</span>` : ''}</span></a>${botonPaso(p)}</li>`;

/* ================= Hoy ================= */
async function verHoy() {
  const ps = deSede(await D.pedidos()), de = (e) => ps.filter((p) => p.estado === e);
  const conf = de('confirmar'), hoy = ps.filter((p) => esHoy(p) && vendido(p)), suma = hoy.reduce((s, p) => s + p.total, 0);
  const f = new Date();
  pon(html`${cabeza(`${DIAS[f.getDay()]} ${f.getDate()}`, filtroSedes())}
    <div class="cifras"><a class="cifra fuerte" href="#/pedidos//confirmar"><b data-cifra>${conf.length}</b><span>Por confirmar</span></a><a class="cifra" href="#/pedidos//preparacion"><b data-cifra>${de('preparacion').length}</b><span>En preparación</span></a><a class="cifra" href="#/pedidos//listo"><b data-cifra>${de('listo').length}</b><span>Listos</span></a><a class="cifra ancha" href="#/pedidos//hoy"><b data-cifra>${usd(suma)}</b><span>Vendido hoy, en ${plural(hoy.length, 'pedido', 'pedidos')}</span></a></div>
    <section class="bloque"><h2>${conf.length ? 'Esperan su respuesta' : 'Nada por confirmar'}</h2>${conf.length ? html`<ul class="peds">${[...conf].reverse().map((p) => filaPedido(p))}</ul>` : html`<p class="ayuda">Cuando alguien haga un pedido en este aparato, aparece aquí.</p><a class="btn suave" href="${enlace('menu.html')}">Hacer un pedido de prueba</a>`}</section>`);
}

/* ================= Pedidos ================= */
let filtroP = 'confirmar', centrado = '';
async function verPedidos({ b, c }) {
  const todos = deSede(await D.pedidos());
  if (c) filtroP = c;
  let sel = b ? todos.find((p) => p.id === b) || (await D.pedido(b)) : null;
  if (sel && !c && !document.querySelector('.p-lista')) filtroP = sel.estado;
  const lista = filtroP === 'hoy' ? todos.filter((p) => esHoy(p) && vendido(p)) : todos.filter((p) => p.estado === filtroP);
  if (['confirmar', 'preparacion', 'listo', 'camino'].includes(filtroP)) lista.reverse();
  const ancho = matchMedia('(min-width:1000px)').matches;
  if (ancho && !sel) sel = lista[0] || null;
  const quien = b && !ancho;
  pon(html`${quien ? '' : cabeza('Pedidos', filtroSedes())}
    <div class="p-dos ${quien ? 'solo-detalle' : ''}"><div class="p-lista"><div class="pestanas" role="group" aria-label="Estado">${[...ORDEN, 'hoy'].map((e) => { const k = e === 'hoy' ? todos.filter((p) => esHoy(p) && vendido(p)).length : todos.filter((p) => p.estado === e).length; return html`<a href="#/pedidos//${e}" ${e === filtroP ? html`aria-current="true"` : ''}>${e === 'hoy' ? 'Vendido hoy' : D.ESTADOS[e]} <b data-cifra>${k}</b></a>`; })}</div>
      ${lista.length ? html`<ul class="peds">${lista.map((p) => filaPedido(p, sel?.id === p.id))}</ul>` : html`<div class="vacio"><p>No hay pedidos en «${filtroP === 'hoy' ? 'Vendido hoy' : D.ESTADOS[filtroP]}»${sede() ? ` en ${sedes.find((s) => s.id === sede()).nombre}` : ''}.</p></div>`}</div>
      <div class="p-detalle">${sel ? detallePedido(sel, quien) : ''}</div></div>`);
  if (!misma || centrado !== filtroP) { const a = $('.pestanas [aria-current]'), c = a?.parentElement; c?.scrollTo({ left: a.offsetLeft - c.clientWidth / 2 + a.offsetWidth / 2, behavior: misma ? 'smooth' : 'instant' }); centrado = filtroP; }
}
function detallePedido(p, volver) {
  const s = D.siguiente(p);
  return html`<article class="det" data-det="${p.id}">${volver ? html`<a class="volver" href="#/pedidos//${filtroP}">${icono('atras')} Pedidos</a>` : ''}
    <header><h2>#${p.numero} ${p.cliente.nombre}</h2><p class="estado" data-cifra data-estado="${p.estado}">${D.ESTADOS[p.estado]}</p></header>
    <p class="det-datos">${horaDe(p.creado)}, ${esHoy(p) ? 'hoy' : fechaTexto(D.diaTexto(new Date(p.creado)))}${sedes.length > 1 ? html`. Sede <strong data-det-sede>${p.sede.nombre}</strong>` : ''} ${p.ejemplo ? marcaOrigen('ejemplo') : ''}</p>
    ${p.motivo ? html`<p class="nota">Cancelado: ${p.motivo}</p>` : ''}
    <ul class="det-lineas">${p.lineas.map((l) => html`<li><span class="cant">${l.cantidad}</span><div><strong>${l.nombre}</strong>${l.tamano ? html`<span>${l.tamano}</span>` : ''}${l.mitades ? html`<span>Mitad ${l.mitades[0]}, mitad ${l.mitades[1]}</span>` : ''}${l.extras.length ? html`<span>Con ${l.extras.map((x) => `${x.nombre.toLowerCase()} (${usd(x.precio)})`).join(', ')}</span>` : ''}${l.nota ? html`<span class="det-nota">Nota: ${l.nota}</span>` : ''}</div><b>${usd(l.total)}</b></li>`)}</ul>
    <dl class="det-total"><div><dt>Subtotal</dt><dd>${usd(p.subtotal)}</dd></div>${p.zona ? html`<div><dt>Delivery, ${p.zona.nombre}</dt><dd>${usd(p.envio)}</dd></div>` : ''}<div class="gran"><dt>Total</dt><dd data-det-total>${usd(p.total)}</dd></div>${p.totalBs ? html`<div><dt>En bolívares, a ${tasaTexto(p.tasaE4)}</dt><dd data-det-bs>${bs(p.totalBs)}</dd></div>` : ''}</dl>
    <dl class="det-info"><div><dt>${p.entrega === 'delivery' ? 'Llevar a' : 'Entrega'}</dt><dd>${p.entrega === 'delivery' ? html`${p.zona?.nombre || ''}. ${p.direccion}. ${p.referencia}` : 'Retira en el local'}</dd></div>
      <div><dt>Pago</dt><dd>${p.pago.nombre}${p.pago.referencia ? `, referencia ${p.pago.referencia}` : ''}${p.pago.pagaCon ? `. Paga con ${usd(p.pago.pagaCon)}, vuelto ${usd(p.pago.vuelto)}` : ''}</dd></div>
      <div><dt>Teléfono</dt><dd>${p.cliente.telefono}</dd></div></dl>
    <div class="det-acciones">${botonPaso(p)}${s ? html`<div class="det-otros"><button type="button" class="btn suave" data-callado="${p.id}" data-a="${s}">Pasar sin avisar</button><button type="button" class="btn suave rojo" data-cancela="${p.id}">Cancelar pedido</button></div><p class="ayuda">El botón verde abre WhatsApp con el mensaje escrito. Usted lo envía.</p>` : ''}</div></article>`;
}
async function hojaCancelar(pid) {
  const p = await D.pedido(pid), motivos = ['No hay un ingrediente', 'La dirección queda fuera de zona', 'El cliente cambió de idea', 'Ya cerramos'];
  const d = hoja(`Cancelar el pedido #${p.numero}`, html`<form><div class="chips-m">${motivos.map((m) => html`<label><input type="radio" name="m" value="${m}"><span>${m}</span></label>`)}</div><label class="campo"><span>Motivo</span><input name="motivo" maxlength="160" autocomplete="off"><em class="error" role="alert"></em></label></form>`, { clase: 'chica', pie: html`<div><button type="button" class="btn peligro" data-si="wa">${icono('wa')} Cancelar y avisar</button><button type="button" class="btn suave" data-si="no">Cancelar sin avisar</button></div>` });
  const inp = $('[name=motivo]', d);
  d.addEventListener('change', (e) => { if (e.target.name === 'm') inp.value = e.target.value; });
  $$('[data-si]', d).forEach((b) => { b.onclick = async () => { const m = inp.value.trim(); if (!m) { $('.error', d).textContent = 'Escoja o escriba el motivo'; inp.focus(); return; } if (b.dataset.si === 'wa') window.open(enlaceWa(mensajeEstado(p, 'cancelado', m)), '_blank', 'noopener'); d.cerrar(); await mover(pid, 'cancelado', m); }; });
}

/* ================= Menú ================= */
let buscaM = '';
async function verMenu() {
  pintar(main, html`${cabeza('Menú', html`<button type="button" class="btn" data-nuevo>${icono('sumar')} Producto</button>`)}
    <div class="p-herr"><label class="buscador">${icono('buscar')}<span class="oculto-vista">Buscar producto</span><input type="search" data-busca value="${buscaM}" placeholder="Buscar producto" autocomplete="off"></label><button type="button" class="btn suave" data-cats>Categorías</button><button type="button" class="btn suave" data-extras>Extras</button></div>
    <p class="ayuda">Toque un precio para cambiarlo. Los cambios salen al momento en el menú y en el sitio.</p><div data-lista></div>`);
  await listaMenu();
}
async function listaMenu() {
  const [cats, ps, promos] = await Promise.all([D.categorias(), D.productos(), D.promosVigentes()]), t = sinTildes(buscaM.trim());
  const ver = ps.filter((p) => !t || sinTildes(p.nombre + ' ' + p.ingredientes.join(' ')).includes(t));
  const el = $('[data-lista]'); if (!el) return;
  renovar(el, html`${cats.map((c) => { const l = ver.filter((p) => p.categoria === c.id); return l.length || !t ? html`<section class="bloque"><h2>${c.nombre}${c.activa ? '' : html` <span class="marca-dato">Oculta</span>`}</h2>${l.length ? html`<ul class="prods">${l.map((p) => { const pr = promos.find((x) => x.productos.includes(p.id)); return html`<li class="prod ${p.agotado ? 'esta-agotado' : ''} ${p.activo ? '' : 'oculto'}" data-prod="${p.id}">
      <button type="button" class="prod-abre" data-editar="${p.id}">${p.foto ? redonda(p.foto, EN_TIRA) : html`<span class="redonda sin-foto" aria-hidden="true"></span>`}<span><strong>${p.nombre}</strong><small>${p.activo ? 'Editar' : 'Oculto. Editar'}${pr ? `. Promoción, ${pr.valor} % menos` : ''}</small></span></button>
      <div class="prod-precios">${p.tamanos.map((x) => html`<button type="button" data-precio="${p.id}" data-tam="${x.id}" aria-label="Cambiar precio de ${p.nombre}${p.tamanos.length > 1 ? ', ' + x.nombre : ''}, ahora ${usd(x.precio)}">${p.tamanos.length > 1 ? html`<small>${x.nombre}</small>` : ''}<b data-cifra>${usd(x.precio)}</b><i class="guardado" data-libre aria-hidden="true">${icono('ok')}</i></button>`)}</div>
      <button type="button" class="agota" role="switch" aria-checked="${String(p.agotado)}" data-agota="${p.id}" aria-label="${p.nombre} agotado"><i></i><span>Agotado</span></button></li>`; })}</ul>` : html`<p class="ayuda">Esta categoría está vacía.</p>`}</section>` : ''; })}${!ver.length && t ? html`<div class="vacio"><p>No hay nada con «${buscaM}».</p></div>` : ''}`);
}
// El precio guardado lo confirma en el mismo botón que se tocó
function guardado(pid, tid) {
  const b = $(`[data-precio="${CSS.escape(pid)}"][data-tam="${CSS.escape(tid)}"] .guardado`); if (!b) return;
  clearTimeout(b._t); b.classList.add('si'); b._t = setTimeout(() => b.classList.remove('si'), 1900);
}
async function hojaPrecio(pid, tid) {
  const p = await D.producto(pid), t = p.tamanos.find((x) => x.id === tid);
  const d = hoja(`${p.nombre}${p.tamanos.length > 1 ? ', ' + t.nombre.toLowerCase() : ''}`, html`<form novalidate><label class="campo precio-grande"><span>Precio en dólares</span><input name="v" inputmode="decimal" autocomplete="off" value="${decimal(t.precio)}"><em class="error" role="alert"></em></label><p class="ayuda" data-otros></p></form>`, { clase: 'chica', pie: html`<button type="button" class="btn" data-ok>Guardar precio</button>` });
  const i = $('input', d);
  const ok = async () => {
    const v = leerCentavos(i.value);
    if (!v) { $('.error', d).textContent = 'Escriba un precio, por ejemplo 7,54'; i.focus(); return; }
    if (!ocupar($('[data-ok]', d), 'Guardando')) return;
    const ahora = await D.producto(pid);
    await D.guardarProducto({ id: pid, tamanos: ahora.tamanos.map((x) => (x.id === tid ? { ...x, precio: v } : x)), origen: 'del negocio' });
    d.cerrar(); guardado(pid, tid); aviso(`${p.nombre}: ${usd(v)}`, { boton: 'Deshacer', accion: () => D.guardarProducto(ahora) });
  };
  $('[data-ok]', d).onclick = ok; $('form', d).onsubmit = (e) => { e.preventDefault(); ok(); };
  i.focus(); i.select();
}
function reducirFoto(archivo) {
  return new Promise((ok, mal) => {
    const u = URL.createObjectURL(archivo), im = new Image();
    im.onload = () => { const l = Math.min(im.width, im.height), k = Math.min(720, l), c = document.createElement('canvas'); c.width = c.height = k; c.getContext('2d').drawImage(im, (im.width - l) / 2, (im.height - l) / 2, l, l, 0, 0, k, k); URL.revokeObjectURL(u); ok(c.toDataURL('image/jpeg', 0.82)); };
    im.onerror = () => { URL.revokeObjectURL(u); mal(new Error('foto')); };
    im.src = u;
  });
}
async function hojaProducto(pid) {
  const [cats, exs, ps] = await Promise.all([D.categorias(), D.extras(), D.productos()]);
  const p = pid ? ps.find((x) => x.id === pid) : { nombre: '', descripcion: '', ingredientes: [], categoria: cats[0]?.id, extras: [], activo: true, foto: null, tamanos: (ps.find((x) => x.categoria === cats[0]?.id)?.tamanos || [{ id: 'unico', nombre: 'Único' }]).map((t) => ({ ...t, precio: null })) };
  let foto = p.foto, k = 0;
  const filaTam = (t) => html`<li data-tid="${t.id || 'n' + Date.now().toString(36) + k++}"><label class="campo"><span>Tamaño</span><input data-n value="${t.nombre}" maxlength="24" autocomplete="off"></label><label class="campo"><span>cm</span><input data-cm inputmode="numeric" value="${t.cm || ''}" maxlength="3" autocomplete="off"></label><label class="campo"><span>Precio $</span><input data-pv inputmode="decimal" value="${t.precio === null || t.precio === undefined ? '' : decimal(t.precio)}" maxlength="9" autocomplete="off"></label><button type="button" class="redondo" data-quita-tam aria-label="Quitar tamaño">${icono('basura')}</button></li>`;
  const d = hoja(pid ? p.nombre : 'Producto nuevo', html`<form class="form-prod" novalidate>
    <div class="foto-prod"><div data-foto></div><label class="btn suave">${icono('camara')} <span>Cambiar foto</span><input type="file" accept="image/*" class="oculto-vista" data-archivo></label><button type="button" class="enlace" data-sin-foto>Quitar</button></div>
    <label class="campo" data-c="nombre"><span>Nombre</span><input name="nombre" value="${p.nombre}" maxlength="60" autocomplete="off"><em class="error" role="alert"></em></label>
    <label class="campo"><span>Categoría</span><select name="categoria">${cats.map((c) => html`<option value="${c.id}" ${c.id === p.categoria ? html`selected` : ''}>${c.nombre}</option>`)}</select></label>
    <label class="campo"><span>Ingredientes, separados por coma</span><textarea name="ingredientes" maxlength="300">${p.ingredientes.join(', ')}</textarea></label>
    <fieldset><legend class="campo">Tamaños y precios</legend><ul class="tams">${p.tamanos.map(filaTam)}</ul><em class="error" role="alert" data-e-tam></em><button type="button" class="enlace" data-otro-tam>Agregar otro tamaño</button></fieldset>
    ${exs.length ? html`<fieldset class="extras"><legend>Extras que se le pueden agregar</legend><div>${exs.map((x) => html`<label><input type="checkbox" name="ex" value="${x.id}" ${p.extras.includes(x.id) ? html`checked` : ''}><span>${x.nombre}</span></label>`)}</div></fieldset>` : ''}
    <label class="interruptor"><input type="checkbox" name="activo" ${p.activo ? html`checked` : ''}><i></i><span>Se ve en el menú</span></label>
    ${pid ? html`<button type="button" class="enlace rojo" data-borrar>Borrar este producto</button>` : ''}</form>`, { clase: 'alta', pie: html`<button type="button" class="btn" data-ok>${pid ? 'Guardar cambios' : 'Agregar al menú'}</button>` });
  const verFoto = () => { pintar($('[data-foto]', d), foto ? redonda(foto, 110) : html`<span class="redonda sin-foto"></span>`); $('[data-sin-foto]', d).hidden = !foto; $('.foto-prod .btn span', d).textContent = foto ? 'Cambiar foto' : 'Poner una foto'; };
  verFoto();
  $('[data-archivo]', d).onchange = async (e) => { const a = e.target.files[0]; if (!a) return; try { foto = { src: await reducirFoto(a), origen: 'del negocio' }; verFoto(); } catch (x) { aviso('Esa foto no se pudo leer. Pruebe con otra'); } };
  $('[data-sin-foto]', d).onclick = () => { foto = null; verFoto(); };
  $('[data-otro-tam]', d).onclick = () => { const u = document.createElement('div'); pintar(u, filaTam({ nombre: '', precio: null })); const li = u.firstElementChild; $('.tams', d).append(li); $('input', li).focus(); };
  d.addEventListener('click', async (e) => {
    if (e.target.closest('[data-quita-tam]')) { if ($$('.tams li', d).length > 1) e.target.closest('li').remove(); else $('[data-e-tam]', d).textContent = 'Hace falta al menos un tamaño'; }
    if (e.target.closest('[data-borrar]') && await confirmar(`¿Borrar ${p.nombre}?`, 'Deja de salir en el menú. Los pedidos que ya lo llevan quedan igual.', 'Borrar')) { const antes = await D.borrarProducto(pid); d.cerrar(); aviso(`${p.nombre} borrado`, { boton: 'Deshacer', accion: () => D.guardarProducto(antes) }); }
  });
  $('form', d).onsubmit = (e) => { e.preventDefault(); $('[data-ok]', d).click(); };
  $('[data-ok]', d).onclick = async (e) => {
    const f = $('form', d), nombre = f.nombre.value.trim();
    const tamanos = $$('.tams li', d).map((li) => ({ id: li.dataset.tid, nombre: $('[data-n]', li).value.trim() || 'Único', cm: Number($('[data-cm]', li).value.replace(/\D/g, '')) || 0, precio: leerCentavos($('[data-pv]', li).value) })).map((t) => { if (!t.cm) delete t.cm; return t; });
    $('[data-c=nombre] .error', d).textContent = nombre ? '' : 'Escriba el nombre';
    $('[data-e-tam]', d).textContent = tamanos.every((t) => t.precio) ? '' : 'A cada tamaño le hace falta su precio';
    if (!nombre) { f.nombre.focus(); return; }
    if (!tamanos.every((t) => t.precio)) { $$('[data-pv]', d).find((x) => !leerCentavos(x.value)).focus(); return; }
    e.target.disabled = true;
    try {
      await D.guardarProducto({ ...(pid ? { id: pid } : {}), nombre, categoria: f.categoria.value, ingredientes: f.ingredientes.value.split(',').map((x) => x.trim()).filter(Boolean), tamanos, extras: $$('[name=ex]:checked', d).map((x) => x.value), activo: f.activo.checked, foto, origen: 'del negocio' });
      d.cerrar(); aviso(pid ? `${nombre}: guardado` : `${nombre} ya está en el menú`);
    } catch (x) { e.target.disabled = false; aviso('No se guardó. Quizá falta espacio en el aparato'); }
  };
}
async function hojaCategorias() {
  const d = hoja('Categorías', html`<ul class="editables" data-l></ul><form class="agrega"><label class="campo"><span>Categoría nueva</span><input name="nombre" maxlength="40" autocomplete="off"></label><button class="btn" type="submit">Agregar</button></form>`, { clase: 'alta' });
  const ver = async () => pintar($('[data-l]', d), html`${(await D.categorias()).map((c) => html`<li data-id="${c.id}"><label class="campo"><span class="oculto-vista">Nombre</span><input value="${c.nombre}" maxlength="40"></label><label class="interruptor"><input type="checkbox" ${c.activa ? html`checked` : ''}><i></i><span>Se ve</span></label><button type="button" class="redondo" aria-label="Borrar ${c.nombre}">${icono('basura')}</button></li>`)}`);
  await ver();
  d.addEventListener('change', async (e) => { const li = e.target.closest('[data-id]'); if (!li) return; if (e.target.type === 'checkbox') await D.guardarCategoria({ id: li.dataset.id, activa: e.target.checked }); else if (e.target.value.trim()) await D.guardarCategoria({ id: li.dataset.id, nombre: e.target.value.trim() }); else { ver(); return; } aviso('Guardado'); });
  d.addEventListener('click', async (e) => { const b = e.target.closest('li .redondo'); if (!b) return; const r = await D.borrarCategoria(b.closest('li').dataset.id); if (r.ok) { aviso('Categoría borrada'); ver(); } else aviso(`Tiene ${plural(r.productos, 'producto', 'productos')}. Páselos a otra categoría primero`); });
  $('form', d).onsubmit = async (e) => { e.preventDefault(); const v = e.target.nombre.value.trim(); if (!v) { e.target.nombre.focus(); return; } await D.guardarCategoria({ nombre: v }); e.target.reset(); ver(); };
}
async function hojaExtras() {
  const [exs, ps] = await Promise.all([D.extras(), D.productos()]);
  const tams = [...new Map(ps.filter((p) => p.extras.length).flatMap((p) => p.tamanos).map((t) => [t.id, t.nombre])).entries()];
  let l = exs.map((x) => ({ ...x }));
  const fila = (x, i) => html`<li data-i="${i}"><label class="campo ex-n"><span>Extra</span><input data-n value="${x.nombre}" maxlength="40" autocomplete="off"></label>${tams.map(([t, nom]) => html`<label class="campo"><span>${nom} $</span><input data-t="${t}" inputmode="decimal" maxlength="8" autocomplete="off" value="${Number.isInteger(x.precios[t]) ? decimal(x.precios[t]) : ''}"></label>`)}<button type="button" class="redondo" aria-label="Quitar ${x.nombre || 'extra'}">${icono('basura')}</button></li>`;
  const d = hoja('Extras', html`<ul class="editables ex" data-l>${l.map(fila)}</ul><button type="button" class="enlace" data-otro>Agregar otro extra</button><p class="error" role="alert" data-e></p>`, { clase: 'alta', pie: html`<button type="button" class="btn" data-ok>Guardar extras</button>` });
  const leer = () => $$('[data-l] li', d).map((li) => { const x = l[li.dataset.i]; const precios = {}; let mal = false; $$('[data-t]', li).forEach((i) => { const v = i.value.trim() === '' ? null : leerCentavos(i.value); if (v === null) mal = true; else precios[i.dataset.t] = v; }); return { ...x, nombre: $('[data-n]', li).value.trim(), precios, mal }; });
  d.addEventListener('click', (e) => { if (e.target.closest('li .redondo')) e.target.closest('li').remove(); });
  $('[data-otro]', d).onclick = () => { l.push({ nombre: '', precios: {}, origen: 'del negocio' }); const u = document.createElement('div'); pintar(u, fila(l.at(-1), l.length - 1)); $('[data-l]', d).append(u.firstElementChild); $$('[data-l] li', d).at(-1).querySelector('input').focus(); };
  $('[data-ok]', d).onclick = async () => { const r = leer(); if (r.some((x) => x.mal || !x.nombre)) { $('[data-e]', d).textContent = 'Hay un extra sin nombre o sin precio'; $('[data-e]', d).scrollIntoView({ block: 'center' }); return; } await D.guardarExtras(r.map(({ mal, ...x }) => x)); d.cerrar(); aviso('Extras guardados'); };
}

/* ================= Clientes ================= */
let buscaC = '';
async function verClientes() {
  pintar(main, html`${cabeza('Clientes')}<div class="p-herr"><label class="buscador">${icono('buscar')}<span class="oculto-vista">Buscar cliente</span><input type="search" data-buscac value="${buscaC}" placeholder="Nombre o teléfono" autocomplete="off"></label></div><div data-lista></div>`);
  await listaClientes();
}
async function listaClientes() {
  const t = sinTildes(buscaC.trim()), num = t.replace(/\D/g, ''), l = (await D.clientes()).filter((c) => !t || sinTildes(c.nombre).includes(t) || (num && c.telefono.replace(/\D/g, '').includes(num)));
  const el = $('[data-lista]'); if (!el) return;
  renovar(el, l.length ? html`<ul class="clis">${l.map((c) => html`<li><button type="button" data-cli="${c.id}"><span><strong>${c.nombre}</strong><small>${c.telefono} ${c.ejemplo ? marcaOrigen('ejemplo') : ''}</small></span><span class="cli-n"><b>${usd(c.total)}</b><small>${plural(c.pedidos.length, 'pedido', 'pedidos')}</small></span></button></li>`)}</ul>` : html`<div class="vacio"><p>${t ? `Nadie con «${buscaC}».` : 'Los clientes aparecen solos con su primer pedido.'}</p></div>`);
}
async function hojaCliente(cid) {
  const c = (await D.clientes()).find((x) => x.id === cid); if (!c) return;
  const u = c.pedidos[0];
  hoja(c.nombre, html`<div class="cli-ficha"><p>${c.telefono}. ${plural(c.pedidos.length, 'pedido', 'pedidos')}, ${usd(c.total)} en total.</p><p>La última vez pidió ${resumenLineas(u)}.</p><h3>Sus pedidos</h3><ul>${c.pedidos.slice(0, 12).map((p) => html`<li><a href="#/pedidos/${p.id}" data-cerrar><span>#${p.numero}, ${fechaTexto(D.diaTexto(new Date(p.creado)))}</span><span>${D.ESTADOS[p.estado]}</span><b>${usd(p.total)}</b></a></li>`)}</ul></div>`, { pie: html`<a class="btn wa" href="${enlaceWa(`Hola, ${c.nombre}. Le escribimos de ${n.nombre}.`)}" target="_blank" rel="noopener noreferrer">${icono('wa')} Escribirle por WhatsApp</a>` });
}

/* ================= Más ================= */
const MAS = { promociones: ['Promociones', 'Descuentos con fecha de inicio y de cierre', 'promo'], zonas: ['Zonas de delivery', 'Dónde lleva y cuánto cobra', 'moto'], horario: ['Horario', 'Lo que sale en el sitio', 'hoy'], tasa: ['Tasa del día', 'Para mostrar el total en bolívares', 'tasa'], mitad: ['Cobro de mitad y mitad', 'La más cara o el promedio', 'mitad'], ventas: ['Ventas de la semana', 'Con pedidos de ejemplo', 'barras'] };
async function verMas({ b }) {
  if (MAS[b]) { await PANT[b](); return; }
  pintar(main, html`${cabeza('Más')}<ul class="mas">${Object.entries(MAS).map(([k, [t, s, i]]) => html`<li><a href="#/mas/${k}">${icono(i)}<span><strong>${t}</strong><small>${s}</small></span>${icono('sig')}</a></li>`)}</ul>
    <ul class="mas dos-mas"><li><a href="${enlace('index.html')}">${icono('tienda')}<span><strong>Ver el sitio como su cliente</strong></span>${icono('sig')}</a></li><li><a href="${enlace('recorrido.html')}">${icono('volver')}<span><strong>Recorrido de la demostración</strong></span>${icono('sig')}</a></li></ul>
    <div class="mas-pie"><button type="button" class="btn suave" data-instalar hidden>${icono('descargar')} Instalar aplicación</button><button type="button" class="btn suave rojo" data-restablecer>Restablecer datos de ejemplo</button><p class="ayuda">Todo se guarda en este aparato. Un pedido hecho en otro teléfono no aparece aquí. Versión ${$('meta[name=build]').content}.</p></div>`);
  instalable();
}
const PANT = { promociones: verPromos, zonas: verZonas, horario: verHorario, tasa: verTasa, mitad: verMitad, ventas: verVentas };
async function verPromos() {
  const l = await D.promociones(), hoy = D.diaTexto();
  const est = (p) => (!p.activa ? 'En pausa' : hoy < p.desde ? `Empieza el ${fechaTexto(p.desde)}` : hoy > p.hasta ? `Venció el ${fechaTexto(p.hasta)}` : `Vigente hasta el ${fechaTexto(p.hasta)}`);
  pintar(main, html`${cabeza('Promociones', html`<button type="button" class="btn" data-promo="">${icono('sumar')} Promoción</button>`, '#/mas')}${l.length ? html`<ul class="simples">${l.map((p) => html`<li><button type="button" data-promo="${p.id}"><span><strong>${p.titulo}</strong><small class="${D.estaVigente(p) ? 'vive' : ''}">${est(p)}</small></span><b>${p.valor} %</b>${icono('sig')}</button></li>`)}</ul>` : html`<div class="vacio"><p>Todavía no hay promociones.</p></div>`}<p class="ayuda">Las vencidas y las que están en pausa no salen en ninguna parte del sitio.</p>`);
}
async function hojaPromo(pid) {
  const hoy = D.diaTexto(), p = (await D.promociones()).find((x) => x.id === pid) || { titulo: '', descripcion: '', valor: 10, productos: [], desde: hoy, hasta: D.sumarDias(hoy, 7), activa: true, tipo: 'porcentaje' };
  const ps = (await D.productos()).filter((x) => x.activo);
  const d = hoja(pid ? 'Editar promoción' : 'Promoción nueva', html`<form class="form-prod" novalidate><label class="campo"><span>Título</span><input name="titulo" maxlength="60" value="${p.titulo}" autocomplete="off"></label><label class="campo"><span>Descripción</span><input name="descripcion" maxlength="140" value="${p.descripcion}" autocomplete="off"></label><div class="tres-c"><label class="campo"><span>Descuento %</span><input name="valor" inputmode="numeric" maxlength="2" value="${p.valor}"></label><label class="campo"><span>Desde</span><input type="date" name="desde" value="${p.desde}"></label><label class="campo"><span>Hasta</span><input type="date" name="hasta" value="${p.hasta}"></label></div><fieldset class="extras"><legend>¿En qué productos?</legend><div>${ps.map((x) => html`<label><input type="checkbox" name="pr" value="${x.id}" ${p.productos.includes(x.id) ? html`checked` : ''}><span>${x.nombre}</span></label>`)}</div></fieldset><label class="interruptor"><input type="checkbox" name="activa" ${p.activa ? html`checked` : ''}><i></i><span>Activa</span></label><p class="error" role="alert" data-e></p>${pid ? html`<button type="button" class="enlace rojo" data-borrar>Borrar esta promoción</button>` : ''}</form>`, { clase: 'alta', pie: html`<button type="button" class="btn" data-ok>Guardar promoción</button>` });
  if (pid) $('[data-borrar]', d).onclick = async () => { await D.borrarPromocion(pid); d.cerrar(); aviso('Promoción borrada', { boton: 'Deshacer', accion: () => { const { id, ...x } = p; D.guardarPromocion(x); } }); };
  $('form', d).onsubmit = (e) => e.preventDefault();
  $('[data-ok]', d).onclick = async () => {
    const f = $('form', d), v = Number(f.valor.value.replace(/\D/g, '')), prods = $$('[name=pr]:checked', d).map((x) => x.value);
    const mal = !f.titulo.value.trim() ? 'Escriba el título' : !(v > 0 && v < 100) ? 'El descuento va de 1 a 99' : !f.desde.value || !f.hasta.value ? 'Ponga las dos fechas' : f.hasta.value < f.desde.value ? 'La fecha de cierre va después de la de inicio' : !prods.length ? 'Escoja al menos un producto' : '';
    if (mal) { $('[data-e]', d).textContent = mal; $('[data-e]', d).scrollIntoView({ block: 'center' }); return; }
    await D.guardarPromocion({ ...(pid ? { id: pid } : {}), tipo: 'porcentaje', titulo: f.titulo.value.trim(), descripcion: f.descripcion.value.trim(), valor: v, productos: prods, desde: f.desde.value, hasta: f.hasta.value, activa: f.activa.checked, origen: 'del negocio' });
    d.cerrar(); aviso('Promoción guardada');
  };
}
async function verZonas() {
  const l = await D.zonas();
  pintar(main, html`${cabeza('Zonas de delivery', '', '#/mas')}${sedes.map((s) => html`<section class="bloque"><h2>${sedes.length > 1 ? s.nombre : 'Zonas'}</h2><ul class="simples">${l.filter((z) => z.sede === s.id).map((z) => html`<li><button type="button" data-zona="${z.id}" data-s="${s.id}"><span><strong>${z.nombre}</strong><small>${z.activa ? '' : 'En pausa '}${z.origen === 'ejemplo' ? marcaOrigen('ejemplo') : ''}</small></span><b>${usd(z.costo)}</b>${icono('sig')}</button></li>`)}</ul><button type="button" class="btn suave" data-zona="" data-s="${s.id}">${icono('sumar')} Zona${sedes.length > 1 ? ` en ${s.nombre}` : ''}</button></section>`)}`);
}
async function hojaZona(zid, sid) {
  const z = (await D.zonas()).find((x) => x.id === zid) || { nombre: '', costo: null, activa: true, sede: sid };
  const d = hoja(zid ? 'Editar zona' : 'Zona nueva', html`<form class="form-prod" novalidate><label class="campo"><span>Zona</span><input name="nombre" maxlength="60" value="${z.nombre}" autocomplete="off"></label><label class="campo"><span>Costo en dólares</span><input name="costo" inputmode="decimal" maxlength="8" value="${z.costo === null ? '' : decimal(z.costo)}" autocomplete="off"></label><label class="interruptor"><input type="checkbox" name="activa" ${z.activa ? html`checked` : ''}><i></i><span>Se puede escoger</span></label><p class="error" role="alert" data-e></p>${zid ? html`<button type="button" class="enlace rojo" data-borrar>Borrar esta zona</button>` : ''}</form>`, { clase: 'chica', pie: html`<button type="button" class="btn" data-ok>Guardar zona</button>` });
  const ok = async () => { const f = $('form', d), c = leerCentavos(f.costo.value); if (!f.nombre.value.trim() || c === null) { $('[data-e]', d).textContent = 'Hace falta el nombre y el costo. Si no cobra, ponga 0'; return; } await D.guardarZona({ ...(zid ? { id: zid } : {}), sede: z.sede, nombre: f.nombre.value.trim(), costo: c, activa: f.activa.checked, origen: 'del negocio' }); d.cerrar(); aviso('Zona guardada'); };
  $('[data-ok]', d).onclick = ok; $('form', d).onsubmit = (e) => { e.preventDefault(); ok(); };
  if (zid) $('[data-borrar]', d).onclick = async () => { await D.borrarZona(zid); d.cerrar(); aviso('Zona borrada', { boton: 'Deshacer', accion: () => { const { id, ...x } = z; D.guardarZona(x); } }); };
}
async function verHorario() {
  sedes = await D.sedes();
  pintar(main, html`${cabeza('Horario', '', '#/mas')}${sedes.map((s) => { const h = horarioResumido(s.horario.dias); return html`<section class="bloque"><h2>${sedes.length > 1 ? s.nombre : 'Todos los días'} ${marcaOrigen(s.horario.origen)}</h2>${h.length ? html`<ul class="horas">${h.map((g) => html`<li><span>${g.dias}</span><b>${g.horas}</b></li>`)}</ul>` : html`<p class="ayuda">Falta el horario de esta sede.</p>`}<button type="button" class="btn suave" data-horario="${s.id}">${h.length ? 'Cambiar horario' : 'Poner el horario'}</button></section>`; })}`);
}
function hojaHorario(sid) {
  const s = sedes.find((x) => x.id === sid);
  const dias = [1, 2, 3, 4, 5, 6, 0].map((d) => s.horario.dias.find((x) => x.dia === d) || { dia: d, abre: '11:00', cierra: '21:00', cerrado: false });
  const d = hoja(`Horario${sedes.length > 1 ? ' de ' + s.nombre : ''}`, html`<ul class="dias">${dias.map((x) => html`<li data-dia="${x.dia}"><strong>${DIAS[x.dia]}</strong><label class="interruptor"><input type="checkbox" data-ab ${x.cerrado ? '' : html`checked`}><i></i><span>Abre</span></label><label class="campo"><span class="oculto-vista">Abre a las</span><input type="time" data-a value="${x.abre}"></label><label class="campo"><span class="oculto-vista">Cierra a las</span><input type="time" data-c value="${x.cierra}"></label></li>`)}</ul><button type="button" class="enlace" data-copia>Poner todos como el lunes</button><p class="error" role="alert" data-e></p>`, { clase: 'alta', pie: html`<button type="button" class="btn" data-ok>Guardar horario</button>` });
  const pone = (li) => { const c = !$('[data-ab]', li).checked; $$('input[type=time]', li).forEach((i) => { i.disabled = c; }); };
  $$('li', d).forEach(pone); d.addEventListener('change', (e) => { if (e.target.matches('[data-ab]')) pone(e.target.closest('li')); });
  $('[data-copia]', d).onclick = () => { const l = $$('.dias li', d); l.slice(1).forEach((li) => { $('[data-ab]', li).checked = $('[data-ab]', l[0]).checked; $('[data-a]', li).value = $('[data-a]', l[0]).value; $('[data-c]', li).value = $('[data-c]', l[0]).value; pone(li); }); };
  $('[data-ok]', d).onclick = async () => { const r = $$('.dias li', d).map((li) => ({ dia: +li.dataset.dia, cerrado: !$('[data-ab]', li).checked, abre: $('[data-a]', li).value || '11:00', cierra: $('[data-c]', li).value || '21:00' })); const mal = r.find((x) => !x.cerrado && x.cierra <= x.abre); if (mal) { $('[data-e]', d).textContent = `${DIAS[mal.dia]}: la hora de cierre va después de la de abrir`; return; } await D.guardarHorario(sid, r); d.cerrar(); aviso('Horario guardado'); };
}
async function verTasa() {
  const t = await D.tasa();
  pintar(main, html`${cabeza('Tasa del día', '', '#/mas')}<div class="tasa-hoy">${t ? html`<b>${tasaTexto(t.e4)}</b><span>por dólar, ${t.fuente === 'bcv' ? 'tasa oficial' : 'escrita a mano'}, del ${fechaTexto(t.dia)}${t.dia === D.diaTexto() ? '' : '. No es de hoy'}</span>` : html`<b>Sin tasa</b><span>Los totales salen solo en dólares.</span>`}</div>
    <button type="button" class="btn" data-bcv>Buscar la oficial de hoy</button>
    <form class="agrega tasa-f" novalidate><label class="campo"><span>O escríbala a mano</span><input name="t" inputmode="decimal" autocomplete="off" placeholder="Ej.: 298,14"><em class="error" role="alert"></em></label><button class="btn suave" type="submit">Usar esta</button></form><p class="ayuda">Si se va el internet, queda guardada la última con su fecha. Los pedidos hechos conservan la tasa de ese momento.</p>`);
  $('[data-bcv]').onclick = async (e) => { const suelta = ocupar(e.currentTarget, 'Buscando la tasa'); if (!suelta) return; const ok = await D.buscarTasa(); suelta(); aviso(ok ? 'Tasa actualizada' : 'Sin internet. Escríbala a mano'); };
  $('.tasa-f').onsubmit = async (e) => { e.preventDefault(); const v = leerTasa(e.target.t.value); if (!v) { $('.error', e.target).textContent = 'Escriba un número, por ejemplo 298,14'; return; } await D.tasaManual(v); aviso('Tasa guardada'); };
}
async function verMitad() {
  const a = await D.ajustes();
  pintar(main, html`${cabeza('Cobro de mitad y mitad', '', '#/mas')}<p>¿Cuánto cuesta una pizza con dos sabores? ${marcaOrigen(n.mitadYMitad.origen)}</p><div class="opciones una" data-mitad>${[['mayor', 'La mitad más cara', 'Una mitad de $8 y otra de $6 se cobra a $8'], ['promedio', 'El promedio de las dos', 'Una mitad de $8 y otra de $6 se cobra a $7']].map(([v, t, s]) => html`<label class="opcion"><input type="radio" name="cobro" value="${v}" ${a.cobroMitad === v ? html`checked` : ''}><span><strong>${t}</strong><small>${s}</small></span></label>`)}</div>`);
  $('[data-mitad]').onchange = async (e) => { await D.guardarAjustes({ cobroMitad: e.target.value }); aviso('Guardado. Ya se cobra así en el menú'); };
}
async function verVentas() {
  const e = await D.estadisticas(7), max = Math.max(1, ...e.serie.map((d) => d.total)), mejor = e.sabores[0]?.[1] || 1;
  pintar(main, html`${cabeza('Ventas de la semana', marcaOrigen('ejemplo'), '#/mas')}<div class="tasa-hoy"><b>${usd(e.total)}</b><span>en ${plural(e.pedidos, 'pedido', 'pedidos')} de los últimos 7 días</span></div>
    <section class="bloque"><h2>Por día</h2><ul class="barras">${e.serie.map((d) => html`<li><span>${DIAS[new Date(d.dia + 'T12:00').getDay()].slice(0, 3)}</span><i style="--v:${(d.total / max).toFixed(3)}"></i><b>${usd(d.total)}</b></li>`)}</ul></section>
    <section class="bloque"><h2>Lo más pedido</h2><ul class="barras largo">${e.sabores.map(([s, v]) => html`<li><span>${s}</span><i style="--v:${(v / mejor).toFixed(3)}"></i><b>${v}</b></li>`)}</ul></section>
    ${e.porSede.length > 1 ? html`<section class="bloque"><h2>Por sede</h2><ul class="horas">${e.porSede.map(([s, v]) => html`<li><span>${s}</span><b>${plural(v, 'pedido', 'pedidos')}</b></li>`)}</ul></section>` : ''}<p class="ayuda">Salen de los pedidos guardados en este aparato, incluidos los de ejemplo.</p>`);
}

/* ================= Arranque ================= */
const VISTAS = { hoy: verHoy, pedidos: verPedidos, menu: verMenu, clientes: verClientes, mas: verMas };
let ultima = '', ultimoB = '';
const ver = enTurno(async () => {
  const r = ruta(), clave = r.a + (r.a === 'pedidos' ? (r.b ? '1' : '') : r.b);
  misma = clave === ultima && ['hoy', 'pedidos'].includes(r.a);
  const antes = misma ? tomar(main, '.ped') : null, v = viaje, foto = antes?.get(v?.pid);
  if (ultima && clave !== ultima) soltarToque();
  await VISTAS[r.a](r);
  $$('[data-tab]').forEach((a, i) => { if (a.dataset.tab === r.a) { a.setAttribute('aria-current', 'page'); $('.p-ind').style.setProperty('--i', i); } else a.removeAttribute('aria-current'); });
  if (misma) {
    const vecinos = acomodar(antes, main, '.ped');
    if (v && viaje === v) { viaje = null; if (foto && !foto.nodo.isConnected) aSuLista(foto, $(`.pestanas a[href$="//${v.estado}"]`) || $(`.cifra[href$="//${v.estado}"]`) || $('.cifra.ancha'), vecinos); }
  }
  if (clave !== ultima) { // entrar a un detalle viene de la derecha y volver, de la izquierda. Entre pestañas no se anima
    scrollTo(0, 0); if (ultima && r.a === ultimoB[0] && !!r.b !== !!ultimoB[1]) entra(main, r.b ? 1 : -1);
    ultima = clave; ultimoB = [r.a, r.b];
  }
  contarNuevos();
});
async function contarNuevos() { const k = (await D.pedidos()).filter((p) => p.estado === 'confirmar').length; $$('[data-nuevos]').forEach((x) => { x.textContent = k || ''; x.hidden = !k; }); }
(async () => {
  main = $('#main');
  n = await D.negocio(); window.ponerTema(n.colores); document.title = `Panel. ${n.nombre}, demostración`;
  const cab = document.createElement('div'); cab.className = 'arriba'; pintar(cab, franja('dueno')); document.body.prepend(cab);
  const nav = document.createElement('nav'); nav.className = 'p-nav'; nav.setAttribute('aria-label', 'Panel');
  pintar(nav, html`<i class="p-ind" aria-hidden="true"></i><p class="p-marca">${n.logo ? html`<img src="${n.logo.src}" width="40" height="40" alt="">` : ''}<span>${n.nombre}</span></p>${TABS.map(([k, t, i]) => html`<a href="#/${k}" data-tab="${k}">${icono(i)}<span>${t}</span>${k === 'pedidos' ? html`<em data-nuevos hidden></em>` : ''}</a>`)}`);
  main.before(nav); const alto = () => nav.style.setProperty('--y0', nav.querySelector('a').offsetTop + 'px'); alto(); addEventListener('resize', alto);
  try { sedes = await D.sedes(); await ver(); } catch (e) { console.error(e); pintar(main, html`<div class="vacio"><p>No se pudo abrir el panel en este navegador. Cierre las otras pestañas y vuelva a entrar.</p></div>`); return; }
  addEventListener('hashchange', () => { cerrarHojas(); ver(); });
  main.addEventListener('click', async (e) => {
    const c = (s) => e.target.closest(s); let b;
    // Al mover un pedido, el siguiente sube bajo el dedo: el segundo toque de un doble toque no es para él
    if (c('[data-avanza],[data-callado]') && performance.now() - movido < 450) { e.preventDefault(); return; }
    if ((b = c('[data-avanza]'))) { if (b.dataset.ya) { e.preventDefault(); return; } b.dataset.ya = 1; await mover(b.dataset.avanza, b.dataset.a); } else if ((b = c('[data-callado]'))) { b.disabled = true; await mover(b.dataset.callado, b.dataset.a); } else if ((b = c('[data-cancela]'))) hojaCancelar(b.dataset.cancela);
    else if ((b = c('[data-sede]'))) { sessionStorage.setItem(FS, b.dataset.sede); await ver(); $(`[data-sede="${b.dataset.sede}"]`)?.focus({ preventScroll: true }); } else if ((b = c('[data-precio]'))) hojaPrecio(b.dataset.precio, b.dataset.tam); else if ((b = c('[data-agota]'))) { const v = b.getAttribute('aria-checked') !== 'true', id = b.dataset.agota; b.setAttribute('aria-checked', v); b.closest('.prod').classList.toggle('esta-agotado', v); const p = await D.producto(id); await D.guardarProducto({ id, agotado: v }); aviso(v ? `${p.nombre}: agotado por hoy` : `${p.nombre}: disponible otra vez`); } else if ((b = c('[data-editar]'))) hojaProducto(b.dataset.editar); else if (c('[data-nuevo]')) hojaProducto(''); else if (c('[data-cats]')) hojaCategorias(); else if (c('[data-extras]')) hojaExtras(); else if ((b = c('[data-cli]'))) hojaCliente(b.dataset.cli); else if ((b = c('[data-promo]'))) hojaPromo(b.dataset.promo); else if ((b = c('[data-zona]'))) hojaZona(b.dataset.zona, b.dataset.s); else if ((b = c('[data-horario]'))) hojaHorario(b.dataset.horario);
    else if (c('[data-restablecer]') && await confirmar('¿Restablecer los datos de ejemplo?', 'Se borran los pedidos y los cambios que hizo en este aparato, y todo vuelve al principio.', 'Restablecer')) { await D.restablecer(); sedes = await D.sedes(); aviso('Todo quedó como al principio'); ir('#/hoy'); }
  });
  main.addEventListener('input', (e) => { if (e.target.matches('[data-busca]')) { buscaM = e.target.value; listaMenu(); } if (e.target.matches('[data-buscac]')) { buscaC = e.target.value; listaClientes(); } });
  D.alCambiar(async (q) => {
    if (q === 'carrito') return;
    const a = ruta(), foco = document.activeElement, marca = foco?.dataset ? Object.entries(foco.dataset)[0] : null;
    if (q === 'horario' || q === 'todo') sedes = await D.sedes();
    if (a.a === 'menu') { if (['menu', 'promociones', 'todo'].includes(q)) await listaMenu(); } else await ver();
    if (marca && !foco.isConnected && !document.querySelector('dialog[open]')) $$(`[data-${marca[0].replace(/[A-Z]/g, (x) => '-' + x.toLowerCase())}="${CSS.escape(marca[1])}"]`)[0]?.focus({ preventScroll: true });
  });
  setInterval(() => { if (!document.hidden && ruta().a === 'hoy' && !document.querySelector('dialog[open]')) ver(); }, 60000);
  D.tasaAlDia(); servicio();
})();
