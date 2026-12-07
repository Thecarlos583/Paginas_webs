// Pruebas de la lógica de boletos (48za). Correr:  node --test pruebas/
import { test } from "node:test";
import assert from "node:assert/strict";
import { bloquesPorAerolinea, facturasDeBloques, incluyeDeVuelos, INCLUYE_BOLETO } from "../src/boletos.js";
import { limpiarContenido } from "../src/contenido.js";

const [IDA_VUELTA, SOLO_IDA, SOLO] = INCLUYE_BOLETO;
const vuelo = (origen, destino, pax = [], aerolinea = "Aerolínea Uno (ejemplo)") => ({ aerolinea, numero: "100", origen, destino, fecha: "2026-12-16", salida: "06:00", llegada: "07:00", pax });
const PAX = [
  { id: "paxuno", nombre: "Pasajero Uno (ejemplo)", documento: "V-1", ticket: "111" },
  { id: "paxdos", nombre: "Pasajero Dos (ejemplo)", documento: "V-2", ticket: "222" },
  { id: "paxtres", nombre: "Pasajero Tres (ejemplo)", documento: "V-3", ticket: "333" },
];
const boletos = (extra) => ({
  formato: 2, cliente: { nombre: "Empresa (ejemplo)" },
  viaje: { clase: "boletos", destino: "Caracas", ida: "2026-12-16", vuelta: "", noches: 1, adultos: 1 },
  renglones: [{ codigo: "NAC", descripcion: "Boletos aéreos", cantidad: 3, precio: 100 }],
  ...extra,
});

test("un tramo es solo ida; ida y regreso es ida y vuelta", () => {
  assert.equal(incluyeDeVuelos([vuelo("Caracas", "Puerto Ordaz")], [], ""), SOLO_IDA);
  assert.equal(incluyeDeVuelos([vuelo("Puerto Ordaz", "Caracas"), vuelo("CARACAS ", "puerto ordaz")], [], ""), IDA_VUELTA);
  assert.equal(incluyeDeVuelos([vuelo("Puerto Ordaz", "Caracas"), vuelo("Caracas", "Porlamar")], [], ""), SOLO_IDA);
});

test("sin vuelos cargados decide la fecha de regreso", () => {
  assert.equal(incluyeDeVuelos([], [], ""), SOLO_IDA);
  assert.equal(incluyeDeVuelos([], [], "2026-12-20"), IDA_VUELTA);
});

test("si unos van y vuelven y otros solo van, se remite a lo especificado", () => {
  const v = [vuelo("A", "B", ["paxuno"]), vuelo("B", "A", ["paxuno"]), vuelo("C", "B", ["paxdos"])];
  assert.equal(incluyeDeVuelos(v, PAX.slice(0, 2), ""), SOLO);
});

test("boletos: sin noches y con un solo texto de boleto en Incluye", () => {
  const { datos } = limpiarContenido("proforma", boletos({ vuelos: [vuelo("Caracas", "Puerto Ordaz")], incluye: ["Seguro de viaje"] }));
  assert.equal(datos.viaje.noches, 0);
  assert.deepEqual(datos.incluye, [SOLO_IDA, "Seguro de viaje"]);
});

test("boletos: lo que se eligió a mano se respeta", () => {
  const { datos } = limpiarContenido("proforma", boletos({ vuelos: [vuelo("Caracas", "Puerto Ordaz")], incluye: [SOLO, IDA_VUELTA] }));
  assert.deepEqual(datos.incluye, [SOLO]);
});

test("un paquete conserva sus noches y su Incluye", () => {
  const { datos } = limpiarContenido("proforma", boletos({ viaje: { clase: "paquete", destino: "Margarita", noches: 3, adultos: 2 }, incluye: ["Alojamiento"] }));
  assert.equal(datos.viaje.noches, 3);
  assert.deepEqual(datos.incluye, ["Alojamiento"]);
});

test("cada pasajero recibe un id y los vuelos solo apuntan a pasajeros que existen", () => {
  const { datos } = limpiarContenido("proforma", boletos({
    pasajeros: [{ nombre: "Pasajero Uno (ejemplo)" }, { id: "paxdos", nombre: "Pasajero Dos (ejemplo)" }, {}],
    vuelos: [vuelo("A", "B", ["paxdos", "borrado"]), {}],
  }));
  assert.equal(datos.pasajeros.length, 2);
  assert.match(datos.pasajeros[0].id, /^[a-z0-9]{6,}$/);
  assert.equal(datos.pasajeros[1].id, "paxdos");
  assert.equal(datos.vuelos.length, 1);
  assert.deepEqual(datos.vuelos[0].pax, ["paxdos"]);
});

const TRES = {
  pasajeros: PAX,
  vuelos: [
    vuelo("Puerto Ordaz", "Caracas", ["paxuno", "paxdos"], "Laser (ejemplo)"),
    vuelo("Caracas", "Puerto Ordaz", ["paxuno", "paxdos"], "Laser (ejemplo)"),
    vuelo("Maracaibo", "Caracas", ["paxtres"], "Estelar (ejemplo)"),
  ],
  renglones: [{ codigo: "NAC", descripcion: "Boletos aéreos", cantidad: 1, precio: 400 }],
};

test("un bloque por aerolínea con sus pasajeros y el monto repartido sin perder céntimos", () => {
  const b = bloquesPorAerolinea(TRES, { nombre: "Empresa (ejemplo)" });
  assert.deepEqual(b.map((x) => x.aerolinea), ["Laser (ejemplo)", "Estelar (ejemplo)"]);
  assert.deepEqual(b[0].pax.map((p) => p.id), ["paxuno", "paxdos"]);
  assert.deepEqual(b[1].pax.map((p) => p.id), ["paxtres"]);
  const suma = b.flatMap((x) => x.pax).reduce((s, p) => s + p.precio_usd, 0);
  assert.equal(Math.round(suma * 100), 40000);
});

test("quien vuela con dos aerolíneas aparece en las dos y se le reparte por tramos", () => {
  const b = bloquesPorAerolinea({
    pasajeros: PAX.slice(0, 1), renglones: [{ codigo: "NAC", descripcion: "Boletos", cantidad: 1, precio: 150 }],
    vuelos: [vuelo("A", "B", [], "Laser (ejemplo)"), vuelo("B", "A", [], "Estelar (ejemplo)")],
  }, { nombre: "Empresa (ejemplo)" });
  assert.deepEqual(b.map((x) => x.pax[0].precio_usd), [75, 75]);
});

test("sin pasajeros por nombre se factura a nombre del cliente", () => {
  const b = bloquesPorAerolinea({ vuelos: [vuelo("A", "B")], renglones: [] }, { nombre: "Persona (ejemplo)", documento: "V-9" });
  assert.equal(b[0].pax[0].nombre, "Persona (ejemplo)");
});

test("3 pasajeros en 2 aerolíneas: 2 facturas de proveedor y 1 del fee", () => {
  const conf = { documentos: {
    factura_servicio: { iva: 8, renglones: [{ codigo: "NAC", descripcion: "Boleto Nº " }, { codigo: "TAX", descripcion: "Tasas", alicuota: 0 }] },
    factura_fee: { iva: 16, renglones: [{ codigo: "SEBN", descripcion: "Cargo por emisión" }] },
  } };
  const bloques = bloquesPorAerolinea(TRES, { nombre: "Empresa (ejemplo)" });
  bloques[0].pax[0].tasas_usd = 10;
  const f = facturasDeBloques({
    base: { cliente: { nombre: "Empresa (ejemplo)" }, viaje: { destino: "Caracas" }, ...TRES },
    pedido: { tasa: 100, tasa_fecha: "2026-12-07", bloques, fee: [{ codigo: "SEBN", descripcion: "Cargo por emisión", alicuota: 16, precio_usd: 5 }] },
  }, conf);
  assert.deepEqual(f.map((x) => x.tipo), ["factura_servicio", "factura_servicio", "factura_fee"]);
  const laser = f[0].contenido.factura;
  assert.equal(laser.proveedor, "Laser (ejemplo)");
  assert.deepEqual(laser.renglones.map((r) => [r.codigo, r.cantidad, r.alicuota]), [["NAC", 1, 8], ["NAC", 1, 8], ["TAX", 1, 0]]);
  assert.match(laser.renglones[0].descripcion, /111/);
  assert.doesNotMatch(laser.itinerario, /Maracaibo/);
  const fee = f[2].contenido.factura;
  assert.equal(fee.renglones[0].cantidad, 3);
  assert.equal(fee.pasajeros.split("\n").length, 3);
  assert.equal(limpiarContenido("factura_fee", f[2].contenido).total, 1740);
});
