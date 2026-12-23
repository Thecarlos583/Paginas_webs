// 48zu: varias rutas, aerolínea con razón social y RIF, varias formas de pago. Todos los datos son inventados.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { api } from "../src/api.js";
import { limpiarContenido } from "../src/contenido.js";
import { facturaDesdeViaje } from "../src/factura.js";
import { hashClave } from "../src/util.js";
import { nuevaBase } from "./d1-local.mjs";

const CONF = JSON.parse(fs.readFileSync(new URL("../clientes/youtravel/config.json", import.meta.url), "utf8"));
CONF.panel.separar_ejemplos = false; // estas pruebas trabajan con nombres «(ejemplo)»
const w = {};
vm.runInNewContext(fs.readFileSync(new URL("../src/cliente/pdf.js", import.meta.url), "utf8"), { window: w, location: { origin: "" }, Intl });
const P = Object.values(w).find((x) => x && x.armar);

const IDA = { origen: "Caracas", origen_cod: "CCS", destino: "Puerto Ordaz", destino_cod: "PZO", itinerario: "CCS - PZO 10JAN 0800 0910" };
const VUELTA = { origen: "Puerto Ordaz", origen_cod: "PZO", destino: "Caracas", destino_cod: "CCS", itinerario: "PZO - CCS 15JAN 1700 1810" };
const factura = (extra = {}) => ({
  cliente: { nombre: "Cliente Uno (ejemplo)", documento: "V-00000001", direccion: "Calle de ejemplo", telefono: "0414-000-0001" },
  viaje: { destino: "" },
  factura: { tasa: 100, tasa_fecha: "2026-12-23", condicion: "Contado", forma_pago: "Zelle", pasajeros: "UNO EJEMPLO  V-1",
    renglones: [{ codigo: "NAC", descripcion: "Boleto", alicuota: 8, cantidad: 1, precio_usd: 50 }], ...extra },
});
// Las filas «Rutas» e «Itinerario» tal como van al PDF, en orden.
const filasDe = (datos, pre) => {
  const d = P.armar({ tipo: "factura_servicio", numero: "FS-0000", emision: "2026-12-23", datos, ...(pre ? { _pre: {} } : {}) }, CONF, 0);
  const tabla = d.content.find((c) => c.table && c.table.headerRows).table.body;
  return [...tabla.filter((f) => ["Rutas", "Itinerario"].includes(f[0].text)).map((f) => f[0].text + ": " + f[1].text)]; // otro «realm» (vm): se copia
};

test("una ruta: sale en mayúsculas con sus siglas y se sigue llenando ruta e itinerario como texto", () => {
  const { datos } = limpiarContenido("factura_servicio", factura({ rutas: [IDA] }));
  assert.equal(datos.factura.ruta, "CARACAS (CCS) - PUERTO ORDAZ (PZO)");
  assert.equal(datos.factura.itinerario, IDA.itinerario);
  assert.equal(datos.factura.rutas.length, 1);
  assert.deepEqual(filasDe(datos), ["Rutas: CARACAS (CCS) - PUERTO ORDAZ (PZO)", "Itinerario: " + IDA.itinerario]);
});

test("dos rutas: cada una con su itinerario debajo, en orden, en PDF completo y en papel preimpreso", () => {
  const { datos, total } = limpiarContenido("factura_servicio", factura({ rutas: [IDA, VUELTA] }));
  const esperado = ["Rutas: CARACAS (CCS) - PUERTO ORDAZ (PZO)", "Itinerario: " + IDA.itinerario, "Rutas: PUERTO ORDAZ (PZO) - CARACAS (CCS)", "Itinerario: " + VUELTA.itinerario];
  assert.deepEqual(filasDe(datos), esperado);
  assert.deepEqual(filasDe(datos, true), esperado);
  assert.equal(datos.factura.itinerario, IDA.itinerario + "\n" + VUELTA.itinerario);
  assert.equal(total, limpiarContenido("factura_servicio", factura({ rutas: [IDA] })).total, "las rutas no cambian los montos");
});

test("una factura de antes, sin lista de rutas, sale igual: mismo texto y sin claves nuevas", () => {
  const vieja = factura({ ruta: "CARACAS PUERTO ORDAZ", itinerario: "linea uno\nlinea dos", proveedor: "Proveedor (ejemplo)", proveedor_rif: "J-0" });
  const { datos } = limpiarContenido("factura_servicio", vieja);
  assert.ok(!("rutas" in datos.factura) && !("aerolinea" in datos.factura));
  assert.equal(datos.factura.ruta, "CARACAS PUERTO ORDAZ");
  assert.equal(datos.factura.itinerario, "linea uno\nlinea dos");
  assert.deepEqual(filasDe(datos), ["Rutas: CARACAS PUERTO ORDAZ", "Itinerario: linea uno\nlinea dos"]);
  // Guardar otra vez lo mismo no cambia nada.
  assert.deepEqual(limpiarContenido("factura_servicio", { ...datos, factura: { ...datos.factura, renglones: datos.factura.renglones } }).datos, datos);
});

test("varias formas de pago se guardan completas", () => {
  const todas = "Bolívares en efectivo, Transferencia, Pago móvil, Zelle, Divisas en efectivo, Binance USDT";
  assert.equal(limpiarContenido("factura_servicio", factura({ forma_pago: todas })).datos.factura.forma_pago, todas);
  assert.deepEqual(CONF.listas.factura_condicion, ["Contado", "Crédito", "Cashea"]);
  assert.equal(CONF.listas.factura_forma_pago.join(", "), todas);
});

test("desde el viaje: cada vuelo de la aerolínea llega como una ruta, y la factura relacionada las hereda", () => {
  const vuelos = [
    { aerolinea: "Laser Airlines", origen: "Caracas", origen_cod: "CCS", destino: "Puerto Ordaz", destino_cod: "PZO" },
    { aerolinea: "Avior Airlines", origen: "Caracas", origen_cod: "CCS", destino: "Porlamar", destino_cod: "PMV" },
    { aerolinea: "Laser Airlines", origen: "Puerto Ordaz", origen_cod: "PZO", destino: "Caracas", destino_cod: "CCS" },
  ];
  const proforma = { id: 1, tipo: "proforma", numero: "261223-01", datos: { cliente: factura().cliente, viaje: {}, vuelos, renglones: [] } };
  const r = facturaDesdeViaje("factura_servicio", proforma, [proforma], null, CONF);
  assert.equal(r.factura.aerolinea, "Laser Airlines");
  assert.deepEqual(r.factura.rutas.map((x) => x.origen_cod + "-" + x.destino_cod), ["CCS-PZO", "PZO-CCS"]);
  assert.match(r.factura.rutas[0].itinerario, /^Laser Airlines {2}Caracas \(CCS\)/);
  // La de cargos hecha primero, con un texto escrito a mano: manda ese texto sobre las rutas del viaje.
  const fee = { id: 2, tipo: "factura_fee", numero: "FF-0001", datos: { cliente: factura().cliente, factura: { ruta: "A MANO", itinerario: "a mano" } } };
  const s = facturaDesdeViaje("factura_servicio", proforma, [proforma, fee], null, CONF);
  assert.ok(!s.factura.rutas);
  assert.equal(s.factura.ruta, "A MANO");
});

/* ---------- contra la API: catálogo y facturas por aerolínea ---------- */

const db = nuevaBase();
const env = { DOCUMENTOS: db };
const cookies = {};
async function llamar(metodo, ruta, cuerpo, quien = "ase") {
  const h = { "x-panel": "1", "cf-connecting-ip": "10.0.0.9" };
  if (cookies[quien]) h.cookie = cookies[quien];
  if (cuerpo !== undefined) h["content-type"] = "application/json";
  const r = await api(new Request("https://panel.test" + ruta, { method: metodo, headers: h, body: cuerpo && JSON.stringify(cuerpo) }), env, ruta.split("?")[0], CONF);
  return { estado: r.status, datos: await r.json().catch(() => ({})), cabeceras: r.headers };
}
const aerolinea = async (nombre) => (await llamar("GET", "/api/admin/catalogos")).datos.aerolineas.find((x) => x.nombre === nombre);
const guardada = async (id) => (await llamar("GET", "/api/admin/documentos/" + id)).datos.documento.datos.factura;
const crear = async (extra) => (await llamar("POST", "/api/admin/documentos", { tipo: "factura_servicio", contenido: factura(extra) })).datos;

before(async () => {
  for (const [u, rol] of [["adm", "admin"], ["ase", "asesor"]]) {
    db.sqlite.prepare("INSERT INTO usuarios (usuario, nombre, rol, clave, activo, creado) VALUES (?, ?, ?, ?, 1, ?)").run(u, u, rol, await hashClave("clave-de-prueba-1", 1000), Date.now());
    const r = await llamar("POST", "/api/admin/entrar", { usuario: u, clave: "clave-de-prueba-1" }, "nadie");
    cookies[u] = r.cabeceras.get("set-cookie").split(";")[0];
  }
});

test("la razón social y el RIF se aprenden la primera vez y después no se pisan", async () => {
  assert.equal((await aerolinea("Laser Airlines")).rif, undefined, "empiezan vacíos");
  const a = await crear({ aerolinea: "Laser Airlines", proveedor: "LASER (EJEMPLO), C.A.", proveedor_rif: "J-00000000-1" });
  assert.equal((await aerolinea("Laser Airlines")).razon_social, "LASER (EJEMPLO), C.A.");
  assert.equal((await aerolinea("Laser Airlines")).rif, "J-00000000-1");
  const b = await crear({ aerolinea: "Laser Airlines", proveedor: "OTRA RAZÓN (EJEMPLO)", proveedor_rif: "J-99999999-9" });
  assert.equal((await aerolinea("Laser Airlines")).rif, "J-00000000-1", "el catálogo no se pisa");
  assert.equal((await guardada(b.id)).proveedor, "OTRA RAZÓN (EJEMPLO)", "en esa factura vale lo escrito");
  assert.equal((await guardada(a.id)).aerolinea, "Laser Airlines");
});

test("sin razón social propia no se aprende el nombre; un proveedor cualquiera no entra al catálogo", async () => {
  await crear({ aerolinea: "Avior Airlines", proveedor: "Avior Airlines", proveedor_rif: "" });
  assert.equal((await aerolinea("Avior Airlines")).razon_social, undefined);
  const antes = (await llamar("GET", "/api/admin/catalogos")).datos.aerolineas.length;
  await crear({ proveedor: "Hotel (ejemplo)", proveedor_rif: "J-1" });
  assert.equal((await llamar("GET", "/api/admin/catalogos")).datos.aerolineas.length, antes);
});

test("solo el Administrador cambia los datos de una aerolínea, y al renombrarla no se pierden", async () => {
  const cambio = { tipo: "aerolineas", codigo_anterior: "QL", nombre: "Laser Airlines", codigo: "QL", rif: "J-22222222-2" };
  assert.equal((await llamar("PUT", "/api/admin/catalogos", cambio)).estado, 403);
  assert.equal((await llamar("PUT", "/api/admin/catalogos", cambio, "adm")).estado, 200);
  assert.equal((await aerolinea("Laser Airlines")).rif, "J-22222222-2");
  await llamar("PUT", "/api/admin/catalogos", { tipo: "aerolineas", codigo_anterior: "QL", nombre: "Laser Airlines", codigo: "QL" }, "adm");
  assert.equal((await aerolinea("Laser Airlines")).razon_social, "LASER (EJEMPLO), C.A.");
  // Un asesor agrega una aerolínea, pero sin fijarle datos.
  await llamar("POST", "/api/admin/catalogos", { tipo: "aerolineas", nombre: "Nueva (ejemplo)", codigo: "ZZ", rif: "J-3" });
  assert.equal((await aerolinea("Nueva (ejemplo)")).rif, undefined);
});

test("facturas por aerolínea: con la razón social puesta no se hacen dos veces, y las de antes se siguen reconociendo", async () => {
  const proforma = await llamar("POST", "/api/admin/documentos", { tipo: "proforma", contenido: {
    formato: 2, cliente: { nombre: "Familia (ejemplo)", documento: "V-2" }, viaje: { destino: "Destino de ejemplo", adultos: 1 },
    pasajeros: [{ id: "paxejemplo1", nombre: "UNO EJEMPLO" }],
    vuelos: [{ aerolinea: "Laser Airlines", origen: "Caracas", destino: "Puerto Ordaz" }, { aerolinea: "Conviasa", origen: "Puerto Ordaz", destino: "Caracas" }],
    renglones: [{ codigo: "NAC", descripcion: "Boleto", cantidad: 1, precio: 100 }] } });
  const id = proforma.datos.id;
  // Una factura de antes: solo con el nombre en el proveedor.
  const vieja = factura({ proveedor: "Conviasa" });
  assert.equal((await llamar("POST", "/api/admin/documentos", { tipo: "factura_servicio", origen_id: id, contenido: vieja })).estado, 200);
  const previa = (await llamar("GET", `/api/admin/documentos/${id}/facturas`)).datos;
  const laser = previa.bloques.find((b) => b.aerolinea === "Laser Airlines"), conviasa = previa.bloques.find((b) => b.aerolinea === "Conviasa");
  assert.ok(conviasa.hecha, "la de antes se reconoce");
  assert.equal(laser.razon_social, "LASER (EJEMPLO), C.A.");
  assert.equal(laser.proveedor_rif, "J-22222222-2");
  const pedido = { tasa: 100, tasa_fecha: "2026-12-23", bloques: previa.bloques.map((b) => ({ ...b, pax: b.pax.map((p) => ({ ...p, precio_usd: 50 })) })), fee: [] };
  const primera = (await llamar("POST", `/api/admin/documentos/${id}/facturas`, pedido)).datos;
  assert.equal(primera.creadas.length, 1);
  const f = await guardada(primera.creadas[0].id);
  assert.equal(f.proveedor, "LASER (EJEMPLO), C.A.");
  assert.equal(f.aerolinea, "Laser Airlines");
  assert.equal(f.rutas.length, 1);
  assert.equal((await llamar("POST", `/api/admin/documentos/${id}/facturas`, pedido)).datos.creadas.length, 0, "no se repite");
});
