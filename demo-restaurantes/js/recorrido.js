// Guía de dos minutos para el dueño: tres pasos y a dónde lleva cada uno.
import * as D from './datos.js';
import { $, html, icono, marcaOrigen, pintar, redonda } from './util.js';
import { enlace, montar } from './marco.js';

(async () => {
  const n = await montar({ titulo: 'Recorrido' });
  const m = await D.menu(), cat = m.categorias.find((c) => c.mitad);
  const ps = n.seleccion.map((x) => m.productos.find((p) => p.id === x)).filter((p) => p?.foto && p.categoria === cat?.id);
  const pasos = [
    { t: 'El sitio web', u: 'index.html', b: 'Abrir el sitio', p: 'Quien lo busca ve qué hay, dónde queda y a qué hora abre, sin preguntar por WhatsApp.', q: 'Pruebe: cambie el sabor de la pizza y pásela de un tamaño al otro.', une: 'Desde cualquier página, el botón Pedir lleva al menú.' },
    { t: 'El menú con pedidos', u: 'menu.html', b: 'Hacer un pedido', p: 'El cliente escoge tamaño, extras y mitad y mitad. El total sale solo, en dólares y en bolívares, y el pedido se escribe completo en WhatsApp.', q: 'Pruebe: arme un pedido y toque «Enviar pedido por WhatsApp». Se abre sin número, así no se le escribe a nadie.', une: 'Ese pedido aparece en el panel, en este mismo aparato.' },
    { t: 'El panel', u: 'panel.html', b: 'Abrir el panel', p: 'Usted ve los pedidos por orden, los pasa de un estado al otro y le avisa al cliente con el mensaje ya escrito.', q: 'Pruebe: cambie el precio de una pizza o márquela agotada, y vuelva al sitio.', une: 'Lo que cambia aquí cambia en el sitio y en el menú al momento.' },
  ];
  pintar($('#main'), html`<section class="titulo-pag rec-cab"><div class="ancho"><h1>Del sitio al pedido, y del pedido al panel</h1><p class="bajada">En dos minutos ve cómo quedaría ${n.nombre} con sitio web, pedidos y panel.</p></div></section>
  <section class="rec"><ol class="ancho">${pasos.map((s, i) => html`<li><div class="rec-pz" aria-hidden="true" style="--g:${120 * i}deg">${ps[i] ? redonda(ps[i].foto, 260) : ''}</div><div class="rec-txt"><h2><span>${i + 1}</span> ${s.t}</h2><p>${s.p}</p><p class="nota">${s.q}</p><a class="btn" href="${enlace(s.u)}">${s.b}</a><p class="rec-une">${icono('sig')} ${s.une}</p></div></li>`)}</ol></section>
  <section class="rec-limites"><div class="ancho"><div><h2>Qué es real y qué falta</h2><p>Los datos del negocio salieron de lo que tiene publicado. Lo que dice ${marcaOrigen('por confirmar')} hay que revisarlo con el dueño, y lo que dice ${marcaOrigen('ejemplo')} es inventado para mostrar cómo funciona.</p></div>
  <div><h2>Hasta dónde llega</h2><p>Todo se guarda en este aparato. Un pedido hecho en otro teléfono no aparece aquí, porque la demostración no está conectada a ningún servidor. No cobra: el pago se acuerda por WhatsApp.</p></div></div></section>`);
})();
