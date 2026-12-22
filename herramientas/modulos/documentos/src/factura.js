// Las dos facturas internas (servicios del proveedor y fee de la agencia), con los campos y el orden del formato
// de la agencia. Montos en bolívares: precio en dólares por la tasa BCV.
import { cent, fechaValida, hoyVE, limpiar, numero } from "./util.js";

export const FACTURAS = ["factura_servicio", "factura_fee"];

export function facturaLimpia(e, cliente) {
  const f = e.factura || {};
  const tasa = numero(f.tasa, 0.0001, 100000000);
  if (tasa === null) throw new Error("Escriba la tasa BCV.");
  const renglones = (Array.isArray(f.renglones) ? f.renglones : []).slice(0, 60).map((r) => ({
    codigo: limpiar(r && r.codigo, 10),
    descripcion: limpiar(r && r.descripcion, 160),
    alicuota: numero(r && r.alicuota, 0, 100) ?? 0,
    cantidad: numero(r && r.cantidad, 0, 999) ?? 1,
    precio_usd: cent(numero(r && r.precio_usd, 0, 1000000) ?? 0),
  })).filter((r) => r.precio_usd > 0);
  if (!renglones.length) throw new Error("Escriba el precio de al menos un renglón.");
  for (const r of renglones) if (!r.descripcion) throw new Error("Hay un renglón con precio pero sin concepto.");

  let subtotal = 0, exento = 0;
  const base = new Map();
  for (const r of renglones) {
    r.precio = cent(r.precio_usd * tasa);
    r.monto = cent(r.cantidad * r.precio);
    subtotal = cent(subtotal + r.monto);
    if (r.alicuota > 0) base.set(r.alicuota, cent((base.get(r.alicuota) || 0) + r.monto));
    else exento = cent(exento + r.monto);
  }
  const iva = [...base].map(([alicuota, b]) => ({ alicuota, base: b, monto: cent((b * alicuota) / 100) }));
  const total = cent(iva.reduce((s, i) => s + i.monto, subtotal));

  const datos = {
    cliente,
    viaje: { destino: limpiar(e.viaje && e.viaje.destino, 120), hotel: "" },
    factura: {
      tasa, tasa_fecha: fechaValida(f.tasa_fecha) || hoyVE(), condicion: limpiar(f.condicion, 40), forma_pago: limpiar(f.forma_pago, 60),
      renglones, pasajeros: limpiar(f.pasajeros, 900, true), ruta: limpiar(f.ruta, 120), itinerario: limpiar(f.itinerario, 600, true),
      proveedor: limpiar(f.proveedor, 120), proveedor_rif: limpiar(f.proveedor_rif, 30), ...relacionDe(f),
      subtotal, exento, iva, total,
    },
  };
  return { datos, total, abonado: 0, saldo: 0 };
}

// Factura relacionada (48ze): «paga» (la de siempre) o «anula», a propósito. Sin tipo (facturas viejas) se imprime «FACT Nº …» como antes.
export function fraseRelacion(refs, rel) {
  const r = String(refs || "").trim();
  if (!r || (rel !== "paga" && rel !== "anula")) return "";
  const lista = r.split(/\s*(?:,|;| y )\s*/).filter(Boolean);
  const varias = lista.length > 1 || /^\d+\s*-\s*\d+$/.test(r);
  const numeros = lista.length > 1 ? lista.slice(0, -1).join(", ") + " y " + lista[lista.length - 1] : lista[0];
  return `${rel === "anula" ? "Anula" : "Esta factura paga"} ${varias ? "las facturas" : "la factura"} N.º ${numeros}`;
}
function relacionDe(f) {
  const fact_ref = limpiar(f.fact_ref, 160);
  const fact_rel = f.fact_rel === "paga" || f.fact_rel === "anula" ? f.fact_rel : "";
  const fact_frase = limpiar(f.fact_frase, 200), fact_obs = limpiar(f.fact_obs, 200);
  const frase = fact_ref ? fact_frase || fraseRelacion(fact_ref, fact_rel) : "";
  // fact_texto: lo que se imprime en el renglón del primer cargo. Vacío y con fact_ref: forma vieja.
  const fact_texto = [frase, fact_obs].filter(Boolean).join(". ");
  return { fact_ref, fact_rel, fact_frase, fact_obs, fact_texto };
}

/** Ticket electrónico de un pasajero: el que se escribió en sus vuelos (o el viejo de la ficha del pasajero). */
export function ticketsDe(vuelos, p, aerolinea) {
  const c = (x) => String(x || "").toLowerCase().trim();
  const dellos = (vuelos || []).filter((x) => (!aerolinea || c(x.aerolinea) === c(aerolinea)) && x.tickets && x.tickets[p.id]).map((x) => x.tickets[p.id]);
  return [...new Set(dellos)].join(", ") || p.ticket || "";
}
export const lineaPasajero = (p) => [p.nombre, p.documento, p.ticket ? "Boleto " + p.ticket : ""].filter(Boolean).join("  ");
// 48zm: aerolínea y ciudades con su sigla ("Caracas (CCS)"); sin sigla guardada sale el nombre solo, como antes.
const conSigla = (nombre, cod) => (nombre && cod ? `${String(nombre).trim()} (${String(cod).trim()})` : nombre || "");
const tramoDe = (x) => [conSigla(x.origen, x.origen_cod), conSigla(x.destino, x.destino_cod)].filter(Boolean).join(" - ");
export const lineaVuelo = (x) => [
  [conSigla(x.aerolinea, x.aerolinea_cod), x.numero].filter(Boolean).join(" "), tramoDe(x),
  x.fecha ? x.fecha.split("-").reverse().join("/") : "", x.salida ? "Salida " + x.salida : "", x.llegada ? "Llegada " + x.llegada : "",
].filter(Boolean).join("  ");
export const rutaDe = (vuelos) => [...new Set(vuelos.map(tramoDe).filter(Boolean))].join(", ");

/** La factura ya llena con lo que se sabe del viaje. `docs` son los documentos activos de la cadena. */
export function facturaDesdeViaje(tipo, origen, docs, cliente, conf) {
  const cfg = conf.documentos[tipo];
  const de = (t) => [...docs].reverse().find((d) => d.tipo === t);
  const base = de("proforma") || de("cotizacion") || de("comprobante") || origen;
  const v = base.datos.viaje || {};
  const pagos = docs.filter((d) => d.datos.pago).map((d) => d.datos.pago);
  // La tasa más nueva: la de la proforma (que se puede actualizar) antes que la de la cotización.
  const conTasa = [base, ...docs].find((d) => d.datos.bs && d.datos.bs.tasa);
  const molde = cfg.renglones.map((r) => ({ ...r, alicuota: r.alicuota ?? cfg.iva, cantidad: 1, precio_usd: 0 }));
  let renglones = molde;
  if (tipo === "factura_servicio" && (base.datos.renglones || []).length) {
    renglones = base.datos.renglones.flatMap((r) => {
      const boleto = r.codigo === "NAC" || /boleto/i.test(r.descripcion);
      const linea = (cantidad, precio_usd, quien) => ({
        codigo: r.codigo || (boleto ? molde[0].codigo : ""), descripcion: r.descripcion + quien, alicuota: boleto ? cfg.iva : 0, cantidad, precio_usd,
      });
      const ninos = r.cantidad_nino > 0 && r.precio_nino > 0;
      return [
        ...(r.precio > 0 ? [linea(r.cantidad, r.precio, ninos ? " (adulto)" : "")] : []),
        ...(ninos ? [linea(r.cantidad_nino, r.precio_nino, " (niño)")] : []),
      ];
    });
  }
  const c = base.datos.cliente;
  const pasajeros = (base.datos.pasajeros || []).map((p) => lineaPasajero({ ...p, ticket: ticketsDe(base.datos.vuelos, p) }));
  const vuelos = (base.datos.vuelos || []).map(lineaVuelo);
  const sal = {
    cliente: { ...c, direccion: c.direccion || (cliente && cliente.direccion) || "", telefono: c.telefono || (cliente && cliente.telefono) || "" },
    viaje: { destino: v.destino || "" },
    factura: {
      tasa: conTasa ? conTasa.datos.bs.tasa : "", tasa_fecha: hoyVE(), condicion: base.datos.condicion_pago || "Contado",
      forma_pago: pagos.length ? pagos[pagos.length - 1].metodo : base.datos.forma_pago || "",
      renglones: renglones.length ? renglones : molde,
      pasajeros: pasajeros.join("\n") || `${c.nombre}${c.documento ? "  " + c.documento : ""}`,
      ruta: rutaDe(base.datos.vuelos || []) || v.destino || "", itinerario: vuelos.join("\n") || v.vuelos || "",
      proveedor: (base.datos.vuelos || []).map((x) => x.aerolinea).find(Boolean) || "", proveedor_rif: "",
      fact_ref: tipo === "factura_fee" ? docs.filter((d) => d.tipo === "factura_servicio").map((d) => d.numero).join(", ") : "",
      fact_rel: "paga",
    },
  };
  // 48zi: la segunda factura (la de cargos o la del proveedor, la que se haga después) hereda de la primera el receptor completo,
  // la condición y la forma de pago, y los pasajeros tal cual (mismo orden y cantidad), más ruta e itinerario. Siguen siendo editables.
  const esFact = (d) => FACTURAS.includes(d.tipo) && d.datos && d.datos.factura;
  const otra = esFact(origen) && origen.tipo !== tipo ? origen : [...docs].reverse().find((d) => esFact(d) && d.tipo !== tipo);
  if (otra) {
    const o = otra.datos, of = o.factura, oc = o.cliente || {};
    sal.cliente = { ...sal.cliente, ...Object.fromEntries(["nombre", "documento", "direccion", "telefono"].filter((k) => String(oc[k] || "").trim()).map((k) => [k, oc[k]])) };
    for (const k of ["condicion", "forma_pago", "pasajeros", "ruta", "itinerario"]) if (String(of[k] || "").trim()) sal.factura[k] = of[k];
    if (!sal.factura.tasa && of.tasa) sal.factura.tasa = of.tasa;
  }
  return sal;
}
