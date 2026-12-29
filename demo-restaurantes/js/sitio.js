// Las páginas del sitio. Todo el contenido sale de datos.js: ningún dato del negocio está escrito aquí.
import * as D from './datos.js';
import { bs, aBolivares, precioProducto, tamano, tasaTexto, usd } from './dinero.js';
import { $, $$, abiertoAhora, EN_TIRA, fechaTexto, fuenteFoto, horarioResumido, html, icono, marcaOrigen, pintar, plural, redonda } from './util.js';
import { enlace, montar } from './marco.js';
import { acomodar, renovar, tomar } from './mover.js';
import { escalaDe, pizza } from './pizza.js';
import { agregarRapido, armarMitades, botonesTamano, escucharFilas, filaProducto, ingredientesTexto, precioHtml } from './piezas.js';

const main = $('#main'), pagina = document.body.dataset.pagina;
let n, m;
const texto = (t) => t.replace('{n}', pizzas().length).replace('{ciudad}', n.ciudad);
const pizzas = () => { const c = m.categorias.find((x) => x.mitad); return m.productos.filter((p) => p.categoria === c?.id); };
const foto = (f, clase, tamanos = '100vw') => html`<img class="${clase}" src="${fuenteFoto(f.src, 1200)}" srcset="${fuenteFoto(f.src, 800)} 800w, ${fuenteFoto(f.src, 1600)} 1600w" sizes="${tamanos}" crossorigin="anonymous" alt="${f.alt}" loading="lazy" decoding="async">`;

/* ================= Inicio ================= */
const heroe = { pid: '', tam: '' };
function inicio() {
  const ps = pizzas().filter((p) => p.foto?.circulo && !p.agotado);
  const grande = ps[0]?.tamanos || [];
  const conMedida = grande.length > 1 && grande[0].cm;
  pintar(main, html`
  <section class="heroe" aria-labelledby="titular"><div class="heroe-banda" aria-hidden="true"></div>
    <div class="heroe-in">
      <div class="heroe-txt"><h1 id="titular">${texto(n.textos.titular)}</h1><p class="bajada">${texto(n.textos.bajada)} ${marcaOrigen(n.sedes[0].direccion.origen)}</p></div>
      <div class="heroe-pizza"><div data-pz></div><p class="regla-cm" aria-hidden="true"><span></span></p></div>
      <div class="heroe-pide" data-pide></div>
    </div>
    <div class="tira heroe-tira" role="group" aria-label="Escoja una pizza">${ps.map((p) => html`<button type="button" class="ficha-sabor" data-sabor="${p.id}">${redonda(p.foto, EN_TIRA, '', false)}<span>${p.nombre}</span></button>`)}</div>
  </section>
  ${conMedida ? seccionTamanos(ps) : ''}
  <section class="antojo" aria-labelledby="t-antojo"><div class="ancho"><h2 id="t-antojo">${n.textos.ingredientes}</h2><p class="bajada">${n.textos.ingredientesBajada}</p><div class="chips" data-chips></div><p class="cuantas" aria-live="polite" data-cuantas></p><ul class="filas dos" data-antojo></ul><a class="btn claro" href="${enlace('menu.html')}">Ver el menú completo</a></div></section>
  <section class="mitades-seccion" aria-labelledby="t-mitad"><div class="ancho"><h2 id="t-mitad">${n.textos.mitad}</h2><p class="bajada">${n.textos.mitadBajada}</p><div class="armador" data-mitades></div></div></section>
  ${m.promos.length ? html`<section class="promos" aria-labelledby="t-promos"><div class="ancho"><h2 id="t-promos">Promociones de estos días</h2><div class="promos-lista">${m.promos.slice(0, 2).map(tarjetaPromo)}</div></div></section>` : ''}
  <section class="lugar" aria-labelledby="t-lugar"><div class="lugar-foto">${foto(n.fotoLugar, 'abre')}</div><div class="lugar-txt"><h2 id="t-lugar">${n.textos.lugar}</h2><p class="bajada">${n.textos.lugarBajada}</p><div class="sedes-cortas" data-sedes></div></div></section>
  <section class="cierre"><div class="ancho"><h2>${n.textos.cierre}</h2><a class="btn grande" href="${enlace('menu.html')}">Armar mi pedido</a></div></section>`);
  arrancarHeroe(ps); antojo(); armarMitades($('[data-mitades]'), m, n); sedesCortas();
}
function arrancarHeroe(ps) {
  const pz = pizza($('[data-pz]'), { px: 600, porcion: true, perezosa: false, previa: EN_TIRA });
  const p0 = ps.find((p) => p.id === (heroe.pid || n.seleccion[0])) || ps[0];
  if (!p0) return;
  const primera = !heroe.pid;
  heroe.pid = p0.id; heroe.tam = p0.tamanos.some((t) => t.id === heroe.tam) ? heroe.tam : p0.tamanos.at(-1).id;
  const dame = () => ps.find((p) => p.id === heroe.pid);
  const medida = $('.regla-cm');
  function talla() { const e = escalaDe(dame(), heroe.tam); pz.tam(e.escala, e.cortada); medida.style.setProperty('--escala', e.escala); medida.firstElementChild.textContent = e.cm ? e.cm + ' cm' : ''; medida.hidden = !e.cm; }
  function pide() {
    const p = dame(), t = tamano(p, heroe.tam);
    pintar($('[data-pide]'), html`<p class="heroe-nombre"><strong>${p.nombre}</strong><span>${ingredientesTexto(p)}</span></p>${p.tamanos.length > 1 ? botonesTamano(p, m, t.id, (x) => precioHtml(p, x.id, m.promos)) : ''}<div class="heroe-botones"><button type="button" class="btn" data-poner>Agregar a mi pedido</button><a class="btn suave" href="${enlace('menu.html')}">Ver el menú</a></div>`);
    $$('[data-sabor]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.sabor === p.id));
  }
  const centrar = (s, suave) => { const x = $('.heroe-tira'); x.scrollTo({ left: s.offsetLeft - x.clientWidth / 2 + s.offsetWidth / 2, behavior: suave ? 'smooth' : 'instant' }); };
  // Apertura: la individual crece a la familiar y el cuchillo la corta
  const chica = Math.min(...p0.tamanos.map((t) => escalaDe(p0, t.id).escala));
  if (primera && chica < 1 && scrollY < 40) { pz.tam(chica, false); medida.style.setProperty('--escala', chica); pz.poner({ a: p0.foto }, { animar: false }); requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(talla, 120))); } else { talla(); pz.poner({ a: p0.foto }, { animar: false }); }
  pide(); centrar($('[data-sabor][aria-pressed=true]'));
  const sec = $('.heroe');
  sec.addEventListener('click', (e) => {
    const s = e.target.closest('[data-sabor]');
    if (s && s.dataset.sabor !== heroe.pid) { heroe.pid = s.dataset.sabor; talla(); pide(); pz.poner({ a: dame().foto }); centrar(s, true); }
    if (e.target.closest('[data-poner]')) agregarRapido(m, heroe.pid, heroe.tam, $('[data-pz]', sec));
  });
  sec.addEventListener('change', (e) => { if (e.target.name.startsWith('tam-')) { heroe.tam = e.target.value; talla(); } });
}
function seccionTamanos(ps) {
  const [a, b] = [ps[0].tamanos[0], ps[0].tamanos.at(-1)];
  const x = ps.find((p) => p.id === n.seleccion[2]) || ps[0], pa = precioProducto(x, x.tamanos[0].id).final, pb = precioProducto(x, x.tamanos.at(-1).id).final;
  const veces = Math.round((b.cm * b.cm * 10) / (a.cm * a.cm)) / 10, cuesta = Math.round((pb * 10) / pa) / 10, v = (y) => String(y).replace('.', ',');
  return html`<section class="escala" aria-labelledby="t-escala"><div class="ancho"><h2 id="t-escala">${a.cm} o ${b.cm} cm, vea la diferencia</h2><p class="bajada">La ${b.nombre.toLowerCase()} trae ${v(veces)} veces la pizza de la ${a.nombre.toLowerCase()} y cuesta ${cuesta === 2 ? 'el doble' : v(cuesta) + ' veces'}.</p>
    <div class="escala-mesa" style="--suma:${x.tamanos[0].cm + x.tamanos.at(-1).cm}">${[x.tamanos[0], x.tamanos.at(-1)].map((t) => html`<figure style="--d:${t.cm}"><div>${redonda(x.foto, 420)}${t === x.tamanos.at(-1) ? html`<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 0V100M0 50H100M14.6 14.6 85.4 85.4M85.4 14.6 14.6 85.4"/></svg>` : ''}</div><figcaption><i></i><strong>${t.nombre}, ${t.cm} cm</strong><span>${x.nombre}: ${usd(precioProducto(x, t.id, m.promos).final)}</span></figcaption></figure>`)}</div></div></section>`;
}
const elegidos = new Set();
function antojo() {
  const ps = pizzas(), veces = {};
  ps.forEach((p) => p.ingredientes.forEach((i) => { veces[i] = (veces[i] || 0) + 1; }));
  const lista = Object.entries(veces).filter(([, v]) => v < ps.length * 0.8).sort((a, b) => b[1] - a[1]).map(([i]) => i);
  [...elegidos].forEach((e) => { if (!lista.includes(e)) elegidos.delete(e); });
  pintar($('[data-chips]'), html`${lista.map((i) => html`<button type="button" class="chip" data-ing="${i}" aria-pressed="${String(elegidos.has(i))}">${i}</button>`)}`);
  const ver = () => {
    const r = ps.filter((p) => [...elegidos].every((i) => p.ingredientes.includes(i)));
    $('[data-cuantas]').textContent = !elegidos.size ? 'Algunas de la carta' : r.length ? `${plural(r.length, 'pizza lleva', 'pizzas llevan')} ${[...elegidos].join(' y ').toLowerCase()}` : 'Ninguna lleva todo eso junto. Quite uno.';
    const base = elegidos.size ? r : n.seleccion.map((x) => ps.find((p) => p.id === x)).filter(Boolean);
    const ul = $('[data-antojo]'), antes = tomar(ul, '.fila'); renovar(ul, html`${base.slice(0, 6).map((p) => filaProducto(p, m))}`); if (antes.size) acomodar(antes, ul, '.fila');
  };
  ver();
  $('[data-chips]').onclick = (e) => {
    const b = e.target.closest('[data-ing]'); if (!b) return;
    const i = b.dataset.ing; elegidos[elegidos.has(i) ? 'delete' : 'add'](i); b.setAttribute('aria-pressed', elegidos.has(i));
    ver();
  };
}
async function sedesCortas() {
  const ss = await D.sedes(), el = $('[data-sedes]'); if (!el) return;
  pintar(el, html`${ss.map((s) => { const a = abiertoAhora(s.horario.dias); return html`<div><h3>${s.nombre}</h3><p>${s.direccion.valor || 'Dirección'} ${marcaOrigen(s.direccion.origen)}</p><p>${a ? a.texto : 'Horario'} ${marcaOrigen(s.horario.origen)}</p></div>`; })}<a class="btn claro" href="${enlace('ubicacion.html')}">Ver ubicación y horario</a>`);
}

/* ================= Promociones ================= */
function tarjetaPromo(p) {
  const ps = p.productos.map((x) => m.productos.find((y) => y.id === x)).filter(Boolean), uno = ps[0];
  return html`<article class="promo">${uno?.foto ? redonda(uno.foto, 260) : ''}<div><h3>${p.titulo}</h3><p>${p.descripcion}</p>${ps.map((x) => html`<ul class="promo-precios">${x.tamanos.map((t) => html`<li>${x.tamanos.length > 1 ? `${t.nombre}: ` : ''}${precioHtml(x, t.id, m.promos)}</li>`)}</ul>`)}<p class="promo-fecha">Hasta el ${fechaTexto(p.hasta)} ${p.origen === 'ejemplo' ? marcaOrigen('ejemplo') : ''}</p>${uno && !uno.agotado ? html`<button type="button" class="btn" data-ficha="${uno.id}">Pedir ${uno.nombre}</button>` : uno ? html`<p class="agotado-txt">Agotado por hoy</p>` : ''}</div></article>`;
}
function promociones() {
  pintar(main, html`<section class="titulo-pag"><div class="ancho"><h1>Promociones</h1><p class="bajada">Solo aparecen las que están vigentes hoy. El descuento se aplica solo en el pedido.</p></div></section>
  <section class="promos pag"><div class="ancho">${m.promos.length ? html`<div class="promos-lista">${m.promos.map(tarjetaPromo)}</div>` : html`<div class="vacio"><p>Hoy no hay promociones.</p><a class="btn" href="${enlace('menu.html')}">Ver el menú</a></div>`}</div></section>`);
}

/* ================= Nosotros ================= */
function nosotros() {
  const x = n.nosotros, h = x.historia, palabras = texto(x.frase).split(' ');
  pintar(main, html`<section class="titulo-pag"><div class="ancho"><h1>${x.titular}</h1></div></section>
  <section class="cine">${foto(n.fotoCine, 'abre')}</section>
  <section class="frase"><div class="ancho"><p><span class="oculto-vista">${palabras.join(' ')}</span>${palabras.map((p, i) => html`<span aria-hidden="true" style="--i:${i}">${p} </span>`)}</p></div></section>
  <section class="datos"><div class="ancho">${x.datos.map((d) => html`<div><h2>${d.titulo}</h2><p>${d.texto} ${marcaOrigen(d.origen)}</p></div>`)}</div></section>
  <section class="historia"><div class="ancho"><div class="historia-txt"><h2>${h.titulo} ${marcaOrigen(h.origen)}</h2><p>${h.texto}</p></div><div class="historia-pz" aria-hidden="true">${redonda(pizzas().find((p) => p.foto?.circulo)?.foto, 640)}</div></div></section>
  <section class="cierre"><div class="ancho"><h2>${n.textos.cierre}</h2><a class="btn grande" href="${enlace('menu.html')}">Armar mi pedido</a></div></section>`);
}

/* ================= Ubicación y horario ================= */
async function ubicacion() {
  const [ss, zs, t] = await Promise.all([D.sedes(), D.zonas(), D.tasa()]);
  pintar(main, html`<section class="titulo-pag"><div class="ancho"><h1>Ubicación y horario</h1>${ss.length > 1 ? html`<p class="bajada">${ss.map((s) => s.nombre).join(' y ')}. Al pedir se escoge la sede.</p>` : ''}</div></section>
  <section class="cine baja">${foto(n.fotoLugar, 'abre')}</section>
  <section class="sedes"><div class="ancho">${ss.map((s) => { const a = abiertoAhora(s.horario.dias), h = horarioResumido(s.horario.dias), z = zs.filter((y) => y.sede === s.id && y.activa);
    return html`<article class="sede" id="sede-${s.id}"><h2>${ss.length > 1 ? s.nombre : n.nombre}</h2>
      <dl><div><dt>Dirección</dt><dd>${s.direccion.valor || 'Falta la dirección de esta sede.'} ${marcaOrigen(s.direccion.origen)}${s.referencia ? html`<small>${s.referencia}</small>` : ''}</dd></div>
      <div><dt>Horario</dt><dd>${h.length ? h.map((g) => html`<span class="hora"><span>${g.dias}</span><span>${g.horas}</span></span>`) : 'Falta el horario de esta sede.'} ${marcaOrigen(s.horario.origen)}${a ? html`<small>${a.texto}${s.horario.origen === 'por confirmar' ? ', según ese horario' : ''}.</small>` : ''}</dd></div>
      ${s.telefonos.length ? html`<div><dt>Teléfonos</dt><dd>${s.telefonos.map((x) => html`<span class="hora"><span>${x.nombre}</span><span>${x.valor}</span></span>`)} ${marcaOrigen(s.telefonosOrigen)}</dd></div>` : ''}
      ${s.delivery ? html`<div><dt>Delivery</dt><dd>${z.map((y) => html`<span class="hora"><span>${y.nombre}</span><span>${usd(y.costo)}${t ? html`<small>${bs(aBolivares(y.costo, t.e4))}</small>` : ''}</span></span>`)} ${z.some((y) => y.origen === 'ejemplo') ? marcaOrigen('ejemplo') : ''}</dd></div>` : ''}</dl>
      ${s.nota ? html`<p class="nota">${s.nota}</p>` : ''}
      <div class="fila-botones"><button type="button" class="btn" data-pide-sede="${s.id}">Pedir${ss.length > 1 ? ` en ${s.nombre}` : ''}</button>${s.mapa ? html`<a class="btn suave" href="${s.mapa}" target="_blank" rel="noopener noreferrer">Ver en Google Maps</a>` : ''}</div></article>`; })}</div></section>
  ${n.instagram ? html`<section class="redes"><div class="ancho"><p>En Instagram: <a href="https://www.instagram.com/${n.instagram.usuario}/" target="_blank" rel="noopener noreferrer">@${n.instagram.usuario}</a></p></div></section>` : ''}`);
}

/* ================= Arranque ================= */
const VISTAS = { inicio, promociones, nosotros, ubicacion };
async function ver() { m = await D.menu(); await VISTAS[pagina](); }
(async () => {
  try { n = await montar({ titulo: { inicio: '', promociones: 'Promociones', nosotros: 'Nosotros', ubicacion: 'Ubicación y horario' }[pagina] }); await ver(); } catch (e) { console.error(e); pintar(main, html`<div class="vacio"><p>No se pudo abrir la demostración en este navegador. Cierre las otras pestañas y vuelva a entrar.</p></div>`); return; }
  escucharFilas(main, () => m);
  main.addEventListener('click', async (e) => { const b = e.target.closest('[data-pide-sede]'); if (b) { await D.guardarBorrador({ ...(await D.borrador()), sede: b.dataset.pideSede, zona: '' }); location.href = enlace('menu.html'); } });
  // Si el panel cambia un precio, una promoción o el horario, aquí se ve sin recargar
  D.alCambiar(async (q) => { if (['menu', 'promociones', 'horario', 'zonas', 'todo'].includes(q)) { const y = scrollY; await ver(); scrollTo(0, y); } });
})();
