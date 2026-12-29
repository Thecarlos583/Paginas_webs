// La entrada del panel (49e): recordar o no la sesión, cambiar de persona, bloqueo, sesión vencida,
// claves débiles, cuenta desactivada y restablecer. Correr:  node --test "pruebas/*.test.mjs"
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { api } from "../src/api.js";
import { hashClave, problemaClave, sha256 } from "../src/util.js";
import { nuevaBase } from "./d1-local.mjs";

const leer = (r) => fs.readFileSync(fileURLToPath(new URL(r, import.meta.url)), "utf8");
const CONF = JSON.parse(leer("../clientes/youtravel/config.json"));
const CLAVE = "clave-de-prueba-1";
const DIA = 864e5, HORA = 3600e3;

async function mundo() {
  const db = nuevaBase();
  const env = { DOCUMENTOS: db };
  const ids = {};
  for (const [u, rol] of [["admin1", "admin"], ["asesor1", "asesor"], ["corta", "asesor"]]) {
    ids[u] = db.sqlite.prepare("INSERT INTO usuarios (usuario, nombre, rol, clave, activo, creado) VALUES (?, ?, ?, ?, 1, ?) RETURNING id")
      .get(u, u, rol, await hashClave(u === "corta" ? "1234" : CLAVE, 1000), Date.now()).id;
  }
  let n = 0;
  async function llamar(metodo, ruta, cuerpo, { cookie, ip = "10.0.0.1" } = {}) {
    const h = { "cf-connecting-ip": ip, "x-panel": "1" };
    if (cookie) h.cookie = cookie;
    const init = { method: metodo, headers: h };
    if (cuerpo !== undefined) { init.body = JSON.stringify(cuerpo); h["content-type"] = "application/json"; }
    const r = await api(new Request("https://panel.test" + ruta, init), env, ruta.split("?")[0], CONF);
    return { estado: r.status, datos: await r.json().catch(() => ({})), cookie: r.headers.get("set-cookie") };
  }
  async function entrar(usuario, extra = {}, clave = CLAVE) {
    const r = await llamar("POST", "/api/admin/entrar", { usuario, clave, ...extra }, { ip: "10.0.1." + (++n) });
    return { ...r, galleta: r.cookie && r.cookie.split(";")[0] };
  }
  const vence = async (galleta) => db.sqlite.prepare("SELECT vence FROM sesiones WHERE token = ?").get(await sha256(galleta.split("=")[1])).vence;
  return { db, ids, llamar, entrar, vence };
}
const cerca = (a, b) => Math.abs(a - b) < 60e3;

test("recordar: sin decir nada o con la casilla marcada dura lo de siempre (30 días)", async () => {
  const m = await mundo();
  for (const extra of [{}, { recordar: true }]) {
    const r = await m.entrar("asesor1", extra);
    assert.equal(r.estado, 200);
    assert.match(r.cookie, /HttpOnly; Secure; SameSite=Strict; Max-Age=2592000$/);
    assert.ok(cerca(await m.vence(r.galleta), Date.now() + 30 * DIA));
  }
});

test("no recordar: la cookie muere al cerrar el navegador y la base la vence a las 12 horas", async () => {
  const m = await mundo();
  const r = await m.entrar("asesor1", { recordar: false });
  assert.match(r.cookie, /HttpOnly; Secure; SameSite=Strict$/);
  assert.doesNotMatch(r.cookie, /Max-Age|Expires/i);
  assert.ok(cerca(await m.vence(r.galleta), Date.now() + 12 * HORA));
  assert.equal((await m.llamar("GET", "/api/admin/documentos", undefined, { cookie: r.galleta })).estado, 200);
});

test("cambiar de persona: al salir la cookie vieja no sirve y la nueva no ve lo de la anterior", async () => {
  const m = await mundo();
  const a = await m.entrar("asesor1");
  const doc = await m.llamar("POST", "/api/admin/documentos", { tipo: "cotizacion", contenido: { cliente: { nombre: "Alguien" }, viaje: { destino: "Margarita", adultos: 1 }, renglones: [{ descripcion: "x", cantidad: 1, precio: 10 }] } }, { cookie: a.galleta });
  assert.equal(doc.estado, 200, JSON.stringify(doc.datos));
  const s = await m.llamar("POST", "/api/admin/salir", {}, { cookie: a.galleta });
  assert.match(s.cookie, /Max-Age=0/);
  assert.equal((await m.llamar("GET", "/api/admin/documentos", undefined, { cookie: a.galleta })).estado, 401);
  const b = await m.entrar("corta", {}, "1234");
  assert.equal((await m.llamar("GET", "/api/admin/documentos", undefined, { cookie: b.galleta })).datos.documentos.length, 0);
  assert.equal((await m.llamar("GET", `/api/admin/documentos/${doc.datos.id}`, undefined, { cookie: b.galleta })).estado, 404);
});

test("las contraseñas que ya existen siguen entrando aunque no cumplan la regla nueva", async () => {
  const m = await mundo();
  assert.equal((await m.entrar("corta", {}, "1234")).estado, 200);
});

test("bloqueo: dice cuánto falta, también en el quinto intento", async () => {
  const m = await mundo();
  const o = { ip: "10.9.0.1" };
  let r;
  for (let i = 0; i < 5; i++) r = await m.llamar("POST", "/api/admin/entrar", { usuario: "asesor1", clave: "mala" }, o);
  assert.equal(r.estado, 429);
  assert.equal(r.datos.espera, 900);
  r = await m.llamar("POST", "/api/admin/entrar", { usuario: "asesor1", clave: CLAVE, recordar: false }, o);
  assert.equal(r.estado, 429);
  assert.ok(r.datos.espera > 840 && r.datos.espera <= 900);
  assert.match(r.datos.error, /espere 15 minutos/);
});

test("usuario inexistente y contraseña mala dan el mismo mensaje", async () => {
  const m = await mundo();
  const a = await m.llamar("POST", "/api/admin/entrar", { usuario: "asesor1", clave: "mala" }, { ip: "10.8.0.1" });
  const b = await m.llamar("POST", "/api/admin/entrar", { usuario: "nadie", clave: "mala" }, { ip: "10.8.0.2" });
  assert.equal(a.datos.error, b.datos.error);
});

test("sesión vencida: responde sesion:false y al volver a entrar se sigue", async () => {
  const m = await mundo();
  const a = await m.entrar("asesor1");
  m.db.sqlite.prepare("UPDATE sesiones SET vence = ?").run(Date.now() - 1000);
  const r = await m.llamar("GET", "/api/admin/documentos", undefined, { cookie: a.galleta });
  assert.equal(r.estado, 401);
  assert.equal(r.datos.sesion, false);
  assert.equal((await m.llamar("GET", "/api/admin/yo", undefined, { cookie: a.galleta })).datos.usuario, null);
  const b = await m.entrar("asesor1");
  assert.equal((await m.llamar("GET", "/api/admin/documentos", undefined, { cookie: b.galleta })).estado, 200);
});

const DEBILES = ["corta1", "12345678", "123456789", "87654321", "11111111", "12121212", "password", "Password123!", "contraseña1", "qwertyuiop", "youtravel2026", "asesor1", "Asesor1-2026", "a".repeat(101)];
const BUENAS = ["brisa-4721-coral", "Mi casa azul 7", "19052007", "otra-clave-larga", "ñandú-veloz"];

test("clave débil: el servidor la rechaza y la de antes sigue sirviendo", async () => {
  const m = await mundo();
  const a = await m.entrar("asesor1");
  for (const nueva of DEBILES) {
    const r = await m.llamar("POST", "/api/admin/clave", { actual: CLAVE, nueva, repetir: nueva }, { cookie: a.galleta });
    assert.equal(r.estado, 400, nueva);
    assert.ok(r.datos.error, nueva);
  }
  const dist = await m.llamar("POST", "/api/admin/clave", { actual: CLAVE, nueva: "brisa-4721-coral", repetir: "brisa-4721-corall" }, { cookie: a.galleta });
  assert.match(dist.datos.error, /no coinciden/);
  assert.equal((await m.entrar("asesor1")).estado, 200);
  const otra = await m.entrar("asesor1");
  assert.equal((await m.llamar("POST", "/api/admin/clave", { actual: CLAVE, nueva: "brisa-4721-coral", repetir: "brisa-4721-coral" }, { cookie: a.galleta })).estado, 200);
  assert.equal((await m.llamar("GET", "/api/admin/documentos", undefined, { cookie: a.galleta })).estado, 200, "la sesión con que se cambió sigue");
  assert.equal((await m.llamar("GET", "/api/admin/documentos", undefined, { cookie: otra.galleta })).estado, 401, "las otras se cierran");
});

test("el panel y el servidor aplican la misma regla de contraseña", () => {
  const app = leer("../src/cliente/app.js");
  const trozo = app.slice(app.indexOf("/* reglas-clave:inicio"), app.indexOf("/* reglas-clave:fin */"));
  const reglasClave = new Function(trozo + "\nreturn reglasClave;")();
  for (const c of [...DEBILES, ...BUENAS]) {
    const r = reglasClave(c, c, "asesor1");
    assert.equal(r.every((x) => x[1]), problemaClave(c, "asesor1") === "", c);
  }
});

test("cuenta desactivada: pierde la sesión y no puede entrar, con el mismo mensaje de siempre", async () => {
  const m = await mundo();
  const admin = await m.entrar("admin1"), a = await m.entrar("asesor1");
  assert.equal((await m.llamar("POST", `/api/admin/usuarios/${m.ids.asesor1}`, { activo: false }, { cookie: admin.galleta })).estado, 200);
  assert.equal((await m.llamar("GET", "/api/admin/documentos", undefined, { cookie: a.galleta })).estado, 401);
  const r = await m.entrar("asesor1");
  assert.equal(r.estado, 401);
  assert.match(r.datos.error, /Usuario o contraseña incorrectos/);
});

test("restablecer: el Administrador genera otra, se cierran las sesiones viejas y la vieja ya no entra", async () => {
  const m = await mundo();
  const admin = await m.entrar("admin1"), a = await m.entrar("asesor1"), corta = await m.entrar("asesor1", { recordar: false });
  const r = await m.llamar("POST", `/api/admin/usuarios/${m.ids.asesor1}`, { nueva_clave: true }, { cookie: admin.galleta });
  assert.equal(r.estado, 200);
  assert.equal(problemaClave(r.datos.clave, "asesor1"), "");
  for (const g of [a.galleta, corta.galleta]) assert.equal((await m.llamar("GET", "/api/admin/documentos", undefined, { cookie: g })).estado, 401);
  assert.equal((await m.entrar("asesor1")).estado, 401);
  assert.equal((await m.entrar("asesor1", {}, r.datos.clave)).estado, 200);
  const sinPermiso = await m.entrar("corta", {}, "1234");
  assert.equal((await m.llamar("POST", `/api/admin/usuarios/${m.ids.admin1}`, { nueva_clave: true }, { cookie: sinPermiso.galleta })).estado, 403);
});

test("equipo prestado: sin «Mantener» no queda nombre ni usuario, y se borra lo que había de esa persona", () => {
  const app = leer("../src/cliente/app.js");
  const trozo = (m) => app.slice(app.indexOf("/* " + m + ":inicio"), app.indexOf("/* " + m + ":fin */"));
  const almacen = () => { const d = new Map(); return { d, getItem: (k) => (d.has(k) ? d.get(k) : null), setItem: (k, v) => d.set(k, String(v)), removeItem: (k) => d.delete(k) }; };
  const local = almacen(), pestana = almacen();
  const p = new Function("localStorage", "sessionStorage", "sinNota",
    'var CLAVE_ASESOR = "documentos-ultimo-asesor";\n' + trozo("rastro") + trozo("cuenta") +
    "\nreturn { recordarCuenta, cuenta, persona, olvidarPersona };")(local, pestana, (t) => t);
  const luis = { usuario: "luis", nombre: "Luis Prueba" }, ana = { usuario: "ana", nombre: "Ana Prueba" };
  const guardado = () => JSON.stringify([...local.d]);

  p.recordarCuenta(luis, false);
  assert.doesNotMatch(guardado(), /luis/i, "primera vez en un equipo ajeno");

  p.recordarCuenta(luis, true);
  local.setItem("panel-persona", "Luis Prueba"); local.setItem("documentos-ultimo-asesor", "Prueba, Luis");
  p.recordarCuenta(luis, false);
  assert.doesNotMatch(guardado(), /luis/i, "lo que ya estaba guardado de él se borra");
  assert.equal(p.cuenta(), null);

  p.recordarCuenta(ana, true);
  p.recordarCuenta(luis, false);
  assert.equal(p.cuenta().usuario, "ana", "la cuenta de la dueña del equipo se queda");
  assert.doesNotMatch(guardado(), /luis/i);
  p.recordarCuenta(ana, true);
  assert.equal(local.getItem("panel-prestado"), null);
});
