// EL ÚNICO ARCHIVO QUE LEE O GUARDA DATOS.
// Hoy guarda en este navegador (IndexedDB, una base por negocio). Cuando un cliente contrate,
// se reemplaza este archivo por uno que hable con una base de datos real: las pantallas solo usan
// las funciones exportadas de aquí, todas asíncronas.
import { aBolivares, precioExtra, precioMitades, precioProducto, promoDe, tamano } from './dinero.js';

const RAIZ = new URL('../', import.meta.url);
const TASA_URL = 'https://ve.dolarapi.com/v1/dolares/oficial';
const PREFIJO = 'dr-';

export const ESTADOS = {
  confirmar: 'Por confirmar', preparacion: 'En preparación', listo: 'Listo',
  camino: 'En camino', entregado: 'Entregado', cancelado: 'Cancelado',
};
export function siguiente(pedido) {
  return { confirmar: 'preparacion', preparacion: 'listo', listo: pedido.entrega === 'delivery' ? 'camino' : 'entregado', camino: 'entregado' }[pedido.estado] || null;
}

/* ================= Fechas ================= */
const dos = (n) => String(n).padStart(2, '0');
export const diaTexto = (d = new Date()) => `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
export function sumarDias(dia, n) { const [a, m, d] = dia.split('-').map(Number); return diaTexto(new Date(a, m - 1, d + n)); }

/* ================= Qué negocio es ================= */
const slug = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'ejemplo';
const HEX = /^#?([0-9a-f]{6})$/i;
const limpio = (s, n) => String(s || '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, n);

function leerEnlace() {
  let q = new URLSearchParams(location.search);
  if (!q.has('negocio') && !q.has('n')) {
    const app = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
    if (app) { try { q = new URLSearchParams(localStorage.getItem(PREFIJO + 'ultimo') || ''); } catch (e) { /* sin guardado */ } }
  }
  const base = /^[a-z0-9-]{1,40}$/.test(q.get('negocio') || '') ? q.get('negocio') : 'ejemplo';
  const nombre = limpio(q.get('n'), 48);
  const color = (k) => { const m = HEX.exec(q.get(k) || ''); return m ? '#' + m[1].toUpperCase() : ''; };
  const propio = nombre ? { nombre, ciudad: limpio(q.get('ciudad'), 40), fondo: color('c1'), acento: color('c2') } : null;
  return { base: propio ? 'ejemplo' : base, propio, clave: propio ? 'propio-' + slug(nombre + ' ' + propio.ciudad) : base };
}
const ENLACE = leerEnlace();
export const CLAVE = ENLACE.clave;

// Arma los enlaces internos sin perder el negocio
export function conNegocio(pagina, ancla = '') {
  const q = new URLSearchParams();
  if (ENLACE.propio) {
    q.set('n', ENLACE.propio.nombre);
    if (ENLACE.propio.ciudad) q.set('ciudad', ENLACE.propio.ciudad);
    if (ENLACE.propio.fondo) q.set('c1', ENLACE.propio.fondo.slice(1));
    if (ENLACE.propio.acento) q.set('c2', ENLACE.propio.acento.slice(1));
  } else q.set('negocio', ENLACE.base);
  return `${pagina}?${q.toString().replace(/\+/g, '%20')}${ancla}`;
}

// La banda de la portada sale del color de fondo, un poco más clara para que se distinga
const vecino = (h) => '#' + [1, 3, 5].map((i) => { const v = parseInt(h.slice(i, i + 2), 16); return Math.round(v > 150 ? v * 0.42 : v + (255 - v) * 0.17).toString(16).padStart(2, '0'); }).join('').toUpperCase();
let NEG = null;
export async function negocio() {
  if (NEG) return NEG;
  let r = await fetch(new URL(`negocios/${ENLACE.base}.json`, RAIZ));
  if (!r.ok) r = await fetch(new URL('negocios/ejemplo.json', RAIZ));
  const n = await r.json();
  if (ENLACE.propio) {
    const p = ENLACE.propio;
    n.nombre = p.nombre; n.corto = p.nombre; n.ciudad = p.ciudad || 'su ciudad';
    if (p.fondo) { n.colores.fondo = p.fondo; n.colores.marca = vecino(p.fondo); }
    if (p.acento) { n.colores.acento = p.acento; n.colores.dorado = p.acento; }
  }
  n.clave = CLAVE;
  try {
    localStorage.setItem(PREFIJO + 'ultimo', conNegocio('').slice(1));
    localStorage.setItem(PREFIJO + 'tema-' + CLAVE, JSON.stringify(n.colores));
  } catch (e) { /* sin guardado */ }
  NEG = n;
  return n;
}

/* ================= Base local, una por negocio ================= */
let bdp = null;
function bd() {
  if (bdp) return bdp;
  bdp = new Promise((ok, mal) => {
    const r = indexedDB.open(PREFIJO + CLAVE, 1);
    r.onupgradeneeded = () => {
      r.result.createObjectStore('kv');
      r.result.createObjectStore('productos', { keyPath: 'id' });
      r.result.createObjectStore('pedidos', { keyPath: 'id' });
    };
    r.onsuccess = () => { r.result.onversionchange = () => r.result.close(); ok(r.result); };
    r.onerror = () => mal(r.error);
    r.onblocked = () => mal(new Error('Base ocupada'));
  });
  bdp.catch(() => { bdp = null; });
  return bdp;
}
async function tx(almacenes, modo, fn) {
  const db = await bd();
  return new Promise((ok, mal) => {
    const t = db.transaction(almacenes, modo);
    let salida;
    const pide = (r) => new Promise((o, m) => { r.onsuccess = () => o(r.result); r.onerror = () => m(r.error); });
    Promise.resolve(fn((n) => t.objectStore(n), pide)).then((v) => { salida = v; }).catch((e) => { try { t.abort(); } catch (x) { /* ya cerró */ } mal(e); });
    t.oncomplete = () => ok(salida);
    t.onerror = () => mal(t.error);
    t.onabort = () => mal(t.error || new Error('No se guardó'));
  });
}
const leerKv = (k, porDefecto = null) => tx(['kv'], 'readonly', async (s, p) => (await p(s('kv').get(k))) ?? porDefecto);
const ponerKv = (k, v) => tx(['kv'], 'readwrite', (s) => { s('kv').put(v, k); });
const todos = (n) => tx([n], 'readonly', (s, p) => p(s(n).getAll()));

/* ================= Avisar a las otras pantallas abiertas ================= */
const canal = 'BroadcastChannel' in self ? new BroadcastChannel(PREFIJO + CLAVE) : null;
const oyentes = new Set();
if (canal) canal.onmessage = (e) => oyentes.forEach((f) => f(e.data));
export function alCambiar(f) { oyentes.add(f); return () => oyentes.delete(f); }
function cambio(que) { oyentes.forEach((f) => f(que)); if (canal) canal.postMessage(que); }
const id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/* ================= Arranque y datos de ejemplo ================= */
let listo = null;
export function abrir() {
  if (!listo) listo = (async () => {
    const n = await negocio();
    const s = await leerKv('semilla');
    if (!s || s.version !== n.semilla) await sembrar(n);
    else if (s.dia !== diaTexto()) await renovarEjemplos(n);
    try { navigator.storage?.persist?.(); } catch (e) { /* no pasa nada */ }
    return n;
  })();
  return listo;
}
async function sembrar(n) {
  const hoy = diaTexto();
  const ejemplos = pedidosEjemplo(n);
  await tx(['kv', 'productos', 'pedidos'], 'readwrite', (s) => {
    s('kv').clear(); s('productos').clear(); s('pedidos').clear();
    n.productos.forEach((p, i) => s('productos').put({ ...p, orden: i }));
    ejemplos.forEach((p) => s('pedidos').put(p));
    const kv = { categorias: n.categorias, extras: n.extras, zonas: n.zonas, promociones: n.promociones.map(({ desdeDias, hastaDias, ...p }) => ({ ...p, desde: sumarDias(hoy, desdeDias), hasta: sumarDias(hoy, hastaDias) })), horarios: Object.fromEntries(n.sedes.map((x) => [x.id, x.horario])), ajustes: { cobroMitad: n.mitadYMitad.cobro }, contador: 1000 + ejemplos.length, semilla: { version: n.semilla, dia: hoy } };
    Object.entries(kv).forEach(([k, v]) => s('kv').put(v, k));
  });
}
// Cada día los pedidos de ejemplo se corren a la fecha de hoy. Los que hizo la persona se quedan como están.
async function renovarEjemplos(n) {
  const nuevos = pedidosEjemplo(n);
  await tx(['kv', 'pedidos'], 'readwrite', async (s, p) => {
    (await p(s('pedidos').getAll())).filter((x) => x.ejemplo).forEach((x) => s('pedidos').delete(x.id));
    nuevos.forEach((x) => s('pedidos').put(x));
    s('kv').put({ version: n.semilla, dia: diaTexto() }, 'semilla');
  });
}
export async function restablecer() {
  const t = await leerKv('tasa');
  await sembrar(await negocio());
  if (t) await ponerKv('tasa', t);
  cambio('todo');
}
function azar(s) { return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function pedidosEjemplo(n) {
  const r = azar(114), toma = (l) => l[Math.floor(r() * l.length)];
  const gente = [['María', '0414 000 0101'], ['Luis', '0424 000 0102'], ['Ana', '0412 000 0103'], ['José', '0416 000 0104'], ['Carmen', '0426 000 0105'], ['Pedro', '0414 000 0106'], ['Rosa', '0412 000 0107']];
  const conMitad = n.categorias.find((c) => c.mitad);
  const pizzas = n.productos.filter((p) => p.categoria === conMitad?.id), otros = n.productos.filter((p) => p.categoria !== conMitad?.id);
  const ahora = new Date(), inicio = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate());
  const minutosHoy = Math.max(1, Math.floor((ahora - inicio) / 60000));
  const guion = [];
  for (let d = 13; d >= 1; d--) for (let i = 0, c = 2 + Math.floor(r() * 3) + (d % 7 < 2 ? 1 : 0); i < c; i++) guion.push([d, 'entregado', 700 + Math.floor(r() * 520)]);
  guion.push([5, 'cancelado', 900]);
  guion.sort((a, b) => b[0] - a[0] || a[2] - b[2]);
  [['entregado', 150], ['entregado', 110], ['camino', 48], ['listo', 31], ['preparacion', 19], ['confirmar', 7], ['confirmar', 2]].forEach(([e, m]) => guion.push([0, e, m]));
  const usados = {};
  return guion.map(([d, estado, min], i) => {
    const cuando = d ? new Date(inicio.getFullYear(), inicio.getMonth(), inicio.getDate() - d, 0, min) : new Date(ahora - Math.min(min, minutosHoy) * 60000);
    const sede = n.sedes.length > 1 && r() < 0.35 ? n.sedes[1] : n.sedes[0];
    const zonas = n.zonas.filter((z) => z.sede === sede.id);
    const delivery = estado === 'camino' || r() < 0.55;
    const zona = delivery ? toma(zonas) : null;
    const [nombre, tel] = gente[i % gente.length];
    const lineas = Array.from({ length: r() < 0.35 ? 2 : 1 }, () => {
      const p = toma(pizzas), t = toma(p.tamanos), c = r() < 0.2 ? 2 : 1;
      return linea({ nombre: p.nombre, tam: t, unidad: t.precio, cantidad: c });
    });
    if (otros.length && r() < 0.5) { const o = toma(otros); lineas.push(linea({ nombre: o.nombre, tam: o.tamanos[0], unidad: o.tamanos[0].precio, cantidad: 1, simple: o.tamanos.length === 1 })); }
    const subtotal = lineas.reduce((s, l) => s + l.total, 0), envio = zona ? zona.costo : 0;
    const pago = toma([{ id: 'movil', nombre: 'Pago móvil', referencia: String(1000 + Math.floor(r() * 8999)) }, { id: 'efectivo', nombre: 'Efectivo en $', pagaCon: null, vuelto: null }, { id: 'zelle', nombre: 'Zelle', referencia: '' }]);
    const iso = cuando.toISOString();
    usados[estado] = (usados[estado] || 0) + 1;
    return { id: 'ej-' + (i + 1), numero: 1001 + i, creado: iso, ejemplo: true, sede: { id: sede.id, nombre: sede.nombre }, cliente: { nombre, telefono: tel }, entrega: delivery ? 'delivery' : 'retiro', zona: zona ? { id: zona.id, nombre: zona.nombre, costo: zona.costo } : null, direccion: delivery ? 'Dirección de ejemplo' : '', referencia: delivery ? 'Portón blanco' : '', pago, lineas, subtotal, envio, total: subtotal + envio, tasaE4: 0, totalBs: 0, estado, motivo: estado === 'cancelado' ? 'El cliente cambió de idea' : '', historial: [{ estado: 'confirmar', cuando: iso }] };
  });
}
function linea({ nombre, tam, unidad, cantidad, extras = [], mitades = null, nota = '', simple = false }) {
  return { nombre, tamano: simple ? '' : tam.cm ? `${tam.nombre}, ${tam.cm} cm` : tam.nombre, mitades, extras, nota, cantidad, unidad, total: unidad * cantidad };
}

/* ================= Menú ================= */
export async function categorias() { await abrir(); return leerKv('categorias', []); }
export async function guardarCategoria(c) {
  await abrir();
  await tx(['kv'], 'readwrite', async (s, p) => {
    const l = await p(s('kv').get('categorias')), i = l.findIndex((x) => x.id === c.id);
    if (i > -1) l[i] = { ...l[i], ...c }; else l.push({ mitad: false, activa: true, ...c, id: id() });
    s('kv').put(l, 'categorias');
  });
  cambio('menu');
}
export async function borrarCategoria(cid) {
  await abrir();
  const n = (await todos('productos')).filter((p) => p.categoria === cid).length;
  if (n) return { ok: false, productos: n };
  await tx(['kv'], 'readwrite', async (s, p) => { s('kv').put((await p(s('kv').get('categorias'))).filter((c) => c.id !== cid), 'categorias'); });
  cambio('menu');
  return { ok: true };
}
export async function productos() { await abrir(); return (await todos('productos')).sort((a, b) => a.orden - b.orden); }
// Lo que ve el cliente: solo lo activo, con sus extras y sus promociones de hoy
export async function menu() {
  const [cats, prods, exs, promos, aj] = await Promise.all([categorias(), productos(), extras(), promosVigentes(), ajustes()]);
  const activas = cats.filter((c) => c.activa);
  return { categorias: activas.filter((c) => prods.some((p) => p.activo && p.categoria === c.id)), productos: prods.filter((p) => p.activo && activas.some((c) => c.id === p.categoria)), extras: exs, promos, cobroMitad: aj.cobroMitad };
}
export async function producto(pid) { await abrir(); return tx(['productos'], 'readonly', (s, p) => p(s('productos').get(pid))); }
export async function guardarProducto(datos) {
  await abrir();
  const pid = datos.id || id();
  await tx(['productos'], 'readwrite', async (s, p) => {
    const antes = await p(s('productos').get(pid));
    s('productos').put({ descripcion: '', ingredientes: [], extras: [], foto: null, agotado: false, activo: true, origen: 'del negocio', orden: Date.now(), ...antes, ...datos, id: pid });
  });
  cambio('menu');
  return pid;
}
export async function borrarProducto(pid) {
  await abrir();
  const antes = await producto(pid);
  await tx(['productos'], 'readwrite', (s) => { s('productos').delete(pid); });
  cambio('menu');
  return antes;
}
export async function extras() { await abrir(); return leerKv('extras', []); }
export async function guardarExtras(l) { await abrir(); await ponerKv('extras', l.map((x) => ({ ...x, id: x.id || id() }))); cambio('menu'); }

/* ================= Promociones, zonas, horario y ajustes ================= */
export async function promociones() { await abrir(); return leerKv('promociones', []); }
export const estaVigente = (p, dia = diaTexto()) => p.activa && p.desde <= dia && dia <= p.hasta;
export async function promosVigentes() { const d = diaTexto(); return (await promociones()).filter((p) => estaVigente(p, d)); }
async function guardarEnLista(clave, x) {
  await abrir();
  await tx(['kv'], 'readwrite', async (s, p) => {
    const l = (await p(s('kv').get(clave))) || [], i = l.findIndex((y) => y.id === x.id);
    if (i > -1) l[i] = { ...l[i], ...x }; else l.push({ ...x, id: id() });
    s('kv').put(l, clave);
  });
  cambio(clave);
}
async function quitarDeLista(clave, xid) {
  await abrir();
  await tx(['kv'], 'readwrite', async (s, p) => { s('kv').put((await p(s('kv').get(clave))).filter((y) => y.id !== xid), clave); });
  cambio(clave);
}
export const guardarPromocion = (p) => guardarEnLista('promociones', p);
export const borrarPromocion = (pid) => quitarDeLista('promociones', pid);
export async function zonas(sede) { await abrir(); const l = await leerKv('zonas', []); return sede ? l.filter((z) => z.sede === sede && z.activa) : l; }
export const guardarZona = (z) => guardarEnLista('zonas', z);
export const borrarZona = (zid) => quitarDeLista('zonas', zid);
export async function sedes() { const n = await abrir(); const h = await leerKv('horarios', {}); return n.sedes.map((s) => ({ ...s, horario: h[s.id] || s.horario })); }
export async function guardarHorario(sede, dias) {
  await abrir();
  await tx(['kv'], 'readwrite', async (s, p) => { const h = await p(s('kv').get('horarios')); h[sede] = { dias, origen: 'del negocio' }; s('kv').put(h, 'horarios'); });
  cambio('horario');
}
export async function ajustes() { await abrir(); return leerKv('ajustes', { cobroMitad: 'mayor' }); }
export async function guardarAjustes(a) { await abrir(); await ponerKv('ajustes', { ...(await ajustes()), ...a }); cambio('menu'); }

/* ================= Tasa del día ================= */
export async function tasa() { await abrir(); return leerKv('tasa'); }
export async function buscarTasa() {
  await abrir();
  const c = new AbortController(), t = setTimeout(() => c.abort(), 6000);
  try {
    const r = await fetch(TASA_URL, { signal: c.signal, cache: 'no-store' });
    const e4 = Math.round(Number((await r.json()).promedio) * 10000);
    if (!(e4 > 0 && e4 < 1e11)) throw new Error('tasa rara');
    await ponerKv('tasa', { e4, dia: diaTexto(), fuente: 'bcv' });
    cambio('tasa');
    return true;
  } catch (e) { return false; } finally { clearTimeout(t); }
}
// Al abrir: si la guardada es de hoy (o la escribieron a mano hoy) no se vuelve a pedir
export async function tasaAlDia() { const t = await tasa(); if (!t || t.dia !== diaTexto()) await buscarTasa(); return tasa(); }
export async function tasaManual(e4) { await abrir(); await ponerKv('tasa', { e4, dia: diaTexto(), fuente: 'manual' }); cambio('tasa'); }

/* ================= Carrito ================= */
// Guarda qué se pidió, no cuánto cuesta: el precio se calcula siempre con el menú de este momento.
export async function carrito() { await abrir(); return leerKv('carrito', []); }
async function cambiarCarrito(fn) {
  await abrir();
  const l = await tx(['kv'], 'readwrite', async (s, p) => { const x = fn((await p(s('kv').get('carrito'))) || []); s('kv').put(x, 'carrito'); return x; });
  cambio('carrito');
  return l;
}
const firma = (i) => JSON.stringify([i.producto, i.mitad || '', i.tamano, [...i.extras].sort(), i.nota]);
export async function agregar({ producto: p, mitad = null, tamano: t, extras: e = [], nota = '', cantidad = 1 }) {
  const nuevo = { id: id(), producto: p, mitad, tamano: t, extras: e, nota: limpio(nota, 160), cantidad };
  let quedo = nuevo.id;
  await cambiarCarrito((l) => {
    const igual = l.find((x) => firma(x) === firma(nuevo));
    if (igual) { igual.cantidad = Math.min(50, igual.cantidad + cantidad); quedo = igual.id; } else l.push(nuevo);
    return l;
  });
  return quedo;
}
export const cantidadCarrito = (iid, n) => cambiarCarrito((l) => (n < 1 ? l.filter((x) => x.id !== iid) : l.map((x) => (x.id === iid ? { ...x, cantidad: Math.min(50, n) } : x))));
export const notaCarrito = (iid, nota) => cambiarCarrito((l) => l.map((x) => (x.id === iid ? { ...x, nota: limpio(nota, 160) } : x)));
export const reponerCarrito = (l) => cambiarCarrito(() => l);

// El carrito con precios, avisos y total. Es la misma cuenta para el resumen, el mensaje y el panel.
export async function cuenta(zonaCosto = 0) {
  const [items, m, t] = await Promise.all([carrito(), menu(), tasa()]);
  const busca = (x) => m.productos.find((p) => p.id === x);
  const lineas = items.map((i) => {
    const p = busca(i.producto), q = i.mitad ? busca(i.mitad) : null;
    if (!p || (i.mitad && !q)) return { ...i, problema: 'Ya no está en el menú', nombre: 'Producto retirado', unidad: 0, total: 0, extrasDetalle: [] };
    const agotado = p.agotado ? p.nombre : q?.agotado ? q.nombre : '';
    const ex = i.extras.map((x) => m.extras.find((y) => y.id === x)).filter(Boolean).map((x) => ({ id: x.id, nombre: x.nombre, precio: precioExtra(x, i.tamano) }));
    const pr = q ? null : precioProducto(p, i.tamano, m.promos);
    const base = q ? precioMitades(p, q, i.tamano, m.cobroMitad) : pr.final;
    const unidad = base + ex.reduce((s, x) => s + x.precio, 0);
    const l = linea({ nombre: q ? 'Mitad y mitad' : p.nombre, tam: tamano(p, i.tamano), unidad, cantidad: i.cantidad, extras: ex.map(({ nombre, precio }) => ({ nombre, precio })), mitades: q ? [p.nombre, q.nombre] : null, nota: i.nota, simple: p.tamanos.length === 1 });
    return { ...i, ...l, base, promo: pr?.promo ? `Promoción, ${pr.promo.valor} % menos` : '', lista: pr ? pr.lista : base, extrasDetalle: ex, fotos: [p.foto, q?.foto || null], problema: agotado ? `Agotado por hoy: ${agotado}` : '' };
  });
  const buenas = lineas.filter((l) => !l.problema);
  const subtotal = buenas.reduce((s, l) => s + l.total, 0), total = subtotal + zonaCosto;
  return { lineas, unidades: items.reduce((s, i) => s + i.cantidad, 0), hayProblemas: buenas.length !== lineas.length, subtotal, envio: zonaCosto, total, tasa: t, totalBs: t ? aBolivares(total, t.e4) : null };
}

/* ================= Pedidos ================= */
export async function borrador() { await abrir(); return leerKv('borrador', {}); }
export async function guardarBorrador(b) { await abrir(); await ponerKv('borrador', b); }
// El número se aparta al llegar al resumen, para que el mensaje y el panel digan el mismo.
export async function apartarNumero() {
  await abrir();
  return tx(['kv'], 'readwrite', async (s, p) => { const b = (await p(s('kv').get('borrador'))) || {}; if (b.numero) return b.numero; const n = (await p(s('kv').get('contador'))) + 1; s('kv').put(n, 'contador'); s('kv').put({ ...b, numero: n }, 'borrador'); return n; });
}
export async function crearPedido(p) {
  await abrir();
  const iso = new Date().toISOString();
  const pedido = { ...p, id: id(), creado: iso, ejemplo: false, estado: 'confirmar', motivo: '', historial: [{ estado: 'confirmar', cuando: iso }] };
  const quedo = await tx(['kv', 'pedidos'], 'readwrite', async (s, pide) => {
    const igual = (await pide(s('pedidos').getAll())).find((x) => x.numero === p.numero); // doble toque
    if (igual) return igual;
    s('pedidos').put(pedido);
    s('kv').put([], 'carrito');
    const b = (await pide(s('kv').get('borrador'))) || {};
    s('kv').put({ ...b, numero: null, pagaCon: '', refPago: '' }, 'borrador');
    return pedido;
  });
  cambio('pedidos'); cambio('carrito');
  return quedo;
}
export async function pedidos() { await abrir(); return (await todos('pedidos')).sort((a, b) => (a.creado < b.creado ? 1 : -1)); }
export async function pedido(pid) { await abrir(); return tx(['pedidos'], 'readonly', (s, p) => p(s('pedidos').get(pid))); }
export async function moverPedido(pid, estado, motivo = '') {
  await abrir();
  const antes = await tx(['pedidos'], 'readwrite', async (s, p) => {
    const x = await p(s('pedidos').get(pid));
    const copia = structuredClone(x);
    x.estado = estado; x.motivo = estado === 'cancelado' ? limpio(motivo, 160) : '';
    x.historial.push({ estado, cuando: new Date().toISOString() });
    s('pedidos').put(x);
    return copia;
  });
  cambio('pedidos');
  return antes;
}
export async function reponerPedido(p) { await abrir(); await tx(['pedidos'], 'readwrite', (s) => { s('pedidos').put(p); }); cambio('pedidos'); }

/* ================= Clientes y estadísticas (salen de los pedidos) ================= */
const soloDigitos = (t) => String(t).replace(/\D/g, '').replace(/^58/, '').replace(/^0/, '');
export async function clientes() {
  const m = new Map();
  for (const p of await pedidos()) {
    const k = soloDigitos(p.cliente.telefono) || p.cliente.nombre;
    const c = m.get(k) || { id: k, nombre: p.cliente.nombre, telefono: p.cliente.telefono, pedidos: [], total: 0, ejemplo: true };
    c.pedidos.push(p); if (p.estado !== 'cancelado') c.total += p.total; if (!p.ejemplo) c.ejemplo = false;
    m.set(k, c);
  }
  return [...m.values()];
}
export async function estadisticas(dias = 7) {
  const ps = (await pedidos()).filter((p) => p.estado !== 'cancelado');
  const hoy = diaTexto(), serie = Array.from({ length: dias }, (_, i) => ({ dia: sumarDias(hoy, i - dias + 1), total: 0, pedidos: 0 }));
  const sabores = {}, porSede = {};
  for (const p of ps) {
    const d = serie.find((x) => x.dia === diaTexto(new Date(p.creado)));
    if (!d) continue;
    d.total += p.total; d.pedidos += 1;
    porSede[p.sede.nombre] = (porSede[p.sede.nombre] || 0) + 1;
    for (const l of p.lineas) (l.mitades || [l.nombre]).forEach((n) => { sabores[n] = (sabores[n] || 0) + l.cantidad; });
  }
  return { serie, total: serie.reduce((s, d) => s + d.total, 0), pedidos: serie.reduce((s, d) => s + d.pedidos, 0), sabores: Object.entries(sabores).sort((a, b) => b[1] - a[1]).slice(0, 5), porSede: Object.entries(porSede) };
}
export { promoDe };
