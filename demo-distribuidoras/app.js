// Demostración reutilizable para distribuidoras: ruta del día, cobros e inventario con datos de ejemplo.
// Todo se personaliza por el enlace (?n=Nombre&ciudad=...&r=rubro&t=1..6) y se guarda en IndexedDB del teléfono.
// Base tomada de la versión sencilla de Naturandes (guardado, cuentas de ruta, $ y Bs, hojas y planillas).

/* ================= Utilidades ================= */
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (n, d) => new Intl.NumberFormat('es-VE', { minimumFractionDigits: d, maximumFractionDigits: d }).format(n || 0);
const usd = (n) => '$' + fmt(n, 2);
const bs = (n) => 'Bs ' + fmt(n, 2);
const num = (n) => fmt(n, 0);
const r2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const suma = (arr, f = (x) => x) => arr.reduce((t, x) => t + (Number(f(x)) || 0), 0);

function leerNumero(txt) {
  if (typeof txt === 'number') return txt;
  let s = String(txt ?? '').trim().replace(/[^\d.,-]/g, '');
  if (!s) return 0;
  const coma = s.lastIndexOf(','), punto = s.lastIndexOf('.');
  if (coma > -1 && punto > -1) s = coma > punto ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  else if (coma > -1) s = s.replace(',', '.');
  else if (punto > -1 && /^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  const n = parseFloat(s);
  return Number.isFinite(n) && Math.abs(n) <= 1e9 ? n : 0;
}

const aTexto = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const hoy = () => aTexto(new Date());
const deTexto = (f) => { const [a, m, d] = f.split('-').map(Number); return new Date(a, m - 1, d); };
const sumarDias = (f, n) => { const d = deTexto(f); d.setDate(d.getDate() + n); return aTexto(d); };
const diasEntre = (a, b) => Math.round((deTexto(b) - deTexto(a)) / 86400000);
const mesDe = (f) => String(f || '').slice(0, 7);
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const fechaLarga = (f) => { const d = deTexto(f); return `${DIAS[d.getDay()]} ${d.getDate()} de ${MESES[d.getMonth()]}`; };
const fechaCorta = (f) => { const d = deTexto(f); return `${d.getDate()} ${MESES[d.getMonth()].slice(0, 3)}`; };
const mayus = (s) => s.charAt(0).toUpperCase() + s.slice(1);
function hace(f) {
  const n = diasEntre(f, hoy());
  if (n <= 0) return 'hoy';
  if (n === 1) return 'ayer';
  return `hace ${n} días`;
}
// Generador de números repetible: los mismos datos de ejemplo cada vez
function azar(semilla) {
  let a = semilla >>> 0;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const enlaceWa = (texto) => `https://wa.me/?text=${encodeURIComponent(texto)}`;

/* ================= Negocio (desde el enlace) ================= */
const RUBROS = {
  alimentos: {
    nombre: 'Alimentos',
    productos: [
      ['Pan para hamburguesa', 'Paquete de 8', 2.8, 40, 132],
      ['Carne para hamburguesa', 'Caja de 24 unidades', 31.5, 12, 38],
      ['Queso amarillo rebanado', 'Kilo', 7.4, 20, 14],
      ['Salsa de tomate', 'Galón', 8.9, 10, 27],
      ['Papas prefritas', 'Bolsa de 2,5 kg', 6.2, 25, 61],
      ['Salchichas', 'Paquete de 1 kg', 4.6, 30, 19],
    ],
  },
  bebidas: {
    nombre: 'Bebidas',
    productos: [
      ['Refresco de cola 2 L', 'Paca de 6', 7.2, 30, 84],
      ['Agua mineral 600 ml', 'Paca de 24', 6.5, 40, 118],
      ['Jugo de naranja 1 L', 'Caja de 12', 13, 15, 11],
      ['Malta 250 ml', 'Caja de 24', 11.5, 20, 46],
      ['Té frío 500 ml', 'Paca de 12', 8.4, 18, 33],
      ['Bebida energética 473 ml', 'Caja de 24', 26, 10, 6],
    ],
  },
  agropecuario: {
    nombre: 'Agropecuario',
    productos: [
      ['Urea 46 %', 'Saco de 50 kg', 32, 20, 54],
      ['Semilla de maíz', 'Saco de 20 kg', 68, 8, 5],
      ['Fertilizante 15-15-15', 'Saco de 50 kg', 36, 15, 41],
      ['Alimento para ganado', 'Saco de 40 kg', 21, 25, 63],
      ['Herbicida', 'Galón', 18.5, 12, 9],
      ['Sal mineralizada', 'Saco de 25 kg', 15, 15, 38],
    ],
  },
  general: {
    nombre: 'Víveres en general',
    productos: [
      ['Arroz', 'Bulto de 24 kg', 26, 15, 42],
      ['Harina de maíz', 'Bulto de 20 kg', 21.5, 20, 13],
      ['Aceite vegetal', 'Caja de 12 L', 30, 10, 26],
      ['Azúcar', 'Bulto de 24 kg', 27, 12, 35],
      ['Pasta corta', 'Bulto de 12 kg', 15.8, 15, 9],
      ['Jabón en polvo', 'Caja de 12 kg', 22, 10, 24],
    ],
  },
};
const CLIENTES_COMERCIO = [
  ['Lunchería El Portal', 'Centro'], ['Abasto Mi Esquina', 'Zona este'], ['Comida rápida Doña Rosa', 'Zona oeste'],
  ['Cafetín Los Samanes', 'Zona norte'], ['Parrillera El Fogón', 'Zona este'], ['Bodega San Rafael', 'Centro'],
  ['Perros calientes La Curva', 'Zona sur'], ['Panadería Pan de Casa', 'Zona norte'],
];
const CLIENTES_CAMPO = [
  ['Agrotienda El Surco', 'Vía principal'], ['Finca Los Araguaneyes', 'Sector alto'], ['Hato La Sabanita', 'El valle'],
  ['Agrocomercial La Siembra', 'Pueblo'], ['Finca El Retiro', 'Sector alto'], ['Granja Los Mangos', 'El valle'],
  ['Agropecuaria Tierra Fértil', 'Vía principal'], ['Hacienda El Paraíso', 'Sector bajo'],
];
const COLORES = { 1: '#1D4E89', 2: '#1F6B4F', 3: '#8A2840', 4: '#3D4752', 5: '#0F6470', 6: '#6B2E5F' };
const PALABRAS_SUELTAS = new Set(['distribuidora', 'distribuciones', 'distribuidor', 'inversiones', 'comercial', 'comercializadora', 'grupo', 'de', 'del', 'la', 'las', 'los', 'el', 'y', 'c.a.', 'ca', 'c.a', 'sa']);

function iniciales(nombre) {
  const palabras = String(nombre).trim().split(/\s+/).filter(Boolean);
  const utiles = palabras.filter((p) => !PALABRAS_SUELTAS.has(p.toLowerCase()));
  const base = utiles.length ? utiles : palabras;
  return (base.slice(0, 2).map((p) => p[0]).join('') || 'D').toUpperCase();
}
const slug = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'ejemplo';

function leerNegocio() {
  const q = new URLSearchParams(location.search);
  const instalada = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  if (!q.get('n') && instalada) {
    try { const u = JSON.parse(localStorage.getItem('dd-ultimo')); if (u?.nombre) return u; } catch { /* sigue */ }
  }
  const r = String(q.get('r') || '').toLowerCase();
  const t = Number(q.get('t'));
  const neg = {
    nombre: (q.get('n') || 'Distribuidora Ejemplo').trim().slice(0, 60),
    ciudad: (q.get('ciudad') || '').trim().slice(0, 40),
    rubro: Object.hasOwn(RUBROS, r) ? r : 'general',
    tema: t >= 1 && t <= 6 ? Math.round(t) : 1,
  };
  if (q.get('n')) localStorage.setItem('dd-ultimo', JSON.stringify(neg));
  return neg;
}
const NEG = leerNegocio();

/* ================= Tasa del día ================= */
const TASA_RESPALDO = 300; // solo para armar los pagos en Bs de ejemplo si nunca hubo internet
function tasaGuardada() { try { return JSON.parse(localStorage.getItem('dd-tasa')) || null; } catch { return null; } }
let TASA = tasaGuardada();
const tasa = () => Number(TASA?.valor) || 0;
const aBs = (u) => u * tasa();

async function actualizarTasa() {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 5000);
  try {
    const r = await fetch('https://ve.dolarapi.com/v1/dolares/oficial', { signal: ctl.signal, cache: 'no-store' });
    const j = await r.json();
    const v = Number(j.promedio || j.venta || j.compra);
    if (!v) throw new Error('sin valor');
    TASA = { valor: r2(v), fecha: hoy(), fuente: 'bcv', actualizada: j.fechaActualizacion || '' };
    localStorage.setItem('dd-tasa', JSON.stringify(TASA));
    return true;
  } catch { return false; } finally { clearTimeout(t); }
}
function tasaManual(v) {
  TASA = { valor: r2(v), fecha: hoy(), fuente: 'manual' };
  localStorage.setItem('dd-tasa', JSON.stringify(TASA));
}

/* ================= Guardado (IndexedDB, una base por negocio) ================= */
const NOMBRE_BD = 'dd-' + slug(NEG.nombre);
let bdp = null;
function abrirBD() {
  if (bdp) return bdp;
  bdp = new Promise((ok, mal) => {
    const r = indexedDB.open(NOMBRE_BD, 1);
    r.onupgradeneeded = () => r.result.createObjectStore('kv');
    r.onsuccess = () => ok(r.result);
    r.onerror = () => mal(r.error);
  });
  return bdp;
}
async function tx(modo, fn) {
  const db = await abrirBD();
  return new Promise((ok, mal) => {
    const t = db.transaction('kv', modo);
    const res = fn(t.objectStore('kv'));
    t.oncomplete = () => ok(res?.result);
    t.onerror = () => mal(t.error);
  });
}
let E = null; // el estado completo del negocio
let cola = null;
function guardar() {
  cola = (cola || Promise.resolve()).then(() => tx('readwrite', (s) => s.put(E, 'estado'))).catch(() => aviso('No se pudo guardar en este teléfono'));
  return cola;
}

/* ================= Datos de ejemplo ================= */
function datosEjemplo(rubro) {
  const base = hoy();
  const f = (n) => sumarDias(base, n);
  const tz = tasa() || TASA_RESPALDO;
  const rnd = azar(slug(NEG.nombre).length * 7919 + rubro.length * 31);
  const productos = RUBROS[rubro].productos.map(([nombre, unidad, precio, minimo, meta], k) => ({ id: 'p' + (k + 1), nombre, unidad, precio, minimo, meta }));
  const clientes = (rubro === 'agropecuario' ? CLIENTES_CAMPO : CLIENTES_COMERCIO).map(([nombre, zona], k) => ({ id: 'c' + (k + 1), nombre, zona }));
  const precios = Object.fromEntries(productos.map((p) => [p.id, p.precio]));
  const METODOS_ROTA = ['efectivo_usd', 'pago_movil', 'efectivo_bs', 'efectivo_usd', 'efectivo_usd'];
  let ref = 40000 + Math.floor(rnd() * 50000);
  const pago = (metodo, u, fecha, verificado = true) => {
    const enBs = metodo !== 'efectivo_usd';
    return { id: uid(), metodo, monto: r2(enBs ? u * tz : u), tasa: tz, usd: r2(u), ref: metodo === 'pago_movil' ? String(ref += 1371) : '', fecha, verificado: metodo === 'pago_movil' ? verificado : undefined };
  };
  const cantidades = (lleva) => {
    const cant = {};
    const n = 2 + Math.floor(rnd() * 3);
    const orden = [...productos].sort(() => rnd() - 0.5).slice(0, lleva || n);
    for (const p of orden) cant[p.id] = p.precio > 20 ? 1 + Math.floor(rnd() * 3) : 3 + Math.floor(rnd() * 8);
    return cant;
  };
  const totalDe = (cant) => r2(suma(Object.entries(cant), ([id, n]) => n * precios[id]));

  // Rutas anteriores, ya terminadas. Cuatro dejan deudas de distinta antigüedad.
  const DIAS_RUTA = [-24, -19, -15, -12, -9, -7, -4, -2, -1];
  const DEUDAS = { '-24': ['c8', 0.6], '-15': ['c2', 0.3], '-7': ['c6', 0], '-2': ['c3', 0.5] };
  const rutas = [], cobros = [], movs = [], abonos = [];
  for (const d of DIAS_RUTA) {
    const fecha = f(d);
    const deuda = DEUDAS[String(d)];
    const fuera = new Set(clientes.filter(() => rnd() < 0.25).map((c) => c.id));
    if (deuda) fuera.delete(deuda[0]);
    const paradas = clientes.map((c, k) => {
      if (fuera.has(c.id)) return { cliente: c.id, cant: {}, precios: { ...precios }, pagos: [], noEstaba: rnd() < 0.5, nota: '' };
      const cant = cantidades();
      const tot = totalDe(cant);
      const parte = deuda && deuda[0] === c.id ? deuda[1] : 1;
      const pagado = r2(tot * parte);
      const pagos = pagado > 0 ? [pago(METODOS_ROTA[(k + d * -1) % METODOS_ROTA.length], pagado, fecha)] : [];
      return { cliente: c.id, cant, precios: { ...precios }, pagos, noEstaba: false, nota: '' };
    });
    const r = { id: 'r' + (100 + d), fecha, estado: 'terminada', paradas };
    rutas.push(r);
    for (const pa of paradas) {
      const debe = r2(totalDe(pa.cant) - suma(pa.pagos, (p) => p.usd));
      if (debe > 0.009) cobros.push({ id: uid(), cliente: pa.cliente, fecha, montoUsd: debe, ruta: r.id });
    }
  }
  // Un abono por pago móvil de ayer, todavía sin verificar
  const deuda15 = cobros.find((c) => c.cliente === 'c2');
  if (deuda15) abonos.push({ ...pago('pago_movil', r2(deuda15.montoUsd * 0.4), f(-1), false), cliente: 'c2' });

  // Ruta de hoy en curso: 4 despachados y 4 pendientes
  const hoyParadas = clientes.map((c) => ({ cliente: c.id, cant: {}, precios: { ...precios }, pagos: [], noEstaba: false, nota: '' }));
  const llevan = [[['p1', 12], ['p4', 3], ['p5', 4]], [['p1', 8], ['p2', 2], ['p3', 3]], [['p2', 1], ['p5', 6], ['p6', 5]], [['p1', 6], ['p4', 2]]];
  llevan.forEach((items, k) => { hoyParadas[k].cant = Object.fromEntries(items); });
  const t0 = totalDe(hoyParadas[0].cant), t1 = totalDe(hoyParadas[1].cant), t2 = totalDe(hoyParadas[2].cant), t3 = totalDe(hoyParadas[3].cant);
  hoyParadas[0].pagos = [pago('efectivo_usd', t0, base)];
  hoyParadas[1].pagos = [pago('pago_movil', t1, base, false)];
  hoyParadas[2].pagos = [pago('efectivo_bs', r2(t2 / 2), base)];
  hoyParadas[2].nota = 'Paga el resto el viernes';
  hoyParadas[3].pagos = [pago('efectivo_usd', t3, base)];
  rutas.push({ id: 'r-hoy', fecha: base, estado: 'en_curso', paradas: hoyParadas });

  // Inventario: dos entradas y la salida de cada ruta terminada
  for (const p of productos) {
    const salio = suma(rutas.filter((r) => r.estado === 'terminada'), (r) => suma(r.paradas, (pa) => pa.cant[p.id] || 0));
    const entra = p.meta + salio;
    const e1 = Math.round(entra * 0.6);
    movs.push({ id: uid(), fecha: f(-26), producto: p.id, cant: e1, tipo: 'entrada', nota: 'Compra a proveedor' });
    movs.push({ id: uid(), fecha: f(-11), producto: p.id, cant: entra - e1, tipo: 'entrada', nota: 'Compra a proveedor' });
    delete p.meta;
  }
  for (const r of rutas) if (r.estado === 'terminada') movs.push(...salidasDeRuta(r));
  return { v: 1, rubro, base, productos, clientes, rutas, cobros, abonos, movs };
}

function salidasDeRuta(r) {
  const por = {};
  for (const pa of r.paradas) for (const [id, n] of Object.entries(pa.cant || {})) if (n) por[id] = (por[id] || 0) + n;
  return Object.entries(por).map(([producto, n]) => ({ id: uid(), fecha: r.fecha, producto, cant: -n, tipo: 'despacho', nota: `Ruta del ${fechaCorta(r.fecha)}`, ruta: r.id }));
}

// Corre todas las fechas para que la demostración siempre se vea al día
function correrFechas(obj, dias) {
  if (Array.isArray(obj)) { obj.forEach((x) => correrFechas(x, dias)); return; }
  if (!obj || typeof obj !== 'object') return;
  for (const k of Object.keys(obj)) {
    if (k === 'fecha' && /^\d{4}-\d{2}-\d{2}$/.test(obj[k])) obj[k] = sumarDias(obj[k], dias);
    else if (typeof obj[k] === 'object') correrFechas(obj[k], dias);
  }
}

async function cargar() {
  let g = null;
  try { g = await tx('readonly', (s) => s.get('estado')); } catch { /* sin guardado */ }
  if (g && g.rubro === NEG.rubro && g.v === 1) {
    E = g;
    const d = diasEntre(E.base, hoy());
    if (d > 0) {
      correrFechas(E, d);
      for (const r of E.rutas) for (const m of E.movs) if (m.ruta === r.id) m.nota = `Ruta del ${fechaCorta(r.fecha)}`;
      E.base = hoy();
      await guardar();
    }
  } else {
    E = datosEjemplo(NEG.rubro);
    await guardar();
  }
  try { navigator.storage?.persist?.(); } catch { /* no pasa nada */ }
}
async function restablecer() {
  E = datosEjemplo(NEG.rubro);
  await guardar();
}

/* ================= Cuentas ================= */
const producto = (id) => E.productos.find((p) => p.id === id);
const cliente = (id) => E.clientes.find((c) => c.id === id) || { id, nombre: 'Cliente', zona: '' };
const METODOS = { efectivo_usd: 'Efectivo $', efectivo_bs: 'Efectivo Bs', pago_movil: 'Pago móvil' };
const precioEn = (pa, id) => Number(pa.precios?.[id] ?? producto(id)?.precio ?? 0);

function totalParada(pa) {
  let unidades = 0, total = 0;
  for (const [id, n] of Object.entries(pa.cant || {})) { if (!n) continue; unidades += n; total += n * precioEn(pa, id); }
  const pagado = suma(pa.pagos || [], (p) => p.usd);
  return { unidades, usd: r2(total), pagado: r2(pagado), debe: r2(Math.max(0, total - pagado)) };
}
const estadoParada = (pa) => (totalParada(pa).unidades ? 'despachado' : pa.noEstaba ? 'cerrado' : 'pendiente');

function totalRuta(r) {
  const porProducto = {}, porProductoUsd = {};
  const o = { unidades: 0, usd: 0, pagado: 0, debe: 0, despachados: 0, cerrados: 0, pendientes: 0, efUsd: 0, efBs: 0, pm: 0, porProducto, porProductoUsd };
  for (const pa of r.paradas) {
    const t = totalParada(pa);
    for (const [id, n] of Object.entries(pa.cant || {})) { porProducto[id] = (porProducto[id] || 0) + (n || 0); porProductoUsd[id] = (porProductoUsd[id] || 0) + (n || 0) * precioEn(pa, id); }
    o.unidades += t.unidades; o.usd += t.usd; o.pagado += t.pagado; o.debe += t.debe;
    o[{ despachado: 'despachados', cerrado: 'cerrados', pendiente: 'pendientes' }[estadoParada(pa)]]++;
    for (const p of pa.pagos || []) {
      if (p.metodo === 'efectivo_usd') o.efUsd += p.monto; else if (p.metodo === 'efectivo_bs') o.efBs += p.monto; else o.pm += p.monto;
    }
  }
  o.usd = r2(o.usd); o.pagado = r2(o.pagado); o.debe = r2(o.debe);
  return o;
}

function cuentaCliente(cid) {
  const cobros = E.cobros.filter((c) => c.cliente === cid).sort((a, b) => a.fecha.localeCompare(b.fecha));
  const abonos = E.abonos.filter((a) => a.cliente === cid);
  const total = suma(cobros, (c) => c.montoUsd);
  const pagado = suma(abonos, (a) => a.usd);
  let resto = pagado, desde = null, abiertos = 0;
  for (const c of cobros) {
    if (resto >= c.montoUsd - 0.009) resto -= c.montoUsd;
    else { if (!desde) desde = c.fecha; abiertos++; resto = 0; }
  }
  return { debe: r2(Math.max(0, total - pagado)), desde, abiertos, cobros, abonos };
}
function deudores() {
  return E.clientes.map((c) => ({ c, ...cuentaCliente(c.id) })).filter((x) => x.debe > 0.009).sort((a, b) => a.desde.localeCompare(b.desde));
}
const totalPorCobrar = () => r2(suma(deudores(), (x) => x.debe));

const existencias = () => {
  const ex = Object.fromEntries(E.productos.map((p) => [p.id, 0]));
  for (const m of E.movs) ex[m.producto] = (ex[m.producto] || 0) + m.cant;
  return ex;
};
const porAgotarse = () => { const ex = existencias(); return E.productos.filter((p) => ex[p.id] < p.minimo).map((p) => ({ p, n: ex[p.id] })); };
const vendidoEn = (pred) => r2(suma(E.rutas.filter((r) => pred(r.fecha)), (r) => totalRuta(r).usd));
const rutaActiva = () => E.rutas.find((r) => r.estado === 'en_curso');
const rutasHechas = () => E.rutas.filter((r) => r.estado === 'terminada').sort((a, b) => b.fecha.localeCompare(a.fecha));

function pagosMoviles() {
  const out = [];
  for (const r of E.rutas) for (const pa of r.paradas) for (const p of pa.pagos || []) if (p.metodo === 'pago_movil') out.push({ p, cliente: pa.cliente, fecha: p.fecha || r.fecha });
  for (const a of E.abonos) if (a.metodo === 'pago_movil') out.push({ p: a, cliente: a.cliente, fecha: a.fecha });
  return out.sort((a, b) => (a.p.verificado === b.p.verificado ? b.fecha.localeCompare(a.fecha) : a.p.verificado ? 1 : -1));
}
function buscarPago(id) {
  for (const r of E.rutas) for (const pa of r.paradas) for (const p of pa.pagos || []) if (p.id === id) return p;
  return E.abonos.find((a) => a.id === id);
}
function armarPago(metodo, monto, ref) {
  const t = tasa();
  const enBs = metodo !== 'efectivo_usd';
  return { id: uid(), metodo, monto: r2(monto), tasa: t, usd: r2(enBs ? (t ? monto / t : 0) : monto), ref: ref || '', fecha: hoy(), verificado: metodo === 'pago_movil' ? false : undefined };
}

/* ================= Piezas de pantalla ================= */
const ICONOS = {
  inicio: '<path d="M3 11.5 12 4l9 7.5M5.5 9.8V20h13V9.8"/>',
  ruta: '<path d="M6 19c3-7 9-3 12-12"/><circle cx="6" cy="19" r="2"/><circle cx="18" cy="7" r="2"/>',
  cobros: '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6.5 9.5h.01M17.5 14.5h.01"/>',
  inventario: '<path d="M3 8.5 12 4l9 4.5v10L12 23l-9-4.5zM3 8.5 12 13l9-4.5M12 13v10"/>',
  mas: '<circle cx="6" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="18" cy="12" r="1.6"/>',
  planilla: '<path d="M3 5h18v14H3zM3 10h18M3 14.5h18M9 5v14M15 5v14"/>',
  tarjetas: '<rect x="3" y="4" width="18" height="7" rx="1.5"/><rect x="3" y="13" width="18" height="7" rx="1.5"/>',
  wa: '<path d="M4 20l1.3-4A8 8 0 1 1 8 18.7Z"/><path d="M9 9.5c.4 2 2 3.6 4 4.3l1.2-1.2 2 .8c-.2 1.2-1.3 2-2.5 1.8-3-.6-5.4-3-6-6-.2-1.2.6-2.3 1.8-2.5l.8 2Z"/>',
  atras: '<path d="M15 5l-7 7 7 7"/>',
  sig: '<path d="M9 5l7 7-7 7"/>',
  mas1: '<path d="M12 5v14M5 12h14"/>',
  menos1: '<path d="M5 12h14"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  cerrado: '<path d="M6 6l12 12M18 6 6 18"/>',
  clientes: '<circle cx="9" cy="8" r="3.2"/><path d="M3 19c.8-3.4 3.2-5 6-5s5.2 1.6 6 5M16 5.2a3 3 0 0 1 0 5.6M18 14.4c1.6.7 2.6 2.2 3 4.6"/>',
  productos: '<path d="M4 7h16v13H4zM4 7l2-3h12l2 3M9.5 11h5"/>',
  ajustes: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
  entrada: '<path d="M12 3v12M7 10l5 5 5-5M4 15v5h16v-5"/>',
};
const icono = (n, clase = '') => `<svg class="ico ${clase}" viewBox="0 0 24 24" aria-hidden="true">${ICONOS[n] || ''}</svg>`;

function dinero(u, clase = '') {
  const b = tasa() ? `<small>${bs(aBs(u))}</small>` : '';
  return `<span class="dinero ${clase}"><b>${usd(u)}</b>${b}</span>`;
}
const dineroTxt = (u) => (tasa() ? `${usd(u)} (${bs(aBs(u))})` : usd(u));

function cabVista(titulo, { atras = '', extra = '', sub = '' } = {}) {
  return `<div class="cab-vista">
    ${atras ? `<a class="btn-redondo" href="${atras}" aria-label="Volver">${icono('atras')}</a>` : ''}
    <div class="cv-txt"><h1>${esc(titulo)}</h1>${sub ? `<p>${sub}</p>` : ''}</div>${extra}</div>`;
}
function botonModo(seccion, enPlanilla) {
  return `<button class="btn-modo" data-a="modo" data-sec="${seccion}" aria-pressed="${enPlanilla}">
    ${icono(enPlanilla ? 'tarjetas' : 'planilla')}<span>${enPlanilla ? 'Ver como tarjetas' : 'Ver como planilla'}</span></button>`;
}
function planilla(cols, filas, totales, { clase = '', vacio = 'Todavía no hay nada aquí.' } = {}) {
  if (!filas.length) return `<p class="vacio">${vacio}</p>`;
  const th = cols.map((c) => `<th class="${c.num ? 'n' : ''}">${esc(c.t)}</th>`).join('');
  const tr = filas.map((f) => `<tr ${f.attrs || ''}>${f.celdas.map((v, i) => `<td class="${cols[i].num ? 'n' : ''}">${v ?? ''}</td>`).join('')}</tr>`).join('');
  const tf = totales ? `<tfoot><tr>${totales.map((v, i) => `<td class="${cols[i].num ? 'n' : ''}">${v ?? ''}</td>`).join('')}</tr></tfoot>` : '';
  return `<div class="planilla-marco ${clase}"><table class="planilla"><thead><tr>${th}</tr></thead><tbody>${tr}</tbody>${tf}</table></div>`;
}
const campo = (nombre, etiqueta, { tipo = 'text', valor = '', req = false, extra = '' } = {}) =>
  `<div class="campo"><label for="f-${nombre}">${etiqueta}</label><input id="f-${nombre}" name="${nombre}" type="${tipo}" value="${esc(valor)}" ${req ? 'required' : ''} ${extra}></div>`;
const selector = (nombre, etiqueta, opciones, valor = '') =>
  `<div class="campo"><label for="f-${nombre}">${etiqueta}</label><select id="f-${nombre}" name="${nombre}">${opciones.map(([v, t]) => `<option value="${esc(v)}" ${v === valor ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></div>`;

// Hoja que sube desde abajo
const hojaEl = () => document.getElementById('hoja');
function abrirHoja(titulo, cuerpo, { boton = 'Guardar', enviar = null, alAbrir = null } = {}) {
  const d = hojaEl();
  if (d.open) d.close();
  d.innerHTML = `<form class="hoja-form" method="dialog" novalidate>
    <div class="hoja-cab"><h2>${esc(titulo)}</h2><button type="button" class="btn-x" data-cerrar aria-label="Cerrar">${icono('cerrado')}</button></div>
    <div class="hoja-cuerpo">${cuerpo}</div>
    ${enviar ? `<div class="hoja-pie"><button class="btn btn-primario btn-grande" type="submit">${esc(boton)}</button></div>` : ''}
  </form>`;
  d.showModal();
  const fm = d.querySelector('form');
  fm.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    if (!fm.checkValidity()) { fm.reportValidity(); return; }
    const r = enviar ? await enviar(Object.fromEntries(new FormData(fm)), fm) : true;
    if (r !== false) cerrarHoja();
  });
  d.querySelector('[data-cerrar]').addEventListener('click', cerrarHoja);
  alAbrir?.(fm);
  return d;
}
function cerrarHoja() { const d = hojaEl(); if (d.open) d.close(); d.innerHTML = ''; }
function confirmar(titulo, texto, boton) {
  return new Promise((ok) => {
    let si = false;
    const d = abrirHoja(titulo, `<p class="texto-hoja">${texto}</p>`, { boton, enviar: () => { si = true; } });
    const h = () => { if (d.open) return; d.removeEventListener('close', h); ok(si); };
    d.addEventListener('close', h);
  });
}
let tAviso;
function aviso(texto) {
  const el = document.getElementById('aviso');
  el.textContent = texto;
  el.classList.add('ver');
  clearTimeout(tAviso);
  tAviso = setTimeout(() => el.classList.remove('ver'), 2600);
}

/* ================= Encabezado y barra ================= */
function pintarCabecera() {
  const t = tasa();
  document.getElementById('cab').innerHTML = `
    <div class="marca"><span class="mono" aria-hidden="true">${esc(iniciales(NEG.nombre))}</span>
      <div class="marca-txt"><strong>${esc(NEG.nombre)}</strong>${NEG.ciudad ? `<small>${esc(NEG.ciudad)}</small>` : ''}</div></div>
    <button class="chip-tasa" data-a="tasa" aria-label="Tasa del día">${t ? `<small>Tasa del día</small><b>Bs ${fmt(t, 2)}</b>` : '<small>Tasa del día</small><b>Escribir</b>'}</button>`;
}
const SECCIONES = [['inicio', 'Inicio'], ['ruta', 'Ruta'], ['cobros', 'Cobros'], ['inventario', 'Inventario'], ['mas', 'Más']];
function pintarBarra(sec) {
  document.getElementById('barra').innerHTML = SECCIONES.map(([k, t]) =>
    `<a href="#/${k}" class="${k === sec ? 'activa' : ''}" ${k === sec ? 'aria-current="page"' : ''}>${icono(k)}<span>${t}</span></a>`).join('');
}

/* ================= Inicio ================= */
function vistaInicio() {
  const h = hoy();
  const r = rutaActiva();
  const ultima = rutasHechas()[0];
  const rr = r || (ultima && ultima.fecha === h ? ultima : null);
  const vHoy = vendidoEn((f) => f === h);
  const vMes = vendidoEn((f) => mesDe(f) === mesDe(h));
  const cobrar = totalPorCobrar();
  const nDeben = deudores().length;
  const agot = porAgotarse();
  let bloqueRuta;
  if (rr) {
    const t = totalRuta(rr);
    const puntos = rr.paradas.map((pa) => `<i class="${estadoParada(pa)}"></i>`).join('');
    bloqueRuta = `<a class="ruta-hoy ${rr.estado}" href="#/${rr.estado === 'en_curso' ? 'ruta' : 'resumen/' + rr.id}">
      <span class="rh-tit">${rr.estado === 'en_curso' ? 'Ruta de hoy, en camino' : 'Ruta de hoy, terminada'}</span>
      <span class="rh-puntos" aria-hidden="true">${puntos}</span>
      <span class="rh-cifras"><b>${t.despachados + t.cerrados} de ${rr.paradas.length}</b> clientes visitados, ${num(t.unidades)} unidades despachadas</span>
      <span class="btn btn-primario">${rr.estado === 'en_curso' ? 'Seguir con la ruta' : 'Ver el resumen del día'}</span></a>`;
  } else {
    bloqueRuta = `<div class="ruta-hoy"><span class="rh-tit">Hoy no hay ruta en curso</span><button class="btn btn-primario" data-a="nuevaRuta">Empezar la ruta de hoy</button></div>`;
  }
  return `<p class="fecha-hoy">${mayus(fechaLarga(h))}</p>
    ${bloqueRuta}
    <section class="cifras" aria-label="Resumen">
      <div class="cifra"><span>Vendido hoy</span>${dinero(vHoy)}</div>
      <div class="cifra"><span>Vendido en ${MESES[deTexto(h).getMonth()]}</span>${dinero(vMes)}</div>
      <a class="cifra cifra-deuda" href="#/cobros"><span>Por cobrar, ${nDeben} ${nDeben === 1 ? 'cliente' : 'clientes'}</span>${dinero(cobrar, 'rojo')}</a>
      <button class="cifra" data-a="tasa"><span>Tasa del día${TASA?.fuente === 'manual' ? ', escrita a mano' : TASA ? ', BCV' : ''}</span><span class="dinero"><b>${tasa() ? bs(tasa()) : 'Sin tasa'}</b><small>${TASA ? (TASA.fecha === h ? 'actualizada hoy' : 'del ' + fechaCorta(TASA.fecha)) : 'tóquela para escribirla'}</small></span></button>
    </section>
    <section class="bloque">
      <div class="bloque-cab"><h2>Por agotarse</h2><a class="link" href="#/inventario">Inventario</a></div>
      ${agot.length ? `<ul class="lista-agotar">${agot.map(({ p, n }) => `<li><span><strong>${esc(p.nombre)}</strong><small>${esc(p.unidad)}</small></span>
        <span class="quedan"><b>${num(n)}</b><small>mínimo ${num(p.minimo)}</small></span></li>`).join('')}</ul>` : '<p class="vacio">Todo está por encima del mínimo.</p>'}
    </section>`;
}

/* ================= Ruta del día ================= */
const ui = { ruta: 'tarjetas', inv: 'tarjetas', abierta: null };

function filaProducto(pa, i, p) {
  const n = pa.cant[p.id] || 0;
  return `<div class="fila-prod ${n ? 'con' : ''}">
    <span class="fp-nombre"><strong>${esc(p.nombre)}</strong><small>${esc(p.unidad)}, ${usd(precioEn(pa, p.id))}</small></span>
    <div class="paso">
      <button class="btn-paso" data-a="cant" data-i="${i}" data-p="${p.id}" data-d="-1" aria-label="Uno menos de ${esc(p.nombre)}" ${n ? '' : 'disabled'}>${icono('menos1')}</button>
      <input class="paso-n" inputmode="numeric" pattern="[0-9]*" value="${n || ''}" placeholder="0" aria-label="Cantidad de ${esc(p.nombre)}" data-c="cant" data-i="${i}" data-p="${p.id}">
      <button class="btn-paso" data-a="cant" data-i="${i}" data-p="${p.id}" data-d="1" aria-label="Uno más de ${esc(p.nombre)}">${icono('mas1')}</button>
    </div></div>`;
}

function tarjetaParada(r, i) {
  const pa = r.paradas[i];
  const c = cliente(pa.cliente);
  const t = totalParada(pa);
  const est = estadoParada(pa);
  const abre = ui.abierta === i;
  const lectura = r.estado === 'terminada';
  const marca = est === 'despachado' ? icono('check') : est === 'cerrado' ? icono('cerrado') : i + 1;
  const sub = est === 'despachado' ? `${num(t.unidades)} unidades` : est === 'cerrado' ? 'No estaba o cerrado' : esc(c.zona);
  const pagos = (pa.pagos || []).map((p) => `<li><span>${METODOS[p.metodo]}${p.ref ? `, ref. ${esc(p.ref)}` : ''}</span>
    <b>${p.metodo === 'efectivo_usd' ? usd(p.monto) : bs(p.monto)}</b>
    ${lectura ? '' : `<button class="btn-x" data-a="quitarPago" data-i="${i}" data-id="${p.id}" aria-label="Quitar este pago">${icono('cerrado')}</button>`}</li>`).join('');
  const siguiente = r.paradas.findIndex((x, k) => k > i && estadoParada(x) === 'pendiente');
  return `<li class="parada ${est} ${abre ? 'abierta' : ''}" id="parada-${i}">
    <span class="marca-parada" aria-hidden="true">${marca}</span>
    <div class="parada-caja">
      <button class="parada-cab" data-a="abrir" data-i="${i}" aria-expanded="${abre}">
        <span class="pc-nombre"><strong>${esc(c.nombre)}</strong><small>${sub}</small></span>
        <span class="pc-total">${t.unidades ? `<b>${usd(t.usd)}</b>` : ''}${t.debe > 0 ? `<small class="rojo">debe ${usd(t.debe)}</small>` : t.unidades && t.pagado ? '<small class="verde">pagó</small>' : ''}</span>
      </button>
      ${abre ? `<div class="parada-cuerpo">
        ${pa.noEstaba ? '' : `<div class="prods">${E.productos.map((p) => filaProducto(pa, i, p)).join('')}</div>`}
        <dl class="parada-total">
          <div><dt>Total</dt><dd>${dinero(t.usd)}</dd></div>
          <div><dt>Pagó</dt><dd>${dinero(t.pagado)}</dd></div>
          <div class="${t.debe ? 'rojo' : ''}"><dt>Quedó debiendo</dt><dd>${dinero(t.debe)}</dd></div>
        </dl>
        ${pagos ? `<ul class="pagos">${pagos}</ul>` : ''}
        ${lectura ? (pa.nota ? `<p class="nota">${esc(pa.nota)}</p>` : '') : `
        <div class="parada-acciones">
          <button class="btn btn-verde" data-a="pago" data-i="${i}" ${t.unidades ? '' : 'disabled'}>Registrar pago</button>
          <label class="casilla"><input type="checkbox" data-c="noEstaba" data-i="${i}" ${pa.noEstaba ? 'checked' : ''}><span>No estaba o cerrado</span></label>
        </div>
        <div class="campo"><label for="nota-${i}">Nota</label><input id="nota-${i}" value="${esc(pa.nota || '')}" data-c="nota" data-i="${i}" placeholder="Ej.: pasar el jueves por el resto"></div>
        ${siguiente > -1 ? `<button class="btn btn-suave" data-a="abrir" data-i="${siguiente}">Listo, sigue ${esc(cliente(r.paradas[siguiente].cliente).nombre)}</button>` : ''}`}
      </div>` : ''}
    </div></li>`;
}

function barraTotales(r) {
  const t = totalRuta(r);
  return `<div class="ruta-totales">
    <div><span>Despachado</span>${dinero(t.usd)}</div>
    <div><span>Cobrado</span>${dinero(t.pagado, 'verde')}</div>
    <div class="${t.debe ? 'rojo' : ''}"><span>Quedó debiendo</span>${dinero(t.debe)}</div>
  </div>`;
}

function planillaRuta(r) {
  const cols = [{ t: 'Cliente' }, ...E.productos.map((p) => ({ t: p.nombre, num: 1 })), { t: 'Total $', num: 1 }, { t: 'Pagó $', num: 1 }, { t: 'Debe $', num: 1 }];
  const filas = r.paradas.map((pa, i) => {
    const t = totalParada(pa);
    const est = estadoParada(pa);
    return {
      attrs: `class="clicable ${est}" data-a="abrirDesdePlanilla" data-i="${i}"`,
      celdas: [`<span class="pl-cli">${esc(cliente(pa.cliente).nombre)}${est === 'cerrado' ? '<small>no estaba</small>' : est === 'pendiente' ? '<small>pendiente</small>' : ''}</span>`,
        ...E.productos.map((p) => pa.cant[p.id] || ''), t.usd ? fmt(t.usd, 2) : '', t.pagado ? fmt(t.pagado, 2) : '', t.debe ? `<span class="rojo">${fmt(t.debe, 2)}</span>` : ''],
    };
  });
  const T = totalRuta(r);
  const tot = ['Totales', ...E.productos.map((p) => T.porProducto[p.id] || ''), fmt(T.usd, 2), fmt(T.pagado, 2), fmt(T.debe, 2)];
  return planilla(cols, filas, tot, { clase: 'pl-ruta' });
}

function vistaRuta() {
  const r = rutaActiva();
  const hechas = rutasHechas();
  const anteriores = `<section class="bloque"><h2>Rutas anteriores</h2><ul class="lista-rutas">${hechas.slice(0, 8).map((x) => {
    const t = totalRuta(x);
    return `<li><a href="#/resumen/${x.id}"><span class="fecha-bloque"><b>${deTexto(x.fecha).getDate()}</b>${MESES[deTexto(x.fecha).getMonth()].slice(0, 3)}</span>
      <span class="lr-txt"><strong>${mayus(fechaLarga(x.fecha))}</strong><small>${t.despachados} clientes, ${num(t.unidades)} unidades</small></span>${dinero(t.usd, 'der')}</a></li>`;
  }).join('')}</ul></section>`;
  if (!r) {
    const ult = hechas[0];
    return `${cabVista('Ruta del día', { sub: mayus(fechaLarga(hoy())) })}
      <div class="ruta-vacia">${ult && ult.fecha === hoy() ? `<p>La ruta de hoy ya está terminada.</p><a class="btn btn-suave" href="#/resumen/${ult.id}">Ver el resumen del día</a>` : '<p>No hay ruta en curso.</p>'}
      <button class="btn btn-primario btn-grande" data-a="nuevaRuta">${icono('mas1')} Empezar una ruta nueva</button></div>
      ${anteriores}`;
  }
  const t = totalRuta(r);
  if (ui.abierta === null) { const k = r.paradas.findIndex((pa) => estadoParada(pa) === 'pendiente'); ui.abierta = k === -1 ? null : k; }
  const pl = ui.ruta === 'planilla';
  return `${cabVista('Ruta del día', { sub: `${mayus(fechaLarga(r.fecha))}. ${t.despachados + t.cerrados} de ${r.paradas.length} clientes visitados`, extra: botonModo('ruta', pl) })}
    ${barraTotales(r)}
    ${pl ? planillaRuta(r) : `<ol class="paradas">${r.paradas.map((_, i) => tarjetaParada(r, i)).join('')}</ol>`}
    <div class="acciones-pie">
      <button class="btn btn-primario btn-grande" data-a="terminar">Terminar la ruta</button>
      <button class="btn btn-suave" data-a="agregarParada">${icono('mas1')} Agregar un cliente a la ruta</button>
    </div>
    ${anteriores}`;
}

/* ================= Resumen del día ================= */
function textoResumen(r) {
  const t = totalRuta(r);
  const L = [`*${NEG.nombre}*`, `Resumen de la ruta del ${fechaLarga(r.fecha)}`, '',
    `Clientes despachados: ${t.despachados} de ${r.paradas.length}`, `Unidades despachadas: ${num(t.unidades)}`];
  for (const p of E.productos) if (t.porProducto[p.id]) L.push(`- ${p.nombre}: ${t.porProducto[p.id]}`);
  L.push('', `Despachado: ${dineroTxt(t.usd)}`, `Cobrado en efectivo $: ${usd(t.efUsd)}`, `Cobrado en Bs: ${bs(t.efBs + t.pm)}${t.pm ? ` (pago móvil ${bs(t.pm)})` : ''}`,
    `Total cobrado: ${usd(t.pagado)}`, `Quedó por cobrar: ${dineroTxt(t.debe)}`);
  const deben = r.paradas.map((pa) => [cliente(pa.cliente).nombre, totalParada(pa).debe]).filter(([, d]) => d > 0);
  if (deben.length) { L.push('', 'Quedaron debiendo:'); for (const [n, d] of deben) L.push(`- ${n}: ${usd(d)}`); }
  const fuera = r.paradas.filter((pa) => estadoParada(pa) !== 'despachado').map((pa) => cliente(pa.cliente).nombre);
  if (fuera.length) L.push('', `Sin despacho: ${fuera.join(', ')}`);
  if (tasa()) L.push('', `Tasa del día: ${bs(tasa())}`);
  L.push('', '_Demostración con datos de ejemplo_');
  return L.join('\n');
}

function vistaResumen(id) {
  const r = E.rutas.find((x) => x.id === id);
  if (!r) return `${cabVista('Resumen', { atras: '#/ruta' })}<p class="vacio">Esta ruta ya no existe.</p>`;
  const t = totalRuta(r);
  const filas = E.productos.filter((p) => t.porProducto[p.id]).map((p) => ({ celdas: [esc(p.nombre), num(t.porProducto[p.id]), fmt(t.porProductoUsd[p.id], 2)] }));
  const deben = r.paradas.map((pa) => [pa, totalParada(pa).debe]).filter(([, d]) => d > 0);
  const fuera = r.paradas.filter((pa) => estadoParada(pa) !== 'despachado');
  return `${cabVista('Resumen del día', { atras: '#/ruta', sub: mayus(fechaLarga(r.fecha)) + (r.estado === 'en_curso' ? ', todavía en curso' : '') })}
    <section class="resumen-grande">
      <div class="rg-total"><span>Despachado</span>${dinero(t.usd)}<p>${num(t.unidades)} unidades a ${t.despachados} de ${r.paradas.length} clientes</p></div>
      <dl class="rg-dinero">
        <div><dt>Efectivo en dólares</dt><dd><span class="dinero"><b>${usd(t.efUsd)}</b></span></dd></div>
        <div><dt>Efectivo en bolívares</dt><dd><span class="dinero"><b>${bs(t.efBs)}</b></span></dd></div>
        <div><dt>Pago móvil</dt><dd><span class="dinero"><b>${bs(t.pm)}</b></span></dd></div>
        <div><dt>Total cobrado</dt><dd>${dinero(t.pagado, 'verde')}</dd></div>
        <div class="${t.debe ? 'rojo' : ''}"><dt>Quedó por cobrar</dt><dd>${dinero(t.debe)}</dd></div>
      </dl>
    </section>
    <section class="bloque"><h2>Por producto</h2>${planilla([{ t: 'Producto' }, { t: 'Cantidad', num: 1 }, { t: 'Monto $', num: 1 }], filas, ['Total', num(t.unidades), fmt(t.usd, 2)], { vacio: 'No se despachó mercancía.' })}</section>
    ${deben.length ? `<section class="bloque"><div class="bloque-cab"><h2>Quedaron debiendo</h2><a class="link" href="#/cobros">Ir a Cobros</a></div><ul class="lista-simple">${deben.map(([pa, d]) => `<li><span>${esc(cliente(pa.cliente).nombre)}</span>${dinero(d, 'rojo')}</li>`).join('')}</ul></section>` : ''}
    ${fuera.length ? `<section class="bloque"><h2>Sin despacho</h2><p class="texto-suave">${fuera.map((pa) => esc(cliente(pa.cliente).nombre)).join(', ')}</p></section>` : ''}
    <div class="acciones-pie">
      <a class="btn btn-wa btn-grande" href="${enlaceWa(textoResumen(r))}" target="_blank" rel="noopener">${icono('wa')} Compartir por WhatsApp</a>
      <a class="btn btn-suave" href="#/ruta">Volver a la ruta</a>
    </div>`;
}

/* ================= Cobros ================= */
function textoCobro(c, debe) {
  return `Buenas, le saludamos de ${NEG.nombre}. Le recordamos con cariño que tiene un saldo pendiente de ${dineroTxt(debe)}${tasa() ? ' a la tasa de hoy' : ''}. Cuando pueda, nos avisa por aquí. Muchas gracias.\n\n_Demostración con datos de ejemplo_`;
}
function vistaCobros() {
  const ds = deudores();
  const total = totalPorCobrar();
  const pms = pagosMoviles().slice(0, 12);
  const sinVer = pms.filter((x) => !x.p.verificado).length;
  const lista = ds.map(({ c, debe, desde, abiertos }) => {
    const dias = diasEntre(desde, hoy());
    return `<li class="deuda ${dias > 14 ? 'vieja' : ''}">
      <a class="deuda-info" href="#/cliente/${c.id}"><strong>${esc(c.nombre)}</strong>
        <small>Desde el ${fechaCorta(desde)}, ${hace(desde)}${abiertos > 1 ? `, ${abiertos} despachos` : ''}</small></a>
      ${dinero(debe, 'rojo der')}
      <div class="deuda-acc">
        <button class="btn btn-verde" data-a="abono" data-c="${c.id}">Abonar</button>
        <a class="btn btn-wa-suave" href="${enlaceWa(textoCobro(c, debe))}" target="_blank" rel="noopener" aria-label="Recordar el pago por WhatsApp">${icono('wa')} Recordar</a>
      </div></li>`;
  }).join('');
  return `${cabVista('Cobros', { sub: 'La deuda más vieja primero' })}
    <section class="total-cobrar"><span>Total por cobrar</span>${dinero(total, 'rojo')}<p>${ds.length} ${ds.length === 1 ? 'cliente debe' : 'clientes deben'}</p></section>
    ${ds.length ? `<ul class="lista-deudas">${lista}</ul>` : '<p class="vacio">Nadie debe. Todo está cobrado.</p>'}
    <section class="bloque">
      <div class="bloque-cab"><h2>Pagos móviles recibidos</h2>${sinVer ? `<span class="pastilla ambar">${sinVer} sin verificar</span>` : ''}</div>
      <p class="texto-suave">Marque cada uno cuando lo vea en el banco.</p>
      <ul class="lista-pm">${pms.map(({ p, cliente: cid, fecha }) => `<li class="${p.verificado ? 'ok' : ''}">
        <span class="pm-info"><strong>${bs(p.monto)}</strong><small>${esc(cliente(cid).nombre)}, ${fechaCorta(fecha)}, ref. ${esc(p.ref)}</small></span>
        <label class="casilla"><input type="checkbox" data-c="verificar" data-id="${p.id}" ${p.verificado ? 'checked' : ''}><span>Verificado</span></label></li>`).join('')}</ul>
    </section>`;
}

function hojaPago({ titulo, saldoUsd, alGuardar }) {
  const t = tasa();
  const cuerpo = `<p class="saldo-hoja">Saldo: <b>${usd(saldoUsd)}</b>${t ? ` <small>${bs(saldoUsd * t)}</small>` : ''}</p>
    <fieldset class="metodos"><legend>¿Cómo pagó?</legend>
      ${Object.entries(METODOS).map(([k, v], n) => `<label><input type="radio" name="metodo" value="${k}" ${n === 0 ? 'checked' : ''}><span>${v}</span></label>`).join('')}
    </fieldset>
    <div class="campo"><label for="f-monto" data-etq-monto>Monto en dólares</label><input id="f-monto" name="monto" inputmode="decimal" autocomplete="off" required value="${fmt(saldoUsd, 2)}"></div>
    <div class="campo oculto" data-ref><label for="f-ref">Referencia del pago móvil</label><input id="f-ref" name="ref" inputmode="numeric" autocomplete="off" placeholder="Últimos dígitos"></div>
    ${t ? '' : '<p class="alerta">Sin tasa del día, los pagos en bolívares no se pueden convertir. Escríbala en Ajustes.</p>'}`;
  abrirHoja(titulo, cuerpo, {
    boton: 'Guardar pago',
    alAbrir: (fm) => {
      fm.addEventListener('change', (e) => {
        if (e.target.name !== 'metodo') return;
        const m = e.target.value;
        const enBs = m !== 'efectivo_usd';
        fm.querySelector('[data-etq-monto]').textContent = enBs ? 'Monto en bolívares' : 'Monto en dólares';
        fm.monto.value = fmt(enBs ? saldoUsd * tasa() : saldoUsd, 2);
        const ref = fm.querySelector('[data-ref]');
        ref.classList.toggle('oculto', m !== 'pago_movil');
        fm.ref.required = m === 'pago_movil';
      });
    },
    enviar: (d) => {
      const monto = leerNumero(d.monto);
      if (!(monto > 0)) { aviso('Escriba un monto mayor que cero'); return false; }
      if (d.metodo !== 'efectivo_usd' && !tasa()) { aviso('Primero escriba la tasa del día'); return false; }
      alGuardar(armarPago(d.metodo, monto, (d.ref || '').trim()));
    },
  });
}

/* ================= Inventario ================= */
function vistaInventario() {
  const ex = existencias();
  const pl = ui.inv === 'planilla';
  const mes = mesDe(hoy());
  let cuerpo;
  if (pl) {
    const ent = {}, sal = {};
    for (const m of E.movs) if (mesDe(m.fecha) === mes) (m.cant > 0 ? ent : sal)[m.producto] = ((m.cant > 0 ? ent : sal)[m.producto] || 0) + Math.abs(m.cant);
    const filas = E.productos.map((p) => ({
      attrs: ex[p.id] < p.minimo ? 'class="bajo"' : '',
      celdas: [esc(p.nombre), `<b>${num(ex[p.id])}</b>`, num(p.minimo), num(ent[p.id] || 0), num(sal[p.id] || 0), fmt(p.precio, 2), fmt(ex[p.id] * p.precio, 2)],
    }));
    const valor = suma(E.productos, (p) => Math.max(0, ex[p.id]) * p.precio);
    cuerpo = planilla([{ t: 'Producto' }, { t: 'Existencia', num: 1 }, { t: 'Mínimo', num: 1 }, { t: `Entró en ${MESES[deTexto(hoy()).getMonth()]}`, num: 1 }, { t: 'Salió', num: 1 }, { t: 'Precio $', num: 1 }, { t: 'Valor $', num: 1 }],
      filas, ['Total', '', '', '', '', '', fmt(valor, 2)]);
  } else {
    cuerpo = `<ul class="lista-inv">${E.productos.map((p) => {
      const n = ex[p.id];
      const bajo = n < p.minimo;
      const pct = Math.max(0, Math.min(100, (n / (p.minimo * 3)) * 100));
      return `<li class="${bajo ? 'bajo' : ''}">
        <div class="inv-txt"><strong>${esc(p.nombre)}</strong><small>${esc(p.unidad)}</small>${bajo ? '<span class="pastilla ambar">Bajo el mínimo</span>' : ''}</div>
        <div class="inv-n"><b>${num(n)}</b><small>mínimo ${num(p.minimo)}</small></div>
        <div class="medidor" aria-hidden="true"><i style="width:${pct}%"></i><em style="left:${100 / 3}%"></em></div>
      </li>`;
    }).join('')}</ul>`;
  }
  const movs = [...E.movs].sort((a, b) => b.fecha.localeCompare(a.fecha) || (a.tipo === 'entrada' ? -1 : 1)).slice(0, 25);
  return `${cabVista('Inventario', { sub: 'Lo despachado sale solo al terminar cada ruta', extra: botonModo('inv', pl) })}
    <button class="btn btn-primario btn-grande" data-a="entrada">${icono('entrada')} Entrada de mercancía</button>
    ${cuerpo}
    <section class="bloque"><h2>Movimientos</h2>
      <ul class="lista-mov">${movs.map((m) => `<li><span class="mov-f">${fechaCorta(m.fecha)}</span>
        <span class="mov-t"><strong>${esc(producto(m.producto)?.nombre || 'Producto')}</strong><small>${esc(m.nota || (m.tipo === 'entrada' ? 'Entrada' : 'Salida'))}</small></span>
        <b class="${m.cant > 0 ? 'verde' : ''}">${m.cant > 0 ? '+' : '−'}${num(Math.abs(m.cant))}</b></li>`).join('')}</ul>
    </section>`;
}

/* ================= Más: clientes, productos y ajustes ================= */
function vistaMas() {
  const it = (h, ic, t, s) => `<li><a href="${h}">${icono(ic)}<span><strong>${t}</strong><small>${s}</small></span>${icono('sig', 'flecha')}</a></li>`;
  return `${cabVista('Más')}
    <ul class="menu-mas">
      ${it('#/clientes', 'clientes', 'Clientes', `${E.clientes.length} clientes, con sus despachos y lo que deben`)}
      ${it('#/productos', 'productos', 'Productos y precios', `${E.productos.length} productos de ${RUBROS[E.rubro].nombre.toLowerCase()}`)}
      ${it('#/ajustes', 'ajustes', 'Ajustes', 'Tasa del día y datos de ejemplo')}
    </ul>`;
}

function vistaClientes() {
  return `${cabVista('Clientes', { atras: '#/mas', sub: 'En el orden de la ruta' })}
    <ul class="lista-cli">${E.clientes.map((c, k) => {
      const { debe } = cuentaCliente(c.id);
      return `<li><a href="#/cliente/${c.id}"><span class="orden-cli">${k + 1}</span><span class="lc-txt"><strong>${esc(c.nombre)}</strong><small>${esc(c.zona)}</small></span>
        ${debe > 0.009 ? `<span class="dinero rojo der"><b>debe ${usd(debe)}</b></span>` : '<small class="verde">al día</small>'}</a></li>`;
    }).join('')}</ul>
    <button class="btn btn-suave" data-a="nuevoCliente">${icono('mas1')} Nuevo cliente</button>`;
}

function vistaCliente(id) {
  const c = E.clientes.find((x) => x.id === id);
  if (!c) return `${cabVista('Cliente', { atras: '#/clientes' })}<p class="vacio">Este cliente no existe.</p>`;
  const cu = cuentaCliente(id);
  const desp = [];
  for (const r of E.rutas) for (const pa of r.paradas) if (pa.cliente === id && totalParada(pa).unidades) desp.push({ r, pa, t: totalParada(pa) });
  desp.sort((a, b) => b.r.fecha.localeCompare(a.r.fecha));
  return `${cabVista(c.nombre, { atras: '#/clientes', sub: esc(c.zona) })}
    <section class="total-cobrar ${cu.debe > 0.009 ? '' : 'al-dia'}"><span>${cu.debe > 0.009 ? `Debe desde el ${fechaCorta(cu.desde)}` : 'Está al día'}</span>${dinero(cu.debe, cu.debe > 0.009 ? 'rojo' : 'verde')}
      ${cu.debe > 0.009 ? `<div class="deuda-acc"><button class="btn btn-verde" data-a="abono" data-c="${id}">Abonar</button>
        <a class="btn btn-wa-suave" href="${enlaceWa(textoCobro(c, cu.debe))}" target="_blank" rel="noopener" aria-label="Recordar el pago por WhatsApp">${icono('wa')} Recordar</a></div>` : ''}</section>
    <section class="bloque"><h2>Despachos</h2>${planilla([{ t: 'Fecha' }, { t: 'Unidades', num: 1 }, { t: 'Monto $', num: 1 }, { t: 'Pagó $', num: 1 }],
      desp.map(({ r, t }) => ({ celdas: [fechaCorta(r.fecha) + (r.estado === 'en_curso' ? ' (hoy)' : ''), num(t.unidades), fmt(t.usd, 2), fmt(t.pagado, 2)] })), null, { vacio: 'Todavía no tiene despachos.' })}</section>
    ${cu.abonos.length ? `<section class="bloque"><h2>Abonos</h2><ul class="lista-simple">${cu.abonos.map((a) => `<li><span>${fechaCorta(a.fecha)}, ${METODOS[a.metodo]}${a.ref ? `, ref. ${esc(a.ref)}` : ''}</span>${dinero(a.usd, 'verde')}</li>`).join('')}</ul></section>` : ''}`;
}

function vistaProductos() {
  return `${cabVista('Productos y precios', { atras: '#/mas', sub: 'Toque un producto para cambiar su precio' })}
    <ul class="lista-prod">${E.productos.map((p) => `<li><button data-a="editarProducto" data-id="${p.id}">
      <span class="lp-txt"><strong>${esc(p.nombre)}</strong><small>${esc(p.unidad)}, mínimo ${num(p.minimo)}</small></span>${dinero(p.precio, 'der')}</button></li>`).join('')}</ul>
    <button class="btn btn-suave" data-a="editarProducto">${icono('mas1')} Nuevo producto</button>`;
}

function vistaAjustes() {
  return `${cabVista('Ajustes', { atras: '#/mas' })}
    <section class="bloque"><h2>Tasa del día</h2>
      <p class="tasa-grande">${tasa() ? bs(tasa()) : 'Sin tasa'}</p>
      <p class="texto-suave">${TASA ? `${TASA.fuente === 'manual' ? 'Escrita a mano' : 'Tasa oficial del BCV'}, ${TASA.fecha === hoy() ? 'de hoy' : 'del ' + fechaCorta(TASA.fecha)}.` : 'Todavía no se ha cargado.'} Sin internet se usa la última que hubo.</p>
      <div class="botones-fila"><button class="btn btn-suave" data-a="tasaBcv">Actualizar desde el BCV</button><button class="btn btn-suave" data-a="tasa">Escribirla a mano</button></div>
    </section>
    <section class="bloque"><h2>Negocio</h2>
      <dl class="datos"><div><dt>Nombre</dt><dd>${esc(NEG.nombre)}</dd></div>${NEG.ciudad ? `<div><dt>Ciudad</dt><dd>${esc(NEG.ciudad)}</dd></div>` : ''}<div><dt>Rubro</dt><dd>${RUBROS[NEG.rubro].nombre}</dd></div></dl>
      <p class="texto-suave">En esta demostración, los datos se guardan solo en este teléfono.</p>
    </section>
    <section class="bloque"><h2>Datos de ejemplo</h2>
      <p class="texto-suave">Vuelve a dejar la ruta de hoy, los cobros y el inventario como al principio. Se borra lo que haya registrado aquí.</p>
      <button class="btn btn-peligro" data-a="restablecer">Restablecer datos de ejemplo</button>
    </section>`;
}

/* ================= Navegación ================= */
function seccionDe(ruta) {
  if (['clientes', 'cliente', 'productos', 'ajustes', 'mas'].includes(ruta)) return 'mas';
  if (ruta === 'resumen') return 'ruta';
  return SECCIONES.some(([k]) => k === ruta) ? ruta : 'inicio';
}
let rutaPrevia = '';
function pintar({ arriba = false } = {}) {
  const [ruta = 'inicio', arg] = location.hash.replace(/^#\/?/, '').split('/');
  const vistas = { inicio: vistaInicio, ruta: vistaRuta, resumen: () => vistaResumen(arg), cobros: vistaCobros, inventario: vistaInventario, mas: vistaMas, clientes: vistaClientes, cliente: () => vistaCliente(arg), productos: vistaProductos, ajustes: vistaAjustes };
  const v = vistas[ruta] || vistaInicio;
  const main = document.getElementById('vista');
  const y = window.scrollY;
  main.innerHTML = v();
  pintarBarra(seccionDe(ruta));
  pintarCabecera();
  const cambio = location.hash !== rutaPrevia;
  rutaPrevia = location.hash;
  if (arriba || cambio) window.scrollTo(0, 0); else window.scrollTo(0, y);
}
const refrescar = () => pintar();

/* ================= Acciones ================= */
const rutaEnCurso = () => rutaActiva();
const acciones = {
  modo: (d) => { ui[d.sec] = ui[d.sec] === 'planilla' ? 'tarjetas' : 'planilla'; refrescar(); },
  abrir: (d) => {
    const i = Number(d.i);
    ui.abierta = ui.abierta === i ? -1 : i;
    refrescar();
    if (ui.abierta === i) document.getElementById('parada-' + i)?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  },
  abrirDesdePlanilla: (d) => { ui.ruta = 'tarjetas'; acciones.abrir(d); },
  cant: (d) => {
    const r = rutaEnCurso(); if (!r) return;
    const pa = r.paradas[Number(d.i)];
    const n = Math.max(0, (pa.cant[d.p] || 0) + Number(d.d));
    ponerCant(pa, d.p, n);
  },
  pago: (d) => {
    const r = rutaEnCurso(); if (!r) return;
    const pa = r.paradas[Number(d.i)];
    const t = totalParada(pa);
    hojaPago({
      titulo: `Pago de ${cliente(pa.cliente).nombre}`, saldoUsd: t.debe,
      alGuardar: (p) => { pa.pagos.push(p); guardar(); refrescar(); aviso('Pago guardado'); },
    });
  },
  quitarPago: (d) => {
    const r = rutaEnCurso(); if (!r) return;
    const pa = r.paradas[Number(d.i)];
    pa.pagos = pa.pagos.filter((p) => p.id !== d.id);
    guardar(); refrescar();
  },
  agregarParada: () => {
    const r = rutaEnCurso(); if (!r) return;
    const fuera = E.clientes.filter((c) => !r.paradas.some((pa) => pa.cliente === c.id));
    abrirHoja('Agregar a la ruta', fuera.length ? selector('cliente', 'Cliente', fuera.map((c) => [c.id, c.nombre])) + '<p class="texto-suave">O cree uno nuevo en Más, Clientes.</p>'
      : '<p class="texto-hoja">Todos los clientes ya están en la ruta de hoy. Puede crear uno nuevo en Más, Clientes.</p>', {
      boton: 'Agregar', enviar: fuera.length ? (v) => {
        r.paradas.push({ cliente: v.cliente, cant: {}, precios: {}, pagos: [], noEstaba: false, nota: '' });
        ui.abierta = r.paradas.length - 1; guardar(); refrescar();
      } : null,
    });
  },
  terminar: async () => {
    const r = rutaEnCurso(); if (!r) return;
    const t = totalRuta(r);
    const txt = `Se despacharon ${num(t.unidades)} unidades por ${usd(t.usd)}. La mercancía sale del inventario${t.debe ? ` y ${usd(t.debe)} pasan a Cobros` : ''}.${t.pendientes ? ` Quedan ${t.pendientes} ${t.pendientes === 1 ? 'cliente' : 'clientes'} sin marcar, se anotan sin despacho.` : ''}`;
    if (!(await confirmar('Terminar la ruta', txt, 'Sí, terminar la ruta'))) return;
    for (const pa of r.paradas) {
      const tp = totalParada(pa);
      if (tp.debe > 0.009) E.cobros.push({ id: uid(), cliente: pa.cliente, fecha: r.fecha, montoUsd: tp.debe, ruta: r.id });
      for (const id of Object.keys(pa.cant)) if (!pa.cant[id]) delete pa.cant[id];
    }
    E.movs.push(...salidasDeRuta(r));
    r.estado = 'terminada';
    ui.abierta = null;
    await guardar();
    location.hash = '#/resumen/' + r.id;
    aviso('Ruta terminada');
  },
  nuevaRuta: () => {
    if (rutaActiva()) { location.hash = '#/ruta'; return; }
    const precios = Object.fromEntries(E.productos.map((p) => [p.id, p.precio]));
    E.rutas.push({ id: 'r' + uid(), fecha: hoy(), estado: 'en_curso', paradas: E.clientes.map((c) => ({ cliente: c.id, cant: {}, precios: { ...precios }, pagos: [], noEstaba: false, nota: '' })) });
    ui.abierta = 0; guardar();
    if (location.hash === '#/ruta') refrescar(); else location.hash = '#/ruta';
  },
  abono: (d) => {
    const c = cliente(d.c);
    const { debe } = cuentaCliente(d.c);
    hojaPago({
      titulo: `Abono de ${c.nombre}`, saldoUsd: debe,
      alGuardar: (p) => {
        E.abonos.push({ ...p, cliente: d.c });
        guardar(); refrescar();
        const queda = cuentaCliente(d.c).debe;
        aviso(queda > 0.009 ? `Abono guardado. Queda debiendo ${usd(queda)}` : 'Abono guardado. Deuda saldada');
      },
    });
  },
  entrada: () => {
    abrirHoja('Entrada de mercancía', `${selector('producto', 'Producto', E.productos.map((p) => [p.id, `${p.nombre} (${p.unidad})`]))}
      ${campo('cant', 'Cantidad que llegó', { req: true, extra: 'inputmode="numeric" pattern="[0-9]*" autocomplete="off"' })}
      ${campo('nota', 'De quién o nota (opcional)', { extra: 'placeholder="Ej.: proveedor, factura 1234"' })}`, {
      boton: 'Guardar entrada',
      enviar: (v) => {
        const n = Math.round(leerNumero(v.cant));
        if (!(n > 0)) { aviso('Escriba una cantidad mayor que cero'); return false; }
        E.movs.push({ id: uid(), fecha: hoy(), producto: v.producto, cant: n, tipo: 'entrada', nota: v.nota.trim() || 'Entrada de mercancía' });
        guardar(); refrescar();
        aviso(`Entraron ${num(n)} de ${producto(v.producto).nombre}`);
      },
    });
  },
  editarProducto: (d) => {
    const p = d.id ? producto(d.id) : null;
    abrirHoja(p ? p.nombre : 'Nuevo producto', `${campo('nombre', 'Nombre', { valor: p?.nombre || '', req: true })}
      ${campo('unidad', 'Presentación', { valor: p?.unidad || '', extra: 'placeholder="Ej.: caja de 12"' })}
      ${campo('precio', 'Precio en dólares', { valor: p ? fmt(p.precio, 2) : '', req: true, extra: 'inputmode="decimal" autocomplete="off"' })}
      ${campo('minimo', 'Avisar cuando quede menos de', { valor: p ? p.minimo : '', req: true, extra: 'inputmode="numeric" autocomplete="off"' })}`, {
      boton: p ? 'Guardar cambios' : 'Agregar producto',
      enviar: (v) => {
        const precio = r2(leerNumero(v.precio));
        if (!(precio > 0)) { aviso('Escriba un precio mayor que cero'); return false; }
        const datos = { nombre: v.nombre.trim(), unidad: v.unidad.trim(), precio, minimo: Math.max(0, Math.round(leerNumero(v.minimo))) };
        if (p) Object.assign(p, datos); else E.productos.push({ id: 'p' + uid(), ...datos });
        // Lo que falta despachar hoy toma el precio nuevo
        const r = rutaActiva();
        if (r && p) for (const pa of r.paradas) if (!pa.cant[p.id]) { pa.precios = pa.precios || {}; pa.precios[p.id] = precio; }
        guardar(); refrescar(); aviso(p ? 'Producto guardado' : 'Producto agregado');
      },
    });
  },
  nuevoCliente: () => {
    abrirHoja('Nuevo cliente', `${campo('nombre', 'Nombre del negocio', { req: true })}${campo('zona', 'Zona o dirección corta')}
      <label class="casilla"><input type="checkbox" name="aRuta" checked><span>Agregarlo a la ruta de hoy</span></label>`, {
      boton: 'Agregar cliente',
      enviar: (v) => {
        const c = { id: 'c' + uid(), nombre: v.nombre.trim(), zona: v.zona.trim() };
        E.clientes.push(c);
        const r = rutaActiva();
        if (r && v.aRuta) r.paradas.push({ cliente: c.id, cant: {}, precios: {}, pagos: [], noEstaba: false, nota: '' });
        guardar(); refrescar(); aviso('Cliente agregado');
      },
    });
  },
  tasa: () => {
    abrirHoja('Tasa del día', `<p class="texto-suave">${TASA ? `Ahora: ${bs(tasa())}, ${TASA.fuente === 'manual' ? 'escrita a mano' : 'del BCV'}.` : 'Todavía no hay tasa.'}</p>
      ${campo('valor', 'Bolívares por dólar', { valor: tasa() ? fmt(tasa(), 2) : '', req: true, extra: 'inputmode="decimal" autocomplete="off"' })}
      <button type="button" class="btn btn-suave" data-a="tasaBcv">Traer la del BCV</button>`, {
      boton: 'Guardar tasa',
      enviar: (v) => {
        const n = leerNumero(v.valor);
        if (!(n > 0)) { aviso('Escriba una tasa mayor que cero'); return false; }
        tasaManual(n); refrescar(); aviso('Tasa guardada');
      },
    });
  },
  tasaBcv: async () => {
    aviso('Buscando la tasa del BCV');
    const ok = await actualizarTasa();
    if (ok) { cerrarHoja(); refrescar(); aviso(`Tasa del BCV: ${bs(tasa())}`); } else aviso('Sin internet. Se mantiene la última tasa');
  },
  restablecer: async () => {
    if (!(await confirmar('Restablecer', 'Se borra lo que registró en esta demostración y vuelven los datos de ejemplo.', 'Sí, restablecer'))) return;
    await restablecer();
    ui.abierta = null; ui.ruta = 'tarjetas'; ui.inv = 'tarjetas';
    location.hash = '#/inicio'; refrescar();
    aviso('Datos de ejemplo restablecidos');
  },
};

function ponerCant(pa, pid, n) {
  if (n) { pa.cant[pid] = n; pa.noEstaba = false; pa.precios = pa.precios || {}; if (pa.precios[pid] == null) pa.precios[pid] = producto(pid).precio; } else delete pa.cant[pid];
  guardar(); refrescar();
}

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-a]');
  if (!b || b.disabled) return;
  const f = acciones[b.dataset.a];
  if (f) { e.preventDefault(); f(b.dataset, b); }
});
document.addEventListener('change', (e) => {
  const el = e.target;
  const c = el.dataset?.c;
  if (!c) return;
  if (c === 'verificar') {
    const p = buscarPago(el.dataset.id);
    if (p) { p.verificado = el.checked; guardar(); refrescar(); aviso(el.checked ? 'Pago móvil verificado' : 'Marcado como sin verificar'); }
    return;
  }
  const r = rutaEnCurso(); if (!r) return;
  const pa = r.paradas[Number(el.dataset.i)];
  if (c === 'cant') ponerCant(pa, el.dataset.p, Math.max(0, Math.round(leerNumero(el.value))));
  else if (c === 'noEstaba') { pa.noEstaba = el.checked; if (el.checked) pa.cant = {}; guardar(); refrescar(); }
  else if (c === 'nota') { pa.nota = el.value.trim(); guardar(); }
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.matches?.('.paso-n')) e.target.blur();
});
window.addEventListener('hashchange', () => pintar({ arriba: true }));

/* ================= Arranque ================= */
async function arrancar() {
  document.documentElement.dataset.tema = NEG.tema;
  document.title = NEG.nombre;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', COLORES[NEG.tema]);
  const corto = NEG.nombre.replace(/^(distribuidora|distribuciones|inversiones)\s+/i, '').slice(0, 24);
  document.querySelector('meta[name="apple-mobile-web-app-title"]')?.setAttribute('content', corto);
  if (!TASA) await actualizarTasa(); // la primera vez espera la tasa para armar los ejemplos en Bs
  await cargar();
  pintar();
  if (TASA && TASA.fecha !== hoy()) actualizarTasa().then((ok) => ok && refrescar());
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
}
arrancar().catch((err) => {
  document.getElementById('vista').innerHTML = `<p class="vacio">No se pudo abrir la demostración en este navegador (${esc(err?.message || err)}). Pruebe con Chrome o Safari.</p>`;
});
