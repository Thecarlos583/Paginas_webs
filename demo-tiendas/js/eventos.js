// Eventos (solo con e=1): una competencia de natación de ejemplo, con inscripción en la tienda y control en el panel.
'use strict';

const sinEvento = () => '<p class="vacio">Este negocio no tiene eventos activos.</p>';
const edadTexto = (nac, ev) => { const e = edadEn(nac, ev.fecha); return `${e} ${e === 1 ? 'año' : 'años'}`; };
const rangoCat = (c) => (c.hasta >= 99 ? `${c.desde} años o más` : c.desde <= 0 ? `${c.hasta} años o menos` : `${c.desde} y ${c.hasta} años`);
const cuposLibres = () => Math.max(0, E.evento.cupo - E.inscritos.length);

/* ================= En la tienda ================= */
VISTAS['t/eventos'] = () => {
  const ev = E.evento;
  if (!ev) return sinEvento();
  const d = deTexto(ev.fecha);
  const lleno = !cuposLibres();
  return `
  <section class="ev-portada" aria-labelledby="h-ev">
    <div class="ev-portada-arriba">
      <span class="heroe-etq">Inscripciones abiertas</span>
      <h1 id="h-ev">${esc(ev.nombre)}</h1>
      <p class="ev-sede">${icono('ubicacion')}<span>${esc(ev.sede)}</span></p>
    </div>
    <div class="ev-datos">
      <div><small>Fecha</small><b>${d.getDate()} de ${MESES[d.getMonth()]}</b></div>
      <div><small>Inscripción</small><b>${usd(ev.costo)}</b></div>
      <div><small>Cupos</small><b>${cuposLibres()} de ${ev.cupo}</b></div>
    </div>
  </section>
  <div class="t-doble">
    <form class="forma-pedido" data-f="inscripcion" novalidate autocomplete="off">
      <fieldset class="grupo"><legend>Inscribir a un nadador</legend>
        ${campo('nombre', 'Nombre y apellido del nadador', { req: true, extra: 'maxlength="60"' })}
        ${campo('nac', 'Fecha de nacimiento', { tipo: 'date', req: true, extra: `data-i="nac" max="${hoy()}" min="1940-01-01"` })}
        <p class="cat-calc sin" id="cat-calc" aria-live="polite">${icono('trofeo')}<span>La categoría se calcula sola con la fecha de nacimiento.</span></p>
        <div class="campo"><label for="c-club">Club</label><input id="c-club" name="club" required maxlength="50" list="clubes" placeholder="Ej.: Club Delfines o Independiente"><datalist id="clubes">${[...new Set(E.inscritos.map((i) => i.club))].map((c) => `<option value="${esc(c)}">`).join('')}</datalist></div>
      </fieldset>
      <fieldset class="opciones pruebas"><legend>Pruebas (hasta ${ev.maxPruebas})</legend>
        ${ev.pruebas.map((p) => `<label class="opcion casilla"><input type="checkbox" name="prueba" value="${esc(p)}" data-c="prueba"><span><span class="marca-op"></span>${esc(p)}</span></label>`).join('')}
      </fieldset>
      <fieldset class="grupo"><legend>Pago de la inscripción</legend>
        <div class="opciones">
          <label class="opcion"><input type="radio" name="metodo" value="pago_movil" checked><span><span class="marca-op"></span><span>Pago móvil<small>${tasa() ? bs(aBs(ev.costo)) : usd(ev.costo)} a la tasa del día</small></span></span></label>
          <label class="opcion"><input type="radio" name="metodo" value="zelle"><span><span class="marca-op"></span><span>Zelle<small>${usd(ev.costo)}</small></span></span></label>
        </div>
        ${campo('ref', 'Número de referencia', { req: true, extra: 'inputmode="numeric" maxlength="12" minlength="4" placeholder="Últimos 4 a 6 dígitos"' })}
      </fieldset>
      ${lleno ? '<p class="bloqueo">Ya no quedan cupos para esta competencia.</p>' : ''}
      <button class="btn btn-t btn-grande" type="submit" ${lleno ? 'disabled' : ''}>Inscribir y ver el comprobante</button>
    </form>
    <aside>
      <section class="bloque"><h2>Pruebas</h2><div class="etiquetas">${ev.pruebas.map((p) => `<span>${esc(p)}</span>`).join('')}</div></section>
      <section class="bloque"><h2>Categorías</h2><ul class="lista">${ev.categorias.map((c) => `<li class="fila-lista" style="min-height:44px;padding:8px 0"><span class="fl-txt"><strong>${esc(c.nombre)}</strong></span><span class="texto-suave">${rangoCat(c)}</span></li>`).join('')}</ul>
        <p class="texto-suave">Edad cumplida el día de la competencia.</p></section>
      <section class="bloque"><div class="bloque-cab"><h2>Cupos</h2><b>${E.inscritos.length} de ${ev.cupo}</b></div><span class="cupo-riel"><i style="width:${Math.min(100, (E.inscritos.length / ev.cupo) * 100)}%"></i></span></section>
    </aside>
  </div>
  ${pieTienda()}`;
};
CAMBIOS.nac = (el) => {
  const c = document.getElementById('cat-calc'); if (!c) return;
  const ev = E.evento;
  if (!el.value) { c.className = 'cat-calc sin'; c.innerHTML = `${icono('trofeo')}<span>La categoría se calcula sola con la fecha de nacimiento.</span>`; return; }
  const cat = categoriaDe(el.value, ev);
  c.className = 'cat-calc' + (cat ? '' : ' mal');
  c.innerHTML = cat ? `${icono('trofeo')}<span>Categoría <b>${esc(cat.nombre)}</b> · ${edadTexto(el.value, ev)} el día de la competencia</span>`
    : `${icono('alerta')}<span>No hay categoría para ${edadTexto(el.value, ev)}. Revise la fecha.</span>`;
};
CAMBIOS.prueba = (el) => {
  const f = el.form, max = E.evento.maxPruebas;
  const marcadas = f.querySelectorAll('[name=prueba]:checked').length;
  f.querySelectorAll('[name=prueba]').forEach((x) => { if (!x.checked) x.disabled = marcadas >= max; });
  if (marcadas >= max) aviso(`Máximo ${max} pruebas por nadador`);
};
FORMAS.inscripcion = (f) => {
  const ev = E.evento;
  if (!f.checkValidity()) { f.reportValidity(); return; }
  const fd = new FormData(f);
  const pruebas = fd.getAll('prueba');
  if (!pruebas.length) { aviso('Elija al menos una prueba'); return; }
  if (pruebas.length > ev.maxPruebas) { aviso(`Máximo ${ev.maxPruebas} pruebas`); return; }
  const nac = String(fd.get('nac'));
  if (!categoriaDe(nac, ev)) { aviso('No hay categoría para esa fecha de nacimiento'); f.nac.focus(); return; }
  if (!cuposLibres()) { aviso('Ya no quedan cupos'); return; }
  const ins = {
    id: 'i' + uid(), num: 'I-' + String(E.sigIns++).padStart(3, '0'), nombre: String(fd.get('nombre')).trim(), nac, club: String(fd.get('club')).trim(), pruebas,
    pago: { metodo: String(fd.get('metodo')), ref: String(fd.get('ref')).trim() }, verificado: false, fecha: hoy(), nueva: true,
  };
  E.inscritos.unshift(ins);
  guardar();
  ir('#/t/comprobante/' + ins.id);
};
function textoInscripcion(ins) {
  const ev = E.evento, cat = categoriaDe(ins.nac, ev);
  return [`*Inscripción ${ins.num}* · ${ev.nombre}`, PIE_DEMO, '', `Nadador: ${ins.nombre}`, `Categoría: ${cat ? cat.nombre : 'sin categoría'} (${edadTexto(ins.nac, ev)})`, `Club: ${ins.club}`,
    `Pruebas: ${ins.pruebas.join(', ')}`, `Pago: ${METODOS[ins.pago.metodo]} ${usd(ev.costo)}${tasa() && ins.pago.metodo === 'pago_movil' ? ` (${bs(aBs(ev.costo))})` : ''}, referencia ${ins.pago.ref}`,
    `Fecha: ${fechaLarga(ev.fecha)}, ${ev.hora}`].join('\n');
}
VISTAS['t/comprobante'] = (id) => {
  const ev = E.evento, ins = E.inscritos.find((x) => x.id === id);
  if (!ev || !ins) return '<p class="vacio">No encontramos esa inscripción. <a href="#/t/eventos">Volver</a></p>';
  const cat = categoriaDe(ins.nac, ev);
  return `
  <div class="t-medio">
  <article class="comprobante" aria-labelledby="h-comp">
    <div class="comp-arriba">
      <small>Comprobante de inscripción</small>
      <span class="num-grande" id="h-comp">${esc(ins.num)}</span>
      <b>${esc(ev.nombre)}</b>
      <span class="texto-suave">${mayus(fechaLarga(ev.fecha))}, ${esc(ev.hora)}</span>
    </div>
    <div class="comp-corte" aria-hidden="true"></div>
    <div class="comp-abajo">
      <p class="comp-fila"><span>Nadador</span><b>${esc(ins.nombre)}</b></p>
      <p class="comp-fila"><span>Categoría</span><b>${cat ? esc(cat.nombre) : 'Sin categoría'} · ${edadTexto(ins.nac, ev)}</b></p>
      <p class="comp-fila"><span>Club</span><b>${esc(ins.club)}</b></p>
      <p class="comp-fila"><span>Pruebas</span><b>${ins.pruebas.map(esc).join('<br>')}</b></p>
      <p class="comp-fila"><span>Pago</span><b>${METODOS[ins.pago.metodo]} · ref. ${esc(ins.pago.ref)}</b></p>
      <p class="comp-fila"><span>Monto</span><b>${dineroTxt(ev.costo)}</b></p>
      <p class="comp-fila"><span>Estado</span><b>${ins.verificado ? '<span class="estado e-entregado">Pago verificado</span>' : '<span class="estado e-nuevo">Pago por verificar</span>'}</b></p>
    </div>
  </article>
  <div class="t-sec">
    <a class="btn btn-wa btn-grande" href="${enlaceWa(textoInscripcion(ins))}" target="_blank" rel="noopener">${icono('wa')} Enviar comprobante por WhatsApp</a>
    <a class="btn btn-suave btn-grande" href="#/t/eventos">Inscribir a otro nadador</a>
    <a class="btn btn-suave btn-grande" href="#/p/evento">Ver cómo le llega al organizador</a>
    <p class="limite">En esta demostración la inscripción queda guardada en este teléfono y aparece al momento en «Lo que ve usted».</p>
  </div>
  </div>`;
};

/* ================= En el panel ================= */
function conteo(lista, claveDe) {
  const c = {};
  for (const x of lista) for (const k of [].concat(claveDe(x))) c[k] = (c[k] || 0) + 1;
  return c;
}
const barras = (pares, max) => `<div class="barras-cat">${pares.map(([t, n]) => `<div class="barra-cat"><span>${esc(t)}</span><span class="riel"><i style="transform:scaleX(${max ? n / max : 0})"></i></span><b>${n}</b></div>`).join('')}</div>`;
VISTAS['p/evento'] = () => {
  const ev = E.evento;
  if (!ev) return `${cabVista('Eventos', { atras: '#/p/mas' })}${sinEvento()}`;
  const porCat = conteo(E.inscritos, (i) => (categoriaDe(i.nac, ev) || { nombre: 'Sin categoría' }).nombre);
  const porPrueba = conteo(E.inscritos, (i) => i.pruebas);
  const pendientes = E.inscritos.filter((i) => !i.verificado);
  const catPares = ev.categorias.map((c) => [c.nombre, porCat[c.nombre] || 0]).concat(porCat['Sin categoría'] ? [['Sin categoría', porCat['Sin categoría']]] : []);
  const prPares = ev.pruebas.map((p) => [p, porPrueba[p] || 0]);
  const recaudado = r2(E.inscritos.filter((i) => i.verificado).length * ev.costo);
  return `
  ${cabVista(esc(ev.nombre), { atras: '#/p/mas', extra: `<button class="btn btn-suave btn-chico" type="button" data-a="editarEvento">${icono('editar')} Editar</button>`, sub: `${mayus(fechaLarga(ev.fecha))} · ${esc(ev.sede)}` })}
  <div class="tarjetas">
    <div class="tarjeta destacada"><small>Inscritos</small><b>${E.inscritos.length}</b></div>
    <div class="tarjeta"><small>Cupo restante</small><b>${cuposLibres()}</b></div>
    <div class="tarjeta"><small>Pagos por verificar</small><b>${pendientes.length}</b></div>
    <div class="tarjeta"><small>Recaudado verificado</small>${dinero(recaudado)}</div>
  </div>
  <div class="botones-fila">
    <button class="btn btn-primario" type="button" data-a="csv">${icono('descargar')} Descargar lista</button>
    <a class="btn btn-wa" href="${enlaceWa(textoLista())}" target="_blank" rel="noopener">${icono('wa')} Compartir por WhatsApp</a>
  </div>
  <section class="bloque">
    <div class="bloque-cab"><h2>Pagos por verificar</h2><span class="cuenta" style="background:var(--ambar)">${pendientes.length}</span></div>
    ${pendientes.length ? `<ul class="lista">${pendientes.map((i) => `<li class="fila-lista"><span class="fl-txt"><strong>${esc(i.nombre)}</strong><small>${esc(i.num)} · ${METODOS[i.pago.metodo]} ref. ${esc(i.pago.ref)} · ${hace(i.fecha)}</small></span>
      <button class="btn btn-t btn-chico" type="button" data-a="verificarIns" data-id="${i.id}">Verificar</button></li>`).join('')}</ul>` : '<p class="texto-suave">Todos los pagos están verificados.</p>'}
  </section>
  <section class="bloque"><div class="bloque-cab"><h2>Inscritos por categoría</h2><button class="enlace-txt" type="button" data-a="editarCats">Editar categorías</button></div>${barras(catPares, Math.max(1, ...catPares.map((x) => x[1])))}</section>
  <section class="bloque"><h2>Inscritos por prueba</h2>${barras(prPares, Math.max(1, ...prPares.map((x) => x[1])))}</section>
  <section class="bloque"><h2>Lista por categoría</h2>
    ${ev.categorias.map((c) => { const l = E.inscritos.filter((i) => (categoriaDe(i.nac, ev) || {}).nombre === c.nombre).sort((a, b) => a.nombre.localeCompare(b.nombre));
      return l.length ? `<details><summary style="cursor:pointer;min-height:44px;display:flex;align-items:center;gap:8px;font-weight:650">${esc(c.nombre)} <span class="texto-suave">(${l.length}) · ${rangoCat(c)}</span></summary>
        <ul class="lista">${l.map((i) => `<li class="fila-lista" style="min-height:48px;padding:8px 0"><span class="fl-txt"><strong>${esc(i.nombre)}</strong><small>${esc(i.club)} · ${i.pruebas.map(esc).join(', ')}</small></span>${i.verificado ? '' : '<span class="estado e-nuevo">Por verificar</span>'}</li>`).join('')}</ul></details>` : ''; }).join('')}
  </section>`;
};
ACC.verificarIns = (el) => {
  const i = E.inscritos.find((x) => x.id === el.dataset.id); if (!i) return;
  i.verificado = true; i.nueva = false; guardar(); refrescar(); aviso(`Pago de ${i.nombre} verificado`);
};
function textoLista() {
  const ev = E.evento;
  const partes = [`*${ev.nombre}* · ${NEG.nombre}`, PIE_DEMO, `${mayus(fechaLarga(ev.fecha))}, ${ev.hora}`, `Inscritos: ${E.inscritos.length} de ${ev.cupo}`];
  for (const c of ev.categorias) {
    const l = E.inscritos.filter((i) => (categoriaDe(i.nac, ev) || {}).nombre === c.nombre).sort((a, b) => a.nombre.localeCompare(b.nombre));
    if (!l.length) continue;
    partes.push('', `*${c.nombre}* (${l.length})`, ...l.map((i, k) => `${k + 1}. ${i.nombre}, ${i.club}: ${i.pruebas.join(', ')}`));
  }
  return partes.join('\n');
}
ACC.csv = () => {
  const ev = E.evento;
  const q = (s) => { let t = String(s ?? ''); if (/^[=+\-@\t\r]/.test(t) && !/^-?\d+([.,]\d+)?$/.test(t)) t = "'" + t; return `"${t.replace(/"/g, '""')}"`; }; // evita fórmulas al abrir en Excel
  const filas = [['Número', 'Nadador', 'Nacimiento', 'Edad', 'Categoría', 'Club', 'Pruebas', 'Pago', 'Referencia', 'Verificado']]
    .concat(E.inscritos.slice().sort((a, b) => a.num.localeCompare(b.num)).map((i) => [i.num, i.nombre, i.nac, edadEn(i.nac, ev.fecha), (categoriaDe(i.nac, ev) || { nombre: 'Sin categoría' }).nombre, i.club, i.pruebas.join(' / '), METODOS[i.pago.metodo], i.pago.ref, i.verificado ? 'Sí' : 'No']));
  const txt = '﻿' + filas.map((f) => f.map(q).join(';')).join('\r\n');
  const url = URL.createObjectURL(new Blob([txt], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url; a.download = `inscritos-${slug(ev.nombre)}.csv`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  aviso('Lista descargada');
};
ACC.editarEvento = () => {
  const ev = E.evento;
  abrirHoja('Datos de la competencia', `
    ${campo('nombre', 'Nombre', { valor: ev.nombre, req: true, extra: 'maxlength="70"' })}
    <div class="dos">${campo('fecha', 'Fecha', { tipo: 'date', valor: ev.fecha, req: true })}${campo('hora', 'Hora', { valor: ev.hora, req: true, extra: 'maxlength="20"' })}</div>
    ${campo('sede', 'Sede', { valor: ev.sede, req: true, extra: 'maxlength="90"' })}
    <div class="dos">${campo('costo', 'Inscripción ($)', { valor: fmt(ev.costo, 2), req: true, extra: 'inputmode="decimal"' })}${campo('cupo', 'Cupo total', { tipo: 'number', valor: ev.cupo, req: true, extra: 'min="1"' })}</div>
    <div class="campo"><label for="c-pruebas">Pruebas (separadas por coma)</label><textarea id="c-pruebas" name="pruebas" rows="3" required>${esc(ev.pruebas.join(', '))}</textarea></div>`, {
    enviar: (d) => {
      const pruebas = d.pruebas.split(',').map((x) => x.trim()).filter(Boolean);
      if (!pruebas.length) { aviso('Escriba al menos una prueba'); return false; }
      Object.assign(ev, { nombre: d.nombre.trim(), fecha: d.fecha, hora: d.hora.trim(), sede: d.sede.trim(), costo: r2(leerNumero(d.costo)), cupo: Math.max(1, Math.round(leerNumero(d.cupo))), pruebas });
      guardar(); refrescar(); aviso('Competencia actualizada');
    },
  });
};
ACC.editarCats = () => {
  const cats = E.evento.categorias.concat([{ nombre: '', desde: '', hasta: '' }, { nombre: '', desde: '', hasta: '' }]);
  abrirHoja('Categorías', `<p class="texto-hoja">Por edad cumplida el día de la competencia. Deje el nombre vacío para quitar una.</p>
    <div class="cat-editor"><div class="fila-cat enc"><span>Nombre</span><span>Desde</span><span>Hasta</span></div>
    ${cats.map((c, k) => `<div class="fila-cat"><input name="n${k}" value="${esc(c.nombre)}" maxlength="30" aria-label="Nombre de la categoría ${k + 1}"><input name="d${k}" value="${esc(c.desde)}" inputmode="numeric" aria-label="Edad desde"><input name="h${k}" value="${esc(c.hasta)}" inputmode="numeric" aria-label="Edad hasta"></div>`).join('')}</div>`, {
    boton: 'Guardar categorías',
    enviar: (d) => {
      const nuevas = cats.map((_, k) => ({ nombre: String(d['n' + k] || '').trim(), desde: Math.round(leerNumero(d['d' + k])), hasta: Math.round(leerNumero(d['h' + k])) }))
        .filter((c) => c.nombre).map((c) => ({ ...c, hasta: c.hasta || 99 })).sort((a, b) => a.desde - b.desde);
      if (!nuevas.length) { aviso('Deje al menos una categoría'); return false; }
      if (nuevas.some((c) => c.hasta < c.desde)) { aviso('Revise las edades: «hasta» no puede ser menor que «desde»'); return false; }
      E.evento.categorias = nuevas; guardar(); refrescar(); aviso('Categorías guardadas');
    },
  });
};
