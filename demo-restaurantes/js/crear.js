// Arma el enlace de la demostración para otro restaurante, sin tocar código. Usa los datos de ejemplo.
import * as D from './datos.js';
import { $, aviso, html, pintar } from './util.js';
import { montar } from './marco.js';

const COLORES = [['#10233D', '#FFC83D'], ['#7A1420', '#FFD9A0'], ['#0E3B2E', '#F4B942'], ['#2B1650', '#FF9E7A'], ['#141414', '#E7402B'], ['#0B4F6C', '#F6D55C']];
const luz = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
const contraste = (a, b) => { const x = luz(a), y = luz(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const letra = (h) => (contraste(h, '#FFFFFF') >= 4.5 ? '#FFFFFF' : '#000000');

(async () => {
  await montar({ titulo: 'Crear enlace' });
  const est = { nombre: '', ciudad: '', c1: COLORES[0][0], c2: COLORES[0][1] };
  pintar($('#main'), html`<section class="titulo-pag"><div class="ancho"><h1>Un enlace para otro restaurante</h1><p class="bajada">Escriba el nombre, la ciudad y los colores. El menú, los precios y las zonas quedan como ejemplo.</p></div></section>
  <section class="crear"><div class="ancho"><form novalidate>
    <label class="campo"><span>Nombre del restaurante</span><input name="nombre" maxlength="48" autocomplete="off"><em class="error" role="alert"></em></label>
    <label class="campo"><span>Ciudad</span><input name="ciudad" maxlength="40" autocomplete="off"></label>
    <fieldset><legend class="campo">Colores</legend><div class="colores">${COLORES.map(([a, b], i) => html`<label><input type="radio" name="par" value="${i}" ${i ? '' : html`checked`} aria-label="Combinación ${i + 1}"><span style="grid-template-rows:2fr 1fr"><i style="background:${a}"></i><i style="background:${b}"></i></span></label>`)}</div></fieldset>
    <div class="propios"><label class="campo"><span>Fondo</span><input type="color" name="c1" value="${est.c1}"></label><label class="campo"><span>Botones</span><input type="color" name="c2" value="${est.c2}"></label></div>
    <button class="btn" type="submit">Crear el enlace</button><div data-listo aria-live="polite"></div></form>
    <div class="muestra" data-muestra><b></b><span class="btn">Pedir</span></div></div></section>`);
  const f = $('form'), mu = $('[data-muestra]');
  const ver = () => { mu.style.setProperty('--mf', est.c1); mu.style.setProperty('--mt', letra(est.c1)); mu.style.setProperty('--ma', est.c2); mu.style.setProperty('--ms', contraste(est.c2, '#000000') >= 4.5 ? '#000000' : '#FFFFFF'); $('b', mu).textContent = est.nombre.trim() || 'Nombre del restaurante'; };
  const armar = (pagina) => { const q = [['n', est.nombre.trim()], ['ciudad', est.ciudad.trim()], ['c1', est.c1.slice(1).toUpperCase()], ['c2', est.c2.slice(1).toUpperCase()]].filter(([, v]) => v).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&'); return new URL(`${pagina}?${q}`, location.href).href; };
  f.addEventListener('input', (e) => {
    if (e.target.name === 'par') { [est.c1, est.c2] = COLORES[e.target.value]; f.c1.value = est.c1; f.c2.value = est.c2; } else est[e.target.name] = e.target.value;
    if (e.target.type === 'color') f.querySelectorAll('[name=par]').forEach((x) => { x.checked = false; });
    if (e.target.name === 'nombre') $('.error', f).textContent = '';
    $('[data-listo]').replaceChildren(); ver();
  });
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    if (est.nombre.trim().length < 2) { $('.error', f).textContent = 'Escriba el nombre del restaurante'; f.nombre.focus(); return; }
    const u = armar('recorrido.html');
    pintar($('[data-listo]'), html`<div class="enlace-listo"><code>${u}</code><button type="button" class="btn suave" data-copiar>Copiar el enlace</button><a class="enlace" href="${u}">Abrirlo</a></div>`);
    $('[data-copiar]').onclick = async () => { try { await navigator.clipboard.writeText(u); aviso('Enlace copiado'); } catch (x) { getSelection().selectAllChildren($('code')); aviso('Selecciónelo y cópielo a mano'); } };
    $('[data-listo]').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  });
  ver();
})();
