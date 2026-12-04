// El panel: lo que ve el dueño. Pedidos, inventario, clientes y ajustes.
'use strict';

/* ================= Cuentas ================= */
const cliente = (id) => E.clientes.find((c) => c.id === id);
const fechaDe = (pd, estado) => (pd.historial.find((h) => h.estado === estado) || {}).fecha;
const pagado = (pd) => pasoDe(pd.estado) >= 1;
const vendidoEn = (pred) => r2(suma(E.pedidos.filter((pd) => pagado(pd) && pred(fechaDe(pd, 'verificado') || pd.fecha)), totalPedido));
const porAgotarse = () => E.productos.filter((p) => stockTotal(p) < p.minimo).sort((a, b) => stockTotal(a) - stockTotal(b));
const ordenPedidos = (a, b) => (b.fecha + (b.hora || '')).localeCompare(a.fecha + (a.hora || ''));
const pill = (pd) => `<span class="estado e-${pd.estado}">${esc(nombreEstado(pd.estado, pd))}</span>`;
const tipoTag = (pd) => `<span class="tipo ${pd.tipo === 'mayor' ? 'mayor' : ''}">${pd.tipo === 'mayor' ? 'Mayor' : 'Detal'}</span>`;
const unidades = (pd) => suma(pd.items, (it) => it.cant);
const cabVista = (titulo, { atras = '', extra = '', sub = '' } = {}) =>
  `<div class="vista-cab">${atras ? `<a class="atras" href="${atras}">${icono('atras')} Volver</a>` : ''}<h1>${titulo}</h1>${extra}${sub ? `<p class="sub">${sub}</p>` : ''}</div>`;

const tarjetaPedido = (pd) => `<a class="pedido-tarjeta" href="#/p/pedido/${pd.id}">
  <div class="pt-cab"><strong>${esc(pd.num)} ${tipoTag(pd)}</strong>${pill(pd)}</div>
  <div class="pt-medio"><span class="quien"><b>${esc(pd.nombre)}</b><small>${esc(pd.ciudad)} · ${unidades(pd)} ${unidades(pd) === 1 ? 'artículo' : 'artículos'} · ${hace(pd.fecha)}${pd.hora ? ', ' + pd.hora : ''}</small></span>${dinero(totalPedido(pd))}</div>
</a>`;

/* ================= Inicio ================= */
VISTAS['p/inicio'] = () => {
  const nuevos = E.pedidos.filter((p) => p.estado === 'nuevo').sort(ordenPedidos);
  const despachar = E.pedidos.filter((p) => ['verificado', 'empacado'].includes(p.estado));
  const mes = mesDe(hoy());
  const bajos = porAgotarse();
  const ev = E.evento;
  return `
  ${cabVista(mayus(fechaLarga(hoy())), { sub: 'Así va su tienda hoy.' })}
  <div class="tarjetas">
    <a class="tarjeta destacada" href="#/p/pedidos" data-a="filtro-ir" data-v="nuevo"><small>Pedidos nuevos</small><b>${nuevos.length}</b></a>
    <a class="tarjeta" href="#/p/pedidos" data-a="filtro-ir" data-v="despachar"><small>Por despachar</small><b>${despachar.length}</b></a>
    <div class="tarjeta"><small>Vendido hoy</small>${dinero(vendidoEn((f) => f === hoy()))}</div>
    <div class="tarjeta"><small>Vendido en ${MESES[Number(mes.slice(5)) - 1]}</small>${dinero(vendidoEn((f) => mesDe(f) === mes))}</div>
  </div>
  <section class="bloque">
    <div class="bloque-cab"><h2>Pedidos nuevos</h2><a href="#/p/pedidos" data-a="filtro-ir" data-v="nuevo">Ver todos</a></div>
    ${nuevos.length ? `<div class="t-sec" style="gap:10px">${nuevos.slice(0, 3).map(tarjetaPedido).join('')}</div>` : '<p class="texto-suave">No hay pedidos nuevos. Cuando un cliente envíe uno desde la tienda, aparece aquí.</p>'}
  </section>
  ${ev ? `<section class="bloque">
    <div class="bloque-cab"><h2>${esc(ev.nombre)}</h2><a href="#/p/evento">Ver inscritos</a></div>
    <div class="tarjetas tres" style="grid-template-columns:repeat(3,1fr)">
      <div class="tarjeta"><small>Inscritos</small><b>${E.inscritos.length}</b></div>
      <div class="tarjeta"><small>Por verificar</small><b>${E.inscritos.filter((i) => !i.verificado).length}</b></div>
      <div class="tarjeta"><small>Cupos</small><b>${Math.max(0, ev.cupo - E.inscritos.length)}</b></div>
    </div>
    <p class="texto-suave">${mayus(fechaLarga(ev.fecha))} · faltan ${diasEntre(hoy(), ev.fecha)} días</p>
  </section>` : ''}
  <section class="bloque">
    <div class="bloque-cab"><h2>Por agotarse</h2><a href="#/p/inventario" data-a="inv-ir" data-v="bajo">Inventario</a></div>
    ${bajos.length ? `<ul class="lista">${bajos.map((p) => `<li><a class="fila-lista" href="#/p/inventario" data-a="inv-ir" data-v="bajo"><span class="mini" style="width:40px;height:40px;border-radius:10px;background:var(--t-suave);color:var(--t);padding:6px;flex:none">${ilus(p.ilus)}</span>
      <span class="fl-txt"><strong>${esc(p.nombre)}</strong><small>Mínimo ${p.minimo} unidades</small></span><span class="fl-der">${stockTotal(p) ? `<b>${stockTotal(p)}</b>` : '<span class="marca-min">Agotado</span>'}</span></a></li>`).join('')}</ul>` : '<p class="texto-suave">Todo está por encima del mínimo.</p>'}
  </section>`;
};
ACC['filtro-ir'] = (el) => { ui.fEstado = el.dataset.v; ui.fTipo = ''; ir('#/p/pedidos'); };
ACC['inv-ir'] = (el) => { ui.invFiltro = el.dataset.v; ir('#/p/inventario'); };

/* ================= Pedidos ================= */
VISTAS['p/pedidos'] = () => {
  const coincide = (pd) => (!ui.fEstado || (ui.fEstado === 'despachar' ? ['verificado', 'empacado'].includes(pd.estado) : pd.estado === ui.fEstado)) && (!ui.fTipo || pd.tipo === ui.fTipo);
  const lista = E.pedidos.filter(coincide).sort(ordenPedidos);
  const cuenta = (k) => E.pedidos.filter((pd) => pd.estado === k && (!ui.fTipo || pd.tipo === ui.fTipo)).length;
  const chipE = (v, t, n) => `<button type="button" class="chip" data-a="fEstado" data-v="${v}" aria-pressed="${ui.fEstado === v}">${t}${n != null ? ` <span class="cuenta">${n}</span>` : ''}</button>`;
  const chipT = (v, t) => `<button type="button" class="chip" data-a="fTipo" data-v="${v}" aria-pressed="${ui.fTipo === v}">${t}</button>`;
  return `
  ${cabVista('Pedidos', { sub: 'Del más nuevo al más viejo. Toque uno para avanzarlo.' })}
  <div class="filtros" role="group" aria-label="Filtrar por estado">${chipE('', 'Todos')}${ui.fEstado === 'despachar' ? chipE('despachar', 'Por despachar') : ''}${ESTADOS.map(([k, t]) => chipE(k, t, cuenta(k))).join('')}</div>
  <div class="filtros" role="group" aria-label="Filtrar por tipo">${chipT('', 'Detal y mayor')}${chipT('detal', 'Solo detal')}${chipT('mayor', 'Solo mayor')}</div>
  ${lista.length ? `<div class="t-sec" style="gap:10px">${lista.map(tarjetaPedido).join('')}</div>` : '<p class="vacio">No hay pedidos con ese filtro.</p>'}`;
};
ACC.fEstado = (el) => { ui.fEstado = el.dataset.v; refrescar(); };
ACC.fTipo = (el) => { ui.fTipo = el.dataset.v; refrescar(); };

function textoEstado(pd) {
  const n = pd.nombre.split(' ')[0];
  const t = dineroTxt(totalPedido(pd));
  const retiro = pd.entrega.modo === 'retiro';
  const m = {
    nuevo: `Hola, ${n}. Recibimos su pedido ${pd.num} en ${NEG.nombre}. Total: ${t}. ${pd.pago.metodo === 'pago_movil' && !pd.pago.ref ? 'Cuando haga el pago móvil, envíenos la referencia por aquí.' : 'En cuanto verifiquemos el pago se lo confirmamos.'} ¡Gracias por su compra!`,
    verificado: `Hola, ${n}. Su pago del pedido ${pd.num} ya está verificado. Ya estamos preparando su pedido.`,
    empacado: retiro ? `Hola, ${n}. Su pedido ${pd.num} ya está empacado. Muy pronto se lo tenemos listo para retirar.` : `Hola, ${n}. Su pedido ${pd.num} ya está empacado y sale por ${pd.entrega.agencia} en el próximo despacho.`,
    enviado: retiro ? `Hola, ${n}. Su pedido ${pd.num} ya está listo para retirar en la tienda. ¡Lo esperamos!` : `Hola, ${n}. Su pedido ${pd.num} salió por ${pd.entrega.agencia} hacia la oficina ${pd.entrega.oficina}. Número de guía: ${pd.guia}. Con ese número puede rastrearlo en la página de ${pd.entrega.agencia}.`,
    entregado: `Hola, ${n}. Nos confirman que ya tiene su pedido ${pd.num}. ¡Gracias por comprarnos! Cuando necesite algo más, aquí estamos.`,
  };
  return `${m[pd.estado]}\n\n${PIE_DEMO}`;
}

const botonWa = (pd) => ({
  nuevo: 'Confirmarle que lo recibimos', verificado: 'Avisarle que el pago está listo', empacado: 'Avisarle que ya está empacado',
  enviado: pd.entrega.modo === 'retiro' ? 'Avisarle que puede retirarlo' : 'Enviarle la guía', entregado: 'Darle las gracias',
}[pd.estado]);
VISTAS['p/pedido'] = (id) => {
  const pd = E.pedidos.find((x) => x.id === id);
  if (!pd) return `${cabVista('Pedido', { atras: '#/p/pedidos' })}<p class="vacio">Ese pedido no existe.</p>`;
  if (pd.nuevo) { pd.nuevo = false; guardar(); }
  const paso = pasoDe(pd.estado);
  const sig = ESTADOS[paso + 1];
  const t = totalPedido(pd);
  const etqSig = sig ? (sig[0] === 'verificado' ? 'Verificar pago' : sig[0] === 'enviado' && pd.entrega.modo === 'retiro' ? 'Marcar listo para retirar' : `Pasar a ${sig[1].toLowerCase()}`) : '';
  return `
  ${cabVista(`${esc(pd.num)} ${tipoTag(pd)}`, { atras: '#/p/pedidos', extra: pill(pd), sub: `${mayus(fechaLarga(pd.fecha))}${pd.hora ? ', ' + pd.hora : ''}` })}
  <section class="bloque">
    <ol class="linea-estados" aria-label="Estado del pedido">${ESTADOS.map(([k], i) => `<li class="${i < paso ? 'hecho' : i === paso ? (paso === 4 ? 'hecho' : 'actual') : ''}"><span class="punto">${i < paso || (i === paso && paso === 4) ? icono('ok') : ''}</span>${esc(nombreEstado(k, pd))}</li>`).join('')}</ol>
    ${sig ? `<button class="btn btn-t btn-grande" type="button" data-a="avanzar" data-id="${pd.id}">${etqSig}</button>
      ${sig[0] === 'verificado' ? '<p class="texto-suave">Al verificar el pago, el inventario se descuenta solo.</p>' : ''}` : '<p class="texto-suave">Pedido completado.</p>'}
    <a class="btn btn-wa btn-grande" href="${enlaceWa(textoEstado(pd))}" target="_blank" rel="noopener">${icono('wa')} ${botonWa(pd)}</a>
  </section>
  <section class="bloque">
    <h2>Productos</h2>
    <ul class="items">${pd.items.map((it) => { const p = prod(it.pid) || { nombre: 'Producto', ilus: '', variantes: [] }; const v = variante(p, it.vid);
      return `<li><span class="mini">${ilus(p.ilus)}</span><span><b>${it.cant} × ${esc(p.nombre)}</b><small>${v && nombreVar(p, v) ? esc(nombreVar(p, v)) + ' · ' : ''}${usd(it.precio)} c/u</small></span><b>${usd(it.precio * it.cant)}</b></li>`; }).join('')}</ul>
    <div class="totales" style="padding:12px 0 0;border:0"><div class="fila total"><b>Total</b><span><b>${usd(t)}</b>${tasa() ? `<span class="bs">${bs(aBs(t))}</span>` : ''}</span></div></div>
  </section>
  <section class="bloque">
    <h2>Cliente y entrega</h2>
    <p class="dato"><span>Cliente</span><a href="#/p/cliente/${pd.cliente}"><b>${esc(pd.nombre)}</b></a></p>
    <p class="dato"><span>Teléfono</span><b>${esc(pd.tel)}</b></p>
    <p class="dato"><span>Ciudad</span><b>${esc(pd.ciudad)}</b></p>
    <p class="dato"><span>Entrega</span><b>${pd.entrega.modo === 'retiro' ? 'Retiro en la tienda' : `${esc(pd.entrega.agencia)}, ${esc(pd.entrega.oficina)}`}</b></p>
    ${pd.guia ? `<p class="dato"><span>Guía</span><b class="guia">${esc(pd.guia)}</b></p>` : ''}
    <p class="dato"><span>Pago</span><b>${METODOS[pd.pago.metodo]}${pd.pago.ref ? `, ref. ${esc(pd.pago.ref)}` : pd.pago.metodo === 'pago_movil' ? ', referencia por llegar' : ''}</b></p>
  </section>
  <section class="bloque">
    <h2>Historial</h2>
    <ul class="lista">${pd.historial.map((h) => `<li class="fila-lista" style="min-height:44px;padding:8px 0"><span class="fl-txt"><strong>${esc(nombreEstado(h.estado, pd))}</strong></span><span class="texto-suave">${fechaCorta(h.fecha)}${h.hora ? ', ' + h.hora : ''}</span></li>`).join('')}</ul>
  </section>`;
};
function descontar(pd) {
  if (pd.descontado) return [];
  const faltas = [];
  for (const it of pd.items) {
    const p = prod(it.pid), v = variante(p, it.vid);
    if (!v) continue;
    if (v.stock < it.cant) faltas.push(`${p.nombre} (${v.n})`);
    v.stock = Math.max(0, v.stock - it.cant);
    E.movs.unshift({ id: uid(), fecha: hoy(), pid: p.id, vid: v.id, cant: -it.cant, tipo: 'venta', nota: `Pedido ${pd.num}` });
  }
  pd.descontado = true;
  return faltas;
}
function pasarA(pd, estado, guia) {
  pd.estado = estado;
  if (guia) pd.guia = guia;
  pd.historial.push({ estado, fecha: hoy(), hora: ahoraHora() });
  let msg = `${pd.num}: ${nombreEstado(estado, pd).toLowerCase()}`;
  if (estado === 'verificado') { const f = descontar(pd); msg = f.length ? `Pago verificado. Ojo: no alcanzaba ${f.join(', ')}` : 'Pago verificado. Inventario descontado'; }
  guardar(); refrescar(); aviso(msg);
}
ACC.avanzar = (el) => {
  const pd = E.pedidos.find((x) => x.id === el.dataset.id); if (!pd) return;
  const sig = ESTADOS[pasoDe(pd.estado) + 1]; if (!sig) return;
  if (sig[0] === 'enviado' && pd.entrega.modo === 'agencia') {
    abrirHoja(`Enviar por ${pd.entrega.agencia}`, `<p class="texto-hoja">Escriba el número de guía que le dio ${esc(pd.entrega.agencia)}. Va en el mensaje al cliente para que rastree su paquete.</p>
      ${campo('guia', 'Número de guía', { req: true, extra: 'inputmode="numeric" autocomplete="off" maxlength="24" minlength="4"' })}`, {
      boton: 'Marcar como enviado',
      enviar: (d) => { const g = String(d.guia || '').trim(); if (g.length < 4) { aviso('Escriba el número de guía'); return false; } pasarA(pd, 'enviado', g); },
      alAbrir: (fm) => setTimeout(() => fm.guia.focus(), 50),
    });
    return;
  }
  pasarA(pd, sig[0]);
};

/* ================= Inventario ================= */
VISTAS['p/inventario'] = () => {
  const bajos = porAgotarse();
  const agot = E.productos.filter(agotado);
  const lista = ui.invFiltro === 'bajo' ? bajos : ui.invFiltro === 'agotado' ? agot : E.productos;
  const chip = (v, t, n) => `<button type="button" class="chip" data-a="invF" data-v="${v}" aria-pressed="${ui.invFiltro === v}">${t}${n != null ? ` <span class="cuenta">${n}</span>` : ''}</button>`;
  const total = suma(E.productos, stockTotal);
  return `
  ${cabVista('Inventario', { extra: `<button class="btn btn-t btn-chico" type="button" data-a="entrada">${icono('mas1')} Entrada de mercancía</button>`, sub: `${num(total)} unidades en ${E.productos.length} productos. Los pedidos verificados se descuentan solos.` })}
  <div class="filtros" role="group" aria-label="Filtrar inventario">${chip('', 'Todos')}${chip('bajo', 'Bajo el mínimo', bajos.length)}${chip('agotado', 'Agotados', agot.length)}</div>
  <section class="bloque">
    ${lista.length ? `<ul class="lista">${lista.map((p) => { const st = stockTotal(p); return `<li class="inv-prod">
      <div class="inv-cab"><span class="mini">${ilus(p.ilus)}</span><span class="fl-txt"><strong>${esc(p.nombre)}</strong><small>${st} en existencia · mínimo ${p.minimo}</small></span>${st < p.minimo ? `<span class="marca-min">${st ? 'Bajo el mínimo' : 'Agotado'}</span>` : ''}</div>
      <div class="inv-vars">${p.variantes.map((v) => `<span class="inv-var ${v.stock === 0 ? 'cero' : v.stock <= 3 ? 'poco' : ''}">${esc(v.n)} <b>${v.stock}</b></span>`).join('')}</div></li>`; }).join('')}</ul>` : '<p class="texto-suave">Nada por aquí.</p>'}
  </section>
  <section class="bloque">
    <h2>Historial de movimientos</h2>
    <ul class="lista">${E.movs.slice(0, 15).map((m) => { const p = prod(m.pid) || { nombre: 'Producto', variantes: [] }; const v = variante(p, m.vid);
      return `<li class="fila-lista"><span class="fl-txt"><strong>${esc(p.nombre)}${v && p.variantes.length > 1 ? ` · ${esc(v.n)}` : ''}</strong><small>${esc(m.nota)} · ${fechaCorta(m.fecha)}</small></span><span class="mov-cant ${m.cant > 0 ? 'mas' : 'menos'}">${m.cant > 0 ? '+' : ''}${m.cant}</span></li>`; }).join('')}</ul>
  </section>`;
};
ACC.invF = (el) => { ui.invFiltro = el.dataset.v; refrescar(); };
const opcionesVar = (p) => p.variantes.map((v) => [v.id, `${p.tipoVar ? p.tipoVar + ' ' : ''}${v.n} (hay ${v.stock})`]);
ACC.entrada = () => {
  const p0 = porAgotarse()[0] || E.productos[0];
  abrirHoja('Entrada de mercancía', `
    <div class="campo"><label for="c-pid">Producto</label><select id="c-pid" name="pid" data-c="entrada-prod">${E.productos.map((p) => `<option value="${p.id}" ${p.id === p0.id ? 'selected' : ''}>${esc(p.nombre)}</option>`).join('')}</select></div>
    <div id="entrada-var">${selector('vid', 'Talla, color o variante', opcionesVar(p0))}</div>
    ${campo('cant', 'Cantidad que llegó', { tipo: 'number', req: true, extra: 'min="1" max="9999" inputmode="numeric"' })}
    ${campo('nota', 'Nota (opcional)', { valor: 'Llegó mercancía del proveedor', extra: 'maxlength="80"' })}`, {
    boton: 'Sumar al inventario',
    enviar: (d) => {
      const p = prod(d.pid), v = variante(p, d.vid), n = Math.round(leerNumero(d.cant));
      if (!v || !(n > 0)) { aviso('Escriba la cantidad'); return false; }
      v.stock += n;
      E.movs.unshift({ id: uid(), fecha: hoy(), pid: p.id, vid: v.id, cant: n, tipo: 'entrada', nota: String(d.nota || '').trim() || 'Entrada de mercancía' });
      guardar(); refrescar(); aviso(`+${n} ${p.nombre}${p.variantes.length > 1 ? ` (${v.n})` : ''}`);
    },
  });
};
CAMBIOS['entrada-prod'] = (el) => { document.getElementById('entrada-var').innerHTML = selector('vid', 'Talla, color o variante', opcionesVar(prod(el.value))); };

/* ================= Clientes ================= */
const pedidosDe = (cid) => E.pedidos.filter((pd) => pd.cliente === cid).sort(ordenPedidos);
const compradoPor = (cid) => r2(suma(pedidosDe(cid).filter(pagado), totalPedido));
VISTAS['p/clientes'] = () => {
  const lista = E.clientes.filter((c) => c.tipo === ui.cliTipo).sort((a, b) => compradoPor(b.id) - compradoPor(a.id));
  const n = (t) => E.clientes.filter((c) => c.tipo === t).length;
  return `
  ${cabVista('Clientes', { sub: 'Ordenados por lo que han comprado.' })}
  <div class="filtros" role="group" aria-label="Tipo de cliente">
    <button type="button" class="chip" data-a="cliT" data-v="detal" aria-pressed="${ui.cliTipo === 'detal'}">Detal <span class="cuenta">${n('detal')}</span></button>
    <button type="button" class="chip" data-a="cliT" data-v="mayor" aria-pressed="${ui.cliTipo === 'mayor'}">Mayoristas <span class="cuenta">${n('mayor')}</span></button>
  </div>
  <section class="bloque">${lista.length ? `<ul class="lista">${lista.map((c) => { const ps = pedidosDe(c.id); return `<li><a class="fila-lista" href="#/p/cliente/${c.id}"><span class="mono" style="width:40px;height:40px;font-size:.9rem" aria-hidden="true">${esc(iniciales(c.nombre))}</span>
    <span class="fl-txt"><strong>${esc(c.nombre)}</strong><small>${esc(c.ciudad)} · ${ps.length} ${ps.length === 1 ? 'pedido' : 'pedidos'}</small></span><span class="fl-der">${dinero(compradoPor(c.id))}</span></a></li>`; }).join('')}</ul>` : '<p class="texto-suave">Todavía no hay clientes aquí.</p>'}</section>`;
};
ACC.cliT = (el) => { ui.cliTipo = el.dataset.v; refrescar(); };
function textoPreciosMayor() {
  return [`*Precios al mayor · ${NEG.nombre}*`, PIE_DEMO, '', ...E.productos.filter((p) => !agotado(p)).map((p) => `• ${p.nombre}: ${usd(p.mayor)} c/u, desde ${p.minMayor} u.`), '', 'Puede combinar tallas y colores para llegar al mínimo. Envíos por MRW, Zoom o Tealca.'].join('\n');
}
VISTAS['p/cliente'] = (id) => {
  const c = cliente(id);
  if (!c) return `${cabVista('Cliente', { atras: '#/p/clientes' })}<p class="vacio">Ese cliente no existe.</p>`;
  const ps = pedidosDe(c.id);
  const saludo = `Hola, ${c.nombre.split(' ')[0]}. Le escribimos de ${NEG.nombre}.\n\n${PIE_DEMO}`;
  return `
  ${cabVista(esc(c.nombre), { atras: '#/p/clientes', extra: `<span class="tipo ${c.tipo === 'mayor' ? 'mayor' : ''}">${c.tipo === 'mayor' ? 'Mayorista' : 'Detal'}</span>`, sub: `${esc(c.ciudad)} · ${esc(c.tel)}` })}
  <div class="tarjetas tres" style="grid-template-columns:1fr 1fr">
    <div class="tarjeta"><small>Ha comprado</small>${dinero(compradoPor(c.id))}</div>
    <div class="tarjeta"><small>Pedidos</small><b>${ps.length}</b></div>
  </div>
  <div class="botones-fila">
    <a class="btn btn-wa" href="${enlaceWa(saludo)}" target="_blank" rel="noopener">${icono('wa')} Escribirle</a>
    ${c.tipo === 'mayor' ? `<a class="btn btn-suave" href="${enlaceWa(textoPreciosMayor())}" target="_blank" rel="noopener">Enviarle precios al mayor</a>` : ''}
  </div>
  <section class="bloque"><h2>Sus pedidos</h2>${ps.length ? `<div class="t-sec" style="gap:10px">${ps.map(tarjetaPedido).join('')}</div>` : '<p class="texto-suave">Sin pedidos todavía.</p>'}</section>`;
};

/* ================= Más: productos, eventos y ajustes ================= */
VISTAS['p/mas'] = () => {
  const fila = (h, ic, t, s) => `<li><a class="fila-lista" href="${h}">${icono(ic)}<span class="fl-txt"><strong>${t}</strong><small>${s}</small></span>${icono('sig')}</a></li>`;
  return `
  ${cabVista('Más')}
  <section class="bloque"><ul class="lista">
    ${fila('#/p/productos', 'caja', 'Productos y precios', 'Precio al detal, al mayor y mínimos')}
    ${E.evento ? fila('#/p/evento', 'trofeo', 'Eventos', `${esc(E.evento.nombre)} · ${E.inscritos.length} inscritos`) : ''}
    ${fila('#/p/ajustes', 'tasa', 'Ajustes', 'Tasa del día y datos de ejemplo')}
    ${fila('#/t', 'tienda', 'Ver la tienda', 'Lo que ven sus clientes')}
  </ul></section>`;
};
VISTAS['p/productos'] = () => `
  ${cabVista('Productos y precios', { atras: '#/p/mas', sub: 'Toque un producto para cambiar sus precios. La tienda se actualiza al momento.' })}
  <section class="bloque"><ul class="lista">${E.productos.map((p) => `<li><button type="button" class="fila-lista" style="width:100%;background:none;border:0;text-align:left;cursor:pointer" data-a="editarProd" data-id="${p.id}">
    <span class="mini" style="width:40px;height:40px;border-radius:10px;background:var(--t-suave);color:var(--t);padding:6px;flex:none">${ilus(p.ilus)}</span>
    <span class="fl-txt"><strong>${esc(p.nombre)}</strong><small>${esc(p.cat)}${p.destacado ? ' · destacado' : ''}</small></span>
    <span class="fl-der"><b>${usd(p.precio)}</b><small class="texto-suave">mayor ${usd(p.mayor)} · ${p.minMayor} u.</small></span></button></li>`).join('')}</ul></section>`;
ACC.editarProd = (el) => {
  const p = prod(el.dataset.id);
  abrirHoja(p.nombre, `
    ${campo('nombre', 'Nombre', { valor: p.nombre, req: true, extra: 'maxlength="60"' })}
    <div class="dos">${campo('precio', 'Precio al detal ($)', { valor: fmt(p.precio, 2), req: true, extra: 'inputmode="decimal"' })}${campo('mayor', 'Precio al mayor ($)', { valor: fmt(p.mayor, 2), req: true, extra: 'inputmode="decimal"' })}</div>
    <div class="dos">${campo('minMayor', 'Mínimo al mayor (u.)', { tipo: 'number', valor: p.minMayor, req: true, extra: 'min="1" inputmode="numeric"' })}${campo('minimo', 'Avisar bajo (u.)', { tipo: 'number', valor: p.minimo, req: true, extra: 'min="0" inputmode="numeric"' })}</div>
    <label class="opcion casilla"><input type="checkbox" name="destacado" ${p.destacado ? 'checked' : ''}><span><span class="marca-op"></span>Mostrar en Destacados</span></label>`, {
    enviar: (d) => {
      const pr = leerNumero(d.precio), my = leerNumero(d.mayor);
      if (!(pr > 0) || !(my > 0)) { aviso('Revise los precios'); return false; }
      Object.assign(p, { nombre: d.nombre.trim(), precio: r2(pr), mayor: r2(my), minMayor: Math.max(1, Math.round(leerNumero(d.minMayor))), minimo: Math.max(0, Math.round(leerNumero(d.minimo))), destacado: !!d.destacado });
      guardar(); refrescar(); aviso('Producto actualizado');
    },
  });
};
VISTAS['p/ajustes'] = () => `
  ${cabVista('Ajustes', { atras: '#/p/mas' })}
  <section class="bloque">
    <h2>Tasa del día</h2>
    <p class="texto-suave">${tasa() ? `Bs ${fmt(tasa(), 2)} por dólar, ${TASA.fuente === 'bcv' ? 'del BCV' : 'escrita a mano'} (${fechaCorta(TASA.fecha)}).` : 'Sin tasa todavía.'} Con internet se actualiza sola; sin internet usa la última.</p>
    <button class="btn btn-suave" type="button" data-a="tasa">Cambiar la tasa</button>
  </section>
  <section class="bloque">
    <h2>Datos de ejemplo</h2>
    <p class="texto-suave">Todo lo que ve son datos de ejemplo guardados en este teléfono. Si probó cosas y quiere empezar de nuevo, restablézcalos.</p>
    <button class="btn btn-suave" type="button" data-a="restablecer">Restablecer datos de ejemplo</button>
  </section>
  <section class="bloque">
    <h2>Sobre esta demostración</h2>
    <p class="texto-suave">Los datos viven en el teléfono donde se abre. Aquí la tienda y el panel se comunican porque están en el mismo teléfono. La versión para su negocio se adapta a sus productos, precios y forma de trabajar.</p>
  </section>`;
ACC.restablecer = async () => {
  if (!(await confirmar('Restablecer datos de ejemplo', 'Se borran los pedidos, clientes y cambios que hizo, y vuelven los datos de ejemplo.', 'Restablecer'))) return;
  await restablecer(); ui.fEstado = ''; ui.fTipo = ''; ui.invFiltro = ''; refrescar(); aviso('Datos de ejemplo restablecidos');
};
