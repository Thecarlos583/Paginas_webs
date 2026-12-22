import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { facturaDesdeViaje } from "../src/factura.js";

const CONF = JSON.parse(fs.readFileSync(new URL("../clientes/youtravel/config.json", import.meta.url), "utf8"));
CONF.panel.separar_ejemplos = false; // estas pruebas trabajan con nombres «(ejemplo)»; el filtro se prueba en ejemplos.test.mjs
const cli = { id: 1, nombre: "Cliente de Ejemplo (ejemplo)", documento: "V-00000009", direccion: "", telefono: "" };

const proforma = {
  tipo: "proforma", numero: "261215-001",
  datos: { cliente: cli, viaje: { destino: "Destino de ejemplo" }, condicion_pago: "Contado", forma_pago: "Zelle", bs: { tasa: 900 },
    pasajeros: [{ id: 1, nombre: "UNO EJEMPLO", documento: "V-1" }, { id: 2, nombre: "DOS EJEMPLO", documento: "V-2" }, { id: 3, nombre: "TRES EJEMPLO", documento: "V-3" }],
    vuelos: [{ aerolinea: "AEROLINEA EJEMPLO", origen: "A", destino: "B", fecha: "2027-01-10" }], renglones: [{ codigo: "NAC", descripcion: "Boleto", cantidad: 3, precio: 100 }] },
};
const primera = (tipo, extra = {}) => ({
  id: 7, tipo, numero: tipo === "factura_fee" ? "FF-0001" : "FS-0001",
  datos: { cliente: { ...cli, nombre: "Razon Editada (ejemplo)", documento: "J-0000", direccion: "Direccion de ejemplo", telefono: "0414-0000000" },
    viaje: { destino: "" }, factura: { condicion: "Credito", forma_pago: "Transferencia", pasajeros: "UNO EJEMPLO  V-1\nDOS EJEMPLO  V-2\nTRES EJEMPLO  V-3", ruta: "A - B", itinerario: "A-B ejemplo", tasa: 910, renglones: [], ...extra } },
});

test("sin otra factura, los pasajeros salen de la proforma", () => {
  const r = facturaDesdeViaje("factura_fee", proforma, [proforma], null, CONF);
  assert.equal(r.factura.pasajeros.split("\n").length, 3);
  assert.equal(r.factura.forma_pago, "Zelle");
});

test("la segunda factura hereda receptor, condicion, forma de pago y pasajeros de la primera, desde la factura de cargos o la del proveedor", () => {
  for (const [primeraT, segundaT] of [["factura_fee", "factura_servicio"], ["factura_servicio", "factura_fee"]]) {
    const p = primera(primeraT);
    // Se parte desde la propia factura (origen) y tambien desde la proforma con la factura ya hecha en la cadena.
    for (const origen of [p, proforma]) {
      const r = facturaDesdeViaje(segundaT, origen, [proforma, p], null, CONF);
      assert.equal(r.cliente.nombre, "Razon Editada (ejemplo)");
      assert.equal(r.cliente.documento, "J-0000");
      assert.equal(r.cliente.direccion, "Direccion de ejemplo");
      assert.equal(r.cliente.telefono, "0414-0000000");
      assert.equal(r.factura.condicion, "Credito");
      assert.equal(r.factura.forma_pago, "Transferencia");
      assert.equal(r.factura.pasajeros, p.datos.factura.pasajeros, "mismos pasajeros, mismo orden y cantidad");
      assert.equal(r.factura.ruta, "A - B");
    }
  }
});

test("desde una factura suelta (sin proforma) la otra sale con los datos de la primera", () => {
  const p = primera("factura_servicio");
  const r = facturaDesdeViaje("factura_fee", p, [p], null, CONF);
  assert.equal(r.cliente.nombre, "Razon Editada (ejemplo)");
  assert.equal(r.factura.pasajeros.split("\n").length, 3);
  assert.equal(r.factura.tasa, 910);
});

test("si la otra factura no trae pasajeros, quedan los de la proforma", () => {
  const p = primera("factura_fee", { pasajeros: "" });
  const r = facturaDesdeViaje("factura_servicio", proforma, [proforma, p], null, CONF);
  assert.equal(r.factura.pasajeros.split("\n").length, 3);
});
