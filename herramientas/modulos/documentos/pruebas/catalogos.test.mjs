// Pruebas de los catálogos de aerolíneas y ciudades (48zl). Correr:  node --test pruebas/
// Datos inventados (ejemplo). Base SQLite en memoria, igual que voucher.test.mjs.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { api } from "../src/api.js";
import { hashClave } from "../src/util.js";
import { limpiarContenido } from "../src/contenido.js";
import { nuevaBase } from "./d1-local.mjs";

const CONF = JSON.parse(fs.readFileSync(new URL("../clientes/youtravel/config.json", import.meta.url), "utf8"));
CONF.panel.separar_ejemplos = false; // estas pruebas trabajan con nombres «(ejemplo)»; el filtro se prueba en ejemplos.test.mjs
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
const catalogos = async (quien) => (await llamar("GET", "/api/admin/catalogos", undefined, quien)).datos;

before(async () => {
  for (const [u, rol] of [["admin1", "admin"], ["asesor1", "asesor"]]) {
    db.sqlite.prepare("INSERT INTO usuarios (usuario, nombre, rol, clave, activo, creado) VALUES (?, ?, ?, ?, 1, ?)").run(u, u, rol, await hashClave(CLAVE, 1000), Date.now());
    const r = await llamar("POST", "/api/admin/entrar", { usuario: u, clave: CLAVE }, "nadie");
    cookies[u] = r.cabeceras.get("set-cookie").split(";")[0];
  }
});

test("sin sesión no hay catálogos", async () => {
  const r = await llamar("GET", "/api/admin/catalogos", undefined, "nadie");
  assert.equal(r.estado, 401);
});

test("la siembra trae lo pedido, sin repetir nombres ni siglas y con siglas válidas", async () => {
  const c = await catalogos("asesor1");
  const aero = Object.fromEntries(c.aerolineas.map((x) => [x.nombre, x.codigo]));
  const ciu = Object.fromEntries(c.ciudades.map((x) => [x.nombre, x.codigo]));
  assert.equal(aero["Laser Airlines"], "QL");
  for (const [n, k] of Object.entries({ Caracas: "CCS", Barquisimeto: "BRM", "Puerto Ordaz": "PZO", Maracaibo: "MAR", Valencia: "VLN", Porlamar: "PMV", Panamá: "PTY", Bogotá: "BOG", Estambul: "IST", Atenas: "ATH", Madrid: "MAD", Miami: "MIA" })) {
    assert.equal(ciu[n], k, n);
  }
  for (const x of c.aerolineas) assert.match(x.codigo, /^[A-Z0-9]{2}$/, x.nombre);
  for (const x of c.ciudades) assert.match(x.codigo, /^[A-Z]{3}$/, x.nombre);
  for (const lista of [c.aerolineas, c.ciudades]) {
    assert.equal(new Set(lista.map((x) => x.codigo)).size, lista.length, "siglas repetidas");
    assert.equal(new Set(lista.map((x) => x.nombre.toLowerCase())).size, lista.length, "nombres repetidos");
  }
});

test("cualquier usuario agrega una entrada nueva y la ven todos", async () => {
  const r = await llamar("POST", "/api/admin/catalogos", { tipo: "aerolineas", nombre: "  aerolínea   de ejemplo ", codigo: "zz" }, "asesor1");
  assert.equal(r.estado, 200, JSON.stringify(r.datos));
  assert.deepEqual(r.datos.entrada, { nombre: "aerolínea de ejemplo", codigo: "ZZ" });
  assert.equal(r.datos.nueva, true);
  const c = await catalogos("admin1");
  assert.ok(c.aerolineas.some((x) => x.codigo === "ZZ"));
  assert.ok(c.aerolineas.some((x) => x.codigo === "QL"), "la siembra se conserva al guardar");
  // La misma pareja otra vez no hace nada ni repite.
  const otra = await llamar("POST", "/api/admin/catalogos", { tipo: "aerolineas", nombre: "Aerolínea de Ejemplo", codigo: "ZZ" }, "admin1");
  assert.equal(otra.estado, 200); assert.equal(otra.datos.nueva, false);
  assert.equal((await catalogos()).aerolineas.filter((x) => x.codigo === "ZZ").length, 1);
});

test("una sigla o un nombre usado no se pisan; las siglas mal escritas se rechazan", async () => {
  const sigla = await llamar("POST", "/api/admin/catalogos", { tipo: "aerolineas", nombre: "Otra de ejemplo", codigo: "QL" }, "asesor1");
  assert.equal(sigla.estado, 409); assert.match(sigla.datos.error, /Laser Airlines/);
  const nombre = await llamar("POST", "/api/admin/catalogos", { tipo: "ciudades", nombre: "caracas", codigo: "XYZ" }, "asesor1");
  assert.equal(nombre.estado, 409); assert.match(nombre.datos.error, /CCS/);
  for (const [tipo, codigo] of [["aerolineas", "QLX"], ["aerolineas", "Q"], ["aerolineas", "Q-"], ["ciudades", "CC"], ["ciudades", "CC1"], ["ciudades", ""]]) {
    const r = await llamar("POST", "/api/admin/catalogos", { tipo, nombre: "Prueba de ejemplo", codigo }, "asesor1");
    assert.equal(r.estado, 400, `${tipo} ${codigo}`);
  }
  assert.equal((await llamar("POST", "/api/admin/catalogos", { tipo: "otra", nombre: "x", codigo: "AB" }, "asesor1")).estado, 400);
  assert.equal((await llamar("POST", "/api/admin/catalogos", { tipo: "ciudades", nombre: "", codigo: "ABC" }, "asesor1")).estado, 400);
});

test("editar y borrar es solo del Administrador", async () => {
  const antes = await catalogos();
  assert.equal((await llamar("PUT", "/api/admin/catalogos", { tipo: "ciudades", codigo_anterior: "CCS", nombre: "Caracas", codigo: "CCS" }, "asesor1")).estado, 403);
  assert.equal((await llamar("DELETE", "/api/admin/catalogos?tipo=ciudades&codigo=CCS", undefined, "asesor1")).estado, 403);
  assert.deepEqual(await catalogos(), antes);

  const ed = await llamar("PUT", "/api/admin/catalogos", { tipo: "aerolineas", codigo_anterior: "ZZ", nombre: "Aerolínea de Ejemplo Dos", codigo: "zy" }, "admin1");
  assert.equal(ed.estado, 200, JSON.stringify(ed.datos));
  let c = await catalogos();
  assert.ok(c.aerolineas.some((x) => x.codigo === "ZY" && x.nombre === "Aerolínea de Ejemplo Dos"));
  assert.ok(!c.aerolineas.some((x) => x.codigo === "ZZ"));
  // No se puede dejar una sigla que ya es de otra.
  assert.equal((await llamar("PUT", "/api/admin/catalogos", { tipo: "aerolineas", codigo_anterior: "ZY", nombre: "Aerolínea de Ejemplo Dos", codigo: "QL" }, "admin1")).estado, 409);
  assert.equal((await llamar("PUT", "/api/admin/catalogos", { tipo: "aerolineas", codigo_anterior: "NO", nombre: "x", codigo: "QQ" }, "admin1")).estado, 404);

  assert.equal((await llamar("DELETE", "/api/admin/catalogos?tipo=aerolineas&codigo=ZY", undefined, "admin1")).estado, 200);
  c = await catalogos();
  assert.ok(!c.aerolineas.some((x) => x.codigo === "ZY"));
  assert.equal((await llamar("DELETE", "/api/admin/catalogos?tipo=aerolineas&codigo=ZY", undefined, "admin1")).estado, 404);
});

test("el catálogo queda en la tabla ajustes y las escrituras piden la cabecera del panel", async () => {
  const fila = db.sqlite.prepare("SELECT valor FROM ajustes WHERE clave = 'catalogo_aerolineas'").get();
  assert.ok(fila && JSON.parse(fila.valor).some((x) => x.codigo === "QL"));
  const sin = await api(new Request("https://panel.test/api/admin/catalogos", { method: "POST", headers: { cookie: cookies.admin1, "content-type": "application/json" }, body: JSON.stringify({ tipo: "ciudades", nombre: "Prueba", codigo: "PRU" }) }), env, "/api/admin/catalogos", CONF);
  assert.equal(sin.status, 403);
});

const VUELO = (extra = {}) => ({ aerolinea: "Laser Airlines", numero: "QL 1234", origen: "Caracas", destino: "Barquisimeto", fecha: "2027-01-10", ...extra });
const COT = (vuelos) => ({ tipo: "cotizacion", emision: "2026-12-15", contenido: { formato: 2, cliente: { nombre: "Cliente de Ejemplo (ejemplo)" }, viaje: { destino: "Barquisimeto", adultos: 1 }, vuelos, renglones: [] } });

test("los vuelos guardan la sigla limpia (mayúsculas, sin símbolos, largo máximo) junto al nombre", () => {
  const { datos } = limpiarContenido("cotizacion", COT([VUELO({ aerolinea_cod: "ql", origen_cod: " c-cs ", destino_cod: "BRMX" })]).contenido);
  const v = datos.vuelos[0];
  assert.equal(v.aerolinea, "Laser Airlines"); assert.equal(v.aerolinea_cod, "QL");
  assert.equal(v.origen, "Caracas"); assert.equal(v.origen_cod, "CCS");
  assert.equal(v.destino_cod, "BRM");
  const sin = limpiarContenido("cotizacion", COT([VUELO()]).contenido).datos.vuelos[0];
  assert.equal(sin.aerolinea_cod, ""); assert.equal(sin.origen_cod, ""); assert.equal(sin.destino_cod, "");
});

test("un documento guardado antes (sin siglas) se abre igual y el catálogo no lo toca", async () => {
  const hecho = await llamar("POST", "/api/admin/documentos", COT([VUELO({ aerolinea_cod: "QL", origen_cod: "CCS", destino_cod: "BRM" }), VUELO({ numero: "QL 9" })]), "asesor1");
  assert.equal(hecho.estado, 200, JSON.stringify(hecho.datos));
  const id = hecho.datos.id;
  // Se simula uno viejo: vuelos sin ninguna clave de sigla.
  const viejo = JSON.parse(db.sqlite.prepare("SELECT datos FROM documentos WHERE id = ?").get(id).datos);
  viejo.vuelos = viejo.vuelos.map((x) => ({ aerolinea: x.aerolinea, numero: x.numero, origen: x.origen, destino: x.destino, fecha: x.fecha, salida: "", llegada: "", clase: "", equipaje: "", pax: [], tickets: {} }));
  db.sqlite.prepare("UPDATE documentos SET datos = ? WHERE id = ?").run(JSON.stringify(viejo), id);
  const leido = (await llamar("GET", `/api/admin/documentos/${id}`, undefined, "asesor1")).datos.documento;
  assert.deepEqual(leido.datos.vuelos, viejo.vuelos);

  // Cambiar o borrar la entrada del catálogo no cambia lo ya guardado.
  const c = await catalogos();
  assert.ok(c.ciudades.some((x) => x.codigo === "CCS"));
  assert.equal((await llamar("PUT", "/api/admin/catalogos", { tipo: "ciudades", codigo_anterior: "CCS", nombre: "Caracas (Maiquetía)", codigo: "CCS" }, "admin1")).estado, 200);
  assert.equal((await llamar("DELETE", "/api/admin/catalogos?tipo=ciudades&codigo=BRM", undefined, "admin1")).estado, 200);
  const despues = (await llamar("GET", `/api/admin/documentos/${id}`, undefined, "asesor1")).datos.documento;
  assert.deepEqual(despues.datos.vuelos, viejo.vuelos);
  // Y se puede editar el viejo: queda igual salvo lo que se cambie.
  const ed = await llamar("PUT", `/api/admin/documentos/${id}`, { emision: "2026-12-15", contenido: { ...viejo, formato: 2, cliente: viejo.cliente, viaje: viejo.viaje, vuelos: viejo.vuelos } }, "asesor1");
  assert.equal(ed.estado, 200, JSON.stringify(ed.datos));
  const guardado = (await llamar("GET", `/api/admin/documentos/${id}`, undefined, "asesor1")).datos.documento;
  assert.equal(guardado.datos.vuelos[0].aerolinea, "Laser Airlines");
  assert.equal(guardado.datos.vuelos[0].aerolinea_cod, "");
});
