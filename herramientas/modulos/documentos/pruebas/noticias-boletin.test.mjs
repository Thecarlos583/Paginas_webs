// Noticias y suscriptores (prompt 90). Correr:  node --test pruebas/*.test.mjs
import { test, before } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { api } from "../src/api.js";
import { csvSuscriptores, limpiarEnlace, publico } from "../src/sitio.js";
import { hashClave, hoyVE } from "../src/util.js";
import { nuevaBase } from "./d1-local.mjs";

const CONF = JSON.parse(fs.readFileSync(fileURLToPath(new URL("../clientes/youtravel/config.json", import.meta.url)), "utf8"));
CONF.panel.separar_ejemplos = false; // estas pruebas trabajan con nombres «(ejemplo)»; el filtro se prueba en ejemplos.test.mjs
const db = nuevaBase(), env = { DOCUMENTOS: db }, cookies = {};

async function panel(metodo, ruta, cuerpo, quien, { cabecera = true } = {}) {
  const h = { "content-type": "application/json", "cf-connecting-ip": "10.0.0.1" };
  if (cabecera) h["x-panel"] = "1";
  if (quien) h.cookie = cookies[quien];
  const init = { method: metodo, headers: h };
  if (cuerpo !== undefined) init.body = JSON.stringify(cuerpo);
  const r = await api(new Request("https://web.test" + ruta, init), env, ruta, CONF);
  const texto = await r.text();
  let datos = {};
  try { datos = JSON.parse(texto); } catch { /* CSV */ }
  return { estado: r.status, datos, texto, cabeceras: r.headers };
}

async function web(metodo, ruta, cuerpo, { ip = "10.0.0.9", origen = "https://web.test", tipo = "application/json" } = {}) {
  const h = { "content-type": tipo, "cf-connecting-ip": ip, origin: origen };
  const init = { method: metodo, headers: h };
  if (cuerpo !== undefined) init.body = typeof cuerpo === "string" ? cuerpo : JSON.stringify(cuerpo);
  const r = await publico(new Request("https://web.test" + ruta, init), env, ruta, CONF);
  return { estado: r.status, datos: await r.json() };
}

const SUS = (extra = {}) => ({ nombre: "Persona Ejemplo", correo: "persona@ejemplo.com", telefono: "0414-000-0000", acepta: true, ...extra });

before(async () => {
  for (const [usuario, rol] of [["jefa", "admin"], ["asesor", "asesor"]]) {
    db.sqlite.prepare("INSERT INTO usuarios (usuario, nombre, rol, clave, activo, creado) VALUES (?, ?, ?, ?, 1, ?)")
      .run(usuario, usuario, rol, await hashClave("clave-de-prueba-1", 1000), Date.now());
    const r = await panel("POST", "/api/admin/entrar", { usuario, clave: "clave-de-prueba-1" });
    cookies[usuario] = r.cabeceras.get("set-cookie").split(";")[0];
  }
});

test("sin sesión o como Asesor no se ven suscriptores ni se editan noticias", async () => {
  const rutas = [["GET", "/api/admin/noticias"], ["POST", "/api/admin/noticias", { titulo: "a", texto: "b" }],
    ["PUT", "/api/admin/noticias/1", { titulo: "a", texto: "b" }], ["DELETE", "/api/admin/noticias/1"],
    ["GET", "/api/admin/suscriptores"], ["GET", "/api/admin/suscriptores.csv"], ["DELETE", "/api/admin/suscriptores/1"]];
  for (const [m, r, c] of rutas) {
    assert.equal((await panel(m, r, c)).estado, 401, "sin sesión " + m + " " + r);
    assert.equal((await panel(m, r, c, "asesor")).estado, 403, "asesor " + m + " " + r);
  }
  assert.equal(db.sqlite.prepare("SELECT COUNT(*) AS n FROM noticias").get().n, 0);
});

test("escribir sin la cabecera del panel se rechaza", async () => {
  assert.equal((await panel("POST", "/api/admin/noticias", { titulo: "a", texto: "b" }, "jefa", { cabecera: false })).estado, 403);
});

test("la web muestra solo las activas, las 3 más recientes, sin datos internos", async () => {
  assert.deepEqual((await web("GET", "/api/noticias")).datos, { noticias: [] });
  const ayer = hoyVE(Date.now() - 864e5), manana = hoyVE(Date.now() + 864e5);
  const lista = [{ titulo: "Uno" }, { titulo: "Dos" }, { titulo: "Tres" }, { titulo: "Cuatro" },
    { titulo: "Oculta", visible: false }, { titulo: "Vencida", hasta: ayer }, { titulo: "Futura", desde: manana }];
  for (const n of lista) assert.equal((await panel("POST", "/api/admin/noticias", { texto: "texto", ...n }, "jefa")).estado, 200);
  const r = (await web("GET", "/api/noticias")).datos.noticias;
  assert.deepEqual(r.map((x) => x.titulo), ["Cuatro", "Tres", "Dos"]);
  assert.deepEqual(Object.keys(r[0]).sort(), ["enlace", "texto", "titulo"]);
});

test("enlaces: se rechaza lo peligroso y un teléfono se vuelve WhatsApp", async () => {
  for (const malo of ["javascript:alert(1)", "data:text/html,x", "http://sitio.com", "//otro.com", "/\\otro.com"]) {
    assert.throws(() => limpiarEnlace(malo), undefined, malo);
  }
  assert.equal(limpiarEnlace("0424 957 2232"), "https://wa.me/584249572232");
  assert.equal(limpiarEnlace("paquetes.html"), "paquetes.html");
  assert.equal(limpiarEnlace("www.ejemplo.com/x"), "https://www.ejemplo.com/x");
});

test("suscribirse: valida, guarda una vez y no pisa lo guardado", async () => {
  for (const malo of [SUS({ nombre: "" }), SUS({ correo: "no" }), SUS({ acepta: false }), SUS({ telefono: "abc" })]) {
    assert.equal((await web("POST", "/api/suscribir", malo, { ip: "1.1.1.1" })).estado, 400);
  }
  assert.equal((await web("POST", "/api/suscribir", SUS())).estado, 200);
  assert.equal((await web("POST", "/api/suscribir", SUS({ correo: "PERSONA@ejemplo.com", nombre: "Otra" }))).estado, 200);
  const filas = db.sqlite.prepare("SELECT nombre FROM suscriptores").all();
  assert.equal(filas.length, 1);
  assert.equal(filas[0].nombre, "Persona Ejemplo");
});

test("basura: señuelo, otro origen, otro formato y demasiados intentos", async () => {
  assert.equal((await web("POST", "/api/suscribir", SUS({ correo: "bot@ejemplo.com", empresa_web: "x" }), { ip: "2.2.2.2" })).estado, 200);
  assert.equal(db.sqlite.prepare("SELECT COUNT(*) AS n FROM suscriptores WHERE correo = 'bot@ejemplo.com'").get().n, 0);
  assert.equal((await web("POST", "/api/suscribir", SUS(), { origen: "https://otra.test" })).estado, 403);
  assert.equal((await web("POST", "/api/suscribir", "a=b", { tipo: "application/x-www-form-urlencoded" })).estado, 415);
  assert.equal((await web("POST", "/api/suscribir", "x".repeat(5000))).estado, 413);
  assert.equal((await web("GET", "/api/suscribir")).estado, 405);
  let ultimo;
  for (let i = 0; i < 11; i++) ultimo = await web("POST", "/api/suscribir", SUS({ correo: `p${i}@ejemplo.com` }), { ip: "3.3.3.3" });
  assert.equal(ultimo.estado, 429);
});

test("el CSV lleva las cuatro columnas y no permite fórmulas", async () => {
  const csv = csvSuscriptores([{ nombre: '=HYPERLINK("x")', correo: "a@b.co", telefono: "04140000000", creado: Date.UTC(2026, 11, 21, 15) }]);
  assert.ok(csv.startsWith('\uFEFF"Nombre";"Correo";"Teléfono";"Fecha"'));
  assert.ok(csv.includes('"\'=HYPERLINK(""x"")";"a@b.co";"0414-0000000";"21/12/2026"'));
  const r = await panel("GET", "/api/admin/suscriptores.csv", undefined, "jefa");
  assert.equal(r.estado, 200);
  assert.match(r.cabeceras.get("content-disposition"), /attachment/);
});

test("una agencia sin las secciones encendidas no expone nada", async () => {
  assert.equal(await publico(new Request("https://web.test/api/noticias"), env, "/api/noticias", { secciones: {} }), null);
});
