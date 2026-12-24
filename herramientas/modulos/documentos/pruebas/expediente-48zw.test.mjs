// 48zw: varias Factura 1 en un expediente y una sola de fee. Todos los datos son inventados.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { api } from "../src/api.js";
import { unirPasajeros } from "../src/factura.js";
import { hashClave } from "../src/util.js";
import { nuevaBase } from "./d1-local.mjs";

const CONF = JSON.parse(fs.readFileSync(new URL("../clientes/youtravel/config.json", import.meta.url), "utf8"));
CONF.panel.separar_ejemplos = false; // estas pruebas trabajan con nombres «(ejemplo)»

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
before(async () => {
  for (const [u, rol] of [["adm", "admin"], ["ase", "asesor"], ["otro", "asesor"]]) {
    db.sqlite.prepare("INSERT INTO usuarios (usuario, nombre, rol, clave, activo, creado) VALUES (?, ?, ?, ?, 1, ?)").run(u, u, rol, await hashClave("clave-de-prueba-1", 1000), Date.now());
    const r = await llamar("POST", "/api/admin/entrar", { usuario: u, clave: "clave-de-prueba-1" }, "nadie");
    cookies[u] = r.cabeceras.get("set-cookie").split(";")[0];
  }
});

const PAX = ["UNO EJEMPLO  V-1", "DOS EJEMPLO  V-2", "SIN CEDULA EJEMPLO"];
const fs1 = (aerolinea, boleto = "1") => ({
  cliente: { nombre: "Familia (ejemplo)", documento: "V-00000002" }, viaje: { destino: "" },
  factura: { tasa: 100, tasa_fecha: "2026-12-23", condicion: "Contado", forma_pago: "Zelle", aerolinea, proveedor: aerolinea,
    pasajeros: PAX.map((l) => l + "  Boleto " + boleto).join("\n"),
    renglones: [{ codigo: "NAC", descripcion: "Boleto", alicuota: 8, cantidad: 1, precio_usd: 50 }] },
});
const ver = async (id) => (await llamar("GET", "/api/admin/documentos/" + id)).datos;
const otra = (origen, aerolinea, mas = {}, boleto) => llamar("POST", "/api/admin/documentos",
  { tipo: "factura_servicio", origen_id: origen, contenido: fs1(aerolinea, boleto), otra: true, envio: "e-" + aerolinea, ...mas });
const activas = (cadena, tipo = "factura_servicio") => db.sqlite.prepare("SELECT COUNT(*) AS n FROM documentos WHERE cadena_id = ? AND tipo = ? AND estado = 'activo'").get(cadena, tipo).n;
const contador = () => db.sqlite.prepare("SELECT n FROM contadores WHERE tipo = 'factura_servicio'").get().n;
let primera, ids;

test("tres Factura 1 en el mismo expediente, cada una con su número", async () => {
  primera = (await llamar("POST", "/api/admin/documentos", { tipo: "factura_servicio", contenido: fs1("Laser Airlines", "111") })).datos;
  const b = (await otra(primera.id, "Avior Airlines", {}, "222")).datos;
  // La tercera se agrega desde la segunda: cae en el mismo expediente.
  const c = (await otra(b.id, "Conviasa", {}, "333")).datos;
  ids = [primera.id, b.id, c.id];
  const docs = [];
  for (const id of ids) docs.push((await ver(id)).documento);
  assert.equal(new Set(docs.map((d) => d.cadena_id)).size, 1);
  assert.equal(new Set(docs.map((d) => d.numero)).size, 3);
  assert.equal(activas(primera.id), 3);
  const cadena = (await ver(c.id)).cadena;
  assert.deepEqual(cadena.map((x) => [x.aerolinea, x.total]), [["Laser Airlines", 5400], ["Avior Airlines", 5400], ["Conviasa", 5400]]);
});

test("sin el botón sigue habiendo una sola activa: se devuelve la que ya existe", async () => {
  const r = (await llamar("POST", "/api/admin/documentos", { tipo: "factura_servicio", origen_id: primera.id, contenido: fs1("Rutaca") })).datos;
  assert.equal(r.existia, true);
  assert.equal(activas(primera.id), 3);
});

test("dos toques seguidos no crean dos facturas ni gastan un número", async () => {
  const antes = contador();
  const [a, b] = await Promise.all([otra(primera.id, "Rutaca"), otra(primera.id, "Rutaca")]);
  assert.equal(a.datos.id, b.datos.id);
  assert.equal((await otra(primera.id, "Rutaca")).datos.id, a.datos.id, "y el reintento tampoco");
  assert.equal(activas(primera.id), 4);
  assert.equal(contador(), antes + 1);
  await llamar("POST", `/api/admin/documentos/${a.datos.id}/anular`, {});
});

test("la misma aerolínea: pregunta antes de guardar y, si se confirma, guarda", async () => {
  const r = (await otra(primera.id, "Avior Airlines", { envio: "segunda-vez" })).datos;
  assert.equal(r.repetida.aerolinea, "Avior Airlines");
  assert.ok(r.repetida.numero);
  assert.equal(activas(primera.id), 3, "todavía no se guardó");
  const s = (await otra(primera.id, "Avior Airlines", { envio: "segunda-vez", confirmada: true })).datos;
  assert.ok(s.id && !s.repetida);
  assert.equal(activas(primera.id), 4);
  await llamar("POST", `/api/admin/documentos/${s.id}/anular`, {});
});

test("la del fee sale desde cualquiera con las tres asociadas y los pasajeros sin repetir", async () => {
  const numeros = [];
  for (const id of ids) numeros.push((await ver(id)).documento.numero);
  for (const id of ids) {
    const f = (await llamar("GET", `/api/admin/documentos/${id}/factura?tipo=factura_fee`)).datos.contenido.factura;
    assert.deepEqual(f.fact_ref.split(", "), numeros);
    assert.deepEqual(f.pasajeros.split("\n"), PAX.map((l) => l + "  Boleto 111, 222, 333"));
  }
});

test("la del fee sigue siendo una sola, también con el botón, y se imprime con las tres", async () => {
  const contenido = (await llamar("GET", `/api/admin/documentos/${ids[1]}/factura?tipo=factura_fee`)).datos.contenido;
  contenido.factura.renglones = contenido.factura.renglones.map((x) => ({ ...x, precio_usd: 5 }));
  const a = (await llamar("POST", "/api/admin/documentos", { tipo: "factura_fee", origen_id: ids[1], contenido })).datos;
  const b = (await llamar("POST", "/api/admin/documentos", { tipo: "factura_fee", origen_id: ids[2], contenido, otra: true, envio: "x" })).datos;
  assert.equal(b.existia, true);
  assert.equal(b.id, a.id);
  const numeros = [];
  for (const id of ids) numeros.push((await ver(id)).documento.numero);
  assert.equal((await ver(a.id)).documento.datos.factura.fact_texto, "Factura asociada a Nros: " + numeros.join(", "));
});

test("un asesor no agrega facturas en el expediente de otro", async () => {
  const r = await llamar("POST", "/api/admin/documentos", { tipo: "factura_servicio", origen_id: primera.id, contenido: fs1("Estelar"), otra: true, envio: "ajeno" }, "otro");
  assert.equal(r.estado, 404);
});

test("«Generar facturas» no duplica las que ya hay, tampoco las agregadas a mano", async () => {
  const proforma = (await llamar("POST", "/api/admin/documentos", { tipo: "proforma", contenido: {
    formato: 2, cliente: { nombre: "Grupo (ejemplo)", documento: "V-3" }, viaje: { destino: "Destino de ejemplo", adultos: 1 },
    pasajeros: [{ id: "paxejemplo1", nombre: "UNO EJEMPLO" }],
    vuelos: [{ aerolinea: "Laser Airlines", origen: "Caracas", destino: "Puerto Ordaz" }, { aerolinea: "Conviasa", origen: "Puerto Ordaz", destino: "Caracas" }],
    renglones: [{ codigo: "NAC", descripcion: "Boleto", cantidad: 1, precio: 100 }] } })).datos;
  const ruta = `/api/admin/documentos/${proforma.id}/facturas`;
  const pedido = async () => {
    const p = (await llamar("GET", ruta)).datos;
    return { tasa: 100, tasa_fecha: "2026-12-23", bloques: p.bloques.map((b) => ({ ...b, pax: b.pax.map((x) => ({ ...x, precio_usd: 50 })) })), fee: p.fee.map((x) => ({ ...x, precio_usd: 2 })) };
  };
  const creadas = (await llamar("POST", ruta, await pedido())).datos.creadas;
  assert.equal(creadas.length, 3);
  const extra = (await llamar("POST", "/api/admin/documentos", { tipo: "factura_servicio", origen_id: creadas[0].id, contenido: fs1("Avior Airlines"), otra: true, envio: "g1" })).datos;
  assert.ok(extra.id && !extra.existia);
  assert.equal((await llamar("POST", ruta, await pedido())).datos.creadas.length, 0);
  assert.equal(activas(proforma.id), 3);
  assert.equal(activas(proforma.id, "factura_fee"), 1);
});

test("pasajeros: por documento o, si falta, por nombre; los distintos no se juntan", () => {
  assert.equal(unirPasajeros(["ANA EJEMPLO  V-12.345", "Ana Ejemplo  V12345  Boleto 9", "ANA EJEMPLO  V-99", "LUIS EJEMPLO", "Luís Ejemplo  V-7"]),
    "ANA EJEMPLO  V-12.345  Boleto 9\nANA EJEMPLO  V-99\nLUIS EJEMPLO  V-7");
});
