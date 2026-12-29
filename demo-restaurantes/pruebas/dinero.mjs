// node pruebas/dinero.mjs
import assert from 'node:assert/strict';
import * as d from '../js/dinero.js';
const t = (a, b) => assert.deepEqual(a, b);
t(d.promedio(364, 377), 371); t(d.promedio(806, 754), 780);
t(d.leerCentavos('3,77'), 377); t(d.leerCentavos('3.77'), 377); t(d.leerCentavos('$1.250,5'), 125050); t(d.leerCentavos('1.250'), 125000); t(d.leerCentavos('12'), 1200); t(d.leerCentavos('abc'), null); t(d.leerCentavos('0,10'), 10);
t(d.leerTasa('298,1432'), 2981432);
t(d.usd(125050), '$1.250,50'); t(d.usd(5), '$0,05');
t(d.aBolivares(1086, 2981432), 323784); t(d.aBolivares(2226, 2981432), 663667);
t(d.descuento(338, 10), 34); t(d.descuento(390, 15), 59);
const a = { id: 'a', tamanos: [{ id: 'fam', precio: 806 }] }, b = { id: 'b', tamanos: [{ id: 'fam', precio: 754 }] };
t(d.precioMitades(a, b, 'fam', 'mayor'), 806); t(d.precioMitades(a, b, 'fam', 'promedio'), 780);
t(d.precioProducto(a, 'fam', [{ productos: ['a'], valor: 10 }, { productos: ['a'], valor: 20 }]).final, 645);
console.log('Cuentas de dinero: bien');
