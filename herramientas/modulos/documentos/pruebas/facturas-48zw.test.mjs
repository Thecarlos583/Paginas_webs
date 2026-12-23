// 48zw: «Factura asociada a Nro» en renglón propio bajo la tasa. Todos los datos son inventados.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { limpiarContenido } from "../src/contenido.js";
import { fraseRelacion } from "../src/factura.js";

const CONF = JSON.parse(fs.readFileSync(new URL("../clientes/youtravel/config.json", import.meta.url), "utf8"));
const w = {};
vm.runInNewContext(fs.readFileSync(new URL("../src/cliente/pdf.js", import.meta.url), "utf8"), { window: w, location: { origin: "" }, Intl });
const P = Object.values(w).find((x) => x && x.armar);
const TASA = CONF.etiquetas_factura.tasa;

const fee = (extra = {}) => ({
  cliente: { nombre: "Cliente Uno (ejemplo)", documento: "V-00000001", direccion: "Calle de ejemplo", telefono: "0414-000-0001" },
  viaje: { destino: "" },
  factura: { tasa: 100, tasa_fecha: "2026-12-23", condicion: "Contado", forma_pago: "Zelle", pasajeros: "UNO EJEMPLO  V-1",
    renglones: [{ codigo: "SEBN", descripcion: "Cargo de ejemplo", alicuota: 16, cantidad: 1, precio_usd: 10 }], fact_rel: "paga", ...extra },
});
// La tabla de cargos del PDF, como texto por fila (se copia: viene de otro «realm», el de vm).
const tabla = (datos, extra = {}) => {
  const d = P.armar({ tipo: "factura_fee", numero: "FF-0000", emision: "2026-12-23", datos, ...extra }, CONF, 0);
  return d.content.find((c) => c.table && c.table.headerRows).table.body;
};
const textos = (filas) => [...filas].map((f) => [...f].map((c) => String(c.text || "")).filter(Boolean).join(" | "));
const guardar = (extra) => limpiarContenido("factura_fee", fee(extra)).datos;

function renglonPropio(datos, frase) {
  for (const extra of [{}, { _pre: {} }, { _pre: {}, _corta: true }]) {
    const filas = tabla(datos, extra), ultima = filas[filas.length - 1];
    assert.equal(ultima[0].text, frase);
    assert.equal(ultima[0].colSpan, 6, "a todo el ancho de la tabla");
    assert.equal(filas[filas.length - 2][0].text, TASA, "justo debajo de la tasa");
    assert.equal(filas[1][1].text, "Cargo de ejemplo", "el concepto del primer cargo queda limpio");
    assert.equal(textos(filas).join("\n").split(frase).length, 2, "sale una sola vez");
  }
}

test("con una factura: «Factura asociada a Nro», en su renglón, completo y preimpreso", () => {
  const datos = guardar({ fact_ref: "FS-0009" });
  assert.equal(datos.factura.fact_v, 2);
  renglonPropio(datos, "Factura asociada a Nro: FS-0009");
});

test("con tres: «Nros», completos y en orden aunque se escriban revueltos", () => {
  renglonPropio(guardar({ fact_ref: "FS-0011, FS-0009 y FS-0010" }), "Factura asociada a Nros: FS-0009, FS-0010, FS-0011");
  assert.equal(fraseRelacion("FS-10000; FS-9999", "paga"), "Factura asociada a Nros: FS-9999, FS-10000");
});

test("sin factura relacionada no sale nada ni queda hueco", () => {
  const datos = guardar({ fact_ref: "" });
  assert.ok(!("fact_v" in datos.factura));
  const filas = tabla(datos);
  assert.equal(filas[filas.length - 1][0].text, TASA);
});

test("«anula» conserva su texto y baja al mismo renglón; frase a mano y observación también", () => {
  renglonPropio(guardar({ fact_ref: "FS-0001, FS-0002", fact_rel: "anula" }), "Anula las facturas N.º FS-0001 y FS-0002");
  renglonPropio(guardar({ fact_ref: "FS-0009", fact_frase: "Paga la nueve (ejemplo)", fact_obs: "Nota de ejemplo" }), "Paga la nueve (ejemplo). Nota de ejemplo");
  renglonPropio(guardar({ fact_ref: "FS-0009", fact_obs: "Nota de ejemplo" }), "Factura asociada a Nro: FS-0009. Nota de ejemplo");
});

test("una factura guardada antes sale idéntica: nota en el primer cargo y sin renglón nuevo", () => {
  const nueva = guardar({ fact_ref: "FS-0009" });
  const vieja = structuredClone(nueva);
  delete vieja.factura.fact_v;
  vieja.factura.fact_texto = "Esta factura paga la factura N.º FS-0009";
  for (const extra of [{}, { _pre: {} }]) {
    const filas = tabla(vieja, extra);
    assert.equal(filas[1][1].text, "Cargo de ejemplo   Esta factura paga la factura N.º FS-0009");
    assert.equal(filas[filas.length - 1][0].text, TASA);
  }
  assert.equal(tabla(vieja, { _pre: {}, _corta: true })[1][1].text, "Cargo de ejemplo   FACT Nº FS-0009");
  // Las de antes del 48ze (sin tipo de relación) siguen con «FACT Nº».
  delete vieja.factura.fact_texto;
  assert.equal(tabla(vieja)[1][1].text, "Cargo de ejemplo   FACT Nº FS-0009");
});

test("al editarla y guardarla pasa al formato nuevo, respetando la frase escrita a mano", () => {
  const sinFrase = guardar({ fact_ref: "FS-0009", fact_frase: "" });
  assert.equal(sinFrase.factura.fact_texto, "Factura asociada a Nro: FS-0009");
  const aMano = guardar({ fact_ref: "FS-0009", fact_frase: "Esta factura paga la nueve" });
  assert.equal(aMano.factura.fact_texto, "Esta factura paga la nueve");
  assert.equal(aMano.factura.fact_v, 2);
});
