import test from "node:test";
import assert from "node:assert/strict";
import { limpiarContenido } from "../src/contenido.js";

const base = () => ({
  formato: 2, cliente: { nombre: "Cliente (ejemplo)" }, viaje: { destino: "Cancún (ejemplo)", adultos: 2 },
  pasajeros: [{ id: "pasaj001", nombre: "Ana (ejemplo)" }, { id: "pasaj002", nombre: "Luis (ejemplo)" }],
  renglones: [{ codigo: "SEG", descripcion: "Seguro", cantidad: 1, precio: "35,5" }],
});

test("seguro y eSIM se limpian, calculan días y conservan pasajeros válidos", () => {
  const { datos } = limpiarContenido("cotizacion", { ...base(),
    seguros: [{ aseguradora: "Aseguradora (ejemplo)", plan: "Cobertura US$ 60.000", desde: "2027-01-10", hasta: "2027-01-17", poliza: "POL-1", monto: "35,5", pax: ["pasaj001", "xxx"] }],
    esims: [{ proveedor: "Proveedor (ejemplo)", datos: "10 GB", dias: "15", codigo: "ESIM-1", pax: [] }] });
  assert.equal(datos.seguros[0].dias, 8);
  assert.deepEqual(datos.seguros[0].pax, ["pasaj001"]);
  assert.equal(datos.seguros[0].monto, 35.5);
  assert.equal(datos.esims[0].dias, 15);
  assert.equal(datos.esims[0].codigo, "ESIM-1");
});
test("secciones vacías quedan en lista vacía", () => {
  const { datos } = limpiarContenido("cotizacion", { ...base(), seguros: [{}], esims: [] });
  assert.deepEqual(datos.seguros, []); assert.deepEqual(datos.esims, []);
});
test("avisos claros", () => {
  assert.throws(() => limpiarContenido("cotizacion", { ...base(), seguros: [{ plan: "x" }] }), /aseguradora/);
  assert.throws(() => limpiarContenido("cotizacion", { ...base(), seguros: [{ aseguradora: "a", desde: "2027-01-10", hasta: "2027-01-09" }] }), /anterior/);
  assert.throws(() => limpiarContenido("cotizacion", { ...base(), esims: [{ datos: "5 GB" }] }), /proveedor/);
});
