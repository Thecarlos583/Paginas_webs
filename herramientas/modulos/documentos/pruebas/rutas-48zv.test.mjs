// 48zv: etiquetas de las rutas en la factura y el desplazamiento vertical de 7 mm para todos los equipos.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const leer = (r) => fs.readFileSync(new URL(r, import.meta.url), "utf8");
const conf = JSON.parse(leer("../clientes/youtravel/config.json"));
const w = {};
vm.runInNewContext(leer("../src/cliente/pdf.js"), { window: w, location: { origin: "" }, Intl });

// Las funciones de verdad de app.js que guardan y leen los ajustes de impresión de cada equipo.
const app = leer("../src/cliente/app.js");
const trozo = app.slice(app.indexOf('var CLAVE_PRE = "yt_preimpresa";'), app.indexOf("// Números de factura y de control"));
function equipo(guardado) {
  const caja = new Map(guardado ? [["yt_preimpresa", JSON.stringify(guardado)]] : []);
  const ctx = { localStorage: { getItem: (k) => caja.get(k) ?? null, setItem: (k, v) => caja.set(k, v) } };
  vm.runInNewContext(trozo, ctx);
  return { dy: (c = conf) => w.DocPDF.medidasPre(c, ctx.ajustesPre()).dy, guardar: (x) => ctx.guardarPre(x), vista: () => w.DocPDF.medidasPre(conf, { ...ctx.ajustesPre(), vista: true }).dy };
}

test("sin nada guardado: 7 mm; una agencia sin el dato sigue en 0; la vista en pantalla no se corre", () => {
  assert.equal(equipo().dy(), 7);
  const otra = structuredClone(conf); delete otra.factura_pagina.preimpresa.desplazamiento_vertical_mm;
  assert.equal(equipo().dy(otra), 0);
  assert.equal(equipo().vista(), 0);
});

test("un 0 guardado de antes pasa a 7 una sola vez; un 0 puesto después se respeta", () => {
  const e = equipo({ v: 2, dx: 0, dy: 0 });
  assert.equal(e.dy(), 7);
  e.guardar({ dy: 0 });
  assert.equal(e.dy(), 0);
  e.guardar({ dy: null });
  assert.equal(e.dy(), 7, "«Volver a los valores de la hoja» deja 7");
});

test("el equipo que ya tiene 7 imprime con 7, no con 14, y el margen de arriba no cambia", () => {
  assert.equal(equipo({ v: 2, dy: 7 }).dy(), 7);
  const m = w.DocPDF.medidasPre(conf, { dy: 7 }), n = w.DocPDF.medidasPre(conf, {});
  assert.deepEqual([n.sup, n.inf, n.arriba], [m.sup, m.inf, 4.2]);
});

test("cualquier otro valor guardado no se toca", () => {
  for (const dy of [4, -3, 12.5]) assert.equal(equipo({ v: 2, dy }).dy(), dy);
});

const filas = (factura) => {
  const d = { tipo: "factura_servicio", numero: "FS-0001", emision: "2026-12-23", datos: { cliente: { nombre: "Cliente (ejemplo)" }, viaje: {}, factura: { renglones: [], iva: [], ...factura } } };
  const out = [];
  (function ver(x) {
    if (Array.isArray(x)) {
      if (x[0] && x[1] && typeof x[0].text === "string" && x[1].colSpan === 5 && /^(Rutas?( \d+)?|Itinerario):?$/.test(x[0].text.trim())) out.push(x[0].text.trim().replace(/:$/, "") + ": " + x[1].text);
      x.forEach(ver);
    } else if (x && typeof x === "object") Object.values(x).forEach(ver);
  })(w.DocPDF.armar(d, conf, {}).content);
  return out;
};
const it = "CCS - PZO - 11/01/2027 Salida: 10:30 AM Llegada: 11:30 AM 11/01/2027";
const ida = { origen: "Caracas", origen_cod: "CCS", destino: "Puerto Ordaz", destino_cod: "PZO", itinerario: it, linea: "CARACAS (CCS) - PUERTO ORDAZ (PZO)" };

test("una ruta: «Rutas», sin siglas, con su itinerario debajo (aunque se haya guardado con el 48zu)", () => {
  assert.deepEqual(filas({ rutas: [ida] }), ["Rutas: CARACAS - PUERTO ORDAZ", "Itinerario: " + it]);
});

test("dos rutas: «Ruta 1» y «Ruta 2»; la factura de antes sale como siempre", () => {
  const vuelta = { origen: "Puerto Ordaz", origen_cod: "PZO", destino: "Caracas", destino_cod: "CCS", itinerario: "PZO - CCS" };
  assert.deepEqual(filas({ rutas: [ida, vuelta] }), ["Ruta 1: CARACAS - PUERTO ORDAZ", "Itinerario: " + it, "Ruta 2: PUERTO ORDAZ - CARACAS", "Itinerario: PZO - CCS"]);
  assert.deepEqual(filas({ ruta: "CARACAS (CCS) PZO", itinerario: "como estaba" }), ["Rutas: CARACAS (CCS) PZO", "Itinerario: como estaba"]);
});
