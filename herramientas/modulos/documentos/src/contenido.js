// Contenido de un documento: lo limpia (nada de HTML, largos máximos) y calcula total, abonado y saldo.
// Todo lo que llega del panel pasa por aquí antes de guardarse.
import { cent, entero, fechaValida, limpiar, numero } from "./util.js";

export const TIPOS = ["cotizacion", "proforma", "comprobante", "voucher", "recibo"];
// Lo que sigue en la cadena desde cada tipo.
export const SIGUIENTE = { cotizacion: "proforma", proforma: "comprobante", comprobante: "voucher" };

const lista = (v, max, largo) =>
  (Array.isArray(v) ? v : []).map((x) => limpiar(x, largo)).filter(Boolean).slice(0, max)
    .filter((x, i, a) => a.indexOf(x) === i);

function pagoLimpio(p) {
  if (!p || typeof p !== "object") return null;
  const monto = numero(p.monto, 0.01, 10000000);
  if (monto === null) return null;
  return {
    id: /^[A-Za-z0-9_-]{6,24}$/.test(String(p.id || "")) ? String(p.id) : idCorto(),
    fecha: fechaValida(p.fecha) || "",
    monto: cent(monto),
    metodo: limpiar(p.metodo, 40),
    referencia: limpiar(p.referencia, 60),
  };
}

export function idCorto() {
  const b = crypto.getRandomValues(new Uint8Array(9));
  return [...b].map((x) => "abcdefghijkmnpqrstuvwxyz23456789"[x % 32]).join("");
}

const hora = (v) => (/^([01]\d|2[0-3]):[0-5]\d$/.test(String(v || "")) ? String(v) : "");

/** Los campos propios del voucher de hotel. Las noches salen de las fechas. */
function voucherLimpio(w, viaje) {
  const m = w.montos || {};
  const o = {
    estatus: limpiar(w.estatus, 60), localizador: limpiar(w.localizador, 40), asesor: limpiar(w.asesor, 60),
    descripcion: limpiar(w.descripcion, 900, true), habitacion: limpiar(w.habitacion, 60), plan: limpiar(w.plan, 60),
    incluye_hotel: limpiar(w.incluye_hotel, 1500, true), direccion: limpiar(w.direccion, 250),
    hora_entrada: hora(w.hora_entrada), hora_salida: hora(w.hora_salida),
    montos: { mostrar: !!m.mostrar, total: cent(numero(m.total, 0, 10000000) ?? 0), anticipo: cent(numero(m.anticipo, 0, 10000000) ?? 0), limite: fechaValida(m.limite) },
  };
  if (!viaje.hotel) throw new Error("Falta el hotel.");
  if (!viaje.ida || !viaje.vuelta) throw new Error("Faltan las fechas de entrada y de salida.");
  if (viaje.vuelta <= viaje.ida) throw new Error("La fecha de salida debe ser posterior a la de entrada.");
  viaje.noches = Math.round((Date.parse(viaje.vuelta) - Date.parse(viaje.ida)) / 864e5);
  if (o.montos.mostrar && !(o.montos.total > 0)) throw new Error("Escriba el total a pagar o apague «Mostrar montos».");
  if (o.montos.anticipo > o.montos.total + 0.001 && o.montos.mostrar) throw new Error("El anticipo es mayor que el total.");
  return o;
}

/** Recibo de pago: cliente, concepto, monto, forma de pago, referencia, fecha y saldo pendiente. */
function reciboLimpio(e, cliente) {
  const pago = pagoLimpio(e.pago);
  if (!pago) throw new Error("Falta el monto recibido.");
  if (!pago.fecha) throw new Error("Falta la fecha del pago.");
  const concepto = limpiar(e.concepto, 200);
  if (!concepto) throw new Error("Falta el concepto del pago.");
  const saldo = cent(numero(e.saldo_pendiente, 0, 10000000) ?? 0);
  const datos = {
    cliente, concepto, pago, saldo_pendiente: saldo, proforma: limpiar(e.proforma, 30), sumo: !!e.sumo,
    viaje: { destino: concepto, hotel: "" }, notas: limpiar(e.notas, 1000, true),
  };
  return { datos, total: pago.monto, abonado: pago.monto, saldo };
}

/** Devuelve { datos, total, abonado, saldo } o lanza Error con un mensaje para la persona. */
export function limpiarContenido(tipo, e) {
  e = e && typeof e === "object" ? e : {};
  const c = e.cliente || {};
  const v = e.viaje || {};
  const cliente = {
    id: Number.isInteger(c.id) && c.id > 0 ? c.id : null,
    nombre: limpiar(c.nombre, 120),
    documento: limpiar(c.documento, 30),
    telefono: limpiar(c.telefono, 30),
    correo: limpiar(c.correo, 120),
  };
  if (!cliente.nombre) throw new Error("Falta el nombre del cliente.");

  if (tipo === "recibo") return reciboLimpio(e, cliente);

  const viaje = {
    clase: v.clase === "boletos" ? "boletos" : "paquete",
    destino: limpiar(v.destino, 120),
    ida: fechaValida(v.ida),
    vuelta: fechaValida(v.vuelta),
    noches: entero(v.noches, 0, 365, 0),
    adultos: entero(v.adultos, 0, 99, 1),
    ninos: entero(v.ninos, 0, 99, 0),
    infantes: entero(v.infantes, 0, 99, 0),
    hotel: limpiar(v.hotel, 120),
    regimen: limpiar(v.regimen, 60),
    traslados: limpiar(v.traslados, 80),
    vuelos: limpiar(v.vuelos, 600, true),
    confirmacion: limpiar(v.confirmacion, 60),
  };
  if (tipo === "voucher" && e.voucher) viaje.destino = viaje.hotel;
  if (!viaje.destino && !(tipo === "voucher" && e.voucher)) throw new Error("Falta el destino.");
  if (viaje.ida && viaje.vuelta && viaje.vuelta < viaje.ida) throw new Error("La fecha de regreso es antes de la salida.");
  if (viaje.adultos + viaje.ninos + viaje.infantes === 0) throw new Error("Indique cuántos pasajeros viajan.");

  const renglones = (Array.isArray(e.renglones) ? e.renglones : []).slice(0, 30).map((r) => ({
    descripcion: limpiar(r && r.descripcion, 160),
    cantidad: numero(r && r.cantidad, 0, 999) ?? 1,
    precio: cent(numero(r && r.precio, 0, 1000000) ?? 0),
  })).filter((r) => r.descripcion || r.precio);
  for (const r of renglones) if (!r.descripcion) throw new Error("Hay un renglón con precio pero sin descripción.");

  const tasa = numero(e.bs && e.bs.tasa, 0.0001, 100000000);
  const bs = { mostrar: !!(e.bs && e.bs.mostrar) && tasa !== null, tasa: tasa ?? null, fecha: fechaValida(e.bs && e.bs.fecha) };
  if (e.bs && e.bs.mostrar && tasa === null) throw new Error("Escriba la tasa del día para mostrar el monto en bolívares.");

  const datos = {
    cliente, viaje,
    incluye: lista(e.incluye, 25, 120),
    no_incluye: lista(e.no_incluye, 25, 120),
    renglones,
    bs,
    validez_dias: entero(e.validez_dias, 0, 90, 3),
    notas: limpiar(e.notas, 1000, true),
  };

  if (tipo === "proforma") datos.abonos = (Array.isArray(e.abonos) ? e.abonos : []).slice(0, 40).map(pagoLimpio).filter(Boolean);
  if (tipo === "comprobante") {
    datos.abonos_previos = (Array.isArray(e.abonos_previos) ? e.abonos_previos : []).slice(0, 40).map(pagoLimpio).filter(Boolean);
    datos.pago = pagoLimpio(e.pago);
    if (!datos.pago) throw new Error("Falta el monto del pago recibido.");
  }

  if (tipo === "voucher" && e.voucher) {
    datos.voucher = voucherLimpio(e.voucher, viaje);
    // Las condiciones quedan copiadas en el documento (las pone el servidor).
    const k = e.voucher.condiciones;
    if (k) datos.voucher.condiciones = { notas: lista(k.notas, 6, 600), texto: lista(k.texto, 30, 5000) };
  }

  const total = cent(renglones.reduce((s, r) => s + cent(r.cantidad * r.precio), 0));
  let abonado = 0;
  if (tipo === "proforma") abonado = datos.abonos.reduce((s, p) => s + p.monto, 0);
  if (tipo === "comprobante") abonado = datos.abonos_previos.reduce((s, p) => s + p.monto, 0) + datos.pago.monto;
  abonado = cent(abonado);
  if ((tipo === "proforma" || tipo === "comprobante") && abonado > total + 0.001) {
    throw new Error("Los pagos suman más que el total del documento.");
  }
  const saldo = tipo === "proforma" || tipo === "comprobante" ? cent(total - abonado) : 0;
  return { datos, total, abonado, saldo };
}
