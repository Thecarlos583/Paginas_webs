// 48zm: las facturas llevan las siglas de aerolínea y ciudades cuando existen. Datos inventados.
import { test } from "node:test";
import assert from "node:assert/strict";
import { lineaVuelo, rutaDe } from "../src/factura.js";

const v = { aerolinea: "Laser Airlines", aerolinea_cod: "QL", numero: "123", origen: "Caracas", origen_cod: "CCS", destino: "Madrid", destino_cod: "MAD" };
test("linea y ruta con siglas", () => {
  assert.equal(lineaVuelo(v), "Laser Airlines (QL) 123  Caracas (CCS) - Madrid (MAD)");
  assert.equal(rutaDe([v]), "Caracas (CCS) - Madrid (MAD)");
});
test("sin siglas sale igual que antes", () => {
  assert.equal(lineaVuelo({ aerolinea: "X", origen: "A", destino: "B" }), "X  A - B");
});
