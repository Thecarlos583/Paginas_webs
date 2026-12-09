// Demostración reutilizable: tienda por WhatsApp + panel del dueño, con datos de ejemplo.
// Se personaliza por el enlace (?n=Nombre&ciudad=...&t=1..6&r=natacion|ropa|calzado|general&e=1)
// y guarda todo en IndexedDB del teléfono (una base por negocio). Base tomada del prompt 54 (demo-distribuidoras).
'use strict';

/* ================= Utilidades ================= */
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (n, d) => new Intl.NumberFormat('es-VE', { minimumFractionDigits: d, maximumFractionDigits: d }).format(n || 0);
const usd = (n) => '$' + fmt(n, 2);
const bs = (n) => 'Bs ' + fmt(n, 2);
const num = (n) => fmt(n, 0);
const r2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const suma = (arr, f = (x) => x) => arr.reduce((t, x) => t + (Number(f(x)) || 0), 0);
const mayus = (s) => s.charAt(0).toUpperCase() + s.slice(1);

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
const ahoraHora = () => { const d = new Date(); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
const deTexto = (f) => { const [a, m, d] = f.split('-').map(Number); return new Date(a, m - 1, d); };
const sumarDias = (f, n) => { const d = deTexto(f); d.setDate(d.getDate() + n); return aTexto(d); };
const diasEntre = (a, b) => Math.round((deTexto(b) - deTexto(a)) / 86400000);
const mesDe = (f) => String(f || '').slice(0, 7);
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const fechaLarga = (f) => { const d = deTexto(f); return `${DIAS[d.getDay()]} ${d.getDate()} de ${MESES[d.getMonth()]}`; };
const fechaCorta = (f) => { const d = deTexto(f); return `${d.getDate()} ${MESES[d.getMonth()].slice(0, 3)}`; };
function hace(f) {
  const n = diasEntre(f, hoy());
  if (n <= 0) return 'hoy';
  if (n === 1) return 'ayer';
  return `hace ${n} días`;
}
function edadEn(nac, fecha) {
  const a = deTexto(nac), b = deTexto(fecha);
  let e = b.getFullYear() - a.getFullYear();
  if (b.getMonth() < a.getMonth() || (b.getMonth() === a.getMonth() && b.getDate() < a.getDate())) e--;
  return e;
}
// Generador repetible: los mismos datos de ejemplo cada vez
function azar(semilla) {
  let a = semilla >>> 0;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
// En la demostración WhatsApp abre sin número: así nunca se le escribe a alguien real
const enlaceWa = (texto) => `https://wa.me/?text=${encodeURIComponent(texto)}`;
const PIE_DEMO = '(Demostración con datos de ejemplo)';

/* ================= El negocio, desde el enlace ================= */
const COLORES = { 1: '#0B4F9C', 2: '#176B4D', 3: '#A12A3E', 4: '#2E3640', 5: '#0B6872', 6: '#6A2C61' };
const PALABRAS_SUELTAS = new Set(['tienda', 'inversiones', 'comercial', 'comercializadora', 'grupo', 'de', 'del', 'la', 'las', 'los', 'el', 'y', 'c.a.', 'ca', 'c.a', 'sa', 'store']);
function iniciales(nombre) {
  const palabras = String(nombre).trim().split(/\s+/).filter(Boolean);
  const utiles = palabras.filter((p) => !PALABRAS_SUELTAS.has(p.toLowerCase()));
  const base = utiles.length ? utiles : palabras;
  return (base.slice(0, 2).map((p) => p[0]).join('') || 'T').toUpperCase();
}
const slug = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'ejemplo';
const RUBROS_VALIDOS = ['natacion', 'ropa', 'calzado', 'general'];

function leerNegocio() {
  const q = new URLSearchParams(location.search);
  const instalada = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  if (!q.get('n') && instalada) {
    try { const u = JSON.parse(localStorage.getItem('dt-ultimo')); if (u && u.nombre) return u; } catch (e) { /* sigue */ }
  }
  const r = String(q.get('r') || '').toLowerCase();
  const t = Number(q.get('t'));
  const neg = {
    nombre: (q.get('n') || 'Tienda Ejemplo').trim().slice(0, 60),
    ciudad: (q.get('ciudad') || '').trim().slice(0, 40),
    rubro: RUBROS_VALIDOS.includes(r) ? r : 'general',
    tema: t >= 1 && t <= 6 ? Math.round(t) : 1,
    eventos: q.get('e') === '1',
  };
  if (q.get('n')) localStorage.setItem('dt-ultimo', JSON.stringify(neg));
  return neg;
}
const NEG = leerNegocio();

/* ================= Tasa del día ================= */
function tasaGuardada() { try { return JSON.parse(localStorage.getItem('dt-tasa')) || null; } catch (e) { return null; } }
let TASA = tasaGuardada();
const tasa = () => Number(TASA && TASA.valor) || 0;
const aBs = (u) => u * tasa();

async function actualizarTasa() {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 5000);
  try {
    const r = await fetch('https://ve.dolarapi.com/v1/dolares/oficial', { signal: ctl.signal, cache: 'no-store' });
    const j = await r.json();
    const v = Number(j.promedio || j.venta || j.compra);
    if (!v) throw new Error('sin valor');
    TASA = { valor: r2(v), fecha: hoy(), fuente: 'bcv' };
    localStorage.setItem('dt-tasa', JSON.stringify(TASA));
    return true;
  } catch (e) { return false; } finally { clearTimeout(t); }
}
function tasaManual(v) {
  TASA = { valor: r2(v), fecha: hoy(), fuente: 'manual' };
  localStorage.setItem('dt-tasa', JSON.stringify(TASA));
}
const dineroTxt = (u) => (tasa() ? `${usd(u)} (${bs(aBs(u))})` : usd(u));
function dinero(u, clase = '') {
  return `<span class="dinero ${clase}"><b>${usd(u)}</b>${tasa() ? `<small>${bs(aBs(u))}</small>` : ''}</span>`;
}

/* ================= Guardado (IndexedDB, una base por negocio) ================= */
const NOMBRE_BD = 'dt-' + slug(NEG.nombre);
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
    t.oncomplete = () => ok(res && res.result);
    t.onerror = () => mal(t.error);
  });
}
let E = null; // el estado completo del negocio
let cola = null;
function guardar() {
  cola = (cola || Promise.resolve()).then(() => tx('readwrite', (s) => s.put(E, 'estado'))).catch(() => aviso('No se pudo guardar en este teléfono'));
  return cola;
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
  try { g = await tx('readonly', (s) => s.get('estado')); } catch (e) { /* sin guardado */ }
  if (g && g.rubro === NEG.rubro && g.v === 1) {
    E = g;
    const d = diasEntre(E.base, hoy());
    if (d > 0) { correrFechas(E, d); E.base = hoy(); }
    if (NEG.eventos && !E.evento) { const x = eventoEjemplo(); E.evento = x.evento; E.inscritos = x.inscritos; }
    await guardar();
  } else {
    E = datosEjemplo(NEG.rubro);
    await guardar();
  }
  try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) { /* no pasa nada */ }
}
async function restablecer() {
  E = datosEjemplo(NEG.rubro);
  await guardar();
}

/* ================= Íconos de interfaz ================= */
const ICONOS = {
  inicio: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v9.5h13V10"/><path d="M10 19.5v-5h4v5"/>',
  pedidos: '<path d="M6 3.5h12v17l-3-2-3 2-3-2-3 2z"/><path d="M9 8.5h6M9 12h6"/>',
  inventario: '<path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5z"/><path d="M3.5 7.5 12 12l8.5-4.5M12 12v9"/>',
  clientes: '<circle cx="9" cy="8" r="3.2"/><path d="M3.5 19.5c.6-3.3 2.8-5 5.5-5s4.9 1.7 5.5 5"/><circle cx="17" cy="9" r="2.4"/><path d="M16 14.3c2.4-.2 4 1.3 4.5 4"/>',
  mas: '<circle cx="5.5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="18.5" cy="12" r="1.4"/>',
  carrito: '<path d="M5 7h14l-1.3 12.2a1.5 1.5 0 0 1-1.5 1.3H7.8a1.5 1.5 0 0 1-1.5-1.3z"/><path d="M9 9.5V6a3 3 0 0 1 6 0v3.5"/>',
  wa: '<path d="M4 20l1.2-3.9A8 8 0 1 1 8 19z"/><path d="M9.2 8.6c.3 2.9 2.3 5 5.2 5.6l1.2-1.3-1.9-1-.9.8c-1-.5-1.8-1.3-2.3-2.3l.8-.9-1-1.9z"/>',
  atras: '<path d="M14.5 5 7.5 12l7 7"/>',
  sig: '<path d="M9.5 5l7 7-7 7"/>',
  cerrado: '<path d="M6 6l12 12M18 6 6 18"/>',
  mas1: '<path d="M12 5v14M5 12h14"/>',
  menos: '<path d="M5 12h14"/>',
  ok: '<path d="M5 12.5 10 17.5 19 7"/>',
  camion: '<path d="M3 6.5h11v9.5H3z"/><path d="M14 9.5h4l3 3.5v3h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17.5" cy="17.5" r="1.8"/>',
  tienda: '<path d="M4 9.5 5.5 4h13L20 9.5"/><path d="M4 9.5c0 1.6 1.3 2.5 2.7 2.5S9.3 11 9.3 9.5c0 1.6 1.3 2.5 2.7 2.5s2.7-.9 2.7-2.5c0 1.6 1.2 2.5 2.6 2.5S20 11 20 9.5"/><path d="M5.5 12v8h13v-8"/>',
  trofeo: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H4.5c0 3 1.5 4.5 3.7 4.6M16 6h3.5c0 3-1.5 4.5-3.7 4.6"/><path d="M12 13v4M8.5 20h7M9.5 17h5"/>',
  descargar: '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5"/><path d="M4.5 19.5h15"/>',
  buscar: '<circle cx="11" cy="11" r="6"/><path d="m20 20-4.5-4.5"/>',
  filtro: '<path d="M4 6h16M7 12h10M10 18h4"/>',
  caja: '<path d="M4 8h16v11.5H4z"/><path d="M3 4.5h18V8H3zM10 12h4"/>',
  tasa: '<path d="M12 3v18M16.5 7.5c-.5-1.6-2.2-2.5-4.5-2.5-2.6 0-4.3 1.3-4.3 3.2 0 4.6 9 2.4 9 7.1 0 2-1.9 3.4-4.7 3.4-2.4 0-4.2-1-4.7-2.8"/>',
  reloj: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  editar: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
  calendario: '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  ubicacion: '<path d="M12 21s7-6.2 7-11.5a7 7 0 0 0-14 0C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  alerta: '<path d="M12 4 2.8 19.5h18.4z"/><path d="M12 10v4.5M12 17.2v.3"/>',
};
const icono = (n, clase = '') => `<svg class="ico ${clase}" viewBox="0 0 24 24" aria-hidden="true">${ICONOS[n] || ''}</svg>`;

/* ================= Hoja que sube desde abajo, confirmaciones y avisos ================= */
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
  if (alAbrir) alAbrir(fm);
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
const campo = (nombre, etiqueta, { tipo = 'text', valor = '', req = false, extra = '', ayuda = '' } = {}) =>
  `<div class="campo"><label for="c-${nombre}">${etiqueta}</label><input id="c-${nombre}" name="${nombre}" type="${tipo}" value="${esc(valor)}" ${req ? 'required' : ''} ${extra}>${ayuda ? `<small class="ayuda">${ayuda}</small>` : ''}</div>`;
const selector = (nombre, etiqueta, opciones, valor = '') =>
  `<div class="campo"><label for="c-${nombre}">${etiqueta}</label><select id="c-${nombre}" name="${nombre}">${opciones.map(([v, t]) => `<option value="${esc(v)}" ${String(v) === String(valor) ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></div>`;
function hojaTasa() {
  abrirHoja('Tasa del día', `<p class="texto-hoja">${TASA ? `Ahora: Bs ${fmt(tasa(), 2)} por dólar (${TASA.fuente === 'bcv' ? 'BCV' : 'escrita a mano'}, ${fechaCorta(TASA.fecha)}).` : 'Todavía no hay tasa.'} Con internet se toma sola del BCV; sin internet, escríbala aquí.</p>
    ${campo('tasa', 'Bolívares por dólar', { tipo: 'text', valor: tasa() ? fmt(tasa(), 2) : '', req: true, extra: 'inputmode="decimal" autocomplete="off"' })}
    <button type="button" class="btn btn-suave" data-bcv>Buscar la del BCV</button>`, {
    boton: 'Usar esta tasa',
    enviar: (d) => { const v = leerNumero(d.tasa); if (!(v > 0)) { aviso('Escriba una tasa válida'); return false; } tasaManual(v); refrescar(); aviso('Tasa actualizada'); },
    alAbrir: (fm) => fm.querySelector('[data-bcv]').addEventListener('click', async () => {
      aviso('Buscando la tasa…');
      if (await actualizarTasa()) { cerrarHoja(); refrescar(); aviso('Tasa del BCV actualizada'); } else aviso('Sin internet: escríbala a mano');
    }),
  });
}

/* ================= Registro de vistas y acciones (cada archivo suma las suyas) ================= */
const VISTAS = {};   // 't/portada': () => html
const ACC = {};      // data-a="nombre" → ACC.nombre(elemento, evento)
const CAMBIOS = {};  // data-c="nombre" en inputs → CAMBIOS.nombre(elemento, evento)
const ui = { cat: '', talla: '', fEstado: '', fTipo: '', invFiltro: '', cliTipo: 'detal', sel: {} };
const ir = (h) => { if (location.hash === h) refrescar(); else location.hash = h; };
