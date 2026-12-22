import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

// 48zs: la factura en papel preimpreso se imprime en papel carta con la media carta adentro.
const CONF = JSON.parse(fs.readFileSync(new URL("../clientes/youtravel/config.json", import.meta.url), "utf8"));
const w = {};
vm.runInNewContext(fs.readFileSync(new URL("../src/cliente/pdf.js", import.meta.url), "utf8"), { window: w, location: { origin: "" }, Intl });
const P = Object.values(w).find((x) => x && x.armar);
const PT = 72 / 2.54, cerca = (a, b) => assert.ok(Math.abs(a - b) < 0.02, `${a} no es ${b}`);

const factura = (itinerario = "CCS - PZO") => ({
  tipo: "factura_servicio", numero: "FS-0000", emision: "2026-12-22",
  datos: { cliente: { nombre: "CLIENTE (ejemplo)", documento: "V-0", direccion: "Dirección", telefono: "0" }, viaje: { destino: "" },
    factura: { condicion: "Contado", forma_pago: "Contado", pasajeros: "", ruta: "A B", itinerario, tasa: 900, tasa_fecha: "2026-12-22",
      renglones: [{ codigo: "NAC", descripcion: "Boleto", alicuota: 8, cantidad: 1, precio: 10, monto: 10 }], subtotal: 10, exento: 0, iva: [{ alicuota: 8, base: 10, monto: 0.8 }], total: 10.8 } },
});

test("el contenido mide lo mismo en pantalla y en el papel, por cualquier entrada y con desplazamiento", () => {
  const v = P.medidasPre(CONF, { vista: true });
  cerca(v.papelAncho, 13.97); cerca(v.papelAncho - v.izq - v.der, 12.97);
  for (const entrada of ["izquierda", "centro", "derecha"]) for (const dx of [-3, 0, 3]) {
    const m = P.medidasPre(CONF, { entrada, dx });
    cerca(m.papelAncho, 21.59); cerca(m.papelAlto, 27.94);
    cerca(m.papelAncho - m.izq - m.der, 12.97);
    cerca(m.papelAlto - m.sup - m.inf, 14);
  }
});

test("la media carta queda donde entra la hoja: centro por defecto", () => {
  cerca(P.medidasPre(CONF, {}).ox, 3.81); cerca(P.medidasPre(CONF, {}).izq, 4.31);
  cerca(P.medidasPre(CONF, { entrada: "izquierda" }).ox, 0); cerca(P.medidasPre(CONF, { entrada: "derecha" }).ox, 7.62);
});

test("los números de factura y control se corren junto con la hoja", () => {
  const d = P.armar({ ...factura(), _pre: { num_factura: "1", num_control: "2" } }, CONF, 0);
  const x = d.content.filter((c) => c.absolutePosition).map((c) => c.absolutePosition.x / PT).sort((a, b) => a - b);
  cerca(x[0], 11.6 + 3.81); cerca(x[1], 12.1 + 3.81);
  cerca(d.pageSize.width / PT, 21.59);
  assert.ok(d.content.filter((c) => c.absolutePosition).every((c) => c.noWrap), "un número de 6 cifras no se parte en dos renglones");
});

test("una agencia sin papel_impresora sigue imprimiendo al tamaño de su hoja", () => {
  const c = structuredClone(CONF); delete c.factura_pagina.preimpresa.papel_impresora;
  const m = P.medidasPre(c, {}); cerca(m.papelAncho, 13.97); cerca(m.izq, 0.5); cerca(m.der, 0.5);
});

test("las flechas y símbolos pegados de un boleto no salen como cuadro", () => {
  const t = JSON.stringify(P.armar({ ...factura("CCS → PZO \u2708\uFE0F \uF0E0\t10:30 AÑO É"), _pre: {} }, CONF, 0).content);
  assert.ok(t.includes("CCS - PZO - - 10:30 AÑO É"), t.match(/CCS[^"]*/)[0]);
});
