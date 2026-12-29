// Todo lo que se mueve pasa por aquí. Los tiempos y las curvas salen de las variables de css/base.css.
// Regla: el dato y el texto cambian primero; el movimiento va encima, nunca frena un toque y siempre se puede interrumpir.
import { $, $$, cur, dur, pintar, reducido } from './util.js';

export function anima(el, cuadros, { ms = 'normal', curva = 'sale', espera = 0 } = {}) {
  if (!el || reducido() || !el.animate) return null;
  return el.animate(cuadros, { duration: dur(ms), easing: cur(curva), delay: espera, fill: espera ? 'backwards' : 'none' });
}
const aLaVista = (r) => r.width > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;

/* ---------- Una cifra que cambia: el texto nuevo queda puesto de una vez ---------- */
const valor = (t) => Number(String(t).replace(/\D/g, '')) || 0;
export function cifra(el, texto) {
  const antes = el.textContent; texto = String(texto);
  if (antes === texto) return;
  el.textContent = texto; el._cifra?.cancel();
  if (antes) el._cifra = anima(el, [{ transform: `translateY(${valor(texto) >= valor(antes) ? 45 : -45}%)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { ms: 'rapido' });
}

/* ---------- Actualizar una pantalla sin volver a crearla: conserva fotos, foco e interruptores a medio camino ---------- */
const clave = (n) => (n.nodeType === 1 && (n.dataset.id || n.dataset.item || n.dataset.prod || n.dataset.ped)) || '';
function igualar(v, n) {
  if (v.nodeType !== 1) { if (v.data !== n.data) v.data = n.data; return; }
  if (v.hasAttribute('data-libre')) return;
  for (const a of [...v.attributes]) if (!n.hasAttribute(a.name)) v.removeAttribute(a.name);
  for (const a of n.attributes) if (v.getAttribute(a.name) !== a.value) v.setAttribute(a.name, a.value);
  if (v.nodeName === 'INPUT') { if (v.checked !== n.checked) v.checked = n.checked; if (v !== document.activeElement && v.value !== n.value) v.value = n.value; return; }
  if (v.hasAttribute('data-cifra')) { cifra(v, n.textContent); return; }
  const con = new Map([...v.children].filter(clave).map((c) => [clave(c), c]));
  let i = v.firstChild;
  for (const x of [...n.childNodes]) {
    const k = clave(x), viejo = k ? con.get(k) : i;
    if (!viejo || (!k && (clave(viejo) || viejo.nodeName !== x.nodeName))) { v.insertBefore(x, i); continue; }
    if (viejo === i) i = i.nextSibling; else v.insertBefore(viejo, i);
    igualar(viejo, x);
  }
  while (i) { const s = i.nextSibling; i.remove(); i = s; }
}
export function renovar(el, h) { const n = el.cloneNode(false); pintar(n, h); igualar(el, n); return el; }

/* ---------- Listas: lo que queda cierra o abre el espacio a la vez ---------- */
export const tomar = (raiz, sel) => new Map($$(sel, raiz).map((e) => [clave(e), { r: e.getBoundingClientRect(), nodo: e }]));
export function acomodar(antes, raiz, sel) {
  if (reducido()) return [];
  const l = $$(sel, raiz); l.forEach((e) => e._mueve?.cancel());
  return l.map((e) => ({ e, r: e.getBoundingClientRect() })).map(({ e, r }) => {
    const a = antes.get(clave(e)); if (!aLaVista(r) || (a && !a.r.width)) return null;
    if (!a) return (e._mueve = anima(e, [{ transform: 'scale(.97)', opacity: 0 }, { transform: 'none', opacity: 1 }]));
    const x = a.r.left - r.left, y = a.r.top - r.top;
    return Math.abs(x) + Math.abs(y) < 1 ? null : (e._mueve = anima(e, [{ transform: `translate(${x}px,${y}px)` }, { transform: 'none' }]));
  }).filter(Boolean);
}

/* ---------- Copias que viajan por encima de todo ---------- */
const enVuelo = new Set();
function copia(nodo, ancho, alto) {
  while (enVuelo.size > 2) enVuelo.values().next().value.quitar(); // tocar muchas veces no llena la pantalla de copias
  const f = document.createElement('div'), d = document.createElement('div'), c = nodo.cloneNode(true);
  [c, ...c.querySelectorAll('*')].forEach((x) => [...x.attributes].forEach((a) => { if (/^(id|href|role|aria-|data-|tabindex)/.test(a.name)) x.removeAttribute(a.name); }));
  for (const [k, v] of [['width', '100%'], ['max-width', 'none'], ['margin', '0']]) c.style.setProperty(k, v, 'important'); c.style.opacity = ''; c.style.visibility = '';
  f.className = 'viajero'; f.setAttribute('aria-hidden', 'true'); f.inert = true; f.setAttribute('popover', 'manual');
  f.style.width = ancho + 'px'; f.style.height = alto + 'px';
  d.append(c); f.append(d); document.body.append(f); f.showPopover?.();
  const v = { f, d, quitar() { enVuelo.delete(v); f.remove(); v.alQuitar?.(); } };
  enVuelo.add(v); return v;
}
// De un rectángulo a otro. Con arco, lo ancho y lo alto llevan curvas distintas y el camino sale curvo.
function viajar(nodo, a, b, { ms = 'panel', arco = false, curva = 'hoja', apaga = false } = {}) {
  const w = Math.max(a.width, b.width), alto = (w * a.height) / a.width, v = copia(nodo, w, alto);
  const centro = (r) => ({ x: r.left + r.width / 2 - w / 2, y: r.top + r.height / 2 - alto / 2 }), p = centro(a), q = centro(b);
  const an = [
    anima(v.f, [{ transform: `translateX(${p.x}px)` }, { transform: `translateX(${q.x}px)` }], { ms, curva: arco ? 'sale' : curva }),
    anima(v.d, [{ transform: `translateY(${p.y}px) scale(${a.width / w})`, opacity: 1 }, ...(apaga ? [{ opacity: 1, offset: 0.7 }] : []), { transform: `translateY(${q.y}px) scale(${b.width / w})`, opacity: apaga ? 0 : 1 }], { ms, curva: arco ? 'mueve' : curva }),
  ];
  v.f.style.transform = `translateX(${q.x}px)`; v.d.style.transform = `translateY(${q.y}px) scale(${b.width / w})`; if (apaga) v.d.style.opacity = 0;
  const seguro = setTimeout(() => v.quitar(), dur(ms) + 60);
  return { v, an, seguro };
}

/* La foto de la lista llega a su lugar en la hoja, al mismo ritmo que la hoja */
export function llegaFoto(desde, hasta, hoja) {
  if (reducido() || !desde || !hasta || !aLaVista(desde.getBoundingClientRect())) return;
  const a = desde.getBoundingClientRect(); hoja.getBoundingClientRect();
  const an = hoja.getAnimations(); an.forEach((x) => { x.currentTime = x.effect.getComputedTiming().endTime; });
  const b = hasta.getBoundingClientRect(); an.forEach((x) => { x.currentTime = 0; });
  if (!aLaVista(b)) return;
  hasta.style.opacity = 0; desde.style.opacity = 0;
  const { v } = viajar(desde, a, b);
  v.alQuitar = () => { hasta.style.opacity = ''; desde.style.opacity = ''; };
  hoja.addEventListener('close', () => v.quitar(), { once: true });
}

/* El producto va al pedido y el botón responde al recibirlo */
const destino = () => ['.barra-pedido', '[data-lateral] h2', '.cabecera .pedir'].map((s) => $(s)).find((e) => e && aLaVista(e.getBoundingClientRect()));
export function alPedido(foto) {
  const t = destino(); if (reducido() || !t) return;
  const recibe = () => { t._late?.cancel(); t._late = anima(t, [{ transform: 'none' }, { transform: 'scale(1.06)', offset: 0.4 }, { transform: 'none' }]); };
  const a = foto?.getBoundingClientRect();
  if (!a || !aLaVista(a)) { recibe(); return; }
  const r = t.getBoundingClientRect(), k = 26;
  viajar(foto, a, { left: r.left + r.width / 2 - k / 2, top: r.top + r.height / 2 - k / 2, width: k, height: k }, { arco: true, apaga: true });
  if (foto.closest('dialog')) foto.style.visibility = 'hidden'; // la hoja ya se va: la foto sale de ella, no se duplica
  setTimeout(recibe, dur('panel') * 0.8);
}

/* La tarjeta del pedido va hasta su nueva lista. Si WhatsApp tapó la pantalla, el movimiento se ve al volver. */
export function aSuLista(viejo, marca, vecinos) {
  if (reducido() || !viejo || !marca || !aLaVista(viejo.r) || !marca.offsetWidth) return; // en el detalle no hay lista a la vista
  const caja = marca.parentElement, falta = marca.offsetLeft + marca.offsetWidth + 16 - caja.clientWidth - caja.scrollLeft;
  const corre = caja.scrollWidth > caja.clientWidth && falta > 0 ? falta : 0; if (corre) caja.scrollBy({ left: corre, behavior: 'smooth' });
  const r = marca.getBoundingClientRect(), b = { left: r.left - corre + r.width / 2 - 45, top: Math.max(-60, r.top + r.height / 2 - 20), width: 90, height: 40 };
  const ida = () => { const { v, an, seguro } = viajar(viejo.nodo, viejo.r, b, { arco: true, apaga: true }); return { v, seguro, an: an.filter(Boolean) }; };
  let x = ida();
  const tapada = () => {
    if (!document.hidden) return;
    clearTimeout(x.seguro); x.v.quitar(); fin(); x = ida(); clearTimeout(x.seguro);
    const todo = [...x.an, ...vecinos]; todo.forEach((k) => { k.currentTime = 0; k.pause(); });
    document.addEventListener('visibilitychange', () => { todo.forEach((k) => k.play()); setTimeout(() => x.v.quitar(), dur('panel') + 40); }, { once: true });
  };
  const fin = () => document.removeEventListener('visibilitychange', tapada);
  document.addEventListener('visibilitychange', tapada); setTimeout(fin, 1200);
}

/* ---------- Marca única que se desliza ---------- */
export function marcador(i, activo) { if (i && activo) i.style.transform = `translateX(${activo.offsetLeft}px) scaleX(${activo.offsetWidth / 100})`; }
/* Entrar o salir de un detalle: lo nuevo viene de su lado */
export const entra = (el, lado) => anima(el, [{ transform: `translateX(${lado * 28}px)`, opacity: 0.35 }, { transform: 'none', opacity: 1 }]);
