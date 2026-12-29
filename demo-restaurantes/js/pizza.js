// La pieza de la casa: una pizza a escala real que se corta y cambia de sabor porción por porción.
import { $, html, pintar, redonda, reducido } from './util.js';
import { anima } from './mover.js';

const rad = (g) => (g * Math.PI) / 180;
function sector(desde, hasta) {
  const p = ['50% 50%'], pasos = Math.ceil((hasta - desde) / 22.5);
  for (let i = 0; i <= pasos; i++) { const a = rad(desde + ((hasta - desde) * i) / pasos); p.push(`${(50 + 76 * Math.cos(a)).toFixed(2)}% ${(50 + 76 * Math.sin(a)).toFixed(2)}%`); }
  return `polygon(${p.join(',')})`;
}
const SALE = [0, 45]; // la porción que queda afuera, como en el dibujo del menú

export function pizza(el, { px = 480, porcion = false, perezosa = true, previa = 0 } = {}) {
  el.classList.add('pz');
  pintar(el, html`<span class="pz-sombra"></span><span class="pz-disco"><span class="pz-capa pz-a"></span><span class="pz-capa pz-b"></span><span class="pz-cae"></span>
    <svg class="pz-cortes" viewBox="0 0 100 100" aria-hidden="true"><path class="medio" pathLength="1" d="M50 -1V101"/><path pathLength="1" d="M-1 50H101"/><path pathLength="1" d="M14 14 86 86"/><path pathLength="1" d="M86 14 14 86"/></svg>
    <span class="pz-capa pz-fuera"></span></span>`);
  const A = $('.pz-a', el), B = $('.pz-b', el), cae = $('.pz-cae', el), fuera = $('.pz-fuera', el);
  let vez = 0, actual = {}, termina = null;
  const capa = (f, ya) => redonda(f, px, '', ya ? false : perezosa, previa);

  function asentar({ a, b }) {
    cae.replaceChildren();
    if (actual.a !== a || !A.firstChild) pintar(A, capa(a));
    if (actual.b !== b || !B.firstChild) pintar(B, b ? capa(b) : html``);
    actual = { a, b };
    el.classList.toggle('mitades', !!b);
    const saca = porcion && !b && el.classList.contains('cortada');
    A.style.clipPath = b ? sector(90, 270) : saca ? sector(SALE[1], 360) : '';
    B.style.clipPath = b ? sector(-90, 90) : '';
    pintar(fuera, saca ? capa(a) : html``);
    fuera.style.clipPath = sector(...SALE);
  }
  async function poner({ a, b = null }, { animar = true } = {}) {
    const yo = ++vez;
    termina?.();
    if (!animar || reducido() || !actual.a) return asentar({ a, b });
    // Espera la foto un momento para no mostrar porciones vacías. Si ya se vio en la lista, no hay espera
    const previas = [a, b].filter((f) => f && f !== actual.a && f !== actual.b).map((f) => { const t = document.createElement('div'); pintar(t, capa(f, true)); const i = $('img', t); return i.decode().catch(() => {}); });
    if (previas.length) await Promise.race([Promise.all(previas), new Promise((r) => setTimeout(r, 900))]);
    if (yo !== vez) return;
    // Mitad y mitad: solo se mueve la mitad que cambió, y entra por su lado
    if (b && actual.b) {
      const lados = [[a, actual.a, -1, sector(90, 270), A], [b, actual.b, 1, sector(-90, 90), B]].filter(([f, v]) => f !== v).map(([f, , lado, corte, C]) => { const s = document.createElement('span'); s.className = 'pz-capa'; s.style.clipPath = corte; pintar(s, capa(f, true)); return { s, lado, C }; });
      cae.replaceChildren(...lados.map((l) => l.s));
      const an = lados.map((l) => anima(l.s, [{ transform: `translateX(${l.lado * 22}%)`, opacity: 0 }, { opacity: 1, offset: 0.4 }, { transform: 'none', opacity: 1 }]));
      termina = () => { termina = null; an.forEach((x) => x?.cancel()); lados.forEach((l) => l.C.replaceChildren(...l.s.childNodes)); actual = { a, b }; cae.replaceChildren(); };
      await Promise.all(an.map((x) => x?.finished)).catch(() => {});
      if (yo === vez) termina?.();
      return;
    }
    fuera.replaceChildren(); A.style.clipPath = actual.b ? A.style.clipPath : '';
    el.classList.toggle('mitades', !!b);
    const trozos = Array.from({ length: 8 }, (_, i) => {
      const d = -90 + i * 45, m = rad(d + 22.5), s = document.createElement('span');
      s.className = 'pz-capa'; s.style.clipPath = sector(d - 0.4, d + 45.4);
      pintar(s, capa(b && i > 3 ? a : b || a, true));
      return { s, x: Math.cos(m), y: Math.sin(m), i };
    });
    cae.replaceChildren(...trozos.map((t) => t.s));
    const fin = trozos.map(({ s, x, y, i }) => anima(s, [{ transform: `translate(${x * 14}%,${y * 14}%)`, opacity: 0 }, { opacity: 1, offset: 0.35 }, { transform: 'none', opacity: 1 }], { ms: 'panel', espera: i * 42 })?.finished);
    await Promise.all(fin).catch(() => {});
    if (yo === vez) asentar({ a, b });
  }
  function tam(escala, cortada) {
    const antes = el.classList.contains('cortada');
    el.style.setProperty('--escala', escala);
    el.classList.toggle('cortada', cortada);
    if (porcion && antes !== cortada && actual.a) asentar(actual);
  }
  // Las dos mitades llegan separadas y se juntan en el medio
  const juntar = () => [[A, -1], [B, 1]].forEach(([c, lado]) => anima(c, [{ transform: `translateX(${lado * 20}%)` }, { transform: 'none' }], { ms: 'panel', curva: 'hoja' }));
  return { poner, tam, juntar };
}
// De los tamaños del producto sale la escala: la más grande llena el plato y las demás van en proporción.
export function escalaDe(p, tamId) {
  const cms = p.tamanos.map((t) => t.cm || 0), max = Math.max(...cms), t = p.tamanos.find((x) => x.id === tamId) || p.tamanos[0];
  return { escala: max && t.cm ? +(t.cm / max).toFixed(4) : 1, cortada: p.tamanos.length > 1 && t.cm === max, cm: t.cm || 0 };
}
