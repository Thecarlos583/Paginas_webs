// La tienda: lo que ve el cliente del negocio.
'use strict';

/* ================= Cuentas de productos y carrito ================= */
const prod = (id) => E.productos.find((p) => p.id === id);
const variante = (p, vid) => (p ? p.variantes.find((v) => v.id === vid) : null);
const stockTotal = (p) => suma(p.variantes, (v) => v.stock);
const agotado = (p) => stockTotal(p) <= 0;
const precioDe = (p) => (E.mayor ? p.mayor : p.precio);
const nombreVar = (p, v) => (p.variantes.length > 1 || p.tipoVar ? `${p.tipoVar ? p.tipoVar + ' ' : ''}${v.n}` : '');
const unidadesDe = (pid) => suma(E.carrito.filter((x) => x.pid === pid), (x) => x.cant);
const totalCarrito = () => r2(suma(E.carrito, (x) => { const p = prod(x.pid); return p ? precioDe(p) * x.cant : 0; }));
// Productos del carrito que no llegan al mínimo al mayor
const faltanMayor = () => (E.mayor ? [...new Set(E.carrito.map((x) => x.pid))].map(prod).filter((p) => p && unidadesDe(p.id) < p.minMayor) : []);
function limpiarCarrito() {
  E.carrito = E.carrito.filter((x) => { const p = prod(x.pid); const v = variante(p, x.vid); return p && v && v.stock > 0; });
  for (const x of E.carrito) { const v = variante(prod(x.pid), x.vid); if (x.cant > v.stock) x.cant = v.stock; }
}

function precioHtml(p, grande = false) {
  const bsTxt = tasa() ? `<span class="precio-bs">${bs(aBs(precioDe(p)))}</span>` : '';
  if (grande) {
    return E.mayor
      ? `<div class="ficha-precio"><b>${usd(p.mayor)}</b><s>${usd(p.precio)}</s><small>c/u al mayor</small></div>${bsTxt}<p class="nota-mayor">Precio al mayor desde <b>${p.minMayor} unidades</b> de este producto, puede combinar ${p.tipoVar ? (p.tipoVar === 'Talla' ? 'tallas' : 'colores') : 'como quiera'}.</p>`
      : `<div class="ficha-precio"><b>${usd(p.precio)}</b>${p.mayor ? `<small>Al mayor: ${usd(p.mayor)} desde ${p.minMayor} u.</small>` : ''}</div>${bsTxt}`;
  }
  return E.mayor
    ? `<div class="precio"><b>${usd(p.mayor)}</b><s>${usd(p.precio)}</s><span class="min">Mín. ${p.minMayor} u.</span></div>`
    : `<div class="precio"><b>${usd(p.precio)}</b></div>${bsTxt}`;
}
function selloDe(p) {
  if (agotado(p)) return '<span class="sello no">Agotado</span>';
  const pocas = p.variantes.filter((v) => v.stock > 0 && v.stock <= 3);
  if (p.variantes.length === 1 && pocas.length) return `<span class="sello poco">Quedan ${pocas[0].stock}</span>`;
  if (pocas.length && stockTotal(p) <= 6) return '<span class="sello poco">Quedan pocos</span>';
  return '';
}
const tarjetaProd = (p) => `<a class="prod${agotado(p) ? ' agotado' : ''}" href="#/t/p/${p.id}">
  <span class="prod-img">${selloDe(p)}${ilus(p.ilus)}</span>
  <span class="prod-nombre">${esc(p.nombre)}</span>${precioHtml(p)}</a>`;
const interruptorMayor = () => `<label class="interruptor"><input type="checkbox" data-c="mayor" ${E.mayor ? 'checked' : ''}>
  <span class="int-txt"><b>Compro al mayor</b><small>${E.mayor ? 'Viendo precios para revender' : 'Precios para tiendas y revendedores'}</small></span><span class="int-riel" aria-hidden="true"></span></label>`;
CAMBIOS.mayor = (el) => { E.mayor = el.checked; guardar(); refrescar(); aviso(E.mayor ? 'Precios al mayor' : 'Precios al detal'); };
ACC['mayor-off'] = () => { E.mayor = false; guardar(); refrescar(); };
const pieTienda = () => `<footer class="t-pie">
  <p><b>${esc(NEG.nombre)}</b>${NEG.ciudad ? ` · ${esc(NEG.ciudad)}` : ''} · Ventas al detal y al mayor</p>
  <p>Envíos a todo el país por MRW, Zoom y Tealca, o retiro en la tienda.</p>
  <p>Demostración con datos de ejemplo: productos, precios y existencias inventados.</p></footer>`;

/* ================= Portada ================= */
function masVendidos() {
  const mes = mesDe(hoy());
  const c = Object.assign({}, E.vendidos);
  for (const pd of E.pedidos) if (mesDe(pd.fecha) === mes && pd.estado !== 'nuevo') for (const it of pd.items) c[it.pid] = (c[it.pid] || 0) + it.cant;
  return E.productos.filter((p) => c[p.id]).sort((a, b) => c[b.id] - c[a.id]).slice(0, 4).map((p) => ({ p, n: c[p.id] }));
}
VISTAS['t/portada'] = () => {
  const R = RUBROS[NEG.rubro];
  const ev = E.evento;
  const destacados = E.productos.filter((p) => p.destacado || selloDe(p).includes('poco')).slice(0, 6);
  return `
  <section class="heroe" aria-labelledby="h-tienda">
    <div class="heroe-texto">
      <span class="heroe-etq">${NEG.ciudad ? esc(NEG.ciudad) + ' · ' : ''}Detal y mayor</span>
      <h1 id="h-tienda">${esc(R.lema[0])}<span>${esc(R.lema[1])}</span></h1>
      <p>${esc(R.sub)}</p>
      <div class="heroe-botones"><a class="btn btn-claro" href="#/t/catalogo">Ver el catálogo</a>${ev ? '<a class="btn btn-vidrio" href="#/t/eventos">Inscripciones abiertas</a>' : '<a class="btn btn-vidrio" href="#/t/catalogo" data-a="mayor-on">Comprar al mayor</a>'}</div>
    </div>
    <div class="heroe-objetos" aria-hidden="true">${R.heroe.map((k) => `<div>${ilus(k)}</div>`).join('')}</div>
    <div class="envios"><span>Envíos a todo el país por <b>MRW</b>, <b>Zoom</b> y <b>Tealca</b></span><span>Pago móvil, Zelle o efectivo</span></div>
  </section>

  <section class="t-sec" aria-label="Categorías">
    <div class="cats">${R.cats.map((c) => { const p = E.productos.find((x) => x.cat === c); return `<a class="cat" href="#/t/catalogo/${encodeURIComponent(c)}"><span class="cat-ilus">${ilus(p ? p.ilus : '')}</span>${esc(c)}</a>`; }).join('')}</div>
    ${interruptorMayor()}
  </section>

  <section class="t-sec" aria-labelledby="h-dest">
    <div class="t-sec-cab"><h2 class="t-tit" id="h-dest">Destacados</h2><a href="#/t/catalogo">Ver todo</a></div>
    <div class="fila-desliza">${destacados.map(tarjetaProd).join('')}</div>
  </section>

  ${ev ? `<a class="ev-anuncio" href="#/t/eventos"><span class="ev-dia"><b>${deTexto(ev.fecha).getDate()}</b><small>${MESES[deTexto(ev.fecha).getMonth()].slice(0, 3)}</small></span>
    <span><strong>${esc(ev.nombre)}</strong><span>Inscripciones abiertas · quedan ${Math.max(0, ev.cupo - E.inscritos.length)} cupos</span></span></a>` : ''}

  <div class="t-medio">
    <section class="t-sec" aria-labelledby="h-mas">
      <div class="t-sec-cab"><h2 class="t-tit" id="h-mas">Lo más vendido</h2></div>
      <ol class="ranking">${masVendidos().map(({ p, n }, i) => `<li><a href="#/t/p/${p.id}"><span class="pos">${String(i + 1).padStart(2, '0')}</span><span class="mini">${ilus(p.ilus)}</span>
        <span class="r-txt"><strong>${esc(p.nombre)}</strong><small>${num(n)} vendidos este mes</small></span><b>${usd(precioDe(p))}</b></a></li>`).join('')}</ol>
    </section>
    <section class="banda-mayor" aria-labelledby="h-may">
      <h2 id="h-may">¿Tiene una tienda?</h2>
      <ul>
        <li>${icono('ok')}<span>Precios al mayor desde pocas unidades por producto.</span></li>
        <li>${icono('ok')}<span>Puede combinar tallas y colores para llegar al mínimo.</span></li>
        <li>${icono('ok')}<span>Despachamos a su ciudad por la agencia que prefiera.</span></li>
      </ul>
      ${E.mayor ? '<a class="btn btn-t" href="#/t/catalogo">Ver el catálogo al mayor</a>' : '<button class="btn btn-t" type="button" data-a="mayor-on">Ver precios al mayor</button>'}
    </section>
  </div>

  <section class="t-sec" aria-labelledby="h-como">
    <h2 class="t-tit" id="h-como">Cómo comprar</h2>
    <ol class="pasos">
      <li><span><b>Arme su pedido</b><span>Elija talla o color y cuántos quiere. Ve el total en dólares y en bolívares.</span></span></li>
      <li><span><b>Envíelo por WhatsApp</b><span>El pedido llega completo, con su número, para confirmar el pago sin repetir nada.</span></span></li>
      <li><span><b>Recíbalo en su ciudad</b><span>Por MRW, Zoom o Tealca, con su número de guía. O retírelo en la tienda.</span></span></li>
    </ol>
  </section>
  ${pieTienda()}`;
};
ACC['mayor-on'] = () => { E.mayor = true; guardar(); ir('#/t/catalogo'); aviso('Precios al mayor'); };

/* ================= Catálogo ================= */
VISTAS['t/catalogo'] = (arg) => {
  const R = RUBROS[NEG.rubro];
  const cat = arg && R.cats.includes(arg) ? arg : '';
  if (cat !== ui.cat) { ui.cat = cat; ui.talla = ''; }
  const base = E.productos.filter((p) => !cat || p.cat === cat);
  const tallas = [...new Set(base.filter((p) => p.tipoVar === 'Talla').flatMap((p) => p.variantes.map((v) => v.n)))];
  const lista = base.filter((p) => !ui.talla || p.variantes.some((v) => v.n === ui.talla && v.stock > 0));
  return `
  <div class="vista-cab"><h1 class="t-titulo-pag">${esc(cat || 'Catálogo')}</h1></div>
  <div class="filtros" role="group" aria-label="Categorías">
    <a class="chip${!cat ? ' activa' : ''}" href="#/t/catalogo" ${!cat ? 'aria-current="page"' : ''}>Todo</a>
    ${R.cats.map((c) => `<a class="chip${c === cat ? ' activa' : ''}" href="#/t/catalogo/${encodeURIComponent(c)}" ${c === cat ? 'aria-current="page"' : ''}>${esc(c)}</a>`).join('')}
  </div>
  ${tallas.length ? `<div class="tallas-fila"><label for="f-talla">Talla</label><select id="f-talla" data-c="talla"><option value="">Todas</option>${tallas.map((t) => `<option ${t === ui.talla ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>
    <span class="resultado">${lista.length} ${lista.length === 1 ? 'producto' : 'productos'}</span></div>` : `<p class="resultado">${lista.length} ${lista.length === 1 ? 'producto' : 'productos'}</p>`}
  ${interruptorMayor()}
  ${lista.length ? `<div class="rejilla">${lista.map(tarjetaProd).join('')}</div>` : '<p class="vacio">No hay productos con esa talla disponible ahora.</p>'}
  ${pieTienda()}`;
};
CAMBIOS.talla = (el) => { ui.talla = el.value; refrescar(); };

/* ================= Ficha de producto ================= */
VISTAS['t/p'] = (id) => {
  const p = prod(id);
  if (!p) return '<p class="vacio">Ese producto ya no está en el catálogo. <a href="#/t/catalogo">Ver el catálogo</a></p>';
  const disp = p.variantes.filter((v) => v.stock > 0);
  if (!variante(p, ui.sel[p.id]) || !variante(p, ui.sel[p.id]).stock) ui.sel[p.id] = disp.length === 1 || p.variantes.length === 1 ? (disp[0] || {}).id : '';
  const vSel = variante(p, ui.sel[p.id]);
  const enCarro = vSel ? suma(E.carrito.filter((x) => x.pid === p.id && x.vid === vSel.id), (x) => x.cant) : 0;
  const maxCant = vSel ? Math.max(0, vSel.stock - enCarro) : 0;
  if (!ui.cant || ui.cantDe !== p.id) { ui.cant = 1; ui.cantDe = p.id; }
  ui.cant = Math.max(1, Math.min(ui.cant, maxCant || 1));
  const otros = E.productos.filter((x) => x.cat === p.cat && x.id !== p.id).slice(0, 4);
  return `
  <a class="volver" href="#/t/catalogo/${encodeURIComponent(p.cat)}">${icono('atras')} ${esc(p.cat)}</a>
  <article class="ficha">
    <div class="ficha-img">${selloDe(p)}${ilus(p.ilus)}</div>
    <div class="t-sec">
      <div><span class="ficha-cat">${esc(p.cat)}</span><h1>${esc(p.nombre)}</h1></div>
      ${precioHtml(p, true)}
      ${p.variantes.length > 1 || p.tipoVar ? `<div class="t-sec" style="gap:10px"><b>${esc(p.tipoVar || 'Opción')}${vSel ? `: ${esc(vSel.n)}` : ''}</b>
        <div class="variantes" role="group" aria-label="${esc(p.tipoVar || 'Opción')}">${p.variantes.map((v) => `<button type="button" class="var" data-a="var" data-p="${p.id}" data-v="${v.id}" aria-pressed="${v.id === ui.sel[p.id]}" ${v.stock ? '' : 'disabled'}>${esc(v.n)}${v.stock === 0 ? '<small>Agotada</small>' : v.stock <= 3 ? `<small>Quedan ${v.stock}</small>` : ''}</button>`).join('')}</div></div>` : ''}
      ${agotado(p)
        ? `<button class="btn btn-primario btn-grande" type="button" disabled>Agotado</button><p class="texto-suave">Escríbanos por WhatsApp y le avisamos cuando vuelva a llegar.</p>`
        : `<div class="ficha-compra">
            <div class="paso"><button type="button" data-a="cant" data-d="-1" aria-label="Uno menos" ${ui.cant <= 1 ? 'disabled' : ''}>${icono('menos')}</button><output aria-live="polite">${ui.cant}</output><button type="button" data-a="cant" data-d="1" aria-label="Uno más" ${!vSel || ui.cant >= maxCant ? 'disabled' : ''}>${icono('mas1')}</button></div>
            <button class="btn btn-primario" type="button" data-a="agregar" data-p="${p.id}" ${vSel && maxCant ? '' : 'aria-disabled="true"'}>${!vSel ? `Elija ${(p.tipoVar || 'una opción').toLowerCase()}` : maxCant ? `Agregar · ${usd(precioDe(p) * ui.cant)}` : 'Ya tiene todas en su pedido'}</button>
          </div>`}
      ${E.mayor && unidadesDe(p.id) ? `<p class="nota-mayor">En su pedido lleva ${unidadesDe(p.id)} de ${p.minMayor} unidades para el precio al mayor.</p>` : ''}
      <div class="ficha-datos">
        <p>${esc(p.desc)}</p>
        <p class="linea-dato">${icono('camion')}<span>Envío a todo el país por MRW, Zoom o Tealca. También puede retirarlo en la tienda.</span></p>
        <p class="linea-dato">${icono('tasa')}<span>Paga por pago móvil, Zelle o en efectivo. El total sale en dólares y en bolívares a la tasa del día.</span></p>
      </div>
    </div>
  </article>
  ${otros.length ? `<section class="t-sec"><div class="t-sec-cab"><h2 class="t-tit">También en ${esc(p.cat.toLowerCase())}</h2></div><div class="fila-desliza">${otros.map(tarjetaProd).join('')}</div></section>` : ''}
  ${pieTienda()}`;
};
ACC.var = (el) => { ui.sel[el.dataset.p] = el.dataset.v; refrescar(); };
ACC.cant = (el) => { ui.cant = Math.max(1, (ui.cant || 1) + Number(el.dataset.d)); refrescar(); };
ACC.agregar = (el) => {
  const p = prod(el.dataset.p);
  const v = variante(p, ui.sel[p.id]);
  if (!v) { aviso(`Elija ${(p.tipoVar || 'una opción').toLowerCase()} primero`); return; }
  const linea = E.carrito.find((x) => x.pid === p.id && x.vid === v.id);
  const ya = linea ? linea.cant : 0;
  const cant = Math.min(ui.cant || 1, v.stock - ya);
  if (cant <= 0) { aviso('No quedan más de esa opción'); return; }
  if (linea) linea.cant += cant; else E.carrito.push({ pid: p.id, vid: v.id, cant });
  ui.cant = 1;
  guardar(); refrescar();
  aviso(`Agregado: ${cant} × ${p.nombre}${nombreVar(p, v) ? ` (${v.n})` : ''}`);
  const f = document.getElementById('flota');
  f.classList.remove('salto'); void f.offsetWidth; f.classList.add('salto');
};

/* ================= Carrito ================= */
function bloqueMayor() {
  const faltan = faltanMayor();
  if (!faltan.length) return '';
  return `<div class="bloqueo" role="alert">${icono('alerta')}<span>Para comprar al mayor le faltan unidades: ${faltan.map((p) => `${esc(p.nombre)} (lleva ${unidadesDe(p.id)} de ${p.minMayor})`).join(', ')}. Agregue más o cambie a precios al detal.</span></div>`;
}
function resumenTotales() {
  const t = totalCarrito();
  const n = suma(E.carrito, (x) => x.cant);
  return `<div class="totales">
    <div class="fila"><span>${n} ${n === 1 ? 'artículo' : 'artículos'} ${E.mayor ? 'al mayor' : 'al detal'}</span><span>${usd(t)}</span></div>
    <div class="fila"><span>Envío</span><span class="texto-suave">Lo paga al recibir en la agencia</span></div>
    <div class="fila total"><b>Total</b><span><b>${usd(t)}</b>${tasa() ? `<span class="bs">${bs(aBs(t))} · tasa ${fmt(tasa(), 2)}</span>` : ''}</span></div>
  </div>`;
}
VISTAS['t/carrito'] = () => {
  limpiarCarrito();
  if (!E.carrito.length) return `<div class="vista-cab"><h1 class="t-titulo-pag">Mi pedido</h1></div>
    <div class="listo-tarjeta"><span class="listo-ico" style="background:var(--t-suave);color:var(--t)">${icono('carrito')}</span><p>Todavía no ha agregado nada.</p><a class="btn btn-primario" href="#/t/catalogo">Ver el catálogo</a></div>`;
  const porProd = [...new Set(E.carrito.map((x) => x.pid))];
  return `
  <div class="vista-cab"><h1 class="t-titulo-pag">Mi pedido</h1></div>
  ${interruptorMayor()}
  <div class="t-doble">
    <ul class="carro-lista">${E.carrito.map((x, i) => {
      const p = prod(x.pid), v = variante(p, x.vid);
      const ultimo = E.mayor && porProd.includes(p.id) && E.carrito.map((y) => y.pid).lastIndexOf(p.id) === i;
      const u = unidadesDe(p.id), ok = u >= p.minMayor;
      return `<li class="carro-item"><span class="mini">${ilus(p.ilus)}</span>
        <div class="ci-txt">
          <div class="ci-cab"><strong>${esc(p.nombre)}<small>${esc(nombreVar(p, v) || 'Única')} · ${usd(precioDe(p))} c/u</small></strong><b>${usd(precioDe(p) * x.cant)}</b></div>
          <div class="ci-pie"><div class="paso"><button type="button" data-a="ccant" data-i="${i}" data-d="-1" aria-label="Uno menos">${icono('menos')}</button><output>${x.cant}</output><button type="button" data-a="ccant" data-i="${i}" data-d="1" aria-label="Uno más" ${x.cant >= v.stock ? 'disabled' : ''}>${icono('mas1')}</button></div>
            <button type="button" class="quitar" data-a="cquitar" data-i="${i}">Quitar</button></div>
        </div>
        ${ultimo ? `<div class="falta-min${ok ? ' listo' : ''}"><span>${ok ? `Listo: ${u} unidades, precio al mayor` : `Lleva ${u} de ${p.minMayor} unidades para el precio al mayor`}</span><span class="riel-min"><i style="transform:scaleX(${Math.min(1, u / p.minMayor)})"></i></span></div>` : ''}
      </li>`;
    }).join('')}</ul>
    <aside>
      ${resumenTotales()}
      ${bloqueMayor()}
      <a class="btn btn-primario btn-grande" href="#/t/datos" ${faltanMayor().length ? 'aria-disabled="true" data-a="bloqueado"' : ''}>Continuar con la entrega</a>
      <a class="btn btn-suave btn-grande" href="#/t/catalogo">Seguir comprando</a>
    </aside>
  </div>`;
};
ACC.ccant = (el) => {
  const x = E.carrito[Number(el.dataset.i)]; if (!x) return;
  const v = variante(prod(x.pid), x.vid);
  x.cant = Math.min(v.stock, x.cant + Number(el.dataset.d));
  if (x.cant <= 0) E.carrito.splice(Number(el.dataset.i), 1);
  guardar(); refrescar();
};
ACC.cquitar = (el) => { E.carrito.splice(Number(el.dataset.i), 1); guardar(); refrescar(); };
ACC.bloqueado = () => aviso('Complete el mínimo al mayor o cambie a precios al detal');

/* ================= Datos de entrega y envío por WhatsApp ================= */
VISTAS['t/datos'] = () => {
  limpiarCarrito();
  if (!E.carrito.length) { setTimeout(() => ir('#/t/carrito')); return ''; }
  if (faltanMayor().length) { setTimeout(() => { ir('#/t/carrito'); aviso('Complete el mínimo al mayor'); }); return ''; }
  const u = E.ultimoCliente || {};
  const op = (nombre, valor, titulo, sub, chk) => `<label class="opcion"><input type="radio" name="${nombre}" value="${valor}" ${chk ? 'checked' : ''} data-c="${nombre}"><span><span class="marca-op"></span><span>${titulo}${sub ? `<small>${sub}</small>` : ''}</span></span></label>`;
  return `
  <a class="volver" href="#/t/carrito">${icono('atras')} Mi pedido</a>
  <div class="vista-cab"><h1 class="t-titulo-pag">Entrega y pago</h1></div>
  <div class="t-doble t-datos">
    <form class="forma-pedido" id="forma-pedido" data-f="pedido" novalidate autocomplete="on">
      <fieldset class="grupo"><legend>Sus datos</legend>
        ${campo('nombre', 'Nombre y apellido', { req: true, valor: u.nombre || '', extra: 'autocomplete="name" maxlength="60"' })}
        <div class="dos">${campo('tel', 'Teléfono', { tipo: 'tel', req: true, valor: u.tel || '', extra: 'autocomplete="tel" inputmode="tel" pattern="[0-9 +()\\-]{10,}" placeholder="0414 000 0000"' })}
        ${campo('ciudad', 'Ciudad', { req: true, valor: u.ciudad || '', extra: 'autocomplete="address-level2" maxlength="40"' })}</div>
      </fieldset>
      <fieldset class="grupo"><legend>Entrega</legend>
        <div class="opciones">${op('entrega', 'agencia', 'Envío por agencia', 'MRW, Zoom o Tealca. El envío se paga al recibir.', true)}${op('entrega', 'retiro', 'Retiro en la tienda', NEG.ciudad ? `En ${esc(NEG.ciudad)}` : 'Se lo tenemos listo')}</div>
        <div id="bloque-agencia" class="t-sec" style="gap:12px">
          <div class="opciones" style="grid-template-columns:repeat(3,1fr)" role="radiogroup" aria-label="Agencia">${AGENCIAS.map((a, i) => `<label class="opcion"><input type="radio" name="agencia" value="${a}" ${i === 0 ? 'checked' : ''}><span style="justify-content:center;font-weight:650">${a}</span></label>`).join('')}</div>
          ${campo('oficina', 'Oficina de la agencia', { req: true, extra: 'maxlength="90" placeholder="Ej.: MRW avenida principal, frente a la plaza"' })}
        </div>
      </fieldset>
      <fieldset class="grupo"><legend>Pago</legend>
        <div class="opciones">${op('metodo', 'pago_movil', 'Pago móvil', 'En bolívares, a la tasa del día', true)}${op('metodo', 'zelle', 'Zelle', 'Le enviamos los datos por WhatsApp')}${op('metodo', 'efectivo', 'Efectivo', 'En dólares o bolívares, al retirar o por depósito')}</div>
        <div id="bloque-ref">${campo('ref', 'Número de referencia del pago móvil', { req: true, extra: 'inputmode="numeric" maxlength="12" placeholder="Últimos 4 a 6 dígitos"', ayuda: 'Si todavía no ha pagado, puede enviarla después por WhatsApp.' })}</div>
      </fieldset>
      <button class="btn btn-wa btn-grande" type="submit">${icono('wa')} Enviar pedido por WhatsApp</button>
    </form>
    <aside>${resumenTotales()}</aside>
  </div>`;
};
CAMBIOS.entrega = (el) => {
  const ag = el.value === 'agencia';
  const b = document.getElementById('bloque-agencia');
  b.classList.toggle('oculto', !ag);
  b.querySelector('[name=oficina]').required = ag;
};
CAMBIOS.metodo = (el) => {
  const pm = el.value === 'pago_movil';
  const b = document.getElementById('bloque-ref');
  b.classList.toggle('oculto', !pm);
  b.querySelector('[name=ref]').required = false; // la referencia puede llegar después
};
VISTAS['t/datos:despues'] = () => { const r = document.querySelector('#bloque-ref [name=ref]'); if (r) r.required = false; };

function textoPedido(pd) {
  const lineas = pd.items.map((it) => { const p = prod(it.pid) || { nombre: 'Producto', variantes: [] }; const v = variante(p, it.vid);
    return `• ${it.cant} × ${p.nombre}${v && nombreVar(p, v) ? ` (${v.n})` : ''}: ${usd(it.precio * it.cant)}`; });
  const t = totalPedido(pd);
  return [
    `*Pedido ${pd.num}* · ${NEG.nombre}`,
    PIE_DEMO,
    `Tipo: ${pd.tipo === 'mayor' ? 'al mayor' : 'al detal'}`,
    '',
    ...lineas,
    '',
    `*Total: ${usd(t)}*${tasa() ? ` (${bs(aBs(t))}, tasa ${fmt(tasa(), 2)})` : ''}`,
    pd.entrega.modo === 'retiro' ? 'Entrega: retiro en la tienda' : `Entrega: envío por ${pd.entrega.agencia}, oficina ${pd.entrega.oficina}`,
    `Nombre: ${pd.nombre}`, `Teléfono: ${pd.tel}`, `Ciudad: ${pd.ciudad}`,
    `Pago: ${METODOS[pd.pago.metodo]}${pd.pago.ref ? `, referencia ${pd.pago.ref}` : ''}`,
  ].join('\n');
}
const totalPedido = (pd) => r2(suma(pd.items, (it) => it.precio * it.cant));

document.addEventListener('submit', (ev) => {
  const f = ev.target.closest('form[data-f]');
  if (!f || !FORMAS[f.dataset.f]) return;
  ev.preventDefault();
  FORMAS[f.dataset.f](f);
});
const FORMAS = {};
FORMAS.pedido = (f) => {
  if (!f.checkValidity()) { f.reportValidity(); return; }
  const d = Object.fromEntries(new FormData(f));
  limpiarCarrito();
  if (!E.carrito.length || faltanMayor().length) { ir('#/t/carrito'); return; }
  const tel = d.tel.trim();
  let cli = E.clientes.find((c) => c.tel.replace(/\D/g, '') === tel.replace(/\D/g, ''));
  if (!cli) { cli = { id: 'c' + uid(), nombre: d.nombre.trim(), tel, ciudad: d.ciudad.trim(), tipo: E.mayor ? 'mayor' : 'detal' }; E.clientes.unshift(cli); }
  else if (E.mayor) cli.tipo = 'mayor';
  const pd = {
    id: 'pd' + uid(), num: 'P-' + E.sig++, fecha: hoy(), hora: ahoraHora(), cliente: cli.id, nombre: d.nombre.trim(), tel, ciudad: d.ciudad.trim(),
    tipo: E.mayor ? 'mayor' : 'detal',
    items: E.carrito.map((x) => ({ pid: x.pid, vid: x.vid, cant: x.cant, precio: precioDe(prod(x.pid)) })),
    entrega: d.entrega === 'retiro' ? { modo: 'retiro' } : { modo: 'agencia', agencia: d.agencia, oficina: d.oficina.trim() },
    pago: { metodo: d.metodo, ref: d.metodo === 'pago_movil' ? String(d.ref || '').trim() : '' },
    estado: 'nuevo', guia: '', historial: [{ estado: 'nuevo', fecha: hoy(), hora: ahoraHora() }], descontado: false, nuevo: true,
  };
  E.pedidos.unshift(pd);
  E.carrito = [];
  E.ultimoCliente = { nombre: pd.nombre, tel: pd.tel, ciudad: pd.ciudad };
  guardar();
  window.open(enlaceWa(textoPedido(pd)), '_blank', 'noopener');
  ir('#/t/listo/' + pd.id);
};

VISTAS['t/listo'] = (id) => {
  const pd = E.pedidos.find((x) => x.id === id);
  if (!pd) return '<p class="vacio">No encontramos ese pedido. <a href="#/t">Volver a la tienda</a></p>';
  return `<div class="listo-tarjeta">
    <span class="listo-ico">${icono('ok')}</span>
    <h1>Pedido listo</h1>
    <span class="num-grande">${esc(pd.num)}</span>
    <p>Se abrió WhatsApp con el pedido completo. Si no lo envió, tóquelo otra vez:</p>
    <a class="btn btn-wa btn-grande" href="${enlaceWa(textoPedido(pd))}" target="_blank" rel="noopener">${icono('wa')} Abrir WhatsApp con el pedido</a>
    <a class="btn btn-suave btn-grande" href="#/p/pedido/${pd.id}">Ver cómo le llega al dueño</a>
    <p class="limite">En esta demostración la tienda y el panel están en el mismo teléfono, por eso el pedido aparece al momento en «Lo que ve usted». En la demostración, WhatsApp se abre sin número fijo para no escribirle a nadie.</p>
    <a class="enlace-txt" href="#/t">Volver a la tienda</a>
  </div>`;
};
