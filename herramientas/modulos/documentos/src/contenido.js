// Contenido de un documento: lo limpia (nada de HTML, largos máximos) y calcula total, abonado y saldo.
// Todo lo que llega del panel pasa por aquí antes de guardarse.
import { FACTURAS, facturaLimpia } from "./factura.js";
import { INCLUYE_BOLETO, incluyeDeVuelos } from "./boletos.js";
import { cent, entero, fechaValida, limpiar, numero } from "./util.js";

export const TIPOS = ["cotizacion", "proforma", "comprobante", "voucher", "recibo", ...FACTURAS];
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

/* ---------- bloques del viaje (formato 2): se escriben una vez y salen en todos los documentos ---------- */

export const importe = (r) => cent(cent((r.cantidad || 0) * (r.precio || 0)) + cent((r.cantidad_nino || 0) * (r.precio_nino || 0)));

// Cada bloque: [campo, largo, "f" fecha | "h" hora | "m" varias líneas]
const BLOQUES = {
  pasajeros: [30, [["nombre", 120], ["documento", 30], ["ticket", 60]]],
  vuelos: [30, [["aerolinea", 60], ["aerolinea_cod", 2, "k"], ["numero", 20], ["origen", 60], ["origen_cod", 3, "k"], ["destino", 60], ["destino_cod", 3, "k"], ["fecha", 0, "f"], ["salida", 0, "h"], ["llegada", 0, "h"], ["clase", 40], ["equipaje", 160]]],
  hospedajes: [6, [["hotel", 120], ["plan", 80], ["habitacion", 80], ["acomodacion", 40], ["entrada", 0, "f"], ["salida", 0, "f"], ["hora_entrada", 0, "h"], ["hora_salida", 0, "h"],
    ["descripcion", 900, "m"], ["incluye", 1500, "m"], ["no_incluye", 800, "m"], ["direccion", 250]]],
  traslados: [10, [["ruta", 160], ["vehiculo", 100], ["fecha", 0, "f"], ["hora", 0, "h"], ["detalle", 800, "m"]]],
  actividades: [30, [["fecha", 0, "f"], ["nombre", 120], ["descripcion", 2500, "m"]]],
  // Seguro de viaje y eSIM (48zd). poliza y codigo se tratan como el ticket: salen donde mostrarTicket lo permite.
  seguros: [10, [["aseguradora", 100], ["plan", 160], ["destino", 100], ["desde", 0, "f"], ["hasta", 0, "f"], ["poliza", 60], ["monto", 0, "$"], ["notas", 800, "m"]]],
  esims: [10, [["proveedor", 100], ["region", 100], ["datos", 60], ["dias", 0, "n"], ["activacion", 0, "f"], ["codigo", 80], ["monto", 0, "$"], ["notas", 800, "m"]]],
};

export function bloquesLimpios(e) {
  const o = {};
  for (const [k, [max, campos]] of Object.entries(BLOQUES)) {
    o[k] = (Array.isArray(e[k]) ? e[k] : []).slice(0, max).map((x) => {
      const r = {};
      for (const [c, largo, t] of campos) {
        const v = x && x[c];
        r[c] = t === "f" ? fechaValida(v) || "" : t === "h" ? hora(v) : t === "n" ? (entero(v, 0, 365, 0) || "")
          : t === "k" ? String(v == null ? "" : v).toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, largo)
          : t === "$" ? (numero(v, 0.01, 10000000) === null ? "" : cent(numero(v, 0.01, 10000000))) : limpiar(v, largo, t === "m");
      }
      return [r, x || {}];
    }).filter(([r]) => Object.values(r).some(Boolean)).map(([r, x]) =>
      // Cada pasajero lleva su id para poder asignarle vuelos aunque se borre o se reordene la lista.
      k === "pasajeros" ? { id: /^[a-z0-9]{6,24}$/.test(String(x.id || "")) ? String(x.id) : idCorto(), ...r }
        : k === "seguros" || k === "esims" ? { ...r, pax: Array.isArray(x.pax) ? x.pax : [] }
        : k === "vuelos" ? { ...r, pax: Array.isArray(x.pax) ? x.pax : [], tickets: x.tickets && typeof x.tickets === "object" && !Array.isArray(x.tickets) ? x.tickets : {} } : r);
  }
  const ids = new Set();
  for (const p of o.pasajeros) { if (ids.has(p.id)) p.id = idCorto(); ids.add(p.id); }
  for (const x of o.vuelos) {
    x.pax = [...new Set(x.pax.map(String))].filter((i) => ids.has(i));
    // Ticket electrónico (opcional) de cada pasajero en este vuelo.
    const t = {};
    for (const [id, valor] of Object.entries(x.tickets)) { const v = limpiar(valor, 60); if (ids.has(id) && v) t[id] = v; }
    x.tickets = t;
  }
  for (const x of [...o.seguros, ...o.esims]) x.pax = [...new Set(x.pax.map(String))].filter((i) => ids.has(i));
  for (const x of o.seguros) {
    if (!x.aseguradora) throw new Error("Falta la aseguradora de un seguro de viaje.");
    if (x.desde && x.hasta && x.hasta < x.desde) throw new Error(`En el seguro de ${x.aseguradora}, la fecha final es anterior a la inicial.`);
    x.dias = x.desde && x.hasta ? Math.round((Date.parse(x.hasta) - Date.parse(x.desde)) / 864e5) + 1 : 0;
  }
  for (const x of o.esims) if (!x.proveedor) throw new Error("Falta el proveedor de una eSIM.");
  for (const h of o.hospedajes) {
    if (!h.hotel) throw new Error("Falta el nombre de un hotel.");
    if (h.entrada && h.salida && h.salida <= h.entrada) throw new Error(`En ${h.hotel}, la salida debe ser posterior a la entrada.`);
    h.noches = h.entrada && h.salida ? Math.round((Date.parse(h.salida) - Date.parse(h.entrada)) / 864e5) : 0;
  }
  return o;
}

// Párrafos de las condiciones: se respetan los saltos de línea que escriba la persona.
export const parrafos = (v, max, largo) => (Array.isArray(v) ? v : []).map((x) => limpiar(x, largo, true)).filter(Boolean).slice(0, max);

/** Las condiciones que quedan copiadas en un voucher (de qué plantilla salieron y su título, si los hay). */
function condicionesLimpias(k) {
  const o = { notas: parrafos(k.notas, 6, 600), texto: parrafos(k.texto, 30, 5000) };
  const plantilla = limpiar(k.plantilla, 40), titulo = limpiar(k.titulo, 120);
  if (plantilla) o.plantilla = plantilla;
  if (titulo) o.titulo = titulo;
  return o;
}

/** Edades según el hotel (48zj): enteros de 0 a 17; en blanco, ese límite no se imprime. */
function edadesLimpias(e) {
  const o = {};
  for (const k of ["adulto", "nino_de", "nino_a", "inf_de", "inf_a"]) {
    const t = String(e[k] ?? "").trim();
    if (t && !(/^\d{1,2}$/.test(t) && Number(t) <= 17)) throw new Error("Las edades van de 0 a 17 años.");
    o[k] = t ? Number(t) : "";
  }
  return o;
}

/** Los campos propios del voucher de hotel. Las noches salen de las fechas. */
function voucherLimpio(w, viaje) {
  const m = w.montos || {};
  const o = {
    estatus: limpiar(w.estatus, 60), localizador: limpiar(w.localizador, 40), asesor: limpiar(w.asesor, 60),
    descripcion: limpiar(w.descripcion, 900, true), habitacion: limpiar(w.habitacion, 60), acomodacion: limpiar(w.acomodacion, 40), plan: limpiar(w.plan, 60),
    incluye_hotel: limpiar(w.incluye_hotel, 1500, true), direccion: limpiar(w.direccion, 250),
    hora_entrada: hora(w.hora_entrada), hora_salida: hora(w.hora_salida),
    montos: { mostrar: !!m.mostrar, total: cent(numero(m.total, 0, 10000000) ?? 0), anticipo: cent(numero(m.anticipo, 0, 10000000) ?? 0), limite: fechaValida(m.limite) },
  };
  // Tipo de voucher (48zg): cambia el título. Los de antes no lo tienen y conservan "paquetes turísticos".
  if (w.clase === "hospedaje" || w.clase === "paquete") o.clase = w.clase;
  // Los guardados antes del 48zj no traen edades: se imprimen con las de siempre.
  if (w.edades && typeof w.edades === "object") o.edades = edadesLimpias(w.edades);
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
  const r = limpiarBase(tipo, e);
  // Asesor del documento, escrito por quien lo hace ("Apellido, Nombre"). Vacío = no se muestra.
  r.datos.asesor = limpiar(e && typeof e === "object" ? e.asesor : "", 60);
  return r;
}

function limpiarBase(tipo, e) {
  e = e && typeof e === "object" ? e : {};
  const c = e.cliente || {};
  const v = e.viaje || {};
  const cliente = {
    id: Number.isInteger(c.id) && c.id > 0 ? c.id : null,
    nombre: limpiar(c.nombre, 120),
    documento: limpiar(c.documento, 30),
    telefono: limpiar(c.telefono, 30),
    correo: limpiar(c.correo, 120),
    direccion: limpiar(c.direccion, 250),
    contacto: limpiar(c.contacto, 80),
  };
  if (!cliente.nombre) throw new Error("Falta el nombre del cliente.");

  if (tipo === "recibo") return reciboLimpio(e, cliente);
  if (FACTURAS.includes(tipo)) return facturaLimpia(e, cliente);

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
  if (viaje.clase === "boletos") viaje.noches = 0;
  if (tipo === "voucher" && e.voucher) viaje.destino = viaje.hotel;
  if (!viaje.destino && !(tipo === "voucher" && e.voucher)) throw new Error("Falta el destino.");
  if (viaje.ida && viaje.vuelta && viaje.vuelta < viaje.ida) throw new Error("La fecha de regreso es antes de la salida.");
  if (viaje.adultos + viaje.ninos + viaje.infantes === 0) throw new Error("Indique cuántos pasajeros viajan.");

  const renglones = (Array.isArray(e.renglones) ? e.renglones : []).slice(0, 30).map((r) => {
    const o = {
      descripcion: limpiar(r && r.descripcion, 160),
      cantidad: numero(r && r.cantidad, 0, 999) ?? 1,
      precio: cent(numero(r && r.precio, 0, 1000000000) ?? 0),
    };
    if (e.formato === 2) {
      o.codigo = limpiar(r && r.codigo, 6).toUpperCase();
      o.cantidad_nino = numero(r && r.cantidad_nino, 0, 999) ?? 0;
      o.precio_nino = cent(numero(r && r.precio_nino, 0, 1000000000) ?? 0);
    }
    return o;
  }).filter((r) => r.descripcion || r.precio || r.precio_nino);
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

  if (e.formato === 2) {
    Object.assign(datos, bloquesLimpios(e), {
      formato: 2,
      forma_pago: limpiar(e.forma_pago, 60),
      condicion_pago: limpiar(e.condicion_pago, 40),
      solicitado_por: limpiar(e.solicitado_por, 80),
      orden_compra: limpiar(e.orden_compra, 40),
      modo_montos: e.modo_montos === "uno" ? "uno" : "desglose",
      cuotas: { inicial: entero(e.cuotas && e.cuotas.inicial, 0, 100, 0), dias: entero(e.cuotas && e.cuotas.dias, 0, 365, 0) },
    });
    // El primer hotel es el del viaje (búsqueda, voucher y listas). El voucher manda con el suyo.
    const h = datos.hospedajes[0];
    if (tipo !== "voucher" && h) Object.assign(viaje, { hotel: h.hotel, regimen: h.plan || viaje.regimen });
    if (tipo === "comprobante") datos.titulo_doc = limpiar(e.titulo_doc, 40);
    // Boletos: "Incluye" lleva un solo texto de boleto; si no se eligió, sale de los vuelos.
    if (viaje.clase === "boletos" && tipo !== "voucher") {
      const elegido = datos.incluye.find((x) => INCLUYE_BOLETO.includes(x)) || incluyeDeVuelos(datos.vuelos, datos.pasajeros, viaje.vuelta);
      datos.incluye = [elegido, ...datos.incluye.filter((x) => !INCLUYE_BOLETO.includes(x))];
      // Solo lo tocado a mano se respeta al editar; lo demás vuelve a salir de los vuelos.
      datos.boleto_manual = !!e.boleto_manual;
    }
  }

  if (tipo === "proforma") datos.abonos = (Array.isArray(e.abonos) ? e.abonos : []).slice(0, 40).map(pagoLimpio).filter(Boolean);
  if (tipo === "comprobante") {
    datos.abonos_previos = (Array.isArray(e.abonos_previos) ? e.abonos_previos : []).slice(0, 40).map(pagoLimpio).filter(Boolean);
    datos.pago = pagoLimpio(e.pago);
    if (!datos.pago) throw new Error("Falta el monto del pago recibido.");
  }

  if (tipo === "voucher" && e.voucher) {
    datos.voucher = voucherLimpio(e.voucher, viaje);
    // Las condiciones quedan copiadas en el documento: se pueden cambiar solo para este voucher.
    const k = e.voucher.condiciones;
    if (k) datos.voucher.condiciones = condicionesLimpias(k);
  }

  const total = cent(renglones.reduce((s, r) => s + importe(r), 0));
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
