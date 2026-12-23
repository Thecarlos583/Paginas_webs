// Boletos (48za): qué dice "Incluye" según los vuelos y cómo se reparten las facturas por aerolínea.
// El texto de incluyeDeVuelos se calcula igual en cliente/app.js para mostrarlo mientras se llena.
import { lineaPasajero, lineaVuelo, rutaDe, rutasDeVuelos, ticketsDe } from "./factura.js";
import { cent, norm } from "./util.js";

export const INCLUYE_BOLETO = ["Boleto aéreo ida y vuelta", "Boleto aéreo solo ida", "Solo boleto aéreo (lo especificado arriba)"];

const ciudad = (s) => norm(s || "").trim();
/** Los vuelos de un pasajero: un vuelo sin pasajeros marcados es de todos. */
const vuelosDe = (vuelos, p) => vuelos.filter((x) => !x.pax || !x.pax.length || x.pax.includes(p.id));
// Es ida y vuelta si algún tramo termina donde empezó uno anterior.
const regresa = (tramos) => tramos.some((b, j) => tramos.slice(0, j).some((a) => ciudad(a.origen) && ciudad(a.origen) === ciudad(b.destino)));

export function incluyeDeVuelos(vuelos, pasajeros, vuelta) {
  const hay = (vuelos || []).filter((x) => x.origen || x.destino);
  if (!hay.length) return INCLUYE_BOLETO[vuelta ? 0 : 1];
  const grupos = (pasajeros && pasajeros.length ? pasajeros.map((p) => vuelosDe(hay, p)) : [hay]).filter((g) => g.length);
  const si = grupos.filter(regresa).length;
  return INCLUYE_BOLETO[si === grupos.length ? 0 : si === 0 ? 1 : 2];
}

/** Reparte un monto según los pesos, al céntimo: lo que sobra va al último. */
function repartir(monto, pesos) {
  const total = Math.round(monto * 100), suma = pesos.reduce((s, x) => s + x, 0);
  let dado = 0;
  return pesos.map((peso, i) => {
    const c = i === pesos.length - 1 ? total - dado : Math.floor((total * peso) / suma);
    dado += c;
    return c / 100;
  });
}

const deBoleto = (r) => r.codigo === "NAC" || r.codigo === "INT" || /boleto/i.test(r.descripcion || "");
const importe = (r) => cent((r.cantidad || 0) * (r.precio || 0)) + cent((r.cantidad_nino || 0) * (r.precio_nino || 0));

/** Un bloque por aerolínea, con sus pasajeros y el precio de la proforma repartido (se ajusta a mano). */
export function bloquesPorAerolinea(datos, cliente) {
  const pasajeros = datos.pasajeros && datos.pasajeros.length ? datos.pasajeros
    : [{ id: "cliente", nombre: cliente.nombre, documento: cliente.documento || "", ticket: "" }];
  const vuelos = datos.vuelos || [];
  const bloques = new Map();
  const bloque = (aerolinea) => {
    const k = ciudad(aerolinea);
    if (!bloques.has(k)) bloques.set(k, { aerolinea: aerolinea || "", proveedor_rif: "", pax: [] });
    return bloques.get(k);
  };
  vuelos.forEach((x) => bloque(x.aerolinea));
  if (!bloques.size) bloque("");
  const renglones = datos.renglones || [];
  const boletos = renglones.filter(deBoleto);
  const total = cent((boletos.length ? boletos : renglones).reduce((s, r) => s + importe(r), 0));
  const partes = repartir(total, pasajeros.map(() => 1));
  pasajeros.forEach((p, i) => {
    const tramos = new Map();
    for (const x of vuelosDe(vuelos, p)) tramos.set(ciudad(x.aerolinea), (tramos.get(ciudad(x.aerolinea)) || 0) + 1);
    if (!tramos.size) tramos.set([...bloques.keys()][0], 1);
    const montos = repartir(partes[i], [...tramos.values()]);
    const aeroDe = [...tramos.keys()].map((k) => bloques.get(k).aerolinea);
    [...tramos.keys()].forEach((k, j) => bloques.get(k).pax.push({
      id: p.id, nombre: p.nombre || "", documento: p.documento || "", ticket: ticketsDe(vuelos, p, aeroDe[j]) || p.ticket || "", precio_usd: montos[j], tasas_usd: 0,
    }));
  });
  return [...bloques.values()].filter((b) => b.pax.length);
}

/**
 * De los bloques ya revisados salen una factura de proveedor por aerolínea y una sola del fee.
 * `base` son los datos de la proforma (o del documento del viaje) y `pedido` lo que se revisó en el panel.
 */
export function facturasDeBloques({ base, pedido }, conf) {
  const cfg = conf.documentos.factura_servicio;
  const molde = cfg.renglones[0], tasas = cfg.renglones[1] || { codigo: "TAX", descripcion: "Tasas e impuestos" };
  const comun = (extra) => ({
    asesor: pedido.asesor || "", cliente: base.cliente, viaje: { destino: (base.viaje && base.viaje.destino) || "" },
    factura: {
      tasa: pedido.tasa, tasa_fecha: pedido.tasa_fecha, condicion: pedido.condicion || base.condicion_pago || "Contado",
      forma_pago: pedido.forma_pago || base.forma_pago || "", proveedor: "", proveedor_rif: "", fact_ref: "", ...extra,
    },
  });
  const todos = new Map(), vuelosTodos = new Set(), salida = [];
  for (const b of pedido.bloques || []) {
    const pax = (b.pax || []).filter((p) => Number(p.precio_usd) > 0 || Number(p.tasas_usd) > 0);
    if (!pax.length) continue;
    const aerolinea = String(b.aerolinea || "").trim();
    if (!aerolinea) throw new Error("Falta el nombre de la aerolínea en un bloque.");
    const propios = (base.vuelos || []).filter((x) => ciudad(x.aerolinea) === ciudad(aerolinea));
    const suyos = propios.filter((x) => pax.some((p) => !x.pax || !x.pax.length || x.pax.includes(p.id)));
    const vuelos = suyos.length ? suyos : propios;
    vuelos.forEach((x) => vuelosTodos.add(x));
    pax.forEach((p) => todos.set(p.id, p));
    const iva = b.iva === "" || b.iva == null ? cfg.iva : Number(b.iva);
    salida.push({ tipo: "factura_servicio", contenido: comun({
      // Por cada pasajero, su renglón del boleto y el de sus tasas, como el Excel de la agencia (48ze).
      renglones: pax.flatMap((p) => [
        ...(Number(p.precio_usd) > 0 ? [{ codigo: molde.codigo, descripcion: `${molde.descripcion}${p.ticket || ""}  ${p.nombre}`, alicuota: iva, cantidad: 1, precio_usd: Number(p.precio_usd) }] : []),
        ...(Number(p.tasas_usd) > 0 ? [{ codigo: tasas.codigo, descripcion: tasas.descripcion, alicuota: 0, cantidad: 1, precio_usd: cent(Number(p.tasas_usd)) }] : []),
      ]),
      pasajeros: pax.map(lineaPasajero).join("\n"), ruta: rutaDe(vuelos), itinerario: vuelos.map(lineaVuelo).join("\n"), rutas: rutasDeVuelos(vuelos),
      // Se imprime la razón social si la tiene; `aerolinea` guarda cuál es, para no facturarla dos veces (48zu).
      proveedor: String(b.razon_social || "").trim() || aerolinea, proveedor_rif: b.proveedor_rif || "", aerolinea,
    }) });
  }
  const fee = (pedido.fee || []).filter((r) => Number(r.precio_usd) > 0);
  if (fee.length && todos.size) {
    const vuelos = (base.vuelos || []).filter((x) => vuelosTodos.has(x));
    salida.push({ tipo: "factura_fee", contenido: comun({
      renglones: fee.map((r) => ({ ...r, cantidad: todos.size })),
      pasajeros: [...todos.values()].map(lineaPasajero).join("\n"), ruta: rutaDe(vuelos), itinerario: vuelos.map(lineaVuelo).join("\n"),
    }) });
  }
  if (!salida.length) throw new Error("Escriba el precio de al menos un boleto.");
  return salida;
}
