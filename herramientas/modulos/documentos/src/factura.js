// Las dos facturas internas (servicios del proveedor y fee de la agencia), con los campos y el orden del formato
// de la agencia. Montos en bolívares: precio en dólares por la tasa BCV.
import { cent, fechaValida, hoyVE, limpiar, norm, numero } from "./util.js";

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

  // 48zu: con lista de rutas, «Rutas» e «Itinerario» salen de ella; sin lista, como se escribieron (facturas de antes).
  const rutas = rutasLimpias(f.rutas);
  const ruta = rutas.length ? limpiar(rutas.map((r) => r.linea).filter(Boolean).join(", "), 600) : limpiar(f.ruta, 600);
  const itinerario = rutas.length ? limpiar(rutas.map((r) => r.itinerario).filter(Boolean).join("\n"), 2000, true) : limpiar(f.itinerario, 2000, true);
  // Aerolínea del catálogo: el proveedor que se imprime puede ser su razón social, y por ella se reconoce la factura.
  const aerolinea = limpiar(f.aerolinea, 60);

  const datos = {
    cliente,
    viaje: { destino: limpiar(e.viaje && e.viaje.destino, 120), hotel: "" },
    factura: {
      tasa, tasa_fecha: fechaValida(f.tasa_fecha) || hoyVE(), condicion: limpiar(f.condicion, 40), forma_pago: limpiar(f.forma_pago, 200),
      renglones, pasajeros: limpiar(f.pasajeros, 900, true), ruta, itinerario, ...(rutas.length ? { rutas } : {}),
      proveedor: limpiar(f.proveedor, 120), proveedor_rif: limpiar(f.proveedor_rif, 30), ...(aerolinea ? { aerolinea } : {}), ...relacionDe(f),
      subtotal, exento, iva, total,
    },
  };
  return { datos, total, abonado: 0, saldo: 0 };
}

/* ---------- rutas (48zu) ---------- */
export const MAX_RUTAS = 10;
/** Cada ruta: origen y llegada con su sigla e itinerario libre. `texto` es una ruta escrita a la antigua, que sale tal cual. */
export function rutasLimpias(v) {
  const sigla = (x) => String(x == null ? "" : x).toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 3);
  return (Array.isArray(v) ? v : []).slice(0, MAX_RUTAS).map((x) => {
    const r = x && typeof x === "object" ? x : {};
    const itinerario = limpiar(r.itinerario, 600, true);
    const texto = limpiar(r.texto, 600);
    if (texto) return { texto, itinerario, linea: texto };
    const origen = limpiar(r.origen, 60), destino = limpiar(r.destino, 60);
    const o = { origen, origen_cod: origen ? sigla(r.origen_cod) : "", destino, destino_cod: destino ? sigla(r.destino_cod) : "", itinerario };
    // El renglón de la ruta en la factura va sin siglas (48zv): «CARACAS - PUERTO ORDAZ». La sigla queda en las casillas y el itinerario.
    return { ...o, linea: [origen, destino].filter(Boolean).join(" - ").toLocaleUpperCase("es") };
  }).filter((r) => r.linea || r.itinerario);
}
/** Cada vuelo llega a la factura como una ruta, con su línea de itinerario de siempre. */
export const rutasDeVuelos = (vuelos) => (vuelos || []).map((x) => ({
  origen: x.origen || "", origen_cod: x.origen_cod || "", destino: x.destino || "", destino_cod: x.destino_cod || "", itinerario: lineaVuelo(x),
})).filter((r) => r.origen || r.destino || r.itinerario);

// Factura relacionada (48ze): «paga» (la de siempre) o «anula», a propósito. Sin tipo (facturas viejas) se imprime «FACT Nº …» como antes.
// 48zw: «paga» se lee «Factura asociada a Nro: …», con los números completos y en orden.
export function fraseRelacion(refs, rel) {
  const r = String(refs || "").trim();
  if (!r || (rel !== "paga" && rel !== "anula")) return "";
  const lista = r.split(/\s*(?:,|;| y )\s*/).filter(Boolean);
  if (!lista.length) return "";
  const varias = lista.length > 1 || /^\d+\s*-\s*\d+$/.test(r);
  if (rel === "paga") return `Factura asociada a ${varias ? "Nros" : "Nro"}: ${[...lista].sort((a, b) => a.localeCompare(b, "es", { numeric: true })).join(", ")}`;
  const numeros = lista.length > 1 ? lista.slice(0, -1).join(", ") + " y " + lista[lista.length - 1] : lista[0];
  return `Anula ${varias ? "las facturas" : "la factura"} N.º ${numeros}`;
}
function relacionDe(f) {
  const fact_ref = limpiar(f.fact_ref, 160);
  const fact_rel = f.fact_rel === "paga" || f.fact_rel === "anula" ? f.fact_rel : "";
  const fact_frase = limpiar(f.fact_frase, 200), fact_obs = limpiar(f.fact_obs, 200);
  const frase = fact_ref ? fact_frase || fraseRelacion(fact_ref, fact_rel) : "";
  // fact_texto: la nota que se imprime. Vacío y con fact_ref: forma vieja.
  const fact_texto = [frase, fact_obs].filter(Boolean).join(". ");
  // 48zw: fact_v 2 = la nota va en su propio renglón, debajo de la tasa. Las guardadas antes no lo tienen y salen como salían.
  return { fact_ref, fact_rel, fact_frase, fact_obs, fact_texto, ...(fact_texto ? { fact_v: 2 } : {}) };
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
  // 48zu: la factura del proveedor es de una aerolínea y lleva solo sus vuelos; la del fee, como siempre, todos.
  const aerolinea = (base.datos.vuelos || []).map((x) => x.aerolinea).find(Boolean) || "";
  const suyos = tipo === "factura_servicio" ? (base.datos.vuelos || []).filter((x) => !x.aerolinea || norm(x.aerolinea) === norm(aerolinea)) : base.datos.vuelos || [];
  const vuelos = suyos.map(lineaVuelo);
  const rutas = tipo === "factura_servicio" ? rutasDeVuelos(suyos) : [];
  const sal = {
    cliente: { ...c, direccion: c.direccion || (cliente && cliente.direccion) || "", telefono: c.telefono || (cliente && cliente.telefono) || "" },
    viaje: { destino: v.destino || "" },
    factura: {
      tasa: conTasa ? conTasa.datos.bs.tasa : "", tasa_fecha: hoyVE(), condicion: base.datos.condicion_pago || "Contado",
      forma_pago: pagos.length ? pagos[pagos.length - 1].metodo : base.datos.forma_pago || "",
      renglones: renglones.length ? renglones : molde,
      pasajeros: pasajeros.join("\n") || `${c.nombre}${c.documento ? "  " + c.documento : ""}`,
      ruta: rutaDe(suyos) || v.destino || "", itinerario: vuelos.join("\n") || v.vuelos || "", ...(rutas.length ? { rutas } : {}),
      proveedor: aerolinea, proveedor_rif: "", ...(tipo === "factura_servicio" && aerolinea ? { aerolinea } : {}),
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
    // Si la otra trae sus rutas, se heredan. Si solo trae el texto y es distinto al del viaje, manda el texto que ya se escribió.
    if (tipo === "factura_servicio" && of.rutas && of.rutas.length) sal.factura.rutas = of.rutas;
    else if (["ruta", "itinerario"].some((k) => String(of[k] || "").trim() && of[k] !== sal.factura[k])) delete sal.factura.rutas;
    for (const k of ["condicion", "forma_pago", "pasajeros", "ruta", "itinerario"]) if (String(of[k] || "").trim()) sal.factura[k] = of[k];
    if (!sal.factura.tasa && of.tasa) sal.factura.tasa = of.tasa;
  }
  // 48zw: con varias Factura 1 en el expediente, la del fee lleva los pasajeros de todas, sin repetir.
  const delProveedor = docs.filter((d) => d.tipo === "factura_servicio" && d.datos.factura);
  if (tipo === "factura_fee" && delProveedor.length > 1) sal.factura.pasajeros = unirPasajeros(delProveedor.map((d) => d.datos.factura.pasajeros)) || sal.factura.pasajeros;
  return sal;
}

/** 48zw: la misma persona se reconoce por su documento o, si a una de las dos líneas le falta, por el nombre. Sus boletos se juntan. */
export function unirPasajeros(textos) {
  const lista = [];
  const clave = (d) => String(d).toUpperCase().replace(/[^A-Z0-9]/g, "");
  for (const linea of textos.flatMap((t) => String(t || "").split("\n"))) {
    const partes = linea.trim().split(/\s{2,}/), nombre = partes.shift();
    if (!nombre) continue;
    const boletos = partes.filter((x) => /^Boleto /i.test(x)).flatMap((x) => x.slice(7).split(",")).map((x) => x.trim()).filter(Boolean);
    const documento = partes.filter((x) => !/^Boleto /i.test(x)).join(" ");
    let p = lista.find((o) => (documento && o.documento ? clave(o.documento) === clave(documento) : norm(o.nombre).trim() === norm(nombre).trim()));
    if (!p) lista.push((p = { nombre, documento: "", boletos: [] }));
    p.documento = p.documento || documento;
    for (const b of boletos) if (!p.boletos.includes(b)) p.boletos.push(b);
  }
  return lista.map((p) => lineaPasajero({ nombre: p.nombre, documento: p.documento, ticket: p.boletos.join(", ") })).join("\n");
}
