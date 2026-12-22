// Ejemplos aparte y sesión compartida con Requisitos (99c). Datos inventados, base SQLite en memoria.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { api, sesionAdmin } from "../src/api.js";
import { hashClave } from "../src/util.js";
import { nuevaBase } from "./d1-local.mjs";

const CONF = JSON.parse(fs.readFileSync(new URL("../clientes/youtravel/config.json", import.meta.url), "utf8"));
const CLAVE = "clave-de-prueba-1";
const db = nuevaBase();
const env = { DOCUMENTOS: db };
const cookies = {};

async function llamar(metodo, ruta, cuerpo, quien = "admin1") {
  const h = { "x-panel": "1", "cf-connecting-ip": "10.0.0.1" };
  if (cookies[quien]) h.cookie = cookies[quien];
  if (cuerpo !== undefined) h["content-type"] = "application/json";
  const r = await api(new Request("https://panel.test" + ruta, { method: metodo, headers: h, body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo) }), env, ruta.split("?")[0], CONF);
  return { estado: r.status, datos: await r.json().catch(() => ({})), cabeceras: r.headers };
}
const cuantos = () => db.sqlite.prepare("SELECT (SELECT COUNT(*) FROM documentos) || '/' || (SELECT COUNT(*) FROM clientes) AS n").get().n;
const cotizacion = (nombre) => ({ tipo: "cotizacion", contenido: { cliente: { nombre }, viaje: { destino: "Mérida" }, lineas: [{ descripcion: "Paquete", cantidad: 1, precio: 100 }] } });

before(async () => {
  for (const [u, rol] of [["admin1", "admin"], ["asesor1", "asesor"]]) {
    db.sqlite.prepare("INSERT INTO usuarios (usuario, nombre, rol, clave, activo, creado) VALUES (?, ?, ?, ?, 1, ?)").run(u, u, rol, await hashClave(CLAVE, 1000), Date.now());
    const r = await llamar("POST", "/api/admin/entrar", { usuario: u, clave: CLAVE }, "nadie");
    cookies[u] = r.cabeceras.get("set-cookie").split(";")[0];
  }
});

test("las listas y los totales dejan fuera los ejemplos, que se ven en su sección y no se tocan", async () => {
  CONF.panel.separar_ejemplos = false; // se crea como estaba antes en la base
  const ej = await llamar("POST", "/api/admin/documentos", cotizacion("Ana (ejemplo)"));
  CONF.panel.separar_ejemplos = true;
  const real = await llamar("POST", "/api/admin/documentos", cotizacion("Luis Real"));
  assert.equal(real.estado, 200, JSON.stringify(real.datos));
  const nombres = async (ruta, k) => (await llamar("GET", ruta)).datos[k].map((x) => x.cliente || x.nombre);
  assert.deepEqual(await nombres("/api/admin/documentos", "documentos"), ["Luis Real"]);
  assert.deepEqual(await nombres("/api/admin/documentos?ejemplos=1", "documentos"), ["Ana (ejemplo)"]);
  assert.deepEqual(await nombres("/api/admin/clientes", "clientes"), ["Luis Real"]);
  assert.deepEqual(await nombres("/api/admin/clientes?ejemplos=1", "clientes"), ["Ana (ejemplo)"]);
  assert.ok(!JSON.stringify((await llamar("GET", "/api/admin/pendientes")).datos).includes("(ejemplo)"));
  const antes = cuantos();
  const id = ej.datos.id;
  for (const [metodo, ruta, cuerpo] of [
    ["POST", `/api/admin/documentos/${id}/anular`, {}],
    ["POST", `/api/admin/documentos/${id}/convertir`, {}],
    ["PUT", `/api/admin/documentos/${id}`, cotizacion("Otro")],
    ["POST", "/api/admin/documentos", cotizacion("Ana (ejemplo)")],
    ["POST", "/api/admin/documentos", { tipo: "recibo", origen_id: id }],
  ]) assert.equal((await llamar(metodo, ruta, cuerpo)).estado, 409, ruta);
  assert.equal(cuantos(), antes);
  assert.equal((await llamar("GET", `/api/admin/documentos/${id}`)).estado, 200);
});

test("Requisitos: solo vale la sesión de un Administrador", async () => {
  const pedir = (cookie) => sesionAdmin(new Request("https://panel.test/api/novedades", { headers: cookie ? { cookie } : {} }), db);
  assert.equal(await pedir(cookies.admin1), true);
  assert.equal(await pedir(cookies.asesor1), false);
  assert.equal(await pedir(""), false);
  assert.equal(await pedir(cookies.admin1.slice(0, -3) + "xyz"), false);
});
