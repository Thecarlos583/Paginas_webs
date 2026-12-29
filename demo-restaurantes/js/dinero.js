// Cuentas del negocio. Todo en enteros: dólares en centavos y tasa en diezmilésimas de bolívar.
// Reglas de redondeo (también en ESTADO.md):
//  - Mitad y mitad por promedio: el medio centavo sube (3,64 y 3,77 dan 3,71).
//  - Descuento en porcentaje: se redondea el descuento, el medio centavo sube.
//  - Bolívares: se convierte el total ya sumado en dólares, una sola vez.

export function promedio(a, b) { return Math.floor((a + b + 1) / 2); }
export function descuento(centavos, porcentaje) { return Math.floor((centavos * porcentaje + 50) / 100); }
export function aBolivares(centavos, tasaE4) { return Math.floor((centavos * tasaE4 + 5000) / 10000); }

function miles(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
export function decimal(centavos) {
  const n = Math.abs(centavos);
  return (centavos < 0 ? '-' : '') + miles(Math.trunc(n / 100)) + ',' + String(n % 100).padStart(2, '0');
}
export const usd = (c) => '$' + decimal(c);
export const bs = (c) => 'Bs ' + decimal(c);
export const tasaTexto = (e4) => 'Bs ' + decimal(Math.round(e4 / 100));

// Lee «3,77», «3.77», «$1.250,5» o «12» sin pasar por decimales sueltos. Devuelve null si no se entiende.
function enteroConDecimales(texto, decimales) {
  let s = String(texto ?? '').trim().replace(/[^\d.,]/g, '');
  if (!/\d/.test(s)) return null;
  const coma = s.lastIndexOf(','), punto = s.lastIndexOf('.');
  let sep = Math.max(coma, punto);
  if (coma === -1 && punto > -1 && /^\d{1,3}(\.\d{3})+$/.test(s)) sep = -1; // 1.250 son mil doscientos cincuenta
  const entera = (sep > -1 ? s.slice(0, sep) : s).replace(/\D/g, '') || '0';
  const resto = sep > -1 ? s.slice(sep + 1).replace(/\D/g, '') : '';
  if (entera.length > 7) return null;
  let n = Number(entera + resto.slice(0, decimales).padEnd(decimales, '0'));
  if (resto.length > decimales && resto[decimales] >= '5') n += 1;
  return n;
}
export const leerCentavos = (t) => enteroConDecimales(t, 2);
export const leerTasa = (t) => enteroConDecimales(t, 4);

/* ---------- Precios de una línea del pedido ---------- */
export const tamano = (p, id) => p.tamanos.find((t) => t.id === id) || p.tamanos[0];
export function precioExtra(extra, tamId) {
  const v = extra.precios[tamId];
  return Number.isInteger(v) ? v : Object.values(extra.precios)[0] || 0;
}
export function promoDe(productoId, promos) {
  return promos.filter((x) => x.productos.includes(productoId)).sort((a, b) => b.valor - a.valor)[0] || null;
}
export function precioProducto(p, tamId, promos = []) {
  const lista = tamano(p, tamId).precio;
  const promo = promoDe(p.id, promos);
  return { lista, final: promo ? lista - descuento(lista, promo.valor) : lista, promo };
}
// La mitad y mitad se calcula con precios de lista. Las promociones no se combinan con ella.
export function precioMitades(a, b, tamId, cobro) {
  const x = tamano(a, tamId).precio, y = tamano(b, tamId).precio;
  return cobro === 'promedio' ? promedio(x, y) : Math.max(x, y);
}
