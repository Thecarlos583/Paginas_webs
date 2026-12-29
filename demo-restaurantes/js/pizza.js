// La pieza de la casa: una pizza a escala real que se corta y cambia de sabor porción por porción.
import { $, html, pintar, redonda, reducido } from './util.js';

const rad = (g) => (g * Math.PI) / 180;
function sector(desde, hasta) {
  const p = ['50% 50%'], pasos = Math.ceil((hasta - desde) / 22.5);
  for (let i = 0; i <= pasos; i++) { const a = rad(desde + ((hasta - desde) * i) / pasos); p.push(`${(50 + 76 * Math.cos(a)).toFixed(2)}% ${(50 + 76 * Math.sin(a)).toFixed(2)}%`); }
  return `polygon(${p.join(',')})`;
}
const SALE = [0, 45]; // la porción que queda afuera, como en el dibujo del menú

export function pizza(el, { px = 480, porcion = false, perezosa = true } = {}) {
  el.classList.add('pz');
  pintar(el, html`<span class="pz-sombra"></span><span class="pz-disco"><span class="pz-capa pz-a"></span><span class="pz-capa pz-b"></span><span class="pz-cae"></span>
    <svg class="pz-cortes" viewBox="0 0 100 100" aria-hidden="true"><path class="medio" pathLength="1" d="M50 -1V101"/><path pathLength="1" d="M-1 50H101"/><path pathLength="1" d="M14 14 86 86"/><path pathLength="1" d="M86 14 14 86"/></svg>
    <span class="pz-capa pz-fuera"></span></span>`);
  const A = $('.pz-a', el), B = $('.pz-b', el), cae = $('.pz-cae', el), fuera = $('.pz-fuera', el);
  let vez = 0, actual = {};

  function asentar({ a, b }) {
    cae.replaceChildren();
    actual = { a, b };
    pintar(A, redonda(a, px, '', perezosa)); pintar(B, b ? redonda(b, px, '', perezosa) : html``);
    el.classList.toggle('mitades', !!b);
    const saca = porcion && !b && el.classList.contains('cortada');
    A.style.clipPath = b ? sector(90, 270) : saca ? sector(SALE[1], 360) : '';
    B.style.clipPath = b ? sector(-90, 90) : '';
    pintar(fuera, saca ? redonda(a, px, '', perezosa) : html``);
    fuera.style.clipPath = sector(...SALE);
  }
  async function poner({ a, b = null }, { animar = true } = {}) {
    const yo = ++vez;
    if (!animar || reducido() || !actual.a) return asentar({ a, b });
    // Espera la foto un momento para no mostrar porciones vacías
    const previas = [a, b].filter(Boolean).map((f) => { const t = document.createElement('div'); pintar(t, redonda(f, px, '', false)); const i = $('img', t); return i.decode().catch(() => {}); });
    await Promise.race([Promise.all(previas), new Promise((r) => setTimeout(r, 900))]);
    if (yo !== vez) return;
    fuera.replaceChildren(); A.style.clipPath = actual.b ? A.style.clipPath : '';
    el.classList.toggle('mitades', !!b);
    const trozos = Array.from({ length: 8 }, (_, i) => {
      const d = -90 + i * 45, m = rad(d + 22.5), s = document.createElement('span');
      s.className = 'pz-capa'; s.style.clipPath = sector(d - 0.4, d + 45.4);
      pintar(s, redonda(b && i > 3 ? a : b || a, px, '', false));
      return { s, x: Math.cos(m), y: Math.sin(m), i };
    });
    cae.replaceChildren(...trozos.map((t) => t.s));
    const fin = trozos.map(({ s, x, y, i }) => s.animate([{ transform: `translate(${x * 14}%,${y * 14}%)`, opacity: 0 }, { opacity: 1, offset: 0.35 }, { transform: 'none', opacity: 1 }], { duration: 340, delay: i * 42, easing: 'cubic-bezier(.23,1,.32,1)', fill: 'both' }).finished);
    await Promise.all(fin).catch(() => {});
    if (yo === vez) asentar({ a, b });
  }
  function tam(escala, cortada) {
    const antes = el.classList.contains('cortada');
    el.style.setProperty('--escala', escala);
    el.classList.toggle('cortada', cortada);
    if (antes !== cortada && actual.a) asentar(actual);
  }
  return { poner, tam };
}
// De los tamaños del producto sale la escala: la más grande llena el plato y las demás van en proporción.
export function escalaDe(p, tamId) {
  const cms = p.tamanos.map((t) => t.cm || 0), max = Math.max(...cms), t = p.tamanos.find((x) => x.id === tamId) || p.tamanos[0];
  return { escala: max && t.cm ? +(t.cm / max).toFixed(4) : 1, cortada: p.tamanos.length > 1 && t.cm === max, cm: t.cm || 0 };
}
