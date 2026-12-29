// Piezas del pedido que usan tanto el sitio como el menú: fila de producto, ficha y mitad y mitad.
import * as D from './datos.js';
import { precioExtra, precioMitades, precioProducto, promoDe, tamano, usd } from './dinero.js';
import { $, $$, EN_FILA, EN_TIRA, aviso, contador, hoja, html, icono, marcaOrigen, ocupar, pintar, redonda, sinTildes } from './util.js';
import { alPedido, cifra, llegaFoto, renovar } from './mover.js';
import { escalaDe, pizza } from './pizza.js';

export const corto = (t) => (t.cm ? `${t.nombre} ${t.cm} cm` : t.nombre);
export const ingredientesTexto = (p) => p.descripcion || p.ingredientes.join(', ');

export function precioHtml(p, tamId, promos) {
  const x = precioProducto(p, tamId, promos);
  return x.promo ? html`<s aria-label="Antes ${usd(x.lista)}">${usd(x.lista)}</s> <b>${usd(x.final)}</b>` : html`<b>${usd(x.final)}</b>`;
}
export function filaProducto(p, m) {
  const promo = promoDe(p.id, m.promos);
  return html`<li class="fila ${p.agotado ? 'agotado' : ''}" data-id="${p.id}">
    <button type="button" class="fila-abre" data-ficha="${p.id}" aria-label="Ver ${p.nombre}">
      ${p.foto ? redonda(p.foto, EN_FILA) : ''}
      <span class="fila-txt"><strong>${p.nombre}</strong>${ingredientesTexto(p) ? html`<span>${ingredientesTexto(p)}</span>` : ''}${promo ? html`<em class="etiqueta-promo">Promoción, ${promo.valor} % menos</em>` : ''}${p.origen === 'ejemplo' ? marcaOrigen(p.origen) : ''}</span>
    </button>
    ${p.agotado ? html`<p class="agotado-txt">Agotado por hoy</p>` : html`<div class="fila-precios">${p.tamanos.map((t) => html`<button type="button" class="precio" data-rapido="${p.id}" data-tam="${t.id}" aria-label="Agregar ${p.nombre}${p.tamanos.length > 1 ? ', ' + corto(t) : ''}, ${usd(precioProducto(p, t.id, m.promos).final)}">${p.tamanos.length > 1 ? html`<small>${t.cm ? t.cm + ' cm' : t.nombre}</small>` : ''}<span>${precioHtml(p, t.id, m.promos)}</span>${icono('sumar')}</button>`)}</div>`}
  </li>`;
}
// Los toques seguidos se guardan uno detrás de otro: ninguno se pierde y «Deshacer» quita solo el último
let cola = Promise.resolve();
const enFila = (f) => (cola = cola.then(f, f));
export async function agregarRapido(m, pid, tamId, foto) {
  const p = m.productos.find((x) => x.id === pid);
  if (!p || p.agotado) { aviso('Ese producto se agotó por hoy'); return; }
  alPedido(foto);
  const antes = await enFila(async () => { const l = await D.carrito(); await D.agregar({ producto: pid, tamano: tamId }); return l; });
  aviso(`${p.nombre}${p.tamanos.length > 1 ? ', ' + corto(tamano(p, tamId)).toLowerCase() : ''}: en su pedido`, { boton: 'Deshacer', accion: () => D.reponerCarrito(antes) });
}
// Tocar un precio agrega. Tocar el nombre o la foto abre la ficha.
export function escucharFilas(raiz, dameMenu) {
  raiz.addEventListener('click', (e) => {
    const r = e.target.closest('[data-rapido]'), f = e.target.closest('[data-ficha]');
    if (r) agregarRapido(dameMenu(), r.dataset.rapido, r.dataset.tam, $('.redonda', r.closest('.fila'))); else if (f) abrirFicha(dameMenu(), f.dataset.ficha, {}, $('.redonda', f.closest('.fila, .promo')));
  });
}
// Cada grupo lleva su propio nombre: en la portada hay dos a la vez
let grupo = 0;
const botonesTamano = (p, m, sel, precio) => { const g = `tam-${++grupo}`; return html`<div class="tamanos" role="radiogroup" aria-label="Tamaño">${p.tamanos.map((t) => html`<label><input type="radio" name="${g}" value="${t.id}" ${t.id === sel ? html`checked` : ''}><span><strong>${t.nombre}</strong>${t.cm ? html`<small>${t.cm} cm</small>` : ''}<b>${precio(t)}</b></span></label>`)}</div>`; };
export { botonesTamano };

export function abrirFicha(m, pid, inicial = {}, desde = null) {
  const p = m.productos.find((x) => x.id === pid);
  if (!p) return;
  const est = { tam: inicial.tam || p.tamanos.at(-1).id, extras: new Set(), n: 1 };
  const exs = m.extras.filter((x) => p.extras.includes(x.id));
  const d = hoja(p.nombre, html`<div class="ficha">
      ${p.foto ? html`<div class="ficha-foto"><div data-pizza></div><p class="nota-foto">${p.foto.origen === 'referencia' ? 'Foto de referencia. No es la pizza del negocio.' : ''}</p></div>` : ''}
      <form class="ficha-datos" novalidate>
        <p class="ingredientes">${ingredientesTexto(p)}</p>
        ${p.agotado ? html`<p class="bloqueo">Se agotó por hoy. Puede escoger otro.</p>` : html`
        ${p.tamanos.length > 1 ? botonesTamano(p, m, est.tam, (t) => precioHtml(p, t.id, m.promos)) : ''}
        ${exs.length ? html`<fieldset class="extras"><legend>¿Le agrega algo?</legend><div>${exs.map((x) => html`<label><input type="checkbox" value="${x.id}"><span>${x.nombre} <small data-pex="${x.id}"></small></span></label>`)}</div></fieldset>` : ''}
        <label class="campo"><span>Nota para la cocina (opcional)</span><input name="nota" maxlength="160" placeholder="Ej.: bien tostada" autocomplete="off"></label>`}
      </form></div>`, { clase: 'alta', pie: p.agotado ? html`<button type="button" class="btn suave" data-cerrar>Volver al menú</button>` : html`${contador(1, 'Cantidad')}<button type="button" class="btn" data-agregar><span>Agregar por <span data-cifra></span></span></button>` });
  const foto = $('[data-pizza]', d);
  const pz = foto && (p.foto.circulo ? pizza(foto, { px: 300, perezosa: false, previa: EN_FILA }) : pintar(foto, redonda(p.foto, 300)) && null);
  pz?.poner({ a: p.foto }, { animar: false }); llegaFoto(desde, foto, d);
  if (p.agotado) return;
  function calc() {
    const e = escalaDe(p, est.tam); pz?.tam(e.escala, e.cortada);
    exs.forEach((x) => { $(`[data-pex="${x.id}"]`, d).textContent = '+' + usd(precioExtra(x, est.tam)); });
    const u = precioProducto(p, est.tam, m.promos).final + exs.filter((x) => est.extras.has(x.id)).reduce((s, x) => s + precioExtra(x, est.tam), 0);
    cifra($('output', d), est.n); cifra($('[data-agregar] [data-cifra]', d), usd(u * est.n));
  }
  calc();
  d.addEventListener('change', (e) => { if (e.target.name.startsWith('tam-')) est.tam = e.target.value; else if (e.target.type === 'checkbox') est.extras[e.target.checked ? 'add' : 'delete'](e.target.value); calc(); });
  $('form', d).addEventListener('submit', (e) => { e.preventDefault(); $('[data-agregar]', d).click(); });
  d.addEventListener('click', async (e) => {
    if (e.target.closest('[data-mas]')) { est.n = Math.min(50, est.n + 1); calc(); }
    if (e.target.closest('[data-menos]')) { est.n = Math.max(1, est.n - 1); calc(); }
    const b = e.target.closest('[data-agregar]');
    if (b && !b.disabled) {
      b.disabled = true;
      alPedido(foto); d.cerrar();
      await D.agregar({ producto: p.id, tamano: est.tam, extras: exs.filter((x) => est.extras.has(x.id)).map((x) => x.id), nota: $('[name=nota]', d).value, cantidad: est.n });
      aviso(`${p.nombre}: en su pedido`);
    }
  });
}

/* ---------- Mitad y mitad ---------- */
export function armarMitades(el, m, n, { alAgregar = null, conExtras = false } = {}) {
  const cat = m.categorias.find((c) => c.mitad);
  const op = m.productos.filter((p) => p.categoria === cat?.id && !p.agotado && p.foto?.circulo);
  if (op.length < 2) { el.hidden = true; return null; }
  const sel = [n.seleccion?.[0], n.seleccion?.[1]].map((x, i) => op.find((p) => p.id === x) || op[i]);
  if (sel[0] === sel[1]) sel[1] = op.find((p) => p !== sel[0]);
  let tam = sel[0].tamanos.at(-1).id; const extras = new Set();
  const tira = (i) => html`<div class="mitad-lado"><p id="lado-${i}">${i ? 'Mitad derecha' : 'Mitad izquierda'}: <strong data-nombre="${i}"></strong></p><div class="tira" role="group" aria-labelledby="lado-${i}">${op.map((p) => html`<button type="button" class="ficha-sabor" data-lado="${i}" data-p="${p.id}">${redonda(p.foto, EN_TIRA)}<span>${p.nombre}</span></button>`)}</div></div>`;
  const exs = conExtras ? m.extras.filter((x) => sel[0].extras.includes(x.id)) : [];
  pintar(el, html`<div class="mitad-marco"><div class="mitad-pizza" data-pz></div></div><div class="mitad-control">${tira(0)}${tira(1)}<div data-tam></div>
    ${exs.length ? html`<fieldset class="extras"><legend>¿Le agrega algo a toda la pizza?</legend><div>${exs.map((x) => html`<label><input type="checkbox" value="${x.id}"><span>${x.nombre} <small data-pex="${x.id}"></small></span></label>`)}</div></fieldset>` : ''}
    <p class="regla">${m.cobroMitad === 'promedio' ? 'Se cobra el promedio de las dos mitades.' : 'Se cobra el precio de la mitad más cara.'} ${marcaOrigen(n.mitadYMitad.origen)}</p>
    <button type="button" class="btn" data-agregar><span>Agregar por <span data-cifra></span></span></button></div>`);
  const pz = pizza($('[data-pz]', el), { px: 520, previa: EN_TIRA, perezosa: !conExtras });
  function calc(primera) {
    const e = escalaDe(sel[0], tam); pz.tam(e.escala, e.cortada);
    pz.poner({ a: sel[0].foto, b: sel[1].foto }, { animar: !primera });
    $$('[data-lado]', el).forEach((b) => b.setAttribute('aria-pressed', sel[b.dataset.lado].id === b.dataset.p));
    [0, 1].forEach((i) => { $(`[data-nombre="${i}"]`, el).textContent = sel[i].nombre; });
    costo();
  }
  function costo() {
    renovar($('[data-tam]', el), botonesTamano(sel[0], m, tam, (t) => usd(precioMitades(sel[0], sel[1], t.id, m.cobroMitad))));
    exs.forEach((x) => { $(`[data-pex="${x.id}"]`, el).textContent = '+' + usd(precioExtra(x, tam)); });
    const t = precioMitades(sel[0], sel[1], tam, m.cobroMitad) + exs.filter((x) => extras.has(x.id)).reduce((s, x) => s + precioExtra(x, tam), 0);
    cifra($('[data-agregar] [data-cifra]', el), usd(t));
  }
  el.addEventListener('click', async (e) => {
    const s = e.target.closest('[data-lado]'), b = e.target.closest('[data-agregar]');
    if (s) { const i = +s.dataset.lado; if (sel[i].id === s.dataset.p) return; sel[i] = op.find((p) => p.id === s.dataset.p); calc(false); }
    const suelta = b && ocupar(b, 'Agregando');
    if (suelta) {
      alPedido($('[data-pz]', el)); alAgregar?.();
      const igual = sel[0] === sel[1];
      await D.agregar({ producto: sel[0].id, mitad: igual ? null : sel[1].id, tamano: tam, extras: [...extras] });
      suelta(); aviso(igual ? `${sel[0].nombre}: en su pedido` : `Mitad ${sel[0].nombre} y mitad ${sel[1].nombre}: en su pedido`);
    }
  });
  el.addEventListener('change', (e) => {
    if (e.target.name.startsWith('tam-')) { tam = e.target.value; const x = escalaDe(sel[0], tam); pz.tam(x.escala, x.cortada); costo(); $(`.tamanos [value="${tam}"]`, el)?.focus({ preventScroll: true }); }
    if (e.target.type === 'checkbox') { extras[e.target.checked ? 'add' : 'delete'](e.target.value); costo(); }
  });
  calc(true); if (conExtras) pz.juntar();
  // La tira empieza en el sabor escogido, no al principio
  $$('.tira', el).forEach((x) => { const s = $('[aria-pressed=true]', x); x.scrollLeft = s.offsetLeft - x.offsetLeft - x.clientWidth / 2 + s.offsetWidth / 2; });
  return { elegir: (i, pid) => { sel[i] = op.find((p) => p.id === pid) || sel[i]; calc(false); } };
}
export function buscarEn(lista, texto) {
  const pal = sinTildes(texto).split(/\s+/).filter(Boolean);
  return lista.filter((p) => { const t = sinTildes(`${p.nombre} ${p.descripcion} ${p.ingredientes.join(' ')}`); return pal.every((x) => t.includes(x)); });
}
