// El viaje es la cadena de documentos. Su estado sale solo de ellos; la agencia lo puede fijar a mano.
export const ESTADOS = ["cotizado", "confirmado", "pagado", "viajo", "anulado"];

export function estadoAuto(docs, hoy) {
  const vivos = docs.filter((d) => d.estado === "activo" && !d.tipo.startsWith("factura"));
  if (!vivos.length) return "anulado";
  const pro = vivos.find((d) => d.tipo === "proforma") || [...vivos].reverse().find((d) => d.tipo === "comprobante");
  let e = "cotizado";
  if (pro && pro.abonado > 0.004) e = pro.saldo > 0.004 ? "confirmado" : "pagado";
  else if (vivos.some((d) => d.tipo === "voucher" || d.tipo === "recibo")) e = "confirmado";
  const fin = vivos.map((d) => d.vuelta || d.ida || "").sort().pop();
  if (e !== "cotizado" && fin && fin < hoy) e = "viajo";
  return e;
}

export function masDias(fecha, n) {
  return new Date(Date.parse(fecha + "T12:00:00Z") + n * 864e5).toISOString().slice(0, 10);
}

/** Lo pendiente del Inicio: saldos por cobrar, cotizaciones por vencer y salidas de los próximos 15 días. */
export function pendientes(filas, marcas, hoy) {
  const viajes = new Map();
  for (const f of filas) {
    const k = f.cadena_id || f.id;
    if (!viajes.has(k)) viajes.set(k, []);
    viajes.get(k).push(f);
  }
  const cobrar = [], vencen = [], salidas = [];
  for (const [k, docs] of viajes) {
    const estado = marcas.get(k) || estadoAuto(docs, hoy);
    if (estado === "anulado") continue;
    const vivos = docs.filter((d) => d.estado === "activo");
    const fila = (d, extra) => ({ id: d.id, cliente: d.cliente_nombre, destino: d.destino, numero: d.numero, ...extra });
    for (const d of vivos) {
      if (d.tipo === "proforma" && d.saldo > 0.004) cobrar.push(fila(d, { saldo: d.saldo, ida: d.ida || "" }));
    }
    const cot = vivos.find((d) => d.tipo === "cotizacion");
    if (cot && estado === "cotizado" && vivos.every((d) => d.tipo === "cotizacion") && cot.validez > 0) {
      const vence = masDias(cot.emision, cot.validez);
      if (vence >= hoy && vence <= masDias(hoy, 3)) vencen.push(fila(cot, { fecha: vence }));
    }
    if (estado === "confirmado" || estado === "pagado") {
      const d = vivos.find((x) => x.tipo === "voucher" && x.ida) || vivos.find((x) => x.ida);
      if (d && d.ida >= hoy && d.ida <= masDias(hoy, 15)) salidas.push(fila(d, { fecha: d.ida }));
    }
  }
  cobrar.sort((a, b) => (a.ida || "9").localeCompare(b.ida || "9"));
  vencen.sort((a, b) => a.fecha.localeCompare(b.fecha));
  salidas.sort((a, b) => a.fecha.localeCompare(b.fecha));
  return { cobrar, vencen, salidas };
}
