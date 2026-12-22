import { test } from "node:test";
import assert from "node:assert/strict";
import { facturaLimpia, fraseRelacion } from "../src/factura.js";

const limpia = (factura) => facturaLimpia({ factura: { tasa: 1, ...factura } }, { nombre: "Cliente (ejemplo)" }).datos.factura;
const r = (alicuota, precio_usd, codigo = "X") => ({ codigo, descripcion: "Cargo de ejemplo", alicuota, cantidad: 1, precio_usd });

test("FS-0003: base 8 % y exento, total idéntico", () => {
  const f = limpia({ renglones: [r(8, 77315.08, "NAC"), r(0, 129509.09, "TAX")] });
  assert.deepEqual([f.subtotal, f.iva[0].base, f.iva[0].monto, f.exento, f.total], [206824.17, 77315.08, 6185.21, 129509.09, 213009.38]);
});

test("FS-0004: cuatro cargos al 16 %, total idéntico", () => {
  const f = limpia({ renglones: [r(16, 5000), r(16, 5000), r(16, 5000), r(16, 802.72)] });
  assert.deepEqual([f.subtotal, f.iva[0].monto, f.exento, f.total], [15802.72, 2528.44, 0, 18331.16]);
});

test("factura relacionada: frase de pago, anulación, frase a mano, observación y forma vieja", () => {
  assert.equal(fraseRelacion("FS-0003", "paga"), "Esta factura paga la factura N.º FS-0003");
  assert.equal(fraseRelacion("867-868", "paga"), "Esta factura paga las facturas N.º 867-868");
  assert.equal(fraseRelacion("FS-0001, FS-0002", "anula"), "Anula las facturas N.º FS-0001 y FS-0002");
  const renglones = [r(16, 10)];
  assert.equal(limpia({ renglones, fact_ref: "FS-0003", fact_rel: "paga", fact_obs: "Nota" }).fact_texto, "Esta factura paga la factura N.º FS-0003. Nota");
  assert.equal(limpia({ renglones, fact_ref: "FS-0003", fact_rel: "paga", fact_frase: "Paga la 3" }).fact_texto, "Paga la 3");
  assert.equal(limpia({ renglones, fact_ref: "FS-0003" }).fact_texto, "");
  assert.equal(limpia({ renglones, fact_rel: "paga" }).fact_texto, "");
});
