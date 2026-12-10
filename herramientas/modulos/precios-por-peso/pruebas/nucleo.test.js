// Prueba del núcleo: node nucleo.test.js
var assert = require("assert");
var N = require("../precios-por-peso.js");
var datos = { simbolo: "$", temporada: "alta", productos: [
  { id: "camaron", nombre: "Camarón", precio: 18 },
  { id: "calamar", nombre: "Calamar", precio: null },
  { id: "langosta", nombre: "Langosta", temporadas: { alta: 45, baja: 35 } } ] };
var pedido = { camaron: 2, langosta: 1.5, calamar: 1 };
var c = N.calcular(pedido, datos);
assert.strictEqual(c.total, 36 + 67.5);
assert.strictEqual(c.pendientes, 1);
var m = N.mensaje(c, "Restaurant Yaneth J&H");
console.log(m);
assert(m.indexOf("Camarón: 2 kg a $18,00 el kilo = $36,00") > -1);
assert(m.indexOf("Langosta (temporada alta): 1,5 kg a $45,00 el kilo = $67,50") > -1);
assert(m.indexOf("Calamar: 1 kg, precio por confirmar") > -1);
assert(m.indexOf("Total estimado: $103,50 (no incluye el producto con precio por confirmar).") > -1);
datos.temporada = "baja";
c = N.calcular(pedido, datos);
assert.strictEqual(c.total, 36 + 52.5);
assert.strictEqual(N.parseKilos("1,5"), 1.5); assert.strictEqual(N.parseKilos("abc"), null);
assert.strictEqual(N.parseKilos("0"), null); assert.strictEqual(N.parseKilos("-1"), null); assert.strictEqual(N.parseKilos("101"), null);
assert.strictEqual(N.dinero(1234.5), "$1.234,50");
assert.strictEqual(N.fechaLarga("2026-12-09"), "9 de diciembre de 2026");
console.log("OK");
